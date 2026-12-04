import { Radio, RefreshCw } from "lucide-react";
import SaarthiAiCrest from "./ui/SaarthiAiCrest";

export default function AgentSyncStrip({
  syncData,
  syncLoading,
  onRefresh,
  onQuickAction,
  isLight = false,
}) {
  if (!syncData) return null;

  return (
    <div
      className={`rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
        isLight
          ? "bg-white border border-[#E4DDD0] shadow-[0_2px_10px_rgba(23,25,45,0.04)] text-[#17192D]"
          : "bg-[#0C0B17]/95 border border-amber-400/40 shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 border ${
            isLight
              ? "bg-[#EFFBF5] border-[#B6E7CE] text-[#065F46]"
              : "bg-emerald-500/15 border-emerald-400/45 text-emerald-300"
          }`}
        >
          <Radio className={`w-3 h-3 ${isLight ? "text-[#059669]" : "animate-pulse"}`} />
          <span>Tab-Entry Sync</span>
        </span>
        <p
          className={`font-semibold truncate ${
            isLight ? "text-[#334155]" : "text-slate-100"
          }`}
        >
          {syncData.briefing}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onQuickAction && syncData.recommended_action && (
          <button
            type="button"
            onClick={() => onQuickAction(syncData.recommended_action)}
            className={`px-3 py-1.5 rounded-xl font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition border ${
              isLight
                ? "bg-[#F4F3FF] hover:bg-[#E4E2FF] border-[#D4D0FE] text-[#3730A3]"
                : "bg-amber-400/18 hover:bg-amber-400/30 border-amber-300/55 text-amber-200"
            }`}
          >
            <SaarthiAiCrest className="w-3.5 h-3.5" />
            <span>{syncData.recommended_action}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onRefresh}
          title="Re-sync tab telemetry"
          className={`p-1.5 rounded-lg cursor-pointer transition border ${
            isLight
              ? "bg-[#FAF8F3] hover:bg-[#EFEAE0] border-[#DFD8CA] text-[#475569]"
              : "bg-white/5 hover:bg-white/15 border-white/15 text-slate-300"
          }`}
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${syncLoading ? "animate-spin" : ""}`}
          />
        </button>
      </div>
    </div>
  );
}

