import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
import { chromiumExecutable } from "../browser";

const artifacts = resolve(process.env.UI_R01_ARTIFACTS ?? "../../.dev-data/validation/ui-r01/current");
export default defineConfig({
  testDir: "../..", testMatch: ["e2e/ui-refresh/*.spec.ts", "src/pages/today/browser.spec.ts", "src/pages/today/pixel.spec.ts"], workers: 1, timeout: 30_000,
  outputDir: resolve(artifacts, "traces"),
  snapshotPathTemplate: resolve(artifacts, "prototype-diff/{arg}{ext}"),
  reporter: [["list"], ["json", { outputFile: resolve(artifacts, "browser-results.json") }]],
  use: {
    baseURL: "http://127.0.0.1:1481", headless: true, timezoneId: "Asia/Shanghai",
    viewport: { width: 1280, height: 820 }, reducedMotion: "reduce",
    trace: "retain-on-failure", launchOptions: { executablePath: chromiumExecutable() },
  },
  webServer: {
    command: "pnpm exec vite --host 127.0.0.1 --port 1481 --strictPort",
    cwd: "../..", url: "http://127.0.0.1:1481", reuseExistingServer: false,
    env: { VITE_RPC: "mock" }, timeout: 60_000,
  },
});
