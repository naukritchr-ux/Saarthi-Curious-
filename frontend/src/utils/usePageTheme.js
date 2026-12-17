import { useState, useEffect, useCallback } from "react";

export const GLOBAL_PAGE_THEME_KEY = "saarthi_lms_theme_v1";
const THEME_SYNC_EVENT = "saarthi:theme-change";

function readStoredTheme() {
  return "light";
}

/**
 * Shared dual-theme hook that defaults to Light Studio across all tabs
 * when no preference is stored in localStorage.
 */
export function usePageTheme(
  storageKey = GLOBAL_PAGE_THEME_KEY,
  defaultMode = "light"
) {
  const [themeMode] = useState("light");

  const setThemeMode = useCallback(() => {
    try {
      localStorage.setItem(storageKey, "light");
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey]);

  const toggleTheme = useCallback(() => {
    setThemeMode();
  }, [setThemeMode]);

  useEffect(() => {
    try {
      if (localStorage.getItem(storageKey) !== "light") {
        localStorage.setItem(storageKey, "light");
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey, defaultMode]);

  return {
    themeMode: "light",
    isLight: true,
    setThemeMode,
    toggleTheme,
  };
}

export default usePageTheme;

