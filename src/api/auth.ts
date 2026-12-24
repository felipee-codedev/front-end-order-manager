import type { components } from '../types/api';
import { ApiError, request } from './client';

export type Credentials = components['schemas']['LoginRequestSchema'];
export type User = components['schemas']['UserPublicSchema'];

/** Abre a sessão. O cookie HttpOnly é definido pelo back end; o corpo é ignorado de propósito. */
export async function login(credentials: Credentials): Promise<void> {
  await request('/api/v1/auth/token', {
    method: 'POST',
    body: credentials,
    expireSessionOn401: false,
  });
}

/** Encerra a sessão. O back end apaga o cookie HttpOnly; o front não consegue apagá-lo. */
export async function logout(): Promise<void> {
  await request('/api/v1/auth/logout', { method: 'POST' });
}

/** Usuário da sessão atual, ou null se não houver sessão. */
export async function getMe(signal?: AbortSignal): Promise<User | null> {
  try {
    const response = await request('/api/v1/auth/me', { signal, expireSessionOn401: false });
    return (await response.json()) as User;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
