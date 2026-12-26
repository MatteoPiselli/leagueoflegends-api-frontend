import { BackendError, backendFetch, backendPath } from "@/lib/backend";
import { readBackend } from "@/lib/backend-read";

jest.mock("server-only", () => ({}));
jest.mock("@/lib/backend", () => ({
  ...jest.requireActual<typeof import("@/lib/backend")>("@/lib/backend"),
  backendFetch: jest.fn(),
}));

const backend = jest.mocked(backendFetch);
const path = backendPath`/api/things/${"a b"}`;
const read = (value: unknown) => (typeof value === "number" ? value : null);
let logged: jest.SpyInstance;

beforeEach(() => {
  backend.mockReset();
  logged = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => logged.mockRestore());

describe("readBackend", () => {
  it("returns what the reader recognises, asked as given", async () => {
    backend.mockResolvedValue(3);

    await expect(readBackend("Thing", path, read, { userId: "discord:1", timeoutMs: 5 })).resolves.toBe(3);
    expect(backend).toHaveBeenCalledWith("/api/things/a%20b", { userId: "discord:1", timeoutMs: 5 });
  });

  it("does not show an answer the reader refuses, and logs it", async () => {
    backend.mockResolvedValue("three");

    await expect(readBackend("Thing", path, read)).resolves.toBe("unavailable");
    expect(logged).toHaveBeenCalledWith("Thing read failed: unexpected answer from the backend");
  });

  it.each([
    [new BackendError(503, "RIOT_RATE_LIMITED", "x"), "busy"],
    [new BackendError(429, "RATE_LIMITED", "x"), "busy"],
    [new BackendError(504, "BACKEND_TIMEOUT", "x"), "unavailable"],
    [new BackendError(400, "VALIDATION_ERROR", "x"), "unavailable"],
  ])("turns a backend error into a reason, logged without its words (%p)", async (error, problem) => {
    backend.mockRejectedValue(error);

    await expect(readBackend("Thing", path, read)).resolves.toBe(problem);
    expect(logged).toHaveBeenCalledWith(`Thing read failed: ${error.status} ${error.code}`);
  });

  it("does not log a player who does not exist", async () => {
    backend.mockRejectedValue(new BackendError(404, "SUMMONER_NOT_FOUND", "x"));

    await expect(readBackend("Thing", path, read)).resolves.toBe("notFound");
    expect(logged).not.toHaveBeenCalled();
  });

  it("lets an unexpected error through", async () => {
    backend.mockRejectedValue(new TypeError("bug"));

    await expect(readBackend("Thing", path, read)).rejects.toThrow("bug");
  });
});
