import { expect, test } from "@playwright/test";

test("system_theme_changes_live_and_explicit_preference_survives_reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#/settings");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("radio", { name: "深色", exact: true }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("radio", { name: "深色", exact: true })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("link", { name: "持仓", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("theme_bootstrap_applies_before_main_module_runs", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("sentinel.ui.theme.v1", "dark"));
  await page.route("**/src/main.tsx*", route => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.locator("html").evaluate(element => getComputedStyle(element).backgroundColor)).toBe("rgb(27, 29, 34)");
  expect(await page.locator("html").evaluate(element => getComputedStyle(element).colorScheme)).toBe("dark");
});

test("theme_switch_does_not_drop_evidence_note", async ({ page }) => {
  await page.goto("/e2e/ui-refresh/today.html#/today?state=pending");
  await page.getByRole("button", { name: "查看原文", exact: true }).first().click();
  const input = page.getByRole("textbox", { name: "备注（可选）" });
  await input.fill("核对原文后继续守护");
  await page.evaluate(() => window.dispatchEvent(new StorageEvent("storage", { key: "sentinel.ui.theme.v1", newValue: "dark" })));
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(input).toHaveValue("核对原文后继续守护");
});

for (const theme of ["light", "dark"] as const) {
  test(`computed_text_contrast_${theme}`, async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem("sentinel.ui.theme.v1", value), theme);
    await page.goto("/e2e/ui-refresh/today.html#/today?state=pending");
    await page.getByRole("button", { name: "查看原文", exact: true }).first().click();
    await expect(page.locator("mark")).toBeVisible();
    const ratios = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d")!;
      function rgb(value: string) {
        ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
      }
      function luminance(value: number[]) {
        const c = value.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
        return c[0]! * 0.2126 + c[1]! * 0.7152 + c[2]! * 0.0722;
      }
      return [".c-decision__evidence", ".c-decision__label", ".c-evidence-mark", ".c-button--primary", ".c-verdict", ".c-drawer__sec h3"].map(selector => {
        const element = document.querySelector<HTMLElement>(selector)!;
        const fg = getComputedStyle(element).color;
        let node: HTMLElement | null = element;
        let bg = "transparent";
        while (node) {
          bg = getComputedStyle(node).backgroundColor;
          if (bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") break;
          node = node.parentElement;
        }
        const a = luminance(rgb(fg)), b = luminance(rgb(bg));
        return { selector, fg, bg, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
      });
    });
    for (const item of ratios) expect(item.ratio, JSON.stringify(item)).toBeGreaterThanOrEqual(4.5);
  });
  test(`risk_heatmap_numbers_contrast_${theme}`, async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem("sentinel.ui.theme.v1", value), theme);
    await page.goto("/#/risk");
    await expect(page.locator(".c-heatmap__value").first()).toBeVisible();
    const minimum = await page.evaluate(() => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      function lum(color: string) {
        ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => {
          const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return r! * 0.2126 + g! * 0.7152 + b! * 0.0722;
      }
      return Math.min(...[...document.querySelectorAll(".c-heatmap__cell")].map(cell => {
        const fg = lum(getComputedStyle(cell.querySelector("text")!).fill);
        const bg = lum(getComputedStyle(cell.querySelector("rect")!).fill);
        return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
      }));
    });
    expect(minimum).toBeGreaterThanOrEqual(4.5);
  });
}
