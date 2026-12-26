import type { Session } from "next-auth";
import { getAuthOptions } from "@/auth";
import { decideSignIn } from "@/features/auth/sign-in";

jest.mock("@/features/auth/sign-in");

const decide = jest.mocked(decideSignIn);
const original = { ...process.env };
const ENV = { AUTH_SECRET: "s".repeat(32), AUTH_DISCORD_ID: "client-id", AUTH_DISCORD_SECRET: "client-secret", NEXTAUTH_URL: "http://localhost:3001" };

beforeEach(() => {
  process.env = { ...original, ...ENV };
  decide.mockReset();
});

afterAll(() => {
  process.env = original;
});

describe("getAuthOptions", () => {
  it.each(["AUTH_SECRET", "AUTH_DISCORD_ID", "AUTH_DISCORD_SECRET"])("refuses to start without %s", (name) => {
    delete process.env[name];

    expect(() => getAuthOptions()).toThrow(new RegExp(name));
  });

  it.each([undefined, "", "app.example.test", "ftp://app.example.test"])("refuses NEXTAUTH_URL=%p", (value) => {
    process.env = { ...process.env, NEXTAUTH_URL: value };
    if (value === undefined) delete process.env.NEXTAUTH_URL;

    expect(() => getAuthOptions()).toThrow(/NEXTAUTH_URL/);
  });

  it("refuses a short secret without echoing it", () => {
    process.env.AUTH_SECRET = "too-short";

    expect(() => getAuthOptions()).toThrow(/AUTH_SECRET/);
    expect(() => getAuthOptions()).not.toThrow(/too-short/);
  });

  it("keeps a 30-day cookie session and its own pages", () => {
    const options = getAuthOptions();

    expect(options.session).toEqual({ strategy: "jwt", maxAge: 30 * 24 * 60 * 60 });
    expect(options.pages).toEqual({ signIn: "/connexion", error: "/connexion" });
  });

  it("asks Discord for the identity only, not the e-mail", () => {
    const [discord] = getAuthOptions().providers;

    expect(discord?.id).toBe("discord");
    expect(JSON.stringify(discord?.options)).toContain("scope=identify");
    expect(JSON.stringify(discord?.options)).not.toContain("email");
  });
});

describe("Discord answer", () => {
  // Built the way Auth.js v4 builds its OAuth client (core/lib/oauth/client.js).
  const client = async () => {
    const { Issuer } = await import("openid-client");
    const [discord] = getAuthOptions().providers;
    const issuer = new Issuer({ issuer: (discord?.options as { issuer?: string }).issuer!, token_endpoint: "https://discord.test/token" });
    return new issuer.Client({ client_id: "client-id", client_secret: "client-secret", redirect_uris: ["https://app.test/cb"] });
  };
  const answer = async (iss: string) => {
    const discord = await client();
    // No network: the token exchange is where a valid answer ends up.
    jest.spyOn(discord, "grant").mockRejectedValue(new Error("reached the token exchange"));
    return discord.oauthCallback("https://app.test/cb", { code: "c", state: "s", iss }, { state: "s" }).catch((error: Error) => error.message);
  };

  it("accepts the issuer Discord puts in its answer", async () => {
    await expect(answer("https://discord.com")).resolves.toBe("reached the token exchange");
  });

  it("refuses an answer that names another issuer", async () => {
    await expect(answer("https://evil.test")).resolves.toMatch(/iss mismatch/);
  });
});

describe("signIn callback", () => {
  const signIn = (args: object) => getAuthOptions().callbacks!.signIn!(args as never);
  const account = { provider: "discord", providerAccountId: "123456789012345678" };

  it("hands the confirmed Discord identity to the access decision", async () => {
    decide.mockResolvedValue("/acces?etat=envoyee");

    const result = await signIn({ account, user: { id: "x", name: "kazuya", image: "https://cdn.discordapp.com/embed/avatars/0.png" } });

    expect(result).toBe("/acces?etat=envoyee");
    expect(decide).toHaveBeenCalledWith({
      id: "123456789012345678",
      username: "kazuya",
      avatarUrl: "https://cdn.discordapp.com/embed/avatars/0.png",
    });
  });

  it("hands over no avatar for an account that has none", async () => {
    decide.mockResolvedValue(true);

    await expect(signIn({ account, user: { id: "x", name: "kazuya" } })).resolves.toBe(true);
    expect(decide).toHaveBeenCalledWith({ id: "123456789012345678", username: "kazuya", avatarUrl: null });
  });

  it.each([
    ["another provider", { account: { ...account, provider: "github" }, user: { id: "x", name: "kazuya" } }],
    ["no account", { account: null, user: { id: "x", name: "kazuya" } }],
    ["no username", { account, user: { id: "x" } }],
  ])("refuses %s without asking the backend", async (_name, args) => {
    await expect(signIn(args)).resolves.toBe(false);
    expect(decide).not.toHaveBeenCalled();
  });
});

describe("session callback", () => {
  it("exposes the Discord ID", async () => {
    const session = { user: { name: "kazuya" }, expires: "" } as Session;

    const result = await getAuthOptions().callbacks!.session!({ session, token: { sub: "123456789012345678" } } as never);

    expect((result as Session).user.id).toBe("123456789012345678");
  });

  it("gives no ID to a session whose token names nobody", async () => {
    const session = { user: { name: "kazuya" }, expires: "" } as Session;

    const result = await getAuthOptions().callbacks!.session!({ session, token: {} } as never);

    expect((result as Session).user).toEqual({ name: "kazuya" });
  });
});
