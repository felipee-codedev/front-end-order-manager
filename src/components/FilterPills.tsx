interface FilterPillsProps<Value extends string> {
  /** Nome do grupo para leitores de tela. */
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}

/** Filtro de escolha única, com a opção atual em azul. */
export function FilterPills<Value extends string>({
  label,
  options,
  value,
  onChange,
}: FilterPillsProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-label-gap">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-control-compact min-w-touch rounded-full border px-nav-pad text-label focus-visible:outline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-accent ${option.value === value ? 'border-accent bg-accent font-semibold text-surface' : 'border-line-button bg-surface text-ink'}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
