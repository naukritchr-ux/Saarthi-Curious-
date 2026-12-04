/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import api from "../../utils/axios";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Flame,
  Snowflake,
  Trophy,
  Users,
  User,
  Search,
  RefreshCw,
  Sliders,
  X,
  Plus,
  Minus,
  Send,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import MainLayout from "../../layout/mainLayout";
import ThemeToggleButton from "../../components/ui/ThemeToggleButton";
import { usePageTheme } from "../../utils/usePageTheme";

// ============================================================================
// ELECTRIC NEON ROLE BADGE STYLING
// ============================================================================
function getRoleBadgeStyle(role, isLight = false) {
  const r = String(role || "").toLowerCase();
  if (isLight) {
    if (r.includes("master")) return "bg-rose-50 text-rose-800 border-rose-200";
    if (r.includes("admin")) return "bg-sky-50 text-sky-800 border-sky-200";
    if (r.includes("partner")) return "bg-amber-50 text-amber-800 border-amber-200";
    if (r.includes("leader")) return "bg-indigo-50 text-indigo-800 border-indigo-200";
    if (r.includes("developer")) return "bg-emerald-50 text-emerald-800 border-emerald-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  }
  if (r.includes("master")) {
    return "bg-[#FF007F]/15 text-[#FF77B7] border-[#FF007F] shadow-[0_0_12px_rgba(255,0,127,0.55),inset_0_0_8px_rgba(255,0,127,0.28)]";
  }
  if (r.includes("admin")) {
    return "bg-[#00F5FF]/15 text-[#7DF9FF] border-[#00F5FF] shadow-[0_0_12px_rgba(0,245,255,0.55),inset_0_0_8px_rgba(0,245,255,0.28)]";
  }
  if (r.includes("partner")) {
    return "bg-[#FFE600]/15 text-[#FFF37A] border-[#FFE600] shadow-[0_0_12px_rgba(255,230,0,0.5),inset_0_0_8px_rgba(255,230,0,0.25)]";
  }
  if (r.includes("leader")) {
    return "bg-[#B026FF]/18 text-[#DF99FF] border-[#B026FF] shadow-[0_0_12px_rgba(176,38,255,0.6),inset_0_0_8px_rgba(176,38,255,0.3)]";
  }
  if (r.includes("developer")) {
    return "bg-[#00FF9D]/15 text-[#7AFFCA] border-[#00FF9D] shadow-[0_0_12px_rgba(0,255,157,0.55),inset_0_0_8px_rgba(0,255,157,0.25)]";
  }
  return "bg-white/10 text-slate-200 border-slate-300/60 shadow-[0_0_10px_rgba(226,232,240,0.25)]";
}

function formatLastActive(val) {
  if (!val || String(val).toLowerCase() === "never") return "Never";
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ============================================================================
// 1. RIGHT-SIDE STREAK LINE GRAPH PANEL WITH INDIVIDUAL USER SELECTOR
// ============================================================================
function HabitMomentumReactorPanel({
  users = [],
  stats,
  pacesetter,
  onInspectPacesetter,
  isLight = false,
}) {
  const [selectedId, setSelectedId] = useState("ALL");
  const [pickerOpen, setPickerOpen] = useState(false);

  const selectedUser = useMemo(() => {
    if (selectedId === "ALL") return null;
    return users.find((u) => String(u.id) === String(selectedId)) || null;
  }, [users, selectedId]);

  const optionIds = useMemo(
    () => ["ALL", ...users.map((u) => String(u.id))],
    [users]
  );

  const handleCycleUser = (dir) => {
    const curIdx = optionIds.indexOf(String(selectedId));
    const safeIdx = curIdx === -1 ? 0 : curIdx;
    const nextIdx = (safeIdx + dir + optionIds.length) % optionIds.length;
    setSelectedId(optionIds[nextIdx]);
  };

  // Build real 7-day rolling telemetry strictly from DB `last_active` and `current_streak`
  const streakGraphData = useMemo(() => {
    const daySlots = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (6 - idx));
      const label = d.toLocaleDateString("en-US", { weekday: "short" });
      return { day: `${label} ${d.getDate()}`, ms: d.getTime() };
    });

    const MS_PER_DAY = 24 * 60 * 60 * 1000;
    const parseLocalDayMs = (val) => {
      if (!val || String(val).toLowerCase() === "never") return null;
      const d = new Date(val);
      if (isNaN(d.getTime())) return null;
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    };

    if (!selectedUser) {
      return daySlots.map((slot) => {
        let activeOnDay = 0;
        users.forEach((u) => {
          const cur = Number(u.current_streak || 0);
          const endMs = parseLocalDayMs(u.last_active);
          if (cur > 0 && endMs !== null) {
            const startMs = endMs - (cur - 1) * MS_PER_DAY;
            if (slot.ms >= startMs && slot.ms <= endMs) {
              activeOnDay += 1;
            }
          }
        });
        return { day: slot.day, streaks: activeOnDay };
      });
    }

    const cur = Number(selectedUser.current_streak || 0);
    const endMs = parseLocalDayMs(selectedUser.last_active);
    const startMs = endMs !== null && cur > 0 ? endMs - (cur - 1) * MS_PER_DAY : null;

    return daySlots.map((slot) => {
      if (startMs !== null && endMs !== null && slot.ms >= startMs && slot.ms <= endMs) {
        const dayIndexInStreak = Math.round((slot.ms - startMs) / MS_PER_DAY) + 1;
        return { day: slot.day, streaks: dayIndexInStreak };
      }
      return { day: slot.day, streaks: 0 };
    });
  }, [selectedUser, users]);

  const activePct = Math.round(
    (stats.activeCount / Math.max(1, stats.totalUsers)) * 100
  );

  const lightStroke = selectedUser ? "#C2410C" : "#0284C7";

  return (
    <div
      className={`lg:col-span-5 rounded-3xl p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 relative overflow-visible ${isLight
          ? "bg-white border border-[#EBD8C8] shadow-[0_8px_24px_rgba(124,45,18,0.05)]"
          : "neon-reactor-shell"
        }`}
    >
      {/* Header + Individual User Option Selector */}
      <div className="flex flex-wrap items-start justify-between gap-3 relative z-30">
        <div className="min-w-0">
          <span
            className={`text-[10px] font-black uppercase tracking-[0.22em] block ${isLight ? "text-orange-800" : "text-[#00F5FF] neon-text-cyan"
              }`}
          >
            {selectedUser ? "INDIVIDUAL STREAK CURVE" : "7-DAY COHORT TELEMETRY"}
          </span>
          <h3 className={`text-base font-black mt-0.5 truncate ${isLight ? "text-slate-900" : "text-white"}`}>
            {selectedUser ? `${selectedUser.name}'s Streak` : "Active Streak Activity Graph"}
          </h3>
        </div>

        {/* User Selector Option Button + Prev/Next Stepper */}
        <div className="flex items-center gap-1.5 relative shrink-0">
          <button
            type="button"
            onClick={() => handleCycleUser(-1)}
            title="Previous user"
            className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition ${isLight
              ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700"
              : "neon-btn-slate"
              }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1.5 cursor-pointer max-w-[165px] transition ${isLight
              ? "bg-sky-700 hover:bg-sky-800 text-white shadow-xs"
              : "neon-btn-cyan"
              }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {selectedUser ? selectedUser.name : "All Users"}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 transition-transform ${pickerOpen ? "rotate-180" : ""
                }`}
            />
          </button>

          <button
            type="button"
            onClick={() => handleCycleUser(1)}
            title="Next user"
            className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition ${isLight
              ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700"
              : "neon-btn-slate"
              }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Dropdown Menu Listing Every User */}
          {pickerOpen && (
            <div
              className={`absolute right-0 top-10 w-64 max-h-64 overflow-y-auto rounded-2xl p-1.5 space-y-1 z-50 ${isLight
                ? "bg-white border border-slate-300 shadow-[0_18px_40px_rgba(15,23,42,0.16)]"
                : "bg-[#040712] border-2 border-[#00F5FF] shadow-[0_0_32px_rgba(0,245,255,0.45),0_18px_40px_rgba(0,0,0,0.95)]"
                }`}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedId("ALL");
                  setPickerOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-black flex items-center justify-between cursor-pointer transition ${selectedId === "ALL"
                  ? isLight
                    ? "bg-sky-50 text-sky-900 border border-sky-200"
                    : "bg-[#00F5FF]/20 text-[#7DF9FF] border border-[#00F5FF]"
                  : isLight
                    ? "text-slate-700 hover:bg-slate-100"
                    : "text-slate-200 hover:bg-white/10"
                  }`}
              >
                <span>All Users (Cohort)</span>
                <span className={`text-[10px] ${isLight ? "text-emerald-700" : "text-[#00FF9D]"}`}>
                  {activePct}% Active
                </span>
              </button>

              <div className={`border-t my-1 ${isLight ? "border-slate-200" : "border-white/10"}`} />

              {users.map((u) => {
                const isActiveOpt = String(selectedId) === String(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(String(u.id));
                      setPickerOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition ${isActiveOpt
                      ? isLight
                        ? "bg-orange-50 text-orange-950 border border-orange-200"
                        : "bg-[#B026FF]/25 text-white border border-[#C04BFF]"
                      : isLight
                        ? "text-slate-700 hover:bg-slate-100"
                        : "text-slate-200 hover:bg-white/10"
                      }`}
                  >
                    <span className="truncate">{u.name}</span>
                    <span
                      className={`text-[10.5px] font-black shrink-0 ${u.current_streak > 0
                        ? isLight ? "text-amber-700" : "text-[#FFE600]"
                        : "text-slate-400"
                        }`}
                    >
                      🔥 {u.current_streak}d
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Standard Streak Line/Area Graph */}
      <div
        className={`w-full h-36 rounded-2xl p-2 relative z-10 border ${isLight
            ? "bg-[#FFFDFB] border-[#EBD8C8]"
            : "bg-[#03050D]/90 border-[#00F5FF]/55 shadow-[0_0_18px_rgba(0,245,255,0.16),inset_0_0_18px_rgba(0,245,255,0.08)]"
          }`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={streakGraphData}
            margin={{ top: 10, right: 12, left: -24, bottom: 0 }}
          >
            <defs>
              <linearGradient id="normalStreakFill" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor={isLight ? lightStroke : selectedUser ? "#FF2A85" : "#00F5FF"}
                  stopOpacity={isLight ? 0.28 : 0.5}
                />
                <stop
                  offset="95%"
                  stopColor={isLight ? lightStroke : selectedUser ? "#FF2A85" : "#00F5FF"}
                  stopOpacity={0.02}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke={isLight ? "#E2E8F0" : "rgba(255,255,255,0.07)"}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="day"
              tick={{ fill: isLight ? "#475569" : "#CBD5E1", fontSize: 11, fontWeight: 700 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              domain={[0, (dataMax) => Math.max(5, dataMax + 1)]}
              tick={{ fill: isLight ? "#64748B" : "#94A3B8", fontSize: 10, fontWeight: 700 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={
                isLight
                  ? {
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #CBD5E1",
                    borderRadius: "12px",
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#0F172A",
                    boxShadow: "0 10px 24px rgba(15,23,42,0.12)",
                  }
                  : {
                    backgroundColor: "#040712",
                    border: `1.5px solid ${selectedUser ? "#FF2A85" : "#00F5FF"}`,
                    borderRadius: "12px",
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#FFFFFF",
                    boxShadow: selectedUser
                      ? "0 0 18px rgba(255,42,133,0.4)"
                      : "0 0 18px rgba(0,245,255,0.35)",
                  }
              }
              itemStyle={{ color: isLight ? lightStroke : selectedUser ? "#FF99C8" : "#7DF9FF" }}
              labelStyle={{ color: isLight ? "#0F172A" : "#FFE600", marginBottom: "2px" }}
            />
            <Area
              type="monotone"
              dataKey="streaks"
              name={selectedUser ? `${selectedUser.name} (Days)` : "Active Streaks"}
              stroke={isLight ? lightStroke : selectedUser ? "#FF2A85" : "#00F5FF"}
              strokeWidth={3}
              fill="url(#normalStreakFill)"
              dot={{
                r: 4.5,
                fill: isLight ? lightStroke : selectedUser ? "#FF2A85" : "#00F5FF",
                stroke: "#FFFFFF",
                strokeWidth: 1.8,
              }}
              activeDot={{
                r: 7,
                fill: isLight ? "#FFFFFF" : "#FFE600",
                stroke: isLight ? lightStroke : "#FFFFFF",
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom Telemetry Strip */}
      <div className={`pt-2.5 border-t flex flex-wrap items-center justify-between gap-2.5 relative z-10 ${isLight ? "border-slate-200" : "border-white/10"}`}>
        {selectedUser ? (
          <>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className={isLight ? "text-amber-800" : "text-[#FFE600]"}>
                🔥 {selectedUser.current_streak}d Current
              </span>
              <span className={isLight ? "text-sky-800" : "text-[#00F5FF]"}>
                🏆 {selectedUser.longest_streak}d Best
              </span>
              <span className={isLight ? "text-cyan-800" : "text-[#7DF9FF]"}>
                ❄️ {selectedUser.freezes} Freezes
              </span>
            </div>

            <button
              type="button"
              onClick={() => onInspectPacesetter(selectedUser)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition ${isLight ? "bg-indigo-700 hover:bg-indigo-800 text-white" : "neon-btn-purple"
                }`}
            >
              Manage User →
            </button>
          </>
        ) : pacesetter ? (
          <>
            <div
              onClick={() => onInspectPacesetter(pacesetter)}
              className={`cursor-pointer flex items-center gap-2.5 px-3 py-1.5 rounded-xl border transition ${isLight
                ? "bg-amber-50 border-amber-300 hover:border-amber-500"
                : "bg-[#FFE600]/10 border-[#FFE600] shadow-[0_0_14px_rgba(255,230,0,0.3)] hover:shadow-[0_0_22px_rgba(255,230,0,0.5)]"
                }`}
            >
              <Trophy className={`w-4 h-4 shrink-0 ${isLight ? "text-amber-700" : "text-[#FFE600]"}`} />
              <div className="text-left">
                <span className={`text-[9px] font-black uppercase tracking-widest block leading-none ${isLight ? "text-amber-800" : "text-[#FFE600]"}`}>
                  Pacesetter
                </span>
                <span className={`text-xs font-black ${isLight ? "text-slate-900" : "text-white"}`}>
                  {pacesetter.name}{" "}
                  <span className={isLight ? "text-orange-700" : "text-[#00F5FF]"}>
                    ({pacesetter.current_streak}d 🔥)
                  </span>
                </span>
              </div>
            </div>

            <span className={`text-[11px] font-black ${isLight ? "text-emerald-700" : "text-[#00FF9D] neon-text-green"}`}>
              {stats.activeCount} / {stats.totalUsers} Active ({activePct}%)
            </span>
          </>
        ) : (
          <span className="text-xs text-slate-400 font-bold">
            Select a learner above to inspect their individual streak graph
          </span>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 2. PURE DARK NEON GLOW MANAGE STREAK MODAL
// ============================================================================
function ManageStreakModal({
  user,
  onClose,
  onAdjustFreeze,
  onAdjustStreak,
  onSendPersonalNudge,
  saving,
  isLight = false,
}) {
  if (!user) return null;

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${isLight ? "bg-slate-900/45 backdrop-blur-sm" : "bg-black/85 backdrop-blur-md"
        }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-3xl p-6 space-y-5 relative overflow-hidden ${isLight
          ? "bg-white border border-[#EBD8C8] shadow-[0_24px_60px_rgba(124,45,18,0.16)] text-slate-900"
          : "bg-[#03050C] border-2 border-[#B026FF] shadow-[0_0_55px_rgba(176,38,255,0.55),0_0_20px_rgba(0,245,255,0.35),inset_0_0_24px_rgba(176,38,255,0.2)] text-slate-100"
          }`}
      >
        {!isLight && (
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-40 bg-[#B026FF]/35 rounded-full blur-3xl" />
        )}

        {/* Header */}
        <div className={`flex items-start justify-between gap-3 border-b pb-4 relative z-10 ${isLight ? "border-slate-200" : "border-white/15"}`}>
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${isLight ? "bg-orange-700 text-white shadow-xs" : "neon-btn-pink"
                }`}
            >
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <span className={`text-[10px] font-black uppercase tracking-[0.24em] block ${isLight ? "text-orange-800" : "text-[#00F5FF] neon-text-cyan"}`}>
                STREAK &amp; CRYO CONTROLLER
              </span>
              <h3 className={`text-xl font-black mt-0.5 ${isLight ? "text-slate-900" : "text-white neon-text-white"}`}>
                Manage Streak
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition ${isLight
              ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700"
              : "neon-btn-slate"
              }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Identity Pod */}
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 relative z-10 ${isLight
            ? "bg-[#FAF4EE] border-[#EBD8C8]"
            : "bg-[#070B18] border-[#00F5FF]/60 shadow-[0_0_18px_rgba(0,245,255,0.2)]"
            }`}
        >
          <div>
            <h4 className={`text-base font-black ${isLight ? "text-slate-900" : "text-white"}`}>{user.name}</h4>
            <span className={`text-xs font-semibold flex items-center gap-1.5 mt-0.5 ${isLight ? "text-slate-600" : "text-slate-300"}`}>
              <Calendar className={`w-3.5 h-3.5 ${isLight ? "text-orange-700" : "text-[#00F5FF]"}`} />
              <span>Last Activity: {formatLastActive(user.last_active)}</span>
            </span>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-black border ${getRoleBadgeStyle(
              user.role,
              isLight
            )}`}
          >
            {user.role}
          </span>
        </div>

        {/* 4 Stat Boxes */}
        <div className="grid grid-cols-4 gap-2.5 text-center relative z-10">
          <div
            className={`p-3 rounded-2xl border ${isLight
              ? "bg-[#FFF4ED] border-orange-200"
              : "bg-[#050812] border-[#FF5500] shadow-[0_0_16px_rgba(255,85,0,0.4),inset_0_0_12px_rgba(255,85,0,0.2)]"
              }`}
          >
            <span className={`text-[9.5px] font-black uppercase block ${isLight ? "text-orange-800" : "text-[#FF8C42]"}`}>
              CURRENT
            </span>
            <span className={`text-lg font-black mt-1 block ${isLight ? "text-slate-900" : "text-white"}`}>
              🔥 {user.current_streak}
            </span>
          </div>

          <div
            className={`p-3 rounded-2xl border ${isLight
              ? "bg-[#FEF9EB] border-amber-200"
              : "bg-[#050812] border-[#FFE600] shadow-[0_0_16px_rgba(255,230,0,0.38),inset_0_0_12px_rgba(255,230,0,0.18)]"
              }`}
          >
            <span className={`text-[9.5px] font-black uppercase block ${isLight ? "text-amber-800" : "text-[#FFE600]"}`}>
              LONGEST
            </span>
            <span className={`text-lg font-black mt-1 block ${isLight ? "text-slate-900" : "text-white"}`}>
              🏆 {user.longest_streak}
            </span>
          </div>

          <div
            className={`p-3 rounded-2xl border ${isLight
              ? "bg-[#F3F2FF] border-indigo-200"
              : "bg-[#050812] border-[#B026FF] shadow-[0_0_16px_rgba(176,38,255,0.4),inset_0_0_12px_rgba(176,38,255,0.2)]"
              }`}
          >
            <span className={`text-[9.5px] font-black uppercase block ${isLight ? "text-indigo-800" : "text-[#DF99FF]"}`}>
              LEARNED
            </span>
            <span className={`text-lg font-black mt-1 block ${isLight ? "text-slate-900" : "text-white"}`}>
              {user.learning_days}d
            </span>
          </div>

          <div
            className={`p-3 rounded-2xl border ${isLight
              ? "bg-[#EFF8FF] border-sky-200"
              : "bg-[#050812] border-[#00F5FF] shadow-[0_0_16px_rgba(0,245,255,0.4),inset_0_0_12px_rgba(0,245,255,0.2)]"
              }`}
          >
            <span className={`text-[9.5px] font-black uppercase block ${isLight ? "text-sky-800" : "text-[#00F5FF]"}`}>
              FREEZES
            </span>
            <span className={`text-lg font-black mt-1 block ${isLight ? "text-sky-900" : "text-[#7DF9FF]"}`}>
              ❄️ {user.freezes}
            </span>
          </div>
        </div>

        {/* Adjust Cryo-Shield Balance */}
        <div className="space-y-2.5 relative z-10">
          <span className={`text-[10.5px] font-black uppercase tracking-wider block ${isLight ? "text-sky-800" : "text-[#00F5FF] neon-text-cyan"}`}>
            Adjust Cryo-Shield Balance
          </span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => onAdjustFreeze(user, 1)}
              className={`py-3 px-4 rounded-2xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition ${isLight ? "bg-sky-700 hover:bg-sky-800 text-white" : "neon-btn-cyan"
                }`}
            >
              <Snowflake className="w-4 h-4" />
              <span>Add Freeze (+1)</span>
            </button>

            <button
              type="button"
              disabled={saving || user.freezes <= 0}
              onClick={() => onAdjustFreeze(user, -1)}
              className={`py-3 px-4 rounded-2xl text-xs font-black flex items-center justify-center gap-2 border ${user.freezes <= 0
                ? isLight
                  ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-white/5 border-white/10 text-slate-600 cursor-not-allowed"
                : isLight
                  ? "bg-rose-700 hover:bg-rose-800 border-rose-700 text-white cursor-pointer"
                  : "neon-btn-pink cursor-pointer"
                }`}
            >
              <Minus className="w-4 h-4" />
              <span>Remove Freeze (-1)</span>
            </button>
          </div>
        </div>

        {/* Manual Streak Adjustment & Nudge */}
        <div className={`space-y-2.5 pt-2 border-t relative z-10 ${isLight ? "border-slate-200" : "border-white/10"}`}>
          <span className={`text-[10.5px] font-black uppercase tracking-wider block ${isLight ? "text-amber-800" : "text-[#FFE600]"}`}>
            Manual Streak Override &amp; Nudge
          </span>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => onAdjustStreak(user, 1)}
              className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${isLight ? "bg-emerald-700 hover:bg-emerald-800 text-white" : "neon-btn-emerald"
                }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+1 Day</span>
            </button>

            <button
              type="button"
              disabled={saving || user.current_streak <= 0}
              onClick={() => onAdjustStreak(user, -1)}
              className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 border ${user.current_streak <= 0
                ? isLight
                  ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-white/5 border-white/10 text-slate-600 cursor-not-allowed"
                : isLight
                  ? "bg-slate-200 hover:bg-slate-300 border-slate-300 text-slate-800 cursor-pointer"
                  : "neon-btn-slate cursor-pointer"
                }`}
            >
              <Minus className="w-3.5 h-3.5" />
              <span>-1 Day</span>
            </button>

            <button
              type="button"
              onClick={() => onSendPersonalNudge(user)}
              className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${isLight ? "bg-amber-600 hover:bg-amber-700 text-white" : "neon-btn-gold"
                }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Nudge</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. MAIN COMPONENT: StreakManagement.jsx (DUAL THEME)
// ============================================================================
export default function StreakManagement() {
  const { isLight, toggleTheme } = usePageTheme();
  const currentRoleId = Number(localStorage.getItem("role_id") || 0);
  const currentUserId = Number(localStorage.getItem("user_id") || 0);
  const isAdmin = [1, 2].includes(currentRoleId);

  const [rawUsers, setRawUsers] = useState([]);
  const [myStreak, setMyStreak] = useState(null);
  const [syncing, setSyncing] = useState(true);
  const [saving, setSaving] = useState(false);

  const [overrides] = useState({});

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedKpiCard, setSelectedKpiCard] = useState(null);
  const kpiGridRef = useRef(null);
  const [managedUserId, setManagedUserId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!selectedKpiCard) return;
    const handleOutsideClick = (e) => {
      if (kpiGridRef.current && !kpiGridRef.current.contains(e.target)) {
        setSelectedKpiCard(null);
        setStatusFilter("ALL");
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [selectedKpiCard]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Sync Real Streak Records from Backend Database Only
  const fetchStreaks = useCallback(async () => {
    setSyncing(true);

    const ROLE_NAME_LOOKUP = {
      1: "Master Admin",
      2: "Admin",
      3: "Team Leader",
      4: "Franchise Partner",
      5: "Franchise Employee",
      6: "Franchise Developer",
      7: "Head Office Staff",
    };

    if (!isAdmin && currentUserId) {
      try {
        const myRes = await api.get(`/streaks/user/${currentUserId}`, {
          params: { _t: Date.now() },
        });
        setMyStreak(myRes.data || null);
      } catch {
        setMyStreak(null);
      }
    }

    try {
      const endpoint = isAdmin ? "/streaks/admin" : "/streaks/leaderboard";
      const res = await api.get(endpoint, { params: { _t: Date.now() } });
      const list = Array.isArray(res.data)
        ? res.data
        : res.data?.users || res.data?.streaks || res.data?.data || [];

      setRawUsers(
        list.map((u, idx) => ({
          id: u.id ?? u.user_id ?? idx + 1,
          name: u.name || u.full_name || u.username || `User #${idx + 1}`,
          email: u.email || "",
          role:
            u.role ||
            u.role_name ||
            (u.role_id ? ROLE_NAME_LOOKUP[u.role_id] : null) ||
            "Learner",
          current_streak: Number(u.current_streak ?? u.streak_days ?? u.streak ?? 0),
          longest_streak: Number(u.longest_streak ?? u.max_streak ?? u.current_streak ?? 0),
          learning_days: Number(u.learning_days ?? u.total_learning_days ?? u.active_days ?? 0),
          freezes: Number(u.freezes ?? u.streak_freezes ?? u.cryo_shields ?? 0),
          last_active:
            u.last_active ||
            u.last_activity ||
            u.last_activity_date ||
            u.last_login ||
            "Never",
        }))
      );
    } catch (err) {
      console.error("Failed to fetch streak records from backend:", err);
      setRawUsers([]);
    } finally {
      setSyncing(false);
    }
  }, [isAdmin, currentUserId]);

  useEffect(() => {
    fetchStreaks();
  }, [fetchStreaks]);

  const mergedUsers = useMemo(() => {
    const list = rawUsers.map((u) => {
      const ov = overrides[u.id] || {};
      const current_streak =
        ov.current_streak !== undefined ? ov.current_streak : u.current_streak;
      const longest_streak = Math.max(
        ov.longest_streak !== undefined ? ov.longest_streak : u.longest_streak,
        current_streak
      );
      const learning_days =
        ov.learning_days !== undefined ? ov.learning_days : u.learning_days;
      const freezes = ov.freezes !== undefined ? ov.freezes : u.freezes;
      const last_active =
        ov.last_active !== undefined ? ov.last_active : u.last_active;

      return {
        ...u,
        current_streak,
        longest_streak,
        learning_days,
        freezes,
        last_active,
      };
    });

    return list.sort(
      (a, b) =>
        b.current_streak - a.current_streak ||
        b.longest_streak - a.longest_streak ||
        b.freezes - a.freezes
    );
  }, [rawUsers, overrides]);

  const stats = useMemo(() => {
    const totalUsers = mergedUsers.length;
    const activeCount = mergedUsers.filter((u) => u.current_streak > 0).length;
    const longestRecord = mergedUsers.reduce(
      (max, u) => Math.max(max, u.longest_streak),
      0
    );
    const totalFreezes = mergedUsers.reduce((sum, u) => sum + u.freezes, 0);
    const shieldedUsersCount = mergedUsers.filter((u) => u.freezes > 0).length;
    const neverCount = mergedUsers.filter(
      (u) =>
        u.current_streak === 0 &&
        (!u.last_active || String(u.last_active).toLowerCase() === "never")
    ).length;

    return {
      totalUsers,
      activeCount,
      longestRecord,
      totalFreezes,
      shieldedUsersCount,
      neverCount,
    };
  }, [mergedUsers]);

  const pacesetter = useMemo(
    () => mergedUsers.find((u) => u.current_streak > 0) || mergedUsers[0] || null,
    [mergedUsers]
  );

  const distinctRoles = useMemo(
    () => Array.from(new Set(mergedUsers.map((u) => u.role))),
    [mergedUsers]
  );

  const filteredUsers = useMemo(() => {
    return mergedUsers.filter((u) => {
      if (statusFilter === "ACTIVE" && u.current_streak <= 0) return false;
      if (statusFilter === "SHIELDED" && u.freezes <= 0) return false;
      if (
        statusFilter === "NEVER" &&
        u.last_active &&
        String(u.last_active).toLowerCase() !== "never"
      )
        return false;
      if (
        statusFilter === "TOP" &&
        u.longest_streak < Math.max(1, stats.longestRecord)
      )
        return false;

      if (roleFilter !== "All Roles" && u.role !== roleFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          u.name.toLowerCase().includes(q) || u.role.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [mergedUsers, statusFilter, roleFilter, searchQuery, stats.longestRecord]);

  const activeManagedUser = useMemo(
    () => mergedUsers.find((u) => u.id === managedUserId) || null,
    [mergedUsers, managedUserId]
  );

  const handleAdjustFreeze = async (user, delta) => {
    setSaving(true);
    try {
      const endpoint =
        delta > 0
          ? `/streaks/user/${user.id}/freeze`
          : `/streaks/user/${user.id}/freeze/remove`;
      const res = await api.post(endpoint);
      const updatedFreezes = Number(res.data?.freezes ?? Math.max(0, user.freezes + delta));
      await fetchStreaks();
      showToast(
        delta > 0
          ? `❄️ Granted +1 Cryo-Shield to ${user.name} (Total: ${updatedFreezes})`
          : `❄️ Removed 1 Cryo-Shield from ${user.name} (Total: ${updatedFreezes})`
      );
    } catch (err) {
      const msg = err?.response?.data?.detail || "Could not update Cryo-Shield in database.";
      showToast(`⚠️ ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustStreak = async (user, delta) => {
    if (delta <= 0) {
      showToast("ℹ️ Streak day decrement is not supported on backend records.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/streaks/user/${user.id}/activity`);
      await fetchStreaks();
      showToast(`🔥 Recorded today's learning activity for ${user.name} in database!`);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Could not record streak activity in database.";
      showToast(`⚠️ ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <MainLayout dark={!isLight} mainClassName={isLight ? "!bg-[#F7EFE0]" : ""}>
      <div
        style={{ colorScheme: isLight ? "light" : "dark" }}
        className={`-m-4 sm:-m-6 min-h-screen font-sans p-5 sm:p-7 pb-16 space-y-6 overflow-x-hidden relative ${isLight
          ? "bg-[#F7EFE0] text-[#1C1917] selection:bg-amber-200 selection:text-amber-950"
          : "neon-void-page text-slate-100 selection:bg-[#00F5FF] selection:text-black"
          }`}
      >
        {/* =====================================================================
          HIGH-VOLTAGE DARK GLOWING NEON CSS SYSTEM
          - Pitch-Black Void (#02030A) + Cyber Grid Backdrop
          - Live-Glow & Live-Moving Neon KPI Cards
          - Main Table with 4 High-Voltage Roaming Neon Beams Flowing THROUGH
            Translucent Multi-Colour Neon Horizontal User Tabs
          - Laser-Edge Neon Buttons & Glowing Typography
      ===================================================================== */}
        <style>{`
        /* 0. PITCH-BLACK CYBER-GRID VOID BACKDROP */
        .neon-void-page {
          background-color: #02030A;
          background-image:
            linear-gradient(rgba(0, 245, 255, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(176, 38, 255, 0.03) 1px, transparent 1px);
          background-size: 46px 46px;
        }

        /* Neon Text Glow Utilities */
        .neon-text-white  { text-shadow: 0 0 12px rgba(255, 255, 255, 0.55); }
        .neon-text-cyan   { text-shadow: 0 0 10px rgba(0, 245, 255, 0.85), 0 0 24px rgba(0, 245, 255, 0.45); }
        .neon-text-purple { text-shadow: 0 0 10px rgba(176, 38, 255, 0.9), 0 0 24px rgba(176, 38, 255, 0.5); }
        .neon-text-pink   { text-shadow: 0 0 10px rgba(255, 0, 127, 0.9), 0 0 24px rgba(255, 0, 127, 0.5); }
        .neon-text-flame  { text-shadow: 0 0 10px rgba(255, 85, 0, 0.95), 0 0 24px rgba(255, 0, 127, 0.55); }
        .neon-text-gold   { text-shadow: 0 0 10px rgba(255, 230, 0, 0.9), 0 0 22px rgba(255, 166, 0, 0.5); }
        .neon-text-green  { text-shadow: 0 0 10px rgba(0, 255, 157, 0.88), 0 0 22px rgba(0, 255, 157, 0.45); }

        /* 1. LIVE-GLOW + LIVE-MOVING NEON KPI CARDS */
        @keyframes neonBaseFlow {
          0%   { background-position: 0% 50%, 0% 0%; }
          50%  { background-position: 100% 50%, 100% 100%; }
          100% { background-position: 0% 50%, 0% 0%; }
        }
        @keyframes neonTubePulsePurple {
          0%, 100% { box-shadow: 0 0 14px rgba(176,38,255,0.55), 0 0 34px rgba(176,38,255,0.28), inset 0 0 22px rgba(176,38,255,0.22); }
          50%      { box-shadow: 0 0 22px rgba(217,70,239,0.85), 0 0 48px rgba(176,38,255,0.48), inset 0 0 30px rgba(176,38,255,0.34); }
        }
        @keyframes neonTubePulseFlame {
          0%, 100% { box-shadow: 0 0 14px rgba(255,61,0,0.55), 0 0 34px rgba(255,0,127,0.28), inset 0 0 22px rgba(255,61,0,0.22); }
          50%      { box-shadow: 0 0 22px rgba(255,85,0,0.85), 0 0 48px rgba(255,0,127,0.48), inset 0 0 30px rgba(255,0,127,0.32); }
        }
        @keyframes neonTubePulseGold {
          0%, 100% { box-shadow: 0 0 14px rgba(255,230,0,0.5), 0 0 34px rgba(255,153,0,0.25), inset 0 0 22px rgba(255,230,0,0.2); }
          50%      { box-shadow: 0 0 22px rgba(255,230,0,0.82), 0 0 46px rgba(255,153,0,0.44), inset 0 0 28px rgba(255,230,0,0.3); }
        }
        @keyframes neonTubePulseCyan {
          0%, 100% { box-shadow: 0 0 14px rgba(0,245,255,0.55), 0 0 34px rgba(0,153,255,0.28), inset 0 0 22px rgba(0,245,255,0.22); }
          50%      { box-shadow: 0 0 22px rgba(0,245,255,0.88), 0 0 48px rgba(0,153,255,0.48), inset 0 0 30px rgba(0,245,255,0.34); }
        }

        .neon-kpi-card {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          background-size: 260% 260%, 200% 200% !important;
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.24s ease;
        }
        .neon-kpi-card:hover {
          transform: translateY(-4px) scale(1.015);
        }

        .neon-kpi-purple {
          background-image:
            radial-gradient(circle at 20% 20%, rgba(176, 38, 255, 0.48) 0%, rgba(217, 70, 239, 0.18) 45%, transparent 72%),
            linear-gradient(135deg, #09031A 0%, #1F0847 38%, #04030D 72%, #290B54 100%) !important;
          border: 2px solid #C864FF !important;
          animation: neonBaseFlow 5.5s ease-in-out infinite, neonTubePulsePurple 3.6s ease-in-out infinite !important;
        }

        .neon-kpi-flame {
          background-image:
            radial-gradient(circle at 80% 20%, rgba(255, 0, 127, 0.45) 0%, rgba(255, 85, 0, 0.24) 45%, transparent 72%),
            linear-gradient(135deg, #1A030B 0%, #3E0818 38%, #0A0308 72%, #421108 100%) !important;
          border: 2px solid #FF4D6D !important;
          animation: neonBaseFlow 5.5s ease-in-out infinite, neonTubePulseFlame 3.6s ease-in-out infinite !important;
        }

        .neon-kpi-gold {
          background-image:
            radial-gradient(circle at 25% 80%, rgba(255, 230, 0, 0.38) 0%, rgba(255, 136, 0, 0.22) 45%, transparent 72%),
            linear-gradient(135deg, #171002 0%, #382504 38%, #0A0702 72%, #331F04 100%) !important;
          border: 2px solid #FFE600 !important;
          animation: neonBaseFlow 5.5s ease-in-out infinite, neonTubePulseGold 3.6s ease-in-out infinite !important;
        }

        .neon-kpi-cyan {
          background-image:
            radial-gradient(circle at 80% 78%, rgba(0, 245, 255, 0.46) 0%, rgba(0, 128, 255, 0.22) 45%, transparent 72%),
            linear-gradient(135deg, #02121F 0%, #052D4A 38%, #020812 72%, #062845 100%) !important;
          border: 2px solid #00F5FF !important;
          animation: neonBaseFlow 5.5s ease-in-out infinite, neonTubePulseCyan 3.6s ease-in-out infinite !important;
        }

        /* 2. NEON REACTOR PANEL BESIDE KPIs */
        .neon-reactor-shell {
          background: linear-gradient(155deg, #060816 0%, #03040C 65%, #020308 100%);
          border: 2px solid #00F5FF;
          box-shadow:
            0 0 22px rgba(0, 245, 255, 0.32),
            0 0 44px rgba(176, 38, 255, 0.2),
            inset 0 0 24px rgba(0, 245, 255, 0.14);
        }
        @keyframes reactorOrbFloat {
          0%, 100% { transform: translate3d(-10%, -10%, 0) scale(1); }
          50%      { transform: translate3d(18%, 14%, 0) scale(1.22); }
        }
        .neon-reactor-orb-a {
          position: absolute;
          top: -20%;
          left: -15%;
          width: 65%;
          height: 65%;
          pointer-events: none;
          z-index: 0;
          background: radial-gradient(circle, rgba(255, 0, 127, 0.32) 0%, transparent 68%);
          filter: blur(36px);
          animation: reactorOrbFloat 7s ease-in-out infinite;
        }
        .neon-reactor-orb-b {
          position: absolute;
          bottom: -20%;
          right: -15%;
          width: 65%;
          height: 65%;
          pointer-events: none;
          z-index: 0;
          background: radial-gradient(circle, rgba(0, 245, 255, 0.32) 0%, transparent 68%);
          filter: blur(36px);
          animation: reactorOrbFloat 8s ease-in-out infinite reverse;
        }

        /* 3. MAIN TABLE VAULT: CLEARLY VISIBLE CALM SINGLE-COLOUR MOVEMENT (ELECTRIC CYAN) */
        @keyframes calmTableBaseFlow {
          0%   { background-position: 0% 0%; }
          50%  { background-position: 100% 100%; }
          100% { background-position: 0% 0%; }
        }

        @keyframes calmCyanWavePrimary {
          0%   { transform: translate3d(-25%, -20%, 0) scale(1); opacity: 0.75; }
          50%  { transform: translate3d(55%, 48%, 0) scale(1.22); opacity: 1; }
          100% { transform: translate3d(-25%, -20%, 0) scale(1); opacity: 0.75; }
        }

        @keyframes calmCyanWaveSecondary {
          0%   { transform: translate3d(55%, 55%, 0) scale(1.12); opacity: 0.65; }
          50%  { transform: translate3d(-20%, -10%, 0) scale(0.95); opacity: 0.95; }
          100% { transform: translate3d(55%, 55%, 0) scale(1.12); opacity: 0.65; }
        }

        .neon-table-vault {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          background: linear-gradient(
            135deg,
            #020714 0%,
            #06253E 28%,
            #031124 52%,
            #09395C 78%,
            #020816 100%
          );
          background-size: 300% 300%;
          animation: calmTableBaseFlow 14s ease-in-out infinite;
          border: 2px solid #00F5FF;
          box-shadow:
            0 0 32px rgba(0, 245, 255, 0.35),
            inset 0 0 34px rgba(0, 245, 255, 0.16);
        }

        .neon-calm-single-orb {
          position: absolute;
          width: 72%;
          height: 70%;
          top: 0;
          left: 0;
          pointer-events: none;
          z-index: 1;
          background: radial-gradient(
            circle,
            rgba(0, 245, 255, 0.52) 0%,
            rgba(14, 165, 233, 0.28) 44%,
            transparent 72%
          );
          filter: blur(44px);
          animation: calmCyanWavePrimary 15s ease-in-out infinite;
          will-change: transform, opacity;
        }

        .neon-calm-single-orb-2 {
          position: absolute;
          width: 68%;
          height: 68%;
          top: 0;
          left: 0;
          pointer-events: none;
          z-index: 1;
          background: radial-gradient(
            circle,
            rgba(56, 189, 248, 0.42) 0%,
            rgba(2, 132, 199, 0.22) 45%,
            transparent 72%
          );
          filter: blur(48px);
          animation: calmCyanWaveSecondary 18s ease-in-out infinite;
          will-change: transform, opacity;
        }

        /* 4. ENHANCED USER TAB BORDERS WITH LIVE NEON BORDER GLOW PULSE
              Translucent glass core lets the calm cyan wave pass visibly through every tab */
        @keyframes tabGlowCyan {
          0%, 100% {
            border-color: #00F5FF;
            box-shadow: 0 0 12px rgba(0, 245, 255, 0.42), inset 0 0 14px rgba(0, 245, 255, 0.16);
          }
          50% {
            border-color: #B8FFFF;
            box-shadow: 0 0 24px rgba(0, 245, 255, 0.82), inset 0 0 22px rgba(0, 245, 255, 0.28);
          }
        }

        @keyframes tabGlowPink {
          0%, 100% {
            border-color: #FF2A85;
            box-shadow: 0 0 12px rgba(255, 42, 133, 0.42), inset 0 0 14px rgba(255, 42, 133, 0.16);
          }
          50% {
            border-color: #FFA3CC;
            box-shadow: 0 0 24px rgba(255, 42, 133, 0.82), inset 0 0 22px rgba(255, 42, 133, 0.28);
          }
        }

        @keyframes tabGlowPurple {
          0%, 100% {
            border-color: #C04BFF;
            box-shadow: 0 0 12px rgba(192, 75, 255, 0.44), inset 0 0 14px rgba(192, 75, 255, 0.18);
          }
          50% {
            border-color: #F0C2FF;
            box-shadow: 0 0 24px rgba(192, 75, 255, 0.85), inset 0 0 22px rgba(192, 75, 255, 0.3);
          }
        }

        @keyframes tabGlowGreen {
          0%, 100% {
            border-color: #00FF9D;
            box-shadow: 0 0 12px rgba(0, 255, 157, 0.4), inset 0 0 14px rgba(0, 255, 157, 0.16);
          }
          50% {
            border-color: #B8FFE3;
            box-shadow: 0 0 24px rgba(0, 255, 157, 0.8), inset 0 0 22px rgba(0, 255, 157, 0.28);
          }
        }

        @keyframes tabGlowGold {
          0%, 100% {
            border-color: #FFE600;
            box-shadow: 0 0 12px rgba(255, 230, 0, 0.4), inset 0 0 14px rgba(255, 230, 0, 0.16);
          }
          50% {
            border-color: #FFF8B0;
            box-shadow: 0 0 24px rgba(255, 230, 0, 0.8), inset 0 0 22px rgba(255, 230, 0, 0.28);
          }
        }

        .neon-user-tab-cyan,
        .neon-user-tab-pink,
        .neon-user-tab-purple,
        .neon-user-tab-green,
        .neon-user-tab-gold {
          position: relative;
          border-width: 2px;
          border-style: solid;
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
            background 0.2s ease, filter 0.2s ease;
        }

        .neon-user-tab-cyan {
          background: linear-gradient(115deg, rgba(0, 245, 255, 0.14) 0%, rgba(3, 10, 24, 0.38) 58%, rgba(0, 153, 255, 0.14) 100%);
          animation: tabGlowCyan 3.4s ease-in-out infinite;
        }
        .neon-user-tab-cyan:hover {
          transform: translateY(-2px);
          filter: brightness(1.12);
        }

        .neon-user-tab-pink {
          background: linear-gradient(115deg, rgba(255, 0, 127, 0.15) 0%, rgba(14, 4, 14, 0.38) 58%, rgba(255, 85, 0, 0.14) 100%);
          animation: tabGlowPink 3.4s ease-in-out infinite;
        }
        .neon-user-tab-pink:hover {
          transform: translateY(-2px);
          filter: brightness(1.12);
        }

        .neon-user-tab-purple {
          background: linear-gradient(115deg, rgba(176, 38, 255, 0.16) 0%, rgba(9, 4, 22, 0.38) 58%, rgba(124, 58, 237, 0.16) 100%);
          animation: tabGlowPurple 3.4s ease-in-out infinite;
        }
        .neon-user-tab-purple:hover {
          transform: translateY(-2px);
          filter: brightness(1.12);
        }

        .neon-user-tab-green {
          background: linear-gradient(115deg, rgba(0, 255, 157, 0.14) 0%, rgba(3, 14, 14, 0.38) 58%, rgba(0, 212, 170, 0.14) 100%);
          animation: tabGlowGreen 3.4s ease-in-out infinite;
        }
        .neon-user-tab-green:hover {
          transform: translateY(-2px);
          filter: brightness(1.12);
        }

        .neon-user-tab-gold {
          background: linear-gradient(115deg, rgba(255, 230, 0, 0.13) 0%, rgba(16, 12, 3, 0.38) 58%, rgba(255, 136, 0, 0.14) 100%);
          animation: tabGlowGold 3.4s ease-in-out infinite;
        }
        .neon-user-tab-gold:hover {
          transform: translateY(-2px);
          filter: brightness(1.12);
        }

        /* 5. HIGH-VOLTAGE LASER-EDGE NEON BUTTONS */
        .neon-btn-cyan {
          background: rgba(0, 245, 255, 0.14);
          border: 1.6px solid #00F5FF;
          color: #C4FFFF;
          box-shadow: 0 0 14px rgba(0, 245, 255, 0.45), inset 0 0 10px rgba(0, 245, 255, 0.22);
          transition: all 0.2s ease;
        }
        .neon-btn-cyan:hover {
          background: rgba(0, 245, 255, 0.28);
          color: #FFFFFF;
          box-shadow: 0 0 22px rgba(0, 245, 255, 0.85), inset 0 0 14px rgba(0, 245, 255, 0.4);
          transform: translateY(-1px);
        }

        .neon-btn-pink {
          background: rgba(255, 0, 127, 0.16);
          border: 1.6px solid #FF2A85;
          color: #FFC4DF;
          box-shadow: 0 0 14px rgba(255, 0, 127, 0.48), inset 0 0 10px rgba(255, 0, 127, 0.24);
          transition: all 0.2s ease;
        }
        .neon-btn-pink:hover {
          background: rgba(255, 0, 127, 0.32);
          color: #FFFFFF;
          box-shadow: 0 0 22px rgba(255, 0, 127, 0.88), inset 0 0 14px rgba(255, 0, 127, 0.42);
          transform: translateY(-1px);
        }

        .neon-btn-purple {
          background: rgba(176, 38, 255, 0.18);
          border: 1.6px solid #C04BFF;
          color: #F0C7FF;
          box-shadow: 0 0 14px rgba(176, 38, 255, 0.5), inset 0 0 10px rgba(176, 38, 255, 0.25);
          transition: all 0.2s ease;
        }
        .neon-btn-purple:hover {
          background: rgba(176, 38, 255, 0.34);
          color: #FFFFFF;
          box-shadow: 0 0 22px rgba(176, 38, 255, 0.9), inset 0 0 14px rgba(176, 38, 255, 0.44);
          transform: translateY(-1px);
        }

        .neon-btn-emerald {
          background: rgba(0, 255, 157, 0.14);
          border: 1.6px solid #00FF9D;
          color: #C7FFE9;
          box-shadow: 0 0 14px rgba(0, 255, 157, 0.45), inset 0 0 10px rgba(0, 255, 157, 0.22);
          transition: all 0.2s ease;
        }
        .neon-btn-emerald:hover {
          background: rgba(0, 255, 157, 0.28);
          color: #FFFFFF;
          box-shadow: 0 0 22px rgba(0, 255, 157, 0.85), inset 0 0 14px rgba(0, 255, 157, 0.4);
          transform: translateY(-1px);
        }

        .neon-btn-gold {
          background: rgba(255, 230, 0, 0.14);
          border: 1.6px solid #FFE600;
          color: #FFF9B8;
          box-shadow: 0 0 14px rgba(255, 230, 0, 0.45), inset 0 0 10px rgba(255, 230, 0, 0.22);
          transition: all 0.2s ease;
        }
        .neon-btn-gold:hover {
          background: rgba(255, 230, 0, 0.28);
          color: #FFFFFF;
          box-shadow: 0 0 22px rgba(255, 230, 0, 0.85), inset 0 0 14px rgba(255, 230, 0, 0.4);
          transform: translateY(-1px);
        }

        .neon-btn-slate {
          background: rgba(6, 10, 24, 0.92);
          border: 1.5px solid rgba(148, 163, 184, 0.45);
          color: #E2E8F0;
          box-shadow: 0 0 10px rgba(0, 0, 0, 0.65);
          transition: all 0.2s ease;
        }
        .neon-btn-slate:hover {
          border-color: #00F5FF;
          color: #00F5FF;
          box-shadow: 0 0 14px rgba(0, 245, 255, 0.4);
          transform: translateY(-1px);
        }
      `}</style>

        {/* Toast Notification */}
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl flex items-center gap-3 text-xs font-black ${isLight
              ? "bg-white border border-orange-300 shadow-[0_12px_28px_rgba(124,45,18,0.14)] text-slate-900"
              : "bg-[#03050C] border-2 border-[#00F5FF] shadow-[0_0_28px_rgba(0,245,255,0.65)] text-white"
              }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${isLight
                ? "bg-emerald-600"
                : "bg-[#00FF9D] shadow-[0_0_10px_#00FF9D] animate-ping"
                }`}
            />
            <span>{toast}</span>
          </div>
        )}

        {/* =====================================================================
          1. BOTANICAL HABIT STUDIO HEADER (LIGHT) / DARK NEON HEADER (DARK)
      ===================================================================== */}
        <header
          className={`rounded-3xl px-6 py-5 flex flex-wrap items-center justify-between gap-4 ${isLight
            ? "bg-white border border-[#EBD8C8] shadow-[0_8px_24px_rgba(124,45,18,0.06)]"
            : "bg-[#040610]/95 border-2 border-[#00F5FF]/70 shadow-[0_0_28px_rgba(0,245,255,0.22),inset_0_0_18px_rgba(0,245,255,0.08)]"
            }`}
        >
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${isLight ? "bg-[#9A3412] text-amber-100 shadow-xs" : "neon-btn-pink"
                }`}
            >
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <span
                className={`text-[10px] font-black uppercase tracking-[0.26em] block ${isLight ? "text-orange-800" : "text-[#FF77B7] neon-text-pink"
                  }`}
              >
                {isLight
                  ? "BOTANICAL HABIT STUDIO & STREAK JOURNAL"
                  : "HABIT CONSISTENCY & CRYO-SHIELD TELEMETRY"}
              </span>
              <h1
                className={`text-2xl sm:text-3xl font-black tracking-tight mt-0.5 ${isLight ? "text-slate-900" : "text-white neon-text-white"
                  }`}
              >
                Streak Management
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                fetchStreaks();
                showToast("↻ Synced live cohort streak telemetry!");
              }}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${isLight ? "bg-sky-700 hover:bg-sky-800 text-white shadow-xs" : "neon-btn-cyan"
                }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing..." : "Sync Streaks"}</span>
            </button>

            <ThemeToggleButton isLight={isLight} onToggle={toggleTheme} />
          </div>
        </header>

        {!isAdmin && myStreak && (
          <section
            className={`rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4 border ${isLight
              ? "bg-white border-[#EBD8C8] shadow-xs"
              : "bg-[#040814]/95 border-[#00F5FF]/55 shadow-[0_0_24px_rgba(0,245,255,0.18)]"
              }`}
          >
            <div>
              <span className={`text-[10px] font-black uppercase tracking-[0.2em] block ${isLight ? "text-orange-800" : "text-[#7DF9FF]"}`}>
                YOUR PERSONAL STREAK
              </span>
              <h2 className={`text-lg sm:text-xl font-black mt-0.5 ${isLight ? "text-slate-900" : "text-white"}`}>
                {Number(myStreak.current_streak || 0)} Day Current Streak
              </h2>
              <p className={`text-xs mt-0.5 ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                Longest: {Number(myStreak.longest_streak || 0)} days • Total Active Days:{" "}
                {Number(myStreak.total_learning_days || 0)} • Cryo-Freezes:{" "}
                {Number(myStreak.freezes || 0)}
              </p>
            </div>
            <span
              className={`px-4 py-1.5 rounded-full border text-xs font-black ${isLight
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-black/70 border-[#00FF9D]/60 text-[#7AFFCA]"
                }`}
            >
              Last Active: {formatLastActive(myStreak.last_activity_date || "Never")}
            </span>
          </section>
        )}

        {/* =====================================================================
          2. TOP SPLIT: 2x2 KPI CARDS + HABIT REACTOR
      ===================================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* LEFT (7 COLS): 2x2 KPI CARDS */}
          <div
            ref={kpiGridRef}
            className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 grid-rows-2 gap-3.5 h-full"
          >
            {[
              {
                key: "ALL",
                title: "TOTAL USERS",
                value: stats.totalUsers,
                sub: "Synced Organization Roster",
                cardCls: "neon-kpi-purple",
                valCls: "text-[#F0C7FF] neon-text-purple",
                iconBox: "neon-btn-purple",
                lightBox:
                  "bg-gradient-to-br from-[#E4DCFF] to-[#C8B9FE] border-[1.8px] border-[#A78BFA] hover:border-[#7C3AED] shadow-[0_6px_18px_rgba(109,40,217,0.14)] hover:-translate-y-0.5",
                lightTitle: "text-[#3B0764]",
                lightVal: "text-[#1E1B4B]",
                lightIcon: "bg-indigo-800 text-white shadow-xs",
                delay: "0s",
                icon: <Users className="w-5 h-5" />,
              },
              {
                key: "ACTIVE",
                title: "ACTIVE STREAKS",
                value: stats.activeCount,
                sub: pacesetter
                  ? `Pacesetter: ${pacesetter.name}`
                  : "No active streaks",
                cardCls: "neon-kpi-flame",
                valCls: "text-[#FF99C8] neon-text-flame",
                iconBox: "neon-btn-pink",
                lightBox:
                  "bg-gradient-to-br from-[#FFE4D3] to-[#FBC6A4] border-[1.8px] border-[#FB923C] hover:border-[#EA580C] shadow-[0_6px_18px_rgba(234,88,12,0.15)] hover:-translate-y-0.5",
                lightTitle: "text-[#7C2D12]",
                lightVal: "text-[#431407]",
                lightIcon: "bg-orange-800 text-white shadow-xs",
                delay: "-1.4s",
                icon: <Flame className="w-5 h-5" />,
              },
              {
                key: "TOP",
                title: "LONGEST STREAK",
                value: `${stats.longestRecord} Days`,
                sub: "All-Time Cohort Record",
                cardCls: "neon-kpi-gold",
                valCls: "text-[#FFF37A] neon-text-gold",
                iconBox: "neon-btn-gold",
                lightBox:
                  "bg-gradient-to-br from-[#FEEBA8] to-[#FBD561] border-[1.8px] border-[#F59E0B] hover:border-[#B45309] shadow-[0_6px_18px_rgba(217,119,6,0.16)] hover:-translate-y-0.5",
                lightTitle: "text-[#78350F]",
                lightVal: "text-[#451A03]",
                lightIcon: "bg-amber-800 text-[#FEF3C7] shadow-xs",
                delay: "-2.8s",
                icon: <Trophy className="w-5 h-5" />,
              },
              {
                key: "SHIELDED",
                title: "TOTAL FREEZES",
                value: stats.totalFreezes,
                sub: "Cryo-Protection Shields",
                cardCls: "neon-kpi-cyan",
                valCls: "text-[#A5F3FC] neon-text-cyan",
                iconBox: "neon-btn-cyan",
                lightBox:
                  "bg-gradient-to-br from-[#D4EDFE] to-[#A6D7FC] border-[1.8px] border-[#38BDF8] hover:border-[#0284C7] shadow-[0_6px_18px_rgba(2,132,199,0.14)] hover:-translate-y-0.5",
                lightTitle: "text-[#0C4A6E]",
                lightVal: "text-[#082F49]",
                lightIcon: "bg-sky-800 text-white shadow-xs",
                delay: "-4.2s",
                icon: <Snowflake className="w-5 h-5" />,
              },
            ].map((card) => {
              const isSelected = selectedKpiCard === card.key;
              const handleCardClick = () => {
                if (isSelected) {
                  setSelectedKpiCard(null);
                  setStatusFilter("ALL");
                } else {
                  setSelectedKpiCard(card.key);
                  setStatusFilter(card.key);
                }
              };

              if (isLight) {
                return (
                  <div
                    key={card.key}
                    onClick={handleCardClick}
                    className={`cursor-pointer rounded-2xl p-3.5 sm:p-4 h-full transition-all duration-200 flex flex-col justify-between gap-2 select-none ${card.lightBox} ${isSelected ? "ring-2 ring-amber-800 ring-offset-2 ring-offset-[#F7EFE0]" : ""
                      }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.lightIcon}`}>
                        {card.icon}
                      </div>
                      <div className="min-w-0">
                        <span className={`text-xs font-black uppercase tracking-[0.13em] block ${card.lightTitle}`}>
                          {card.title}
                        </span>
                        <span className={`text-3xl sm:text-[34px] font-black leading-none mt-1 block tabular-nums ${card.lightVal}`}>
                          {card.value}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[13px] font-extrabold text-[#1C1917]/85">
                      <span className="truncate">{card.sub}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-white/95 border border-black/15 text-slate-900 shadow-2xs shrink-0">
                        {isSelected ? "● Active" : "Filter →"}
                      </span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={card.key}
                  onClick={handleCardClick}
                  style={{ animationDelay: card.delay }}
                  className={`cursor-pointer rounded-2xl p-3.5 sm:p-4 h-full flex flex-col justify-between gap-2 select-none neon-kpi-card ${card.cardCls
                    } ${isSelected ? "ring-2 ring-white" : ""}`}
                >
                  <div className="flex items-center gap-3.5 relative z-10">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconBox}`}
                    >
                      {card.icon}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-black uppercase tracking-[0.13em] text-white/90 block">
                        {card.title}
                      </span>
                      <span
                        className={`text-3xl sm:text-[34px] font-black leading-none mt-1 block tabular-nums ${card.valCls}`}
                      >
                        {card.value}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[13px] font-extrabold text-slate-200 relative z-10">
                    <span className="truncate">{card.sub}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-black/70 border border-white/30 text-white shrink-0">
                      {isSelected ? "● Active" : "Filter →"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* RIGHT (5 COLS): INDIVIDUAL & COHORT STREAK LINE GRAPH */}
          <HabitMomentumReactorPanel
            users={mergedUsers}
            stats={stats}
            pacesetter={pacesetter}
            isLight={isLight}
            onInspectPacesetter={(u) => setManagedUserId(u.id)}
          />
        </section>

        {/* =====================================================================
          3. SEARCH, ROLE FILTER & STATUS PILLS BAR
      ===================================================================== */}
        <section
          className={
            isLight
              ? "rounded-3xl p-4 sm:p-5 bg-white border border-stone-200/90 shadow-sm flex flex-wrap items-center justify-between gap-3"
              : "rounded-3xl p-4 sm:p-5 bg-[#040610]/95 border border-[#00F5FF]/55 shadow-[0_0_24px_rgba(0,245,255,0.16)] flex flex-wrap items-center justify-between gap-3"
          }
        >
          <div className="relative flex-1 min-w-[230px]">
            <Search
              className={`w-4 h-4 absolute left-4 top-3 ${isLight ? "text-amber-700" : "text-[#00F5FF]"
                }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search learner name or role..."
              className={
                isLight
                  ? "w-full rounded-2xl bg-[#FAF6F0] border border-stone-300 focus:border-amber-600 focus:ring-2 focus:ring-amber-200/60 pl-11 pr-4 py-2.5 text-xs font-bold text-stone-900 placeholder-stone-400 outline-none transition"
                  : "w-full rounded-2xl bg-[#02030A] border border-white/20 focus:border-[#00F5FF] focus:shadow-[0_0_16px_rgba(0,245,255,0.35)] pl-11 pr-4 py-2.5 text-xs font-bold text-white placeholder-slate-400 outline-none transition"
              }
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className={
                isLight
                  ? "rounded-2xl bg-[#FAF6F0] border border-stone-300 text-stone-800 px-4 py-2.5 text-xs font-bold outline-none cursor-pointer hover:border-amber-600 transition"
                  : "neon-btn-slate rounded-2xl px-4 py-2.5 text-xs font-black outline-none cursor-pointer"
              }
            >
              <option
                value="All Roles"
                className={
                  isLight ? "bg-white text-stone-900" : "bg-[#03050C] text-white"
                }
              >
                All Roles ({mergedUsers.length})
              </option>
              {distinctRoles.map((r) => (
                <option
                  key={r}
                  value={r}
                  className={
                    isLight ? "bg-white text-stone-900" : "bg-[#03050C] text-white"
                  }
                >
                  {r}
                </option>
              ))}
            </select>

            {[
              {
                id: "ALL",
                label: "All",
                activeCls: "neon-btn-gold",
                lightActive: "bg-amber-700 text-white border border-amber-800 shadow-sm",
              },
              {
                id: "ACTIVE",
                label: "🔥 Active",
                activeCls: "neon-btn-pink",
                lightActive: "bg-rose-700 text-white border border-rose-800 shadow-sm",
              },
              {
                id: "SHIELDED",
                label: "❄️ Shielded",
                activeCls: "neon-btn-cyan",
                lightActive: "bg-sky-700 text-white border border-sky-800 shadow-sm",
              },
              {
                id: "NEVER",
                label: "💤 Never",
                activeCls: "neon-btn-purple",
                lightActive: "bg-violet-700 text-white border border-violet-800 shadow-sm",
              },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={
                  isLight
                    ? `px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer transition ${statusFilter === pill.id
                      ? pill.lightActive
                      : "bg-stone-100 text-stone-700 border border-stone-200 hover:bg-stone-200/70"
                    }`
                    : `px-4 py-2 rounded-2xl text-xs font-black cursor-pointer ${statusFilter === pill.id ? pill.activeCls : "neon-btn-slate"
                    }`
                }
              >
                {pill.label}
              </button>
            ))}
          </div>
        </section>

        {/* =====================================================================
          4. MAIN USER STREAKS TABLE VAULT
      ===================================================================== */}
        <section
          className={
            isLight
              ? "rounded-3xl p-5 sm:p-6 space-y-4 bg-white border border-stone-200 shadow-[0_12px_36px_-14px_rgba(28,25,23,0.1)]"
              : "neon-table-vault rounded-3xl p-5 sm:p-6 space-y-4"
          }
        >
          {/* Clearly Visible Calm Single-Colour Cyan Waves Moving Through All User Tabs */}
          {!isLight && (
            <>
              <div className="neon-calm-single-orb" />
              <div className="neon-calm-single-orb-2" />
            </>
          )}

          {/* Table Header Bar with Enhanced Custom User Streaks Logo */}
          <div
            className={`relative z-10 flex flex-wrap items-center justify-between gap-3 pb-4 ${isLight
              ? "border-b border-stone-200"
              : "border-b border-white/15"
              }`}
          >
            <div className="flex items-center gap-3.5">
              {/* Enhanced Custom Neon Flame-Bolt Emblem Logo */}
              <div
                className={
                  isLight
                    ? "relative w-12 h-12 rounded-2xl bg-amber-50 border border-amber-300 shadow-sm flex items-center justify-center shrink-0 overflow-hidden"
                    : "relative w-12 h-12 rounded-2xl bg-[#040918] border-2 border-[#00F5FF] shadow-[0_0_22px_rgba(0,245,255,0.55),inset_0_0_14px_rgba(255,85,0,0.3)] flex items-center justify-center shrink-0 overflow-hidden"
                }
              >
                {!isLight && (
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(0,245,255,0.35),transparent_65%)]" />
                )}
                <svg
                  viewBox="0 0 48 48"
                  className="w-8 h-8 relative z-10 overflow-visible"
                >
                  <defs>
                    <linearGradient id="userStreaksFlame" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={isLight ? "#FDE68A" : "#FFF7B2"} />
                      <stop offset="45%" stopColor={isLight ? "#EA580C" : "#FF7A00"} />
                      <stop offset="100%" stopColor={isLight ? "#BE123C" : "#FF007F"} />
                    </linearGradient>
                    <linearGradient id="userStreaksBolt" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="100%" stopColor={isLight ? "#FEF08A" : "#00F5FF"} />
                    </linearGradient>
                  </defs>
                  {/* Outer Orbital Ring */}
                  <circle
                    cx="24"
                    cy="24"
                    r="20"
                    fill="none"
                    stroke={isLight ? "#D97706" : "#00F5FF"}
                    strokeWidth="1.4"
                    strokeDasharray="6 4"
                    opacity="0.75"
                  />
                  {/* Sculpted Outer Flame */}
                  <path
                    d="M24 6 C24 6, 35 16, 35 26.5 C35 33.4, 30.1 39, 24 39 C17.9 39, 13 33.4, 13 26.5 C13 21.8, 15.8 17.5, 18.2 14.5 C18.2 14.5, 17.6 19.2, 20.4 20.2 C19.8 14.2, 24 6, 24 6 Z"
                    fill="url(#userStreaksFlame)"
                    style={
                      isLight
                        ? undefined
                        : {
                          filter: "drop-shadow(0 0 7px rgba(255, 85, 0, 0.9))",
                        }
                    }
                  />
                  {/* Crisp Inner Streak Bolt */}
                  <polygon
                    points="25.8,16 19.8,26 24.4,26 22.4,35 28.8,24 24.2,24"
                    fill="url(#userStreaksBolt)"
                    style={
                      isLight
                        ? undefined
                        : {
                          filter: "drop-shadow(0 0 5px rgba(0, 245, 255, 0.95))",
                        }
                    }
                  />
                </svg>
              </div>

              <div>
                <h2
                  className={
                    isLight
                      ? "text-xl font-black text-stone-900 tracking-tight"
                      : "text-xl font-black text-white neon-text-white tracking-tight"
                  }
                >
                  User Streaks
                </h2>
                <p
                  className={
                    isLight
                      ? "text-xs text-stone-600 font-bold"
                      : "text-xs text-[#A5F3FC] font-bold"
                  }
                >
                  Showing {filteredUsers.length} of {mergedUsers.length} learners
                </p>
              </div>
            </div>

            <span
              className={
                isLight
                  ? "px-4 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900"
                  : "px-4 py-1.5 rounded-full bg-black/70 border border-[#00F5FF]/60 shadow-[0_0_16px_rgba(0,245,255,0.28)] text-[11px] font-black text-[#7DF9FF] backdrop-blur-md"
              }
            >
              {isAdmin
                ? "Click “Manage” on any learner tab to adjust streaks or grant Cryo-Freezes"
                : "Cohort Streak Standings (Read-Only View)"}
            </span>
          </div>

          {/* Aligned Columns + Horizontal User Tabs */}
          <div className="relative z-10 overflow-x-auto">
            <div className="min-w-[860px] space-y-3">
              {/* Column Header Strip */}
              <div
                className={
                  isLight
                    ? "grid grid-cols-12 items-center gap-3 px-5 py-3 rounded-2xl bg-[#F6F1E9] border border-stone-200 text-[10.5px] font-black uppercase tracking-[0.18em] text-stone-600"
                    : "grid grid-cols-12 items-center gap-3 px-5 py-3 rounded-2xl bg-black/75 border border-white/20 backdrop-blur-md text-[10.5px] font-black uppercase tracking-[0.18em] text-[#00F5FF] neon-text-cyan"
                }
              >
                <div className="col-span-3">LEARNER</div>
                <div className="col-span-2">ROLE</div>
                <div className="col-span-2">CURRENT STREAK</div>
                <div className="col-span-1 text-center">LONGEST</div>
                <div className="col-span-1 text-center">LEARNED</div>
                <div className="col-span-1 text-center">FREEZES</div>
                <div className="col-span-1 text-center">LAST ACTIVE</div>
                <div className="col-span-1 text-right">{isAdmin ? "ACTION" : "RANK"}</div>
              </div>

              {/* Separate User Tabs (Botanical Mineral Pastels in Light Mode / Electric Neon in Dark Mode) */}
              {filteredUsers.map((u, idx) => {
                const neonThemes = [
                  { tab: "neon-user-tab-cyan", btn: "neon-btn-cyan" },
                  { tab: "neon-user-tab-pink", btn: "neon-btn-pink" },
                  { tab: "neon-user-tab-purple", btn: "neon-btn-purple" },
                  { tab: "neon-user-tab-green", btn: "neon-btn-emerald" },
                  { tab: "neon-user-tab-gold", btn: "neon-btn-gold" },
                ];
                const lightThemes = [
                  {
                    tab: "bg-[#DCF0E4] hover:bg-[#CBE8D7] border-[1.5px] border-emerald-300 hover:border-emerald-600 shadow-xs hover:shadow-[0_8px_18px_rgba(16,185,129,0.18)] hover:-translate-y-0.5",
                    btn: "bg-emerald-700 hover:bg-emerald-800 text-white border border-emerald-800 shadow-xs",
                  },
                  {
                    tab: "bg-[#F9E0C7] hover:bg-[#F5D0AD] border-[1.5px] border-amber-300 hover:border-amber-600 shadow-xs hover:shadow-[0_8px_18px_rgba(217,119,6,0.18)] hover:-translate-y-0.5",
                    btn: "bg-amber-700 hover:bg-amber-800 text-white border border-amber-800 shadow-xs",
                  },
                  {
                    tab: "bg-[#D3E9FA] hover:bg-[#C1DFFA] border-[1.5px] border-sky-300 hover:border-sky-600 shadow-xs hover:shadow-[0_8px_18px_rgba(2,132,199,0.18)] hover:-translate-y-0.5",
                    btn: "bg-sky-700 hover:bg-sky-800 text-white border border-sky-800 shadow-xs",
                  },
                  {
                    tab: "bg-[#E4D8FA] hover:bg-[#D5C4F7] border-[1.5px] border-violet-300 hover:border-violet-600 shadow-xs hover:shadow-[0_8px_18px_rgba(124,58,237,0.18)] hover:-translate-y-0.5",
                    btn: "bg-violet-700 hover:bg-violet-800 text-white border border-violet-800 shadow-xs",
                  },
                  {
                    tab: "bg-[#F9D2DD] hover:bg-[#F6BECA] border-[1.5px] border-rose-300 hover:border-rose-600 shadow-xs hover:shadow-[0_8px_18px_rgba(225,29,72,0.18)] hover:-translate-y-0.5",
                    btn: "bg-rose-700 hover:bg-rose-800 text-white border border-rose-800 shadow-xs",
                  },
                ];
                const theme = (isLight ? lightThemes : neonThemes)[
                  idx % neonThemes.length
                ];
                const isBurning = u.current_streak > 0;
                const filledPips = Math.min(5, u.current_streak);

                return (
                  <div
                    key={u.id}
                    onClick={() => {
                      if (isAdmin) setManagedUserId(u.id);
                    }}
                    style={
                      isLight
                        ? undefined
                        : { animationDelay: `${(idx % 5) * -0.65}s` }
                    }
                    className={`cursor-pointer group rounded-2xl px-5 py-3.5 grid grid-cols-12 items-center gap-3 select-none transition-all duration-200 ${theme.tab}`}
                  >
                    {/* COL 1 (col-span-3): NAME ONLY (NO AVATAR / NO EMAIL) */}
                    <div className="col-span-3 min-w-0 flex items-center gap-2.5">
                      {isBurning && (
                        <span
                          className={
                            isLight
                              ? "w-2.5 h-2.5 rounded-full bg-orange-600 shrink-0"
                              : "w-2.5 h-2.5 rounded-full bg-[#FF5500] shadow-[0_0_12px_#FF5500,0_0_20px_#FF007F] animate-pulse shrink-0"
                          }
                        />
                      )}
                      <span
                        className={
                          isLight
                            ? "text-[15px] font-black tracking-tight text-stone-900 group-hover:text-amber-800 transition truncate"
                            : "text-[15px] font-black tracking-wide text-white neon-text-white group-hover:text-[#00F5FF] transition truncate"
                        }
                      >
                        {u.name}
                      </span>
                    </div>

                    {/* COL 2 (col-span-2): ROLE PILL */}
                    <div className="col-span-2 min-w-0">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[11px] font-black border truncate max-w-full ${getRoleBadgeStyle(
                          u.role,
                          isLight
                        )}`}
                      >
                        {u.role}
                      </span>
                    </div>

                    {/* COL 3 (col-span-2): CURRENT STREAK + 5 ENERGY PIPS */}
                    <div className="col-span-2 flex items-center gap-2.5">
                      <span
                        className={`text-sm font-black inline-flex items-center gap-1.5 ${isLight
                          ? isBurning
                            ? "text-amber-800"
                            : "text-stone-500"
                          : isBurning
                            ? "text-[#FFE600] neon-text-flame"
                            : "text-slate-300"
                          }`}
                      >
                        <Flame
                          className={`w-4 h-4 ${isLight
                            ? isBurning
                              ? "text-orange-600"
                              : "text-stone-400"
                            : isBurning
                              ? "text-[#FF5500] drop-shadow-[0_0_10px_#FF5500]"
                              : "text-slate-500"
                            }`}
                        />
                        <span>{u.current_streak} days</span>
                      </span>

                      <div className="hidden xl:flex items-center gap-1">
                        {[0, 1, 2, 3, 4].map((pip) => (
                          <span
                            key={pip}
                            className={`w-2 h-2 rounded-full transition ${isLight
                              ? pip < filledPips
                                ? "bg-amber-500"
                                : "bg-stone-300"
                              : pip < filledPips
                                ? "bg-[#FFE600] shadow-[0_0_10px_#FFE600,0_0_16px_#FF5500]"
                                : "bg-white/15"
                              }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* COL 4 (col-span-1): LONGEST STREAK */}
                    <div className="col-span-1 text-center">
                      <span
                        className={`text-xs font-black inline-flex items-center gap-1 ${isLight
                          ? u.longest_streak > 0
                            ? "text-amber-800"
                            : "text-stone-400"
                          : u.longest_streak > 0
                            ? "text-[#FFE600] neon-text-gold"
                            : "text-slate-400"
                          }`}
                      >
                        <Trophy
                          className={`w-3.5 h-3.5 ${isLight ? "text-amber-600" : "text-[#FFE600]"
                            }`}
                        />
                        <span>{u.longest_streak}d</span>
                      </span>
                    </div>

                    {/* COL 5 (col-span-1): LEARNING DAYS */}
                    <div className="col-span-1 text-center">
                      <span
                        className={
                          isLight
                            ? "text-sm font-black text-stone-900"
                            : "text-sm font-black text-white neon-text-white"
                        }
                      >
                        {u.learning_days}
                      </span>
                    </div>

                    {/* COL 6 (col-span-1): CRYO-FREEZES PILL */}
                    <div className="col-span-1 flex justify-center">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-black inline-flex items-center gap-1 border ${isLight
                          ? u.freezes > 0
                            ? "bg-sky-100 text-sky-900 border-sky-300"
                            : "bg-stone-100 text-stone-500 border-stone-200"
                          : u.freezes > 0
                            ? "bg-[#00F5FF]/15 text-[#7DF9FF] border-[#00F5FF] shadow-[0_0_14px_rgba(0,245,255,0.6)]"
                            : "bg-black/60 text-slate-400 border-white/15"
                          }`}
                      >
                        <Snowflake className="w-3 h-3" />
                        <span>{u.freezes}</span>
                      </span>
                    </div>

                    {/* COL 7 (col-span-1): LAST ACTIVE PILL */}
                    <div className="col-span-1 flex justify-center">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-black border whitespace-nowrap ${isLight
                          ? u.last_active &&
                            String(u.last_active).toLowerCase() !== "never"
                            ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                            : "bg-stone-100 text-stone-500 border-stone-200"
                          : u.last_active &&
                            String(u.last_active).toLowerCase() !== "never"
                            ? "bg-[#00FF9D]/15 text-[#7AFFCA] border-[#00FF9D] shadow-[0_0_14px_rgba(0,255,157,0.5)]"
                            : "bg-black/60 text-slate-400 border-white/15"
                          }`}
                      >
                        {formatLastActive(u.last_active)}
                      </span>
                    </div>

                    {/* COL 8 (col-span-1): MANAGE BUTTON (ADMIN ONLY) OR RANK */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="col-span-1 flex justify-end"
                    >
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => setManagedUserId(u.id)}
                          className={`px-4 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition ${theme.btn}`}
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </button>
                      ) : (
                        <span
                          className={
                            isLight
                              ? "px-3 py-1 rounded-xl text-xs font-black bg-stone-100 border border-stone-200 text-stone-700"
                              : "px-3 py-1 rounded-xl text-xs font-black bg-black/50 border border-white/15 text-cyan-200"
                          }
                        >
                          #{idx + 1}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =====================================================================
          5. MANAGE STREAK MODAL (ADMIN ONLY)
      ===================================================================== */}
        {isAdmin && (
          <ManageStreakModal
            user={activeManagedUser}
            onClose={() => setManagedUserId(null)}
            onAdjustFreeze={handleAdjustFreeze}
            onAdjustStreak={handleAdjustStreak}
            onSendPersonalNudge={(u) =>
              showToast(`🔥 Sent streak encouragement nudge to ${u.name}!`)
            }
            saving={saving}
            isLight={isLight}
          />
        )}
      </div>
    </MainLayout>
  );
}
