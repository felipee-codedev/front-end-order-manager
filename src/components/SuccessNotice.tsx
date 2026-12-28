import { useEffect } from 'react';

const VISIBLE_MS = 6000;

interface SuccessNoticeProps {
  message: string | null;
  /** Precisa ser estável entre renderizações; senão o tempo recomeça. */
  onExpire: () => void;
}

/**
 * Aviso de sucesso fixo no canto superior direito da janela, que some sozinho e não tira o foco de onde está.
 * A região fica sempre na página para o leitor de tela anunciar a mudança.
 */
export function SuccessNotice({ message, onExpire }: SuccessNoticeProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onExpire, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, onExpire]);

  return (
    <div
      role="status"
      className="pointer-events-none fixed right-page-mobile-x top-card-pad z-modal tablet:right-page-x"
    >
      {message && (
        <p className="rounded-control bg-accent p-control-x text-label font-semibold text-surface shadow-modal">
          {message}
        </p>
      )}
    </div>
  );
}
