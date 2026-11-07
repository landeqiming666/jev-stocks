import type { EffectiveTheme, ThemePreference, ThemeSnapshot } from "./types";

const STORAGE_KEY = "sentinel.ui.theme.v1";
const MEDIA_QUERY = "(prefers-color-scheme: dark)";
const root = document.documentElement;
let snapshot: ThemeSnapshot = { preference: "system", effective: "light", persistent: true };
let media: MediaQueryList | null = null;
let references = 0;
let unsubscribeSystem: (() => void) | null = null;
let unsubscribeStorage: (() => void) | null = null;
const subscribers = new Set<() => void>();

export function resolveTheme(preference: ThemePreference, systemDark: boolean): EffectiveTheme {
  if (preference === "system") return systemDark ? "dark" : "light";
  return preference;
}

function systemIsDark(): boolean {
  try {
    return window.matchMedia(MEDIA_QUERY).matches;
  } catch {
    return false;
  }
}

function readPreference(): { preference: ThemePreference; persistent: boolean } {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === "light" || value === "dark" || value === "system") {
      return { preference: value, persistent: true };
    }
    return { preference: "system", persistent: true };
  } catch {
    return { preference: "system", persistent: false };
  }
}

function apply(preference: ThemePreference, persistent: boolean, notify = true): void {
  const effective = resolveTheme(preference, systemIsDark());
  const previous = snapshot;
  const changed = previous.preference !== preference || previous.effective !== effective || previous.persistent !== persistent;
  if (changed) snapshot = { preference, effective, persistent };
  root.dataset.theme = effective;
  root.dataset.themePreference = preference;
  root.style.colorScheme = effective;
  if (notify && changed) for (const subscriber of [...subscribers]) subscriber();
}

function onSystemChange(): void {
  if (snapshot.preference === "system") apply("system", snapshot.persistent);
}

function onStorage(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  if (event.key === null || event.newValue === null) {
    apply("system", true);
    return;
  }
  if (event.newValue === "system" || event.newValue === "light" || event.newValue === "dark") {
    apply(event.newValue, true);
  } else {
    apply("system", true);
  }
}

export function initializeTheme(): () => void {
  references += 1;
  if (references === 1) {
    const stored = readPreference();
    const sessionOnly = !snapshot.persistent && root.dataset.themePreference === snapshot.preference;
    apply(sessionOnly ? snapshot.preference : stored.preference, sessionOnly ? false : stored.persistent);
    try {
      media = window.matchMedia(MEDIA_QUERY);
      media.addEventListener("change", onSystemChange);
      unsubscribeSystem = () => media?.removeEventListener("change", onSystemChange);
    } catch {
      media = null;
      unsubscribeSystem = null;
    }
    window.addEventListener("storage", onStorage);
    unsubscribeStorage = () => window.removeEventListener("storage", onStorage);
  }

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    references = Math.max(0, references - 1);
    if (references > 0) return;
    unsubscribeSystem?.();
    unsubscribeStorage?.();
    unsubscribeSystem = null;
    unsubscribeStorage = null;
    media = null;
  };
}

export function getThemeSnapshot(): ThemeSnapshot {
  return snapshot;
}

export function subscribeTheme(listener: () => void): () => void {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
}

export function setThemePreference(preference: ThemePreference): void {
  let persistent: boolean;
  try {
    window.localStorage.setItem(STORAGE_KEY, preference);
    persistent = true;
  } catch {
    persistent = false;
  }
  apply(preference, persistent);
}
