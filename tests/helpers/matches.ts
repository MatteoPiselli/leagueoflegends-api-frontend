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
