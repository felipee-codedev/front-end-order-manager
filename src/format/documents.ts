export const onlyDigits = (value: string): string => value.replace(/\D/g, '');

/** CPF e telefone com DDD têm no máximo 11 dígitos. */
const MAX_DIGITS = 11;

/** Máscaras para usar durante a digitação: aceitam valor incompleto e ignoram o que passar de 11 dígitos. */
export function maskCpf(value: string): string {
  const digits = onlyDigits(value).slice(0, MAX_DIGITS);
  const base = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9)]
    .filter(Boolean)
    .join('.');
  return digits.length > 9 ? `${base}-${digits.slice(9)}` : base;
}

export function maskPhone(value: string): string {
  // Um número colado com +55 perde o código do país, não os últimos dígitos.
  const digits = onlyDigits(value.replace(/^\s*\+55/, '')).slice(0, MAX_DIGITS);
  if (digits.length < 3) return digits;
  const local = digits.slice(2);
  const split = digits.length === 11 ? 5 : 4;
  const number = local.length > split ? `${local.slice(0, split)}-${local.slice(split)}` : local;
  return `(${digits.slice(0, 2)}) ${number}`;
}

export const isCpf = (value: string): boolean => onlyDigits(value).length === 11;

/** Confere os dois dígitos verificadores; recusa também os de um só número repetido. */
export function isValidCpf(value: string): boolean {
  const digits = onlyDigits(value);
  if (!isCpf(digits) || /^(\d)\1+$/.test(digits)) return false;
  const checkDigit = (length: number) => {
    const sum = [...digits.slice(0, length)].reduce(
      (total, digit, index) => total + Number(digit) * (length + 1 - index),
      0,
    );
    return ((sum * 10) % 11) % 10;
  };
  return digits.endsWith(`${checkDigit(9)}${checkDigit(10)}`);
}

export const isPhone = (value: string): boolean => [10, 11].includes(onlyDigits(value).length);

/** Para valores já salvos, com ou sem pontuação. Fora do padrão, aparecem como estão. */
export const formatCpf = (value: string): string => (isCpf(value) ? maskCpf(value) : value);

export const formatPhone = (value: string): string => (isPhone(value) ? maskPhone(value) : value);
