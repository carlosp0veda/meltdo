import type { Config } from "jest";
import nextJest from "next/jest.js";

// next/jest compiles with SWC, mocks CSS/images and loads .env, like `next build` does.
const createJestConfig = nextJest({ dir: "./" });

const shared: Config = {
  // Same alias as tsconfig.json. Server code doesn't use it, but components do.
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
  clearMocks: true,
  restoreMocks: true,
};

// Server and shared lib code runs in Node; components run in a browser-like DOM.
const server = createJestConfig({
  ...shared,
  displayName: "server",
  testEnvironment: "node",
  testMatch: ["<rootDir>/{server,lib}/**/*.test.ts"],
});

const client = createJestConfig({
  ...shared,
  displayName: "client",
  testEnvironment: "jsdom",
  testMatch: ["<rootDir>/{components,app}/**/*.test.{ts,tsx}"],
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
});

const config: Config = {
  projects: [await server(), await client()],
  coverageProvider: "v8",
  collectCoverageFrom: [
    "{server,lib,components}/**/*.{ts,tsx}",
    "!**/*.test.{ts,tsx}",
    "!**/test-helpers.{ts,tsx}",
    "!**/*.d.ts",
    "!server/index.ts",
    "!server/db/migrations/**",
  ],
};

export default config;
