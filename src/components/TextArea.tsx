import { type TextareaHTMLAttributes, useId } from 'react';

interface TextAreaProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'className' | 'id'
> {
  label: string;
  error?: string;
}

export function TextArea({ label, error, ...props }: TextAreaProps) {
  const id = useId();
  const errorId = `${id}-erro`;

  return (
    <div className="flex flex-col gap-field-gap">
      <label htmlFor={id} className="text-label font-semibold">
        {label}
      </label>
      <textarea
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`h-textarea min-h-control-compact w-full resize-y rounded-control border bg-surface px-cell-x py-text-y text-control-mobile text-ink placeholder:text-placeholder focus:outline focus:outline-focus focus:outline-offset-focus focus:outline-accent tablet:text-label ${error ? 'border-danger' : 'border-line-field'}`}
      />
      {error && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
