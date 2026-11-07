export type ThemePreference = "system" | "light" | "dark";
export type EffectiveTheme = "light" | "dark";

export interface ThemeSnapshot {
  preference: ThemePreference;
  effective: EffectiveTheme;
  persistent: boolean;
}
