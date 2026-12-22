import { render, screen } from "@testing-library/react";
import HomePage from "@/app/(app)/page";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/lib/session";

jest.mock("next-auth/react", () => ({ signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/lib/session", () => ({ requireUser: jest.fn() }));

const user = jest.mocked(requireUser);

describe("HomePage", () => {
  it("shows what the app does as the main heading", async () => {
    user.mockResolvedValue({ userId: "discord:123456789012345678", name: "kazuya", avatarUrl: null, owner: false });

    render(await HomePage());

    expect(screen.getByRole("heading", { level: 1, name: fr.home.title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: fr.auth.signOut })).toBeInTheDocument();
  });

  it("offers the access page to the owner only", async () => {
    user.mockResolvedValue({ userId: "discord:123456789012345678", name: "kazuya", avatarUrl: null, owner: false });
    const { unmount } = render(await HomePage());
    expect(screen.queryByRole("link", { name: fr.admin.link })).not.toBeInTheDocument();
    unmount();

    user.mockResolvedValue({ userId: "discord:123456789012345678", name: "matteo", avatarUrl: null, owner: true });
    render(await HomePage());
    expect(screen.getByRole("link", { name: fr.admin.link })).toHaveAttribute("href", "/admin");
  });

  it("renders nothing for someone who may not use the app", async () => {
    user.mockRejectedValue(new Error("REDIRECT /connexion"));

    await expect(HomePage()).rejects.toThrow("REDIRECT /connexion");
  });
});
