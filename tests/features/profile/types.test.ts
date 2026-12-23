import { readSummoner } from "@/features/profile/types";

const PUUID = "p".repeat(78);
const summoner = { puuid: PUUID, gameName: "Kazuya", tagLine: "EUW", profileIconId: 4568, summonerLevel: 412, updatedAt: "2026-12-23T11:57:00.000Z" };

describe("readSummoner", () => {
  it("keeps the fields of a player and nothing else", () => {
    expect(readSummoner({ ...summoner, _id: "internal" })).toEqual(summoner);
  });

  it.each([
    null,
    "Kazuya",
    { ...summoner, puuid: "../admin" },
    { ...summoner, gameName: "" },
    { ...summoner, tagLine: 7 },
    // It would end up in the address of an image.
    { ...summoner, profileIconId: "1/../../x" },
    { ...summoner, profileIconId: -1 },
    { ...summoner, summonerLevel: "412" },
    { ...summoner, updatedAt: "yesterday" },
  ])("refuses an answer that is not a player (%p)", (value) => {
    expect(readSummoner(value)).toBeNull();
  });
});
