import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const output = resolve(process.env.UI_R01_ARTIFACTS ?? "../../.dev-data/validation/ui-r01/current", "screenshots");
for (const theme of ["light", "dark"] as const) {
  for (const [width, height] of [[1280, 820], [1024, 700]] as const) {
    for (const route of ["today", "holdings", "trading", "risk", "scan", "settings"] as const) {
      test(`${route}_${theme}_${width}x${height}`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.setViewportSize({ width, height });
        await page.addInitScript(value => localStorage.setItem("sentinel.ui.theme.v1", value), theme);
        await page.goto(`/#/${route}`);
        await expect(page.locator('.l-app[data-ready="true"]')).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.locator("main h1")).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator("main .c-skeleton-stack")).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        expect(await page.locator(".l-app").evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
        await mkdir(output, { recursive: true });
        await page.screenshot({ path: resolve(output, `${route}-default-${theme}-${width}x${height}.png`), animations: "disabled" });
        expect(errors).toEqual([]);
      });
    }
    test(`evidence_${theme}_${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript(value => localStorage.setItem("sentinel.ui.theme.v1", value), theme);
      await page.goto("/e2e/ui-refresh/today.html#/today?state=pending");
      await page.getByRole("button", { name: "查看原文", exact: true }).first().click();
      const drawer = page.getByRole("dialog");
      await expect(drawer.locator("mark")).toBeVisible();
      await expect(drawer).toHaveAttribute("aria-modal", width < 1200 ? "true" : "false");
      await expect(drawer.getByRole("textbox", { name: "备注（可选）" })).toBeVisible();
      await expect(drawer.getByRole("button", { name: "准备卖出" })).toBeVisible();
      await expect(drawer.getByRole("list", { name: "五个问题的概率" }).locator("li")).toHaveCount(5);
      await mkdir(output, { recursive: true });
      await page.screenshot({ path: resolve(output, `today-evidence-${theme}-${width}x${height}.png`), animations: "disabled" });
    });
  }
}
