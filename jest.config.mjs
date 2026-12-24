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
  // Type-only files have nothing to run. fr.ts stays in: its plural and fallback helpers are logic.
  collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/**/*.d.ts", "!src/**/types.ts"],
  coverageReporters: ["text"],
  // Measured on 2026-12-24, after the last pass on the tests: statements 98.81, branches 99.01, functions 99.48, lines 99.27.
  // Each floor sits two points under the rounded-down figure; raise them when coverage rises.
  coverageThreshold: {
    global: { statements: 96, branches: 97, functions: 97, lines: 97 },
  },
};

export default config;
