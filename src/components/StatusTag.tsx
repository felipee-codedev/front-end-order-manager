import type { ReactNode } from 'react';

type Tone = 'positive' | 'negative';

const TONES = new Map<Tone, string>([
  ['positive', 'bg-positive-surface text-positive'],
  ['negative', 'bg-danger-surface text-danger'],
]);

/** Etiqueta de situação. O texto sempre aparece: a cor nunca é o único sinal. */
export function StatusTag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`${TONES.get(tone)} inline-block whitespace-nowrap rounded-full px-text-y py-title-gap text-table-head font-semibold`}
    >
      {children}
    </span>
  );
}
