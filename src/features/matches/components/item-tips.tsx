"use client";

import Image from "next/image";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { STAT_ICONS, statIconsUrl } from "@/lib/cdragon";
import { itemUrl, type GameItem } from "@/lib/ddragon";
import { formatWhole } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { readItemStat } from "@/lib/item-stats";
import type { ItemLine, TextTone } from "@/lib/item-text";

/** Width of a tip, and the room kept between it and the edges of the window or its item. */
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

type Shown = { id: number; item: GameItem; anchor: DOMRect };

type ItemTips = {
  /** What Data Dragon says of an item; nothing for one it does not know. */
  find: (id: number) => GameItem | undefined;
  show: (id: number, element: Element) => void;
  hide: () => void;
};

const Context = createContext<ItemTips | null>(null);

/** The tips of the list this item is drawn in; `null` outside one: the item is then drawn alone. */
export const useItemTips = () => useContext(Context);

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
    <p className="flex items-center gap-1.5">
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
const SLOT = "data-item-slot";

/** The tip itself, fixed to the window: a row of the list cuts what overflows it. */
function Tip({ shown, version }: { shown: Shown; version: string }) {
  const { id, item, anchor } = shown;
  const url = itemUrl(version, id);
  const card = useRef<HTMLDivElement>(null);
  /** Where the card goes once its height is known; hidden until then. */
  const [top, setTop] = useState<number | null>(null);
  const width = Math.min(WIDTH, window.innerWidth - 2 * MARGIN);
  const left = Math.max(MARGIN, Math.min(anchor.left + anchor.width / 2 - width / 2, window.innerWidth - width - MARGIN));
  useLayoutEffect(() => {
    const height = card.current?.offsetHeight ?? 0;
    // Above its item when it fits there, under it otherwise; never past an edge of the window.
    const above = anchor.top - MARGIN - height;
    const wanted = above >= MARGIN ? above : anchor.bottom + MARGIN;
    setTop(Math.max(MARGIN, Math.min(wanted, window.innerHeight - height - MARGIN)));
  }, [anchor, item]);
  return (
    <div
      ref={card}
      role="tooltip"
      style={{ left, width, top: top ?? 0, visibility: top === null ? "hidden" : undefined }}
      className="pointer-events-none fixed z-50 flex flex-col gap-3 rounded-xl border border-line-strong bg-surface p-3 text-[13px] leading-snug text-ink-secondary shadow-xl shadow-canvas"
    >
      <div className="flex items-center gap-3">
        {url ? <Image src={url} alt="" width={40} height={40} sizes="40px" className="size-10 shrink-0 rounded-lg" /> : null}
        <div className="flex min-w-0 flex-col">
          <strong className="font-display text-[15px] font-semibold text-ink">{item.name}</strong>
          {item.gold > 0 ? <span className="font-semibold text-gold">{fr.profile.matches.itemGold(formatWhole(item.gold))}</span> : null}
        </div>
      </div>
      {item.text.length > 0 ? (
        <div className="flex flex-col gap-1">
          {item.text.map((line, index) => (
            <Line key={index} line={line} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

type ItemTipsProviderProps = {
  children: ReactNode;
  version: string;
  /** The items of the matches listed, by their id. */
  items: Record<number, GameItem>;
};

/**
 * Holds what Data Dragon says of the items of a list of matches, and draws the one tip of the
 * item under the pointer. One table for the whole list: the same item sits in many rows.
 */
export function ItemTipsProvider({ children, version, items }: ItemTipsProviderProps) {
  const [shown, setShown] = useState<Shown | null>(null);
  const hide = useCallback(() => setShown(null), []);
  const tips = useMemo<ItemTips>(
    () => ({
      find: (id) => items[id],
      show: (id, element) => {
        const item = items[id];
        if (item) setShown({ id, item, anchor: element.getBoundingClientRect() });
      },
      hide,
    }),
    [items, hide],
  );
  // The tip is fixed to the window: once the page moves under it, it no longer points at its item.
  // A finger leaves no pointer on the item: its tip stays until a touch elsewhere.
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
      {shown ? <Tip shown={shown} version={version} /> : null}
    </Context.Provider>
  );
}

/** A slot that shows the tip of its item while the pointer is on it; under a finger, from a touch until a touch elsewhere. */
export function ItemSlot({ id, className, children }: { id: number; className?: string; children: ReactNode }) {
  const tips = useItemTips();
  const hide = tips?.hide;
  // A slot that goes away under the pointer (its match is folded) would leave its tip behind.
  useEffect(() => hide, [hide]);
  return (
    <span
      {...{ [SLOT]: "" }}
      className={className}
      onPointerEnter={tips ? (event) => tips.show(id, event.currentTarget) : undefined}
      onPointerLeave={tips ? (event) => event.pointerType !== "touch" && tips.hide() : undefined}
    >
      {children}
    </span>
  );
}
