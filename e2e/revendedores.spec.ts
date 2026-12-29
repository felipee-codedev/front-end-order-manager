import { expect, type Page, test } from '@playwright/test';

/** Pasta das capturas; CAPTURAS_DIR permite gravar fora do projeto. */
const SHOTS = process.env.CAPTURAS_DIR ?? 'capturas';

/** Pessoas fictícias. */
const PEOPLE = [
  ['Marcia Almeida', 'São Paulo', 'SP', '30%', true],
  ['Júlia Ramos', 'Rio de Janeiro', 'RJ', '30%', true],
  ['Bruna Teixeira', 'Belo Horizonte', 'MG', '40%', true],
  ['Ana Beatriz Lopes', 'Salvador', 'BA', '40%', true],
  ['Renata Duarte', 'Curitiba', 'PR', '30%', false],
  ['Fernanda Souza', 'Recife', 'PE', '30%', true],
  ['Larissa Mendes', 'Porto Alegre', 'RS', '40%', true],
] as const;

interface Item {
  id: number;
  name: string;
  status: boolean;
}

/** Rede simulada só no teste: nenhuma chamada chega ao back end. */
async function mockApi(page: Page, extra = 0) {
  const people = [
    ...PEOPLE,
    ...Array.from({ length: extra }, (_, i) => [`Extra ${i}`, 'Manaus', 'AM', '30%', true]),
  ];
  let items = people.map(([name, city, state, commission, status], index) => ({
    id: index + 1,
    name,
    cpf: `0123456${String(index).padStart(4, '0')}`,
    phone: `1190000${String(index).padStart(4, '0')}`,
    email: `pessoa${index}@example.com`,
    city,
    state,
    address: 'Rua Teste, 120 – Centro',
    status,
    commission,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  })) as Item[];
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === '/api/v1/auth/me') {
      return route.fulfill({
        json: {
          id: 1,
          username: 'Marina Costa',
          email: 'm@example.com',
          created_at: '',
          update_at: '',
        },
      });
    }
    if (!url.pathname.startsWith('/api/v1/resellers/')) return route.fulfill({ status: 404 });
    const id = Number(url.pathname.split('/').at(-1));
    if (request.method() === 'POST') {
      items.push({ ...(request.postDataJSON() as Item), id: items.length + 1 });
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
    const active = url.searchParams.get('status_active');
    const search = url.searchParams.get('search') ?? '';
    const found = items.filter(
      (item) => item.name.includes(search) && (active === null || String(item.status) === active),
    );
    return route.fulfill({
      json: { resellers: found.slice(offset, offset + limit), offset, limit },
    });
  });
}

const hasHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test('cadastra, edita e exclui sem deixar dados pessoais na URL, no storage ou no console', async ({
  page,
}) => {
  const consoleMessages: string[] = [];
  page.on('console', (message) => consoleMessages.push(message.text()));
  await mockApi(page);
  await page.goto('/revendedores');
  await page.getByRole('button', { name: '+ Cadastrar revendedor' }).click();
  await page.getByLabel('Nome completo').fill('Pessoa Nova');
  await page.getByLabel('CPF').pressSequentially('01234567890');
  await expect(page.getByLabel('CPF')).toHaveValue('012.345.678-90');
  await page.getByLabel('WhatsApp').pressSequentially('11900000099');
  await page.getByLabel('E-mail').fill('nova@example.com');
  await page.getByLabel('Cidade').selectOption('Fortaleza');
  await expect(page.getByLabel('Estado')).toHaveValue('CE');
  await page.getByLabel('Endereço').fill('Rua Nova, 2');
  await page.getByRole('button', { name: 'Salvar revendedor' }).click();
  await expect(page.getByRole('row', { name: /Pessoa Nova/ })).toContainText('(11) 90000-0099');

  await page.getByRole('button', { name: 'Editar Pessoa Nova' }).click();
  await page.getByLabel('Comissão').selectOption('40%');
  await page.getByLabel('Situação', { exact: true }).selectOption('Inativo');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByRole('row', { name: /Pessoa Nova/ })).toContainText(/40%\s*Inativo/);

  await page.getByLabel('Buscar por nome').fill('Pessoa');
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.getByRole('button', { name: 'Excluir Pessoa Nova' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Nenhum revendedor encontrado.')).toBeVisible();

  await expect(page).toHaveURL('/revendedores');
  const stored = await page.evaluate(() => localStorage.length + sessionStorage.length);
  expect(stored).toBe(0);
  expect(consoleMessages.join()).not.toMatch(/Pessoa|01234567890|012\.345|example\.com/);
});

test('filtra por situação e pagina', async ({ page }) => {
  await mockApi(page, 5);
  await page.goto('/revendedores');
  await page.getByRole('button', { name: 'Próxima' }).click();
  await expect(page.getByRole('rowheader', { name: 'Extra 4' })).toBeVisible();
  await page.getByRole('button', { name: 'Inativos' }).click();
  await expect(page.getByRole('row')).toHaveCount(2);
  await expect(page.getByRole('rowheader', { name: 'Renata Duarte' })).toBeVisible();
});

for (const [width, height] of [
  [360, 740],
  [390, 844],
  [820, 1180],
  [1280, 900],
] as const) {
  test(`visual em ${width}px, sem rolagem horizontal`, async ({ page }) => {
    const shot = async (name: string) => {
      expect(await hasHorizontalScroll(page)).toBe(false);
      await page.screenshot({
        path: `${SHOTS}/revendedores-${name}-${width}.png`,
        animations: 'disabled',
      });
    };
    await page.setViewportSize({ width, height });
    await mockApi(page);
    await page.goto('/revendedores');
    await expect(page.getByRole('row')).toHaveCount(8);
    await page.evaluate(() => document.fonts.ready);
    await shot('lista');

    // Abaixo de 390 px o último link do menu pode exigir rolagem dentro do próprio menu.
    if (width >= 390) {
      await expect(page.getByRole('link', { name: 'Produtos' })).toBeInViewport({ ratio: 1 });
    }

    for (const control of await page.getByRole('button').or(page.getByRole('link')).all()) {
      const box = await control.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }

    await page.getByRole('button', { name: '+ Cadastrar revendedor' }).click();
    const fontSize = await page
      .getByLabel('CPF')
      .evaluate((input) => getComputedStyle(input).fontSize);
    expect(fontSize).toBe(width <= 800 ? '16px' : '14px');
    await shot('novo');
    await page.getByRole('button', { name: 'Salvar revendedor' }).click();
    await shot('novo-erros');
    await page.getByRole('button', { name: 'Fechar' }).click();

    await page.getByRole('button', { name: 'Editar Marcia Almeida' }).click();
    await shot('editar');
    await page.getByLabel('Situação', { exact: true }).scrollIntoViewIfNeeded();
    await shot('editar-fim');
    await page.getByRole('button', { name: 'Fechar' }).click();

    await page.getByRole('button', { name: 'Excluir Marcia Almeida' }).click();
    await shot('excluir');
  });
}
