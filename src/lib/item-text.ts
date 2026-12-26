// The description of an item, as Data Dragon writes it: text with tags of the game client
// (`<attention>`, `<passive>`, `<br>`…). Read here into plain lines of toned text, so that
// nothing of that markup is ever given to the browser as HTML.

/**
 * How a piece of text stands out: not at all, as a figure or a keyword, as the name of an effect,
 * or in the colour the game gives to what it speaks of (physical damage, health, mana…).
 */
export type TextTone = "plain" | "strong" | "title" | "physical" | "lethal" | "ability" | "magic" | "health" | "pale";
export type ItemSegment = { text: string; tone: TextTone };
export type ItemLine = ItemSegment[];

/** Tags that only wrap the text. */
const STRUCTURE = new Set(["maintext", "stats", "rules", "flavortext", "font", "jaderules", "b"]);
/** Tags that name an effect: "Galvanisation", "Propriété active". */
const TITLES = new Set(["passive", "active", "unique", "spellname", "spellpassive", "raritygeneric", "raritylegendary", "raritymythic", "titleleft", "titleright", "jadeunique"]);
/** Tags that start a new line. */
const BREAKS = new Set(["br", "li"]);

const ENTITIES: Record<string, string> = { "&nbsp;": "\u00a0", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const decode = (text: string) => text.replace(/&(?:nbsp|amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity] ?? entity);

// A description is a few hundred characters; these keep a malformed one from filling the page.
const MAX_LENGTH = 4_000;
const MAX_LINES = 24;

/** Tags that say what their text speaks of, with the tone of that subject. */
const SUBJECTS: Record<string, TextTone> = {
  physicaldamage: "physical",
  scalead: "physical",
  armorpen: "lethal",
  scalelethality: "lethal",
  scalecrit: "lethal",
  lifesteal: "lethal",
  omnivamp: "lethal",
  scaleap: "ability",
  magicdamage: "magic",
  scalemana: "magic",
  scalemr: "magic",
  healing: "health",
  health: "health",
  scalehealth: "health",
  truedamage: "pale",
  shield: "pale",
  speed: "pale",
  ms: "pale",
};

/** Any other tag marks a figure or a keyword (`<attention>`, `<keyword>`, `<status>`…). */
const toneOf = (tag: string): TextTone | null => (STRUCTURE.has(tag) ? null : TITLES.has(tag) ? "title" : Object.hasOwn(SUBJECTS, tag) ? SUBJECTS[tag]! : "strong");

/** The lines of a description, empty ones left out, each cut into pieces of one tone. */
export function readItemText(description: string): ItemLine[] {
  const lines: ItemLine[] = [];
  let line: ItemLine = [];
  /** Tones of the tags open at this point, the innermost last. */
  const open: { tag: string; tone: TextTone | null }[] = [];
  const endLine = () => {
    // Blank pieces at either end go first, so that the trimming reaches the text next to them.
    while (line[0]?.text.trim() === "") line.shift();
    while (line.at(-1)?.text.trim() === "") line.pop();
    const first = line[0];
    const last = line.at(-1);
    if (first) first.text = first.text.trimStart();
    if (last) last.text = last.text.trimEnd();
    if (line.length > 0) lines.push(line);
    line = [];
  };
  // Text, or a tag: `<name ...>` or `</name>`. A lone `<` stays text.
  // `{{ … }}` is a template of the game client that Data Dragon leaves unfilled.
  for (const [piece, closing, name] of description.replace(/\{\{[^}]*\}\}/g, "").slice(0, MAX_LENGTH).matchAll(/<(\/?)([a-zA-Z][\w]*)[^<>]*>|[^<]+|</g)) {
    if (name === undefined) {
      const tone = open.findLast((tag) => tag.tone !== null)?.tone ?? "plain";
      const last = line.at(-1);
      // Two pieces of the same tone side by side are one.
      if (last && last.tone === tone) last.text += decode(piece);
      else line.push({ text: decode(piece), tone });
      continue;
    }
    const tag = name.toLowerCase();
    if (BREAKS.has(tag)) {
      endLine();
    } else if (closing) {
      const at = open.findLastIndex((entry) => entry.tag === tag);
      if (at >= 0) open.length = at;
    } else {
      open.push({ tag, tone: toneOf(tag) });
    }
  }
  endLine();
  return lines.slice(0, MAX_LINES);
}
