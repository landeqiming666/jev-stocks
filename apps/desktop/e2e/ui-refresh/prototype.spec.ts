import { expect, test } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

for (const theme of ["light", "dark"] as const) {
  for (const [width, height] of [[1280, 820], [1024, 700]] as const) {
    for (const state of ["pending", "empty", "scan_failed", "drawer-overturn"]) {
      test(`prototype_${state}_${theme}_${width}`, async ({ page, context }, info) => {
        await page.setViewportSize({ width, height });
        await context.addInitScript(value => localStorage.setItem("sentinel.ui.theme.v1", value), theme);
        const query = state === "drawer-overturn" ? "state=pending&drawer=overturn" : `state=${state}`;
        const prototype = await context.newPage();
        await prototype.setViewportSize({ width, height });
        await prototype.goto(`${pathToFileURL(resolve("../../design/prototype/index.html")).href}#/today?${query}&bare=1`);
        await expect(prototype.locator('.l-app[data-ready="true"]')).toBeVisible();
        await prototype.evaluate(async value => {
          document.documentElement.dataset.theme = value;
          document.documentElement.style.colorScheme = value;
          await document.fonts.ready;
          (document.activeElement as HTMLElement)?.blur();
        }, theme);
        const expected = await prototype.screenshot({ animations: "disabled" });
        const name = `${state}-${theme}-${width}.png`;
        const baseline = info.snapshotPath(name);
        await mkdir(dirname(baseline), { recursive: true });
        await writeFile(baseline, expected);
        await page.goto(`/e2e/ui-refresh/today.html#/today?${query}`);
        await expect(page.locator('.p-today[data-ready="true"]')).toBeVisible();
        if (state === "drawer-overturn") await expect(page.locator("mark")).toBeVisible();
        await page.evaluate(async () => {
          await document.fonts.ready;
          (document.activeElement as HTMLElement)?.blur();
        });
        const actual = await page.screenshot({ animations: "disabled" });
        await writeFile(resolve(dirname(baseline), name.replace(".png", "-actual.png")), actual);
        expect(actual).toMatchSnapshot(name, { maxDiffPixelRatio: 0.01 });
        await prototype.close();
      });
    }
  }
}
