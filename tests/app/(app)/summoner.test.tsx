import { render, screen } from "@testing-library/react";
import ProfilePage from "@/app/(app)/summoner/[riotId]/page";
import { requireUser } from "@/lib/session";

jest.mock("@/lib/session", () => ({ requireUser: jest.fn() }));
jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

const user = jest.mocked(requireUser);
const page = (riotId: string) => ProfilePage({ params: Promise.resolve({ riotId }) });

beforeEach(() => {
  user.mockReset().mockResolvedValue({ userId: "discord:123456789012345678", name: "kazuya", avatarUrl: null, owner: false });
});

describe("ProfilePage (stand-in)", () => {
  it("names the player that was searched", async () => {
    render(await page("Mid%20Or%20Feed-FR1"));

    expect(screen.getByRole("heading", { level: 1, name: "Mid Or Feed#FR1" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour à l'accueil" })).toHaveAttribute("href", "/");
  });

  it.each(["Kazuya", "..%2Fadmin-EUW"])("answers not found for %s", async (slug) => {
    await expect(page(slug)).rejects.toThrow("NOT_FOUND");
  });

  it("renders nothing for someone who may not use the app", async () => {
    user.mockRejectedValue(new Error("REDIRECT /connexion"));

    await expect(page("Kazuya-EUW")).rejects.toThrow("REDIRECT /connexion");
  });
});
