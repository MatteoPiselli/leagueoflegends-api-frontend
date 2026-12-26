import { revalidatePath } from "next/cache";
import { answerRequest, removeEntry } from "@/features/admin/actions";
import { BackendError, backendFetch } from "@/lib/backend";
import { fr } from "@/lib/i18n/fr";
import { requireOwner } from "@/lib/session";

jest.mock("server-only", () => ({}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("@/lib/session", () => ({ requireOwner: jest.fn() }));
jest.mock("@/lib/backend", () => ({
  ...jest.requireActual<typeof import("@/lib/backend")>("@/lib/backend"),
  backendFetch: jest.fn(),
}));

const backend = jest.mocked(backendFetch);
const owner = jest.mocked(requireOwner);
const refresh = jest.mocked(revalidatePath);
const OWNER = "discord:123456789012345678";
const ID = "a1b2c3d4e5f6a1b2c3d4e5f6";
const none = { error: null };

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  Object.entries(fields).forEach(([name, value]) => data.set(name, value));
  return data;
};

beforeEach(() => {
  backend.mockReset().mockResolvedValue(undefined);
  refresh.mockClear();
  owner.mockReset().mockResolvedValue({ userId: OWNER, name: "matteo", avatarUrl: null, owner: true });
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe("answerRequest", () => {
  it.each([
    ["7", 7],
    ["30", 30],
    ["90", 90],
    ["never", null],
  ])("accepts for %s", async (duration, expiresInDays) => {
    await expect(answerRequest(none, form({ id: ID, intent: "accept", duration }))).resolves.toEqual(none);

    expect(backend).toHaveBeenCalledWith(`/internal/access/requests/${ID}/accept`, { method: "POST", body: { expiresInDays }, userId: OWNER });
    expect(refresh).toHaveBeenCalledWith("/admin");
  });

  it("refuses", async () => {
    await expect(answerRequest(none, form({ id: ID, intent: "refuse" }))).resolves.toEqual(none);

    expect(backend).toHaveBeenCalledWith(`/internal/access/requests/${ID}`, { method: "DELETE", userId: OWNER });
    expect(refresh).toHaveBeenCalledWith("/admin");
  });

  it.each([
    { id: "../entries", intent: "refuse" },
    { id: ID, intent: "accept", duration: "365" },
    { id: ID, intent: "accept" },
    { id: ID, intent: "delete-everything", duration: "7" },
    { intent: "refuse" },
  ])("changes nothing for a form it does not understand (%p)", async (fields) => {
    await expect(answerRequest(none, form(fields as Record<string, string>))).resolves.toEqual({ error: fr.admin.errors.failed });

    expect(backend).not.toHaveBeenCalled();
  });

  it("just refreshes when the request was already answered elsewhere", async () => {
    backend.mockRejectedValue(new BackendError(404, "ACCESS_REQUEST_NOT_FOUND", "gone"));

    await expect(answerRequest(none, form({ id: ID, intent: "refuse" }))).resolves.toEqual(none);
    expect(refresh).toHaveBeenCalledWith("/admin");
  });

  it.each([
    [503, fr.admin.errors.failed],
    [429, fr.admin.errors.tooMany],
  ])("says so in French when the backend fails with %i, never with the backend's words", async (status, error) => {
    backend.mockRejectedValue(new BackendError(status, "SOME_CODE", "internal words"));

    // The chosen duration comes back, so that the form does not fall back to its default.
    await expect(answerRequest(none, form({ id: ID, intent: "accept", duration: "7" }))).resolves.toEqual({ error, duration: "7" });
    expect(refresh).not.toHaveBeenCalled();
    expect(jest.mocked(console.error).mock.calls).toEqual([[`Access list change failed: ${status} SOME_CODE`]]);
  });

  it("lets through an error that is not one of the backend, without refreshing the page", async () => {
    backend.mockRejectedValue(new TypeError("boom"));

    await expect(answerRequest(none, form({ id: ID, intent: "refuse" }))).rejects.toThrow("boom");
    await expect(removeEntry(none, form({ id: ID }))).rejects.toThrow("boom");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("does nothing for someone who is not the owner", async () => {
    owner.mockRejectedValue(new Error("NOT_FOUND"));

    await expect(answerRequest(none, form({ id: ID, intent: "accept", duration: "30" }))).rejects.toThrow("NOT_FOUND");
    expect(backend).not.toHaveBeenCalled();
  });
});

describe("removeEntry", () => {
  it("takes the entry off the list", async () => {
    await expect(removeEntry(none, form({ id: ID }))).resolves.toEqual(none);

    expect(backend).toHaveBeenCalledWith(`/internal/access/entries/${ID}`, { method: "DELETE", userId: OWNER });
    expect(refresh).toHaveBeenCalledWith("/admin");
  });

  it("changes nothing without a valid ID", async () => {
    await expect(removeEntry(none, form({ id: "1" }))).resolves.toEqual({ error: fr.admin.errors.failed });
    expect(backend).not.toHaveBeenCalled();
  });

  it("does nothing for someone who is not the owner", async () => {
    owner.mockRejectedValue(new Error("NOT_FOUND"));

    await expect(removeEntry(none, form({ id: "not-an-id" }))).rejects.toThrow("NOT_FOUND");
    await expect(removeEntry(none, form({ id: ID }))).rejects.toThrow("NOT_FOUND");
    expect(backend).not.toHaveBeenCalled();
  });
});
