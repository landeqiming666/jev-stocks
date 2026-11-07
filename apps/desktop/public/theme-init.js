/* global document, localStorage, matchMedia */
(() => {
  const key = "sentinel.ui.theme.v1";
  const root = document.documentElement;
  let preference = "system";
  let persistent = true;
  try {
    const stored = localStorage.getItem(key);
    if (stored === "light" || stored === "dark" || stored === "system") preference = stored;
  } catch {
    persistent = false;
  }

  let systemDark;
  try {
    systemDark = matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    systemDark = false;
  }

  const effective = preference === "system" ? (systemDark ? "dark" : "light") : preference;
  root.dataset.theme = effective;
  root.dataset.themePreference = preference;
  root.style.colorScheme = effective;
  root.dataset.themePersistent = String(persistent);
})();
