import { UsersRound, Flame, AlertTriangle, ShieldCheck } from "lucide-react";
import "./AttritionKpiCards.css";

export default function AttritionKpiCards({
  totalCount = 0,
  highCount = 0,
  mediumCount = 0,
  lowCount = 0,
  activeFilter = "all",
  onFilterChange = () => {},
  isLight = false,
}) {
  const safeTotal = Math.max(totalCount, 1);

  const cards = [
    {
      id: "all",
      label: "TOTAL RESPONSES",
      value: `${totalCount} ${totalCount === 1 ? "User" : "Users"}`,
      subtitle: "All Monitored Candidates",
      percent: 100,
      cardCls: "neon-kpi-purple",
      valCls: "text-white",
      labelCls: "text-indigo-200",
      iconBox:
        "bg-indigo-500/25 text-indigo-100 border border-indigo-300/60 shadow-[0_4px_12px_rgba(79,70,229,0.3)]",
      barCls:
        "bg-gradient-to-r from-[#818CF8] via-[#6366F1] to-[#38BDF8] shadow-[0_0_8px_rgba(129,140,248,0.5)]",
      lightCard:
        "bg-gradient-to-br from-[#CBD7FE] via-[#A6B8FC] to-[#8397F8] border-2 border-[#4F46E5] hover:border-[#312E81] shadow-[0_12px_28px_rgba(67,56,202,0.24),inset_0_1.5px_0_rgba(255,255,255,0.75)]",
      lightGloss:
        "bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.44),transparent_56%),radial-gradient(circle_at_bottom_left,rgba(49,46,129,0.16),transparent_65%)]",
      lightLabel: "text-[#312E81]",
      lightVal: "text-[#1E1B4B]",
      lightSub: "text-[#1E1B4B]/88",
      lightIcon:
        "bg-gradient-to-br from-[#4338CA] to-[#312E81] text-white border border-[#A5B4FC] shadow-[0_6px_14px_rgba(67,56,202,0.34)]",
      lightBar: "bg-gradient-to-r from-[#4338CA] via-[#6366F1] to-[#0284C7]",
      lightActiveRing:
        "!border-[3px] !border-[#1E1B4B] ring-[5px] ring-[#4F46E5]/38 shadow-[0_18px_36px_rgba(67,56,202,0.36),inset_0_0_0_2px_rgba(255,255,255,0.75)]",
      delay: "0s",
      icon: <UsersRound className="w-[18px] h-[18px] stroke-[2.3]" />,
    },
    {
      id: "high",
      label: "HIGH RISK (≥70)",
      value: `${highCount} ${highCount === 1 ? "User" : "Users"}`,
      subtitle: `${Math.round((highCount / safeTotal) * 100)}% Severe Velocity`,
      percent: Math.max(14, Math.min(100, Math.round((highCount / safeTotal) * 100))),
      cardCls: "neon-kpi-flame",
      valCls: "text-[#FFE4E6]",
      labelCls: "text-rose-200",
      iconBox:
        "bg-rose-500/25 text-rose-100 border border-rose-300/60 shadow-[0_4px_12px_rgba(244,63,94,0.3)]",
      barCls:
        "bg-gradient-to-r from-[#E11D48] via-[#FB7185] to-[#FDE68A] shadow-[0_0_8px_rgba(251,113,133,0.55)]",
      lightCard:
        "bg-gradient-to-br from-[#FBCFE0] via-[#F69BC1] to-[#EC6FA4] border-2 border-[#DB2777] hover:border-[#831843] shadow-[0_12px_28px_rgba(190,24,93,0.24),inset_0_1.5px_0_rgba(255,255,255,0.75)]",
      lightGloss:
        "bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.44),transparent_56%),radial-gradient(circle_at_bottom_left,rgba(131,24,67,0.16),transparent_65%)]",
      lightLabel: "text-[#831843]",
      lightVal: "text-[#4C0519]",
      lightSub: "text-[#500724]/88",
      lightIcon:
        "bg-gradient-to-br from-[#BE185D] to-[#831843] text-white border border-[#F9A8D4] shadow-[0_6px_14px_rgba(190,24,93,0.34)]",
      lightBar: "bg-gradient-to-r from-[#BE185D] via-[#EC4899] to-[#F59E0B]",
      lightActiveRing:
        "!border-[3px] !border-[#831843] ring-[5px] ring-[#EC4899]/38 shadow-[0_18px_36px_rgba(190,24,93,0.36),inset_0_0_0_2px_rgba(255,255,255,0.75)]",
      delay: "-1.4s",
      icon: <Flame className="w-[18px] h-[18px] stroke-[2.3]" />,
    },
    {
      id: "medium",
      label: "MEDIUM RISK (40-69)",
      value: `${mediumCount} ${mediumCount === 1 ? "User" : "Users"}`,
      subtitle: `${Math.round((mediumCount / safeTotal) * 100)}% Watchlist Cohort`,
      percent: Math.max(14, Math.min(100, Math.round((mediumCount / safeTotal) * 100))),
      cardCls: "neon-kpi-gold",
      valCls: "text-[#FEF9C3]",
      labelCls: "text-amber-200",
      iconBox:
        "bg-amber-500/25 text-amber-100 border border-amber-300/60 shadow-[0_4px_12px_rgba(245,158,11,0.3)]",
      barCls:
        "bg-gradient-to-r from-[#D97706] via-[#FACC15] to-[#FEF9C3] shadow-[0_0_8px_rgba(250,204,21,0.5)]",
      lightCard:
        "bg-gradient-to-br from-[#FEDAA8] via-[#FCBE79] to-[#F59643] border-2 border-[#D97706] hover:border-[#92400E] shadow-[0_12px_28px_rgba(180,83,9,0.24),inset_0_1.5px_0_rgba(255,255,255,0.75)]",
      lightGloss:
        "bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.44),transparent_56%),radial-gradient(circle_at_bottom_left,rgba(120,53,15,0.16),transparent_65%)]",
      lightLabel: "text-[#78350F]",
      lightVal: "text-[#451A03]",
      lightSub: "text-[#451A03]/88",
      lightIcon:
        "bg-gradient-to-br from-[#C2410C] to-[#92400E] text-white border border-[#FDBA74] shadow-[0_6px_14px_rgba(194,65,12,0.34)]",
      lightBar: "bg-gradient-to-r from-[#B45309] via-[#F59E0B] to-[#FDE047]",
      lightActiveRing:
        "!border-[3px] !border-[#78350F] ring-[5px] ring-[#F59E0B]/38 shadow-[0_18px_36px_rgba(180,83,9,0.36),inset_0_0_0_2px_rgba(255,255,255,0.75)]",
      delay: "-2.8s",
      icon: <AlertTriangle className="w-[18px] h-[18px] stroke-[2.3]" />,
    },
    {
      id: "low",
      label: "LOW RISK (<40)",
      value: `${lowCount} ${lowCount === 1 ? "User" : "Users"}`,
      subtitle: `${Math.round((lowCount / safeTotal) * 100)}% Stable Retention`,
      percent: Math.max(14, Math.min(100, Math.round((lowCount / safeTotal) * 100))),
      cardCls: "neon-kpi-cyan",
      valCls: "text-[#CCFBF1]",
      labelCls: "text-teal-200",
      iconBox:
        "bg-teal-500/25 text-teal-100 border border-teal-300/60 shadow-[0_4px_12px_rgba(20,184,166,0.3)]",
      barCls:
        "bg-gradient-to-r from-[#0284C7] via-[#2DD4BF] to-[#6EE7B7] shadow-[0_0_8px_rgba(45,212,191,0.55)]",
      lightCard:
        "bg-gradient-to-br from-[#B8F4DF] via-[#83E5C5] to-[#4AD0AC] border-2 border-[#0D9488] hover:border-[#115E59] shadow-[0_12px_28px_rgba(15,118,110,0.24),inset_0_1.5px_0_rgba(255,255,255,0.75)]",
      lightGloss:
        "bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.44),transparent_56%),radial-gradient(circle_at_bottom_left,rgba(17,94,89,0.16),transparent_65%)]",
      lightLabel: "text-[#115E59]",
      lightVal: "text-[#042F2E]",
      lightSub: "text-[#042F2E]/88",
      lightIcon:
        "bg-gradient-to-br from-[#0F766E] to-[#115E59] text-white border border-[#5EEAD4] shadow-[0_6px_14px_rgba(15,118,110,0.34)]",
      lightBar: "bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#0284C7]",
      lightActiveRing:
        "!border-[3px] !border-[#042F2E] ring-[5px] ring-[#14B8A6]/38 shadow-[0_18px_36px_rgba(15,118,110,0.36),inset_0_0_0_2px_rgba(255,255,255,0.75)]",
      delay: "-4.2s",
      icon: <ShieldCheck className="w-[18px] h-[18px] stroke-[2.3]" />,
    },
  ];

  if (isLight) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 sm:grid-rows-2 gap-x-5 gap-y-9 w-full h-full">
        {cards.map((card) => {
          const isActive = activeFilter === card.id;
          const sharePct =
            card.id === "all"
              ? 100
              : Math.round(
                  ((card.id === "high"
                    ? highCount
                    : card.id === "medium"
                    ? mediumCount
                    : lowCount) /
                    safeTotal) *
                    100
                );
          return (
            <div
              key={card.id}
              onClick={() => onFilterChange(card.id)}
              className={`relative overflow-hidden cursor-pointer rounded-2xl px-3.5 py-2.5 flex flex-col justify-between select-none h-full transition-all duration-200 hover:-translate-y-0.5 ${
                card.lightCard
              } ${isActive ? card.lightActiveRing : ""}`}
            >
              <div className={`pointer-events-none absolute inset-0 ${card.lightGloss}`} />
              <div className="pointer-events-none absolute -right-5 -bottom-6 w-20 h-20 rounded-full bg-white/25 blur-xl" />

              {/* Top Row: Label + Value + % Share Pill & Icon */}
              <div className="flex items-start justify-between gap-2 relative z-10">
                <div className="min-w-0">
                  <span
                    className={`text-[11px] sm:text-xs font-black uppercase tracking-[0.13em] block truncate ${card.lightLabel}`}
                  >
                    {card.label}
                  </span>
                  <div className="flex items-baseline gap-2 mt-1.5">
                    <span
                      className={`text-2xl sm:text-[26px] font-black font-mono leading-none ${card.lightVal}`}
                    >
                      {card.value}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black bg-white/80 border border-slate-900/15 shadow-2xs ${card.lightLabel}`}
                    >
                      {sharePct}%
                    </span>
                  </div>
                </div>

                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.lightIcon}`}
                >
                  {card.icon}
                </div>
              </div>

              {/* Bottom Row: Clean Subtitle + Filter Pill (No Lines) */}
              <div className="flex items-center justify-between gap-2 text-[10.5px] sm:text-[11px] font-bold relative z-10 pt-1">
                <span className={`truncate font-semibold ${card.lightSub}`}>
                  {card.subtitle}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onFilterChange(card.id);
                  }}
                  className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-[#1E1B4B] text-white shadow-sm"
                      : "bg-white/95 hover:bg-white border border-slate-900/20 text-slate-900 shadow-2xs"
                  }`}
                >
                  {isActive ? "Active ✓" : "Filter →"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 sm:grid-rows-2 gap-x-5 gap-y-9 w-full h-full">
      {cards.map((card) => {
        const isActive = activeFilter === card.id;
        const sharePct =
          card.id === "all"
            ? 100
            : Math.round(
                ((card.id === "high"
                  ? highCount
                  : card.id === "medium"
                  ? mediumCount
                  : lowCount) /
                  safeTotal) *
                  100
              );
        return (
          <div
            key={card.id}
            onClick={() => onFilterChange(card.id)}
            className={`cursor-pointer rounded-2xl flex flex-col justify-between select-none h-full neon-kpi-card ${
              card.cardCls
            } ${isActive ? "is-selected" : ""} ${isLight ? "is-light" : ""}`}
          >
            {/* Top Row: Label + Value + % Share Pill & Icon */}
            <div className="flex items-start justify-between gap-2 relative z-10">
              <div className="min-w-0">
                <span
                  className={`text-[11px] sm:text-xs font-black uppercase tracking-[0.13em] block truncate ${card.labelCls}`}
                >
                  {card.label}
                </span>
                <div className="flex items-baseline gap-2 mt-1.5">
                  <span
                    className={`text-2xl sm:text-[26px] font-black font-mono leading-none ${card.valCls}`}
                  >
                    {card.value}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black bg-white/12 border border-white/25 ${card.labelCls}`}
                  >
                    {sharePct}%
                  </span>
                </div>
              </div>

              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBox}`}
              >
                {card.icon}
              </div>
            </div>

            {/* Bottom Row: Clean Subtitle + Filter Pill (No Lines) */}
            <div className="flex items-center justify-between gap-2 text-[10.5px] sm:text-[11px] font-bold text-slate-200 relative z-10 pt-1">
              <span className="truncate text-slate-200/95 font-semibold">
                {card.subtitle}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onFilterChange(card.id);
                }}
                className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-white text-slate-950 font-extrabold shadow-xs"
                    : "bg-white/14 hover:bg-white/24 border border-white/25 text-white"
                }`}
              >
                {isActive ? "Active ✓" : "Filter →"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
