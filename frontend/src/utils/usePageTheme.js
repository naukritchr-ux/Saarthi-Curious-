import { useEffect, useCallback } from "react";

export const GLOBAL_PAGE_THEME_KEY = "saarthi_lms_theme_v1";

/**
 * Shared theme hook locked strictly to Light mode across all tabs.
 */
export function usePageTheme(
  storageKey = GLOBAL_PAGE_THEME_KEY,
  defaultMode = "light"
) {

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

