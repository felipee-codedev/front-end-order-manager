import { vi } from 'vitest';
import type { User } from '../api/auth';

export const USER: User = {
  id: 1,
  username: 'ana',
  email: 'ana@empresa.com',
  created_at: '2026-01-01T00:00:00Z',
  update_at: '2026-01-01T00:00:00Z',
};

export const json = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status });

type RouteReply = (path: string, init: RequestInit) => Response | Promise<Response>;
type Reply = () => Response | Promise<Response>;

/** Rede simulada: o /me responde 401 até o login dar certo. */
export function stubApi(
  options: {
    token?: Reply;
    me?: Reply;
    logout?: Reply;
    /** Todas as rotas de /api/v1/products/. */
    products?: RouteReply;
    /** Todas as rotas de /api/v1/resellers/. */
    resellers?: RouteReply;
    loggedIn?: boolean;
  } = {},
) {
  let loggedIn = options.loggedIn ?? false;
  const fetchMock = vi.fn<(path: string, init: RequestInit) => Promise<Response>>(
    async (path, init) => {
      if (path === '/api/v1/auth/token') {
        const response = await (options.token ?? (() => json(200)))();
        loggedIn = response.ok;
        return response;
      }
      if (path === '/api/v1/auth/me') {
        if (options.me) return options.me();
        return loggedIn ? json(200, USER) : json(401);
      }
      if (path === '/api/v1/auth/logout') {
        const response = await (options.logout ?? (() => json(200)))();
        if (response.ok) loggedIn = false;
        return response;
      }
      if (path.startsWith('/api/v1/products/') && options.products) {
        return options.products(path, init);
      }
      if (path.startsWith('/api/v1/resellers/') && options.resellers) {
        return options.resellers(path, init);
      }
      throw new Error(`rota não simulada: ${path}`);
    },
  );
  vi.stubGlobal('fetch', fetchMock);
  return {
    fetchMock,
    calls: (path: string) => fetchMock.mock.calls.filter(([called]) => called === path),
  };
}
