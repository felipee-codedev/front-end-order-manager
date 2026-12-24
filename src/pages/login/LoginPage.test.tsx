import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, expect, test } from 'vitest';
import { App, createQueryClient } from '../../App';
import { request } from '../../api/client';
import { json, stubApi, USER } from '../../test/api';

const TOKEN = '/api/v1/auth/token';
const ME = '/api/v1/auth/me';
const GENERIC = 'Não foi possível entrar agora. Tente novamente.';

function CurrentPath() {
  const { pathname, search } = useLocation();
  return <output data-testid="path">{pathname + search}</output>;
}

function open(path = '/login') {
  const queryClient = createQueryClient();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App queryClient={queryClient} />
      <CurrentPath />
    </MemoryRouter>,
  );
  return { user: userEvent.setup(), queryClient };
}

const email = () => screen.getByLabelText('E-mail');
const password = () => screen.getByLabelText('Senha');
const submit = () => screen.getByRole('button', { name: /^Entra/ });
const path = () => screen.getByTestId('path').textContent;

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(email(), 'ana@empresa.com');
  await user.type(password(), 'segredo');
  await user.click(submit());
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

test('login correto chama /me, vai para /pedidos e não grava nada no navegador', async () => {
  const api = stubApi();
  const { user, queryClient } = open();
  await fillAndSubmit(user);

  expect(await screen.findByRole('heading', { name: 'Pedidos' })).toBeVisible();
  expect(path()).toBe('/pedidos');
  expect(api.calls(ME)).toHaveLength(2);
  expect(localStorage).toHaveLength(0);
  expect(sessionStorage).toHaveLength(0);
  // A senha não sobra em nenhum cache.
  expect(queryClient.getMutationCache().getAll()).toHaveLength(0);
});

test.each([
  ['401', () => json(401), 'E-mail ou senha incorretos'],
  ['429', () => json(429), 'Muitas tentativas. Tente novamente em alguns minutos.'],
  ['500', () => json(500), GENERIC],
  ['422 sem campo conhecido', () => json(422), GENERIC],
  ['sem rede', () => Promise.reject(new TypeError('Failed to fetch')), GENERIC],
])('erro %s mostra a mensagem, recebe o foco e não repete', async (_name, token, message) => {
  const api = stubApi({ token });
  const { user } = open();
  await fillAndSubmit(user);

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(message);
  expect(alert).toHaveFocus();
  expect(api.calls(TOKEN)).toHaveLength(1);
  expect(password()).toHaveValue('');
  expect(email()).toHaveValue('ana@empresa.com');
  expect(submit()).toBeEnabled();
  expect(path()).toBe('/login');
});

test('o foco volta para a mensagem quando o mesmo erro se repete', async () => {
  stubApi({ token: () => json(401) });
  const { user } = open();
  await fillAndSubmit(user);
  await screen.findByRole('alert');
  await user.type(password(), 'outra{Enter}');
  await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus());
});

test.each([
  ['email', () => email(), 'Informe um e-mail válido.'],
  ['password', () => password(), 'Informe a senha.'],
])('422 em %s marca o campo', async (field, input, message) => {
  stubApi({ token: () => json(422, { detail: [{ loc: ['body', field], msg: 'm', type: 't' }] }) });
  const { user } = open();
  await fillAndSubmit(user);

  await waitFor(() => expect(input()).toHaveAccessibleDescription(message));
  expect(input()).toHaveAttribute('aria-invalid', 'true');
  expect(input()).toHaveFocus();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('campos vazios ou e-mail inválido não chamam a API', async () => {
  const api = stubApi();
  const { user } = open();

  await user.click(submit());
  expect(email()).toHaveAccessibleDescription('Informe o e-mail.');
  expect(password()).toHaveAccessibleDescription('Informe a senha.');
  expect(email()).toHaveFocus();

  await user.type(email(), 'ana@');
  // Digitar limpa o erro do campo.
  expect(email()).not.toHaveAttribute('aria-invalid');
  await user.click(submit());
  expect(email()).toHaveAccessibleDescription('Informe um e-mail válido.');
  expect(api.calls(TOKEN)).toHaveLength(0);
});

test('Enter envia; envio duplo gera uma só requisição e mostra carregando', async () => {
  let release: (response: Response) => void = () => undefined;
  const api = stubApi({ token: () => new Promise((resolve) => (release = resolve)) });
  const { user } = open();
  await user.type(email(), 'ana@empresa.com');
  await user.type(password(), 'segredo{Enter}');

  await waitFor(() => expect(submit()).toBeDisabled());
  expect(submit()).toHaveTextContent('Entrando...');
  const form = submit().closest('form');
  // Força um segundo submit mesmo com o botão desabilitado.
  act(() => {
    form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await user.dblClick(submit());
  expect(api.calls(TOKEN)).toHaveLength(1);

  await act(async () => release(json(200)));
  await screen.findByRole('heading', { name: 'Pedidos' });
  expect(api.calls(TOKEN)).toHaveLength(1);
});

test('/me com falha depois do login mostra a mensagem genérica', async () => {
  stubApi({ me: () => json(500) });
  const { user } = open();
  await fillAndSubmit(user);
  expect(await screen.findByRole('alert')).toHaveTextContent(GENERIC);
});

test('/me sem sessão depois do login não entra em laço', async () => {
  const api = stubApi({ me: () => json(401) });
  const { user } = open();
  await fillAndSubmit(user);
  expect(await screen.findByRole('alert')).toHaveTextContent(GENERIC);
  expect(api.calls(ME)).toHaveLength(2);
});

test('/me antigo que responde 401 depois do login não derruba a sessão', async () => {
  const replies: ((response: Response) => void)[] = [];
  stubApi({ me: () => new Promise((resolve) => replies.push(resolve)) });
  const { user } = open();
  await fillAndSubmit(user);
  await waitFor(() => expect(replies).toHaveLength(2));
  await act(async () => replies[1]?.(json(200, USER)));
  await act(async () => replies[0]?.(json(401)));
  expect(await screen.findByRole('heading', { name: 'Pedidos' })).toBeVisible();
});

test.each([
  ['/pedidos?pagina=2', '/pedidos?pagina=2'],
  ['https://outro-site.com', '/pedidos'],
  ['//outro-site.com', '/pedidos'],
  ['/\\evil.com', '/pedidos'],
  ['/\t/evil.com', '/pedidos'],
])('next=%j leva a %s', async (next, expected) => {
  stubApi();
  const { user } = open(`/login?next=${encodeURIComponent(next)}`);
  await fillAndSubmit(user);
  await screen.findByRole('heading', { name: 'Pedidos' });
  expect(path()).toBe(expected);
});

test('quem já está logado e abre /login vai para /pedidos', async () => {
  stubApi({ loggedIn: true });
  open('/login?next=%2Fpedidos%3Fpagina%3D2');
  await screen.findByRole('heading', { name: 'Pedidos' });
  expect(path()).toBe('/pedidos');
});

test('sem sessão, a guarda leva ao /login guardando o destino, sem laço', async () => {
  const api = stubApi();
  open('/pedidos?pagina=2');
  await screen.findByRole('heading', { name: 'Entrar na sua conta' });
  expect(path()).toBe(`/login?next=${encodeURIComponent('/pedidos?pagina=2')}`);
  expect(api.calls(ME)).toHaveLength(1);
});

test('falha do /me na guarda não vira logout e permite tentar de novo', async () => {
  let failing = true;
  stubApi({ me: () => (failing ? json(500) : json(200, USER)) });
  const { user } = open('/pedidos');
  expect(await screen.findByRole('alert')).toHaveTextContent(GENERIC);
  expect(path()).toBe('/pedidos');
  failing = false;
  await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(await screen.findByRole('heading', { name: 'Pedidos' })).toBeVisible();
});

test('401 em qualquer chamada limpa o estado e volta ao /login', async () => {
  const api = stubApi({ loggedIn: true });
  const { queryClient } = open('/pedidos');
  await screen.findByRole('heading', { name: 'Pedidos' });
  queryClient.setQueryData(['dados-do-usuario'], 'x');

  api.fetchMock.mockResolvedValueOnce(json(401));
  await act(async () => {
    await request('/api/v1/orders/').catch(() => undefined);
  });
  expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeVisible();
  expect(queryClient.getQueryData(['dados-do-usuario'])).toBeUndefined();
});
