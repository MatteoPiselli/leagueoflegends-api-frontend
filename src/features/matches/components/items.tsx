"use client";

import Image from "next/image";
import { cn } from "@/lib/cn";
import { itemUrl } from "@/lib/ddragon";
import { TipSlot, useTips } from "./tips";

const SIZES = {
  row: { px: 28, slot: "size-7 rounded-md" },
  detail: { px: 20, slot: "size-5 rounded" },
} as const;

/**
 * The seven slots of a player: six items in two rows of three, and the trinket next to them,
 * halfway up. Each image carries the name of its item when Data Dragon gave it, and shows its
 * tip under the pointer.
 */
export function Items({ version, items, size, className }: { version: string; items: number[]; size: keyof typeof SIZES; className?: string }) {
  const tips = useTips();
  const { px, slot } = SIZES[size];
  const draw = (id: number, key: number) => {
    const url = itemUrl(version, id);
    const item = tips?.item(id);
    return (
      <TipSlot key={key} tip={item && { icon: url, name: item.name, gold: item.gold, lines: item.text }} className={cn("block shrink-0 overflow-hidden bg-line-strong", slot)}>
        {url ? <Image src={url} alt={item?.name ?? ""} width={px} height={px} sizes={`${px}px`} className="size-full" /> : null}
      </TipSlot>
    );
  };
  const trinket = items.at(-1);
  return (
    <div className={cn("flex shrink-0 items-center gap-2", className)}>
      <div className="grid grid-cols-3 gap-1">{items.slice(0, -1).map(draw)}</div>
      {trinket === undefined ? null : draw(trinket, items.length)}
    </div>
  );
}
