/** A ticket's first document by name, plus how many more. `names` is newline-separated, as TicketSummary has it. */
export function DocumentNames({ names, className = "" }: { names: string; className?: string }) {
  const [first, ...rest] = names.split("\n").filter(Boolean);
  return (
    <span className={`flex min-w-0 items-baseline gap-1.5 ${className}`} title={names}>
      <span className="truncate">{first}</span>
      {rest.length > 0 && <span className="shrink-0 text-muted-foreground">+{rest.length} more</span>}
    </span>
  );
}
