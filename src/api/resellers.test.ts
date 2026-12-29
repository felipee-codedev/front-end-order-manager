import { expect, test } from 'vitest';
import { json, stubApi } from '../test/api';
import { ApiError } from './client';
import {
  createReseller,
  deleteReseller,
  listResellers,
  resellerFailure,
  type ResellerInput,
  updateReseller,
} from './resellers';

const INPUT: ResellerInput = {
  name: 'Pessoa Teste',
  cpf: '01234567890',
  phone: '11900000001',
  email: 'teste@example.com',
  city: 'São Paulo',
  state: 'SP',
  address: 'Rua Teste, 1',
  status: true,
  commission: '40%',
};
const page = (length: number) =>
  json(200, { resellers: Array.from({ length }, (_, id) => ({ ...INPUT, id })) });

test('busca, situação e página vão na consulta; página cheia consulta o item seguinte', async () => {
  let api = stubApi({ resellers: (path) => page(path.includes('limit=10') ? 10 : 1) });
  await expect(listResellers({ search: 'a&b', active: false }, 1)).resolves.toMatchObject({
    hasNext: true,
  });
  expect(api.fetchMock.mock.calls.map(([path]) => path)).toEqual([
    '/api/v1/resellers/?offset=10&limit=10&search=a%26b&status_active=false',
    '/api/v1/resellers/?offset=20&limit=1&search=a%26b&status_active=false',
  ]);

  stubApi({ resellers: (path) => page(path.includes('limit=10') ? 10 : 0) });
  await expect(listResellers({ search: '', active: null }, 0)).resolves.toMatchObject({
    hasNext: false,
  });

  api = stubApi({ resellers: () => page(9) });
  await expect(listResellers({ search: '', active: null }, 0)).resolves.toMatchObject({
    hasNext: false,
  });
  expect(api.fetchMock.mock.calls.map(([path]) => path)).toEqual([
    '/api/v1/resellers/?offset=0&limit=10',
  ]);
});

test('criar, editar e excluir usam as rotas do contrato', async () => {
  const { fetchMock } = stubApi({ resellers: () => new Response(null, { status: 204 }) });
  await createReseller(INPUT);
  await updateReseller(7, INPUT);
  await deleteReseller(7);

  expect(fetchMock.mock.calls.map(([path, init]) => [init.method, path, init.body])).toEqual([
    ['POST', '/api/v1/resellers/', JSON.stringify(INPUT)],
    ['PUT', '/api/v1/resellers/7', JSON.stringify(INPUT)],
    ['DELETE', '/api/v1/resellers/7', undefined],
  ]);
  for (const [, init] of fetchMock.mock.calls) {
    expect(init).toMatchObject({
      credentials: 'include',
      headers: { 'X-Requested-With': 'pedix' },
    });
  }
});

test.each([
  [400, 'Reseller Already exists', 'name-taken'],
  [400, 'CPF Already exists', 'cpf-taken'],
  [400, 'Phone Already exists', 'phone-taken'],
  [400, 'Email Already exists', 'email-taken'],
  [400, 'Name already exist', 'name-taken'],
  [400, 'CPF already exist', 'cpf-taken'],
  [400, 'Phone already exist', 'phone-taken'],
  [400, 'Email already exist', 'email-taken'],
  [400, 'Cannot delete reseller with associated order', 'in-use'],
  [400, 'outro texto', 'unknown'],
  [403, '', 'forbidden'],
  [404, 'Reseller not found', 'not-found'],
  [500, '', 'unknown'],
])('%i "%s" vira %s', async (status, detail, kind) => {
  stubApi({ resellers: () => json(status, { detail }) });
  const error = await deleteReseller(1).catch((reason: unknown) => reason);
  expect(resellerFailure(error)).toEqual({ kind });
});

test('422 aponta os campos; falha de rede é desconhecida', () => {
  expect(resellerFailure(new ApiError(422, ['email']))).toEqual({
    kind: 'invalid',
    fields: ['email'],
  });
  expect(resellerFailure(new TypeError('Failed to fetch'))).toEqual({ kind: 'unknown' });
});
