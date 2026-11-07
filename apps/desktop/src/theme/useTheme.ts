import { useSyncExternalStore } from "react";
import { getThemeSnapshot, setThemePreference, subscribeTheme } from "./controller";

export function useTheme() {
  const snapshot = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeSnapshot);
  return { ...snapshot, setPreference: setThemePreference };
}
