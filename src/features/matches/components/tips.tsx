"use client";

import Image from "next/image";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { STAT_ICONS, statIconsUrl } from "@/lib/cdragon";
import type { GameItem } from "@/lib/ddragon";
import { formatWhole } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { readItemStat } from "@/lib/item-stats";
import type { ItemLine, TextTone } from "@/lib/item-text";

/** Width of a tip, and the room kept between it and the edges of the window or its slot. */
const WIDTH = 288;
const MARGIN = 8;

const TONES: Record<TextTone, string> = {
  plain: "",
  strong: "text-gold",
  title: "font-semibold text-ink",
  // The colours are named after the statistic whose icon has them: ability power is the purple
  // of `stat-magic`, magic damage and mana the blue of `stat-mana`.
  physical: "text-stat-physical",
  lethal: "text-stat-lethal",
  ability: "text-stat-magic",
  magic: "text-stat-mana",
  health: "text-stat-health",
  pale: "text-stat-pale",
};

/** What a tip shows: an item with its price and its text, a spell or a rune with its name alone. */
export type TipContent = {
  /** Address of the image drawn next to the name; `null` without one. */
  icon: string | null;
  name: string;
  /** Price in the shop; nothing is written for 0, or without one. */
  gold?: number;
  /** Statistics and effects, line by line. */
  lines?: ItemLine[];
};

type Shown = { tip: TipContent; anchor: DOMRect };

type Tips = {
  /** What Data Dragon says of an item; nothing for one it does not know. */
  item: (id: number) => GameItem | undefined;
  show: (tip: TipContent, element: Element) => void;
  hide: () => void;
};

const Context = createContext<Tips | null>(null);

/** The tips of the list this slot is drawn in; `null` outside one: the slot is then drawn alone. */
export const useTips = () => useContext(Context);

const STAT_ICON = 16;
// The drawing, not its cell, fills the 16 px.
const SHEET = STAT_ICON / STAT_ICONS.drawing;

/** A line of the tip: a statistic the game has an icon for, drawn with it, or the text as it is. */
function Line({ line }: { line: ItemLine }) {
  const stat = readItemStat(line);
  if (!stat) {
    return (
      <p>
        {line.map((segment, part) => (
          <span key={part} className={TONES[segment.tone]}>
            {segment.text}
          </span>
        ))}
      </p>
    );
  }
  const [column, row] = stat.icon;
  return (
    <p className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="size-4 shrink-0 bg-no-repeat"
        style={{
          backgroundImage: `url(${statIconsUrl})`,
          backgroundSize: `${STAT_ICONS.width * SHEET}px ${STAT_ICONS.height * SHEET}px`,
          backgroundPosition: `${-column * STAT_ICONS.cell * SHEET}px ${-row * STAT_ICONS.cell * SHEET}px`,
        }}
      />
      <span>
        <strong className={cn("font-semibold", stat.ink)}>{stat.figure}</strong> {stat.label}
      </span>
    </p>
  );
}

/** Marks a slot, so that a touch on one is told from a touch elsewhere. */
const SLOT = "data-tip-slot";

/** The tip itself, fixed to the window: a row of the list cuts what overflows it. */
function Tip({ shown }: { shown: Shown }) {
  const { tip, anchor } = shown;
  const card = useRef<HTMLDivElement>(null);
  /** Where the card goes once its height is known; hidden until then. */
  const [top, setTop] = useState<number | null>(null);
  const width = Math.min(WIDTH, window.innerWidth - 2 * MARGIN);
  const left = Math.max(MARGIN, Math.min(anchor.left + anchor.width / 2 - width / 2, window.innerWidth - width - MARGIN));
  useLayoutEffect(() => {
    const height = card.current?.offsetHeight ?? 0;
    // Above its slot when it fits there, under it otherwise; never past an edge of the window.
    const above = anchor.top - MARGIN - height;
    const wanted = above >= MARGIN ? above : anchor.bottom + MARGIN;
    setTop(Math.max(MARGIN, Math.min(wanted, window.innerHeight - height - MARGIN)));
  }, [anchor, tip]);
  return (
    <div
      ref={card}
      role="tooltip"
      style={{ left, width, top: top ?? 0, visibility: top === null ? "hidden" : undefined }}
      className="pointer-events-none fixed z-50 flex flex-col gap-3 rounded-xl border border-line-strong bg-surface p-3 text-[13px] leading-snug text-ink-secondary shadow-xl shadow-canvas"
    >
      <div className="flex items-center gap-3">
        {tip.icon ? <Image src={tip.icon} alt="" width={40} height={40} sizes="40px" className="size-10 shrink-0 rounded-lg" /> : null}
        <div className="flex min-w-0 flex-col">
          <strong className="font-display text-base font-semibold text-ink">{tip.name}</strong>
          {tip.gold ? <span className="font-semibold text-gold">{fr.profile.matches.itemGold(formatWhole(tip.gold))}</span> : null}
        </div>
      </div>
      {tip.lines?.length ? (
        <div className="flex flex-col gap-1">
          {tip.lines.map((line, index) => (
            <Line key={index} line={line} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

type TipsProviderProps = {
  children: ReactNode;
  /** The items of the matches listed, by their id. */
  items: Record<number, GameItem>;
};

/**
 * Draws the one tip of a list of matches: the one of the item, the spell or the rune under the
 * pointer. It also holds what Data Dragon says of the items, in one table for the whole list:
 * the same item sits in many rows. A spell or a rune comes with its name, and needs no table.
 */
export function TipsProvider({ children, items }: TipsProviderProps) {
  const [shown, setShown] = useState<Shown | null>(null);
  const hide = useCallback(() => setShown(null), []);
  const tips = useMemo<Tips>(
    () => ({
      item: (id) => items[id],
      show: (tip, element) => setShown({ tip, anchor: element.getBoundingClientRect() }),
      hide,
    }),
    [items, hide],
  );
  // The tip is fixed to the window: once the page moves under it, it no longer points at its slot.
  // A finger leaves no pointer on the slot: its tip stays until a touch elsewhere.
  useEffect(() => {
    if (!shown) return;
    const hideOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Element && event.target.closest(`[${SLOT}]`))) hide();
    };
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    window.addEventListener("resize", hide);
    window.addEventListener("pointerdown", hideOutside);
    return () => {
      window.removeEventListener("scroll", hide, { capture: true });
      window.removeEventListener("resize", hide);
      window.removeEventListener("pointerdown", hideOutside);
    };
  }, [shown, hide]);
  return (
    <Context.Provider value={tips}>
      {children}
      {shown ? <Tip shown={shown} /> : null}
    </Context.Provider>
  );
}

type TipSlotProps = {
  /** What the tip says; nothing for an empty slot, or one Data Dragon does not know: no tip then. */
  tip: TipContent | undefined;
  className?: string;
  children: ReactNode;
};

/** A slot that shows its tip while the pointer is on it; under a finger, from a touch until a touch elsewhere. */
export function TipSlot({ tip, className, children }: TipSlotProps) {
  const tips = useTips();
  const hide = tips?.hide;
  // A slot that goes away under the pointer (its match is folded) would leave its tip behind.
  useEffect(() => hide, [hide]);
  return (
    <span
      {...{ [SLOT]: "" }}
      className={className}
      onPointerEnter={tips && tip ? (event) => tips.show(tip, event.currentTarget) : undefined}
      onPointerLeave={tips ? (event) => event.pointerType !== "touch" && tips.hide() : undefined}
    >
      {children}
    </span>
  );
}
