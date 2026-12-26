import { checkSignIn, forgetAccess, getAccess, requestAccess } from "@/features/auth/access";
import { BackendError, backendFetch } from "@/lib/backend";

jest.mock("@/lib/backend", () => ({
  ...jest.requireActual<typeof import("@/lib/backend")>("@/lib/backend"),
  backendFetch: jest.fn(),
}));

const fetchMock = jest.mocked(backendFetch);
const ID = "123456789012345678";
const IDENTITY = { id: ID, username: "kazuya", avatarUrl: null };
const NOW = Date.UTC(2026, 11, 22, 12);
const MINUTE = 60_000;
const allowed = { allowed: true, owner: false, expiresAt: null };
const denied = { allowed: false, owner: false, expiresAt: null };

beforeEach(() => {
  fetchMock.mockReset();
  forgetAccess();
});

describe("checkSignIn", () => {
  it("sends the Discord profile and the caller to the backend", async () => {
    fetchMock.mockResolvedValue(allowed);

    await expect(checkSignIn(IDENTITY, NOW)).resolves.toEqual({ allowed: true, owner: false });

    expect(fetchMock).toHaveBeenCalledWith("/internal/access/check", {
      method: "POST",
      body: { type: "discord", identifier: ID, username: "kazuya", avatarUrl: null },
      userId: `discord:${ID}`,
    });
  });
});

describe("getAccess", () => {
  const down = new BackendError(503, "BACKEND_UNREACHABLE", "down");

  it("asks the backend at most once every two minutes per account", async () => {
    fetchMock.mockResolvedValue(allowed);

    await getAccess(ID, NOW);
    await getAccess(ID, NOW + 2 * MINUTE - 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await getAccess(ID, NOW + 2 * MINUTE);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith("/internal/access/check", {
      method: "POST",
      body: { type: "discord", identifier: ID },
      userId: `discord:${ID}`,
      timeoutMs: 5000,
    });
  });

  it("cuts an access the backend no longer grants", async () => {
    fetchMock.mockResolvedValueOnce(allowed).mockResolvedValueOnce(denied);

    await expect(getAccess(ID, NOW)).resolves.toMatchObject({ allowed: true });
    await expect(getAccess(ID, NOW + 2 * MINUTE)).resolves.toMatchObject({ allowed: false });
  });

  it("never keeps a refusal: someone just accepted gets in at once", async () => {
    fetchMock.mockResolvedValueOnce(denied).mockResolvedValueOnce(allowed);

    await expect(getAccess(ID, NOW)).resolves.toMatchObject({ allowed: false });
    await expect(getAccess(ID, NOW + 1)).resolves.toMatchObject({ allowed: true });
  });

  it("starts from the answer given at sign-in", async () => {
    fetchMock.mockResolvedValue({ allowed: true, owner: true, expiresAt: null });
    await checkSignIn(IDENTITY, NOW);

    await expect(getAccess(ID, NOW + MINUTE)).resolves.toEqual({ allowed: true, owner: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps a known access while the backend is down, asking again every 30 seconds", async () => {
    fetchMock.mockResolvedValueOnce(allowed).mockRejectedValue(down);
    await getAccess(ID, NOW);
    const outage = NOW + 3 * MINUTE;

    await expect(getAccess(ID, outage)).resolves.toMatchObject({ allowed: true });
    await getAccess(ID, outage + 29_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await getAccess(ID, outage + 30_000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("stops trusting a known access after an hour without the backend", async () => {
    fetchMock.mockResolvedValueOnce(allowed).mockRejectedValue(down);
    await getAccess(ID, NOW);

    await expect(getAccess(ID, NOW + 59 * MINUTE)).resolves.toMatchObject({ allowed: true });
    await expect(getAccess(ID, NOW + 60 * MINUTE)).rejects.toBe(down);
  });

  it.each([
    [401, "UNAUTHORIZED"],
    [400, "VALIDATION_ERROR"],
  ])("does not fall back on a %i: that is not an outage", async (status, code) => {
    fetchMock.mockResolvedValueOnce(allowed).mockRejectedValue(new BackendError(status, code, "no"));
    await getAccess(ID, NOW);

    await expect(getAccess(ID, NOW + 3 * MINUTE)).rejects.toMatchObject({ status });
  });

  it("fails when the backend is down and nothing is known about the account", async () => {
    fetchMock.mockRejectedValue(down);

    await expect(getAccess(ID, NOW)).rejects.toBe(down);
  });

  it("only trusts a literal true", async () => {
    fetchMock.mockResolvedValue({ allowed: "yes", owner: 1 } as never);

    await expect(getAccess(ID, NOW)).resolves.toEqual({ allowed: false, owner: false });
  });
});

describe("requestAccess", () => {
  it.each([
    [true, "sent"],
    [false, "full"],
  ] as const)("reads queued=%p as %s", async (queued, outcome) => {
    fetchMock.mockResolvedValue({ queued });

    await expect(requestAccess(IDENTITY)).resolves.toBe(outcome);
    expect(fetchMock).toHaveBeenCalledWith("/internal/access/requests", {
      method: "POST",
      body: { identifier: ID, username: "kazuya", avatarUrl: null },
      userId: `discord:${ID}`,
    });
  });

  it("treats an access granted in the meantime as good news", async () => {
    fetchMock.mockRejectedValue(new BackendError(409, "ACCESS_ALREADY_GRANTED", "already"));

    await expect(requestAccess(IDENTITY)).resolves.toBe("granted");
  });

  it("lets other failures through", async () => {
    fetchMock.mockRejectedValue(new BackendError(400, "VALIDATION_ERROR", "bad"));

    await expect(requestAccess(IDENTITY)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
