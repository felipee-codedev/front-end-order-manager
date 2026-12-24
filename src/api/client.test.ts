import { afterEach, expect, test, vi } from 'vitest';
import { json, stubApi } from '../test/api';
import { getMe, login } from './auth';
import { ApiError, onUnauthorized, request } from './client';

afterEach(() => onUnauthorized(() => undefined));

test('login envia JSON, credentials e X-Requested-With, sem senha na URL', async () => {
  const { fetchMock } = stubApi();
  await login({ email: 'ana@empresa.com', password: 'segredo' });

  const [path, init] = fetchMock.mock.calls[0] ?? [];
  expect(path).toBe('/api/v1/auth/token');
  expect(init).toMatchObject({
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'pedix', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'ana@empresa.com', password: 'segredo' }),
  });
});

test('/me também envia credentials e X-Requested-With', async () => {
  const { fetchMock } = stubApi({ loggedIn: true });
  await getMe();
  expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
    method: 'GET',
    credentials: 'include',
    headers: { 'X-Requested-With': 'pedix' },
  });
});

test('401 comum expira a sessão; 401 do login e do /me não', async () => {
  const handler = vi.fn();
  onUnauthorized(handler);

  stubApi({ token: () => json(401) });
  await expect(login({ email: 'a@b.co', password: 'x' })).rejects.toMatchObject({ status: 401 });
  await expect(getMe()).resolves.toBeNull();
  expect(handler).not.toHaveBeenCalled();

  vi.stubGlobal('fetch', () => Promise.resolve(json(401)));
  await expect(request('/api/v1/orders/')).rejects.toBeInstanceOf(ApiError);
  expect(handler).toHaveBeenCalledOnce();
});

test('422 informa os campos e tolera corpo inesperado', async () => {
  stubApi({ token: () => json(422, { detail: [{ loc: ['body', 'email'], msg: 'x', type: 'y' }] }) });
  await expect(login({ email: 'a', password: 'x' })).rejects.toMatchObject({ fields: ['email'] });

  stubApi({ token: () => new Response('<html>', { status: 422 }) });
  await expect(login({ email: 'a', password: 'x' })).rejects.toMatchObject({ fields: [] });
});
