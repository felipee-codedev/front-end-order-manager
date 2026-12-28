import { type ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from './IconButton';
import { CloseIcon } from './icons';

const FOCUSABLE =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]';

interface ModalProps {
  title: string;
  description?: string;
  /** Largura menor, para confirmações. */
  narrow?: boolean;
  /** Enquanto uma requisição está em andamento, o modal não fecha. */
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Diálogo com foco preso; no celular, folha que sobe da base. O foco inicial vai para o
 * elemento com data-initial-focus e volta ao botão de origem quando o modal fecha.
 */
export function Modal({
  title,
  description,
  narrow = false,
  busy = false,
  onClose,
  children,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const origin = document.activeElement;
    const panel = panelRef.current;
    (panel?.querySelector<HTMLElement>('[data-initial-focus]') ?? panel)?.focus();
    document.body.classList.add('overflow-hidden');
    return () => {
      document.body.classList.remove('overflow-hidden');
      if (origin instanceof HTMLElement) origin.focus();
    };
  }, []);

  // No documento, e não no painel: um botão bloqueado durante o envio perde o foco para a página.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) onClose();
      if (event.key !== 'Tab') return;

      const focusable = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
      const [from, to] = event.shiftKey
        ? [focusable[0], focusable.at(-1)]
        : [focusable.at(-1), focusable[0]];
      const active = document.activeElement;
      if (active === from || !focusable.some((element) => element === active)) {
        event.preventDefault();
        to?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [busy, onClose]);

  return createPortal(
    <div className="fixed inset-0 z-modal flex items-end justify-center bg-overlay tablet:items-center tablet:p-modal-pad">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`flex max-h-full w-full animate-sheet flex-col overflow-hidden rounded-t-modal bg-surface shadow-modal outline-none motion-reduce:animate-none tablet:animate-none tablet:rounded-modal ${narrow ? 'tablet:max-w-confirm' : 'tablet:max-w-modal'}`}
      >
        <header className="flex items-start justify-between gap-grid-gap pl-modal-pad pr-nav-pad pt-nav-pad">
          <div className="flex min-w-0 flex-col gap-title-gap pt-label-gap">
            <h2 id={titleId} className="text-modal-title font-bold">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="break-words text-label text-ink-secondary">
                {description}
              </p>
            )}
          </div>
          <IconButton label="Fechar" disabled={busy} onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </header>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Botões do modal; no celular, um por linha com a ação principal em cima. */
export function ModalFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="flex flex-col-reverse gap-cell-x border-t border-line-soft px-modal-pad pb-modal-pad pt-nav-pad tablet:flex-row tablet:justify-end">
      {children}
    </footer>
  );
}
