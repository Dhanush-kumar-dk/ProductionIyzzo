export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const THEME_STORAGE_KEY = "yearnit_theme";
const THEME_EVENT = "yearnit:theme-change";

function isValidPreference(val: string | null): val is ThemePreference {
  return val === "light" || val === "dark" || val === "system";
}

export function getStoredThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "light";
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    return isValidPreference(raw) ? raw : "light";
  } catch {
    return "light";
  }
}

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === "dark") return "dark";
  if (pref === "light") return "light";
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

export function applyTheme(pref: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(pref);
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = resolved;
  }
  return resolved;
}

export function setThemePreference(pref: ThemePreference): ResolvedTheme {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
      // Storage may be unavailable in private mode
    }
    const resolved = applyTheme(pref);
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { pref, resolved } }));
    return resolved;
  }
  return resolveTheme(pref);
}

export function toggleTheme(): ResolvedTheme {
  const current = resolveTheme(getStoredThemePreference());
  return setThemePreference(current === "dark" ? "light" : "dark");
}

export function initTheme(): ResolvedTheme {
  const pref = getStoredThemePreference();
  const resolved = applyTheme(pref);

  if (typeof window !== "undefined" && window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (getStoredThemePreference() === "system") {
        const next = applyTheme("system");
        window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { pref: "system", resolved: next } }));
      }
    };
    mq.addEventListener?.("change", onChange);
  }

  return resolved;
}

export { THEME_EVENT };
