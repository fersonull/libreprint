/** One headline number on a dashboard. */
export function Stat({ label, value, hint, dot }: { label: string; value: number | string; hint?: string; dot: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-card px-5 py-4">
      <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
        {label}
      </dt>
      <dd className="font-mono text-3xl font-semibold tracking-tight tabular-nums">{value}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}
