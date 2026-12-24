import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { getAccess } from "@/features/auth/access";
import { requireOwner, requireUser } from "@/lib/session";

jest.mock("next-auth", () => ({ getServerSession: jest.fn() }));
jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NOT_FOUND");
  }),
  redirect: jest.fn((path: string) => {
    throw new Error(`REDIRECT ${path}`);
  }),
}));
jest.mock("next/server", () => ({ connection: jest.fn() }));
jest.mock("@/auth", () => ({ getAuthOptions: () => ({}) }));
jest.mock("@/features/auth/access", () => ({
  ...jest.requireActual<typeof import("@/features/auth/access")>("@/features/auth/access"),
  getAccess: jest.fn(),
}));

const session = jest.mocked(getServerSession);
const access = jest.mocked(getAccess);
const ID = "123456789012345678";

beforeEach(() => {
  session.mockReset();
  access.mockReset();
  jest.mocked(redirect).mockClear();
});

describe("requireUser", () => {
  it("returns the user of a session that still has access", async () => {
    session.mockResolvedValue({ user: { id: ID, name: "kazuya", image: null } });
    access.mockResolvedValue({ allowed: true, owner: true });

    await expect(requireUser()).resolves.toEqual({ userId: `discord:${ID}`, name: "kazuya", avatarUrl: null, owner: true });
    expect(access).toHaveBeenCalledWith(ID);
  });

  it("returns a user without a name or an avatar as such, and the avatar of who has one", async () => {
    session.mockResolvedValueOnce({ user: { id: ID } });
    access.mockResolvedValue({ allowed: true, owner: false });

    await expect(requireUser()).resolves.toEqual({ userId: `discord:${ID}`, name: "", avatarUrl: null, owner: false });

    session.mockResolvedValueOnce({ user: { id: ID, name: "kazuya", image: "https://cdn.discordapp.com/avatars/1/a.png" } });
    await expect(requireUser()).resolves.toMatchObject({ name: "kazuya", avatarUrl: "https://cdn.discordapp.com/avatars/1/a.png" });
  });

  it.each([null, { user: {} }])("sends a visitor without a session (%p) to the sign-in page", async (value) => {
    session.mockResolvedValue(value);

    await expect(requireUser()).rejects.toThrow("REDIRECT /connexion");
    expect(access).not.toHaveBeenCalled();
  });

  it("sends a session whose access has ended to the access page", async () => {
    session.mockResolvedValue({ user: { id: ID, name: "kazuya" } });
    access.mockResolvedValue({ allowed: false, owner: false });

    await expect(requireUser()).rejects.toThrow("REDIRECT /acces");
  });
});

describe("requireOwner", () => {
  it("returns the owner", async () => {
    session.mockResolvedValue({ user: { id: ID, name: "matteo" } });
    access.mockResolvedValue({ allowed: true, owner: true });

    await expect(requireOwner()).resolves.toMatchObject({ userId: `discord:${ID}`, owner: true });
  });

  it("answers a guest as if the page did not exist", async () => {
    session.mockResolvedValue({ user: { id: ID, name: "kazuya" } });
    access.mockResolvedValue({ allowed: true, owner: false });

    await expect(requireOwner()).rejects.toThrow("NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });

  it("sends a visitor without a session to the sign-in page", async () => {
    session.mockResolvedValue(null);

    await expect(requireOwner()).rejects.toThrow("REDIRECT /connexion");
  });
});
