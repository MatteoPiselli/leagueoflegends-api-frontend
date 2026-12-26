import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { signOut } from "next-auth/react";
import AccessPage from "@/app/(auth)/acces/page";
import { fr } from "@/lib/i18n/fr";
import { getSessionAccount } from "@/lib/session";

jest.mock("next-auth/react", () => ({ signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: jest.fn((path: string) => {
    throw new Error(`REDIRECT ${path}`);
  }),
}));
jest.mock("@/lib/session", () => ({ getSessionAccount: jest.fn() }));

const account = jest.mocked(getSessionAccount);
const show = async (searchParams: Record<string, string> = {}) =>
  render(await AccessPage({ searchParams: Promise.resolve(searchParams) }));

beforeEach(() => {
  jest.mocked(signOut).mockReset();
  account.mockResolvedValue(null);
});

describe("AccessPage", () => {
  it.each([
    ["envoyee", fr.auth.access.sent.title],
    ["pleine", fr.auth.access.full.title],
    ["acceptee", fr.auth.access.granted.title],
  ])("tells how the request went (%s) and leads back to the sign-in page", async (etat, title) => {
    await show({ etat });

    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: fr.auth.backToSignIn })).toHaveAttribute("href", "/connexion");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("tells a signed-in person their access has ended and lets them sign out", async () => {
    account.mockResolvedValue({ discordId: "123456789012345678", name: "kazuya", avatarUrl: null });
    await show();

    expect(screen.getByRole("heading", { level: 1, name: fr.auth.access.ended.title })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: fr.auth.signOut }));

    expect(signOut).toHaveBeenCalledWith({ callbackUrl: "/connexion" });
    expect(screen.getByRole("link", { name: fr.auth.access.ended.retry })).toHaveAttribute("href", "/");
  });

  it("sends a visitor with nothing to be told to the sign-in page", async () => {
    await expect(show({ etat: "autre" })).rejects.toThrow("REDIRECT /connexion");
  });
});
