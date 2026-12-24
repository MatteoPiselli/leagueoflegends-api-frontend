import { csPerMinute, detailOf, killParticipation, opponentOf, type Lookups } from "@/features/matches/detail";
import type { MatchPlayer, MatchRanks, MatchRow } from "@/features/matches/types";
import { lanedPlayers, player, POSITIONS, tenPlayers } from "../../helpers/matches";

const PUUID = "p7";
const flash = { name: "Saut éclair", image: "SummonerFlash.png" };
const ignite = { name: "Embrasement", image: "SummonerDot.png" };
const electrocute = { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" };
const sorcery = { name: "Sorcellerie", image: "perk-images/Styles/7202_Sorcery.png" };
const lookups: Lookups = {
  champions: new Map([[62, { id: "MonkeyKing", name: "Wukong" }]]),
  spells: new Map([
    [4, flash],
    [14, ignite],
  ]),
  runes: new Map([
    [8112, electrocute],
    [8200, sorcery],
  ]),
};
const nothing: Lookups = { champions: new Map(), spells: new Map(), runes: new Map() };

const match = (players: MatchPlayer[] | null, over: Partial<MatchRow> = {}): MatchRow => ({
  matchId: "EUW1_1",
  queueId: 420,
  endedAt: "2026-12-23T10:28:14.000Z",
  durationSeconds: 1694,
  remake: false,
  win: false,
  lpChange: null,
  championId: 62,
  championName: "MonkeyKing",
  kills: 9,
  deaths: 2,
  assists: 7,
  cs: 231,
  visionScore: 22,
  items: [3089, 3020, 0, 0, 0, 0, 3363],
  players,
  ranks: null,
  ...over,
});
/** The detail of a match with these players, which the tests below expect to have one. */
const detail = (players: MatchPlayer[], over: Partial<MatchRow> = {}, given = lookups) => {
  const read = detailOf(match(players, over), PUUID, given);
  if (!read) throw new Error("no detail");
  return read;
};
const names = (players: { gameName: string }[]) => players.map(({ gameName }) => gameName);

describe("killParticipation", () => {
  it("is the share of the kills of their team a player took part in", () => {
    // 21 kills on the red side: 8 kills and 5 assists make 13 of them.
    const players = tenPlayers({ 5: { kills: 13 }, 6: { kills: 0 }, 7: { kills: 8, assists: 5 }, 8: { kills: 0 }, 9: { kills: 0 } });

    expect(killParticipation(players[7] as MatchPlayer, players)).toBeCloseTo((13 / 21) * 100);
    expect(killParticipation(players[6] as MatchPlayer, players)).toBeCloseTo((7 / 21) * 100);
  });

  it("counts the kills of the team of the player only, wherever they are in the match", () => {
    const players = tenPlayers({ 0: { kills: 30 }, 7: { kills: 9, assists: 0 } }).reverse();
    const me = players.find((one) => one.puuid === "p7") as MatchPlayer;

    // Five players at 9 kills on the red side; the 30 kills of the blue side change nothing.
    expect(killParticipation(me, players)).toBe(20);
  });

  it("is zero for a player who took part in none of the kills", () => {
    const players = tenPlayers({ 2: { kills: 0, assists: 0 } });

    expect(killParticipation(players[2] as MatchPlayer, players)).toBe(0);
  });

  it("has no share to give for a team without a kill", () => {
    const players = tenPlayers().map((one) => (one.teamId === 200 ? { ...one, kills: 0 } : one));

    // The assists of the fixture stay: they are not kills of the team.
    expect(killParticipation(players[7] as MatchPlayer, players)).toBeNull();
    expect(killParticipation(players[0] as MatchPlayer, players)).not.toBeNull();
  });

  it("never goes over a hundred, whatever the match says", () => {
    const players = tenPlayers({ 0: { kills: 3, assists: 5 }, 1: { kills: 0 }, 2: { kills: 0 }, 3: { kills: 0 }, 4: { kills: 0 } });

    expect(killParticipation(players[0] as MatchPlayer, players)).toBe(100);
  });

  it("has no share to give for a player whose team is not among the players", () => {
    expect(killParticipation(player({ teamId: 100 }), [])).toBeNull();
  });
});

describe("opponentOf", () => {
  it("is the player of the other team at the same post, for each of the ten", () => {
    const players = lanedPlayers();

    expect(players.map((one) => opponentOf(one, players)?.puuid)).toEqual(["p5", "p6", "p7", "p8", "p9", "p0", "p1", "p2", "p3", "p4"]);
    expect(opponentOf(players[7] as MatchPlayer, players)).toBe(players[2]);
  });

  it("goes by the post, not by the place in the match", () => {
    // The red side listed the other way round, then the whole match too.
    const players = lanedPlayers(Object.fromEntries(POSITIONS.map((_post, index) => [5 + index, { position: POSITIONS[4 - index] }]))).reverse();
    const me = players.find((one) => one.puuid === "p7") as MatchPlayer;

    // `p7` plays in the middle either way; `p5` is now the support, facing `p4`.
    expect(opponentOf(me, players)?.puuid).toBe("p2");
    expect(opponentOf(players.find((one) => one.puuid === "p5") as MatchPlayer, players)?.puuid).toBe("p4");
  });

  it("faces nobody in a mode without posts", () => {
    // ARAM: ten players, none with a post. Two empty posts are not the same post.
    const players = tenPlayers();

    expect(players.map((one) => opponentOf(one, players))).toEqual(Array.from({ length: 10 }, () => null));
  });

  it("faces nobody when the player has no post, whatever the others have", () => {
    const players = lanedPlayers({ 7: { position: "" }, 2: { position: "" } });

    expect(opponentOf(players[7] as MatchPlayer, players)).toBeNull();
    expect(opponentOf(players[2] as MatchPlayer, players)).toBeNull();
  });

  it("faces nobody when nobody of the other team has the post", () => {
    const players = lanedPlayers({ 2: { position: "" } });

    expect(opponentOf(players[7] as MatchPlayer, players)).toBeNull();
    // The others still face each other.
    expect(opponentOf(players[5] as MatchPlayer, players)?.puuid).toBe("p0");
  });

  it("does not take a teammate at the same post for the player in front", () => {
    // Two in the middle on the red side, nobody there on the blue one.
    const players = lanedPlayers({ 2: { position: "" }, 8: { position: "MIDDLE" } });

    expect(opponentOf(players[7] as MatchPlayer, players)).toBeNull();
    expect(opponentOf(players[8] as MatchPlayer, players)).toBeNull();
  });

  it("does not choose when several players of the other team have the post", () => {
    const players = lanedPlayers({ 2: { position: "MIDDLE" }, 3: { position: "MIDDLE" } });

    expect(opponentOf(players[7] as MatchPlayer, players)).toBeNull();
    // Each of the two still faces the one player in the middle on the other side.
    expect(opponentOf(players[2] as MatchPlayer, players)?.puuid).toBe("p7");
    expect(opponentOf(players[3] as MatchPlayer, players)?.puuid).toBe("p7");
  });

  it("tells the posts apart to the letter", () => {
    const players = lanedPlayers({ 2: { position: "middle" } });

    expect(opponentOf(players[7] as MatchPlayer, players)).toBeNull();
  });

  it("faces nobody among no players, or alone in the match", () => {
    const me = player({ position: "TOP" });

    expect(opponentOf(me, [])).toBeNull();
    expect(opponentOf(me, [me])).toBeNull();
  });

  it("works for a player who is not in the list, from their team and their post alone", () => {
    const players = lanedPlayers();

    expect(opponentOf(player({ puuid: "someone-else", teamId: 200, position: "JUNGLE" }), players)?.puuid).toBe("p1");
  });
});

describe("csPerMinute", () => {
  it("divides the minions by the minutes of the match", () => {
    expect(csPerMinute(189, 1575)).toBeCloseTo(7.2);
    expect(csPerMinute(231, 1694)).toBeCloseTo(8.18, 2);
    expect(csPerMinute(0, 1694)).toBe(0);
    // Under a minute, the rate is the one a whole minute would give.
    expect(csPerMinute(4, 30)).toBe(8);
  });

  it.each([0, -60])("is zero, not a division by zero, for a match of %p seconds", (duration) => {
    expect(csPerMinute(189, duration)).toBe(0);
  });
});

describe("detailOf", () => {
  it("splits the players in two teams, the blue side first whatever the order of the match", () => {
    // Riot lists the blue side first; nothing here counts on it.
    const players = tenPlayers().reverse();

    const { teams } = detail(players);

    expect(teams.map(({ side, win }) => [side, win])).toEqual([
      ["blue", true],
      ["red", false],
    ]);
    // Inside a team, the order of the match.
    expect(teams.map((team) => names(team.players))).toEqual([
      ["Joueur4", "Joueur3", "Joueur2", "Joueur1", "Joueur0"],
      ["Joueur9", "Joueur8", "Joueur7", "Joueur6", "Joueur5"],
    ]);
  });

  it("totals the score and the gold of each team", () => {
    const players = tenPlayers({
      0: { kills: 10, deaths: 1, assists: 3, gold: 15_000 },
      1: { kills: 0, deaths: 0, assists: 0, gold: 0 },
      5: { kills: 1, deaths: 12, assists: 1, gold: 7_301 },
    });

    const [blue, red] = detail(players).teams;

    // The others keep the 9 / 2 / 7 and the 12 480 gold of the fixture: three on the blue side, four on the red one.
    expect(blue).toMatchObject({ kills: 10 + 27, deaths: 1 + 6, assists: 3 + 21, gold: 15_000 + 3 * 12_480 });
    expect(red).toMatchObject({ kills: 1 + 36, deaths: 12 + 8, assists: 1 + 28, gold: 7_301 + 4 * 12_480 });
  });

  it("gives the win to the side whose players won, the red one too", () => {
    const players = tenPlayers().map((one) => ({ ...one, win: !one.win }));

    expect(detail(players).teams.map(({ side, win }) => [side, win])).toEqual([
      ["blue", false],
      ["red", true],
    ]);
  });

  it("measures the damage bars against the most damage of the whole match, not of a team", () => {
    const players = tenPlayers({ 2: { damageToChampions: 18_000 }, 8: { damageToChampions: 41_250 } });

    const read = detail(players);

    expect(read.maxDamage).toBe(41_250);
    expect(read.teams[0]?.players[2]?.damage).toBe(18_000);
    expect(read.teams[1]?.players[3]?.damage).toBe(41_250);
  });

  it("has a full length of zero when nobody dealt damage", () => {
    expect(detail(tenPlayers().map((one) => ({ ...one, damageToChampions: 0 }))).maxDamage).toBe(0);
  });

  it("marks the player of the profile, and nobody else", () => {
    const { teams } = detail(tenPlayers());

    expect(teams.flatMap((team) => team.players.filter((one) => one.self).map((one) => one.gameName))).toEqual(["Joueur7"]);
  });

  it("marks nobody when the player of the profile is not in the match", () => {
    const read = detailOf(match(tenPlayers()), "someone-else", lookups);

    expect(read?.teams.flatMap((team) => team.players).some((one) => one.self)).toBe(false);
  });

  it("links each player to their profile, except the ones the search would refuse", () => {
    const players = tenPlayers({
      0: { gameName: "Mid Or Feed", tagLine: "FR1" },
      // A hyphen would move the tag in the address; a player Riot no longer names has no page.
      1: { gameName: "Kazu-ya", tagLine: "EUW" },
      2: { gameName: "", tagLine: "" },
      3: { gameName: "Kazuya", tagLine: "TOOLONG" },
      4: { gameName: "../admin", tagLine: "EUW" },
    });

    const [blue, red] = detail(players).teams;

    expect(blue?.players.map((one) => one.href)).toEqual(["/summoner/Mid%20Or%20Feed-FR1", null, null, null, null]);
    expect(red?.players[0]?.href).toBe("/summoner/Joueur5-EUW");
    // The name stays as the match gives it, link or not.
    expect(blue?.players[1]).toMatchObject({ gameName: "Kazu-ya", tagLine: "EUW" });
  });

  it("names the champion as Data Dragon does, or as the match does when Data Dragon does not know it", () => {
    const players = tenPlayers({ 0: { championId: 62, championName: "MonkeyKing" }, 1: { championId: 950, championName: "Naafiri" } });

    const [blue] = detail(players).teams;

    expect(blue?.players[0]?.champion).toEqual({ id: "MonkeyKing", name: "Wukong" });
    expect(blue?.players[1]?.champion).toEqual({ id: "Naafiri", name: "Naafiri" });
  });

  it("looks up the spells and the runes, a slot staying empty for one Data Dragon does not name", () => {
    const players = tenPlayers({
      0: { summonerSpells: [14, 4], keystone: 8112, secondaryStyle: 8200 },
      // A spell and a keystone out of the files; no runes at all in some modes.
      1: { summonerSpells: [4, 2202], keystone: 9999, secondaryStyle: 8200 },
      2: { summonerSpells: [0, 0], keystone: 0, secondaryStyle: 0 },
    });

    const [blue] = detail(players).teams;

    expect(blue?.players[0]).toMatchObject({ spells: [ignite, flash], keystone: electrocute, secondary: sorcery });
    expect(blue?.players[1]).toMatchObject({ spells: [flash, null], keystone: null, secondary: sorcery });
    expect(blue?.players[2]).toMatchObject({ spells: [null, null], keystone: null, secondary: null });
  });

  it("still gives a detail when Data Dragon gave nothing", () => {
    const [blue] = detail(tenPlayers(), {}, nothing).teams;

    expect(blue?.players[0]).toMatchObject({ champion: { id: "Ahri", name: "Ahri" }, spells: [null, null], keystone: null, secondary: null, kills: 9, deaths: 2, assists: 7, items: [3089, 3020, 0, 0, 0, 0, 3363] });
  });

  it("carries the id of the match, the one its ranks are asked with", () => {
    expect(detail(tenPlayers(), { matchId: "EUW1_7654321" }).matchId).toBe("EUW1_7654321");
  });

  it("carries the ranks the match came with, or none", () => {
    const ranks: MatchRanks = tenPlayers().map((_one, index) => (index === 3 ? null : { tier: "GOLD", division: "I" }));

    expect(detail(tenPlayers(), { ranks }).ranks).toBe(ranks);
    expect(detail(tenPlayers()).ranks).toBeNull();
  });

  it("gives each player their place in the match, whatever the team they end up in", () => {
    // Riot lists the blue side first; nothing here counts on it.
    const players = tenPlayers().reverse();

    const { teams } = detail(players);

    // `Joueur9` is first in the match and first of the red side: its rank is the first of the list.
    expect(teams.map((team) => team.players.map((one) => [one.gameName, one.index]))).toEqual([
      [["Joueur4", 5], ["Joueur3", 6], ["Joueur2", 7], ["Joueur1", 8], ["Joueur0", 9]],
      [["Joueur9", 0], ["Joueur8", 1], ["Joueur7", 2], ["Joueur6", 3], ["Joueur5", 4]],
    ]);
  });

  it("gives each player their share of the kills of their team, their minions and their rate", () => {
    const players = tenPlayers({ 5: { kills: 13 }, 6: { kills: 0 }, 7: { kills: 8, assists: 5, cs: 189 }, 8: { kills: 0 }, 9: { kills: 0 } });

    const [blue, red] = detail(players, { durationSeconds: 1575 }).teams;

    expect(red?.players[2]?.killParticipation).toBeCloseTo((13 / 21) * 100);
    expect(red?.players[2]?.cs).toBe(189);
    expect(red?.players[2]?.csPerMinute).toBeCloseTo(7.2);
    // The other side is measured against its own 45 kills.
    expect(blue?.players[0]?.killParticipation).toBeCloseTo((16 / 45) * 100);
    expect(blue?.players[0]).toMatchObject({ cs: 231, csPerMinute: 8.8 });
  });

  it("has no share of kills for the players of a team without a kill, the other team keeping its own", () => {
    const players = tenPlayers().map((one) => (one.teamId === 100 ? { ...one, kills: 0 } : one));

    const [blue, red] = detail(players).teams;

    expect(blue?.players.map((one) => one.killParticipation)).toEqual([null, null, null, null, null]);
    expect(red?.players.every((one) => one.killParticipation !== null)).toBe(true);
  });

  it("has a rate of zero for a match that lasted no time", () => {
    const [blue] = detail(tenPlayers(), { durationSeconds: 0 }).teams;

    expect(blue?.players[0]).toMatchObject({ cs: 231, csPerMinute: 0 });
  });

  it("carries the remake of the match", () => {
    expect(detail(tenPlayers(), { remake: true }).remake).toBe(true);
    expect(detail(tenPlayers()).remake).toBe(false);
  });

  it("takes teams smaller than five, as long as one wins and the other loses", () => {
    const players = [player({ puuid: "a", teamId: 100, win: false }), player({ puuid: "b", teamId: 200, win: true }), player({ puuid: "c", teamId: 200, win: true })];

    expect(detail(players).teams.map((team) => [team.players.length, team.win])).toEqual([
      [1, false],
      [2, true],
    ]);
  });

  it.each<[string, MatchPlayer[] | null]>([
    ["players that could not be read", null],
    ["no player at all", []],
    ["a player on a side that is neither blue nor red", tenPlayers({ 9: { teamId: 300 } })],
    ["a player without a side", tenPlayers({ 0: { teamId: 0 } })],
    // Arena: sixteen players, which Riot may still spread over two ids.
    ["teams of eight", Array.from({ length: 16 }, (_, index) => player({ puuid: `p${index}`, teamId: index < 8 ? 100 : 200, win: index < 8 }))],
    ["a team of six", [...tenPlayers(), player({ puuid: "p10", teamId: 200, win: false })]],
    // One side wins whole and the other loses whole, or these are not two teams (the first Arena, in pairs).
    ["a winner on the side that lost", tenPlayers({ 8: { win: true } })],
    ["a loser on the side that won", tenPlayers({ 3: { win: false } })],
    ["a single loser against a side that lost too", tenPlayers().map((one, index) => ({ ...one, win: index === 0 }))],
    ["two sides that both won", tenPlayers().map((one) => ({ ...one, win: true }))],
    ["two sides that both lost", tenPlayers().map((one) => ({ ...one, win: false }))],
    ["an empty red side", tenPlayers().slice(0, 5)],
    ["an empty blue side", tenPlayers().slice(5)],
  ])("has no detail for %s", (_what, players) => {
    expect(detailOf(match(players), PUUID, lookups)).toBeNull();
  });
});
