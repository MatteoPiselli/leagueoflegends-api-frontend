// The statistics of an item, as their line of the French description names them, each with the
// icon the game client draws for it and the colour of that icon. A statistic that is not here
// keeps its plain line.
import type { ItemLine } from "./item-text";

/** Where the icon sits on the client's sheet of text icons: its column, then its row. */
type Cell = readonly [column: number, row: number];
export type ItemStat = { icon: Cell; ink: string };

const PHYSICAL = "text-stat-physical";
const LETHAL = "text-stat-lethal";
const MAGIC = "text-stat-magic";
const MANA = "text-stat-mana";
const HEALTH = "text-stat-health";
const PALE = "text-stat-pale";
const GOLD = "text-gold";

const STATS = new Map<string, ItemStat>(Object.entries({
  "dégâts d'attaque": { icon: [0, 1], ink: PHYSICAL },
  létalité: { icon: [4, 3], ink: LETHAL },
  "pénétration d'armure": { icon: [4, 3], ink: LETHAL },
  "chances de coup critique": { icon: [3, 2], ink: LETHAL },
  "vol de vie": { icon: [1, 1], ink: LETHAL },
  omnivampirisme: { icon: [0, 3], ink: LETHAL },
  "vitesse d'attaque": { icon: [1, 2], ink: GOLD },
  armure: { icon: [0, 2], ink: GOLD },
  "po toutes les 10 sec": { icon: [2, 4], ink: GOLD },
  puissance: { icon: [4, 1], ink: MAGIC },
  "pénétration magique": { icon: [2, 1], ink: MAGIC },
  ténacité: { icon: [2, 0], ink: MAGIC },
  "résistance magique": { icon: [3, 0], ink: MANA },
  mana: { icon: [0, 0], ink: MANA },
  "régénération de base du mana": { icon: [1, 0], ink: MANA },
  "régénération du mana toutes les 5 sec": { icon: [1, 0], ink: MANA },
  pv: { icon: [4, 2], ink: HEALTH },
  "régénération de base des pv": { icon: [0, 4], ink: HEALTH },
  "régénération des pv toutes les 5 secondes": { icon: [0, 4], ink: HEALTH },
  "accélération de compétence": { icon: [2, 2], ink: PALE },
  "vitesse de déplacement": { icon: [4, 0], ink: PALE },
}));

/** "+55", "10", "25 %": the figure a line of statistic opens with. */
const FIGURE = /^[+-]?\d[\d.,]*(?:\s?%)?$/;

/**
 * What a line says when it is a statistic the game has an icon for: the figure, without its
 * "+", the name after it, and the icon. `null` for any other line.
 */
export function readItemStat(line: ItemLine): (ItemStat & { figure: string; label: string }) | null {
  const [first, ...rest] = line;
  if (!first || first.tone !== "strong" || rest.length === 0) return null;
  const figure = first.text.replace(/\u00a0|\u202f/g, " ").trim();
  if (!FIGURE.test(figure)) return null;
  const label = rest
    .map((segment) => segment.text)
    .join("")
    .replace(/\u00a0|\u202f/g, " ")
    .trim();
  // "25 % de vitesse d'attaque", "10 % d'omnivampirisme": the name starts after the article.
  const name = label.toLowerCase().replace(/^d(?:e |')/, "").replace(/\.$/, "");
  const stat = STATS.get(name);
  return stat ? { ...stat, figure: figure.replace(/^\+/, ""), label } : null;
}
