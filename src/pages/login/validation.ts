export type LoginField = 'email' | 'password';
export type FieldErrors = Partial<Record<LoginField, string>>;

export const EMAIL_INVALID = 'Informe um e-mail válido.';
const EMAIL_REQUIRED = 'Informe o e-mail.';
export const PASSWORD_REQUIRED = 'Informe a senha.';

/** Só ajuda a pessoa; o back end valida de novo. */
export function validateLogin(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!email) errors.email = EMAIL_REQUIRED;
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = EMAIL_INVALID;
  if (!password) errors.password = PASSWORD_REQUIRED;
  return errors;
}
