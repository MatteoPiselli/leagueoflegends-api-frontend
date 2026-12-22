import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { config, proxy } from "@/proxy";

jest.mock("next-auth/jwt", () => ({ getToken: jest.fn() }));

const token = jest.mocked(getToken);
const original = { ...process.env };

beforeEach(() => {
  process.env = { ...original, AUTH_SECRET: "s".repeat(32) };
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

describe("proxy matcher", () => {
  const pattern = new RegExp(`^${config.matcher[0]}$`);

  it.each(["/", "/summoner/Kazuya-EUW", "/admin", "/api/other", "/connexion-bis", "/accessoires"])("guards %s", (path) => {
    expect(pattern.test(path)).toBe(true);
  });

  it.each(["/connexion", "/acces", "/api/auth/callback/discord", "/_next/static/chunk.js", "/_next/image", "/icon.svg"])(
    "leaves %s open",
    (path) => {
      expect(pattern.test(path)).toBe(false);
    },
  );
});
