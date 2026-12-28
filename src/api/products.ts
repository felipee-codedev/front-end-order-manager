import type { components } from '../types/api';
import { ApiError, request } from './client';

type ApiProduct = components['schemas']['ProductPublicSchema'];
type ApiProductList = components['schemas']['ProductPublicListSchema'];
type ApiProductInput = components['schemas']['ProductSchema'];

export type ProductType = components['schemas']['ProductType'];

/** O que a pessoa preenche. Preço em centavos inteiros. */
export interface ProductInput {
  name: string;
  code: string;
  type: ProductType;
  priceCents: number;
  amount: number;
  description: string | null;
}

export interface Product extends ProductInput {
  id: number;
}

export interface ProductPage {
  products: Product[];
  hasNext: boolean;
}

export const PAGE_SIZE = 10;
const PRODUCTS = '/api/v1/products/';

/** "29.90" vira 2990, só com inteiros; casas além da segunda são arredondadas. */
export function decimalToCents(value: string): number {
  const negative = value.startsWith('-');
  const [units = '', fraction = '', ...rest] = (negative ? value.slice(1) : value).split('.');
  if (!/^\d+$/.test(units) || !/^\d*$/.test(fraction) || rest.length > 0) {
    throw new Error('invalid-price');
  }
  const cents = Number(units) * 100 + Number(fraction.slice(0, 2).padEnd(2, '0'));
  const rounded = Number(fraction.charAt(2)) >= 5 ? cents + 1 : cents;
  return negative ? -rounded : rounded;
}

/** 2990 vira "29.90". */
export function centsToDecimal(cents: number): string {
  const digits = String(Math.abs(cents)).padStart(3, '0');
  return `${cents < 0 ? '-' : ''}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

const fromApi = (product: ApiProduct): Product => ({
  id: product.id,
  name: product.name_product,
  code: product.code_product,
  type: product.type,
  priceCents: decimalToCents(product.price),
  amount: product.amount,
  description: product.description ?? null,
});

const toApi = (input: ProductInput): ApiProductInput => ({
  name_product: input.name,
  code_product: input.code,
  type: input.type,
  price: centsToDecimal(input.priceCents),
  amount: input.amount,
  description: input.description,
});

async function fetchProducts(
  search: string,
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<ApiProduct[]> {
  const query = new URLSearchParams({ offset: String(offset), limit: String(limit) });
  if (search) query.set('search', search);
  const response = await request(`${PRODUCTS}?${query}`, { signal });
  return ((await response.json()) as ApiProductList).products;
}

/** `page` começa em 0. A API não informa o total: uma página cheia consulta o item seguinte. */
export async function listProducts(
  search: string,
  page: number,
  signal?: AbortSignal,
): Promise<ProductPage> {
  const offset = page * PAGE_SIZE;
  const products = await fetchProducts(search, offset, PAGE_SIZE, signal);
  const hasNext =
    products.length === PAGE_SIZE &&
    (await fetchProducts(search, offset + PAGE_SIZE, 1, signal)).length > 0;
  return { products: products.map(fromApi), hasNext };
}

export async function createProduct(input: ProductInput): Promise<void> {
  await request(PRODUCTS, { method: 'POST', body: toApi(input) });
}

export async function updateProduct(id: number, input: ProductInput): Promise<void> {
  await request(`${PRODUCTS}${id}`, { method: 'PUT', body: toApi(input) });
}

export async function deleteProduct(id: number): Promise<void> {
  await request(`${PRODUCTS}${id}`, { method: 'DELETE' });
}

export type ProductFailure =
  | { kind: 'name-taken' | 'code-taken' | 'in-use' | 'not-found' | 'forbidden' | 'unknown' }
  | { kind: 'invalid'; fields: (keyof ProductInput)[] };

/** Textos do back end (fora do openapi.json). Se mudarem, a falha vira "unknown". */
const REASONS = new Map<string, 'name-taken' | 'code-taken' | 'in-use'>([
  ['Name product already exists', 'name-taken'],
  ['Product code already exists', 'code-taken'],
  ['Code product already exists', 'code-taken'],
  ['Cannot delete product with associated order items', 'in-use'],
]);

const FIELDS = new Map<string, keyof ProductInput>([
  ['name_product', 'name'],
  ['code_product', 'code'],
  ['type', 'type'],
  ['price', 'priceCents'],
  ['amount', 'amount'],
  ['description', 'description'],
]);

/** Traduz o erro da API para um motivo que a tela conhece. */
export function productFailure(error: unknown): ProductFailure {
  if (!(error instanceof ApiError)) return { kind: 'unknown' };
  if (error.status === 403) return { kind: 'forbidden' };
  if (error.status === 404) return { kind: 'not-found' };
  if (error.status === 400) return { kind: REASONS.get(error.reason ?? '') ?? 'unknown' };
  if (error.status === 422) {
    const fields = error.fields.flatMap((field) => FIELDS.get(field) ?? []);
    if (fields.length > 0) return { kind: 'invalid', fields };
  }
  return { kind: 'unknown' };
}
