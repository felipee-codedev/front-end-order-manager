import { expect, test } from 'vitest';
import { json, stubApi } from '../test/api';
import { ApiError } from './client';
import {
  centsToDecimal,
  createProduct,
  decimalToCents,
  deleteProduct,
  listProducts,
  type ProductInput,
  productFailure,
  updateProduct,
} from './products';

const INPUT: ProductInput = {
  name: 'Anel',
  code: 'AN-1',
  type: 'prata',
  priceCents: 2990,
  amount: 3,
  description: null,
};
const BODY = {
  name_product: 'Anel',
  code_product: 'AN-1',
  type: 'prata',
  price: '29.90',
  amount: 3,
  description: null,
};
const apiProduct = (id: number) => ({ ...BODY, id, created_at: '', updated_at: '' });
const page = (length: number) =>
  json(200, { products: Array.from({ length }, (_, id) => apiProduct(id)), offset: 0, limit: 10 });

test.each([
  ['29.90', 2990],
  ['29.9', 2990],
  ['29', 2900],
  ['0.07', 7],
  ['1.15', 115],
  ['8.2900', 829],
  ['1.005', 101],
  ['0.999', 100],
  ['-1.50', -150],
  ['90071992547409.91', 9007199254740991],
])('decimal %s vira %i centavos', (decimal, cents) => {
  expect(decimalToCents(decimal)).toBe(cents);
});

test.each(['', 'abc', '1,50', '1.2.3', '1e3', '--1'])('decimal inválido %j é recusado', (value) => {
  expect(() => decimalToCents(value)).toThrow();
});

test.each([
  [2990, '29.90'],
  [7, '0.07'],
  [0, '0.00'],
  [-150, '-1.50'],
])('%i centavos viram %s', (cents, decimal) => {
  expect(centsToDecimal(cents)).toBe(decimal);
});

test('página cheia consulta o item seguinte; página incompleta não', async () => {
  let api = stubApi({ products: (path) => page(path.includes('limit=10') ? 10 : 1) });
  await expect(listProducts('a&b', 1)).resolves.toMatchObject({ hasNext: true });
  expect(api.fetchMock.mock.calls.map(([path]) => path)).toEqual([
    '/api/v1/products/?offset=10&limit=10&search=a%26b',
    '/api/v1/products/?offset=20&limit=1&search=a%26b',
  ]);

  stubApi({ products: (path) => page(path.includes('limit=10') ? 10 : 0) });
  await expect(listProducts('', 0)).resolves.toMatchObject({ hasNext: false });

  api = stubApi({ products: () => page(9) });
  const { products, hasNext } = await listProducts('', 0);
  expect(hasNext).toBe(false);
  expect(products[0]).toEqual({ ...INPUT, id: 0 });
  expect(api.fetchMock).toHaveBeenCalledOnce();
});

test('criar, editar e excluir usam as rotas do contrato e o preço em decimal', async () => {
  const { fetchMock } = stubApi({ products: () => new Response(null, { status: 204 }) });
  await createProduct(INPUT);
  await updateProduct(7, INPUT);
  await deleteProduct(7);

  const calls = fetchMock.mock.calls.map(([path, init]) => [init.method, path, init.body]);
  expect(calls).toEqual([
    ['POST', '/api/v1/products/', JSON.stringify(BODY)],
    ['PUT', '/api/v1/products/7', JSON.stringify(BODY)],
    ['DELETE', '/api/v1/products/7', undefined],
  ]);
  for (const [, init] of fetchMock.mock.calls) {
    expect(init).toMatchObject({
      credentials: 'include',
      headers: { 'X-Requested-With': 'pedix' },
    });
  }
});

test.each([
  [400, 'Product code already exists', 'code-taken'],
  [400, 'Code product already exists', 'code-taken'],
  [400, 'Name product already exists', 'name-taken'],
  [400, 'Cannot delete product with associated order items', 'in-use'],
  [400, 'outro texto', 'unknown'],
  [403, '', 'forbidden'],
  [404, 'Product not found', 'not-found'],
  [500, '', 'unknown'],
])('%i "%s" vira %s', async (status, detail, kind) => {
  stubApi({ products: () => json(status, { detail }) });
  const error = await deleteProduct(1).catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(ApiError);
  expect(productFailure(error)).toEqual({ kind });
});

test('422 aponta os campos conhecidos', () => {
  expect(productFailure(new ApiError(422, ['price', 'x']))).toEqual({
    kind: 'invalid',
    fields: ['priceCents'],
  });
  expect(productFailure(new ApiError(422, ['x']))).toEqual({ kind: 'unknown' });
  expect(productFailure(new TypeError('Failed to fetch'))).toEqual({ kind: 'unknown' });
});
