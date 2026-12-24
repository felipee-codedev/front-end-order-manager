import { type InputHTMLAttributes, forwardRef, useId } from 'react';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'id'> {
  label: string;
  error?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, ...props },
  ref,
) {
  const id = useId();
  const errorId = `${id}-erro`;

  return (
    <div className="flex flex-col gap-label-gap">
      <label htmlFor={id} className="text-label font-semibold">
        {label}
      </label>
      <input
        {...props}
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-control w-full rounded-control border bg-surface px-control-x text-control-mobile text-ink placeholder:text-placeholder focus:outline focus:outline-focus focus:outline-offset-focus focus:outline-accent tablet:text-control ${error ? 'border-danger' : 'border-line-field'}`}
      />
      {error && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
});
