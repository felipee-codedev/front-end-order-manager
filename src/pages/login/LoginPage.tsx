import { type FormEvent, useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { HOME_PATH, safeNextPath } from '../../routes/safeNextPath';
import { useSession, useSignIn } from '../../session/session';
import { PresentationPanel } from './PresentationPanel';
import { EMAIL_INVALID, type FieldErrors, PASSWORD_REQUIRED, validateLogin } from './validation';

const WRONG_CREDENTIALS = 'E-mail ou senha incorretos';
const TOO_MANY_ATTEMPTS = 'Muitas tentativas. Tente novamente em alguns minutos.';
const GENERIC_FAILURE = 'Não foi possível entrar agora. Tente novamente.';

function messageFor(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) return WRONG_CREDENTIALS;
  if (error instanceof ApiError && error.status === 429) return TOO_MANY_ATTEMPTS;
  return GENERIC_FAILURE;
}

function rejectedFields(error: unknown): FieldErrors {
  if (!(error instanceof ApiError) || error.status !== 422) return {};
  return {
    ...(error.fields.includes('email') && { email: EMAIL_INVALID }),
    ...(error.fields.includes('password') && { password: PASSWORD_REQUIRED }),
  };
}

export function LoginPage() {
  const session = useSession();
  const signIn = useSignIn();
  const [searchParams] = useSearchParams();

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);

  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Quem já estava logado vai para /pedidos; quem entrou por aqui segue o "next" válido.
  if (session.data) {
    return <Navigate to={attempted ? safeNextPath(searchParams.get('next')) : HOME_PATH} replace />;
  }

  function showFieldErrors(errors: FieldErrors): boolean {
    setFieldErrors(errors);
    const firstInvalid = errors.email ? emailRef : errors.password ? passwordRef : null;
    firstInvalid?.current?.focus();
    return firstInvalid !== null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const email = emailRef.current?.value.trim() ?? '';
    const password = passwordRef.current?.value ?? '';
    setFormError(null);
    if (showFieldErrors(validateLogin(email, password))) return;

    inFlight.current = true;
    setAttempted(true);
    setSubmitting(true);
    try {
      await signIn({ email, password });
    } catch (error) {
      // A senha não fica na tela nem na memória depois de um envio sem sucesso.
      if (passwordRef.current) passwordRef.current.value = '';
      if (!showFieldErrors(rejectedFields(error))) setFormError(messageFor(error));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      <PresentationPanel />
      <main className="flex flex-1 items-start justify-center px-page-mobile-x py-page-mobile-y tablet:items-center tablet:p-form-side">
        <div className="flex w-full flex-col gap-form-gap tablet:max-w-form">
          <p className="text-logo font-bold text-accent tablet:hidden">Pedix</p>
          <header className="flex flex-col gap-title-gap">
            <h1 className="text-title font-bold">Entrar na sua conta</h1>
            <p className="text-label text-ink-secondary">
              Acesse o painel para cadastrar e acompanhar pedidos.
            </p>
          </header>
          <form
            noValidate
            onSubmit={(event) => void handleSubmit(event)}
            className="flex flex-col gap-form-gap"
          >
            {formError && <Alert>{formError}</Alert>}
            <TextField
              ref={emailRef}
              label="E-mail"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="nome@empresa.com"
              required
              error={fieldErrors.email}
              onChange={() => setFieldErrors((errors) => ({ ...errors, email: undefined }))}
            />
            <TextField
              ref={passwordRef}
              label="Senha"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Digite sua senha"
              required
              error={fieldErrors.password}
              onChange={() => setFieldErrors((errors) => ({ ...errors, password: undefined }))}
            />
            <Button type="submit" loading={submitting}>
              {submitting ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
