import { defineConfig } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

/* End-to-end tests run the real API and the production bundle against a
   throwaway SQLite file, on ports of their own so a dev server can stay up.
   PW_CHANNEL=chrome uses an installed Chrome instead of downloading one. */
const API = 8010;
const WEB = 5183;
const python = process.env.PYTHON || ".venv/bin/python";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${WEB}`,
    channel: process.env.PW_CHANNEL || undefined,
    locale: "en-US",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `${python} -m uvicorn main:app --port ${API}`,
      cwd: "../backend",
      url: `http://localhost:${API}/api/health`,
      reuseExistingServer: false,
      env: {
        ...process.env,
        MACROMATE_DB_PATH: join(tmpdir(), `macromate-e2e-${Date.now()}.db`),
        CORS_ORIGINS: `http://localhost:${WEB}`,
        RATE_LIMIT_DISABLED: "1",
        DATABASE_URL: "",
        GEMINI_API_KEY: "",
        ANTHROPIC_API_KEY: "",
      },
    },
    {
      command: `npx vite build --outDir dist-e2e --logLevel error && npx vite preview --outDir dist-e2e --port ${WEB} --strictPort`,
      url: `http://localhost:${WEB}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { ...process.env, VITE_API_BASE: `http://localhost:${API}`, VITE_DEV_TOOLS: "1" },
    },
  ],
});
