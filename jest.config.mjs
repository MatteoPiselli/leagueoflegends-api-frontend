import nextJest from "next/jest.js";

// next/jest loads next.config.ts and the .env files, and sets up the SWC transform.
const createJestConfig = nextJest({ dir: "./" });

const shared = {
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
};

// Server code (.test.ts) runs in Node, components (.test.tsx) in jsdom.
// No <rootDir> in the globs: on Windows, a checkout under a folder whose name starts with a dot would match nothing.
const [server, components] = await Promise.all([
  createJestConfig({
    ...shared,
    displayName: "server",
    testEnvironment: "node",
    testMatch: ["**/tests/**/*.test.ts"],
  })(),
  createJestConfig({
    ...shared,
    displayName: "components",
    testEnvironment: "jsdom",
    setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
    testMatch: ["**/tests/**/*.test.tsx"],
  })(),
]);

/** @type {import('jest').Config} */
const config = {
  projects: [server, components],
};

export default config;
