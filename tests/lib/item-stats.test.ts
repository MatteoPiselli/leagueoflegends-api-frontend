import { readItemStat } from "@/lib/item-stats";
import { readItemText, type ItemLine, type ItemSegment } from "@/lib/item-text";

const plain = (text: string): ItemSegment => ({ text, tone: "plain" });
const strong = (text: string): ItemSegment => ({ text, tone: "strong" });
const title = (text: string): ItemSegment => ({ text, tone: "title" });
/** A line of statistic as Data Dragon writes it: the figure, then the name. */
const stat = (figure: string, name: string): ItemLine => [strong(figure), plain(name)];

describe("readItemStat", () => {
  it("reads a line of statistic: its figure without the plus, its name, its icon and its colour", () => {
    expect(readItemStat(stat("+55", " dégâts d'attaque"))).toEqual({ icon: [0, 1], ink: "text-stat-physical", figure: "55", label: "dégâts d'attaque" });
    expect(readItemStat(stat("10", " létalité"))).toEqual({ icon: [4, 3], ink: "text-stat-lethal", figure: "10", label: "létalité" });
  });

  it("reads the lines of a description of Data Dragon, and leaves its effects alone", () => {
    const lines = readItemText(
      "<mainText><stats><attention>+55</attention> dégâts d'attaque<br><attention>10</attention> létalité</stats><br><br><passive>Galvanisation</passive><br>Infliger des dégâts déclenche <keyword>Énergisé</keyword> si l'effet est prêt.</mainText>",
    );

    expect(lines.map((line) => readItemStat(line)?.label ?? null)).toEqual(["dégâts d'attaque", "létalité", null, null]);
  });

  it.each([
    ["dégâts d'attaque", [0, 1], "text-stat-physical"],
    ["létalité", [4, 3], "text-stat-lethal"],
    ["pénétration d'armure", [4, 3], "text-stat-lethal"],
    ["chances de coup critique", [3, 2], "text-stat-lethal"],
    ["vol de vie", [1, 1], "text-stat-lethal"],
    ["omnivampirisme", [0, 3], "text-stat-lethal"],
    ["vitesse d'attaque", [1, 2], "text-gold"],
    ["armure", [0, 2], "text-gold"],
    ["PO toutes les 10 sec", [2, 4], "text-gold"],
    ["puissance", [4, 1], "text-stat-magic"],
    ["pénétration magique", [2, 1], "text-stat-magic"],
    ["ténacité", [2, 0], "text-stat-magic"],
    ["résistance magique", [3, 0], "text-stat-mana"],
    ["mana", [0, 0], "text-stat-mana"],
    ["régénération de base du mana", [1, 0], "text-stat-mana"],
    ["régénération du mana toutes les 5 sec", [1, 0], "text-stat-mana"],
    ["PV", [4, 2], "text-stat-health"],
    ["régénération de base des PV", [0, 4], "text-stat-health"],
    ["régénération des PV toutes les 5 secondes", [0, 4], "text-stat-health"],
    ["accélération de compétence", [2, 2], "text-stat-pale"],
    ["vitesse de déplacement", [4, 0], "text-stat-pale"],
  ])("knows %s", (name, icon, ink) => {
    expect(readItemStat(stat("+10", ` ${name}`))).toEqual({ icon, ink, figure: "10", label: name });
  });

  describe("figure", () => {
    it.each([
      ["+55", "55"],
      ["10", "10"],
      ["25 %", "25 %"],
      ["+25%", "25%"],
      ["+7,5", "7,5"],
      ["0.5", "0.5"],
      ["1,200", "1,200"],
      // A loss keeps its sign: only the plus is the one the icon stands for.
      ["-10", "-10"],
    ])("reads %s as %s", (written, figure) => {
      expect(readItemStat(stat(written, " armure"))?.figure).toBe(figure);
    });

    it("reads a figure written with a no-break space, narrow or not, and writes it with a plain one", () => {
      expect(readItemStat(stat("+25\u00a0%", " vitesse d'attaque"))?.figure).toBe("25 %");
      expect(readItemStat(stat("25\u202f%", " vitesse d'attaque"))?.figure).toBe("25 %");
      expect(readItemStat(stat(" +55 ", " dégâts d'attaque"))?.figure).toBe("55");
    });

    it.each([["Énergisé"], ["+"], ["%"], ["+ 55"], ["55 PV"], ["10 - 20"], ["dix"], [""], ["  "], ["+55 %%"]])("takes %j for no figure", (written) => {
      expect(readItemStat(stat(written, " armure"))).toBeNull();
    });
  });

  describe("name", () => {
    it("looks past the article in front of the name, and keeps it in what is written", () => {
      expect(readItemStat(stat("25 %", " de vitesse d'attaque"))).toEqual({ icon: [1, 2], ink: "text-gold", figure: "25 %", label: "de vitesse d'attaque" });
      expect(readItemStat(stat("10 %", " d'omnivampirisme"))).toEqual({ icon: [0, 3], ink: "text-stat-lethal", figure: "10 %", label: "d'omnivampirisme" });
    });

    it("takes no letter away from a name that only starts like an article", () => {
      // "dégâts d'attaque" starts with a d, and "de" is no name of its own.
      expect(readItemStat(stat("+55", " dégâts d'attaque"))?.icon).toEqual([0, 1]);
      expect(readItemStat(stat("+55", " de"))).toBeNull();
      expect(readItemStat(stat("+55", " de de vitesse d'attaque"))).toBeNull();
    });

    it("looks past a full stop at the end, and keeps it in what is written", () => {
      expect(readItemStat(stat("+300", " PV."))).toEqual({ icon: [4, 2], ink: "text-stat-health", figure: "300", label: "PV." });
    });

    it("reads the name whatever its case", () => {
      expect(readItemStat(stat("+300", " pv"))?.ink).toBe("text-stat-health");
      expect(readItemStat(stat("+300", " Armure"))).toMatchObject({ icon: [0, 2], label: "Armure" });
      expect(readItemStat(stat("+20", " LÉTALITÉ"))?.icon).toEqual([4, 3]);
    });

    it("reads a name written with no-break spaces, and writes it with plain ones", () => {
      expect(readItemStat(stat("+25", "\u00a0vitesse\u00a0de\u202fdéplacement"))).toMatchObject({ icon: [4, 0], label: "vitesse de déplacement" });
    });

    it("reads a name written over several pieces, whatever their tone", () => {
      expect(readItemStat([strong("+40"), plain(" résistance"), strong(" magique")])).toMatchObject({ icon: [3, 0], ink: "text-stat-mana", figure: "40", label: "résistance magique" });
    });

    it.each([
      ["a statistic the game has no icon here for", " réduction des soins"],
      ["a name followed by more than the name", " armure pendant 3 secondes"],
      ["a name inside a sentence", " puissance par effet cumulé."],
      ["no name", " "],
    ])("takes %s for no statistic", (_label, name) => {
      expect(readItemStat(stat("+10", name))).toBeNull();
    });

    // The names are looked up in a `Map`: a plain object would also answer for what every object
    // inherits, and the tip would throw on a statistic without an icon.
    it.each([[" constructor"], [" __proto__"]])("takes%s, a name every object has, for no statistic", (name) => {
      expect(readItemStat(stat("+10", name))).toBeNull();
    });
  });

  describe("lines that are no statistic", () => {
    it.each<[string, ItemLine]>([
      ["an empty line", []],
      ["a figure alone", [strong("+55")]],
      ["a name alone", [plain("armure")]],
      ["a name before its figure", [plain("armure "), strong("+55")]],
      ["a figure that is not in the strong tone", [plain("+55"), plain(" armure")]],
      ["a figure in the tone of a title", [title("+55"), plain(" armure")]],
      ["the name of an effect", [title("Galvanisation")]],
      ["a sentence of effect", [plain("Infliger des dégâts déclenche "), strong("Énergisé"), plain(" si l'effet est prêt.")]],
      ["a sentence that opens with a keyword", [strong("Énergisé"), plain(" armure")]],
      ["a sentence that opens with a figure", [strong("20"), plain(" secondes de récupération.")]],
    ])("reads %s as none", (_label, line) => {
      expect(readItemStat(line)).toBeNull();
    });
  });

  it("leaves the line it reads as it was", () => {
    const line = stat("+55", " dégâts d'attaque");

    readItemStat(line);

    expect(line).toEqual([strong("+55"), plain(" dégâts d'attaque")]);
  });
});
