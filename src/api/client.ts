/** Ponto único de acesso à API. Nenhuma tela chama fetch direto. */

/** Resposta da API com status de erro. Não carrega mensagens técnicas. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Nomes dos campos recusados pela validação (422). */
    readonly fields: readonly string[] = [],
    /** Motivo bruto do 400, só para src/api interpretar. Nunca mostrar na tela. */
    readonly reason: string | null = null,
  ) {
    super('api-error');
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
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

async function readDetail(response: Response): Promise<unknown> {
  try {
    const body = (await response.json()) as { detail?: unknown } | null;
    return body?.detail;
  } catch {
    return undefined;
  }
}

/** `detail` segue HTTPValidationError; o último item de `loc` é o nome do campo. */
function invalidFields(detail: unknown): string[] {
  if (!Array.isArray(detail)) return [];
  return detail.flatMap((item: { loc?: unknown } | null) => {
    const field: unknown = Array.isArray(item?.loc) ? item.loc.at(-1) : undefined;
    return typeof field === 'string' ? [field] : [];
  });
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
  const detail =
    response.status === 400 || response.status === 422 ? await readDetail(response) : undefined;
  throw new ApiError(
    response.status,
    response.status === 422 ? invalidFields(detail) : [],
    response.status === 400 && typeof detail === 'string' ? detail : null,
  );
}
