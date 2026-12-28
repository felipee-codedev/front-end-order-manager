import type { ButtonHTMLAttributes } from 'react';

type Variant = 'accent' | 'danger' | 'plain';

const VARIANTS = new Map<Variant, string>([
  ['accent', 'bg-selection text-accent'],
  ['danger', 'bg-danger-surface text-danger'],
  ['plain', 'text-ink-secondary'],
]);

interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'aria-label'
> {
  /** Vira aria-label: o ícone sozinho não tem nome. */
  label: string;
  variant?: Variant;
}

export function IconButton({ label, variant = 'plain', children, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      {...props}
      aria-label={label}
      className={`${VARIANTS.get(variant)} flex size-touch shrink-0 items-center justify-center rounded-control focus-visible:outline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-accent disabled:cursor-not-allowed`}
    >
      {children}
    </button>
  );
}
