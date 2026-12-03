import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 120000,
  expect: { timeout: 20000 },
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3101",
    trace: "retain-on-failure",
    channel: process.env.PW_CHANNEL || "chrome",
    viewport: { width: 1366, height: 900 },
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next dev --webpack -H 127.0.0.1 -p 3101",
    url: "http://127.0.0.1:3101/teacher",
    env: {AI_ENABLED:"false"},
    reuseExistingServer: false,
    timeout: 120000,
  },
});
