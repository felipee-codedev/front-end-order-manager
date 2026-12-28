import type { ProductInput, ProductType } from '../../api/products';
import { inputToCents } from '../../format/money';

export type ProductField = keyof ProductInput;
export type FieldErrors = Partial<Record<ProductField, string>>;

/** Únicas categorias que a API aceita. */
export const CATEGORIES: readonly { value: ProductType; label: string }[] = [
  { value: 'prata', label: 'Prata' },
  { value: 'banhado a ouro', label: 'Banhado a ouro' },
];

export const categoryLabel = (type: ProductType): string =>
  CATEGORIES.find(({ value }) => value === type)?.label ?? type;

/** Ordem dos campos na tela: o foco vai para o primeiro com erro. */
export const FIELD_ORDER: readonly ProductField[] = [
  'name',
  'code',
  'type',
  'priceCents',
  'amount',
  'description',
];

/** Mensagens para campos recusados aqui ou pela API (422). */
export const INVALID: Record<ProductField, string> = {
  name: 'Informe um nome válido.',
  code: 'Informe um código válido.',
  type: 'Escolha uma categoria.',
  priceCents: 'Informe um preço válido, como 29,90.',
  amount: 'Informe um número inteiro, a partir de 0.',
  description: 'Informe uma descrição válida.',
};

/** Só ajuda a pessoa; o back end valida de novo. */
export function readProductForm(
  form: FormData,
): { ok: true; input: ProductInput } | { ok: false; errors: FieldErrors } {
  const text = (field: ProductField) => String(form.get(field) ?? '').trim();
  const name = text('name');
  const code = text('code');
  const type = CATEGORIES.find(({ value }) => value === text('type'))?.value;
  const priceCents = inputToCents(text('priceCents'));
  const amountText = text('amount');
  const amount = /^\d+$/.test(amountText) ? Number(amountText) : NaN;

  const errors: FieldErrors = {};
  if (!name) errors.name = 'Informe o nome do produto.';
  if (!code) errors.code = 'Informe o código do produto.';
  if (!type) errors.type = INVALID.type;
  if (!text('priceCents')) errors.priceCents = 'Informe o preço.';
  else if (priceCents === null) errors.priceCents = INVALID.priceCents;
  if (!amountText) errors.amount = 'Informe o estoque disponível.';
  else if (!Number.isSafeInteger(amount)) errors.amount = INVALID.amount;

  if (Object.keys(errors).length > 0 || !type || priceCents === null) return { ok: false, errors };
  return {
    ok: true,
    input: { name, code, type, priceCents, amount, description: text('description') || null },
  };
}
