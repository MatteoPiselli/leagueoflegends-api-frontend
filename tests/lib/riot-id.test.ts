import { formatRiotId, parseRiotId, parseRiotIdSlug, profileHref, profilePath, sameRiotId } from "@/lib/riot-id";

describe("parseRiotId", () => {
  it.each([
    ["Kazuya#EUW", { gameName: "Kazuya", tagLine: "EUW" }],
    ["  Mid Or Feed # 2468 ", { gameName: "Mid Or Feed", tagLine: "2468" }],
    ["Lumière#FR1", { gameName: "Lumière", tagLine: "FR1" }],
    ["a_b.c#12", { gameName: "a_b.c", tagLine: "12" }],
  ])("reads %s", (typed, riotId) => {
    expect(parseRiotId(typed)).toEqual(riotId);
  });

  it.each([
    ["", "empty"],
    ["   ", "empty"],
    ["Kazuya", "noTag"],
    ["#EUW", "name"],
    ["a".repeat(17) + "#EUW", "name"],
    ["Kazu/ya#EUW", "name"],
    ["Kazu-ya#EUW", "name"],
    ["Kazuya#", "tag"],
    ["Kazuya#E", "tag"],
    ["Kazuya#EUWEST", "tag"],
    ["Kazuya#EU W", "tag"],
  ])("says what is wrong with %p", (typed, problem) => {
    expect(parseRiotId(typed)).toBe(problem);
  });
});

describe("profilePath", () => {
  it("writes the address of a profile", () => {
    expect(profilePath({ gameName: "Kazuya", tagLine: "EUW" })).toBe("/summoner/Kazuya-EUW");
  });

  it("encodes spaces and accents", () => {
    expect(profilePath({ gameName: "Mid Or Feed", tagLine: "FR1" })).toBe("/summoner/Mid%20Or%20Feed-FR1");
    expect(profilePath({ gameName: "Lumière", tagLine: "FR1" })).toBe("/summoner/Lumi%C3%A8re-FR1");
  });
});

describe("parseRiotIdSlug", () => {
  it.each(["Kazuya-EUW", "Mid%20Or%20Feed-FR1", "Mid Or Feed-FR1", "Lumi%C3%A8re-FR1"])("reads back %s", (slug) => {
    const riotId = parseRiotIdSlug(slug);
    expect(riotId).not.toBeNull();
    expect(profilePath(riotId!)).toBe(`/summoner/${encodeURIComponent(decodeURIComponent(slug))}`);
  });

  it.each(["Kazuya", "Kazuya-", "-EUW", "Kazuya-EUWEST", "..%2F..%2Fadmin-EUW", "%E0%A4%A-EUW", "a/b-EUW"])("refuses %s", (slug) => {
    expect(parseRiotIdSlug(slug)).toBeNull();
  });
});

describe("sameRiotId", () => {
  it("ignores case", () => {
    expect(sameRiotId({ gameName: "Kazuya", tagLine: "EUW" }, { gameName: "kazuya", tagLine: "euw" })).toBe(true);
    expect(sameRiotId({ gameName: "Kazuya", tagLine: "EUW" }, { gameName: "Kazuya", tagLine: "FR1" })).toBe(false);
  });

  it("writes a Riot ID back", () => {
    expect(formatRiotId({ gameName: "Kazuya", tagLine: "EUW" })).toBe("Kazuya#EUW");
  });
});

describe("names made of dots", () => {
  it.each([".", "..", "..."])("refuses %s as a game name, typed or in an address", (name) => {
    expect(parseRiotId(`${name}#FR1`)).toBe("name");
    expect(parseRiotIdSlug(`${name}-FR1`)).toBeNull();
  });

  it("keeps a name that only contains a dot", () => {
    expect(parseRiotIdSlug("a.b-FR1")).toEqual({ gameName: "a.b", tagLine: "FR1" });
  });
});

describe("profileHref", () => {
  it.each([
    [{ gameName: "Kazuya", tagLine: "EUW" }, "/summoner/Kazuya-EUW"],
    [{ gameName: "Mid Or Feed", tagLine: "FR1" }, "/summoner/Mid%20Or%20Feed-FR1"],
    [{ gameName: "Lumière", tagLine: "FR1" }, "/summoner/Lumi%C3%A8re-FR1"],
  ])("links to the profile of %p", (riotId, href) => {
    expect(profileHref(riotId)).toBe(href);
    // The address leads back to the same player.
    expect(parseRiotIdSlug(href.slice("/summoner/".length))).toEqual(riotId);
  });

  it.each([
    // A player Riot no longer names.
    { gameName: "", tagLine: "" },
    { gameName: "Kazuya", tagLine: "" },
    { gameName: "Kazuya", tagLine: "EUWEST" },
    // The hyphen would move the tag in the address, the rest would leave the page.
    { gameName: "Kazu-ya", tagLine: "EUW" },
    { gameName: "Kazu/ya", tagLine: "EUW" },
    { gameName: "Kazu#ya", tagLine: "EUW" },
    { gameName: "Kazuya", tagLine: "E#W" },
    { gameName: "..", tagLine: "EUW" },
    { gameName: "a".repeat(17), tagLine: "EUW" },
  ])("has no page to link to for %p", (riotId) => {
    expect(profileHref(riotId)).toBeNull();
  });
});
