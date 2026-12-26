import type { MatchPlayer } from "@/features/matches/types";

// Players of a match for the tests of its detail. The backend names the fields the same way,
// so one of them also stands for a participant of its answer.

export const player = (over: Partial<MatchPlayer> = {}): MatchPlayer => ({
  puuid: "other",
  gameName: "Kazuya",
  tagLine: "EUW",
  win: true,
  championId: 103,
  championName: "Ahri",
  teamId: 100,
  // No post, as in a mode without posts: nobody faces anybody unless a test says so.
  position: "",
  kills: 9,
  deaths: 2,
  assists: 7,
  cs: 231,
  visionScore: 22,
  gold: 12_480,
  damageToChampions: 29_412,
  items: [3089, 3020, 0, 0, 0, 0, 3363],
  summonerSpells: [4, 14],
  keystone: 8112,
  secondaryStyle: 8200,
  ...over,
});

/** Five players a side, the blue side first and winning: `p0` to `p4`, then `p5` to `p9`. */
export const tenPlayers = (overs: Record<number, Partial<MatchPlayer>> = {}): MatchPlayer[] =>
  Array.from({ length: 10 }, (_, index) =>
    player({ puuid: `p${index}`, gameName: `Joueur${index}`, teamId: index < 5 ? 100 : 200, win: index < 5, ...overs[index] }),
  );

/** The posts of Summoner's Rift, in the order Riot lists the players of a side. */
export const POSITIONS = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"] as const;

/** The same ten players, each at a post: `p0` faces `p5` at the top, `p2` faces `p7` in the middle, and so on. */
export const lanedPlayers = (overs: Record<number, Partial<MatchPlayer>> = {}): MatchPlayer[] =>
  tenPlayers(Object.fromEntries(Array.from({ length: 10 }, (_, index) => [index, { position: POSITIONS[index % 5], ...overs[index] }])));
