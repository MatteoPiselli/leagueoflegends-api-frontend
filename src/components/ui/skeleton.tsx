import { cn } from "@/lib/cn";

/** Placeholder block shown while a section loads. Size it with `className` (h-*, w-*). */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block animate-pulse rounded-lg bg-inset motion-reduce:animate-none", className)}
    />
  );
}
