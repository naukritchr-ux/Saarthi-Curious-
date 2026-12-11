import { useState, useEffect, useMemo } from "react";
import MainLayout from "../../layout/mainLayout";
import NeonStatCard from "../../components/ui/NeonStatCard";
import ThemeToggleButton from "../../components/ui/ThemeToggleButton";
import EngagementChart from "../../components/charts/engagementChart";
import UserDistribution3D from "../../components/charts/UserDistribution3D";
import AiChatCard from "../../components/ai/AiChatCard";
import AdminQuickAccess from "./adminQuickAccess";
import TodayMeetingsWidget from "../../components/admin/TodayMeetingsWidget";
import {
  fetchAdminDashboard,
  DEFAULT_ADMIN_SNAPSHOT,
} from "../../services/dashboardService";
import AuditLogsModal from "./auditLogsModal";
import DashboardUsersModal from "../../components/admin/DashboardUsersModal";
import DashboardProgramsModal from "../../components/admin/DashboardProgramsModal";
import adminHeroLightImg from "../../assets/admin-hero-light.jpg";
import {
  UsersEmblem,
  LearnerEmblem,
  ProgramEmblem,
  CuroEmblem,
} from "../../components/ui/KpiIcons";

import {
  CalendarDays,
  Clock3,
  Eye,
  BarChart3,
  SlidersHorizontal,
} from "lucide-react";

function LightCompletionFunnel({ data }) {
  const total = data?.total ?? 0;
  const notStarted = data?.not_started ?? 0;
  const inProgress = data?.in_progress ?? 0;
  const completed = data?.completed ?? 0;

  const levels = [
    { label: "Enrolled", value: total, widthPct: 100, color: "#4F46E5" },
    { label: "Started", value: total - notStarted, widthPct: 82, color: "#0284C7" },
    { label: "In Progress", value: inProgress, widthPct: 62, color: "#059669" },
    { label: "Completed", value: completed, widthPct: 38, color: "#D97706" },
  ];

  const denom = levels[0].value || 1;
  const conversion = Math.round((levels[3].value / denom) * 100);

  return (
    <div className="h-full flex flex-col rounded-[22px] bg-gradient-to-br from-[#E7F8F1] via-[#EFFBF6] to-[#DCF2E8] border-2 border-[#6EE7B7] shadow-[0_8px_24px_-12px_rgba(5,150,105,0.22)] p-6">
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-[30px] h-[30px] rounded-[9px] bg-[#D1FAE5] border-[1.5px] border-[#34D399] grid place-items-center">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#047857"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
          </div>
          <div>
            <h3 className="text-[14px] font-bold text-[#0F172A] leading-tight">
              Learning Progress Funnel
            </h3>
            <p className="text-[10px] text-[#475569] mt-0.5">
              Enrollment → completion
            </p>
          </div>
        </div>
        <span className="text-[10px] text-[#065F46] bg-[#D1FAE5] border-[1.5px] border-[#34D399] rounded-full px-2.5 py-1 font-extrabold">
          Conversion
        </span>
      </div>

      <div className="flex-1 flex items-center justify-between gap-4 py-1.5">
        <div className="w-[115px] h-[145px] shrink-0 relative grid place-items-center">
          <svg
            width="115"
            height="145"
            viewBox="0 0 115 145"
            style={{
              filter: "drop-shadow(0 6px 10px rgba(79,70,229,0.15))",
              overflow: "visible",
            }}
          >
            <defs>
              <radialGradient id="funnelHoleL" cx="50%" cy="40%" r="55%">
                <stop offset="0%" stopColor="#C7D2FE" />
                <stop offset="75%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#4338CA" />
              </radialGradient>
              <linearGradient id="funnelTier1L" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#818CF8" />
                <stop offset="40%" stopColor="#4F46E5" />
                <stop offset="100%" stopColor="#4338CA" />
              </linearGradient>
              <linearGradient id="funnelTier2L" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="40%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#0369A1" />
              </linearGradient>
              <linearGradient id="funnelTier3L" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="40%" stopColor="#059669" />
                <stop offset="100%" stopColor="#047857" />
              </linearGradient>
              <linearGradient id="funnelTier4L" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FBBF24" />
                <stop offset="40%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>

            <ellipse
              cx="57"
              cy="138"
              rx="28"
              ry="7"
              fill="rgba(15,23,42,0.12)"
              filter="blur(6px)"
            />

            <path
              d="M 6 22 C 6 22, 18 54, 22 56 C 42 60, 72 60, 92 56 C 96 54, 108 22, 108 22 Z"
              fill="url(#funnelTier1L)"
            />
            <ellipse cx="57" cy="22" rx="51" ry="16" fill="url(#funnelTier1L)" />
            <ellipse
              cx="57"
              cy="22"
              rx="45"
              ry="12"
              fill="url(#funnelHoleL)"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1"
            />
            <path
              d="M 14 21 C 24 11, 90 11, 100 21"
              fill="none"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />

            <path
              d="M 21 54 C 21 54, 30 81, 33 83 C 48 87, 66 87, 81 83 C 84 81, 93 54, 93 54 C 77 58, 37 58, 21 54 Z"
              fill="url(#funnelTier2L)"
            />
            <path
              d="M 21 54 C 38 59, 76 59, 93 54"
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="1.4"
            />

            <path
              d="M 32 81 C 32 81, 40 105, 43 107 C 52 110, 62 110, 71 107 C 74 105, 82 81, 82 81 C 71 84, 43 84, 32 81 Z"
              fill="url(#funnelTier3L)"
            />
            <path
              d="M 32 81 C 44 85, 70 85, 82 81"
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="1.4"
            />

            <path
              d="M 42 105 C 42 105, 45 124, 47 127 C 51 133, 63 133, 67 127 C 69 124, 72 105, 72 105 C 65 107, 49 107, 42 105 Z"
              fill="url(#funnelTier4L)"
            />
            <path
              d="M 42 105 C 49 108, 65 108, 72 105"
              fill="none"
              stroke="rgba(255,255,255,0.6)"
              strokeWidth="1.4"
            />
            <ellipse cx="57" cy="127" rx="8" ry="3.5" fill="#fde047" opacity="0.95" />
          </svg>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-3.5">
          {levels.map((level) => {
            const pct = Math.max(
              0,
              Math.min(100, Math.round((level.value / denom) * 100))
            );
            return (
              <div key={level.label} className="flex items-center gap-2">
                <span
                  className="w-[9px] h-[9px] rounded-full shrink-0"
                  style={{ background: level.color }}
                />
                <span className="w-[72px] text-[11px] text-[#334155] font-semibold shrink-0">
                  {level.label}
                </span>
                <span className="w-[26px] text-right text-[14px] font-extrabold text-[#0F172A] tabular-nums shrink-0">
                  {level.value}
                </span>
                <div className="flex-1 h-4 rounded-full bg-white/90 border border-[#A7F3D0] overflow-hidden flex items-center">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(pct, 6)}%`,
                      background: level.color,
                    }}
                  />
                </div>
                <span className="w-[36px] text-right text-[11px] font-bold text-[#334155] tabular-nums shrink-0">
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-between items-center mt-3.5 pt-3 border-t border-[#A7F3D0] text-[11px]">
        <span className="text-[#475569]">Enrollment → graduation pipeline</span>
        <span className="text-[#065F46] font-extrabold">
          {conversion}% converted
        </span>
      </div>
    </div>
  );
}

function LightPulseGauge({ data }) {
  const active = data?.active_today ?? 0;
  const avgStreak = data?.average_streak ?? 0;
  const learnDays = data?.total_learning_days ?? 0;
  const totalLearners = 12;
  const pct = Math.min((active / totalLearners) * 100, 100);

  const radius = 70;
  const circumference = Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const tiles = [
    {
      icon: "💧",
      value: avgStreak,
      label: "Avg streak",
      lightBg: "#D1FAE5",
      lightBorder: "#34D399",
      lightInk: "#065F46",
    },
    {
      icon: "👥",
      value: active,
      label: "Online now",
      lightBg: "#DBEAFE",
      lightBorder: "#60A5FA",
      lightInk: "#1E40AF",
    },
    {
      icon: "📅",
      value: learnDays,
      label: "Learn days",
      lightBg: "#EDE9FE",
      lightBorder: "#A78BFA",
      lightInk: "#5B21B6",
    },
  ];

  return (
    <div className="h-full flex flex-col rounded-[22px] bg-gradient-to-br from-[#FDEFF4] via-[#FCF3F7] to-[#F7E5ED] border-2 border-[#FDA4AF] shadow-[0_8px_24px_-12px_rgba(225,29,72,0.2)] p-6">
      <div className="flex items-center gap-2.5 mb-3.5">
        <div className="w-9 h-9 rounded-xl bg-[#FFE4E6] border-[1.5px] border-[#FDA4AF] grid place-items-center">
          <span className="text-base">⚡</span>
        </div>
        <div>
          <h3 className="text-[14px] font-bold text-[#0F172A]">Today's Pulse</h3>
          <p className="text-[10px] text-[#475569] mt-0.5">
            Active learners right now
          </p>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="relative w-[210px] h-[120px]">
          <svg width="210" height="120" viewBox="0 0 210 120">
            <defs>
              <linearGradient id="pulse-arc-grad-light" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#059669" />
                <stop offset="50%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#4F46E5" />
              </linearGradient>
            </defs>

            <path
              d={`M 25 105 A ${radius} ${radius} 0 0 1 185 105`}
              fill="none"
              stroke="#E2D4DF"
              strokeWidth="20"
              strokeLinecap="round"
            />

            <path
              d={`M 25 105 A ${radius} ${radius} 0 0 1 185 105`}
              fill="none"
              stroke="url(#pulse-arc-grad-light)"
              strokeWidth="18"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 900ms ease" }}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-end pb-1.5">
            <p className="text-[38px] font-black text-[#0F172A] leading-none">
              {active}
            </p>
            <p className="text-[10px] text-[#475569] mt-1">
              of {totalLearners} active
            </p>
          </div>
        </div>

        <p className="text-[28px] font-black text-[#059669] mt-1.5">
          {Math.round(pct)}%
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 mt-3.5">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="rounded-[14px] py-3 px-1.5 text-center"
            style={{
              background: tile.lightBg,
              border: `1.5px solid ${tile.lightBorder}`,
            }}
          >
            <div className="text-[14px] mb-0.5">{tile.icon}</div>
            <p
              className="text-[17px] font-extrabold"
              style={{ color: tile.lightInk }}
            >
              {typeof tile.value === "number"
                ? tile.value.toLocaleString()
                : tile.value}
            </p>
            <p className="text-[9.5px] text-[#334155] font-semibold mt-0.5">
              {tile.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MasterAdminDashboardLight({
  onToggleTheme,
  isLight = true,
}) {
  const [dashboardData, setDashboardData] = useState(() => {
    try {
      const cached = localStorage.getItem("saarthi_admin_dashboard_cache");
      if (cached) return JSON.parse(cached);
    } catch {
      /* ignore cache read error */
    }
    return DEFAULT_ADMIN_SNAPSHOT;
  });
  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [usersModalMode, setUsersModalMode] = useState(null);
  const [showProgramsModal, setShowProgramsModal] = useState(false);
  const [tickerIndex, setTickerIndex] = useState(0);
  const [tickerVisible, setTickerVisible] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    document.documentElement.classList.remove("sc-dark-mode");
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const userId =
    localStorage.getItem("user_Id") || localStorage.getItem("user_id") || 1;
  const userRoleId = parseInt(localStorage.getItem("role_id") || "1", 10);
  const rawUserName =
    localStorage.getItem("user_name") ||
    localStorage.getItem("name") ||
    "L&D Lead";
  const userName =
    rawUserName === "Anuj Jadhav" || !rawUserName ? "L&D Lead" : rawUserName;
  const hasPermission = [1, 2].includes(userRoleId);

  useEffect(() => {
    if (!hasPermission) return;
    let mounted = true;
    fetchAdminDashboard(userId, userRoleId)
      .then((data) => {
        if (mounted && data) {
          setDashboardData(data);
          try {
            localStorage.setItem(
              "saarthi_admin_dashboard_cache",
              JSON.stringify(data)
            );
          } catch {
            /* ignore cache write error */
          }
        }
      })
      .catch((err) => {
        console.warn("Using resilient fallback snapshot:", err);
      });
    return () => {
      mounted = false;
    };
  }, [userId, userRoleId, hasPermission]);

  const activities = useMemo(
    () => (dashboardData || DEFAULT_ADMIN_SNAPSHOT)?.recent_activity || [],
    [dashboardData]
  );

  useEffect(() => {
    if (!activities || activities.length === 0) return;
    const id = setInterval(() => {
      setTickerVisible(false);
      setTimeout(() => {
        setTickerIndex((prev) => (prev + 1) % activities.length);
        setTickerVisible(true);
      }, 250);
    }, 3200);
    return () => clearInterval(id);
  }, [activities]);

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return "Unknown";
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now - time;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60)
      return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
    if (diffHours < 24)
      return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    return time.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };

  const getActionColor = (actionType) => {
    const lightMap = {
      user_created: "bg-emerald-500",
      user_updated: "bg-indigo-500",
      user_activated: "bg-emerald-500",
      user_deactivated: "bg-rose-500",
      user_deleted: "bg-rose-500",
      program_created: "bg-indigo-500",
      module_created: "bg-amber-500",
      module_updated: "bg-indigo-500",
      module_deleted: "bg-rose-500",
      role_permission_updated: "bg-sky-500",
    };
    return lightMap[actionType] || "bg-indigo-500";
  };

  if (!hasPermission) {
    return (
      <MainLayout
        dark={false}
        mainClassName="!bg-gradient-to-br !from-[#FBF5EA] !via-[#F3E9D8] !to-[#ECE0CB]"
      >
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="text-red-500 text-6xl mb-4">🚫</div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Access Denied
            </h2>
            <p className="text-slate-600">
              You don&apos;t have permission to access this dashboard
            </p>
          </div>
        </div>
      </MainLayout>
    );
  }

  const activeData = dashboardData || DEFAULT_ADMIN_SNAPSHOT;
  const { stat_cards, user_distribution, recent_activity, learning_activity } =
    activeData;
  const sc = stat_cards;
  const series = (key) =>
    (learning_activity || []).map((d) => Number(d[key]) || 0);

  const dedupUserDistribution = (raw) => {
    const map = new Map();
    (raw || []).forEach((item) => {
      const rawKey =
        item.display_name ||
        item.role_name ||
        (item.role_id ? `Role ${item.role_id}` : "User");
      const key =
        Number(item.role_id) === 5 || String(rawKey).trim().toLowerCase() === "franchise employee"
          ? "Learner"
          : rawKey;
      const count = Number(item.count ?? item.value ?? 0);
      if (map.has(key)) {
        map.get(key).count += count;
      } else {
        map.set(key, { ...item, count, display_name: key });
      }
    });
    return Array.from(map.values());
  };
  const userDistributionData = dedupUserDistribution(user_distribution?.by_role);

  const roleNames = {
    1: "Master Admin",
    2: "Admin",
    3: "Team Leader",
    4: "Franchise Partner",
    5: "Learner",
    6: "Franchise Developer",
    7: "Head Office Staff",
  };
  const roleName = roleNames[userRoleId] || "Admin";

  const aiContext = {
    adminName: userName,
    stats: {
      totalUsers: stat_cards?.total_users?.value ?? "—",
      activeLearners: stat_cards?.active_learners?.value ?? "—",
      totalPrograms: stat_cards?.programs?.value ?? "—",
      completed: stat_cards?.programs_completed_today?.value ?? "—",
      curos: activeData?.curo_overview?.total_curos ?? "—",
      inactive: "—",
    },
  };

  const programCompletion = activeData?.program_completion || {};
  const funnelData = {
    total: programCompletion.total ?? stat_cards?.total_users?.value ?? 0,
    not_started: programCompletion.not_started ?? 0,
    in_progress: programCompletion.in_progress ?? 0,
    completed: programCompletion.completed ?? 0,
  };

  return (
    <MainLayout
      dark={false}
      mainClassName="!bg-gradient-to-br !from-[#FBF5EA] !via-[#F3E9D8] !to-[#ECE0CB]"
    >
      <div style={{ colorScheme: "light" }} className="text-[#0F172A]">
        {/* ======================== HEADER HERO (LIGHT) ======================== */}
        <section
          className="relative rounded-[22px] overflow-hidden border-2 border-[#8DA2FB] shadow-[0_14px_34px_-12px_rgba(30,41,59,0.28)]"
          style={{
            backgroundImage: `url(${adminHeroLightImg})`,
            backgroundSize: "cover",
            backgroundPosition: "center 52%",
          }}
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#312E81] via-[#0284C7] to-[#059669] relative z-10" />
          <div
            className="p-6 sm:p-8 min-h-[250px] sm:min-h-[280px] flex flex-col justify-between gap-6 relative z-10"
            style={{
              background:
                "linear-gradient(100deg, rgba(9,13,26,0.66) 0%, rgba(9,13,26,0.34) 44%, rgba(9,13,26,0.04) 78%, rgba(9,13,26,0.10) 100%)",
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[10.5px] font-extrabold uppercase tracking-[0.2em] px-3 py-1 rounded-lg bg-[#1E1B4B]/90 text-white border border-[#818CF8]/70 shadow-sm backdrop-blur-xs">
                  {roleName} Observatory
                </span>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#D1FAE5]/95 text-[#065F46] border border-[#34D399] shadow-sm">
                  Platform Healthy
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <ThemeToggleButton
                  isLight={isLight}
                  onToggle={onToggleTheme}
                  lightLabel="Light Theme"
                  darkLabel="Dark Neon"
                  className="border-2 border-white/80 shadow-md"
                />
                <div className="rounded-2xl bg-slate-950/55 backdrop-blur-md border border-white/25 px-4 py-2.5 text-right shadow-md">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-200 flex items-center justify-end gap-1">
                    <CalendarDays className="w-3 h-3 text-sky-300" />
                    <span>Today</span>
                  </p>
                  <p className="text-sm font-bold text-white mt-0.5">
                    {currentTime.toLocaleDateString("en-IN", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                  <p className="text-[11px] font-mono text-sky-300 font-semibold flex items-center justify-end gap-1 mt-0.5">
                    <Clock3 className="w-3 h-3" />
                    <span>
                      {currentTime.toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pt-4">
              <div className="max-w-xl">
                <h1
                  className="text-3xl sm:text-4xl font-black tracking-tight text-white"
                  style={{ textShadow: "0 2px 14px rgba(0,0,0,0.55)" }}
                >
                  Good{" "}
                  {currentTime.getHours() < 12
                    ? "Morning"
                    : currentTime.getHours() < 17
                    ? "Afternoon"
                    : "Evening"}
                  , <span className="text-[#BAE6FD]">{userName}</span> 👋
                </h1>
                <p
                  className="text-sm text-slate-100 mt-2 leading-relaxed max-w-lg"
                  style={{ textShadow: "0 1px 10px rgba(0,0,0,0.65)" }}
                >
                  Welcome back to{" "}
                  <strong className="text-white">Saarthi Curious</strong>.
                  Monitor platform performance, oversee learner progression, and
                  coordinate your teams from one workspace.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 shrink-0">
                <div className="px-3.5 py-2 rounded-xl bg-slate-950/55 backdrop-blur-md border border-white/25 text-xs shadow-md">
                  <span className="text-slate-200 block text-[10px] font-bold uppercase">
                    Completed Today
                  </span>
                  <span className="font-black text-white font-mono text-base">
                    {sc?.programs_completed_today?.value ?? 0}
                  </span>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-emerald-950/65 backdrop-blur-md border border-emerald-300/50 text-xs shadow-md">
                  <span className="text-emerald-200 block text-[10px] font-bold uppercase">
                    Conversion
                  </span>
                  <span className="font-black text-emerald-300 font-mono text-base">
                    {Math.round(
                      ((funnelData.completed || 0) /
                        Math.max(funnelData.total || 1, 1)) *
                        100
                    )}
                    %
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ======================== 4 KPI STAT CARDS ======================== */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-8">
          <NeonStatCard
            index={0}
            title="Total Users"
            value={sc?.total_users?.value ?? 0}
            delta="+12%"
            spark={series("logins")}
            color="#a78bfa"
            icon={UsersEmblem}
            isLight
            hint="Click to view all users"
            onClick={() => setUsersModalMode("total")}
          />
          <NeonStatCard
            index={1}
            title="Active Learners"
            value={sc?.active_learners?.value ?? 0}
            delta="+8%"
            spark={series("videos")}
            color="#14b8a6"
            icon={LearnerEmblem}
            isLight
            hint="Click to view active learners"
            onClick={() => setUsersModalMode("active")}
          />
          <NeonStatCard
            index={2}
            title="Total Programs"
            value={sc?.programs?.value ?? 0}
            delta="+0%"
            spark={series("retention")}
            color="#3b82f6"
            icon={ProgramEmblem}
            isLight
            hint="Click to view programs"
            onClick={() => setShowProgramsModal(true)}
          />
          <NeonStatCard
            index={3}
            title="Total Curos in Circulation"
            value={sc?.total_curos_in_circulation?.value ?? 0}
            delta="+15%"
            spark={series("quizzes")}
            color="#f59e0b"
            icon={CuroEmblem}
            isLight
          />
        </div>

        {/* ======================== ANALYTICS ROW ======================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-8">
          <div className="lg:col-span-8">
            <div className="rounded-[22px] bg-gradient-to-br from-[#ECF4FF] via-[#F2F7FF] to-[#E2EEFE] border-2 border-[#7DD3FC] shadow-[0_8px_24px_-12px_rgba(2,132,199,0.22)] p-5 h-full flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base lg:text-lg font-bold flex items-center gap-2 text-[#0F172A]">
                    <BarChart3 size={20} className="text-[#0284C7]" />
                    Platform Activity Overview
                  </h3>
                  <p className="text-[11px] mt-0.5 text-[#475569]">
                    Multi-channel learner engagement trends
                  </p>
                </div>
                <span className="text-[10.5px] font-extrabold px-3 py-1 rounded-full bg-[#D8ECFF] text-[#0369A1] border border-[#7DD3FC]">
                  Last 7 Days
                </span>
              </div>
              <div className="h-72 w-full rounded-xl overflow-hidden pt-2">
                <EngagementChart data={learning_activity} isLight />
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            <AiChatCard context={aiContext} isLight />
          </div>
        </div>

        {/* ======================== FUNNEL + PULSE + DISTRIBUTION ======================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-8">
          <div className="lg:col-span-4">
            <LightCompletionFunnel data={funnelData} />
          </div>
          <div className="lg:col-span-4">
            <LightPulseGauge
              data={{
                active_today:
                  activeData?.curos_analytics?.active_today ??
                  activeData?.today_glance?.active_today ??
                  activeData?.today_glance?.active_now ??
                  stat_cards?.active_learners?.value ??
                  0,
                average_streak:
                  activeData?.curos_analytics?.average_streak ??
                  activeData?.today_glance?.avg_streak ??
                  0,
                total_learning_days:
                  activeData?.curos_analytics?.total_learning_days ??
                  activeData?.curos_analytics?.learning_days ??
                  activeData?.today_glance?.total_learning_days ??
                  0,
              }}
            />
          </div>
          <div className="lg:col-span-4">
            <UserDistribution3D data={userDistributionData} isLight />
          </div>
        </div>

        {/* ======================== CONTROLS & ACTIVITY ROW ======================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-8">
          <div className="lg:col-span-5">
            <div className="rounded-[22px] bg-gradient-to-br from-[#EAEEFC] via-[#F1F4FD] to-[#E1E7F9] border-2 border-[#93C5FD] shadow-[0_8px_24px_-12px_rgba(37,99,235,0.2)] p-5 h-full flex flex-col">
              <h3 className="text-base lg:text-lg font-bold mb-4 flex items-center gap-2 text-[#0F172A]">
                <SlidersHorizontal size={18} className="text-amber-600" />
                Quick Access (Admin Controls)
              </h3>
              <AdminQuickAccess isLight />
            </div>
          </div>

          <div className="lg:col-span-3">
            <TodayMeetingsWidget adminId={57} isLight />
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-[22px] p-5 bg-gradient-to-br from-[#EDE4FF] via-[#F4EEFF] to-[#DDCFFE] border-2 border-[#A78BFA] shadow-[0_12px_28px_-10px_rgba(109,40,217,0.26)] flex flex-col h-full min-h-[400px]">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base lg:text-lg font-bold text-[#0F172A]">
                    Recent Activity
                  </h3>
                  <button
                    onClick={() => setShowAuditLogs(true)}
                    className="px-3 py-1.5 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] text-white border border-[#4C1D95] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition shadow-sm"
                  >
                    <Eye size={14} />
                    View All Logs
                  </button>
                </div>

                <div className="space-y-3 pt-1">
                  {recent_activity && recent_activity.length > 0 ? (
                    recent_activity.slice(0, 5).map((act, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between gap-3 text-xs py-1.5 border-b border-[#C4B5FD]/80 last:border-b-0"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              act.color || getActionColor(act.action_type)
                            }`}
                          />
                          <span className="truncate font-medium text-[#1E293B]">
                            {act.action ||
                              act.message ||
                              "User activity recorded"}
                          </span>
                        </div>
                        <span className="text-[10px] shrink-0 font-medium text-[#475569]">
                          {act.time ||
                            formatRelativeTime(act.timestamp || act.created_at)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs py-4 text-center text-[#475569]">
                      No recent activity recorded
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-auto pt-3.5 border-t border-[#C4B5FD]/90 flex items-center gap-2.5 min-h-[30px]">
                <span className="relative inline-flex w-2 h-2 shrink-0">
                  <span className="relative w-2 h-2 rounded-full bg-[#10B981]" />
                </span>
                <p
                  className="text-[11px] text-[#334155] whitespace-nowrap overflow-hidden text-ellipsis flex-1 min-w-0 transition-opacity duration-200"
                  style={{ opacity: tickerVisible ? 1 : 0 }}
                >
                  {(activities?.[tickerIndex] ?? activities?.[0])?.message ||
                    (activities?.[tickerIndex] ?? activities?.[0])?.action ||
                    "User activity recorded"}
                  {((activities?.[tickerIndex] ?? activities?.[0])?.user ||
                    (activities?.[tickerIndex] ?? activities?.[0])
                      ?.user_name) && (
                    <span className="text-[#475569]">
                      {" "}
                      —{" "}
                      {(activities?.[tickerIndex] ?? activities?.[0])?.user ||
                        (activities?.[tickerIndex] ?? activities?.[0])
                          ?.user_name}
                    </span>
                  )}
                </p>
                <span className="text-[9.5px] text-[#4C1D95] bg-white/90 border border-[#A78BFA] rounded-full px-2 py-0.5 font-bold shrink-0">
                  {tickerIndex + 1}/{activities?.length ?? 0}
                </span>
              </div>
            </div>
          </div>

          <AuditLogsModal
            isOpen={showAuditLogs}
            onClose={() => setShowAuditLogs(false)}
          />
          <DashboardUsersModal
            isOpen={Boolean(usersModalMode)}
            mode={usersModalMode || "total"}
            onModeChange={setUsersModalMode}
            onClose={() => setUsersModalMode(null)}
            isLight
          />
          <DashboardProgramsModal
            isOpen={showProgramsModal}
            onClose={() => setShowProgramsModal(false)}
            isLight
          />
        </div>

        <div className="mb-8" />
      </div>
    </MainLayout>
  );
}
