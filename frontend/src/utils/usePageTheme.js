import { useState, useEffect, useCallback } from "react";

export const GLOBAL_PAGE_THEME_KEY = "saarthi_lms_theme_v1";
const THEME_SYNC_EVENT = "saarthi:theme-change";

function readStoredTheme(storageKey, defaultMode) {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return defaultMode;
    if (saved === "cream" || saved === "light") return "light";
    if (saved === "dark") return "dark";
  } catch {
    // Ignore storage access errors (e.g., restricted context)
  }
  return defaultMode;
}

/**
 * Shared dual-theme hook that preserves Dark Mode by default while letting
 * any tab switch seamlessly to its bespoke Light Studio theme and persist
 * that choice across page transitions.
 */
export function usePageTheme(
  storageKey = GLOBAL_PAGE_THEME_KEY,
  defaultMode = "dark"
) {
  const [themeMode, setThemeModeState] = useState(() =>
    readStoredTheme(storageKey, defaultMode)
  );

  const setThemeMode = useCallback(
    (nextOrUpdater) => {
      setThemeModeState((prev) => {
        const nextRaw =
          typeof nextOrUpdater === "function"
            ? nextOrUpdater(prev)
            : nextOrUpdater;
        const normalized = nextRaw === "light" || nextRaw === "cream" ? "light" : "dark";
        try {
          localStorage.setItem(storageKey, normalized);
          window.dispatchEvent(
            new CustomEvent(THEME_SYNC_EVENT, {
              detail: { storageKey, mode: normalized },
            })
          );
        } catch {
          // Ignore storage quota or dispatch errors
        }
        return normalized;
      });
    },
    [storageKey]
  );

  const toggleTheme = useCallback(() => {
    setThemeMode((prev) => (prev === "dark" ? "light" : "dark"));
  }, [setThemeMode]);

  useEffect(() => {
    const target = readStoredTheme(storageKey, defaultMode);
    const syncId = setTimeout(() => {
      setThemeModeState((prev) => (prev === target ? prev : target));
    }, 0);

    const onStorage = (e) => {
      if (e.key === storageKey) {
        setThemeModeState(readStoredTheme(storageKey, defaultMode));
      }
    };
    const onCustomSync = (e) => {
      if (e?.detail?.storageKey === storageKey) {
        setThemeModeState(e.detail.mode === "light" ? "light" : "dark");
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(THEME_SYNC_EVENT, onCustomSync);
    return () => {
      clearTimeout(syncId);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(THEME_SYNC_EVENT, onCustomSync);
    };
  }, [storageKey, defaultMode]);

  return {
    themeMode,
    isLight: themeMode === "light",
    setThemeMode,
    toggleTheme,
  };
}

export default usePageTheme;

