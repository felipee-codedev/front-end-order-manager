import { expect, type Page, test } from '@playwright/test';

/** Rede simulada só no teste: nenhuma chamada chega ao back end. */
async function mockApi(page: Page, tokenStatus = 200) {
  let loggedIn = false;
  const tokenRequests: string[] = [];
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/v1/auth/token') {
      tokenRequests.push(route.request().postData() ?? '');
      await new Promise((resolve) => setTimeout(resolve, 200));
      loggedIn = tokenStatus === 200;
      return route.fulfill({ status: tokenStatus, json: { access_token: 'token-de-teste' } });
    }
    if (path === '/api/v1/auth/me' && loggedIn) {
      return route.fulfill({
        json: {
          id: 1,
          username: 'ana',
          email: 'ana@empresa.com',
          created_at: '2026-01-01T00:00:00Z',
          update_at: '2026-01-01T00:00:00Z',
        },
      });
    }
    return route.fulfill({ status: 401, json: {} });
  });
  return tokenRequests;
}

const hasHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test('entra só com o teclado e não grava nada no navegador', async ({ page }) => {
  const consoleMessages: string[] = [];
  page.on('console', (message) => consoleMessages.push(message.text()));
  const tokenRequests = await mockApi(page);
  await page.goto('/pedidos?pagina=2');
  await expect(page).toHaveURL('/login?next=%2Fpedidos%3Fpagina%3D2');

  await page.keyboard.press('Tab');
  await expect(page.getByLabel('E-mail')).toBeFocused();
  await page.keyboard.type('ana@empresa.com');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Senha')).toBeFocused();
  await page.keyboard.type('segredo-de-teste');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/pedidos?pagina=2');
  await expect(page.getByRole('heading', { name: 'Pedidos' })).toBeVisible();
  expect(tokenRequests).toHaveLength(1);
  const stored = await page.evaluate(() => ({
    local: { ...localStorage },
    session: { ...sessionStorage },
  }));
  expect(stored).toEqual({ local: {}, session: {} });
  expect(consoleMessages.join()).not.toMatch(/segredo-de-teste|token-de-teste/);
});

test('clique duplo envia uma só requisição', async ({ page }) => {
  const tokenRequests = await mockApi(page);
  await page.goto('/login?next=https%3A%2F%2Foutro-site.com');
  await page.getByLabel('E-mail').fill('ana@empresa.com');
  await page.getByLabel('Senha').fill('segredo-de-teste');
  await page.getByRole('button', { name: 'Entrar' }).dblclick();
  await expect(page).toHaveURL('/pedidos');
  expect(tokenRequests).toHaveLength(1);
});

for (const [width, height] of [
  [390, 844],
  [820, 1180],
  [1280, 800],
] as const) {
  test(`visual em ${width}px, sem rolagem horizontal`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await mockApi(page, 401);
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Entrar na sua conta' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await hasHorizontalScroll(page)).toBe(false);
    await page.screenshot({ path: `capturas/login-${width}.png` });

    for (const control of [page.getByLabel('E-mail'), page.getByRole('button')]) {
      expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    const fontSize = await page
      .getByLabel('E-mail')
      .evaluate((input) => getComputedStyle(input).fontSize);
    expect(fontSize).toBe(width <= 800 ? '16px' : '15px');

    await page.getByLabel('E-mail').fill('ana@empresa.com');
    await page.getByLabel('Senha').fill('senha-errada');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('alert')).toHaveText('E-mail ou senha incorretos');
    await expect(page.getByRole('alert')).toBeFocused();
    expect(await hasHorizontalScroll(page)).toBe(false);
    await page.screenshot({ path: `capturas/login-${width}-erro.png` });
  });
}
