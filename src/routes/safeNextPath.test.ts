import { expect, test } from 'vitest';
import { safeNextPath } from './safeNextPath';

test.each(['/pedidos', '/pedidos?pagina=2#topo', '/produtos/3'])('aceita %j', (next) => {
  expect(safeNextPath(next)).toBe(next);
});

test.each([
  null,
  '',
  'pedidos',
  'https://outro-site.com',
  '//outro-site.com',
  '/\\evil.com',
  '\\\\evil.com',
  '/\t/evil.com',
  '/\n/evil.com',
  '/pedidos\u0000',
  '/pedidos\u007f',
  '/.//evil.com',
  '/a/..//evil.com',
  'javascript:alert(1)',
  '/login',
  '/login?next=/login',
])('recusa %j e usa /pedidos', (next) => {
  expect(safeNextPath(next)).toBe('/pedidos');
});
