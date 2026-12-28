import { expect, type Page, test } from '@playwright/test';

const NAMES = [
  ['Anel solitário', 'AN-003', 'prata', '29.90', 240],
  ['Brinco argola', 'BR-012', 'banhado a ouro', '34.90', 86],
  ['Colar ponto de luz', 'CL-007', 'prata', '89.90', 12],
  ['Pulseira riviera', 'PL-002', 'banhado a ouro', '49.90', 130],
  ['Tornozeleira fina', 'TZ-021', 'prata', '27.50', 0],
  ['Pingente coração', 'PG-015', 'banhado a ouro', '59.90', 64],
  ['Corrente veneziana', 'CR-009', 'prata', '1032.00', 18],
] as const;

/** Rede simulada só no teste: nenhuma chamada chega ao back end. */
async function mockApi(page: Page, extra = 0) {
  let nextId = 1;
  const toItem = (body: object) => ({
    ...body,
    id: nextId++,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  });
  let items = [
    ...NAMES,
    ...Array.from({ length: extra }, (_, i) => [`Extra ${i}`, `EX-${i}`, 'prata', '1.00', 1]),
  ].map(([name_product, code_product, type, price, amount]) =>
    toItem({ name_product, code_product, type, price, amount, description: 'Peça delicada.' }),
  );
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === '/api/v1/auth/me') {
      return route.fulfill({
        json: {
          id: 1,
          username: 'Marina Costa',
          email: 'm@empresa.com',
          created_at: '',
          update_at: '',
        },
      });
    }
    if (!url.pathname.startsWith('/api/v1/products/')) return route.fulfill({ status: 404 });
    const id = Number(url.pathname.split('/').at(-1));
    if (request.method() === 'POST') {
      items.push(toItem(request.postDataJSON() as object) as (typeof items)[number]);
      return route.fulfill({ status: 201, json: {} });
    }
    if (request.method() === 'PUT') {
      const body = request.postDataJSON() as object;
      items = items.map((item) => (item.id === id ? { ...item, ...body } : item));
      return route.fulfill({ json: {} });
    }
    if (request.method() === 'DELETE') {
      items = items.filter((item) => item.id !== id);
      return route.fulfill({ status: 204 });
    }
    const offset = Number(url.searchParams.get('offset'));
    const limit = Number(url.searchParams.get('limit'));
    return route.fulfill({
      json: { products: items.slice(offset, offset + limit), offset, limit },
    });
  });
}

const hasHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test('cadastra, edita e exclui um produto', async ({ page }) => {
  await mockApi(page);
  await page.goto('/produtos');
  await page.getByRole('button', { name: '+ Cadastrar produto' }).click();
  await page.getByLabel('Nome do produto').fill('Berloque');
  await page.getByLabel('Código (SKU)').fill('BQ-001');
  await page.getByLabel('Preço de revenda (R$)').fill('19,90');
  await page.getByLabel('Estoque disponível').fill('3');
  await page.getByRole('button', { name: 'Salvar produto' }).click();
  await expect(page.getByRole('row', { name: /Berloque/ })).toContainText('19,90');

  await page.getByRole('button', { name: 'Editar Berloque' }).click();
  await page.getByLabel('Preço de revenda (R$)').fill('21,50');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByRole('row', { name: /Berloque/ })).toContainText('21,50');

  await page.getByRole('button', { name: 'Excluir Berloque' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByRole('row', { name: /Berloque/ })).toHaveCount(0);
});

test('o foco não sai do modal com Tab', async ({ page }) => {
  await mockApi(page);
  await page.goto('/produtos');
  await page.getByRole('button', { name: '+ Cadastrar produto' }).click();
  for (let step = 0; step < 12; step++) {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('dialog').locator(':focus')).toHaveCount(1);
  }
});

for (const [width, height] of [
  [390, 844],
  [820, 1180],
  [1280, 900],
] as const) {
  test(`visual em ${width}px, sem rolagem horizontal`, async ({ page }) => {
    const shot = async (name: string) => {
      expect(await hasHorizontalScroll(page)).toBe(false);
      await page.screenshot({
        path: `capturas/produtos-${name}-${width}.png`,
        animations: 'disabled',
      });
    };
    await page.setViewportSize({ width, height });
    await mockApi(page);
    await page.goto('/produtos');
    await expect(page.getByRole('row')).toHaveCount(8);
    await page.evaluate(() => document.fonts.ready);
    await shot('lista');

    for (const control of await page.getByRole('button').or(page.getByRole('link')).all()) {
      const box = await control.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }

    await page.getByRole('button', { name: '+ Cadastrar produto' }).click();
    const fontSize = await page
      .getByLabel('Nome do produto')
      .evaluate((input) => getComputedStyle(input).fontSize);
    expect(fontSize).toBe(width <= 800 ? '16px' : '14px');
    await shot('novo');
    await page.getByRole('button', { name: 'Salvar produto' }).click();
    await shot('novo-erros');
    await page.getByRole('button', { name: 'Fechar' }).click();

    await page.getByRole('button', { name: 'Editar Anel solitário' }).click();
    await shot('editar');
    await page.getByRole('button', { name: 'Fechar' }).click();

    await page.getByRole('button', { name: 'Excluir Anel solitário' }).click();
    await shot('excluir');
    await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
    await expect(page.getByText('Produto excluído com sucesso')).toBeInViewport();
    await expect(page.getByRole('row')).toHaveCount(7);
    await shot('sucesso');
  });
}

test('páginas com Anterior e Próxima', async ({ page }) => {
  await mockApi(page, 5);
  await page.goto('/produtos');
  await page.getByRole('button', { name: 'Próxima' }).click();
  await expect(page.getByRole('rowheader', { name: 'Extra 4' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Próxima' })).toBeDisabled();
  await page.screenshot({ path: 'capturas/produtos-paginas-1280.png' });
});
