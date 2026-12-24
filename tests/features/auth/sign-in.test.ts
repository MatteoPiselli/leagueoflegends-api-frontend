import { checkSignIn, requestAccess } from "@/features/auth/access";
import { decideSignIn } from "@/features/auth/sign-in";
import { BackendError } from "@/lib/backend";

jest.mock("@/features/auth/access");

const check = jest.mocked(checkSignIn);
const request = jest.mocked(requestAccess);
const IDENTITY = { id: "123456789012345678", username: "kazuya", avatarUrl: null };

let logged: jest.SpyInstance;

beforeEach(() => {
  jest.resetAllMocks();
  logged = jest.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => logged.mockRestore());

describe("decideSignIn", () => {
  it("opens the session of someone on the list, without filing a request", async () => {
    check.mockResolvedValue({ allowed: true, owner: false });

    await expect(decideSignIn(IDENTITY)).resolves.toBe(true);
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    ["sent", "/acces?etat=envoyee"],
    ["full", "/acces?etat=pleine"],
    ["granted", "/acces?etat=acceptee"],
  ] as const)("files a request for anyone else and says how it went (%s)", async (outcome, path) => {
    check.mockResolvedValue({ allowed: false, owner: false });
    request.mockResolvedValue(outcome);

    await expect(decideSignIn(IDENTITY)).resolves.toBe(path);
    expect(request).toHaveBeenCalledWith(IDENTITY);
  });

  it.each([
    ["the check", () => check.mockRejectedValue(new Error("down"))],
    [
      "the request",
      () => {
        check.mockResolvedValue({ allowed: false, owner: false });
        request.mockRejectedValue(new Error("down"));
      },
    ],
  ])("never opens a session when %s fails", async (_name, arrange) => {
    arrange();

    await expect(decideSignIn(IDENTITY)).resolves.toBe("/connexion?error=indisponible");
    expect(logged).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logged.mock.calls)).not.toContain(IDENTITY.id);
  });

  it("keeps the status and the code of a backend failure for the log, not its words", async () => {
    check.mockRejectedValue(new BackendError(401, "UNAUTHORIZED", "Invalid internal token for 10.0.0.1"));

    await expect(decideSignIn(IDENTITY)).resolves.toBe("/connexion?error=indisponible");
    expect(logged.mock.calls).toEqual([["Sign-in access check failed: 401 UNAUTHORIZED"]]);
  });

  it("logs a failure that is not one of the backend without its words", async () => {
    check.mockRejectedValue(new TypeError("Cannot read properties of undefined (reading 'allowed')"));

    await expect(decideSignIn(IDENTITY)).resolves.toBe("/connexion?error=indisponible");
    expect(logged.mock.calls).toEqual([["Sign-in access check failed: unexpected error"]]);
  });
});
