import { Sun, Moon } from "lucide-react";

/**
 * Accessible header Light/Dark mode pill switcher.
 * Preserves high contrast and keyboard focus styling in both themes.
 */
export default function ThemeToggleButton({
  isLight,
  onToggle,
  lightLabel = "Light Studio",
  darkLabel = "Dark Mode",
  className = "",
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isLight}
      title={isLight ? `Switch to ${darkLabel}` : `Switch to ${lightLabel}`}
      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
        isLight
          ? "bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 shadow-xs focus-visible:ring-indigo-500"
          : "bg-[#11152A]/90 hover:bg-[#1B2142] text-amber-200 border border-amber-300/45 shadow-[0_4px_14px_rgba(0,0,0,0.45)] focus-visible:ring-amber-300"
      } ${className}`}
    >
      {isLight ? (
        <>
          <Moon className="w-3.5 h-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
          <span>{darkLabel}</span>
        </>
      ) : (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
          <span>{lightLabel}</span>
        </>
      )}
    </button>
  );
}

