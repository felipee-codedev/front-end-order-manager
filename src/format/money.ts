const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const plain = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 2990 vira "R$ 29,90". */
export const formatCents = (cents: number): string => currency.format(cents / 100);

/** 2990 vira "29,90", para preencher um campo. */
export const centsToInput = (cents: number): string => plain.format(cents / 100);

/** "1.234,50", "1234,5" ou "1234" viram centavos; qualquer outra coisa é null. */
export function inputToCents(value: string): number | null {
  const [units = '', fraction, ...rest] = value.trim().split(',');
  if (rest.length > 0 || (fraction !== undefined && !/^\d{1,2}$/.test(fraction))) return null;
  const [first = '', ...groups] = units.split('.');
  if (!/^\d+$/.test(first)) return null;
  if (groups.length > 0 && (first.length > 3 || !groups.every((group) => /^\d{3}$/.test(group)))) {
    return null;
  }
  const cents = Number(first + groups.join('')) * 100 + Number((fraction ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}
