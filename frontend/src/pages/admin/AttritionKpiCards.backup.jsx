import React from "react";
import { Users, Flame, AlertTriangle, ShieldCheck } from "lucide-react";
import "./AttritionKpiCards.css";

/**
 * GLOWING LIVE NEON CANDIDATE ATTRITION KPI CARDS (CLONED FROM STREAK MANAGEMENT)
 * Sizing reduced and balanced to fit comfortably beside charts ("normal not too big").
 */
export default function AttritionKpiCards({
  totalCount = 23,
  highCount = 20,
  mediumCount = 2,
  lowCount = 1,
  activeFilter = "all", // 'all' | 'high' | 'medium' | 'low'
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
      valCls: "text-[#F0C7FF]",
      iconBox: "bg-purple-500/20 text-purple-200 border border-purple-400/50 shadow-[0_0_12px_rgba(176,38,255,0.4)]",
      barCls: "bg-gradient-to-r from-[#B026FF] via-[#E879F9] to-[#00F5FF] shadow-[0_0_8px_#B026FF]",
      delay: "0s",
      icon: <Users className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />,
    },
    {
      id: "high",
      label: "HIGH RISK (≥70)",
      value: `${highCount} ${highCount === 1 ? "User" : "Users"}`,
      subtitle: `${Math.round((highCount / safeTotal) * 100)}% Severe Velocity`,
      percent: Math.max(14, Math.min(100, Math.round((highCount / safeTotal) * 100))),
      cardCls: "neon-kpi-flame",
      valCls: "text-[#FF99C8]",
      iconBox: "bg-rose-500/20 text-rose-200 border border-rose-400/50 shadow-[0_0_12px_rgba(255,61,0,0.4)]",
      barCls: "bg-gradient-to-r from-[#FF007F] via-[#FF5500] to-[#FFE600] shadow-[0_0_8px_#FF007F]",
      delay: "-1.4s",
      icon: <Flame className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />,
    },
    {
      id: "medium",
      label: "MEDIUM RISK (40-69)",
      value: `${mediumCount} ${mediumCount === 1 ? "User" : "Users"}`,
      subtitle: `${Math.round((mediumCount / safeTotal) * 100)}% Watchlist Cohort`,
      percent: Math.max(14, Math.min(100, Math.round((mediumCount / safeTotal) * 100))),
      cardCls: "neon-kpi-gold",
      valCls: "text-[#FFF37A]",
      iconBox: "bg-amber-500/20 text-amber-200 border border-amber-400/50 shadow-[0_0_12px_rgba(255,230,0,0.4)]",
      barCls: "bg-gradient-to-r from-[#FF8800] via-[#FFE600] to-[#FFFFFF] shadow-[0_0_8px_#FFE600]",
      delay: "-2.8s",
      icon: <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />,
    },
    {
      id: "low",
      label: "LOW RISK (<40)",
      value: `${lowCount} ${lowCount === 1 ? "User" : "Users"}`,
      subtitle: `${Math.round((lowCount / safeTotal) * 100)}% Stable Retention`,
      percent: Math.max(14, Math.min(100, Math.round((lowCount / safeTotal) * 100))),
      cardCls: "neon-kpi-cyan",
      valCls: "text-[#A5F3FC]",
      iconBox: "bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 shadow-[0_0_12px_rgba(0,245,255,0.4)]",
      barCls: "bg-gradient-to-r from-[#0088FF] via-[#00F5FF] to-[#00FF9D] shadow-[0_0_8px_#00F5FF]",
      delay: "-4.2s",
      icon: <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full h-full">
      {cards.map((card) => {
        const isActive = activeFilter === card.id;

        return (
          <div
            key={card.id}
            onClick={() => onFilterChange(card.id)}
            style={{ animationDelay: card.delay }}
            className={`cursor-pointer rounded-2xl p-3 sm:p-3.5 flex flex-col justify-between space-y-2 select-none neon-kpi-card ${
              card.cardCls
            } ${isActive ? "is-selected" : ""}`}
          >
            {/* Top Row: Metric & Title + Squircle Icon */}
            <div className="flex items-start justify-between gap-2 relative z-10">
              <div className="min-w-0">
                <span className="text-[10px] sm:text-[10.5px] font-black uppercase tracking-[0.14em] text-white/85 block truncate">
                  {card.label}
                </span>
                <span
                  className={`text-xl sm:text-2xl font-black font-mono leading-tight mt-0.5 block ${card.valCls}`}
                >
                  {card.value}
                </span>
              </div>
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 shadow-md ${card.iconBox}`}
              >
                {card.icon}
              </div>
            </div>

            {/* Middle Row: Progress Bar */}
            <div className="space-y-1.5 relative z-10">
              <div className="w-full h-1.5 rounded-full bg-black/60 overflow-hidden">
                <div
                  style={{ width: `${card.percent}%` }}
                  className={`h-full rounded-full ${card.barCls}`}
                />
              </div>

              {/* Bottom Row: Subtitle + Action Pill */}
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-200">
                <span className="truncate pr-1 text-slate-300 font-semibold text-[10.5px]">
                  {card.subtitle}
                </span>
                <button
                  type="button"
                  className={`px-2 py-0.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider transition shrink-0 ${
                    isActive
                      ? "bg-white text-slate-950 shadow-md font-extrabold"
                      : "bg-white/10 hover:bg-white/20 border border-white/20 text-white"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onFilterChange(card.id);
                  }}
                >
                  {isActive ? "Active ✓" : "Filter →"}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
