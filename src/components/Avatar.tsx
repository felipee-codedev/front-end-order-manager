function initials(name: string): string {
  const words = name.split(/[\s._-]+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

/** Iniciais em um círculo, só decorativas: o nome aparece ao lado. */
export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-avatar shrink-0 items-center justify-center rounded-full bg-accent text-caption font-semibold text-surface"
    >
      {initials(name)}
    </span>
  );
}
