// Backup of the signature Anodized KPI Cards from ReportsAnalytics.jsx (matching media_1795432468606_b145d43a.jpg)
// 1. CURRICULUM (Violet Titanium) | 2. USERS COHORT (Cryo Cobalt)
// 3. CURO & REWARDS (Champagne Gold) | 4. LIVE HEALTH (Forged Ruby Crimson with ECG trace)

import React from "react";
import { BookOpen, Users, Coins, HeartPulse, ChevronRight } from "lucide-react";

export function ReportsAnalyticsKpiCardsBackup({
  programTotals,
  tc,
  healthStats,
  setSelectedProgramInModal,
  setActiveModal,
}) {
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* KPI 1: PROGRAMS (VIOLET TITANIUM METALLIC CHASSIS) */}
      <div
        onClick={() => {
          setSelectedProgramInModal(null);
          setActiveModal("programs");
        }}
        className="cursor-pointer group anodized-kpi-plate metal-violet p-5 flex flex-col justify-between space-y-3.5 select-none"
      >
        <div className="flex items-start justify-between gap-3 relative z-10">
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-200 block drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              01 • CURRICULUM
            </span>
            <div className="text-3xl sm:text-4xl font-black text-white mt-1 font-mono tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
              {programTotals.count}
              <span className="text-xs font-bold text-purple-200/80 ml-2 font-sans tracking-normal">
                Active Tracks
              </span>
            </div>
          </div>

          <div
            style={{ background: "var(--squircle-bg)" }}
            className="w-12 h-12 rounded-2xl border border-purple-300/40 flex items-center justify-center text-purple-200 shadow-[0_4px_16px_rgba(0,0,0,0.5)] shrink-0 group-hover:scale-105 transition-transform"
          >
            <BookOpen className="w-6 h-6 stroke-[2.2]" />
          </div>
        </div>

        {/* Glowing Velocity Bar */}
        <div className="relative z-10 w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
          <div
            style={{ background: "var(--bar-grad)", width: "78%" }}
            className="h-full rounded-full shadow-[0_0_8px_rgba(192,132,252,0.8)]"
          />
        </div>

        <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-white/10 relative z-10">
          <span className="text-purple-100 font-semibold drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
            {programTotals.totalModules} Modules • {programTotals.totalQuizzes} Quizzes
          </span>
          <span className="text-purple-200 font-extrabold group-hover:translate-x-1 transition-transform inline-flex items-center gap-0.5">
            <span>Inspect</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* KPI 2: USERS COHORT (CRYO COBALT METALLIC CHASSIS) */}
      <div
        onClick={() => setActiveModal("users")}
        className="cursor-pointer group anodized-kpi-plate metal-cyan p-5 flex flex-col justify-between space-y-3.5 select-none"
      >
        <div className="flex items-start justify-between gap-3 relative z-10">
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-200 block drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              02 • USERS COHORT
            </span>
            <div className="text-3xl sm:text-4xl font-black text-white mt-1 font-mono tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
              {(tc.staff_count || 0) + (tc.student_count || 0)}
              <span className="text-xs font-bold text-cyan-200/80 ml-2 font-sans tracking-normal">
                Enrolled
              </span>
            </div>
          </div>

          <div
            style={{ background: "var(--squircle-bg)" }}
            className="w-12 h-12 rounded-2xl border border-cyan-300/40 flex items-center justify-center text-cyan-200 shadow-[0_4px_16px_rgba(0,0,0,0.5)] shrink-0 group-hover:scale-105 transition-transform"
          >
            <Users className="w-6 h-6 stroke-[2.2]" />
          </div>
        </div>

        {/* Glowing Distribution Bar */}
        <div className="relative z-10 w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
          <div
            style={{ background: "var(--bar-grad)", width: "88%" }}
            className="h-full rounded-full shadow-[0_0_8px_rgba(34,211,238,0.8)]"
          />
        </div>

        <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-white/10 relative z-10">
          <span className="text-cyan-100 font-semibold drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
            {tc.staff_count || 11} Staff • {tc.student_count || 12} Candidates
          </span>
          <span className="text-cyan-200 font-extrabold group-hover:translate-x-1 transition-transform inline-flex items-center gap-0.5">
            <span>Breakdown</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* KPI 3: CURO & REWARDS (CHAMPAGNE GOLD METALLIC CHASSIS) */}
      <div
        onClick={() => setActiveModal("curos")}
        className="cursor-pointer group anodized-kpi-plate metal-amber p-5 flex flex-col justify-between space-y-3.5 select-none"
      >
        <div className="flex items-start justify-between gap-3 relative z-10">
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-200 block drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              03 • CURO &amp; REWARDS
            </span>
            <div className="text-3xl sm:text-4xl font-black text-amber-300 mt-1 font-mono tracking-tight drop-shadow-[0_2px_12px_rgba(250,204,21,0.45)]">
              {(tc.curos_in_circulation || 0).toLocaleString()}
              <span className="text-xs font-bold text-amber-100/80 ml-2 font-sans tracking-normal">
                Curos
              </span>
            </div>
          </div>

          <div
            style={{ background: "var(--squircle-bg)" }}
            className="w-12 h-12 rounded-2xl border border-amber-300/40 flex items-center justify-center text-amber-200 shadow-[0_4px_16px_rgba(0,0,0,0.5)] shrink-0 group-hover:scale-105 transition-transform"
          >
            <Coins className="w-6 h-6 stroke-[2.2]" />
          </div>
        </div>

        {/* Glowing Treasury Bar */}
        <div className="relative z-10 w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
          <div
            style={{ background: "var(--bar-grad)", width: "70%" }}
            className="h-full rounded-full shadow-[0_0_8px_rgba(250,204,21,0.8)]"
          />
        </div>

        <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-white/10 relative z-10">
          <span className="text-amber-100 font-semibold drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
            {tc.medals_unlocked ?? 18} Medals Unlocked
          </span>
          <span className="text-amber-200 font-extrabold group-hover:translate-x-1 transition-transform inline-flex items-center gap-0.5">
            <span>Treasury</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* KPI 4: LIVE HEALTH (FORGED RUBY CRIMSON METALLIC CHASSIS WITH ECG WAVE) */}
      <div
        onClick={() => setActiveModal("health")}
        className="cursor-pointer group anodized-kpi-plate metal-crimson p-5 flex flex-col justify-between space-y-2.5 select-none"
      >
        <div className="flex items-center justify-between gap-2 relative z-10">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-200 flex items-center gap-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
            <HeartPulse className="w-4 h-4 text-rose-300 animate-heart-pulse shrink-0" />
            <span>04 • LIVE HEALTH</span>
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-950/80 border border-rose-300/50 text-rose-200 font-mono shadow-[0_0_10px_rgba(244,63,94,0.4)]">
            {healthStats.vitalityScore}% BPM
          </span>
        </div>

        {/* Glowing Dark-Cavity Moving ECG Waveform */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex-1 h-11 rounded-xl bg-[#09050C]/90 border border-rose-400/40 px-2 flex items-center overflow-hidden shadow-inner">
            <svg className="w-full h-8 overflow-visible" viewBox="0 0 260 40">
              <path
                d="M 0,22 L 42,22 L 52,11 L 60,32 L 70,4 L 80,36 L 90,15 L 100,22 L 154,22 L 164,10 L 172,31 L 182,5 L 192,35 L 202,16 L 214,22 L 260,22"
                fill="none"
                stroke="#FB7185"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-ecg-wave"
                style={{ filter: "drop-shadow(0 0 8px rgba(251,113,133,0.95))" }}
              />
            </svg>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-white/10 relative z-10">
          <span className="font-bold text-emerald-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
            ✓ {healthStats.onTimeCount} On-Time
          </span>
          <span className="font-bold text-rose-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
            ✕ {healthStats.deadCount} Dead / Idle
          </span>
        </div>
      </div>
    </section>
  );
}

