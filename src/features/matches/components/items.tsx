"use client";

import Image from "next/image";
import { cn } from "@/lib/cn";
import { itemUrl } from "@/lib/ddragon";
import { ItemSlot, useItemTips } from "./item-tips";

const SIZES = {
  row: { px: 28, slot: "size-7 rounded-md" },
  detail: { px: 22, slot: "size-5.5 rounded-[5px]" },
} as const;

/**
 * The seven slots of a player: six items in two rows of three, and the trinket next to them,
 * halfway up. Each image carries the name of its item when Data Dragon gave it, and shows its
 * tip under the pointer.
 */
export function Items({ version, items, size, className }: { version: string; items: number[]; size: keyof typeof SIZES; className?: string }) {
  const tips = useItemTips();
  const { px, slot } = SIZES[size];
  const draw = (item: number, key: number) => {
    const url = itemUrl(version, item);
    return (
      <ItemSlot key={key} id={item} className={cn("block shrink-0 overflow-hidden bg-line-strong", slot)}>
        {url ? <Image src={url} alt={tips?.find(item)?.name ?? ""} width={px} height={px} sizes={`${px}px`} className="size-full" /> : null}
      </ItemSlot>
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
