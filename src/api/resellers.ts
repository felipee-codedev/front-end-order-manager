import type { components } from '../types/api';
import { ApiError, request } from './client';

type ApiResellerList = components['schemas']['ResellerListPublicSchema'];

export type Reseller = components['schemas']['ResellerPublicSchema'];
export type ResellerCity = components['schemas']['ResellerCity'];
export type ResellerState = components['schemas']['ResellerState'];
export type ResellerCommission = components['schemas']['ResellerCommission'];

/** O que a pessoa preenche. CPF e telefone só com dígitos, como texto. */
export type ResellerInput = components['schemas']['ResellerSchema'];

export interface ResellerPage {
  resellers: Reseller[];
  hasNext: boolean;
}

export interface ResellerFilter {
  search: string;
  /** null traz ativos e inativos. */
  active: boolean | null;
}

export const PAGE_SIZE = 10;
const RESELLERS = '/api/v1/resellers/';

async function fetchResellers(
  { search, active }: ResellerFilter,
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<Reseller[]> {
  const query = new URLSearchParams({ offset: String(offset), limit: String(limit) });
  if (search) query.set('search', search);
  if (active !== null) query.set('status_active', String(active));
  const response = await request(`${RESELLERS}?${query}`, { signal });
  return ((await response.json()) as ApiResellerList).resellers;
}

/** `page` começa em 0. A API não informa o total: uma página cheia consulta o item seguinte. */
export async function listResellers(
  filter: ResellerFilter,
  page: number,
  signal?: AbortSignal,
): Promise<ResellerPage> {
  const offset = page * PAGE_SIZE;
  const resellers = await fetchResellers(filter, offset, PAGE_SIZE, signal);
  const hasNext =
    resellers.length === PAGE_SIZE &&
    (await fetchResellers(filter, offset + PAGE_SIZE, 1, signal)).length > 0;
  return { resellers, hasNext };
}

export async function createReseller(input: ResellerInput): Promise<void> {
  await request(RESELLERS, { method: 'POST', body: input });
}

export async function updateReseller(id: number, input: ResellerInput): Promise<void> {
  await request(`${RESELLERS}${id}`, { method: 'PUT', body: input });
}

export async function deleteReseller(id: number): Promise<void> {
  await request(`${RESELLERS}${id}`, { method: 'DELETE' });
}

type Reason = 'name-taken' | 'cpf-taken' | 'phone-taken' | 'email-taken' | 'in-use';

export type ResellerFailure =
  | { kind: Reason | 'not-found' | 'forbidden' | 'unknown' }
  | { kind: 'invalid'; fields: string[] };

/** Textos do back end (fora do openapi.json). Se mudarem, a falha vira "unknown". */
const REASONS = new Map<string, Reason>([
  ['Reseller Already exists', 'name-taken'],
  ['CPF Already exists', 'cpf-taken'],
  ['Phone Already exists', 'phone-taken'],
  ['Email Already exists', 'email-taken'],
  ['Name already exist', 'name-taken'],
  ['CPF already exist', 'cpf-taken'],
  ['Phone already exist', 'phone-taken'],
  ['Email already exist', 'email-taken'],
  ['Cannot delete reseller with associated order', 'in-use'],
]);

/** Traduz o erro da API para um motivo que a tela conhece. */
export function resellerFailure(error: unknown): ResellerFailure {
  if (!(error instanceof ApiError)) return { kind: 'unknown' };
  if (error.status === 403) return { kind: 'forbidden' };
  if (error.status === 404) return { kind: 'not-found' };
  if (error.status === 400) return { kind: REASONS.get(error.reason ?? '') ?? 'unknown' };
  if (error.status === 422) return { kind: 'invalid', fields: [...error.fields] };
  return { kind: 'unknown' };
}
