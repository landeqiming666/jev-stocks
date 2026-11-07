import { expect, test } from "@playwright/test";

test("drawer_close_has_exit_phase_then_restores_focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/e2e/ui-refresh/today.html#/today?state=pending");
  const trigger = page.getByRole("button", { name: "查看原文", exact: true }).first();
  await trigger.click();
  await expect(page.getByRole("dialog").locator("mark")).toBeVisible();
  const observed = await page.evaluate(() => {
    const drawer = document.querySelector<HTMLElement>(".c-drawer")!;
    const phases: string[] = [];
    const observer = new MutationObserver(() => phases.push(drawer.dataset.drawerPhase ?? ""));
    observer.observe(drawer, { attributes: true });
    const close = drawer.querySelector<HTMLButtonElement>('[aria-label="关闭证据抽屉"]')!;
    close.click();
    return new Promise<string[]>(done => setTimeout(() => { observer.disconnect(); done(phases); }, 240));
  });
  expect(observed).toContain("closing");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("drawer_reopen_during_exit_does_not_get_closed_by_old_timer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/e2e/ui-refresh/today.html#/today?state=pending");
  const triggers = page.getByRole("button", { name: "查看原文", exact: true });
  await triggers.first().click();
  await expect(page.getByRole("dialog").locator("mark")).toBeVisible();
  await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>('.c-drawer [aria-label="关闭证据抽屉"]')!.click();
    setTimeout(() => document.querySelectorAll<HTMLButtonElement>('[data-action="open"]')[2]!.click(), 80);
  });
  await expect(page.getByRole("dialog")).toContainText("Management keeps R&D spending above 15% of revenue");
  await expect(page.getByRole("dialog")).toHaveAttribute("data-drawer-phase", "open");
  await page.evaluate(() => new Promise<void>(done => setTimeout(done, 220)));
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("overlay_keyboard_and_reduced_motion_close_preserve_focus", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto("/e2e/ui-refresh/today.html#/today?state=pending");
  const trigger = page.getByRole("button", { name: "查看原文", exact: true }).first();
  await trigger.click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.locator("mark")).toBeVisible();
  await drawer.getByRole("button", { name: "忽略", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(drawer.getByRole("button", { name: "关闭证据抽屉", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("scan_exit_keeps_detail_and_disables_retry", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/src/pages/scan/dev-browser.html#/scan?state=default");
  await page.locator("tr[data-run-id]").nth(1).click();
  await expect(page.getByRole("dialog").getByText(/Jev 返回 529/)).toBeVisible();
  const retained = await page.evaluate(() => {
    const drawer = document.querySelector<HTMLElement>(".c-drawer")!;
    drawer.querySelector<HTMLButtonElement>('[aria-label="关闭扫描明细"]')!.click();
    return new Promise<boolean>(done => setTimeout(() => done(
      drawer.textContent!.includes("Jev 返回 529") && drawer.dataset.drawerPhase === "closing",
    ), 60));
  });
  expect(retained).toBe(true);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("evidence_action_failure_retains_note_and_success_focuses_next_card", async ({ page }) => {
  await page.goto("/e2e/ui-refresh/today.html#/today?state=pending");
  await page.getByRole("button", { name: "查看原文", exact: true }).first().click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("textbox", { name: "备注（可选）" }).fill("需要再读一次原文");
  await page.evaluate(() => window.__u02.failNext("decision.act"));
  await drawer.getByRole("button", { name: "仍然成立", exact: true }).click();
  await expect(drawer).toContainText("处理失败，请重试。");
  await expect(drawer.getByRole("textbox")).toHaveValue("需要再读一次原文");
  await drawer.getByRole("button", { name: "仍然成立", exact: true }).click();
  await expect(drawer).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /ZZCL Zhongzhi Cloud/ })).toBeFocused();
});

test("drawer_breakpoint_changes_keep_single_panel", async ({ page }) => {
  await page.setViewportSize({ width: 1199, height: 820 });
  await page.goto("/e2e/ui-refresh/today.html#/today?state=pending");
  await page.getByRole("button", { name: "查看原文", exact: true }).first().click();
  await expect(page.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
  await page.setViewportSize({ width: 1200, height: 820 });
  await expect(page.getByRole("dialog")).toHaveAttribute("aria-modal", "false");
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.locator(".l-drawer")).toHaveCount(1);
  await expect(page.locator(".c-drawer-scrim")).toHaveCount(0);
});

test("scan_reopen_during_exit_restores_the_new_origin", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/src/pages/scan/dev-browser.html#/scan?state=default");
  const rows = page.locator("tr[data-run-id]");
  await rows.nth(1).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>('.c-drawer [aria-label="关闭扫描明细"]')!.click();
    setTimeout(() => {
      const row = document.querySelectorAll<HTMLElement>('tr[data-run-id]')[0]!;
      row.focus(); row.click();
    }, 80);
  });
  await expect(page.getByRole("dialog")).toHaveAttribute("data-drawer-phase", "open");
  await expect(page.getByRole("heading", { name: "扫描明细", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "关闭扫描明细" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(rows.first()).toBeFocused();
});

test("scan_breakpoint_remount_restores_original_row", async ({ page }) => {
  await page.goto("/src/pages/scan/dev-browser.html#/scan?state=default");
  for (const [from, to] of [[1280, 1024], [1024, 1280]]) {
    await page.setViewportSize({ width: from!, height: 820 });
    const row = page.locator("tr[data-run-id]").nth(1);
    await row.click();
    await expect(page.getByRole("heading", { name: "扫描明细", exact: true })).toBeFocused();
    await page.setViewportSize({ width: to!, height: 820 });
    await expect(page.getByRole("dialog")).toHaveAttribute("aria-modal", to! < 1200 ? "true" : "false");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(row).toBeFocused();
  }
});
