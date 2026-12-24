import { type ReactNode, useEffect, useRef } from 'react';

/** Mensagem de erro que recebe o foco quando aparece. */
export function Alert({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="rounded-control bg-danger-surface p-control-x text-label text-danger focus:outline focus:outline-focus focus:outline-offset-focus focus:outline-danger"
    >
      {children}
    </div>
  );
}
