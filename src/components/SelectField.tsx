import { type SelectHTMLAttributes, useId } from 'react';

interface SelectFieldProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'className' | 'id' | 'children'
> {
  label: string;
  error?: string;
  options: readonly { value: string; label: string }[];
}

export function SelectField({ label, error, options, ...props }: SelectFieldProps) {
  const id = useId();
  const errorId = `${id}-erro`;

  return (
    <div className="flex flex-col gap-field-gap">
      <label htmlFor={id} className="text-label font-semibold">
        {label}
      </label>
      <select
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-control-compact w-full rounded-control border bg-surface px-cell-x text-control-mobile text-ink focus:outline focus:outline-focus focus:outline-offset-focus focus:outline-accent tablet:text-label ${error ? 'border-danger' : 'border-line-field'}`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
