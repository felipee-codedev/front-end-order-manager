/** Ponto único de acesso à API. Nenhuma tela chama fetch direto. */

/** Resposta da API com status de erro. Não carrega mensagens técnicas. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Nomes dos campos recusados pela validação (422). */
    readonly fields: readonly string[] = [],
  ) {
    super('api-error');
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
  /** Use false quando o 401 tem significado próprio (login e /me). */
  expireSessionOn401?: boolean;
}

let unauthorizedHandler: () => void = () => undefined;

/** Define o que acontece quando qualquer chamada recebe 401 (sessão expirada). */
export function onUnauthorized(handler: () => void): void {
  unauthorizedHandler = handler;
}

/** `detail` segue HTTPValidationError; o último item de `loc` é o nome do campo. */
async function readInvalidFields(response: Response): Promise<string[]> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (!Array.isArray(body.detail)) return [];
    return body.detail.flatMap((item: { loc?: unknown } | null) => {
      const field: unknown = Array.isArray(item?.loc) ? item.loc.at(-1) : undefined;
      return typeof field === 'string' ? [field] : [];
    });
  } catch {
    return [];
  }
}

export async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  const { method = 'GET', body, signal, expireSessionOn401 = true } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'pedix',
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(path, {
    method,
    headers,
    credentials: 'include',
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });

  if (response.ok) return response;
  if (response.status === 401 && expireSessionOn401) unauthorizedHandler();
  throw new ApiError(
    response.status,
    response.status === 422 ? await readInvalidFields(response) : [],
  );
}
