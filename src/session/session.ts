import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { type Credentials, getMe, login, logout } from '../api/auth';

const SESSION_KEY = ['session'] as const;

/** Usuário da sessão, só em memória. `data`: usuário, null (sem sessão) ou undefined (verificando). */
export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: ({ signal }) => getMe(signal),
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

/**
 * Entra e carrega o usuário. Não usa useMutation porque o cache de mutações
 * guardaria a senha em memória depois do envio.
 */
export function useSignIn() {
  const queryClient = useQueryClient();
  return useCallback(
    async (credentials: Credentials): Promise<void> => {
      // Um /me anterior ao login não pode sobrescrever a sessão nova.
      await queryClient.cancelQueries({ queryKey: SESSION_KEY });
      await login(credentials);
      const user = await getMe();
      if (!user) throw new Error('session-not-created');
      queryClient.setQueryData(SESSION_KEY, user);
    },
    [queryClient],
  );
}

/** Sai da conta. Só limpa o estado depois que o back end confirma que apagou o cookie. */
export function useSignOut() {
  const queryClient = useQueryClient();
  return useCallback(async (): Promise<void> => {
    await logout();
    expireSession(queryClient);
  }, [queryClient]);
}

/** Limpa tudo que é do usuário; a guarda de rotas leva ao /login. */
export function expireSession(queryClient: QueryClient): void {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== SESSION_KEY[0] });
  queryClient.setQueryData(SESSION_KEY, null);
}
