const COLORS: Record<string, string> = {
  get: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  post: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  delete: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  put: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  patch: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
};

export function MethodBadge({ method }: { method: string }) {
  const color = COLORS[method.toLowerCase()] ?? "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300";
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-xs font-mono font-semibold uppercase tracking-wide ${color}`}>
      {method}
    </span>
  );
}
