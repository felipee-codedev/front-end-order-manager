import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { App, createQueryClient } from '../../App';
import type { Reseller } from '../../api/resellers';
import { json, stubApi } from '../../test/api';

/** CPF fictício com dígitos verificadores corretos. */
function makeCpf(id: number): string {
  let digits = String(id).padStart(9, '0');
  while (digits.length < 11) {
    const weight = digits.length + 1;
    const sum = [...digits].reduce((total, digit, i) => total + Number(digit) * (weight - i), 0);
    digits += String(((sum * 10) % 11) % 10);
  }
  return digits;
}

/** Dados fictícios. Os de número par são inativos. */
const makeReseller = (id: number): Reseller => ({
  id,
  name: `Pessoa ${id}`,
  cpf: makeCpf(id),
  phone: `119${String(id).padStart(8, '0')}`,
  email: `pessoa${id}@example.com`,
  city: 'Curitiba',
  state: 'PR',
  address: 'Rua Teste, 1',
  status: id % 2 === 1,
  commission: '40%',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

/** Back end simulado: lista com busca, situação e páginas; `write` responde POST, PUT e DELETE. */
function backend(count: number, write?: () => Response | Promise<Response>) {
  const state = { items: Array.from({ length: count }, (_, index) => makeReseller(index + 1)) };
  const api = stubApi({
    loggedIn: true,
    resellers: (path, init) => {
      if (init.method !== 'GET') return write?.() ?? json(200);
      const params = new URL(path, 'http://localhost').searchParams;
      const offset = Number(params.get('offset'));
      const limit = Number(params.get('limit'));
      const active = params.get('status_active');
      const found = state.items.filter(
        (item) =>
          item.name.includes(params.get('search') ?? '') &&
          (active === null || String(item.status) === active),
      );
      return json(200, { resellers: found.slice(offset, offset + limit), offset, limit });
    },
  });
  const writes = () => api.fetchMock.mock.calls.filter(([, init]) => init.method !== 'GET');
  return { state, writes };
}

function open() {
  render(
    <MemoryRouter initialEntries={['/revendedores']}>
      <App queryClient={createQueryClient()} />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

type TestUser = ReturnType<typeof userEvent.setup>;

const button = (name: string) => screen.getByRole('button', { name });
const field = (name: string) => screen.getByLabelText(name);

async function openNew(user: TestUser) {
  await user.click(await screen.findByRole('button', { name: '+ Cadastrar revendedor' }));
}

async function fill(user: TestUser) {
  await user.type(field('Nome completo'), 'Pessoa Nova');
  await user.type(field('CPF'), '01234567890');
  await user.type(field('WhatsApp'), '11900000009');
  await user.type(field('E-mail'), 'nova@example.com');
  await user.selectOptions(field('Cidade'), 'Recife');
  await user.type(field('Endereço'), 'Rua Nova, 2');
}

test('mostra os revendedores com telefone formatado e situação, sem CPF', async () => {
  backend(2);
  open();
  const row = await screen.findByRole('row', { name: /Pessoa 1/ });
  expect(row).toHaveTextContent(/Curitiba, PR.*\(11\) 90000-0001.*40%.*Ativo/);
  expect(screen.getByRole('row', { name: /Pessoa 2/ })).toHaveTextContent('Inativo');
  expect(document.body).not.toHaveTextContent(/00000000191|000\.000\.001-91/);
  expect(screen.getByRole('link', { name: 'Revendedores' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('cadastro antigo com pontuação ou fora do padrão não quebra a tela', async () => {
  const { state, writes } = backend(2);
  state.items = [
    { ...makeReseller(1), cpf: '012.345.678-90', phone: '(11) 90000-0001' },
    { ...makeReseller(2), cpf: '12', phone: '+55 11 90000-0002' },
  ];
  const user = open();
  expect(await screen.findByText('(11) 90000-0001')).toBeVisible();
  expect(screen.getByText('+55 11 90000-0002')).toBeVisible();

  await user.click(button('Editar Pessoa 1'));
  expect(field('CPF')).toHaveValue('012.345.678-90');
  await user.click(button('Salvar alterações'));
  await waitFor(() => expect(writes()).toHaveLength(1));
  expect(JSON.parse(String(writes()[0]?.[1].body))).toMatchObject({
    cpf: '01234567890',
    phone: '11900000001',
  });

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(button('Editar Pessoa 2'));
  expect(field('WhatsApp')).toHaveValue('+55 11 90000-0002');
  await user.click(button('Salvar alterações'));
  expect(field('CPF')).toHaveAccessibleDescription('Informe um CPF com 11 números.');
  expect(field('CPF')).toHaveFocus();
  expect(writes()).toHaveLength(1);
});

test('páginas de 10; o filtro de situação volta à primeira', async () => {
  backend(24);
  const user = open();
  await screen.findByText('Pessoa 10');
  expect(button('Anterior')).toBeDisabled();
  await user.click(button('Próxima'));
  expect(await screen.findByText('Pessoa 11')).toBeVisible();

  expect(button('Todos')).toHaveAttribute('aria-pressed', 'true');
  await user.click(button('Inativos'));
  expect(button('Inativos')).toHaveAttribute('aria-pressed', 'true');
  expect(await screen.findByText('Pessoa 2')).toBeVisible();
  expect(screen.queryByText('Ativo')).not.toBeInTheDocument();
  await waitFor(() => expect(button('Próxima')).toBeEnabled());
  expect(button('Anterior')).toBeDisabled();

  await user.click(button('Ativos'));
  expect(await screen.findByText('Pessoa 1')).toBeVisible();
  expect(screen.queryByText('Inativo')).not.toBeInTheDocument();
});

test('a busca filtra e avisa quando não acha nada', async () => {
  backend(12);
  const user = open();
  await screen.findByText('Pessoa 1');
  await user.type(field('Buscar por nome'), 'Pessoa 12');
  expect(await screen.findByText('Pessoa 12')).toBeVisible();
  await user.type(field('Buscar por nome'), 'x');
  expect(await screen.findByText('Nenhum revendedor encontrado.')).toBeVisible();
});

test('lista vazia', async () => {
  backend(0);
  open();
  expect(await screen.findByText('Nenhum revendedor cadastrado.')).toBeVisible();
});

test('falha ao carregar permite tentar novamente', async () => {
  let failing = true;
  stubApi({
    loggedIn: true,
    resellers: () => (failing ? json(500) : json(200, { resellers: [makeReseller(1)] })),
  });
  const user = open();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Não foi possível carregar os revendedores. Tente novamente.',
  );
  failing = false;
  await user.click(button('Tentar novamente'));
  expect(await screen.findByText('Pessoa 1')).toBeVisible();
});

test('401 na lista volta ao login', async () => {
  stubApi({ loggedIn: true, resellers: () => json(401) });
  open();
  expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeVisible();
});

test('cadastra uma só vez com envio duplo, só com dígitos, e recarrega a lista', async () => {
  let release: (response: Response) => void = () => undefined;
  const { state, writes } = backend(0, () => new Promise((resolve) => (release = resolve)));
  const user = open();
  await openNew(user);
  await fill(user);
  expect(field('CPF')).toHaveValue('012.345.678-90');
  expect(field('WhatsApp')).toHaveValue('(11) 90000-0009');
  expect(field('Comissão')).toHaveAccessibleDescription('Aplicada no acerto dos pedidos.');
  expect(
    within(field('Comissão'))
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['30%', '40%']);
  await user.dblClick(button('Salvar revendedor'));

  expect(button('Salvando...')).toBeDisabled();
  expect(writes()).toHaveLength(1);
  expect(writes()[0]?.[0]).toBe('/api/v1/resellers/');
  expect(writes()[0]?.[1].method).toBe('POST');
  expect(JSON.parse(String(writes()[0]?.[1].body))).toEqual({
    name: 'Pessoa Nova',
    cpf: '01234567890',
    phone: '11900000009',
    email: 'nova@example.com',
    city: 'Recife',
    state: 'PE',
    address: 'Rua Nova, 2',
    status: true,
    commission: '30%',
  });

  state.items.push(makeReseller(1));
  await act(async () => release(json(201)));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await screen.findByText('Pessoa 1')).toBeVisible();
  expect(screen.getByText('Revendedor cadastrado com sucesso')).toBeVisible();
  expect(button('+ Cadastrar revendedor')).toHaveFocus();
});

test('campos vazios ou inválidos não chamam a API', async () => {
  const { writes } = backend(0);
  const user = open();
  await openNew(user);
  await user.click(button('Salvar revendedor'));
  expect(field('Nome completo')).toHaveFocus();
  for (const [label, message] of [
    ['Nome completo', 'Informe o nome completo.'],
    ['CPF', 'Informe o CPF.'],
    ['WhatsApp', 'Informe o WhatsApp.'],
    ['E-mail', 'Informe o e-mail.'],
    ['Cidade', 'Escolha uma cidade.'],
    ['Endereço', 'Informe o endereço.'],
  ] as const) {
    expect(field(label)).toHaveAccessibleDescription(message);
  }

  await user.type(field('Nome completo'), 'Pessoa');
  await user.type(field('CPF'), '123');
  await user.type(field('WhatsApp'), '119');
  await user.type(field('E-mail'), 'sem-arroba');
  await user.click(button('Salvar revendedor'));
  expect(field('CPF')).toHaveFocus();
  expect(field('WhatsApp')).toHaveAccessibleDescription(/DDD/);
  expect(field('E-mail')).toHaveAccessibleDescription('Informe um e-mail válido.');
  expect(writes()).toHaveLength(0);
});

test('corrigir no meio do CPF não move o cursor; a máscara volta ao sair do campo', async () => {
  backend(0);
  const user = open();
  await openNew(user);
  const cpf = field('CPF') as HTMLInputElement;
  await user.type(cpf, '01234567890');
  await user.type(cpf, '{Backspace}', { initialSelectionStart: 1, initialSelectionEnd: 1 });
  expect(cpf.selectionStart).toBe(0);
  await user.keyboard('9');
  expect(cpf.selectionStart).toBe(1);
  await user.tab();
  expect(cpf).toHaveValue('912.345.678-90');
});

test('CPF com dígito verificador errado não chama a API', async () => {
  const { writes } = backend(0);
  const user = open();
  await openNew(user);
  await fill(user);
  await user.clear(field('CPF'));
  await user.type(field('CPF'), '01234567891');
  await user.click(button('Salvar revendedor'));
  expect(field('CPF')).toHaveAccessibleDescription('CPF inválido. Confira os números.');
  expect(field('CPF')).toHaveFocus();
  expect(writes()).toHaveLength(0);
});

test('CPF e WhatsApp param em 11 dígitos, no fim e no meio do texto', async () => {
  backend(0);
  const user = open();
  await openNew(user);
  await user.type(field('CPF'), '0123456789012');
  expect(field('CPF')).toHaveValue('012.345.678-90');
  await user.type(field('WhatsApp'), '1190000123456');
  expect(field('WhatsApp')).toHaveValue('(11) 90000-1234');

  const cpf = field('CPF') as HTMLInputElement;
  await user.type(cpf, '9', { initialSelectionStart: 0, initialSelectionEnd: 0 });
  expect(cpf.value.replace(/\D/g, '')).toHaveLength(11);
  expect(cpf.selectionStart).toBe(1);
});

test('escolher a cidade preenche o estado, que continua editável', async () => {
  backend(0);
  const user = open();
  await openNew(user);
  await user.selectOptions(field('Cidade'), 'Manaus');
  expect(field('Estado')).toHaveValue('AM');
  await user.selectOptions(field('Cidade'), 'Recife');
  expect(field('Estado')).toHaveValue('PE');
  await user.selectOptions(field('Estado'), 'SP');
  expect(field('Estado')).toHaveValue('SP');
  expect(field('Cidade')).toHaveValue('Recife');
});

test.each([
  ['Reseller Already exists', 'Nome completo', 'Nome do revendedor já cadastrado'],
  ['CPF Already exists', 'CPF', 'CPF já cadastrado'],
  ['Phone Already exists', 'WhatsApp', 'Telefone já cadastrado'],
  ['Email Already exists', 'E-mail', 'E-mail já cadastrado'],
])('cadastro: 400 "%s" marca o campo e mantém os dados', async (detail, label, message) => {
  backend(0, () => json(400, { detail }));
  const user = open();
  await openNew(user);
  await fill(user);
  await user.click(button('Salvar revendedor'));
  await waitFor(() => expect(field(label)).toHaveAccessibleDescription(message));
  expect(field(label)).toHaveFocus();
  expect(field('Nome completo')).toHaveValue('Pessoa Nova');
});

test.each([
  ['Name already exist', 'Nome completo', 'Nome do revendedor já cadastrado'],
  ['CPF already exist', 'CPF', 'CPF já cadastrado'],
  ['Phone already exist', 'WhatsApp', 'Telefone já cadastrado'],
  ['Email already exist', 'E-mail', 'E-mail já cadastrado'],
])('edição: 400 "%s" marca o campo', async (detail, label, message) => {
  backend(1, () => json(400, { detail }));
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Editar Pessoa 1' }));
  await user.click(button('Salvar alterações'));
  await waitFor(() => expect(field(label)).toHaveAccessibleDescription(message));
});

test('422 marca o campo; erro desconhecido mostra mensagem genérica, nunca o texto da API', async () => {
  let reply = () => json(422, { detail: [{ loc: ['body', 'email'], msg: 'internal' }] });
  backend(1, () => reply());
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Editar Pessoa 1' }));
  await user.click(button('Salvar alterações'));
  await waitFor(() =>
    expect(field('E-mail')).toHaveAccessibleDescription('Informe um e-mail válido.'),
  );
  reply = () => json(400, { detail: 'Some internal text' });
  await user.click(button('Salvar alterações'));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Não foi possível salvar o revendedor agora. Tente novamente.',
  );
  expect(screen.queryByText(/internal/)).not.toBeInTheDocument();
});

test('editar abre preenchido, com comissão e situação atuais, e envia PUT', async () => {
  const { writes } = backend(2);
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Editar Pessoa 2' }));
  expect(screen.getByRole('dialog', { name: 'Editar revendedor' })).toBeVisible();
  expect(field('CPF')).toHaveValue('000.000.002-72');
  expect(field('Cidade')).toHaveValue('Curitiba');
  expect(field('Estado')).toHaveValue('PR');
  expect(field('Comissão')).toHaveValue('40%');
  expect(field('Situação')).toHaveDisplayValue('Inativo');
  await user.selectOptions(field('Situação'), 'Ativo');
  await user.click(button('Salvar alterações'));
  expect(await screen.findByText('Revendedor alterado com sucesso')).toBeVisible();
  expect(writes()[0]?.[0]).toBe('/api/v1/resellers/2');
  expect(writes()[0]?.[1].method).toBe('PUT');
  expect(JSON.parse(String(writes()[0]?.[1].body))).toMatchObject({
    cpf: '00000000272',
    commission: '40%',
    status: true,
  });
});

test('excluir pede confirmação, remove da lista e leva o foco ao título', async () => {
  const { state, writes } = backend(2, () => {
    state.items.shift();
    return new Response(null, { status: 204 });
  });
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Excluir Pessoa 1' }));
  const dialog = screen.getByRole('dialog', { name: 'Excluir revendedor' });
  expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  expect(writes()).toHaveLength(0);

  await user.click(button('Excluir'));
  await waitFor(() => expect(screen.queryByText('Pessoa 1')).not.toBeInTheDocument());
  expect(screen.getByText('Revendedor excluído com sucesso')).toBeVisible();
  expect(writes()[0]?.[1].method).toBe('DELETE');
  expect(screen.getByRole('heading', { name: 'Revendedores' })).toHaveFocus();
});

test('excluir a última da página volta uma página', async () => {
  const { state } = backend(11, () => {
    state.items.pop();
    return new Response(null, { status: 204 });
  });
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Próxima' }));
  await user.click(await screen.findByRole('button', { name: 'Excluir Pessoa 11' }));
  await user.click(button('Excluir'));
  expect(await screen.findByText('Pessoa 1')).toBeVisible();
});

test('revendedor com pedido não é excluído e o motivo aparece', async () => {
  backend(1, () => json(400, { detail: 'Cannot delete reseller with associated order' }));
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Excluir Pessoa 1' }));
  await user.click(button('Excluir'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Revendedor associado a um pedido');
});

test.each([
  ['Excluir Pessoa 1', 'Excluir'],
  ['Editar Pessoa 1', 'Salvar alterações'],
])('404 em "%s" avisa e recarrega a lista', async (opener, confirm) => {
  const { state } = backend(2, () => {
    state.items.shift();
    return json(404, { detail: 'Reseller not found' });
  });
  const user = open();
  await user.click(await screen.findByRole('button', { name: opener }));
  await user.click(button(confirm));
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Revendedor inexistente');
  expect(alert).toHaveFocus();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText('Pessoa 1')).not.toBeInTheDocument());
});

test.each([
  ['+ Cadastrar revendedor', 'Salvar revendedor', 'Sem permissão para cadastrar revendedor'],
  ['Editar Pessoa 1', 'Salvar alterações', 'Sem permissão para editar revendedor'],
  ['Excluir Pessoa 1', 'Excluir', 'Sem permissão para excluir'],
])('403 em "%s" mostra sem acesso e permite voltar', async (opener, confirm, message) => {
  backend(1, () => json(403));
  const user = open();
  await screen.findByText('Pessoa 1');
  await user.click(button(opener));
  if (confirm === 'Salvar revendedor') await fill(user);
  await user.click(button(confirm));
  expect(await screen.findByRole('heading', { name: 'Sem acesso' })).toBeVisible();
  expect(screen.getByRole('alert')).toHaveTextContent(message);
  await user.click(button('Voltar para revendedores'));
  expect(await screen.findByText('Pessoa 1')).toBeVisible();
});
