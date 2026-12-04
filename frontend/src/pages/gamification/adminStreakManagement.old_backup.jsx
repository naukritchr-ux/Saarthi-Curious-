/* eslint-disable no-unused-vars, react-hooks/set-state-in-effect */
import React, { useEffect, useMemo, useState } from "react";
import MainLayout from "../../layout/mainLayout";
import {
  Users,
  Flame,
  Trophy,
  Snowflake,
  RefreshCw,
  Search,
  X,
  Award,
  Shield,
  Briefcase,
  Crown,
  ChevronDown,
  Zap,
} from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const ROLE_NAMES = {
  1: "Master Admin",
  2: "Admin",
  3: "Team Leader",
  4: "Franchise Partner",
  5: "Franchise Employee",
  6: "Franchise Developer",
  7: "Head Office Staff",
};

const ROLE_ICONS = {
  1: Crown,
  2: Shield,
  3: Users,
  4: Briefcase,
  5: Briefcase,
  6: Briefcase,
  7: Users,
};

const AdminStreakManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [activeTab, setActiveTab] = useState("all"); // "all" | "active" | "shielded" | "never"

  const [selectedUser, setSelectedUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [lastSynced, setLastSynced] = useState(() =>
    new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    })
  );

  const fetchStreaks = async () => {
    try {
      setLoading(true);
      setError("");

      const token =
        localStorage.getItem("access_token") || localStorage.getItem("token");

      const response = await fetch(`${API_BASE_URL}/streaks/admin`, {
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : {},
      });

      if (!response.ok) {
        throw new Error("Failed to fetch streak data");
      }

      const data = await response.json();
      setUsers(Array.isArray(data) ? data : []);
      setLastSynced(
        new Date().toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    } catch (err) {
      console.error("Error fetching admin streaks:", err);
      setError("Unable to load streak data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStreaks();
  }, []);

  const getRoleName = (roleId) => {
    return ROLE_NAMES[roleId] || `Role ${roleId}`;
  };

  const statistics = useMemo(() => {
    const totalUsers = users.length;
    const activeStreaks = users.filter(
      (user) => Number(user.current_streak || 0) > 0
    ).length;

    const longestStreak =
      users.length > 0
        ? Math.max(...users.map((user) => Number(user.longest_streak || 0)))
        : 0;

    const totalFreezes = users.reduce(
      (total, user) => total + Number(user.freezes || 0),
      0
    );

    // Find pacesetter (highest active streak user, fallback to highest longest streak)
    let pacesetterUser = null;
    let maxCurrent = -1;
    users.forEach((u) => {
      const cur = Number(u.current_streak || 0);
      if (cur > maxCurrent && cur > 0) {
        maxCurrent = cur;
        pacesetterUser = u;
      }
    });

    if (!pacesetterUser && users.length > 0) {
      let maxLong = -1;
      users.forEach((u) => {
        const l = Number(u.longest_streak || 0);
        if (l > maxLong) {
          maxLong = l;
          pacesetterUser = u;
        }
      });
    }

    // Role breakdown
    const roleCounts = {};
    users.forEach((u) => {
      const rId = u.role_id || 1;
      roleCounts[rId] = (roleCounts[rId] || 0) + 1;
    });

    const roleBreakdown = [1, 4, 3, 2]
      .filter((rId) => roleCounts[rId] !== undefined || totalUsers > 0)
      .map((rId) => {
        const count = roleCounts[rId] || 0;
        const pct = totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0;
        return {
          roleId: rId,
          name: ROLE_NAMES[rId] || `Role ${rId}`,
          count,
          pct,
        };
      });

    return {
      totalUsers,
      activeStreaks,
      longestStreak,
      totalFreezes,
      pacesetterName: pacesetterUser?.name || "None",
      roleBreakdown,
      activeHabitRatePct:
        totalUsers > 0 ? Math.round((activeStreaks / totalUsers) * 100) : 0,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const search = searchTerm.toLowerCase().trim();

      const matchesSearch =
        !search ||
        (user.name || "").toLowerCase().includes(search) ||
        (user.email || "").toLowerCase().includes(search);

      const matchesRole =
        selectedRole === "all" || String(user.role_id) === String(selectedRole);

      const cur = Number(user.current_streak || 0);
      const frz = Number(user.freezes || 0);
      const days = Number(user.total_learning_days || 0);

      let matchesTab = true;
      if (activeTab === "active") {
        matchesTab = cur > 0;
      } else if (activeTab === "shielded") {
        matchesTab = frz > 0;
      } else if (activeTab === "never") {
        matchesTab = cur === 0 && days === 0;
      }

      return matchesSearch && matchesRole && matchesTab;
    });
  }, [users, searchTerm, selectedRole, activeTab]);

  const formatDate = (dateValue) => {
    if (!dateValue) return "Never";
    try {
      const date = new Date(dateValue);
      if (Number.isNaN(date.getTime())) return "Never";
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "Never";
    }
  };

  const handleAddFreeze = async (userId) => {
    try {
      setActionLoading(true);
      const token =
        localStorage.getItem("access_token") || localStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/streaks/user/${userId}/freeze`,
        {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to add freeze");
      }

      await fetchStreaks();
      // Update selected user modal data
      setSelectedUser((prev) =>
        prev && prev.user_id === userId
          ? { ...prev, freezes: Number(prev.freezes || 0) + 1 }
          : prev
      );
    } catch (err) {
      console.error("Error adding freeze:", err);
      alert(err.message || "Failed to add freeze");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveFreeze = async (userId) => {
    try {
      setActionLoading(true);
      const token =
        localStorage.getItem("access_token") || localStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/streaks/user/${userId}/freeze/remove`,
        {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to remove freeze");
      }

      await fetchStreaks();
      setSelectedUser((prev) =>
        prev && prev.user_id === userId
          ? { ...prev, freezes: Math.max(0, Number(prev.freezes || 0) - 1) }
          : prev
      );
    } catch (err) {
      console.error("Error removing freeze:", err);
      alert(err.message || "Failed to remove freeze");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="min-h-screen bg-[#0C0A1D] text-[#F3F0FF] p-4 md:p-6 lg:p-8 space-y-6 select-none font-sans">
        {/* ================================================================== */}
        {/* TOP HERO BANNER: Streak Management + 3D Calendar/Chart Artwork     */}
        {/* ================================================================== */}
        <header className="relative overflow-hidden rounded-3xl p-6 md:p-8 border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.65),inset_0_1.5px_2px_rgba(255,255,255,0.45)] bg-gradient-to-r from-[#2B2353] via-[#1F1A3F] to-[#16122F]">
          {/* Subtle Ambient Radial Backlights */}
          <div className="pointer-events-none absolute -top-24 -left-20 w-96 h-96 bg-purple-600/25 rounded-full blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 right-1/4 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl" />
          <div className="pointer-events-none absolute top-0 right-0 w-[500px] h-full bg-gradient-to-l from-purple-500/20 via-amber-500/10 to-transparent" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Left: Titles & Status */}
            <div className="max-w-2xl">
              <div className="flex items-center gap-3.5 mb-3 flex-wrap">
                {/* Slanted Chrome Badge */}
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-6 bg-gradient-to-b from-white via-slate-300 to-slate-500 rounded-sm -skew-x-12 shadow-sm" />
                  <span className="w-1.5 h-6 bg-gradient-to-b from-white via-slate-300 to-slate-500 rounded-sm -skew-x-12 shadow-sm" />
                </div>

                <span className="text-xs font-black tracking-[0.16em] uppercase text-[#D5CEF5] drop-shadow-sm">
                  Admin Panel • Habit &amp; Cryo Telemetry
                </span>

                {/* Live Synced Capsule */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#0F3528]/80 text-[#6EE7B7] border border-[#34D399]/40 shadow-inner">
                  <span className="w-2 h-2 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399] animate-pulse" />
                  <span>Live Synced {lastSynced}</span>
                </div>
              </div>

              <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
                Streak Management
              </h1>
              <p className="mt-2 text-sm md:text-base text-[#BFB7E5] max-w-xl font-medium leading-relaxed">
                Monitor and manage learning streaks, active habit loops, and Cryo-Freeze shields across all users.
              </p>
            </div>

            {/* Right: 3D Artwork Illustration & Executive Gold Refresh Button */}
            <div className="flex items-center justify-between lg:justify-end gap-6 shrink-0">
              {/* 3D Calendar + Flame + Ascending Step Chart Graphic */}
              <div className="relative hidden sm:flex items-center justify-center w-72 h-28 pointer-events-none select-none">
                {/* Flowing Golden Ribbon Swoosh */}
                <svg
                  className="absolute inset-0 w-full h-full overflow-visible"
                  viewBox="0 0 280 110"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="goldRibbonGrad" x1="0%" y1="50%" x2="100%" y2="50%">
                      <stop offset="0%" stopColor="#C98A12" stopOpacity="0" />
                      <stop offset="35%" stopColor="#F5B041" stopOpacity="0.85" />
                      <stop offset="70%" stopColor="#FFE58F" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#D97706" stopOpacity="0.4" />
                    </linearGradient>
                    <filter id="ribbonGlow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>
                  <path
                    d="M 10 90 C 80 85, 120 40, 180 55 C 230 68, 260 30, 275 20"
                    stroke="url(#goldRibbonGrad)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    filter="url(#ribbonGlow)"
                  />
                  <path
                    d="M 10 90 C 80 85, 120 40, 180 55 C 230 68, 260 30, 275 20"
                    stroke="#FFF4CC"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    opacity="0.9"
                  />
                </svg>

                {/* 3D Flame */}
                <div className="absolute left-6 bottom-3 drop-shadow-[0_8px_16px_rgba(245,158,11,0.7)] animate-bounce duration-1000">
                  <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
                    <path
                      d="M22 2C22 2 28 9 28 16C28 19.3 26 22 26 22C26 22 30 18 30 14C34 18 36 24 36 28C36 35.7 29.7 42 22 42C14.3 42 8 35.7 8 28C8 20 16 12 16 12C16 12 16 17 18 19C18 19 22 13 22 2Z"
                      fill="url(#flameGrad)"
                    />
                    <path
                      d="M22 16C22 16 25 21 25 25C25 27 24 29 24 29C24 29 27 26 27 23C29 26 30 30 30 32C30 36.4 26.4 40 22 40C17.6 40 14 36.4 14 32C14 26.5 19 21.5 19 21.5C19 21.5 19 24.5 20 26C20 26 22 22 22 16Z"
                      fill="url(#flameCore)"
                    />
                    <defs>
                      <linearGradient id="flameGrad" x1="22" y1="2" x2="22" y2="42" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#FDE047" />
                        <stop offset="0.45" stopColor="#F97316" />
                        <stop offset="1" stopColor="#DC2626" />
                      </linearGradient>
                      <linearGradient id="flameCore" x1="22" y1="16" x2="22" y2="40" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#FEF08A" />
                        <stop offset="0.6" stopColor="#F59E0B" />
                        <stop offset="1" stopColor="#EA580C" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                {/* 3D Purple Calendar Box */}
                <div className="absolute left-20 bottom-2 w-20 h-22 rounded-2xl bg-gradient-to-b from-[#63519E] to-[#362768] p-1.5 shadow-[0_12px_24px_rgba(0,0,0,0.65),inset_0_1.5px_2px_rgba(255,255,255,0.6)] border border-[#8C76DF]/50">
                  {/* Calendar Top Metallic Rings */}
                  <div className="flex justify-around -mt-3.5 mb-1">
                    <span className="w-2.5 h-3.5 rounded-full bg-gradient-to-b from-white to-slate-400 border border-slate-600 shadow-sm" />
                    <span className="w-2.5 h-3.5 rounded-full bg-gradient-to-b from-white to-slate-400 border border-slate-600 shadow-sm" />
                    <span className="w-2.5 h-3.5 rounded-full bg-gradient-to-b from-white to-slate-400 border border-slate-600 shadow-sm" />
                  </div>
                  {/* Calendar Grid Sheet */}
                  <div className="w-full h-full bg-white/10 rounded-xl p-1.5 flex flex-col gap-1 border border-white/20 backdrop-blur-sm">
                    <div className="flex justify-between gap-1">
                      <span className="w-3.5 h-3 bg-white/70 rounded-xs" />
                      <span className="w-3.5 h-3 bg-white/70 rounded-xs" />
                      <span className="w-3.5 h-3 bg-white/70 rounded-xs" />
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="w-3.5 h-3 bg-white/70 rounded-xs" />
                      <span className="w-3.5 h-3 bg-white/70 rounded-xs" />
                      <span className="w-3.5 h-3 bg-emerald-400 rounded-xs shadow-[0_0_4px_#34D399]" />
                    </div>
                  </div>
                </div>

                {/* 3D Step Growth Bars & Upward Arrow */}
                <div className="absolute right-4 bottom-3 flex items-end gap-1.5">
                  <div className="w-3 h-6 rounded-t-md bg-gradient-to-t from-[#493189] to-[#8C6CEE] border-t border-white/60 shadow-md" />
                  <div className="w-3 h-10 rounded-t-md bg-gradient-to-t from-[#493189] to-[#9F7DFE] border-t border-white/60 shadow-md" />
                  <div className="w-3 h-14 rounded-t-md bg-gradient-to-t from-[#493189] to-[#BA9DFF] border-t border-white/60 shadow-md" />
                  {/* Upward Laser Arrow */}
                  <div className="absolute -top-3 right-0 drop-shadow-[0_0_8px_rgba(255,255,255,0.9)] text-white text-lg font-black">
                    ↗
                  </div>
                </div>
              </div>

              {/* 3D Executive Gold Refresh Button */}
              <button
                type="button"
                onClick={fetchStreaks}
                disabled={loading}
                className="gold-metallic-btn px-6 py-3.5 rounded-2xl flex items-center gap-2.5 text-sm font-black transition-all transform active:scale-95 disabled:opacity-60 cursor-pointer shadow-[0_8px_20px_rgba(245,176,65,0.45)]"
                title="Refresh Streak Telemetry"
              >
                <RefreshCw
                  size={18}
                  className={`stroke-[2.5] ${loading ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </header>

        {/* Error Alert if any */}
        {error && (
          <div className="rounded-2xl p-4 bg-red-950/80 border border-red-500/50 text-red-200 text-sm flex items-center justify-between shadow-lg">
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              className="text-red-400 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* ================================================================== */}
        {/* KPI CARDS SECTION: 4 Metric Cards (Left) + Cohort Role Card (Right) */}
        {/* ================================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: 4 Metric Cards in 2x2 Grid */}
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Card 1: TOTAL USERS */}
            <div className="metallic-card-base card-metallic-purple p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3.5 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#7C5BE2] to-[#40268E] flex items-center justify-center text-white border border-[#CBB6FF]/50 shadow-[0_4px_12px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.6)]">
                    <Users size={22} className="drop-shadow-sm" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#C4BBEE]">
                      Total Users
                    </span>
                    <h3 className="text-3xl font-black text-white leading-none mt-1 drop-shadow-sm">
                      {statistics.totalUsers}
                    </h3>
                  </div>
                </div>

                {/* Progress Track */}
                <div className="metallic-progress-track my-3">
                  <div
                    className="metallic-progress-fill bg-gradient-to-r from-purple-500 via-purple-400 to-indigo-300"
                    style={{ width: "100%" }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-[#AFA6DE] font-semibold">
                  Synced Organization Roster
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("all");
                    setSelectedRole("all");
                  }}
                  className="purple-metallic-btn text-[11px] px-3 py-1 rounded-full text-white cursor-pointer hover:brightness-110 active:scale-95"
                >
                  Filter &rarr;
                </button>
              </div>
            </div>

            {/* Card 2: ACTIVE STREAKS */}
            <div className="metallic-card-base card-metallic-gold p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3.5 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#92400E] flex items-center justify-center text-[#FFF2C2] border border-[#FDE68A]/60 shadow-[0_4px_12px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.7)]">
                    <Flame size={24} className="drop-shadow-sm fill-amber-300" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#FCD34D]">
                      Active Streaks
                    </span>
                    <h3 className="text-3xl font-black text-white leading-none mt-1 drop-shadow-sm">
                      {statistics.activeStreaks}
                    </h3>
                  </div>
                </div>

                {/* Progress Track */}
                <div className="metallic-progress-track my-3">
                  <div
                    className="metallic-progress-fill bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500"
                    style={{
                      width: `${
                        statistics.totalUsers > 0
                          ? Math.min(
                              100,
                              Math.max(
                                8,
                                (statistics.activeStreaks / statistics.totalUsers) * 100
                              )
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-[#FDE68A]/80 font-semibold truncate max-w-[170px]" title={statistics.pacesetterName}>
                  Pacesetter: {statistics.pacesetterName}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("active")}
                  className="purple-metallic-btn text-[11px] px-3 py-1 rounded-full text-white cursor-pointer hover:brightness-110 active:scale-95"
                >
                  Filter &rarr;
                </button>
              </div>
            </div>

            {/* Card 3: LONGEST STREAK */}
            <div className="metallic-card-base card-metallic-gold p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3.5 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#EAB308] to-[#854D0E] flex items-center justify-center text-[#FFFBEB] border border-[#FEF08A]/60 shadow-[0_4px_12px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.7)]">
                    <Trophy size={22} className="drop-shadow-sm" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#FDE047]">
                      Longest Streak
                    </span>
                    <h3 className="text-3xl font-black text-[#FEF08A] leading-none mt-1 drop-shadow-sm">
                      {statistics.longestStreak} Days
                    </h3>
                  </div>
                </div>

                {/* Progress Track */}
                <div className="metallic-progress-track my-3">
                  <div
                    className="metallic-progress-fill bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500"
                    style={{ width: "100%" }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-[#FDE68A]/80 font-semibold">
                  All-Time Cohort Record
                </span>
              </div>
            </div>

            {/* Card 4: TOTAL FREEZES */}
            <div className="metallic-card-base card-metallic-cyan p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3.5 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#0369A1] flex items-center justify-center text-white border border-[#BAE6FD]/60 shadow-[0_4px_12px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.7)]">
                    <Snowflake size={22} className="drop-shadow-sm" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#BAE6FD]">
                      Total Freezes
                    </span>
                    <h3 className="text-3xl font-black text-white leading-none mt-1 drop-shadow-sm">
                      {statistics.totalFreezes}
                    </h3>
                  </div>
                </div>

                {/* Progress Track */}
                <div className="metallic-progress-track my-3">
                  <div
                    className="metallic-progress-fill bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          12,
                          (statistics.totalFreezes /
                            Math.max(1, statistics.totalUsers * 2)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-[#BAE6FD]/80 font-semibold">
                  Cryo-Protection Shields
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("shielded")}
                  className="purple-metallic-btn text-[11px] px-3 py-1 rounded-full text-white cursor-pointer hover:brightness-110 active:scale-95"
                >
                  Filter &rarr;
                </button>
              </div>
            </div>
          </div>

          {/* Right: Cohort Role Distribution Card */}
          <div className="metallic-card-base card-metallic-purple p-5 flex flex-col justify-between">
            <div>
              {/* Header Badge */}
              <div className="flex items-center justify-between mb-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-[#8B5CF6]/40 to-[#6D28D9]/40 border border-[#C4B5FD]/40 text-[#E9D5FF] shadow-inner">
                  <Zap size={14} className="text-yellow-300 fill-yellow-300" />
                  <span>Cohort Role Distribution</span>
                </div>
                <span className="text-xs font-extrabold text-[#D8B4FE]">
                  {statistics.totalUsers} Users
                </span>
              </div>

              <h4 className="text-sm font-bold text-white mb-3">
                Streak Participation by Role
              </h4>

              {/* Role Progress Rows */}
              <div className="space-y-3">
                {statistics.roleBreakdown.map((roleItem) => {
                  const IconComp = ROLE_ICONS[roleItem.roleId] || Users;
                  return (
                    <div key={roleItem.roleId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <div className="flex items-center gap-2 text-[#E2D9F3]">
                          <IconComp size={14} className="text-purple-300" />
                          <span>{roleItem.name}</span>
                        </div>
                        <span className="text-white font-extrabold">
                          {roleItem.count} ({roleItem.pct}%)
                        </span>
                      </div>
                      <div className="metallic-progress-track h-2">
                        <div
                          className="metallic-progress-fill bg-gradient-to-r from-purple-400 via-indigo-400 to-cyan-400"
                          style={{
                            width: `${Math.min(100, Math.max(4, roleItem.pct))}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom: Active Habit Rate */}
            <div className="pt-4 border-t border-white/10 mt-4 flex items-center justify-between">
              <span className="text-xs text-[#C4BBEE] font-bold">
                Active Habit Rate:
              </span>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-gradient-to-r from-amber-500/25 to-yellow-500/25 border border-amber-400/50 text-[#FDE68A] shadow-[0_0_12px_rgba(245,158,11,0.35)]">
                <Flame size={14} className="text-amber-400 fill-amber-400" />
                <span>
                  {statistics.activeStreaks} of {statistics.totalUsers} Active ({statistics.activeHabitRatePct}%)
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================== */}
        {/* FILTER & SEARCH BAR: Search Input + Role Dropdown + Metallic Tabs  */}
        {/* ================================================================== */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Left: Search Capsule */}
          <div className="flex-1 relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-300/70"
            />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#14102C]/90 text-white placeholder-purple-300/50 border border-white/15 outline-none focus:border-purple-400 focus:shadow-[0_0_16px_rgba(168,85,247,0.35)] text-sm font-medium transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)]"
            />
          </div>

          {/* Center: Role Dropdown */}
          <div className="relative min-w-[200px]">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full appearance-none pl-4 pr-10 py-3 rounded-2xl bg-[#14102C]/90 text-white border border-white/15 outline-none focus:border-purple-400 text-sm font-bold cursor-pointer transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)]"
            >
              <option value="all" className="bg-[#1C173B] text-white">
                All Roles ({users.length})
              </option>
              <option value="1" className="bg-[#1C173B] text-white">
                Master Admin
              </option>
              <option value="2" className="bg-[#1C173B] text-white">
                Admin
              </option>
              <option value="3" className="bg-[#1C173B] text-white">
                Team Leader
              </option>
              <option value="4" className="bg-[#1C173B] text-white">
                Franchise Partner
              </option>
              <option value="5" className="bg-[#1C173B] text-white">
                Franchise Employee
              </option>
              <option value="6" className="bg-[#1C173B] text-white">
                Franchise Developer
              </option>
              <option value="7" className="bg-[#1C173B] text-white">
                Head Office Staff
              </option>
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-purple-300/70"
            />
          </div>

          {/* Right: Metallic Tabs Bar */}
          <div className="metallic-tab-bar shrink-0">
            {/* All Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`px-5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === "all"
                  ? "tab-metallic-gold"
                  : "tab-inactive-glass hover:text-white"
              }`}
            >
              All
            </button>

            {/* Active Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("active")}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "active"
                  ? "tab-metallic-rose"
                  : "tab-inactive-glass hover:text-white"
              }`}
            >
              <Flame
                size={14}
                className={
                  activeTab === "active"
                    ? "fill-white text-white"
                    : "fill-amber-400 text-amber-400"
                }
              />
              <span>Active</span>
            </button>

            {/* Shielded Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("shielded")}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "shielded"
                  ? "tab-metallic-cyan text-[#042F2E]"
                  : "tab-inactive-glass hover:text-white"
              }`}
            >
              <Snowflake
                size={14}
                className={
                  activeTab === "shielded" ? "text-[#042F2E]" : "text-cyan-400"
                }
              />
              <span>Shielded</span>
            </button>

            {/* Never Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("never")}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "never"
                  ? "tab-metallic-purple"
                  : "tab-inactive-glass hover:text-white"
              }`}
            >
              <span className="text-[11px] font-black tracking-tighter">ZZ</span>
              <span>Never</span>
            </button>
          </div>
        </div>

        {/* ================================================================== */}
        {/* USER STREAKS TABLE SECTION                                         */}
        {/* ================================================================== */}
        <section className="rounded-3xl border border-white/15 bg-gradient-to-b from-[#251E4A] via-[#1A1537] to-[#120E27] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.6),inset_0_1.5px_2px_rgba(255,255,255,0.35)]">
          {/* Table Header Row */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 md:p-6 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-amber-500 flex items-center justify-center text-white shadow-md border border-amber-300/40">
                <Award size={22} className="drop-shadow-sm" />
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-black text-white">
                  User Streaks
                </h2>
                <span className="text-xs text-[#B7AFDF] font-medium">
                  Showing {filteredUsers.length} of {users.length} users
                </span>
              </div>
            </div>

            {/* Informational Purple Satin Pill */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold bg-[#3E246A]/80 text-[#D8C7FF] border border-[#8B5CF6]/40 shadow-inner">
              Click &quot;Manage&quot; on any user row to adjust streaks or grant Cryo-Freezes
            </div>
          </div>

          {/* Table Content */}
          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3 text-purple-300">
              <RefreshCw size={28} className="animate-spin text-amber-400" />
              <p className="text-sm font-semibold">Loading telemetry data...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center gap-2 text-center text-purple-300/80 p-6">
              <span className="text-4xl">🔥</span>
              <h3 className="text-lg font-bold text-white">No users found</h3>
              <p className="text-xs text-[#A89FD6] max-w-sm">
                No users match your selected search query or active filter tab.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs md:text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-black/20 text-[#AFA6DE] uppercase text-[11px] font-black tracking-wider">
                    <th className="py-4 px-6">User</th>
                    <th className="py-4 px-4">Role</th>
                    <th className="py-4 px-4">Current Streak</th>
                    <th className="py-4 px-4">Longest Streak</th>
                    <th className="py-4 px-4 text-center">Learning Days</th>
                    <th className="py-4 px-4 text-center">Freezes</th>
                    <th className="py-4 px-4">Last Active</th>
                    <th className="py-4 px-6 text-center">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/[0.07]">
                  {filteredUsers.map((user) => {
                    const curStreak = Number(user.current_streak || 0);
                    const longStreak = Number(user.longest_streak || 0);
                    const freezes = Number(user.freezes || 0);
                    const learningDays = Number(user.total_learning_days || 0);
                    const initial = (user.name || "U").charAt(0).toUpperCase();

                    return (
                      <tr
                        key={user.user_id}
                        className="hover:bg-white/[0.04] transition-colors group"
                      >
                        {/* User Cell */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3.5">
                            {/* Golden Initial Squircle */}
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FDE68A] via-[#F5B041] to-[#B9770E] text-[#3A1900] flex items-center justify-center font-black text-base shadow-[0_2px_8px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.8)] border border-[#FFF8D6] shrink-0">
                              {initial}
                            </div>
                            <div className="truncate max-w-[200px]">
                              <strong className="block text-white font-extrabold text-sm truncate group-hover:text-amber-300 transition-colors">
                                {user.name || "Unknown User"}
                              </strong>
                              <span className="block text-xs text-[#A8A0CF] truncate font-medium">
                                {user.email || "No email"}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Role Cell */}
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#432A78]/80 text-[#D8C7FF] border border-[#7C4DFF]/40 shadow-sm whitespace-nowrap">
                            {getRoleName(user.role_id)}
                          </span>
                        </td>

                        {/* Current Streak */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Flame
                              size={16}
                              className={`drop-shadow-sm ${
                                curStreak > 0
                                  ? "text-orange-400 fill-orange-400"
                                  : "text-slate-500"
                              }`}
                            />
                            <span className="font-black text-white text-sm">
                              {curStreak} days
                            </span>

                            {/* Habit Progress Dots */}
                            <div className="flex items-center gap-1 ml-1.5">
                              {[1, 2, 3, 4, 5].map((dot) => (
                                <span
                                  key={dot}
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    curStreak >= dot
                                      ? "bg-amber-400 shadow-[0_0_6px_#F59E0B]"
                                      : "bg-purple-900/60 border border-white/15"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </td>

                        {/* Longest Streak */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-amber-300 font-bold text-sm">
                            <Trophy size={16} className="text-yellow-400" />
                            <span>{longStreak} days</span>
                          </div>
                        </td>

                        {/* Total Learning Days */}
                        <td className="py-4 px-4 text-center font-black text-white text-sm">
                          {learningDays}
                        </td>

                        {/* Freezes */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black text-[#38BDF8] bg-[#0C2A3D]/70 border border-[#38BDF8]/30">
                            <Snowflake size={14} className="text-[#38BDF8]" />
                            <span>{freezes}</span>
                          </div>
                        </td>

                        {/* Last Active */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold ${
                              user.last_activity_date
                                ? "bg-[#0E3A2E]/80 text-[#6EE7B7] border border-[#10B981]/40 shadow-sm"
                                : "bg-white/5 text-slate-400 border border-white/10"
                            }`}
                          >
                            {formatDate(user.last_activity_date)}
                          </span>
                        </td>

                        {/* Action */}
                        <td className="py-4 px-6 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(user)}
                            className="purple-metallic-btn text-xs px-5 py-2 rounded-xl text-white font-extrabold transition-all cursor-pointer hover:brightness-115 active:scale-95 shadow-[0_4px_12px_rgba(108,71,214,0.45)]"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ================================================================== */}
        {/* MANAGE STREAK MODAL (Metallic Skeuomorphic Glass Modal)             */}
        {/* ================================================================== */}
        {selectedUser && (
          <div
            className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4 transition-all"
            onClick={() => {
              if (!actionLoading) setSelectedUser(null);
            }}
          >
            <div
              className="relative w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#2B2355] via-[#1D173E] to-[#130F29] border border-white/20 shadow-[0_25px_60px_rgba(0,0,0,0.85),inset_0_1.5px_2px_rgba(255,255,255,0.5)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/[0.03]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white border border-purple-300/40 shadow-md">
                    <Award size={22} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white">
                      Manage Streak
                    </h3>
                    <p className="text-xs text-[#BFB6E8]">
                      {selectedUser.name} &bull; {selectedUser.email}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  disabled={actionLoading}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">
                {/* User Summary Pill */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-black/30 border border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FDE68A] via-[#F5B041] to-[#B9770E] text-[#3A1900] flex items-center justify-center font-black text-lg border border-[#FFF8D6] shadow-sm">
                      {(selectedUser.name || "U").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-white">
                        {selectedUser.name}
                      </h4>
                      <span className="text-xs text-[#A8A0CF]">
                        {selectedUser.email}
                      </span>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#432A78] text-[#D8C7FF] border border-[#7C4DFF]/40">
                    {getRoleName(selectedUser.role_id)}
                  </span>
                </div>

                {/* 4 Metric Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-2xl bg-black/25 border border-white/10 text-center">
                    <span className="text-[10px] uppercase font-black text-purple-300 block mb-1">
                      Current
                    </span>
                    <strong className="text-lg text-white font-black flex items-center justify-center gap-1">
                      <Flame size={16} className="text-orange-400 fill-orange-400" />
                      {Number(selectedUser.current_streak || 0)}
                    </strong>
                  </div>

                  <div className="p-3 rounded-2xl bg-black/25 border border-white/10 text-center">
                    <span className="text-[10px] uppercase font-black text-yellow-300 block mb-1">
                      Longest
                    </span>
                    <strong className="text-lg text-yellow-300 font-black flex items-center justify-center gap-1">
                      <Trophy size={16} className="text-yellow-400" />
                      {Number(selectedUser.longest_streak || 0)}
                    </strong>
                  </div>

                  <div className="p-3 rounded-2xl bg-black/25 border border-white/10 text-center">
                    <span className="text-[10px] uppercase font-black text-slate-300 block mb-1">
                      Learned
                    </span>
                    <strong className="text-lg text-white font-black">
                      {Number(selectedUser.total_learning_days || 0)}d
                    </strong>
                  </div>

                  <div className="p-3 rounded-2xl bg-black/25 border border-white/10 text-center">
                    <span className="text-[10px] uppercase font-black text-cyan-300 block mb-1">
                      Freezes
                    </span>
                    <strong className="text-lg text-cyan-300 font-black flex items-center justify-center gap-1">
                      <Snowflake size={16} className="text-cyan-400" />
                      {Number(selectedUser.freezes || 0)}
                    </strong>
                  </div>
                </div>

                {/* Last Active Info */}
                <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-black/20 border border-white/10 text-xs">
                  <span className="text-[#A8A0CF] font-bold">Last Activity Recorded:</span>
                  <span className="text-white font-extrabold">
                    {formatDate(selectedUser.last_activity_date)}
                  </span>
                </div>

                {/* Freeze Balance Actions */}
                <div className="space-y-3">
                  <label className="block text-xs font-black uppercase tracking-wider text-[#D8B4FE]">
                    Adjust Cryo-Shield Balance
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleAddFreeze(selectedUser.user_id)}
                      disabled={actionLoading}
                      className="tab-metallic-cyan py-3 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 active:scale-95 disabled:opacity-50"
                    >
                      <Snowflake size={16} />
                      <span>Add Freeze (+1)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveFreeze(selectedUser.user_id)}
                      disabled={actionLoading || Number(selectedUser.freezes || 0) <= 0}
                      className="tab-inactive-glass py-3 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer hover:border-white/40 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span>Remove Freeze (-1)</span>
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-[#A89FD6] leading-relaxed pt-2 border-t border-white/10">
                  Admins can manually adjust a user&apos;s Cryo-Freeze shield balance.
                  Active streaks automatically advance upon user daily logins and tasks.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default AdminStreakManagement;
