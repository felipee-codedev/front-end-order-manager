import type { ReactNode } from 'react';

/** Tela de "sem acesso", para respostas 403. */
export function NoAccess({
  message = 'Você não tem permissão para ver esta página ou fazer esta ação.',
  children,
}: {
  message?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-form-gap">
      <header className="flex flex-col gap-title-gap">
        <h1 className="text-title font-bold">Sem acesso</h1>
        <p role="alert" className="text-label text-ink-secondary">
          {message}
        </p>
      </header>
      {children}
    </div>
  );
}
