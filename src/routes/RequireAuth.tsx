import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { useSession } from '../session/session';
import { HOME_PATH, LOGIN_PATH } from './safeNextPath';

/** Guarda de rotas: só experiência. Quem barra de verdade é a API. */
export function RequireAuth() {
  const session = useSession();
  const { pathname, search } = useLocation();

  if (session.data) return <Outlet />;

  if (session.data === null) {
    const current = pathname + search;
    const query = current === HOME_PATH ? '' : `?${new URLSearchParams({ next: current })}`;
    return <Navigate to={LOGIN_PATH + query} replace />;
  }

  // Falha de rede ou do servidor não significa que a pessoa saiu: permite tentar de novo.
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-form-gap px-page-mobile-x">
      {session.isError && !session.isFetching ? (
        <div className="flex w-full max-w-form flex-col gap-form-gap">
          <Alert>Não foi possível entrar agora. Tente novamente.</Alert>
          <Button type="button" onClick={() => void session.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <p role="status" className="text-label text-ink-secondary">
          Carregando...
        </p>
      )}
    </main>
  );
}
