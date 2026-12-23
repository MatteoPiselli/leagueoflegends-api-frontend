import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { refreshProfile } from "@/features/profile/actions";
import { ProfileHeader, ProfileHeaderSkeleton } from "@/features/profile/components/profile-header";
import { getSummoner } from "@/features/profile/queries";
import { getGameVersion } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";

jest.mock("@/features/profile/queries", () => ({ getSummoner: jest.fn() }));
jest.mock("@/features/profile/actions", () => ({ refreshProfile: jest.fn() }));
jest.mock("@/lib/ddragon", () => ({
  ...jest.requireActual<typeof import("@/lib/ddragon")>("@/lib/ddragon"),
  getGameVersion: jest.fn(),
}));

const query = jest.mocked(getSummoner);
const action = jest.mocked(refreshProfile);
const USER = "discord:123456789012345678";
const PUUID = "p".repeat(78);
const asked = { gameName: "kazuya", tagLine: "euw" };
const summoner = { puuid: PUUID, gameName: "Kazuya", tagLine: "EUW", profileIconId: 4568, summonerLevel: 412, updatedAt: "2026-12-23T11:57:00.000Z" };

const show = async () => render(await ProfileHeader({ riotId: asked, userId: USER }));

beforeEach(() => {
  query.mockReset().mockResolvedValue(summoner);
  action.mockReset().mockResolvedValue({ message: null, failed: false });
  jest.mocked(getGameVersion).mockResolvedValue("16.24.1");
  jest.useFakeTimers({ now: new Date("2026-12-23T12:00:00.000Z"), doNotFake: ["setTimeout", "setInterval", "queueMicrotask", "nextTick", "setImmediate"] });
});
afterEach(() => jest.useRealTimers());

describe("ProfileHeader", () => {
  it("names the player as Riot spells them, with level, icon and date of the last read", async () => {
    const { container } = await show();

    expect(query).toHaveBeenCalledWith("kazuya", "euw", USER);
    expect(screen.getByRole("heading", { level: 1, name: "Kazuya #EUW" })).toBeInTheDocument();
    // On the icon: the number alone, with its name for a screen reader.
    expect(screen.getByText("412").textContent).toBe("Niveau 412");
    expect(screen.getByText("Mis à jour il y a 3 min")).toBeInTheDocument();
    expect(decodeURIComponent(container.querySelector("img")?.getAttribute("src") ?? "")).toContain(
      "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/profileicon/4568.png",
    );
  });

  it("sends the player's PUUID and shown Riot ID with the button", async () => {
    await show();

    await userEvent.click(screen.getByRole("button", { name: fr.profile.refresh.submit }));

    expect(Object.fromEntries(action.mock.calls[0]?.[1] ?? [])).toEqual({ puuid: PUUID, gameName: "Kazuya", tagLine: "EUW", updatedAt: summoner.updatedAt });
  });

  it("says, without alarm, that the profile was just refreshed", async () => {
    action.mockResolvedValue({ message: fr.profile.refresh.tooSoon(2), failed: false });
    await show();

    await userEvent.click(screen.getByRole("button", { name: fr.profile.refresh.submit }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(fr.profile.refresh.tooSoon(2)));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("announces a refresh that failed", async () => {
    action.mockResolvedValue({ message: fr.profile.refresh.problems.busy, failed: true });
    await show();

    await userEvent.click(screen.getByRole("button", { name: fr.profile.refresh.submit }));

    expect(await screen.findByRole("alert")).toHaveTextContent(fr.profile.refresh.problems.busy);
  });

  it.each([
    ["notFound", "Aucun joueur EUW ne s'appelle kazuya#euw", fr.profile.problems.notFound.message],
    ["busy", fr.profile.problems.busy.title, fr.profile.problems.busy.message],
    ["unavailable", fr.profile.problems.unavailable.title, fr.profile.problems.unavailable.message],
  ] as const)("says why the player cannot be shown (%s), keeps the name and offers no refresh", async (problem, title, message) => {
    query.mockResolvedValue(problem);
    await show();

    expect(screen.getByRole("heading", { level: 1, name: "kazuya #euw" })).toBeInTheDocument();
    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("ProfileHeaderSkeleton", () => {
  it("already names the player, and tells screen readers that the rest is loading", () => {
    render(<ProfileHeaderSkeleton riotId={asked} />);

    expect(screen.getByRole("heading", { level: 1, name: "kazuya #euw" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(fr.profile.loading);
  });
});
