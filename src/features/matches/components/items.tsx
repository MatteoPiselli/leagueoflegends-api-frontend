import Image from "next/image";
import { cn } from "@/lib/cn";
import { itemUrl } from "@/lib/ddragon";

const SIZES = {
  row: { px: 28, slot: "size-7 rounded-md" },
  detail: { px: 22, slot: "size-5.5 rounded-[5px]" },
} as const;

/** The seven slots of a player, the trinket set a little apart. Decorative: Data Dragon gives no name here. */
export function Items({ version, items, size, className }: { version: string; items: number[]; size: keyof typeof SIZES; className?: string }) {
  const { px, slot } = SIZES[size];
  return (
    <div aria-hidden="true" className={cn("flex gap-1", className)}>
      {items.map((item, index) => {
        const url = itemUrl(version, item);
        return (
          <span key={index} className={cn("block shrink-0 overflow-hidden bg-line-strong", slot, index === items.length - 1 && "ml-1")}>
            {url ? <Image src={url} alt="" width={px} height={px} sizes={`${px}px`} className="size-full" /> : null}
          </span>
        );
      })}
    </div>
  );
}
