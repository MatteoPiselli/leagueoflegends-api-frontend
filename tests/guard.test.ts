import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const files = (dir: string, keep: (name: string) => boolean): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path, keep);
    return keep(entry.name) ? [path] : [];
  });
// Line endings depend on the checkout.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");

const GUARD = /^\s*(?:const [^=]+= )?await require(User|Owner)\(\);/;

/** First statement of each exported async function of a file. */
const firstStatements = (source: string) =>
  source
    .split(/^export (?:default )?async function /m)
    .slice(1)
    .map((body) => body.slice(body.indexOf("{\n") + 2).split("\n")[0] ?? "");

describe("every page and Server Action starts by checking who is asking", () => {
  const pages = files(join("src", "app", "(app)"), (name) => name === "page.tsx");
  const actions = files("src", (name) => /\.tsx?$/.test(name)).filter((path) => /^["']use server["'];/m.test(read(path)));

  it("finds the files to check", () => {
    expect(pages.length).toBeGreaterThan(0);
    expect(actions.length).toBeGreaterThan(0);
  });

  it.each(pages)("page %s", (path) => {
    const statements = firstStatements(read(path));
    // The page itself, and `generateMetadata` when it has one: the title of a tab is read too.
    expect(statements.length).toBeGreaterThan(0);
    statements.forEach((statement) => expect(statement).toMatch(GUARD));
  });

  it.each(actions)("actions of %s", (path) => {
    const statements = firstStatements(read(path));
    expect(statements.length).toBeGreaterThan(0);
    statements.forEach((statement) => expect(statement).toMatch(GUARD));
  });

  it("keeps the admin page and its actions for the owner", () => {
    const admin = [...pages, ...actions].filter((path) => path.includes("admin"));
    expect(admin.length).toBeGreaterThanOrEqual(2);
    admin.forEach((path) => firstStatements(read(path)).forEach((statement) => expect(statement).toContain("requireOwner")));
  });
});
