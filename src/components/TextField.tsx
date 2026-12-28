import { type InputHTMLAttributes, forwardRef, useId } from 'react';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'id'> {
  label: string;
  error?: string;
  /** Medidas do painel (44 px); o padrão é o do login (48 px). */
  compact?: boolean;
  /** Mantém o rótulo só para leitores de tela. */
  hideLabel?: boolean;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, compact = false, hideLabel = false, ...props },
  ref,
) {
  const id = useId();
  const errorId = `${id}-erro`;

  return (
    <div className={`flex flex-col ${compact ? 'gap-field-gap' : 'gap-label-gap'}`}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-label font-semibold'}>
        {label}
      </label>
      <input
        {...props}
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${compact ? 'min-h-control-compact px-cell-x tablet:text-label' : 'min-h-control px-control-x tablet:text-control'} w-full rounded-control border bg-surface text-control-mobile text-ink placeholder:text-placeholder focus:outline focus:outline-focus focus:outline-offset-focus focus:outline-accent ${error ? 'border-danger' : 'border-line-field'}`}
      />
      {error && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
});
