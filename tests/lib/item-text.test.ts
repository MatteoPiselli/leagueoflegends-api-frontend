import { readItemText, type ItemLine, type ItemSegment, type TextTone } from "@/lib/item-text";

const plain = (text: string): ItemSegment => ({ text, tone: "plain" });
const strong = (text: string): ItemSegment => ({ text, tone: "strong" });
const title = (text: string): ItemSegment => ({ text, tone: "title" });
/** The text of each line, whatever its tones. */
const written = (lines: ItemLine[]) => lines.map((line) => line.map((segment) => segment.text).join(""));

describe("readItemText", () => {
  it("reads a description of Data Dragon into lines of toned text", () => {
    const description =
      "<mainText><stats><attention>+55</attention> dégâts d'attaque<br><attention>10</attention> létalité</stats><br><br><passive>Galvanisation</passive><br>Infliger des dégâts à un champion ennemi avec une compétence déclenche <keyword>Énergisé</keyword> si l'effet est prêt.</mainText>";

    expect(readItemText(description)).toEqual([
      [strong("+55"), plain(" dégâts d'attaque")],
      [strong("10"), plain(" létalité")],
      [title("Galvanisation")],
      [plain("Infliger des dégâts à un champion ennemi avec une compétence déclenche "), strong("Énergisé"), plain(" si l'effet est prêt.")],
    ]);
  });

  it("reads plain text as one plain line, and nothing as no line", () => {
    expect(readItemText("Un simple texte.")).toEqual([[plain("Un simple texte.")]]);
    expect(readItemText("")).toEqual([]);
  });

  describe("lines", () => {
    it("starts a new line at each <br> and at each <li>", () => {
      expect(readItemText("un<br>deux<li>trois</li>quatre<li>cinq")).toEqual([[plain("un")], [plain("deux")], [plain("trois")], [plain("quatre")], [plain("cinq")]]);
    });

    it.each([["<br>"], ["<br/>"], ["<br />"], ["<BR>"], ["<Br />"], ["<br clear='all'>"]])("cuts the line at %s", (tag) => {
      expect(readItemText(`un${tag}deux`)).toEqual([[plain("un")], [plain("deux")]]);
    });

    it("leaves out the lines that are empty, or made of spaces only", () => {
      expect(readItemText("<br><br>un<br><br><br> <br>&nbsp;<br><attention> </attention><br>deux<br>")).toEqual([[plain("un")], [plain("deux")]]);
      expect(readItemText("<br><li></li><br>")).toEqual([]);
      expect(readItemText("<mainText><stats></stats><br><br></mainText>")).toEqual([]);
    });

    it("takes the spaces away at both ends of a line, and keeps those between its pieces", () => {
      expect(readItemText("  un  <br><attention> +55 </attention> dégâts  ")).toEqual([[plain("un")], [strong("+55 "), plain(" dégâts")]]);
    });

    it("takes away the blank pieces at both ends of a line, then the spaces of the pieces next to them", () => {
      expect(readItemText("  <attention> +55 </attention> dégâts")).toEqual([[strong("+55 "), plain(" dégâts")]]);
      expect(readItemText("dégâts <attention> +55 </attention>  ")).toEqual([[plain("dégâts "), strong(" +55")]]);
      expect(readItemText(" <attention> </attention> <passive> Nom </passive> <attention> </attention> ")).toEqual([[title("Nom")]]);
      // A blank piece between two others is the space between them.
      expect(readItemText("<attention>+55</attention> <passive>Nom</passive>")).toEqual([[strong("+55"), plain(" "), title("Nom")]]);
    });

    it("keeps a line break of the text itself inside its line", () => {
      expect(readItemText("un\ndeux")).toEqual([[plain("un\ndeux")]]);
    });

    it("keeps the tone of a tag left open over the lines that follow", () => {
      expect(readItemText("<attention>un<br>deux</attention><br>trois")).toEqual([[strong("un")], [strong("deux")], [plain("trois")]]);
    });
  });

  describe("tones", () => {
    it.each([["mainText"], ["stats"], ["rules"], ["flavorText"], ["font"], ["b"]])("gives no tone to <%s>, which only wraps the text", (tag) => {
      expect(readItemText(`avant <${tag}>dedans</${tag}> après`)).toEqual([[plain("avant dedans après")]]);
    });

    it.each([["passive"], ["active"], ["unique"], ["rarityGeneric"], ["rarityLegendary"], ["rarityMythic"], ["spellName"]])("reads <%s> as the name of an effect", (tag) => {
      expect(readItemText(`<${tag}>Galvanisation</${tag}> : la suite`)).toEqual([[title("Galvanisation"), plain(" : la suite")]]);
    });

    it.each([["attention"], ["keyword"], ["status"], ["constructor"], ["toString"], ["inconnue"]])("reads <%s>, as any other tag, as a figure or a keyword", (tag) => {
      expect(readItemText(`Inflige <${tag}>40</${tag}> en plus`)).toEqual([[plain("Inflige "), strong("40"), plain(" en plus")]]);
    });

    it.each<[string, TextTone]>([
      ["physicalDamage", "physical"],
      ["scaleAD", "physical"],
      ["armorPen", "lethal"],
      ["scaleLethality", "lethal"],
      ["scaleCrit", "lethal"],
      ["lifesteal", "lethal"],
      ["omnivamp", "lethal"],
      ["scaleAP", "ability"],
      ["magicDamage", "magic"],
      ["scaleMana", "magic"],
      ["scaleMR", "magic"],
      ["healing", "health"],
      ["health", "health"],
      ["scaleHealth", "health"],
      ["trueDamage", "pale"],
      ["shield", "pale"],
      ["speed", "pale"],
      ["ms", "pale"],
    ])("reads <%s> in the tone of what it speaks of: %s", (tag, tone) => {
      expect(readItemText(`Inflige <${tag}>40 pts de dégâts</${tag}> en plus`)).toEqual([[plain("Inflige "), { text: "40 pts de dégâts", tone }, plain(" en plus")]]);
    });

    it("reads the tag of a subject whatever its case", () => {
      expect(readItemText("<PHYSICALDAMAGE>un</physicaldamage> <ScaleAp>deux</SCALEAP> <magicdamage>trois</MagicDamage>")).toEqual([
        [{ text: "un", tone: "physical" }, plain(" "), { text: "deux", tone: "ability" }, plain(" "), { text: "trois", tone: "magic" }],
      ]);
    });

    it("keeps apart the neighbours of two subjects, and gives a figure inside a subject its own tone", () => {
      expect(readItemText("<physicalDamage>un</physicalDamage><magicDamage>deux</magicDamage><scaleAD>trois</scaleAD>")).toEqual([
        [{ text: "un", tone: "physical" }, { text: "deux", tone: "magic" }, { text: "trois", tone: "physical" }],
      ]);
      expect(readItemText("<physicalDamage><attention>40</attention> pts de dégâts physiques</physicalDamage>")).toEqual([
        [strong("40"), { text: " pts de dégâts physiques", tone: "physical" }],
      ]);
    });

    it("reads the tags whatever their case", () => {
      expect(readItemText("<MAINTEXT><Stats><ATTENTION>+55</Attention> dégâts</STATS><BR><Passive>Galvanisation</PASSIVE><LI><KeyWord>Énergisé</keyword></maintext>")).toEqual([
        [strong("+55"), plain(" dégâts")],
        [title("Galvanisation")],
        [strong("Énergisé")],
      ]);
    });

    it("reads a tag with attributes as the tag alone", () => {
      expect(readItemText("<font color='#FF0000' size=\"2\">rouge</font> <attention class='x'>+55</attention>")).toEqual([[plain("rouge "), strong("+55")]]);
    });

    it("gives a piece the tone of the innermost tag that has one", () => {
      expect(readItemText("<passive>Nom <attention>5</attention> fin</passive>")).toEqual([[title("Nom "), strong("5"), title(" fin")]]);
      expect(readItemText("<attention>5 <passive>Nom</passive> pv</attention>")).toEqual([[strong("5 "), title("Nom"), strong(" pv")]]);
      // A tag that only wraps does not hide the tone around it.
      expect(readItemText("<passive><b>Nom</b></passive><stats><attention><font>5</font></attention></stats>")).toEqual([[title("Nom"), strong("5")]]);
    });

    it("joins the neighbours of one tone into one piece", () => {
      expect(readItemText("<attention>1</attention><attention>2</attention><keyword>3</keyword>")).toEqual([[strong("12" + "3")]]);
      expect(readItemText("un <b>deux</b> <font>trois</font>")).toEqual([[plain("un deux trois")]]);
      expect(readItemText("<passive>Nom</passive><active> actif</active>")).toEqual([[title("Nom actif")]]);
      // Not over a line.
      expect(readItemText("<attention>1</attention><br><attention>2</attention>")).toEqual([[strong("1")], [strong("2")]]);
    });

    it("forgets a closing tag that closes nothing, and closes with a tag those left open inside it", () => {
      expect(readItemText("un</attention> deux</mainText>")).toEqual([[plain("un deux")]]);
      expect(readItemText("<passive><attention>un</passive> deux")).toEqual([[strong("un"), plain(" deux")]]);
      // The closing tag of another name leaves the open one open.
      expect(readItemText("<attention>un</keyword> deux")).toEqual([[strong("un deux")]]);
    });
  });

  describe("characters", () => {
    it("decodes the entities of the descriptions", () => {
      expect(readItemText("Tom &amp; Jerry&nbsp;: &lt;b&gt; &quot;x&quot; &#39;y&#39;")).toEqual([[plain("Tom & Jerry\u00a0: <b> \"x\" 'y'")]]);
    });

    it("decodes an entity once, and leaves the ones it does not know as they are", () => {
      expect(readItemText("&amp;lt;br&amp;gt; &eacute; &#60; &copy")).toEqual([[plain("&lt;br&gt; &eacute; &#60; &copy")]]);
    });

    it("keeps as text, on its line, a tag that came as entities", () => {
      expect(readItemText("un&lt;br&gt;deux &lt;attention&gt;trois&lt;/attention&gt;")).toEqual([[plain("un<br>deux <attention>trois</attention>")]]);
    });

    it.each([
      ["PV < 50 %", "PV < 50 %"],
      ["a <3 b", "a <3 b"],
      ["x <", "x <"],
      ["<", "<"],
      ["1 << 2", "1 << 2"],
      ["<1>", "<1>"],
      ["< br>", "< br>"],
      ["a > b", "a > b"],
      ["<>", "<>"],
    ])("keeps %s as text", (description, text) => {
      expect(readItemText(description)).toEqual([[plain(text)]]);
    });
  });

  describe("templates of the game client", () => {
    it("takes away a template left unfilled, and keeps the text around it", () => {
      expect(readItemText("Inflige {{ damage }} dégâts")).toEqual([[plain("Inflige  dégâts")]]);
      expect(readItemText("{{ item_name }}Bottes{{item_suffix}}")).toEqual([[plain("Bottes")]]);
      expect(readItemText("un{{}}deux")).toEqual([[plain("undeux")]]);
    });

    it("leaves no line, and no piece, for what was a template alone", () => {
      expect(readItemText("{{ tooltip }}")).toEqual([]);
      expect(readItemText("un<br>{{ tooltip }}<br>deux")).toEqual([[plain("un")], [plain("deux")]]);
      expect(readItemText("<attention>{{ damage }}</attention> pv")).toEqual([[plain("pv")]]);
    });

    it("takes the template away before reading: the tags inside it are not read", () => {
      expect(readItemText("un{{ a<br>b <attention>c</attention> }}deux")).toEqual([[plain("undeux")]]);
    });

    it("takes the templates away before cutting the text", () => {
      expect(readItemText(`${"{{ x }}".repeat(1000)}fin`)).toEqual([[plain("fin")]]);
    });

    it.each([["{{ jamais fermé"], ["{ seul }"], ["fermé seul }}"]])("keeps %s as text", (description) => {
      expect(readItemText(description)).toEqual([[plain(description)]]);
    });
  });

  describe("limits", () => {
    it("keeps the first 24 lines", () => {
      const lines = Array.from({ length: 30 }, (_, index) => `ligne ${index + 1}`);

      const read = readItemText(lines.join("<br>"));

      expect(read).toHaveLength(24);
      expect(written(read)).toEqual(lines.slice(0, 24));
    });

    it("counts the lines kept, not the empty ones", () => {
      const read = readItemText(`${"<br>".repeat(40)}un<br><br><br>deux`);

      expect(written(read)).toEqual(["un", "deux"]);
    });

    it("reads the first 4000 characters only", () => {
      expect(written(readItemText(`${"a".repeat(3999)}bcd`))).toEqual([`${"a".repeat(3999)}b`]);
      expect(written(readItemText("a".repeat(4000)))).toEqual(["a".repeat(4000)]);
      expect(readItemText(`${"a".repeat(4000)}<br>plus loin`)).toHaveLength(1);
    });

    it("keeps as text a tag cut by that limit", () => {
      expect(readItemText(`${"a".repeat(3995)}<attention>+55</attention>`)).toEqual([[plain(`${"a".repeat(3995)}<atte`)]]);
    });

    it("reads a long line of lone signs without choking", () => {
      expect(written(readItemText("<".repeat(10_000)))).toEqual(["<".repeat(4000)]);
    });
  });

  describe("markup that is not of the game", () => {
    it("takes away a tag that would run something, and keeps what it wraps as text", () => {
      expect(readItemText("<script>alert(1)</script>")).toEqual([[strong("alert(1)")]]);
      expect(readItemText("avant<img src=x onerror=alert(1)>")).toEqual([[plain("avant")]]);
      expect(readItemText("<img src=x onerror=alert(1)>")).toEqual([]);
      expect(readItemText("<a href=\"javascript:alert(1)\">clic</a> ici")).toEqual([[strong("clic"), plain(" ici")]]);
      expect(readItemText("<iframe src='https://evil.test'></iframe><style>*{display:none}</style>")).toEqual([[strong("*{display:none}")]]);
      expect(readItemText("<svg onload=alert(1)/>")).toEqual([]);
    });

    it("keeps as text a tag that is never closed", () => {
      expect(readItemText("<img src=x onerror=alert(1)")).toEqual([[plain("<img src=x onerror=alert(1)")]]);
    });

    it.each([
      ["<script>alert(1)</script>"],
      ["<SCRIPT SRC=//evil.test/x.js></SCRIPT>"],
      ["<img src=x onerror=alert(1)>"],
      ["<img src=\"x\" onerror=\"alert('>')\">"],
      ["<scr<script>ipt>alert(1)</scr</script>ipt>"],
      ["<<script>script>alert(1)<</script>/script>"],
      ["&lt;script&gt;alert(1)&lt;/script&gt;"],
      ["<a href='javascript:alert(1)'>x</a>"],
      ["<div onclick=alert(1)>x</div><!-- note --><![CDATA[x]]>"],
      ["<passive><img src=x onerror=alert(1)>Nom</passive>"],
      ["</script><br><script"],
      ["<mainText><stats><attention>+55</attention></stats>"],
    ])("gives of %s nothing but text and one of the three tones that are of no subject", (description) => {
      const lines = readItemText(description);

      for (const line of lines) {
        expect(line.length).toBeGreaterThan(0);
        for (const segment of line) {
          expect(Object.keys(segment).sort()).toEqual(["text", "tone"]);
          expect(typeof segment.text).toBe("string");
          expect(segment.text).not.toBe("");
          expect(["plain", "strong", "title"]).toContain(segment.tone);
        }
      }
      // Whatever is kept was in the description: a tag is taken away, never rewritten.
      const source = description.replace(/&lt;/g, "<").replace(/&gt;/g, ">");
      for (const segment of lines.flat()) expect(source).toContain(segment.text);
    });
  });
});
