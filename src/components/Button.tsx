import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** Mostra o indicador e bloqueia o botão. */
  loading?: boolean;
}

export function Button({ loading = false, disabled, children, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading}
      className="flex min-h-control w-full items-center justify-center gap-label-gap rounded-control bg-accent px-control-x text-control font-semibold text-surface focus-visible:outline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-accent disabled:cursor-not-allowed"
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
