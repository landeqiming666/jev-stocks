import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { getThemeSnapshot, initializeTheme } from "./controller";

const source = readFileSync(resolve("public/theme-init.js"), "utf8");
afterEach(() => { vi.restoreAllMocks(); });

test.each(["system", "light", "dark", "invalid", null])("theme_bootstrap_parity_%s", preference => {
  for (const systemDark of [false, true]) {
    localStorage.clear();
    if (preference) localStorage.setItem("sentinel.ui.theme.v1", preference);
    Object.defineProperty(window, "matchMedia", { configurable: true, value: () => ({
      matches: systemDark, addEventListener() {}, removeEventListener() {},
    }) });
    new Function("document", "localStorage", "matchMedia", source)(document, localStorage, window.matchMedia);
    const before = { theme: document.documentElement.dataset.theme, preference: document.documentElement.dataset.themePreference };
    const dispose = initializeTheme();
    expect(getThemeSnapshot()).toMatchObject({ preference: before.preference, effective: before.theme });
    expect(document.documentElement.dataset.theme).toBe(before.theme);
    dispose();
  }
});

test("theme_bootstrap_handles_unavailable_storage_and_match_media", () => {
  const storage = { getItem() { throw new DOMException("denied"); } };
  const unavailable = () => { throw new Error("unsupported"); };
  new Function("document", "localStorage", "matchMedia", source)(document, storage, unavailable);
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(document.documentElement.dataset.themePreference).toBe("system");
  expect(document.documentElement.dataset.themePersistent).toBe("false");
});
