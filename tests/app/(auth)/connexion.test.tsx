import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { signIn } from "next-auth/react";
import { redirect } from "next/navigation";
import SignInPage from "@/app/(auth)/connexion/page";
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
  render(await SignInPage({ searchParams: Promise.resolve(searchParams) }));

beforeEach(() => {
  jest.mocked(signIn).mockReset().mockResolvedValue(undefined);
  jest.mocked(redirect).mockClear();
  account.mockResolvedValue(null);
});

describe("SignInPage", () => {
  it("says the app is by invitation and offers Discord only", async () => {
    await show();

    expect(screen.getByRole("heading", { level: 1, name: fr.auth.invitationOnly })).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows Discord's mark without adding it to the button's name", async () => {
    await show({});
    const button = screen.getByRole("button", { name: fr.auth.continueWithDiscord });

    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("starts the Discord sign-in towards the page that was asked for, once", async () => {
    await show({ callbackUrl: "/summoner/Kazuya-EUW?match=EUW1_1" });
    const button = screen.getByRole("button", { name: fr.auth.continueWithDiscord });

    await userEvent.click(button);
    await userEvent.click(button);

    expect(signIn).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledWith("discord", { callbackUrl: "/summoner/Kazuya-EUW?match=EUW1_1" });
  });

  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "/\n/evil.test", "javascript:alert(1)"])(
    "falls back to the home page for the return address %s",
    async (callbackUrl) => {
      await show({ callbackUrl });

      await userEvent.click(screen.getByRole("button", { name: fr.auth.continueWithDiscord }));

      expect(signIn).toHaveBeenCalledWith("discord", { callbackUrl: "/" });
    },
  );

  it.each([
    ["indisponible", fr.auth.errors.unavailable],
    ["OAuthCallback", fr.auth.errors.generic],
    ["<script>alert(1)</script>", fr.auth.errors.generic],
  ])("explains the error %s with its own words", async (error, message) => {
    await show({ error });

    expect(screen.getByRole("alert")).toHaveTextContent(message);
  });

  it("shows the code of a failed step, and only a code", async () => {
    await show({ error: "OAuthCallback" });
    expect(screen.getByRole("alert")).toHaveTextContent("Code : OAuthCallback");
  });

  it.each(["indisponible", "<script>alert(1)</script>", "x".repeat(41)])("shows no code for %s", async (error) => {
    await show({ error });
    expect(screen.getByRole("alert")).not.toHaveTextContent("Code");
  });

  it("lets the visitor try again when the sign-in could not start", async () => {
    jest.mocked(signIn).mockRejectedValueOnce(new Error("offline"));
    await show();
    const button = screen.getByRole("button", { name: fr.auth.continueWithDiscord });

    await userEvent.click(button);
    await userEvent.click(button);

    expect(signIn).toHaveBeenCalledTimes(2);
  });

  it("sends someone already signed in to the page they asked for", async () => {
    account.mockResolvedValue({ discordId: "123456789012345678", name: "kazuya", avatarUrl: null });

    await expect(show({ callbackUrl: "/admin" })).rejects.toThrow("REDIRECT /admin");
    // The whole address: "REDIRECT //evil.test" starts with "REDIRECT /" too.
    await expect(show({ callbackUrl: "//evil.test" })).rejects.toThrow(new Error("REDIRECT /"));
    // Browsers drop tabs from an address: this one would read as "//evil.test".
    await expect(show({ callbackUrl: "/\t/evil.test" })).rejects.toThrow(new Error("REDIRECT /"));
    expect(jest.mocked(redirect).mock.calls).toEqual([["/admin"], ["/"], ["/"]]);
  });
});
