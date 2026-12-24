export const HOME_PATH = '/pedidos';
export const LOGIN_PATH = '/login';

/** Barra invertida e caracteres de controle são reinterpretados pelo navegador. */
function hasUnsafeCharacter(value: string): boolean {
  return [...value].some((char) => {
    const code = char.charCodeAt(0);
    return char === '\\' || code < 0x20 || code === 0x7f;
  });
}

/** Destino depois do login: só caminho interno; qualquer outra coisa vai para /pedidos. */
export function safeNextPath(next: string | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || hasUnsafeCharacter(next)) {
    return HOME_PATH;
  }
  try {
    const url = new URL(next, window.location.origin);
    // "/.//site.com" só vira "//site.com" depois de normalizado.
    if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return HOME_PATH;
    if (url.pathname === LOGIN_PATH) return HOME_PATH;
    return url.pathname + url.search + url.hash;
  } catch {
    return HOME_PATH;
  }
}
