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
  // Measured on 2026-12-24: statements 97.49, branches 96.18, functions 96.10, lines 98.24.
  // Each floor sits two points under the rounded-down figure; raise them when coverage rises.
  coverageThreshold: {
    global: { statements: 95, branches: 94, functions: 94, lines: 96 },
  },
};

export default config;
