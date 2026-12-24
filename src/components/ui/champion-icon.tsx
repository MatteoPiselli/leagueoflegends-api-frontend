import Image from "next/image";
import { cn } from "@/lib/cn";
import { championSquareUrl } from "@/lib/ddragon";

type ChampionIconProps = {
  version: string;
  /** Data Dragon id of the champion, e.g. `MonkeyKing`; nothing when the champion is unknown. */
  championId: string | undefined;
  /** Side in pixels. */
  size: number;
  /** Its size, e.g. `size-10`: the corners are the same at every size. */
  className: string;
};

/**
 * The square portrait of a champion. Decorative: its name is always written next to it.
 * Riot's squares come with a dark frame drawn in: the image is enlarged a little inside its box
 * so that the frame falls outside.
 */
export function ChampionIcon({ version, championId, size, className }: ChampionIconProps) {
  return (
    <span aria-hidden="true" className={cn("block shrink-0 overflow-hidden rounded-lg bg-inset", className)}>
      {championId ? <Image src={championSquareUrl(version, championId)} alt="" width={size} height={size} sizes={`${size}px`} className="size-full scale-[1.14]" /> : null}
    </span>
  );
}
