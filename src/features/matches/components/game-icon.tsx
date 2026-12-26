import Image from "next/image";
import { cn } from "@/lib/cn";
import { runeUrl, spellUrl, type GameIcon } from "@/lib/ddragon";
import { TipSlot } from "./tips";

// As tall as an item in a row of the list. In the detail two of them, 4 px apart, are as tall as the portrait of 32 px.
const SIZES = {
  row: { px: 28, slot: "size-7 bg-canvas", square: "rounded-md" },
  detail: { px: 14, slot: "size-3.5 bg-line-strong", square: "rounded" },
} as const;

type GameIconSlotProps = {
  /** A summoner spell, a keystone, or the emblem of a rune tree. */
  kind: "spell" | "keystone" | "tree";
  /** Nothing for one Data Dragon does not name: the slot stays, empty. */
  icon: GameIcon | null | undefined;
  version: string;
  size: keyof typeof SIZES;
};

/** A summoner spell or a rune in its slot: its image, named for a screen reader, and its tip under the pointer or a finger. */
export function GameIconSlot({ kind, icon, version, size }: GameIconSlotProps) {
  const { px, slot, square } = SIZES[size];
  const url = icon ? (kind === "spell" ? spellUrl(version, icon.image) : runeUrl(icon.image)) : null;
  // The emblem of a tree fills its file: a little room keeps it the size of a keystone, where there is room for it.
  const inset = kind === "tree" && size === "row";
  return (
    <TipSlot tip={icon && url ? { icon: url, name: icon.name } : undefined} className={cn("block overflow-hidden", slot, kind === "spell" ? square : "rounded-full")}>
      {icon && url ? <Image src={url} alt={icon.name} width={px} height={px} sizes={`${px}px`} className={cn("size-full", inset && "p-1")} /> : null}
    </TipSlot>
  );
}
