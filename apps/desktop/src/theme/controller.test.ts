import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  getThemeSnapshot,
  initializeTheme,
  setThemePreference,
  subscribeTheme,
} from "./controller";

const listeners = new Set<(event: MediaQueryListEvent) => void>();
let systemDark = false;

function installMediaQuery() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn(() => ({
      get matches() { return systemDark; },
      media: "(prefers-color-scheme: dark)",
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
    })),
  });
}

function setSystemDark(value: boolean) {
  systemDark = value;
  for (const listener of listeners) listener({ matches: value } as MediaQueryListEvent);
}

beforeEach(() => {
  listeners.clear();
  systemDark = false;
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.themePreference;
  installMediaQuery();
});

afterEach(() => {
  listeners.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("theme_default_follows_system_and_updates_root", () => {
  const dispose = initializeTheme();
  expect(getThemeSnapshot()).toMatchObject({ preference: "system", effective: "light", persistent: true });
  setSystemDark(true);
  expect(getThemeSnapshot().effective).toBe("dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(document.documentElement.style.colorScheme).toBe("dark");
  dispose();
});

it("theme_explicit_choice_wins_over_system_changes_and_persists", () => {
  const dispose = initializeTheme();
  setThemePreference("light");
  setSystemDark(true);
  expect(getThemeSnapshot()).toMatchObject({ preference: "light", effective: "light", persistent: true });
  expect(localStorage.getItem("sentinel.ui.theme.v1")).toBe("light");
  expect(document.documentElement.dataset.themePreference).toBe("light");
  dispose();
});

it("theme_invalid_value_falls_back_to_system", () => {
  localStorage.setItem("sentinel.ui.theme.v1", "midnight");
  systemDark = true;
  const dispose = initializeTheme();
  expect(getThemeSnapshot()).toMatchObject({ preference: "system", effective: "dark" });
  dispose();
});

it("theme_storage_write_failure_keeps_the_current_window_choice", () => {
  const dispose = initializeTheme();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("denied"); });
  setThemePreference("dark");
  expect(getThemeSnapshot()).toMatchObject({ preference: "dark", effective: "dark", persistent: false });
  expect(document.documentElement.dataset.theme).toBe("dark");
  dispose();
});

it("theme_storage_event_updates_subscribers_without_writing_back", () => {
  const dispose = initializeTheme();
  const listener = vi.fn();
  const unsubscribe = subscribeTheme(listener);
  window.dispatchEvent(new StorageEvent("storage", { key: "unrelated", newValue: "dark" }));
  expect(getThemeSnapshot().preference).toBe("system");
  window.dispatchEvent(new StorageEvent("storage", { key: "sentinel.ui.theme.v1", newValue: "dark" }));
  expect(getThemeSnapshot()).toMatchObject({ preference: "dark", effective: "dark" });
  expect(listener).toHaveBeenCalledOnce();
  expect(localStorage.getItem("sentinel.ui.theme.v1")).toBeNull();
  unsubscribe();
  dispose();
});

it("theme_clear_storage_event_resets_to_system", () => {
  const dispose = initializeTheme();
  setThemePreference("dark");
  systemDark = false;
  window.dispatchEvent(new StorageEvent("storage", { key: null, newValue: null }));
  expect(getThemeSnapshot()).toMatchObject({ preference: "system", effective: "light" });
  dispose();
});

it("theme_storage_read_failure_is_reported_as_session_only", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("denied"); });
  const dispose = initializeTheme();
  expect(getThemeSnapshot()).toMatchObject({ preference: "system", effective: "light", persistent: false });
  dispose();
});

it("theme_match_media_failure_falls_back_to_light", () => {
  vi.stubGlobal("matchMedia", () => { throw new Error("unsupported"); });
  const dispose = initializeTheme();
  expect(getThemeSnapshot()).toMatchObject({ preference: "system", effective: "light" });
  dispose();
});

it("theme_initialization_is_idempotent_and_cleanup_removes_system_listener", () => {
  const dispose = initializeTheme();
  const secondDispose = initializeTheme();
  expect(listeners.size).toBe(1);
  dispose();
  expect(listeners.size).toBe(1);
  secondDispose();
  expect(listeners.size).toBe(0);
});

it("theme_snapshot_identity_is_stable_until_state_changes", () => {
  const dispose = initializeTheme();
  const first = getThemeSnapshot();
  expect(getThemeSnapshot()).toBe(first);
  setSystemDark(true);
  expect(getThemeSnapshot()).not.toBe(first);
  dispose();
});

it("theme_session_only_choice_survives_reinitialization", () => {
  localStorage.setItem("sentinel.ui.theme.v1", "light");
  const dispose = initializeTheme();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("denied"); });
  setThemePreference("dark");
  dispose();
  const nextDispose = initializeTheme();
  expect(getThemeSnapshot()).toMatchObject({ preference: "dark", effective: "dark", persistent: false });
  nextDispose();
});
