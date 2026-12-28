import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger';

const VARIANTS = new Map<Variant, string>([
  ['primary', 'bg-accent text-surface'],
  ['secondary', 'border border-line-button bg-surface text-ink disabled:text-placeholder'],
  ['danger', 'bg-danger-surface text-danger'],
]);

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** Mostra o indicador e bloqueia o botão. */
  loading?: boolean;
  variant?: Variant;
  /** Medidas do painel: 44 px, largura toda só no celular. O padrão é o do login. */
  compact?: boolean;
}

export function Button({
  loading = false,
  variant = 'primary',
  compact = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const size = compact
    ? 'min-h-control-compact px-button-x text-label tablet:w-auto'
    : 'min-h-control px-control-x text-control';

  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`${size} ${VARIANTS.get(variant)} flex w-full items-center justify-center gap-label-gap whitespace-nowrap rounded-control font-semibold focus-visible:outline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-accent disabled:cursor-not-allowed`}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-spinner animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
        />
      )}
      {children}
    </button>
  );
}
