import Image from "next/image";
import { cn } from "@/lib/cn";
import { championSquareUrl } from "@/lib/ddragon";

type ChampionIconProps = {
  version: string;
  /** Data Dragon id of the champion, e.g. `MonkeyKing`; nothing when the champion is unknown. */
  championId: string | undefined;
  /** Side in pixels. */
  size: number;
  /** Size and corners, e.g. `size-10 rounded-[10px]`. */
  className: string;
};

/** The square portrait of a champion. Decorative: its name is always written next to it. */
export function ChampionIcon({ version, championId, size, className }: ChampionIconProps) {
  if (!championId) return <span aria-hidden="true" className={cn("block shrink-0 bg-inset", className)} />;
  return <Image src={championSquareUrl(version, championId)} alt="" width={size} height={size} sizes={`${size}px`} className={cn("shrink-0 bg-inset", className)} />;
}
