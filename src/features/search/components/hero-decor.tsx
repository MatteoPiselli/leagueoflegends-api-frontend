import { RIBBON, RIBBON_FOLD } from "@/components/ui/logo";
import { cn } from "@/lib/cn";

function Ribbon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 300 280" aria-hidden="true" className={cn("pointer-events-none absolute", className)}>
      <polyline points={RIBBON} fill="none" className="stroke-brand" strokeWidth="44" strokeLinejoin="bevel" />
      <line {...RIBBON_FOLD} stroke="#6e0814" strokeWidth="44" />
    </svg>
  );
}

/** The logo's ribbon, twice, large and faint, behind the home header. */
export function HeroDecor() {
  return (
    <>
      <Ribbon className="top-10 -left-35 h-98 w-105 opacity-8" />
      <Ribbon className="-top-15 -right-40 h-145 w-155 opacity-12" />
    </>
  );
}
