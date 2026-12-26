import { getAccessEntries, getPendingRequests } from "@/features/admin/queries";
import { backendFetch } from "@/lib/backend";

jest.mock("server-only", () => ({}));
jest.mock("@/lib/backend", () => ({
  ...jest.requireActual<typeof import("@/lib/backend")>("@/lib/backend"),
  backendFetch: jest.fn(),
}));

const backend = jest.mocked(backendFetch);
const OWNER = "discord:123456789012345678";
const AVATAR = "https://cdn.discordapp.com/avatars/223456789012345678/abc.png";

beforeEach(() => backend.mockReset());

describe("getPendingRequests", () => {
  it("asks as the owner and leaves the Discord ID out of what goes to the page", async () => {
    backend.mockResolvedValue({
      requests: [{ id: "a".repeat(24), identifier: "223456789012345678", username: "yasuo", avatarUrl: AVATAR, requestedAt: "2026-12-22T10:00:00.000Z" }],
      full: true,
    });

    await expect(getPendingRequests(OWNER)).resolves.toEqual({
      requests: [{ id: "a".repeat(24), username: "yasuo", avatarUrl: AVATAR, requestedAt: "2026-12-22T10:00:00.000Z" }],
      full: true,
    });
    expect(backend).toHaveBeenCalledWith("/internal/access/requests", { userId: OWNER });
  });

  it.each([
    "https://evil.test/avatars/1/a.png",
    "https://cdn.discordapp.com/attachments/1/a.png",
    "https://cdn.discordapp.com/avatars/../attachments/a.png",
    "https://cdn.discordapp.com/avatars/223456789012345678/abc.svg",
    "javascript:alert(1)",
    42,
  ])("drops an avatar that is not a Discord avatar (%p)", async (avatarUrl) => {
    backend.mockResolvedValue({ requests: [{ id: "a".repeat(24), username: "yasuo", avatarUrl, requestedAt: "2026-12-22T10:00:00.000Z" }], full: false });

    const { requests } = await getPendingRequests(`${OWNER}-${String(avatarUrl)}`);

    expect(requests[0]?.avatarUrl).toBeNull();
  });
});

describe("getAccessEntries", () => {
  it("names a person by the Discord username, or by the label before the first sign-in", async () => {
    backend.mockResolvedValue([
      { id: "b".repeat(24), type: "discord", identifier: "223456789012345678", label: "old name", username: "yasuo", avatarUrl: AVATAR, addedAt: "2026-12-01T00:00:00.000Z", expiresAt: null, expired: false },
      { id: "c".repeat(24), type: "discord", identifier: "323456789012345678", label: "Ami de Matteo", username: null, avatarUrl: null, addedAt: "2026-12-01T00:00:00.000Z", expiresAt: "2026-12-10T00:00:00.000Z", expired: true },
    ]);

    await expect(getAccessEntries(OWNER)).resolves.toEqual([
      { id: "b".repeat(24), name: "yasuo", avatarUrl: AVATAR, expiresAt: null, expired: false },
      { id: "c".repeat(24), name: "Ami de Matteo", avatarUrl: null, expiresAt: "2026-12-10T00:00:00.000Z", expired: true },
    ]);
    expect(backend).toHaveBeenCalledWith("/internal/access/entries", { userId: OWNER });
  });
});
