import { BackendError, backendFetch, backendPath } from "@/lib/backend";

const TOKEN = "t".repeat(32);
const original = { ...process.env };
const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();

beforeEach(() => {
  process.env = { ...original, BACKEND_URL: "https://backend.test", INTERNAL_API_TOKEN: TOKEN };
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  process.env = original;
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function lastCall() {
  const [url, init] = fetchMock.mock.calls.at(-1)!;
  return { url, init, headers: init.headers as Record<string, string> };
}

describe("backendPath", () => {
  it("encodes interpolated values", () => {
    expect(backendPath`/api/summoners/by-riot-id/${"Lumière x"}/${"FR1"}`).toBe(
      "/api/summoners/by-riot-id/Lumi%C3%A8re%20x/FR1",
    );
    expect(backendPath`/api/matches/${"a/b?c#d"}`).toBe("/api/matches/a%2Fb%3Fc%23d");
  });

  it.each(["..", ".", "", "\ud800"])("refuses the segment %p, which would change the route or cannot be encoded", (segment) => {
    expect(() => backendPath`/api/summoners/${segment}/ranked`).toThrow(BackendError);
  });

  it("refuses a path that could change the host", () => {
    expect(() => backendPath`//evil.test/api`).toThrow();
    expect(() => backendPath`api/health`).toThrow();
  });
});

describe("backendFetch", () => {
  it("sends the internal token and returns the data", async () => {
    fetchMock.mockResolvedValue(json({ data: { status: "ok" } }));

    await expect(backendFetch(backendPath`/api/health`)).resolves.toEqual({ status: "ok" });

    const { url, init, headers } = lastCall();
    expect(url).toBe("https://backend.test/api/health");
    expect(init.method).toBe("GET");
    expect(init.cache).toBe("no-store");
    expect(init.redirect).toBe("error");
    expect(headers["X-Internal-Token"]).toBe(TOKEN);
    expect(headers["X-User-Id"]).toBeUndefined();
    expect(init.body).toBeUndefined();
  });

  it("forwards the signed-in user and a JSON body", async () => {
    fetchMock.mockResolvedValue(json({ data: { allowed: true } }));

    await backendFetch(backendPath`/internal/access/check`, {
      method: "POST",
      body: { type: "discord", identifier: "123456789012345678" },
      userId: "discord:123456789012345678",
    });

    const { init, headers } = lastCall();
    expect(init.method).toBe("POST");
    expect(headers["X-User-Id"]).toBe("discord:123456789012345678");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual({ type: "discord", identifier: "123456789012345678" });
  });

  it("returns nothing for a 204", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(backendFetch(backendPath`/internal/access/entries/${"abc"}`, { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("turns a backend error into a BackendError with its status and code", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "SUMMONER_NOT_FOUND", message: "No EUW player" } }, 404));

    await expect(backendFetch(backendPath`/api/summoners/${"x"}`)).rejects.toMatchObject({
      name: "BackendError",
      status: 404,
      code: "SUMMONER_NOT_FOUND",
      message: "No EUW player",
    });
  });

  it("keeps the status when the error body is not the expected JSON", async () => {
    fetchMock.mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 502 }));

    await expect(backendFetch(backendPath`/api/health`)).rejects.toMatchObject({ status: 502, code: "BACKEND_ERROR" });
  });

  it("refuses a success without data", async () => {
    fetchMock.mockResolvedValue(json({ status: "ok" }));

    await expect(backendFetch(backendPath`/api/health`)).rejects.toMatchObject({ status: 502, code: "BACKEND_BAD_RESPONSE" });
  });

  it("reports an unreachable backend without leaking the token", async () => {
    fetchMock.mockRejectedValue(new Error(`connect ECONNREFUSED with header ${TOKEN}`));

    const error = await backendFetch(backendPath`/api/health`).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(BackendError);
    expect(error).toMatchObject({ status: 503, code: "BACKEND_UNREACHABLE" });
    expect(JSON.stringify(error) + String((error as Error).stack) + String((error as Error).cause)).not.toContain(TOKEN);
  });

  it("tells a timeout apart from an unreachable backend", async () => {
    fetchMock.mockRejectedValue(new DOMException("The operation timed out", "TimeoutError"));

    await expect(backendFetch(backendPath`/api/health`)).rejects.toMatchObject({ status: 504, code: "BACKEND_TIMEOUT" });
  });

  it("fails loudly, before any request, when the configuration is missing", async () => {
    delete process.env.INTERNAL_API_TOKEN;

    await expect(backendFetch(backendPath`/api/health`)).rejects.toThrow(/INTERNAL_API_TOKEN/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
