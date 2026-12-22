import { accessPath, readAccessState } from "@/features/auth/routes";

describe("access page state", () => {
  it("round-trips through the URL", () => {
    for (const state of ["sent", "full", "granted"] as const) {
      const value = new URL(accessPath(state), "http://x").searchParams.get("etat");
      expect(readAccessState(value)).toBe(state);
    }
  });

  it.each([undefined, "", "sent", "autre", ["envoyee"]])("ignores %p", (value) => {
    expect(readAccessState(value)).toBeNull();
  });
});
