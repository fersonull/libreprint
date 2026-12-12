import { cn } from "@/shared/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  // A tint of the text colour shows up on the page and on cards, in either theme.
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-xl bg-foreground/10 motion-reduce:animate-none", className)} {...props} />;
}

export { Skeleton };
