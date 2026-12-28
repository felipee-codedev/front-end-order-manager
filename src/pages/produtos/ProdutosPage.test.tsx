import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { App, createQueryClient } from '../../App';
import { json, stubApi } from '../../test/api';

const makeProduct = (id: number) => ({
  id,
  name_product: `Anel ${id}`,
  code_product: `AN-${id}`,
  type: 'banhado a ouro',
  description: null,
  amount: 5,
  price: '29.90',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

/** Back end simulado: lista com busca e páginas; `write` responde POST, PUT e DELETE. */
function backend(count: number, write?: () => Response | Promise<Response>) {
  const state = { items: Array.from({ length: count }, (_, index) => makeProduct(index + 1)) };
  const api = stubApi({
    loggedIn: true,
    products: (path, init) => {
      if (init.method !== 'GET') return write?.() ?? json(200);
      const params = new URL(path, 'http://localhost').searchParams;
      const offset = Number(params.get('offset'));
      const limit = Number(params.get('limit'));
      const found = state.items.filter((item) =>
        item.name_product.includes(params.get('search') ?? ''),
      );
      return json(200, { products: found.slice(offset, offset + limit), offset, limit });
    },
  });
  const writes = () => api.fetchMock.mock.calls.filter(([, init]) => init.method !== 'GET');
  return { state, writes };
}

function open() {
  render(
    <MemoryRouter initialEntries={['/produtos']}>
      <App queryClient={createQueryClient()} />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

const button = (name: string) => screen.getByRole('button', { name });
const field = (name: string) => screen.getByLabelText(name);

async function openNew(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: '+ Cadastrar produto' }));
}

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.type(field('Nome do produto'), 'Colar');
  await user.type(field('Código (SKU)'), 'CL-1');
  await user.type(field('Preço de revenda (R$)'), '1.234,5');
  await user.type(field('Estoque disponível'), '7');
}

test('mostra os produtos com preço em reais e o menu com a página atual', async () => {
  backend(1);
  open();
  const row = await screen.findByRole('row', { name: /Anel 1/ });
  expect(row).toHaveTextContent(/AN-1.*Banhado a ouro.*R\$\s29,90.*5/);
  expect(screen.getByRole('link', { name: 'Produtos' })).toHaveAttribute('aria-current', 'page');
  expect(screen.queryByRole('navigation', { name: 'Páginas' })).not.toBeInTheDocument();
});

test('páginas de 10, com Anterior e Próxima', async () => {
  backend(12);
  const user = open();
  await screen.findByText('Anel 10');
  expect(screen.queryByText('Anel 11')).not.toBeInTheDocument();
  expect(button('Anterior')).toBeDisabled();

  await user.click(button('Próxima'));
  expect(await screen.findByText('Anel 12')).toBeVisible();
  expect(button('Próxima')).toBeDisabled();
  await user.click(button('Anterior'));
  expect(await screen.findByText('Anel 1')).toBeVisible();
});

test('a busca volta à primeira página e avisa quando não acha nada', async () => {
  backend(12);
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Próxima' }));
  await screen.findByText('Anel 12');
  await user.type(field('Buscar por nome ou código'), 'Anel 3');
  expect(await screen.findByText('Anel 3')).toBeVisible();
  await user.type(field('Buscar por nome ou código'), 'x');
  expect(await screen.findByText('Nenhum produto encontrado para esta busca.')).toBeVisible();
});

test('lista vazia', async () => {
  backend(0);
  open();
  expect(await screen.findByText('Nenhum produto cadastrado.')).toBeVisible();
});

test('falha ao carregar permite tentar novamente', async () => {
  let failing = true;
  stubApi({
    loggedIn: true,
    products: () => (failing ? json(500) : json(200, { products: [makeProduct(1)] })),
  });
  const user = open();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Não foi possível carregar os produtos. Tente novamente.',
  );
  failing = false;
  await user.click(button('Tentar novamente'));
  expect(await screen.findByText('Anel 1')).toBeVisible();
});

test('403 na lista mostra a tela de sem acesso', async () => {
  stubApi({ loggedIn: true, products: () => json(403) });
  open();
  expect(await screen.findByRole('heading', { name: 'Sem acesso' })).toBeVisible();
});

test('401 na lista volta ao login', async () => {
  stubApi({ loggedIn: true, products: () => json(401) });
  open();
  expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeVisible();
});

test('cadastra uma só vez com envio duplo, fecha e recarrega a lista', async () => {
  let release: (response: Response) => void = () => undefined;
  const { state, writes } = backend(0, () => new Promise((resolve) => (release = resolve)));
  const user = open();
  await openNew(user);
  await fill(user);
  await user.dblClick(button('Salvar produto'));

  expect(button('Salvando...')).toBeDisabled();
  // Não fecha com o envio em andamento.
  await user.keyboard('{Escape}');
  expect(screen.getByRole('dialog')).toBeVisible();
  expect(writes()).toHaveLength(1);
  expect(writes()[0]?.[1].method).toBe('POST');
  expect(JSON.parse(String(writes()[0]?.[1].body))).toEqual({
    name_product: 'Colar',
    code_product: 'CL-1',
    type: 'prata',
    price: '1234.50',
    amount: 7,
    description: null,
  });

  state.items.push(makeProduct(1));
  await act(async () => release(json(201)));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await screen.findByText('Anel 1')).toBeVisible();
  expect(screen.getByText('Produto cadastrado com sucesso')).toBeVisible();
  expect(button('+ Cadastrar produto')).toHaveFocus();
  // O aviso anterior some ao começar outra ação.
  await openNew(user);
  expect(screen.queryByText('Produto cadastrado com sucesso')).not.toBeInTheDocument();
});

test('campos vazios ou inválidos não chamam a API', async () => {
  const { writes } = backend(0);
  const user = open();
  await openNew(user);
  await user.click(button('Salvar produto'));
  expect(field('Nome do produto')).toHaveAccessibleDescription('Informe o nome do produto.');
  expect(field('Nome do produto')).toHaveFocus();
  expect(field('Código (SKU)')).toHaveAccessibleDescription('Informe o código do produto.');

  await user.type(field('Nome do produto'), 'Colar');
  await user.type(field('Código (SKU)'), 'CL-1');
  await user.type(field('Preço de revenda (R$)'), '29.90');
  await user.type(field('Estoque disponível'), '1,5');
  await user.click(button('Salvar produto'));
  expect(field('Preço de revenda (R$)')).toHaveFocus();
  expect(field('Estoque disponível')).toHaveAccessibleDescription(
    'Informe um número inteiro, a partir de 0.',
  );
  expect(writes()).toHaveLength(0);
});

test.each([
  ['Name product already exists', 'Nome do produto', 'Nome do produto já cadastrado'],
  ['Product code already exists', 'Código (SKU)', 'Código do produto já cadastrado'],
])('400 "%s" marca o campo e mantém os dados', async (detail, label, message) => {
  backend(0, () => json(400, { detail }));
  const user = open();
  await openNew(user);
  await fill(user);
  await user.click(button('Salvar produto'));
  await waitFor(() => expect(field(label)).toHaveAccessibleDescription(message));
  expect(field(label)).toHaveFocus();
  expect(field('Nome do produto')).toHaveValue('Colar');
});

test('erro desconhecido mostra mensagem genérica, nunca o texto da API', async () => {
  backend(0, () => json(400, { detail: 'Some internal text' }));
  const user = open();
  await openNew(user);
  await fill(user);
  await user.click(button('Salvar produto'));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Não foi possível salvar o produto agora. Tente novamente.',
  );
  expect(screen.queryByText(/internal/)).not.toBeInTheDocument();
  expect(screen.queryByText(/com sucesso/)).not.toBeInTheDocument();
});

test('editar abre preenchido e envia PUT', async () => {
  const { writes } = backend(1);
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Editar Anel 1' }));
  expect(screen.getByRole('dialog', { name: 'Editar produto' })).toBeVisible();
  expect(field('Preço de revenda (R$)')).toHaveValue('29,90');
  expect(field('Categoria')).toHaveValue('banhado a ouro');
  await user.type(field('Descrição'), 'Nova');
  await user.click(button('Salvar alterações'));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByText('Produto alterado com sucesso')).toBeVisible();
  expect(writes()[0]?.[0]).toBe('/api/v1/products/1');
  expect(writes()[0]?.[1].method).toBe('PUT');
  expect(JSON.parse(String(writes()[0]?.[1].body))).toMatchObject({
    price: '29.90',
    description: 'Nova',
  });
});

test('excluir pede confirmação, remove da lista e leva o foco ao título', async () => {
  const { state, writes } = backend(2, () => {
    state.items.shift();
    return new Response(null, { status: 204 });
  });
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Excluir Anel 1' }));
  const dialog = screen.getByRole('dialog', { name: 'Excluir produto' });
  expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  expect(writes()).toHaveLength(0);

  await user.click(button('Excluir'));
  await waitFor(() => expect(screen.queryByText('Anel 1')).not.toBeInTheDocument());
  expect(screen.getByText('Produto excluído com sucesso')).toBeVisible();
  expect(writes()[0]?.[1].method).toBe('DELETE');
  expect(screen.getByRole('heading', { name: 'Produtos' })).toHaveFocus();
});

test('excluir o último item da página volta uma página', async () => {
  const { state } = backend(11, () => {
    state.items.pop();
    return new Response(null, { status: 204 });
  });
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Próxima' }));
  await user.click(await screen.findByRole('button', { name: 'Excluir Anel 11' }));
  await user.click(button('Excluir'));
  expect(await screen.findByText('Anel 1')).toBeVisible();
});

test('produto em pedido não é excluído e o motivo aparece', async () => {
  backend(1, () => json(400, { detail: 'Cannot delete product with associated order items' }));
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Excluir Anel 1' }));
  await user.click(button('Excluir'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Produto associado a um pedido');
});

test.each([
  ['Excluir Anel 1', 'Excluir'],
  ['Editar Anel 1', 'Salvar alterações'],
])('404 em "%s" avisa e recarrega a lista', async (opener, confirm) => {
  const { state } = backend(2, () => {
    state.items.shift();
    return json(404, { detail: 'Product not found' });
  });
  const user = open();
  await user.click(await screen.findByRole('button', { name: opener }));
  await user.click(button(confirm));
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Produto não encontrado');
  expect(alert).toHaveFocus();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText('Anel 1')).not.toBeInTheDocument());
});

test('403 ao excluir mostra sem acesso e permite voltar', async () => {
  backend(1, () => json(403));
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Excluir Anel 1' }));
  await user.click(button('Excluir'));
  expect(await screen.findByRole('heading', { name: 'Sem acesso' })).toBeVisible();
  await user.click(button('Voltar para produtos'));
  expect(await screen.findByText('Anel 1')).toBeVisible();
});

test('o modal prende o foco, fecha com Esc e devolve o foco à origem', async () => {
  backend(0);
  const user = open();
  await openNew(user);
  expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
  expect(field('Nome do produto')).toHaveFocus();
  await user.tab({ shift: true });
  expect(button('Fechar')).toHaveFocus();
  await user.tab({ shift: true });
  expect(button('Salvar produto')).toHaveFocus();
  await user.tab();
  expect(button('Fechar')).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(button('+ Cadastrar produto')).toHaveFocus();
});
