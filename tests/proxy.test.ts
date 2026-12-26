import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { config, proxy } from "@/proxy";

jest.mock("next-auth/jwt", () => ({ getToken: jest.fn() }));

const token = jest.mocked(getToken);
const original = { ...process.env };

beforeEach(() => {
  process.env = { ...original, AUTH_SECRET: "s".repeat(32) };
  delete process.env.NEXTAUTH_URL;
  token.mockReset();
});

afterAll(() => {
  process.env = original;
});

const visit = (path: string) => proxy(new NextRequest(new URL(path, "https://app.test")));

describe("proxy", () => {
  it("lets a signed-in visitor through", async () => {
    token.mockResolvedValue({ sub: "123456789012345678" });

    const response = await visit("/summoner/Kazuya-EUW");

    expect(response.headers.get("location")).toBeNull();
    expect(token).toHaveBeenCalledWith(expect.objectContaining({ secret: "s".repeat(32) }));
  });

  it.each([null, {}])("sends a visitor without a valid session (%p) to the sign-in page, remembering the page", async (value) => {
    token.mockResolvedValue(value);

    const response = await visit("/summoner/Kazuya-EUW?match=EUW1_1");

    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location")!);
    expect(location.origin + location.pathname).toBe("https://app.test/connexion");
    expect(location.searchParams.get("callbackUrl")).toBe("/summoner/Kazuya-EUW?match=EUW1_1");
  });

  it("adds no return page for the home page", async () => {
    token.mockResolvedValue(null);

    const response = await visit("/");

    expect(response.headers.get("location")).toBe("https://app.test/connexion");
  });

  it("fails rather than let everyone in when the secret is missing", async () => {
    delete process.env.AUTH_SECRET;

    await expect(visit("/")).rejects.toThrow(/AUTH_SECRET/);
  });
});

describe("public pages", () => {
  it.each(["/connexion", "/connexion?error=OAuthCallback", "/acces?etat=envoyee"])("leaves %s open without reading the session", async (path) => {
    const response = await visit(path);

    expect(response.headers.get("location")).toBeNull();
    expect(token).not.toHaveBeenCalled();
  });

  it.each(["/connexion-bis", "/accessoires", "/connexion/x"])("guards %s", async (path) => {
    token.mockResolvedValue(null);

    const response = await visit(path);

    expect(response.headers.get("location")).toContain("https://app.test/connexion?callbackUrl=");
  });
});

describe("single address", () => {
  beforeEach(() => {
    process.env.NEXTAUTH_URL = "https://app.test";
  });

  it.each(["/", "/connexion?callbackUrl=%2Fadmin", "/summoner/Kazuya-EUW?match=EUW1_1"])(
    "moves a visit of %s on another address of the app to the one Discord knows",
    async (path) => {
      const response = await proxy(new NextRequest(new URL(path, "https://app-abc123.vercel.test")));

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(`https://app.test${path}`);
      expect(token).not.toHaveBeenCalled();
    },
  );

  it.each(["//evil.test/a", "/\\evil.test/a"])("never leaves for another site (%s)", async (path) => {
    const response = await proxy(new NextRequest(`https://app-abc123.vercel.test${path}`));

    expect(new URL(response.headers.get("location")!).host).toBe("app.test");
  });

  it.each(["https://app.test/", "https://app.test/some/path", "https://app.test:443"])("reads the address from NEXTAUTH_URL=%s", async (value) => {
    process.env.NEXTAUTH_URL = value;
    token.mockResolvedValue({ sub: "123456789012345678" });

    expect((await visit("/")).headers.get("location")).toBeNull();
  });

  it("leaves a visit on the right address alone", async () => {
    token.mockResolvedValue({ sub: "123456789012345678" });

    expect((await visit("/")).headers.get("location")).toBeNull();
  });
});

describe("proxy matcher", () => {
  const pattern = new RegExp(`^${config.matcher[0]}$`);

  it.each(["/", "/summoner/Kazuya-EUW", "/admin", "/api/other", "/connexion", "/acces"])("runs on %s", (path) => {
    expect(pattern.test(path)).toBe(true);
  });

  it.each(["/api/auth/callback/discord", "/_next/static/chunk.js", "/_next/image", "/icon.svg"])("skips %s", (path) => {
    expect(pattern.test(path)).toBe(false);
  });
});
