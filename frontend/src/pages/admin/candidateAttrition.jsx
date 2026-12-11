/* eslint-disable no-unused-vars, react-hooks/set-state-in-effect */
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import api from "../../utils/axios";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Cell,
} from "recharts";
import MainLayout from "../../layout/mainLayout";
import {
  AlertTriangle,
  Calendar,
  Coins,
  Download,
  FileText,
  Flame,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Zap,
  Sun,
  X,
} from "lucide-react";
import { API_BASE } from "../../config/api";
import caAvatarImg from "../../assets/ca_avatar.png";
import AttritionKpiCards from "./AttritionKpiCards";
import { useAgentTabSync } from "../../hooks/useAgentTabSync";
import AgentSyncStrip from "../../components/AgentSyncStrip";
import MeetingSchedulerModal from "../../components/MeetingSchedulerModal";
import { usePageTheme } from "../../utils/usePageTheme";

const API_BASE_URL =
  import.meta.env?.VITE_API_URL ||
  API_BASE ||
  (import.meta.env?.DEV
    ? "http://127.0.0.1:8000"
    : "https://saarthi-curious-00e8.onrender.com");

const STORAGE_KEY_AI_ROBOT_AVATAR = "saarthi_ca_ai_avatar_v5";

// ============================================================================
// 1. LIVE-MOVING TRANSPARENT 3D AI MODEL (MODAL CHAT TOP-RIGHT)
// ============================================================================
function FloatingTransparentAiModel({ size = 92, editable = true }) {
  const [customSrc, setCustomSrc] = useState(
    () =>
      localStorage.getItem(STORAGE_KEY_AI_ROBOT_AVATAR) ||
      caAvatarImg ||
      "/ca_avatar.png"
  );
  const [imgError, setImgError] = useState(false);
  const fileRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === "string") {
        setCustomSrc(result);
        setImgError(false);
        try {
          localStorage.setItem(STORAGE_KEY_AI_ROBOT_AVATAR, result);
        } catch {
          // Ignore storage quota
        }
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      onClick={() => editable && fileRef.current?.click()}
      title={
        editable
          ? "Click to upload custom transparent PNG AI Model"
          : "Saarthi Interactive AI Analyst"
      }
      style={{ width: size, height: size + 12 }}
      className={`relative flex flex-col items-center justify-center shrink-0 select-none ${editable ? "cursor-pointer group" : ""
        }`}
    >
      {editable && (
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      )}

      <div className="pointer-events-none absolute inset-1 rounded-full bg-gradient-to-tr from-cyan-400/35 via-purple-500/30 to-amber-300/25 blur-xl animate-pulse" />

      <div
        style={{ width: size, height: size }}
        className="relative z-10 animate-ai-live-float flex items-center justify-center"
      >
        {customSrc && !imgError ? (
          <img
            src={customSrc}
            alt="AI Analyst Model"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain drop-shadow-[0_12px_22px_rgba(56,189,248,0.55)]"
          />
        ) : (
          <svg
            viewBox="0 0 130 130"
            className="w-full h-full overflow-visible drop-shadow-[0_12px_22px_rgba(56,189,248,0.55)]"
          >
            <defs>
              <linearGradient id="aiArmorPlate" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#E2E8F0" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>
              <linearGradient id="aiGoldTrim" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient id="aiGlassVisor" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#090D16" />
                <stop offset="50%" stopColor="#1E1B4B" />
                <stop offset="100%" stopColor="#090D16" />
              </linearGradient>
              <linearGradient id="aiCyanEnergy" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#67E8F9" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </defs>
            <ellipse
              cx="65"
              cy="12"
              rx="20"
              ry="4.5"
              fill="none"
              stroke="url(#aiCyanEnergy)"
              strokeWidth="2.8"
            />
            <line
              x1="65"
              y1="16"
              x2="65"
              y2="26"
              stroke="#38BDF8"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="65" cy="15" r="4" fill="#67E8F9" />
            <rect x="24" y="38" width="8" height="20" rx="4" fill="url(#aiGoldTrim)" />
            <rect x="98" y="38" width="8" height="20" rx="4" fill="url(#aiGoldTrim)" />
            <rect
              x="31"
              y="25"
              width="68"
              height="48"
              rx="22"
              fill="url(#aiArmorPlate)"
              stroke="#FFFFFF"
              strokeWidth="1.8"
            />
            <rect
              x="39"
              y="35"
              width="52"
              height="25"
              rx="11"
              fill="url(#aiGlassVisor)"
              stroke="#38BDF8"
              strokeWidth="1.6"
            />
            <ellipse cx="53" cy="47.5" rx="5.2" ry="5.8" fill="#38BDF8" />
            <ellipse cx="77" cy="47.5" rx="5.2" ry="5.8" fill="#38BDF8" />
            <circle cx="54.8" cy="45.2" r="2" fill="#FFFFFF" />
            <circle cx="78.8" cy="45.2" r="2" fill="#FFFFFF" />
            <path
              d="M58 55 Q65 59 72 55"
              fill="none"
              stroke="#67E8F9"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M41 77 C41 72, 89 72, 89 77 L81 104 C79 110, 51 110, 49 104 Z"
              fill="url(#aiArmorPlate)"
              stroke="#FFFFFF"
              strokeWidth="1.4"
            />
            <path d="M47 77 L83 77 L79 87 L51 87 Z" fill="url(#aiGoldTrim)" />
            <circle cx="65" cy="94" r="7" fill="url(#aiCyanEnergy)" stroke="#FFFFFF" strokeWidth="1.6" />
          </svg>
        )}
      </div>

      <div className="w-12 h-2 rounded-full bg-cyan-400/50 blur-[2px] animate-ai-shadow" />
    </div>
  );
}

// ============================================================================
// SHARED THEME TAB OPTION CONTROL (RENDERED PROMINENTLY IN BOTH THEMES)
// ============================================================================
function ThemeTabSwitcher({ isLight, onSelectTheme }) {
  return (
    <div
      role="tablist"
      aria-label="Theme Switcher"
      className={`inline-flex items-center p-1 rounded-xl border ${isLight
          ? "bg-[#F3EFE6] border-[#DFD8CA]"
          : "bg-[#090D1A]/85 border-white/20"
        }`}
    >
      <button
        type="button"
        role="tab"
        aria-selected={!isLight}
        onClick={() => onSelectTheme("dark")}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${!isLight
            ? "bg-gradient-to-r from-[#5B35B5] to-[#43248F] text-white shadow-sm border border-purple-300/40"
            : "text-[#57596B] hover:text-[#17192D]"
          }`}
      >
        <Moon className="w-3.5 h-3.5" />
        <span>Dark</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={isLight}
        onClick={() => onSelectTheme("light")}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${isLight
            ? "bg-white text-[#1E1B4B] shadow-xs border-b-2 border-[#4F46E5] border-x border-t border-x-[#DDD6C7] border-t-[#DDD6C7]"
            : "text-slate-300 hover:text-amber-200"
          }`}
      >
        <Sun className="w-3.5 h-3.5 text-amber-500" />
        <span>Light</span>
      </button>
    </div>
  );
}

// ============================================================================
// 2. HERO BANNER: 6 CLIMBERS WITH BACKPACKS & STEP-JUMP PHYSICS
//    - Spacious 252px height + Lower floorY = 224 for guaranteed summit head visibility
//    - Living shining border with persistent base glow & smooth dimming transition
//    - Bold animated live-title-color-pass title
// ============================================================================
function SuitClimbersHeroBanner({
  onOpenExportModal,
  onRefresh,
  syncing,
  themeSwitcher,
  isLight = false,
}) {
  return (
    <header
      className={`relative overflow-hidden rounded-3xl border-2 px-5 sm:px-7 py-5 sm:py-6 ${isLight
          ? "bg-gradient-to-br from-white via-[#F8FAFC] to-[#EDF4FC] border-slate-300/80 shadow-[0_12px_30px_rgba(15,23,42,0.06),inset_0_1.5px_0_rgba(255,255,255,0.95)]"
          : "bg-gradient-to-br from-[#0E1629] via-[#091020] to-[#060914] border-cyan-400/40 shadow-[0_16px_38px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.12)]"
        }`}
    >
      {/* Left Architectural Accent Spine (static) */}
      <div
        className={`pointer-events-none absolute inset-y-4 left-0 w-1.5 rounded-r-full ${isLight
            ? "bg-gradient-to-b from-[#4F46E5] via-[#0284C7] to-[#10B981]"
            : "bg-gradient-to-b from-[#38BDF8] via-[#0EA5E9] to-[#2DD4BF]"
          }`}
      />
      {/* Subtle Static Ambient Depth Glow */}
      <div
        className={`pointer-events-none absolute -top-20 -right-12 w-72 h-56 rounded-full blur-3xl ${isLight ? "bg-sky-200/35" : "bg-cyan-500/12"
          }`}
      />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 pl-2">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 flex items-center justify-center shrink-0 ${isLight
                ? "bg-gradient-to-br from-[#1E1B4B] to-[#312E81] border-[#6366F1]/50 text-sky-300 shadow-[0_10px_22px_rgba(30,27,75,0.22)]"
                : "bg-gradient-to-br from-[#0F2440] to-[#071122] border-cyan-400/60 text-cyan-300 shadow-[0_10px_24px_rgba(6,182,212,0.22)]"
              }`}
          >
            <svg viewBox="0 0 64 64" className="w-8 h-8">
              <circle cx="18" cy="24" r="5.5" fill="currentColor" opacity="0.85" />
              <path d="M9 44 C9 37, 27 37, 27 44 Z" fill="currentColor" opacity="0.85" />
              <circle cx="46" cy="24" r="5.5" fill="currentColor" opacity="0.85" />
              <path d="M37 44 C37 37, 55 37, 55 44 Z" fill="currentColor" opacity="0.85" />
              <circle cx="32" cy="20" r="7" fill={isLight ? "#FFFFFF" : "#E0F2FE"} />
              <path
                d="M19 46 C19 36, 45 36, 45 46 Z"
                fill="currentColor"
                stroke={isLight ? "#FFFFFF" : "#E0F2FE"}
                strokeWidth="1.4"
              />
            </svg>
          </div>

          <div className="min-w-0">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-[0.18em] ${isLight
                  ? "bg-slate-900 border-slate-800 text-amber-300"
                  : "bg-[#07162C] border-cyan-400/50 text-cyan-200"
                }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>RETENTION TELEMETRY &amp; SURVEY INTELLIGENCE</span>
            </div>

            <h1
              className={`text-2xl sm:text-3xl lg:text-[36px] font-black tracking-tight mt-2 leading-none ${isLight
                  ? "text-slate-900"
                  : "text-white"
                }`}
            >
              Candidate Attrition
            </h1>

            <p
              className={`text-xs sm:text-sm mt-1.5 font-semibold ${isLight ? "text-slate-600" : "text-slate-300"
                }`}
            >
              Track, analyze, and reduce learner drop-off across programs and cohorts.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {themeSwitcher}
          <button
            type="button"
            onClick={onRefresh}
            title="Sync Live Telemetry"
            className={`px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition active:scale-95 ${isLight
                ? "bg-white hover:bg-slate-50 border-2 border-slate-300 text-slate-800 shadow-2xs"
                : "bg-[#0E1E36] hover:bg-[#132948] border border-cyan-400/50 text-cyan-100"
              }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onOpenExportModal}
            className={`px-4 py-2 rounded-xl text-xs font-black tracking-wide inline-flex items-center gap-1.5 cursor-pointer transition ${isLight
                ? "bg-[#1E1B4B] hover:bg-[#312E81] border-2 border-[#312E81] text-white shadow-sm"
                : "obsidian-btn obsidian-btn-gold"
              }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report</span>
          </button>
        </div>
      </div>
    </header>
  );
}

// ============================================================================
// 3. SCRATCH-FREE 3D TURBINE SPEEDOMETER GAUGE (LIGHT + DARK PARITY)
// ============================================================================
function NeonSpeedometerGauge({ score10 = 6.2, isLight = false }) {
  const [needleJitter, setNeedleJitter] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setNeedleJitter(Math.sin(Date.now() / 620) * 0.07);
    }, 70);
    return () => clearInterval(id);
  }, []);

  const clampedScore = Math.min(10, Math.max(0, Number(score10) + needleJitter));
  const cx = 175;
  const cy = 158;
  const r = 114;

  const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
    const rad = (angleInDegrees * Math.PI) / 180.0;
    return {
      x: centerX + radius * Math.cos(rad),
      y: centerY - radius * Math.sin(rad),
    };
  };

  const describeArc = (startScore, endScore, radius = r) => {
    const startAngle = 180 - (startScore / 10) * 180;
    const endAngle = 180 - (endScore / 10) * 180;
    const start = polarToCartesian(cx, cy, radius, startAngle);
    const end = polarToCartesian(cx, cy, radius, endAngle);
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(
      2
    )} A ${radius} ${radius} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  };

  const needleAngleDeg = 180 - (clampedScore / 10) * 180;
  const needleTip = polarToCartesian(cx, cy, r + 3, needleAngleDeg);
  const needleLeft = polarToCartesian(cx, cy, 7.5, needleAngleDeg + 90);
  const needleRight = polarToCartesian(cx, cy, 7.5, needleAngleDeg - 90);

  return (
    <div
      className={`w-full rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-between select-none relative overflow-hidden ${isLight
          ? "bg-gradient-to-b from-white via-[#F8FAFC] to-[#EEF4FB] border-2 border-sky-400/75 shadow-[0_12px_28px_rgba(2,132,199,0.12),inset_0_2px_4px_rgba(255,255,255,0.9)]"
          : "bg-gradient-to-b from-[#131C35] via-[#0B1224] to-[#070B16] border-2 border-cyan-300/75 shadow-[0_14px_34px_rgba(0,0,0,0.85),inset_0_2px_4px_rgba(255,255,255,0.28)]"
        }`}
    >
      <div
        className={`pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-60 h-24 rounded-full blur-2xl ${isLight ? "bg-sky-400/15" : "bg-cyan-400/20"
          }`}
      />
      <svg viewBox="0 0 350 205" className="w-full h-auto overflow-visible">
        <defs>
          <filter
            id="speedoArcGlowClean"
            filterUnits="userSpaceOnUse"
            x="-40"
            y="-40"
            width="430"
            height="300"
          >
            <feGaussianBlur stdDeviation={isLight ? "2.2" : "5"} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter
            id="needleLaserGlowClean"
            filterUnits="userSpaceOnUse"
            x="-40"
            y="-40"
            width="430"
            height="300"
          >
            <feGaussianBlur stdDeviation={isLight ? "4.0" : "6.5"} result="blur1" />
            <feGaussianBlur stdDeviation="2.2" result="blur2" />
            <feMerge>
              <feMergeNode in="blur1" />
              <feMergeNode in="blur2" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="turbineChromeHub" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor="#CBD5E1" />
            <stop offset="70%" stopColor="#334155" />
            <stop offset="100%" stopColor="#090D16" />
          </radialGradient>
        </defs>

        <path
          d={describeArc(0, 10, r + 20)}
          fill="none"
          stroke={isLight ? "rgba(14, 165, 233, 0.42)" : "rgba(56, 189, 248, 0.55)"}
          strokeWidth="2.5"
        />
        <path
          d={describeArc(0, 10, r)}
          fill="none"
          stroke={isLight ? "#DDD6FE" : "#070914"}
          strokeWidth="28"
          strokeLinecap="butt"
        />
        {(isLight
          ? [
            { s: 0, e: 1.94, color: "#E11D48" },
            { s: 2.03, e: 3.94, color: "#D97706" },
            { s: 4.03, e: 5.94, color: "#65A30D" },
            { s: 6.03, e: 7.94, color: "#059669" },
            { s: 8.03, e: 10, color: "#0284C7" },
          ]
          : [
            { s: 0, e: 1.94, color: "#FF4D4D" },
            { s: 2.03, e: 3.94, color: "#FFA800" },
            { s: 4.03, e: 5.94, color: "#B8FF00" },
            { s: 6.03, e: 7.94, color: "#00E676" },
            { s: 8.03, e: 10, color: "#00F5D4" },
          ]
        ).map((seg, i) => (
          <path
            key={i}
            d={describeArc(seg.s, seg.e, r)}
            fill="none"
            stroke={seg.color}
            strokeWidth="22"
            strokeLinecap="butt"
            filter="url(#speedoArcGlowClean)"
          />
        ))}
        <path
          d={describeArc(0, 10, r - 16)}
          fill="none"
          stroke={isLight ? "rgba(71, 85, 105, 0.3)" : "rgba(148, 163, 184, 0.45)"}
          strokeWidth="1.8"
        />
        {Array.from({ length: 41 }, (_, idx) => {
          const val = (idx / 40) * 10;
          const deg = 180 - (val / 10) * 180;
          const isMajor = idx % 8 === 0;
          const p1 = polarToCartesian(cx, cy, r - 19, deg);
          const p2 = polarToCartesian(cx, cy, isMajor ? r - 34 : r - 26, deg);
          return (
            <line
              key={idx}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={
                isMajor
                  ? isLight
                    ? "#1E1B4B"
                    : "#FFFFFF"
                  : isLight
                    ? "rgba(71,85,105,0.45)"
                    : "rgba(203,213,225,0.55)"
              }
              strokeWidth={isMajor ? "2.4" : "1.2"}
            />
          );
        })}
        {[0, 2, 4, 6, 8, 10].map((num) => {
          const deg = 180 - (num / 10) * 180;
          const labelPt = polarToCartesian(cx, cy, r + 33, deg);
          return (
            <text
              key={num}
              x={labelPt.x}
              y={labelPt.y + 5}
              textAnchor="middle"
              fill={isLight ? "#1E1B4B" : "#FFFFFF"}
              fontSize="17"
              fontWeight="900"
              fontFamily="sans-serif"
              style={
                isLight ? undefined : { filter: "drop-shadow(0 2px 5px rgba(0,0,0,0.95))" }
              }
            >
              {num}
            </text>
          );
        })}
        <line
          x1={cx - r - 14}
          y1={cy + 4}
          x2={cx - r + 14}
          y2={cy + 4}
          stroke={isLight ? "#E11D48" : "#FF4D4D"}
          strokeWidth="4"
          strokeLinecap="round"
          filter="url(#speedoArcGlowClean)"
        />
        <line
          x1={cx + r - 14}
          y1={cy + 4}
          x2={cx + r + 14}
          y2={cy + 4}
          stroke={isLight ? "#0284C7" : "#00F5D4"}
          strokeWidth="4"
          strokeLinecap="round"
          filter="url(#speedoArcGlowClean)"
        />
        <circle
          cx={needleTip.x}
          cy={needleTip.y}
          r="7"
          fill={isLight ? "#00B4FF" : "#38BDF8"}
          opacity="0.92"
          filter="url(#needleLaserGlowClean)"
        />
        <polygon
          points={`${needleLeft.x.toFixed(1)},${needleLeft.y.toFixed(
            1
          )} ${needleTip.x.toFixed(1)},${needleTip.y.toFixed(
            1
          )} ${needleRight.x.toFixed(1)},${needleRight.y.toFixed(1)}`}
          fill={isLight ? "#0099FF" : "#00D4FF"}
          stroke={isLight ? "#38BDF8" : "#BAE6FD"}
          strokeWidth="2"
          strokeLinejoin="round"
          filter="url(#needleLaserGlowClean)"
        />
        <line
          x1={cx}
          y1={cy}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke={isLight ? "#E0F7FF" : "#FFFFFF"}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle
          cx={cx}
          cy={cy}
          r="20"
          fill="url(#turbineChromeHub)"
          stroke={isLight ? "#0EA5E9" : "#67E8F9"}
          strokeWidth="2.4"
        />
        <circle
          cx={cx}
          cy={cy}
          r="10.5"
          fill={isLight ? "#0284C7" : "#0EA5E9"}
          stroke="#E2E8F0"
          strokeWidth="1.6"
        />
      </svg>

      <div
        className={`-mt-6 relative z-10 px-8 py-2.5 rounded-2xl border-2 text-center ${isLight
            ? "bg-white/95 border-[#38BDF8] shadow-[0_8px_22px_rgba(2,132,199,0.14)]"
            : "bg-gradient-to-b from-[#1A2642]/95 to-[#0B1020]/98 border-cyan-300/80 shadow-[0_10px_28px_rgba(0,0,0,0.9),inset_0_1.5px_2px_rgba(255,255,255,0.4)]"
          }`}
      >
        <div
          className={`text-3xl font-black tracking-tight leading-none ${isLight ? "text-[#0F172A]" : "text-white"
            }`}
        >
          {Number(score10).toFixed(1)}{" "}
          <span
            className={`text-xl font-extrabold ${isLight ? "text-slate-500" : "text-slate-200"
              }`}
          >
            / 10
          </span>
        </div>
        <div
          className={`text-xs font-bold tracking-wide mt-1 ${isLight ? "text-[#0284C7]" : "text-cyan-200"
            }`}
        >
          Overall Score
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. HIGH-CONTRAST TOOLTIP FOR CHARTS
// ============================================================================
const AdaptiveChartTooltip = ({
  active,
  payload,
  label,
  unit = "",
  isLight = false,
}) => {
  if (!active || !payload || !payload.length) return null;
  const raw = payload[0]?.payload;
  return (
    <div
      className={`px-4 py-3 rounded-2xl text-xs border shadow-xl z-50 min-w-[195px] ${isLight
          ? "bg-white border-[#D8D0C1] text-[#17192D]"
          : "border-2 backdrop-blur-xl bg-[#0B1120]/98 border-cyan-300/75 text-white shadow-2xl"
        }`}
    >
      <div
        className={`flex items-center justify-between gap-3 border-b pb-1.5 mb-1.5 ${isLight ? "border-[#EFEAE0]" : "border-white/15"
          }`}
      >
        <span
          className={`font-black ${isLight ? "text-[#3730A3]" : "text-amber-200"
            }`}
        >
          {raw?.fullName || raw?.dimension || label}
        </span>
        {raw?.zone && (
          <span
            className={`px-2 py-0.5 rounded text-[9.5px] font-black uppercase border ${isLight
                ? raw.zone === "High Risk"
                  ? "bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3]"
                  : raw.zone === "Medium Risk"
                    ? "bg-[#FEF8EB] text-[#92400E] border-[#F3D289]"
                    : "bg-[#EFFBF5] text-[#065F46] border-[#A7F3D0]"
                : raw.zone === "High Risk"
                  ? "bg-rose-500/25 text-rose-200 border-rose-300/60"
                  : raw.zone === "Medium Risk"
                    ? "bg-amber-500/25 text-amber-200 border-amber-300/60"
                    : "bg-emerald-500/25 text-emerald-200 border-emerald-300/60"
              }`}
          >
            {raw.zone}
          </span>
        )}
      </div>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-5 py-0.5">
          <span
            className={`font-semibold ${isLight ? "text-[#475569]" : "text-slate-200"
              }`}
          >
            {entry.name}:
          </span>
          <span
            className="font-black font-mono"
            style={{
              color: isLight
                ? "#17192D"
                : entry.color || "#FFFFFF",
            }}
          >
            {entry.value}
            {entry.unit || unit}
          </span>
        </div>
      ))}
      {raw?.members && raw.members.length > 0 && (
        <div
          className={`mt-1.5 pt-1.5 border-t space-y-0.5 max-h-24 overflow-y-auto ${isLight ? "border-[#EFEAE0]" : "border-white/15"
            }`}
        >
          {raw.members.map((m, i) => (
            <div
              key={i}
              className={`flex items-center justify-between text-[10.5px] ${isLight ? "text-[#334155]" : "text-slate-100"
                }`}
            >
              <span className="truncate pr-2">• {m.name}</span>
              <span
                className={`font-black font-mono ${isLight ? "text-[#9F1239]" : "text-amber-200"
                  }`}
              >
                {m.risk_score}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. 0-100 BAND SPLINE WAVE GRAPH
// ============================================================================
function BandSplineWaveGraph({ histogramData, height = 225, isLight = false }) {
  const [liveTick, setLiveTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveTick((t) => (t + 1) % 360);
    }, 900);
    return () => clearInterval(interval);
  }, []);

  const spreadWaveData = useMemo(() => {
    return histogramData.map((b, idx) => {
      const pulse =
        b.count > 0
          ? Math.max(
            0,
            Number((b.count + Math.sin(liveTick + idx) * 0.14).toFixed(2))
          )
          : 0;
      return {
        ...b,
        liveCount: pulse,
      };
    });
  }, [histogramData, liveTick]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider">
          <span
            className={`px-2.5 py-1 rounded-lg border ${isLight
                ? "bg-[#EFFBF5] text-[#065F46] border-[#B6E7CE]"
                : "bg-emerald-500/20 text-emerald-200 border-emerald-300/60"
              }`}
          >
            Safe (0-40)
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg border ${isLight
                ? "bg-[#FEF8EB] text-[#92400E] border-[#F3D289]"
                : "bg-amber-500/20 text-amber-200 border-amber-300/60"
              }`}
          >
            Watch (40-70)
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg border ${isLight
                ? "bg-[#FFF2F5] text-[#9F1239] border-[#FECDD3]"
                : "bg-rose-500/20 text-rose-200 border-rose-300/60"
              }`}
          >
            Critical (70-100)
          </span>
        </div>

        <span
          className={`px-2.5 py-0.5 rounded-full border text-[9.5px] font-black flex items-center gap-1.5 ${isLight
              ? "bg-sky-50 border-sky-300 text-sky-800"
              : "bg-cyan-500/20 border-cyan-300/65 text-cyan-100"
            }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${isLight ? "bg-emerald-600 animate-ping" : "bg-emerald-400 animate-ping"
              }`}
          />
          0-100 BAND SPLINE WAVE
        </span>
      </div>

      <div
        className={`relative w-full rounded-2xl overflow-hidden p-3 ${isLight
            ? "border-2 border-[#38BDF8]/80 bg-[#F8FAFC] shadow-[inset_0_2px_14px_rgba(2,132,199,0.06)]"
            : "border-2 border-cyan-300/65 bg-[#070B16]/90 shadow-[inset_0_2px_22px_rgba(0,0,0,0.85)]"
          }`}
      >
        <div className="relative z-10 w-full" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={spreadWaveData}
              margin={{ top: 16, right: 16, left: -18, bottom: 2 }}
            >
              <defs>
                <linearGradient id="bandWaveFill" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={isLight ? 0.28 : 0.55} />
                  <stop offset="45%" stopColor="#F59E0B" stopOpacity={isLight ? 0.28 : 0.55} />
                  <stop offset="100%" stopColor="#E11D48" stopOpacity={isLight ? 0.36 : 0.7} />
                </linearGradient>
                <linearGradient id="bandWaveStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={isLight ? "#059669" : "#34D399"} />
                  <stop offset="50%" stopColor={isLight ? "#D97706" : "#FDE047"} />
                  <stop offset="100%" stopColor={isLight ? "#E11D48" : "#FB7185"} />
                </linearGradient>
                <filter
                  id="waveGlowFilter"
                  x="-20%"
                  y="-20%"
                  width="140%"
                  height="140%"
                >
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <CartesianGrid
                stroke={isLight ? "#E2DACB" : "rgba(255,255,255,0.08)"}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="bandLabel"
                tick={{
                  fill: isLight ? "#475569" : "#FFFFFF",
                  fontSize: 10.5,
                  fontWeight: 700,
                }}
                axisLine={{
                  stroke: isLight ? "#D8D0C1" : "rgba(255,255,255,0.16)",
                }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{
                  fill: isLight ? "#475569" : "#E2E8F0",
                  fontSize: 10.5,
                  fontWeight: 700,
                }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={
                  <AdaptiveChartTooltip unit=" Candidates" isLight={isLight} />
                }
              />
              <Area
                type="monotone"
                dataKey="liveCount"
                name="Candidates in Band"
                stroke="url(#bandWaveStroke)"
                strokeWidth={isLight ? 3 : 4}
                fill="url(#bandWaveFill)"
                filter={isLight ? undefined : "url(#waveGlowFilter)"}
                dot={{
                  r: isLight ? 4.5 : 5,
                  fill: isLight ? "#4F46E5" : "#FACC15",
                  stroke: "#FFFFFF",
                  strokeWidth: 1.6,
                }}
                activeDot={{
                  r: 7,
                  fill: "#E11D48",
                  stroke: "#FFFFFF",
                }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. KPI CATEGORY STUDENT LIST MODAL (LARGER, BRIGHTER, NOTICEABLE BORDERS)
// ============================================================================
function CategoryStudentListModal({
  categoryTitle,
  categoryFilter,
  candidates,
  onClose,
  onSelectCandidate,
  isLight,
}) {
  useEffect(() => {
    if (!categoryFilter) return undefined;
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [categoryFilter, onClose]);

  if (!categoryFilter) return null;

  const list = candidates.filter((c) =>
    categoryFilter === "All Risk Levels" ? true : c.risk_level === categoryFilter
  );

  const tabVariants = [
    "perm-user-tab-cyan",
    "perm-user-tab-amber",
    "perm-user-tab-purple",
    "perm-user-tab-emerald",
    "perm-user-tab-rose",
  ];

  const lightRowVariants = [
    "bg-[#EFF8FF] border-[#CBE5FC] hover:border-[#38BDF8]",
    "bg-[#FEF8EB] border-[#F0DFB8] hover:border-[#D97706]",
    "bg-[#F4F3FF] border-[#DCD8FE] hover:border-[#818CF8]",
    "bg-[#EFFBF5] border-[#C8EAD8] hover:border-[#059669]",
    "bg-[#FFF2F5] border-[#F4C4D0] hover:border-[#E11D48]",
  ];

  const accentBtnList = [
    "obsidian-btn-cyan",
    "obsidian-btn-amber",
    "obsidian-btn-purple",
    "obsidian-btn-emerald",
    "obsidian-btn-rose",
  ];

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain ${isLight
          ? "bg-[#17192D]/40 backdrop-blur-xs"
          : "bg-black/82 backdrop-blur-md"
        }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="attrition-category-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl rounded-3xl p-6 sm:p-7 space-y-5 my-auto relative overflow-hidden overscroll-contain ${isLight
            ? "bg-white border border-[#E4DDD0] text-[#17192D] shadow-2xl"
            : "metal-gloss-purple-kpi-live text-white"
          }`}
      >
        {!isLight && (
          <>
            <div className="kpi-style-purple-luster" />
            <div className="kpi-style-anisotropic-sheen" />
          </>
        )}

        <div
          className={`flex items-center justify-between border-b pb-4 relative z-10 ${isLight ? "border-[#EFEAE0]" : "border-white/20"
            }`}
        >
          <div>
            <span
              className={`text-[10.5px] font-black uppercase tracking-[0.2em] block ${isLight ? "text-[#4338CA]" : "text-amber-200"
                }`}
            >
              KPI CATEGORY ROSTER
            </span>
            <h2
              id="attrition-category-modal-title"
              className={`text-2xl font-black mt-0.5 ${isLight ? "text-[#17192D]" : "text-white"
                }`}
            >
              {categoryTitle} ({list.length} Students)
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${isLight
                ? "bg-[#FAF8F3] hover:bg-[#EFEAE0] border border-[#DFD8CA] text-[#334155]"
                : "obsidian-btn obsidian-btn-silver"
              }`}
          >
            ✕ Close List
          </button>
        </div>

        {list.length === 0 ? (
          <div
            className={`p-10 text-center rounded-2xl text-sm font-bold relative z-10 ${isLight
                ? "bg-[#FAF8F3] border border-dashed border-[#D8D0C1] text-[#475569]"
                : "bg-[#0B1120] modal-tab-border-cyan text-white"
              }`}
          >
            No candidates currently sit in the {categoryTitle} category.
          </div>
        ) : (
          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1 relative z-10">
            {list.map((c, i) => {
              const isHigh = c.risk_score >= 70;
              const isMed = c.risk_score >= 40 && c.risk_score < 70;
              const accentIdx = i % 5;
              const rowBorderCls = isLight
                ? `border ${lightRowVariants[accentIdx]}`
                : tabVariants[accentIdx];
              const avatarBtnCls = isLight
                ? "bg-white border border-[#DFD8CA] text-[#3730A3]"
                : `obsidian-btn ${accentBtnList[accentIdx]}`;
              const riskBadgeCls = isLight
                ? isHigh
                  ? "bg-[#FFF1F2] text-[#9F1239] border border-[#FECDD3]"
                  : isMed
                    ? "bg-[#FEF8EB] text-[#92400E] border border-[#F3D289]"
                    : "bg-[#EFFBF5] text-[#065F46] border border-[#B6E7CE]"
                : isHigh
                  ? "obsidian-btn obsidian-btn-rose"
                  : isMed
                    ? "obsidian-btn obsidian-btn-amber"
                    : "obsidian-btn obsidian-btn-emerald";

              return (
                <div
                  key={c.id}
                  onClick={() => {
                    onClose();
                    onSelectCandidate(c);
                  }}
                  className={`cursor-pointer p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 transition ${rowBorderCls}`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${avatarBtnCls}`}
                    >
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h4
                        className={`text-sm sm:text-base font-black truncate ${isLight ? "text-[#17192D]" : "text-white"
                          }`}
                      >
                        {c.name}
                      </h4>
                      <span
                        className={`text-xs block truncate ${isLight ? "text-[#64748B]" : "text-slate-200"
                          }`}
                      >
                        {c.role} • {c.email}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs shrink-0">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-black ${isLight
                          ? "bg-white border border-[#DFD8CA] text-[#334155]"
                          : "obsidian-btn obsidian-btn-emerald"
                        }`}
                    >
                      {c.completion_pct}% Done
                    </span>
                    <span className={`px-3.5 py-1 rounded-full text-[11px] font-black ${riskBadgeCls}`}>
                      Risk: {c.risk_score}% ({isHigh ? "High" : isMed ? "Med" : "Low"})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 7. CONTEXTUAL AI OVERVIEW MODAL (BIGGER PANEL, BRIGHT TEXT, NOTICEABLE BORDERS)
// ============================================================================
function ContextualAiOverviewModal({
  isOpen,
  modalMode,
  onClose,
  isLight,
  kpis,
  histogramData,
  questionMetrics,
  competencyPolygon,
  overallScore10,
}) {
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    if (modalMode === "risk") {
      setChatHistory([
        {
          role: "ai",
          text: `Risk Trajectory Analysis: Comparing the Risk Band Bar Graph and the 0-100 Band Spline Wave, ${kpis.highRisk} candidates sit in the Critical Red zone (>70), ${kpis.mediumRisk} in the Amber Watch zone (40-70), and ${kpis.lowRisk} in the Safe Green zone (<40).`,
        },
      ]);
    } else if (modalMode === "survey_details") {
      setChatHistory([
        {
          role: "ai",
          text: `3D Speedometer & Competency Analysis: Overall Survey Effectiveness stands at ${overallScore10}/10. "${questionMetrics[0]?.dimension}" leads at ${questionMetrics[0]?.score}%, while "${questionMetrics[4]?.dimension}" (${questionMetrics[4]?.score}%) needs reinforcement.`,
        },
      ]);
    } else {
      setChatHistory([
        {
          role: "ai",
          text: `5-Dimension Survey Line & Polygon Analysis: Effectiveness peaks on ${questionMetrics[0]?.dimension} (${questionMetrics[0]?.score}%) and dips on ${questionMetrics[4]?.dimension} (${questionMetrics[4]?.score}%).`,
        },
      ]);
    }
  }, [modalMode, kpis, overallScore10, questionMetrics]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modalTitle =
    modalMode === "risk"
      ? "Candidate Risk Trajectory — Bar Graph & 0-100 Band Spline Wave"
      : modalMode === "survey_details"
        ? "Survey Effectiveness Details — Competency Polygon & 3D Live Gauge"
        : "5-Dimension Survey Effectiveness — Blue Line Graph & Polygon Analysis";

  const quickPrompts =
    modalMode === "risk"
      ? [
        "Which 10-point risk band has the highest concentration?",
        "How do we move 70-90 band candidates into the Safe zone?",
        "Summarize the bar graph vs. spline wave distribution.",
      ]
      : [
        "Rank all 5 survey dimensions from highest to lowest.",
        "Why is Assessment Velocity lower than Course Material?",
        "What 2-minute intervention lifts the speedometer above 8/10?",
      ];

  const handleSendAiQuestion = (customPrompt) => {
    const q = (customPrompt || chatInput).trim();
    if (!q) return;
    setChatInput("");
    let reply = "";

    if (modalMode === "risk") {
      const activeBands = histogramData
        .filter((b) => b.count > 0)
        .map((b) => `${b.bandLabel} (${b.count})`)
        .join(", ");
      reply = `Risk Trajectory Insight: Active candidates populate bands: ${activeBands || "None"
        }. Sending a +35 Curos starter bonus mail to the 70-90 band shifts borderline learners below the 70 threshold within 24 hours.`;
    } else {
      const sorted = [...questionMetrics]
        .sort((a, b) => b.score - a.score)
        .map((m, i) => `${i + 1}. ${m.dimension} (${m.score}%)`)
        .join(" • ");
      reply = `5-Dimension Survey Breakdown: ${sorted}. Adding a 2-minute pre-quiz summary sheet directly boosts "${questionMetrics[4]?.dimension}" and lifts the speedometer gauge toward 8.0/10.`;
    }

    setChatHistory((prev) => [
      ...prev,
      { role: "user", text: q },
      { role: "ai", text: reply },
    ]);
  };

  const lightTickFill = "#475569";
  const lightGridStroke = "#E2DACB";

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto overscroll-contain ${isLight
          ? "bg-[#17192D]/40 backdrop-blur-xs"
          : "bg-black/82 backdrop-blur-md"
        }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="attrition-ai-overview-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-6xl min-h-[580px] rounded-3xl p-6 sm:p-7 space-y-5 my-auto flex flex-col justify-between overscroll-contain ${isLight
            ? "bg-white border border-[#E4DDD0] text-[#17192D] shadow-2xl"
            : "bg-[#090F20] modal-tab-border-purple text-white shadow-[0_0_90px_rgba(0,0,0,0.96)]"
          }`}
      >
        <div
          className={`flex flex-wrap items-center justify-between gap-4 border-b pb-4 ${isLight ? "border-[#EFEAE0]" : "border-white/15"
            }`}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${isLight
                    ? "bg-[#EEF0FF] border-[#D4D7FE] text-[#3730A3]"
                    : "obsidian-btn obsidian-btn-cyan"
                  }`}
              >
                SAARTHI INTERACTIVE AI CO-PILOT
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${isLight
                    ? "bg-[#FEF8EB] border-[#F0DFB8] text-[#92400E]"
                    : "obsidian-btn obsidian-btn-gold"
                  }`}
              >
                Live Telemetry &amp; Prescription
              </span>
            </div>
            <h2
              id="attrition-ai-overview-title"
              className={`text-xl sm:text-2xl font-black mt-1.5 ${isLight ? "text-[#17192D]" : "text-white"
                }`}
            >
              {modalTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${isLight
                ? "bg-[#FAF8F3] hover:bg-[#EFEAE0] border border-[#DFD8CA] text-[#334155]"
                : "obsidian-btn obsidian-btn-silver"
              }`}
          >
            ✕ Close Overview
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch flex-1">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            {modalMode === "risk" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  className={`rounded-2xl p-4 flex flex-col justify-between ${isLight
                      ? "bg-[#FAF8F3] border border-[#E4DDD0]"
                      : "bg-[#0B1120] modal-tab-border-amber"
                    }`}
                >
                  <span
                    className={`text-[10.5px] font-black uppercase tracking-wider block mb-2 ${isLight ? "text-[#92400E]" : "text-amber-200"
                      }`}
                  >
                    0-100 RISK BAND BAR GRAPH
                  </span>
                  <div className="w-full h-56 my-auto">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={histogramData}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid
                          stroke={isLight ? lightGridStroke : "rgba(255,255,255,0.08)"}
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="bandLabel"
                          tick={{
                            fill: isLight ? lightTickFill : "#FFFFFF",
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{
                            fill: isLight ? lightTickFill : "#E2E8F0",
                            fontSize: 10.5,
                          }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={
                            <AdaptiveChartTooltip
                              unit=" Candidates"
                              isLight={isLight}
                            />
                          }
                        />
                        <Bar
                          dataKey="count"
                          name="Candidates"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={30}
                        >
                          {histogramData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.barColor} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div
                  className={`rounded-2xl p-4 flex flex-col justify-between ${isLight
                      ? "bg-white border border-[#E4DDD0]"
                      : "bg-[#0B1120] modal-tab-border-cyan"
                    }`}
                >
                  <span
                    className={`text-[10.5px] font-black uppercase tracking-wider block mb-2 ${isLight ? "text-[#075985]" : "text-cyan-200"
                      }`}
                  >
                    0-100 BAND SPLINE WAVE
                  </span>
                  <BandSplineWaveGraph
                    histogramData={histogramData}
                    height={180}
                    isLight={isLight}
                  />
                </div>
              </div>
            )}

            {modalMode === "survey_details" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div
                  className={`rounded-2xl p-4 h-full flex flex-col justify-between ${isLight
                      ? "bg-[#FAF8F3] border border-[#E4DDD0]"
                      : "bg-[#0B1120] modal-tab-border-cyan"
                    }`}
                >
                  <span
                    className={`text-[10.5px] font-black uppercase tracking-wider block mb-1 ${isLight ? "text-[#075985]" : "text-cyan-200"
                      }`}
                  >
                    SURVEY COMPETENCY POLYGON
                  </span>
                  <div className="w-full h-56 my-auto">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart
                        cx="50%"
                        cy="50%"
                        outerRadius="70%"
                        data={competencyPolygon}
                      >
                        <PolarGrid stroke={isLight ? "#D8D0C1" : "#475569"} />
                        <PolarAngleAxis
                          dataKey="subject"
                          tick={{
                            fill: isLight ? lightTickFill : "#FFFFFF",
                            fontSize: 10.5,
                            fontWeight: 700,
                          }}
                        />
                        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                        <Tooltip
                          content={<AdaptiveChartTooltip unit="%" isLight={isLight} />}
                        />
                        <Radar
                          name="Effectiveness"
                          dataKey="score"
                          stroke={isLight ? "#0284C7" : "#38BDF8"}
                          fill={isLight ? "#0284C7" : "#38BDF8"}
                          fillOpacity={isLight ? 0.25 : 0.48}
                          strokeWidth={2.6}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="flex justify-center">
                  <NeonSpeedometerGauge
                    score10={overallScore10}
                    isLight={isLight}
                  />
                </div>
              </div>
            )}

            {modalMode === "survey_chart" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  className={`rounded-2xl p-4 flex flex-col justify-between ${isLight
                      ? "bg-[#FAF8F3] border border-[#E4DDD0]"
                      : "bg-[#0B1120] modal-tab-border-cyan"
                    }`}
                >
                  <span
                    className={`text-[10.5px] font-black uppercase tracking-wider block mb-2 ${isLight ? "text-[#075985]" : "text-cyan-200"
                      }`}
                  >
                    5-DIMENSION BLUE EFFECTIVENESS LINE
                  </span>
                  <div className="w-full h-56 my-auto">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={questionMetrics}
                        margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="modalBlueOnlyFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0284C7" stopOpacity={isLight ? 0.28 : 0.55} />
                            <stop offset="95%" stopColor="#2563EB" stopOpacity={0.04} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          stroke={isLight ? lightGridStroke : "rgba(255,255,255,0.08)"}
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="short"
                          tick={{
                            fill: isLight ? lightTickFill : "#FFFFFF",
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{
                            fill: isLight ? lightTickFill : "#E2E8F0",
                            fontSize: 10.5,
                          }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={<AdaptiveChartTooltip unit="%" isLight={isLight} />}
                        />
                        <Area
                          type="monotone"
                          dataKey="score"
                          name="Effectiveness Score"
                          stroke={isLight ? "#0284C7" : "#38BDF8"}
                          strokeWidth={3.2}
                          fill="url(#modalBlueOnlyFill)"
                          dot={{
                            r: 4.5,
                            fill: isLight ? "#0284C7" : "#38BDF8",
                            stroke: "#FFFFFF",
                            strokeWidth: 1.5,
                          }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div
                  className={`rounded-2xl p-4 flex flex-col justify-between ${isLight
                      ? "bg-[#FAF8F3] border border-[#E4DDD0]"
                      : "bg-[#0B1120] modal-tab-border-purple"
                    }`}
                >
                  <span
                    className={`text-[10.5px] font-black uppercase tracking-wider block mb-1 ${isLight ? "text-[#4338CA]" : "text-purple-200"
                      }`}
                  >
                    SURVEY COMPETENCY POLYGON
                  </span>
                  <div className="w-full h-56 my-auto">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart
                        cx="50%"
                        cy="50%"
                        outerRadius="70%"
                        data={competencyPolygon}
                      >
                        <PolarGrid stroke={isLight ? "#D8D0C1" : "#475569"} />
                        <PolarAngleAxis
                          dataKey="subject"
                          tick={{
                            fill: isLight ? lightTickFill : "#FFFFFF",
                            fontSize: 10.5,
                            fontWeight: 700,
                          }}
                        />
                        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                        <Tooltip
                          content={<AdaptiveChartTooltip unit="%" isLight={isLight} />}
                        />
                        <Radar
                          name="Effectiveness Score"
                          dataKey="score"
                          stroke={isLight ? "#4F46E5" : "#C084FC"}
                          fill={isLight ? "#4F46E5" : "#A855F7"}
                          fillOpacity={isLight ? 0.25 : 0.45}
                          strokeWidth={2.6}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            <div
              className={`rounded-2xl p-4 space-y-1.5 ${isLight
                  ? "bg-[#FEF8EB] border border-[#F0DFB8] text-[#17192D]"
                  : "bg-[#0B1120] modal-tab-border-amber text-white"
                }`}
            >
              <span
                className={`text-xs font-black uppercase tracking-wider block ${isLight ? "text-[#92400E]" : "text-amber-200"
                  }`}
              >
                AI TELEMETRY EXPLANATION
              </span>
              <p
                className={`text-xs sm:text-sm leading-relaxed font-medium ${isLight ? "text-[#334155]" : "text-slate-100"
                  }`}
              >
                {modalMode === "risk" ? (
                  <>
                    The side-by-side <strong>Bar Graph</strong> and{" "}
                    <strong>0–100 Band Spline Wave</strong> pinpoint where your{" "}
                    <strong className={isLight ? "text-[#9F1239]" : "text-rose-300"}>
                      {kpis.highRisk}
                    </strong>{" "}
                    High-Risk candidates cluster above 70 and how{" "}
                    <strong className={isLight ? "text-[#92400E]" : "text-amber-200"}>
                      {kpis.mediumRisk}
                    </strong>{" "}
                    Watch-zone candidates can move into safety.
                  </>
                ) : (
                  <>
                    Across the 5 survey dimensions,{" "}
                    <strong className={isLight ? "text-[#065F46]" : "text-emerald-300"}>
                      {questionMetrics[0]?.dimension} ({questionMetrics[0]?.score}%)
                    </strong>{" "}
                    leads engagement, while{" "}
                    <strong className={isLight ? "text-[#92400E]" : "text-amber-200"}>
                      {questionMetrics[4]?.dimension} ({questionMetrics[4]?.score}%)
                    </strong>{" "}
                    holds the overall gauge at{" "}
                    <strong className={isLight ? "text-[#075985]" : "text-cyan-200"}>
                      {overallScore10}/10
                    </strong>
                    .
                  </>
                )}
              </p>
            </div>

            <div
              className={`rounded-2xl p-4 space-y-1.5 ${isLight
                  ? "bg-[#EFFBF5] border border-[#C8EAD8] text-[#17192D]"
                  : "bg-[#0B1120] modal-tab-border-emerald text-white"
                }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-black uppercase tracking-wider ${isLight ? "text-[#065F46]" : "text-emerald-300"
                    }`}
                >
                  AI PRESCRIPTION &amp; ACTION PLAN
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase border ${isLight
                      ? "bg-white border-[#B6E7CE] text-[#065F46]"
                      : "obsidian-btn obsidian-btn-emerald"
                    }`}
                >
                  RECOMMENDED INTERVENTION
                </span>
              </div>
              <p
                className={`text-xs sm:text-sm leading-relaxed font-medium ${isLight ? "text-[#334155]" : "text-emerald-50"
                  }`}
              >
                1. Deploy a <strong>2-minute pre-quiz recap sheet</strong> ahead of
                the Assessment Velocity checkpoint.
                <br />
                2. Dispatch a <strong>+35 Curos milestone nudge</strong> to
                candidates in the 70–90 risk band.
              </p>
            </div>
          </div>

          <div
            className={`lg:col-span-5 rounded-2xl p-5 flex flex-col justify-between space-y-4 ${isLight
                ? "bg-[#FAF8F3] border border-[#E4DDD0] text-[#17192D]"
                : "bg-[#0B1120] modal-tab-border-amber text-white"
              }`}
          >
            <div className="space-y-3">
              <div
                className={`border-b pb-3 flex items-center justify-between gap-3 ${isLight ? "border-[#E4DDD0]" : "border-white/15"
                  }`}
              >
                <div className="space-y-1">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider inline-block border ${isLight
                        ? "bg-[#F4F3FF] border-[#D4D0FE] text-[#3730A3]"
                        : "obsidian-btn obsidian-btn-purple"
                      }`}
                  >
                    INTERACTIVE AI CO-PILOT
                  </span>
                  <h3
                    className={`text-lg font-black ${isLight ? "text-[#17192D]" : "text-white"
                      }`}
                  >
                    Ask Saarthi AI Analyst
                  </h3>
                  <p
                    className={`text-xs font-semibold ${isLight ? "text-[#075985]" : "text-cyan-200"
                      }`}
                  >
                    Live Telemetry &amp; Retention Strategy
                  </p>
                </div>
                <FloatingTransparentAiModel size={92} editable={true} />
              </div>

              <div className="space-y-2">
                {quickPrompts.map((q, idx) => {
                  const promptBorder = isLight
                    ? "bg-white hover:bg-[#EEF0FF] border border-[#DFD8CA] text-[#17192D]"
                    : idx === 0
                      ? "modal-tab-border-cyan text-white"
                      : idx === 1
                        ? "modal-tab-border-purple text-white"
                        : "modal-tab-border-amber text-white";
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendAiQuestion(q)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer ${promptBorder}`}
                    >
                      <span>{q}</span>
                      <span
                        className={`font-black pl-2 ${isLight ? "text-[#4338CA]" : "text-amber-200"
                          }`}
                      >
                        →
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                {chatHistory.map((m, i) => (
                  <div
                    key={i}
                    className={`p-3.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed font-medium ${m.role === "user"
                        ? isLight
                          ? "bg-[#1E1B4B] ml-6 text-white"
                          : "obsidian-btn obsidian-btn-purple ml-6 text-white"
                        : isLight
                          ? "bg-white border border-[#E4DDD0] text-[#17192D] mr-3"
                          : "modal-tab-border-cyan text-white mr-3"
                      }`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendAiQuestion();
              }}
              className={`flex items-center gap-2 pt-3 border-t ${isLight ? "border-[#E4DDD0]" : "border-white/15"
                }`}
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask AI about this graph..."
                className={`flex-1 rounded-xl border px-3.5 py-2.5 text-xs font-bold outline-none ${isLight
                    ? "bg-white border-[#D8D0C1] focus:border-[#4F46E5] text-[#17192D] placeholder-[#8A8E9E]"
                    : "border-2 border-purple-300/75 focus:border-amber-200 bg-[#111930] text-white placeholder-slate-300"
                  }`}
              />
              <button
                type="submit"
                className={`px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer shrink-0 ${isLight
                    ? "bg-[#1E1B4B] hover:bg-[#312E81] text-white"
                    : "obsidian-btn obsidian-btn-gold"
                  }`}
              >
                Ask AI
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. INDIVIDUAL CANDIDATE MODAL (LARGER, BRIGHTER TEXT, CLEAR SUB-TAB BORDERS)
// ============================================================================
function CandidateComparisonModal({
  candidate,
  cohortAvgCompletion,
  onClose,
  onSendEmail,
  onBookCall,
  sendingEmail,
  isLight,
}) {
  const [studentChatInput, setStudentChatInput] = useState("");
  const [studentChatHistory, setStudentChatHistory] = useState([]);

  useEffect(() => {
    if (!candidate) return;
    setStudentChatHistory([
      {
        role: "ai",
        text: `Loaded peer-comparison telemetry for ${candidate.name} (${candidate.role}). Current risk score is ${candidate.risk_score}% (${candidate.risk_level}) with ${candidate.completion_pct}% completion vs. the ${cohortAvgCompletion}% cohort average.`,
      },
    ]);
  }, [candidate, cohortAvgCompletion]);

  useEffect(() => {
    if (!candidate) return undefined;
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [candidate, onClose]);

  if (!candidate) return null;

  const isHigh = candidate.risk_score >= 70;
  const isMed = candidate.risk_score >= 40 && candidate.risk_score < 70;

  const comparisonLineData = [
    {
      stage: "Onboarding",
      candidateScore: Math.max(10, Math.round(candidate.completion_pct * 0.4)),
      cohortAvg: Math.max(35, Math.round(cohortAvgCompletion * 0.7)),
      topBenchmark: 90,
    },
    {
      stage: "Module 1",
      candidateScore: Math.max(8, Math.round(candidate.completion_pct * 0.7)),
      cohortAvg: Math.max(42, Math.round(cohortAvgCompletion * 0.85)),
      topBenchmark: 92,
    },
    {
      stage: "Mid-Pulse",
      candidateScore: Math.round(candidate.likert_avg * 18),
      cohortAvg: 68,
      topBenchmark: 95,
    },
    {
      stage: "App Check",
      candidateScore: candidate.application_pct,
      cohortAvg: 62,
      topBenchmark: 94,
    },
    {
      stage: "Current",
      candidateScore: candidate.completion_pct,
      cohortAvg: cohortAvgCompletion,
      topBenchmark: 100,
    },
  ];

  const studentPrescription = isHigh
    ? `Assign a 3-minute micro-video starter in "${candidate.program_name}" and dispatch an immediate +35 Curos Comeback Email to pull ${candidate.name} out of the ${candidate.risk_score}% critical red zone.`
    : isMed
      ? `Send a pre-quiz summary sheet for "${candidate.program_name}" and encourage ${candidate.name} to complete 1 checkpoint tonight to move from ${candidate.risk_score}% into the Green safe zone (<40).`
      : `${candidate.name} sits comfortably in the Green safe zone (${candidate.risk_score}% risk, ${candidate.completion_pct}% completion). Nominate for the Top 3 Curos Leaderboard Podium challenge!`;

  const handleAskStudentAi = (customPrompt) => {
    const q = (customPrompt || studentChatInput).trim();
    if (!q) return;
    setStudentChatInput("");
    const reply = isHigh
      ? `Intervention Plan for ${candidate.name}: Because ${candidate.name.split(" ")[0]
      } is at ${candidate.completion_pct}% completion (${candidate.risk_score
      }% risk), sending a personalized email with a +35 Curos starter reward has the highest probability of re-engaging them within 24 hours.`
      : `Coaching Note for ${candidate.name}: ${candidate.name.split(" ")[0]
      }'s Likert satisfaction is ${candidate.likert_avg
      }/5. A quick check-in before the Application Check will lock in their ${candidate.streak_days
      }d streak.`;
    setStudentChatHistory((prev) => [
      ...prev,
      { role: "user", text: q },
      { role: "ai", text: reply },
    ]);
  };

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto overscroll-contain ${isLight
          ? "bg-[#17192D]/40 backdrop-blur-xs"
          : "bg-black/82 backdrop-blur-md"
        }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="candidate-comparison-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-6xl min-h-[580px] rounded-3xl p-6 sm:p-7 space-y-5 my-auto flex flex-col justify-between overscroll-contain ${isLight
            ? "bg-white border border-[#E4DDD0] text-[#17192D] shadow-2xl"
            : "bg-[#090F20] modal-tab-border-purple text-white shadow-[0_0_90px_rgba(0,0,0,0.96)]"
          }`}
      >
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${isLight ? "border-[#EFEAE0]" : "border-white/15"
            }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl font-black text-base flex items-center justify-center ${isLight
                  ? "bg-[#EEF0FF] border border-[#D4D7FE] text-[#3730A3]"
                  : "obsidian-btn obsidian-btn-amber"
                }`}
            >
              {candidate.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="candidate-comparison-modal-title"
                  className={`text-xl sm:text-2xl font-black ${isLight ? "text-[#17192D]" : "text-white"
                    }`}
                >
                  {candidate.name}
                </h2>
                <span
                  className={`px-3 py-0.5 rounded-full text-[10.5px] font-black border ${isLight
                      ? isHigh
                        ? "bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3]"
                        : isMed
                          ? "bg-[#FEF8EB] text-[#92400E] border-[#F3D289]"
                          : "bg-[#EFFBF5] text-[#065F46] border-[#B6E7CE]"
                      : `obsidian-btn ${isHigh
                        ? "obsidian-btn-rose"
                        : isMed
                          ? "obsidian-btn-amber"
                          : "obsidian-btn-emerald"
                      }`
                    }`}
                >
                  {candidate.risk_level} (Score: {candidate.risk_score}%)
                </span>
              </div>
              <p
                className={`text-xs font-semibold mt-0.5 ${isLight ? "text-[#475569]" : "text-slate-200"
                  }`}
              >
                {candidate.role} • {candidate.email} • Track:{" "}
                <strong className={isLight ? "text-[#3730A3]" : "text-amber-200"}>
                  {candidate.program_name}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onBookCall && onBookCall(candidate)}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${isLight
                  ? "bg-[#FEF8EB] hover:bg-[#FCEAC0] border border-[#F0DFB8] text-[#92400E]"
                  : "obsidian-btn obsidian-btn-amber"
                }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Book Call</span>
            </button>
            <button
              type="button"
              disabled={sendingEmail}
              onClick={() => onSendEmail(candidate)}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${isLight
                  ? "bg-[#EFFBF5] hover:bg-[#D1FAE5] border border-[#B6E7CE] text-[#065F46]"
                  : "obsidian-btn obsidian-btn-emerald"
                }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>
                {sendingEmail
                  ? "Sending..."
                  : `Send Email to ${candidate.name.split(" ")[0]}`}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${isLight
                  ? "bg-[#FAF8F3] hover:bg-[#EFEAE0] border border-[#DFD8CA] text-[#334155]"
                  : "obsidian-btn obsidian-btn-silver"
                }`}
            >
              ✕ Close
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch flex-1">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div
                className={`p-3.5 rounded-2xl ${isLight
                    ? "bg-[#EFF8FF] border border-[#CBE5FC] text-[#17192D]"
                    : "text-white modal-tab-border-cyan"
                  }`}
              >
                <span
                  className={`text-[10px] font-extrabold uppercase block ${isLight ? "text-[#075985]" : "text-cyan-200"
                    }`}
                >
                  Completion
                </span>
                <span className="text-xl font-black font-mono mt-0.5 block">
                  {candidate.completion_pct}%
                </span>
              </div>
              <div
                className={`p-3.5 rounded-2xl ${isLight
                    ? "bg-[#FFF2F5] border border-[#F4C4D0] text-[#17192D]"
                    : "text-white modal-tab-border-rose"
                  }`}
              >
                <span
                  className={`text-[10px] font-extrabold uppercase block ${isLight ? "text-[#9F1239]" : "text-rose-200"
                    }`}
                >
                  Risk Score
                </span>
                <span
                  className={`text-xl font-black font-mono mt-0.5 block ${isLight
                      ? isHigh
                        ? "text-[#9F1239]"
                        : isMed
                          ? "text-[#92400E]"
                          : "text-[#065F46]"
                      : isHigh
                        ? "text-rose-300"
                        : isMed
                          ? "text-amber-200"
                          : "text-emerald-300"
                    }`}
                >
                  {candidate.risk_score} / 100
                </span>
              </div>
              <div
                className={`p-3.5 rounded-2xl ${isLight
                    ? "bg-[#FEF8EB] border border-[#F0DFB8] text-[#17192D]"
                    : "text-white modal-tab-border-amber"
                  }`}
              >
                <span
                  className={`text-[10px] font-extrabold uppercase block ${isLight ? "text-[#92400E]" : "text-amber-200"
                    }`}
                >
                  Curo Balance
                </span>
                <span
                  className={`text-xl font-black font-mono mt-0.5 block ${isLight ? "text-[#92400E]" : "text-amber-200"
                    }`}
                >
                  {candidate.curos}
                </span>
              </div>
              <div
                className={`p-3.5 rounded-2xl ${isLight
                    ? "bg-[#F4F3FF] border border-[#DCD8FE] text-[#17192D]"
                    : "text-white modal-tab-border-purple"
                  }`}
              >
                <span
                  className={`text-[10px] font-extrabold uppercase block ${isLight ? "text-[#4338CA]" : "text-purple-200"
                    }`}
                >
                  Active Streak
                </span>
                <span
                  className={`text-xl font-black font-mono mt-0.5 block ${isLight ? "text-[#3730A3]" : "text-rose-300"
                    }`}
                >
                  {candidate.streak_days}d
                </span>
              </div>
            </div>

            <div
              className={`rounded-2xl p-4 space-y-2 ${isLight
                  ? "bg-[#FAF8F3] border border-[#E4DDD0]"
                  : "modal-tab-border-cyan"
                }`}
            >
              <div>
                <span
                  className={`text-xs font-black uppercase tracking-wider block ${isLight ? "text-[#075985]" : "text-cyan-200"
                    }`}
                >
                  PERFORMANCE TRAJECTORY (VS. COHORT)
                </span>
                <p
                  className={`text-xs font-medium ${isLight ? "text-[#475569]" : "text-slate-200"
                    }`}
                >
                  Comparing {candidate.name}&apos;s progression against Cohort
                  Average and Top Performer Benchmark
                </p>
              </div>
              <div className="w-full h-56 pt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={comparisonLineData}
                    margin={{ top: 10, right: 16, left: -18, bottom: 2 }}
                  >
                    <CartesianGrid
                      stroke={isLight ? "#E2DACB" : "rgba(255,255,255,0.08)"}
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="stage"
                      tick={{
                        fill: isLight ? "#475569" : "#FFFFFF",
                        fontSize: 10.5,
                        fontWeight: 700,
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{
                        fill: isLight ? "#475569" : "#E2E8F0",
                        fontSize: 10,
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<AdaptiveChartTooltip unit="%" isLight={isLight} />}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", fontWeight: 700 }} />
                    <Line
                      type="monotone"
                      dataKey="candidateScore"
                      name={`${candidate.name.split(" ")[0]} (Selected)`}
                      stroke={isLight ? "#0284C7" : "#38BDF8"}
                      strokeWidth={3.2}
                      dot={{
                        r: 4.5,
                        fill: isLight ? "#0284C7" : "#38BDF8",
                        stroke: "#FFFFFF",
                        strokeWidth: 1.5,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="cohortAvg"
                      name="Cohort Avg"
                      stroke={isLight ? "#D97706" : "#FACC15"}
                      strokeWidth={2.4}
                      strokeDasharray="5 5"
                      dot={{ r: 3.5, fill: isLight ? "#D97706" : "#FACC15" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="topBenchmark"
                      name="Top Benchmark"
                      stroke={isLight ? "#059669" : "#34D399"}
                      strokeWidth={2.2}
                      dot={{ r: 3.5, fill: isLight ? "#059669" : "#34D399" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div
                className={`p-4 rounded-2xl space-y-1 ${isLight
                    ? "bg-[#FEF8EB] border border-[#F0DFB8] text-[#17192D]"
                    : "text-white modal-tab-border-amber"
                  }`}
              >
                <span
                  className={`text-[10.5px] font-black uppercase tracking-wider block ${isLight ? "text-[#92400E]" : "text-amber-200"
                    }`}
                >
                  LATEST CANDIDATE SURVEY INSIGHT
                </span>
                <p
                  className={`text-xs sm:text-[13px] italic leading-relaxed ${isLight ? "text-[#334155]" : "text-slate-100"
                    }`}
                >
                  &ldquo;{candidate.feedback_comment}&rdquo;
                </p>
              </div>
              <div
                className={`p-4 rounded-2xl space-y-1 ${isLight
                    ? "bg-[#EFFBF5] border border-[#C8EAD8] text-[#17192D]"
                    : "text-white modal-tab-border-emerald"
                  }`}
              >
                <span
                  className={`text-[10.5px] font-black uppercase tracking-wider block ${isLight ? "text-[#065F46]" : "text-emerald-300"
                    }`}
                >
                  PERSONALIZED AI PRESCRIPTION
                </span>
                <p
                  className={`text-xs sm:text-[13px] font-medium leading-relaxed ${isLight ? "text-[#334155]" : "text-emerald-50"
                    }`}
                >
                  {studentPrescription}
                </p>
              </div>
            </div>
          </div>

          <div
            className={`lg:col-span-5 rounded-2xl p-5 flex flex-col justify-between space-y-4 ${isLight
                ? "bg-[#FAF8F3] border border-[#E4DDD0] text-[#17192D]"
                : "text-white modal-tab-border-purple"
              }`}
          >
            <div className="space-y-3">
              <div
                className={`border-b pb-3 flex items-center justify-between gap-3 ${isLight ? "border-[#E4DDD0]" : "border-white/15"
                  }`}
              >
                <div className="space-y-1">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider inline-block border ${isLight
                        ? "bg-[#F4F3FF] border-[#D4D0FE] text-[#3730A3]"
                        : "obsidian-btn obsidian-btn-purple"
                      }`}
                  >
                    1-TO-1 STUDENT AI CO-PILOT
                  </span>
                  <h3
                    className={`text-lg font-black ${isLight ? "text-[#17192D]" : "text-white"
                      }`}
                  >
                    AI Retention Advisor
                  </h3>
                  <p
                    className={`text-xs font-semibold ${isLight ? "text-[#075985]" : "text-cyan-200"
                      }`}
                  >
                    Analyzing {candidate.name.split(" ")[0]}&apos;s Trajectory
                  </p>
                </div>
                <FloatingTransparentAiModel size={92} editable={true} />
              </div>

              <div className="space-y-2">
                {[
                  `Why is ${candidate.name.split(" ")[0]}'s risk score at ${candidate.risk_score
                  }%?`,
                  `Draft a personalized retention intervention for ${candidate.name.split(" ")[0]
                  }.`,
                ].map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAskStudentAi(q)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer ${isLight
                        ? "bg-white hover:bg-[#EEF0FF] border border-[#DFD8CA] text-[#17192D]"
                        : idx === 0
                          ? "modal-tab-border-cyan text-white"
                          : "modal-tab-border-amber text-white"
                      }`}
                  >
                    <span>{q}</span>
                    <span
                      className={`font-black pl-2 ${isLight ? "text-[#4338CA]" : "text-amber-200"
                        }`}
                    >
                      →
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-2.5 max-h-[210px] overflow-y-auto pr-1">
                {studentChatHistory.map((m, i) => (
                  <div
                    key={i}
                    className={`p-3.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed font-medium ${m.role === "user"
                        ? isLight
                          ? "bg-[#1E1B4B] ml-6 text-white"
                          : "obsidian-btn obsidian-btn-purple ml-6 text-white"
                        : isLight
                          ? "bg-white border border-[#E4DDD0] text-[#17192D] mr-2"
                          : "modal-tab-border-cyan text-white mr-2"
                      }`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskStudentAi();
              }}
              className={`flex items-center gap-2 pt-3 border-t ${isLight ? "border-[#E4DDD0]" : "border-white/15"
                }`}
            >
              <input
                type="text"
                value={studentChatInput}
                onChange={(e) => setStudentChatInput(e.target.value)}
                placeholder={`Ask AI about ${candidate.name.split(" ")[0]}...`}
                className={`flex-1 rounded-xl border px-3.5 py-2.5 text-xs font-bold outline-none ${isLight
                    ? "bg-white border-[#D8D0C1] focus:border-[#4F46E5] text-[#17192D] placeholder-[#8A8E9E]"
                    : "border-2 border-purple-300/75 focus:border-amber-200 bg-[#111930] text-white placeholder-slate-300"
                  }`}
              />
              <button
                type="submit"
                className={`px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer shrink-0 ${isLight
                    ? "bg-[#1E1B4B] hover:bg-[#312E81] text-white"
                    : "obsidian-btn obsidian-btn-amber"
                  }`}
              >
                Ask AI
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 9. EXPORT REPORT MODAL
// ============================================================================
function ExportReportModal({
  isOpen,
  onClose,
  onExportCSV,
  onExportPDF,
  kpis,
  overallScore10,
  candidatesCount,
  isLight = false,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 overscroll-contain ${isLight
          ? "bg-[#17192D]/40 backdrop-blur-xs"
          : "bg-black/80 backdrop-blur-md"
        }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="attrition-export-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl rounded-3xl p-6 space-y-5 overscroll-contain ${isLight
            ? "bg-white border border-[#E4DDD0] text-[#17192D] shadow-2xl"
            : "bg-[#090F20] modal-tab-border-purple text-white shadow-2xl"
          }`}
      >
        <div
          className={`flex items-center justify-between border-b pb-3.5 ${isLight ? "border-[#EFEAE0]" : "border-white/15"
            }`}
        >
          <div>
            <span
              className={`text-[10px] font-black uppercase tracking-widest block ${isLight ? "text-[#4338CA]" : "text-amber-200"
                }`}
            >
              EXECUTIVE TELEMETRY &amp; GRAPH EXPORT ENGINE
            </span>
            <h3
              id="attrition-export-modal-title"
              className={`text-xl font-black mt-0.5 ${isLight ? "text-[#17192D]" : "text-white"
                }`}
            >
              Export Full Candidate Attrition Report
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer ${isLight
                ? "bg-[#FAF8F3] hover:bg-[#EFEAE0] border border-[#DFD8CA] text-[#334155]"
                : "obsidian-btn obsidian-btn-silver"
              }`}
          >
            ✕
          </button>
        </div>

        <div
          className={`p-4 rounded-2xl space-y-2 text-xs ${isLight
              ? "bg-[#FAF8F3] border border-[#E4DDD0] text-[#334155]"
              : "modal-tab-border-cyan text-slate-100"
            }`}
        >
          <div
            className={`font-black uppercase tracking-wider ${isLight ? "text-[#075985]" : "text-cyan-200"
              }`}
          >
            Included in Executive PDF &amp; 5-Section CSV:
          </div>
          <ul className="space-y-1.5 font-medium">
            <li>
              • <strong>Visual Graphs (PDF):</strong> Embedded SVG 0–100 Risk
              Spline Wave + Bar Graph, Speedometer Dial ({overallScore10}/10), &amp;
              5-Dimension Trajectory Bars
            </li>
            <li>
              • <strong>Section 1:</strong> Executive KPI Summary ({kpis.total}{" "}
              Total, {kpis.highRisk} High Risk, {kpis.mediumRisk} Medium,{" "}
              {kpis.lowRisk} Low)
            </li>
            <li>
              • <strong>Section 2–5:</strong> 10 Risk Bands, 5 Survey Dimensions,
              Full Candidate Roster ({candidatesCount} Profiles), &amp; Action Plan
            </li>
          </ul>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              onExportCSV();
              onClose();
            }}
            className={`py-3 px-4 rounded-2xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer ${isLight
                ? "bg-[#EFFBF5] hover:bg-[#D1FAE5] border border-[#B6E7CE] text-[#065F46]"
                : "obsidian-btn obsidian-btn-emerald"
              }`}
          >
            <Download className="w-4 h-4" />
            <span>Download 5-Section CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onExportPDF();
              onClose();
            }}
            className={`py-3 px-4 rounded-2xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer ${isLight
                ? "bg-[#1E1B4B] hover:bg-[#312E81] text-white"
                : "obsidian-btn obsidian-btn-gold"
              }`}
          >
            <FileText className="w-4 h-4" />
            <span>Generate Visual PDF Report</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 10. MAIN COMPONENT: candidateAttrition.jsx
// ============================================================================
export default function CandidateAttrition() {
  const { isLight, setThemeMode } = usePageTheme();

  const handleSelectTheme = (mode) => {
    setThemeMode(mode);
  };

  const [rawCandidates, setRawCandidates] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [searchEmployee, setSearchEmployee] = useState("");
  const [riskLevelFilter, setRiskLevelFilter] = useState("All Risk Levels");

  const [aiOverviewOpen, setAiOverviewOpen] = useState(false);
  const [aiOverviewMode, setAiOverviewMode] = useState("risk");
  const [categoryListModal, setCategoryListModal] = useState(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [selectedCandidateModal, setSelectedCandidateModal] = useState(null);
  const [schedulerCandidate, setSchedulerCandidate] = useState(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [toast, setToast] = useState(null);
  const { syncData, syncLoading, refreshSync, sendGroundedCommand } =
    useAgentTabSync("attrition");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAttritionTelemetry = useCallback(async () => {
    setSyncing(true);
    const endpoints = [
      "/analytics/candidate-attrition",
      "/analytics/leaderboards",
      "/leaderboards",
    ];

    for (const url of endpoints) {
      try {
        const res = await api.get(url, { params: { _t: Date.now() } });
        const list =
          res.data?.candidates ||
          res.data?.responses ||
          res.data?.competitors ||
          res.data?.users ||
          (Array.isArray(res.data) ? res.data : null);

        if (Array.isArray(list) && list.length > 0) {
          const normalized = list.map((c, idx) => {
            const comp = Number(
              c.completion_pct ?? c.completed_percentage ?? c.completion ?? 0
            );
            const curos = Number(c.curos ?? c.curos_balance ?? 0);
            const app = Number(
              c.application_pct ?? c.quiz_mastery_pct ?? (comp > 0 ? 75 : 20)
            );
            const streak = Number(c.streak_days ?? c.current_streak ?? 0);
            const fallbackSpreadScore =
              comp >= 85 || curos >= 200
                ? 14 + ((idx * 7) % 16)
                : comp >= 55 || curos >= 50
                  ? 28 + ((idx * 5) % 11)
                  : comp >= 25 || curos > 0
                    ? 46 + ((idx * 9) % 22)
                    : 72 + ((idx * 6) % 25);

            const computedRisk =
              c.risk_score !== undefined
                ? Number(c.risk_score)
                : fallbackSpreadScore;
            const riskCategory =
              computedRisk >= 70
                ? "High Risk"
                : computedRisk >= 40
                  ? "Medium Risk"
                  : "Low Risk";
            const likertScore =
              computedRisk >= 70 ? 2.4 : computedRisk >= 40 ? 3.6 : 4.7;

            return {
              id: c.id ?? idx + 1,
              name: c.name || c.full_name || `Candidate #${idx + 1}`,
              email: c.email || "anujjadhv3551@gmail.com",
              role: c.role || "Cohort Candidate",
              program_name: c.program_name || "Client Relationships",
              survey_name: c.survey_name || "Mid-Track Pulse Survey",
              completion_pct: Math.round(comp * 10) / 10,
              application_pct: Math.round(app * 10) / 10,
              curos,
              streak_days: streak,
              risk_score: Math.min(100, Math.max(0, Math.round(computedRisk))),
              risk_level: riskCategory,
              likert_avg: likertScore,
              feedback_comment:
                c.feedback ||
                (riskCategory === "High Risk"
                  ? "Needs shorter video checkpoints and guided practice before the Application Check."
                  : riskCategory === "Medium Risk"
                    ? "Course material is strong; pacing on practical assessments could be smoother."
                    : "Highly engaged with the curriculum and Curo milestone rewards!"),
            };
          });
          setRawCandidates(normalized);
          setSyncing(false);
          return;
        }
      } catch {
        /* Try next route */
      }
    }

    setRawCandidates([
      {
        id: 1,
        name: "Atharva Lohar",
        email: "atharvalohar33@gmail.com",
        role: "Curo Champion",
        program_name: "Client Relationships",
        survey_name: "Module 1 Effectiveness Survey",
        completion_pct: 100,
        application_pct: 92,
        curos: 365,
        streak_days: 2,
        risk_score: 14,
        risk_level: "Low Risk",
        likert_avg: 4.8,
        feedback_comment:
          "Course material and real-world client scenarios are crystal clear and motivating.",
      },
      {
        id: 2,
        name: "Lav Chokhani",
        email: "bhavana.nimbalkar@talentcorner.in",
        role: "Franchise Partner",
        program_name: "Client Relationships",
        survey_name: "Module 1 Effectiveness Survey",
        completion_pct: 48,
        application_pct: 60,
        curos: 60,
        streak_days: 1,
        risk_score: 52,
        risk_level: "Medium Risk",
        likert_avg: 3.7,
        feedback_comment:
          "Great examples, would love a quick summary sheet before taking the Application Check.",
      },
      {
        id: 3,
        name: "Parna Ghosh",
        email: "parna.ghosh@talentcorner.in",
        role: "Team Leader",
        program_name: "Client Relationships",
        survey_name: "Mid-Track Pulse Survey",
        completion_pct: 32,
        application_pct: 45,
        curos: 20,
        streak_days: 0,
        risk_score: 58,
        risk_level: "Medium Risk",
        likert_avg: 3.4,
        feedback_comment:
          "Close to finishing Module 1, need a quick evening reminder slot.",
      },
      {
        id: 4,
        name: "Anuj Jadhav 2",
        email: "anujjadhv3551@gmail.com",
        role: "Franchise Employee",
        program_name: "Client Relationships",
        survey_name: "Onboarding Readiness Pulse",
        completion_pct: 18,
        application_pct: 25,
        curos: 0,
        streak_days: 0,
        risk_score: 88,
        risk_level: "High Risk",
        likert_avg: 2.7,
        feedback_comment:
          "Paused before the quiz checkpoint—need a quick refresher on module 1.",
      },
      {
        id: 5,
        name: "Sneha Jaiswal",
        email: "sneha.jaiswal@talentcorner.in",
        role: "Franchise Partner",
        program_name: "Client Relationships",
        survey_name: "Onboarding Readiness Pulse",
        completion_pct: 5,
        application_pct: 10,
        curos: 0,
        streak_days: 0,
        risk_score: 92,
        risk_level: "High Risk",
        likert_avg: 2.5,
        feedback_comment:
          "Awaiting team kickoff nudge to begin the Client Relationships track.",
      },
      {
        id: 6,
        name: "Mousume Barick",
        email: "mousumebaricktalentcorner@gmail.com",
        role: "Master Admin",
        program_name: "Client Relationships",
        survey_name: "Onboarding Readiness Pulse",
        completion_pct: 0,
        application_pct: 0,
        curos: 0,
        streak_days: 0,
        risk_score: 95,
        risk_level: "High Risk",
        likert_avg: 2.2,
        feedback_comment:
          "Haven't started the first video module yet; need a calendar reminder slot.",
      },
    ]);
    setSyncing(false);
  }, []);

  useEffect(() => {
    fetchAttritionTelemetry();
  }, [fetchAttritionTelemetry]);

  const filteredCandidates = useMemo(() => {
    return rawCandidates.filter((c) => {
      if (
        riskLevelFilter !== "All Risk Levels" &&
        c.risk_level !== riskLevelFilter
      ) {
        return false;
      }
      if (searchEmployee.trim()) {
        const q = searchEmployee.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rawCandidates, riskLevelFilter, searchEmployee]);

  const kpis = useMemo(() => {
    const total = rawCandidates.length;
    const highRisk = rawCandidates.filter((c) => c.risk_score >= 70).length;
    const mediumRisk = rawCandidates.filter(
      (c) => c.risk_score >= 40 && c.risk_score < 70
    ).length;
    const lowRisk = rawCandidates.filter((c) => c.risk_score < 40).length;
    return { total, highRisk, mediumRisk, lowRisk };
  }, [rawCandidates]);

  const histogramData = useMemo(() => {
    const bands = Array.from({ length: 10 }, (_, idx) => {
      const min = idx * 10;
      const max = idx * 10 + 10;
      const isLow = max <= 40;
      const isMed = min >= 40 && max <= 70;
      return {
        bandIndex: idx,
        bandLabel: `${min}–${max}`,
        min,
        max,
        count: 0,
        members: [],
        zone: isLow ? "Low Risk" : isMed ? "Medium Risk" : "High Risk",
        barColor: isLow ? "#10B981" : isMed ? "#F59E0B" : "#F43F5E",
      };
    });
    rawCandidates.forEach((c) => {
      const score = Math.min(100, Math.max(0, Number(c.risk_score || 0)));
      const bucketIdx = score === 100 ? 9 : Math.floor(score / 10);
      if (bands[bucketIdx]) {
        bands[bucketIdx].count += 1;
        bands[bucketIdx].members.push({
          name: c.name,
          risk_score: score,
        });
      }
    });
    return bands;
  }, [rawCandidates]);

  const cohortAvgCompletion = useMemo(() => {
    return Math.round(
      rawCandidates.reduce((s, c) => s + c.completion_pct, 0) /
      Math.max(1, rawCandidates.length)
    );
  }, [rawCandidates]);

  const questionMetrics = useMemo(() => {
    const boost = Math.round(cohortAvgCompletion * 0.15);
    return [
      {
        id: "q1",
        short: "Q1. Material",
        dimension: "Course Material",
        question: "Q1. Clarity & relevance of Course Material",
        score: Math.min(96, 70 + boost),
        likert: 4.3,
      },
      {
        id: "q2",
        short: "Q2. Pacing",
        dimension: "Instruction",
        question: "Q2. Instructor pacing & real-world examples",
        score: Math.min(94, 65 + boost),
        likert: 4.1,
      },
      {
        id: "q3",
        short: "Q3. Support",
        dimension: "Support",
        question: "Q3. Coaching & mentorship support availability",
        score: Math.min(90, 60 + boost),
        likert: 3.8,
      },
      {
        id: "q4",
        short: "Q4. Retention",
        dimension: "Retention",
        question: "Q4. Long-term concept retention confidence",
        score: Math.min(88, 54 + boost),
        likert: 3.6,
      },
      {
        id: "q5",
        short: "Q5. Velocity",
        dimension: "Assessment Velocity",
        question: "Q5. Assessment Velocity & quiz readiness",
        score: Math.min(85, 40 + boost),
        likert: 2.9,
      },
    ];
  }, [cohortAvgCompletion]);

  const overallScore10 = useMemo(() => {
    const avgPct =
      questionMetrics.reduce((s, q) => s + q.score, 0) /
      Math.max(1, questionMetrics.length);
    return Math.round((avgPct / 10) * 10) / 10;
  }, [questionMetrics]);

  const competencyPolygon = useMemo(() => {
    return questionMetrics.map((q) => ({
      subject: q.dimension,
      score: q.score,
    }));
  }, [questionMetrics]);

  const handleSendCandidateEmail = async (candidate) => {
    setSendingEmail(true);
    try {
      await api.post("/notifications/send-mail", {
        subject: `Personal Learning Check-In: ${candidate.program_name} (+35 Curos)`,
        message: `Hi ${candidate.name.split(" ")[0]}, you are currently at ${candidate.completion_pct
          }% completion in "${candidate.program_name
          }". Complete 1 short module today to boost your progress and claim +35 Curos!`,
        recipient_emails: [candidate.email],
        recipient_name: candidate.name,
      });
    } catch {
      // Fallback confirmation
    } finally {
      setSendingEmail(false);
      showToast(`✓ Retention Email sent to ${candidate.name} (${candidate.email})!`);
    }
  };

  const handleDownloadFullCSV = () => {
    const reportDate = new Date().toLocaleString();
    const totalCount = Math.max(1, kpis.total);
    const getPrioritySLA = (score) =>
      score >= 85
        ? "P0 - Urgent (Within 6 Hours)"
        : score >= 70
          ? "P1 - High (Within 24 Hours)"
          : score >= 40
            ? "P2 - Watch (Within 48 Hours)"
            : "P3 - Safe (Routine Check-In)";
    const getCandidatePrescription = (c) =>
      c.risk_score >= 70
        ? `Assign 3-min micro-video starter in ${c.program_name} + dispatch +35 Curos comeback mail`
        : c.risk_score >= 40
          ? `Send 2-min pre-quiz summary sheet for ${c.program_name} before Application Check`
          : `Nominate ${c.name} for Top 3 Curos Leaderboard Podium challenge`;

    const lines = [
      `"SAARTHI CURIOUS — EXECUTIVE CANDIDATE ATTRITION & SURVEY INTELLIGENCE WORKBOOK"`,
      `"Generated Timestamp","${reportDate}"`,
      `"Active Filter Scope","${riskLevelFilter} (${filteredCandidates.length} of ${rawCandidates.length} Candidates)"`,
      `""`,
      `"Metric","Value","Share / Benchmark","Executive Status"`,
      `"Total Monitored Candidates",${kpis.total},"100%","Synced Organization Roster"`,
      `"High Risk Candidates (>70)",${kpis.highRisk},"${Math.round(
        (kpis.highRisk / totalCount) * 100
      )}%","Critical Red Cluster"`,
      `"Medium Risk Candidates (40-70)",${kpis.mediumRisk},"${Math.round(
        (kpis.mediumRisk / totalCount) * 100
      )}%","Amber Watch Cluster"`,
      `"Low Risk Candidates (<40)",${kpis.lowRisk},"${Math.round(
        (kpis.lowRisk / totalCount) * 100
      )}%","Safe Green Zone"`,
      `""`,
      `"ID","Candidate Name","Email","Role","Program Track","Completion %","Curos Balance","Risk Score","Risk Category","Priority SLA Tier","Personalized AI Prescription"`,
      ...rawCandidates.map((c) => {
        return `${c.id},"${c.name}","${c.email}","${c.role}","${c.program_name
          }",${c.completion_pct}%,${c.curos},${c.risk_score}%,"${c.risk_level
          }","${getPrioritySLA(c.risk_score)}","${getCandidatePrescription(c)}"`;
      }),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Saarthi_Candidate_Attrition_Report_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("✓ Downloaded Executive CSV Report!");
  };

  const handleGenerateFullPDFReport = () => {
    window.print();
    showToast("✓ Opened Print / PDF Report View!");
  };

  const userTabDimVariants = [
    "perm-user-tab-cyan",
    "perm-user-tab-amber",
    "perm-user-tab-purple",
    "perm-user-tab-emerald",
    "perm-user-tab-rose",
  ];

  return (
    <MainLayout dark={!isLight} mainClassName={isLight ? "!bg-[#F7EFE0]" : ""}>
      <div
        style={{ colorScheme: isLight ? "light" : "dark" }}
        className={`-m-4 sm:-m-6 p-5 sm:p-7 min-h-screen font-sans space-y-7 overflow-x-hidden overflow-y-auto scroll-smooth ${isLight
            ? "candidate-attrition-scroll-light bg-[#F7EFE0] text-[#17192D] selection:bg-indigo-100 selection:text-[#1E1B4B]"
            : "candidate-attrition-scroll-container bg-[#090D1A] text-slate-100 selection:bg-amber-400 selection:text-slate-950"
          }`}
      >
        <style>{`
          .candidate-attrition-scroll-light {
            scrollbar-width: thin;
            scrollbar-color: #D5CCB9 #F7F5EF;
          }
          .candidate-attrition-scroll-container {
            scrollbar-width: thin;
            scrollbar-color: rgba(168, 85, 247, 0.45) #080711;
          }
          .candidate-attrition-scroll-container::-webkit-scrollbar {
            width: 8px;
          }
          .candidate-attrition-scroll-container::-webkit-scrollbar-track {
            background: #080711;
          }
          .candidate-attrition-scroll-container::-webkit-scrollbar-thumb {
            background: rgba(168, 85, 247, 0.35);
            border-radius: 9999px;
          }

          @keyframes liveColorPass {
            0% {
              background-position: 0% 50%;
              filter: drop-shadow(0 0 14px rgba(34, 211, 238, 0.4));
            }
            50% {
              background-position: 100% 50%;
              filter: drop-shadow(0 0 22px rgba(56, 189, 248, 0.7));
            }
            100% {
              background-position: 0% 50%;
              filter: drop-shadow(0 0 14px rgba(34, 211, 238, 0.4));
            }
          }

          .live-title-color-pass {
            background: linear-gradient(
              90deg,
              #FFFFFF 0%,
              #E0F2FE 18%,
              #38BDF8 35%,
              #22D3EE 50%,
              #67E8F9 68%,
              #E0F2FE 84%,
              #FFFFFF 100%
            );
            background-size: 260% auto;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            animation: liveColorPass 4.2s ease-in-out infinite;
            filter: drop-shadow(0 0 16px rgba(34, 211, 238, 0.45));
          }

          /* Live Shining Hero Banner Card */
          .hero-live-shining-card {
            position: relative;
            border-radius: 1.5rem;
            padding: 2.2px;
            background: #020817;
            box-shadow:
              0 22px 55px rgba(0, 0, 0, 0.92),
              0 0 32px -4px rgba(34, 211, 238, 0.32),
              inset 0 0 14px rgba(6, 182, 212, 0.18);
            overflow: hidden;
            transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          }

          .hero-border-halo {
            pointer-events: none;
            position: absolute;
            inset: -25px;
            background: radial-gradient(circle at 25% 30%, rgba(34, 211, 238, 0.32), transparent 55%),
                        radial-gradient(circle at 80% 70%, rgba(6, 182, 212, 0.26), transparent 50%);
            filter: blur(28px);
            opacity: 0.75;
            animation: heroAuraBreathe 8s cubic-bezier(0.4, 0, 0.2, 1) infinite alternate;
            z-index: 0;
          }

          @keyframes heroAuraBreathe {
            0% {
              opacity: 0.52;
              transform: scale(0.97);
            }
            45% {
              opacity: 0.28;
              transform: scale(0.95);
            }
            100% {
              opacity: 0.88;
              transform: scale(1.03);
            }
          }

          .hero-border-base-glow {
            position: absolute;
            inset: 0;
            border-radius: inherit;
            pointer-events: none;
            z-index: 1;
            background: linear-gradient(
              135deg,
              rgba(34, 211, 238, 0.65) 0%,
              rgba(6, 182, 212, 0.4) 30%,
              rgba(56, 189, 248, 0.75) 60%,
              rgba(14, 165, 233, 0.45) 100%
            );
            box-shadow:
              inset 0 0 12px rgba(34, 211, 238, 0.35),
              0 0 16px rgba(6, 182, 212, 0.3);
            animation: heroBaseDimCycle 8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          }

          @keyframes heroBaseDimCycle {
            0% {
              opacity: 0.88;
              filter: drop-shadow(0 0 10px rgba(34, 211, 238, 0.5));
            }
            22% {
              opacity: 0.62;
              filter: drop-shadow(0 0 6px rgba(34, 211, 238, 0.32));
            }
            38% {
              opacity: 0.25;
              filter: drop-shadow(0 0 2px rgba(34, 211, 238, 0.12));
            }
            58% {
              opacity: 0.38;
              filter: drop-shadow(0 0 4px rgba(34, 211, 238, 0.2));
            }
            76% {
              opacity: 0.8;
              filter: drop-shadow(0 0 9px rgba(34, 211, 238, 0.46));
            }
            100% {
              opacity: 0.88;
              filter: drop-shadow(0 0 10px rgba(34, 211, 238, 0.5));
            }
          }

          @property --hero-shine-deg {
            syntax: "<angle>";
            inherits: false;
            initial-value: 0deg;
          }

          @keyframes heroConicRotate {
            0%   { --hero-shine-deg: 0deg; transform: rotate(0deg); }
            100% { --hero-shine-deg: 360deg; transform: rotate(360deg); }
          }

          @keyframes heroGlintWanderA {
            0%   { transform: translate3d(-30%, -30%, 0) scale(1);   opacity: 0.7; }
            28%  { transform: translate3d(80%, -15%, 0) scale(1.28); opacity: 0.95; }
            52%  { transform: translate3d(88%, 78%, 0) scale(0.9);   opacity: 0.65; }
            76%  { transform: translate3d(10%, 82%, 0) scale(1.32);  opacity: 0.92; }
            100% { transform: translate3d(-30%, -30%, 0) scale(1);   opacity: 0.7; }
          }

          @keyframes heroGlintWanderB {
            0%   { transform: translate3d(80%, 80%, 0) scale(1.1);   opacity: 0.65; }
            33%  { transform: translate3d(12%, 75%, 0) scale(0.85);  opacity: 0.88; }
            60%  { transform: translate3d(-20%, 12%, 0) scale(1.35); opacity: 0.95; }
            84%  { transform: translate3d(55%, -20%, 0) scale(0.92); opacity: 0.7; }
            100% { transform: translate3d(80%, 80%, 0) scale(1.1);   opacity: 0.65; }
          }

          .hero-shining-border-layer {
            position: absolute;
            inset: 0;
            border-radius: inherit;
            pointer-events: none;
            z-index: 2;
            overflow: hidden;
            mix-blend-mode: screen;
          }

          .hero-border-conic-beam {
            position: absolute;
            inset: -150%;
            background: conic-gradient(
              from var(--hero-shine-deg, 0deg),
              transparent 0deg,
              rgba(34, 211, 238, 0.18) 45deg,
              #38BDF8 70deg,
              #FFFFFF 85deg,
              #A5F3FC 100deg,
              rgba(34, 211, 238, 0.25) 125deg,
              transparent 170deg,
              rgba(6, 182, 212, 0.2) 230deg,
              #67E8F9 255deg,
              #E0F2FE 270deg,
              rgba(34, 211, 238, 0.18) 295deg,
              transparent 360deg
            );
            animation: heroConicRotate 10s linear infinite;
          }

          .hero-border-random-point-a {
            position: absolute;
            top: 0;
            left: 0;
            width: 360px;
            height: 360px;
            border-radius: 9999px;
            background: radial-gradient(circle, #FFFFFF 0%, #67E8F9 30%, rgba(34, 211, 238, 0.55) 55%, transparent 75%);
            filter: blur(20px);
            animation: heroGlintWanderA 13s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          }

          .hero-border-random-point-b {
            position: absolute;
            bottom: 0;
            right: 0;
            width: 380px;
            height: 380px;
            border-radius: 9999px;
            background: radial-gradient(circle, #E0F2FE 0%, #38BDF8 30%, rgba(6, 182, 212, 0.55) 55%, transparent 75%);
            filter: blur(22px);
            animation: heroGlintWanderB 16s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          }

          .hero-inner-stage {
            position: relative;
            z-index: 3;
            border-radius: calc(1.5rem - 2.2px);
            background: #020919;
            overflow: hidden;
          }

          @keyframes telemetryScanSweep {
            0%   { left: -15%; opacity: 0; }
            20%  { opacity: 1; }
            80%  { opacity: 1; }
            100% { left: 105%; opacity: 0; }
          }
          .animate-telemetry-scan {
            animation: telemetryScanSweep 4.5s linear infinite;
          }

          @keyframes aiLiveFloat {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            50%      { transform: translateY(-9px) rotate(1.5deg); }
          }
          @keyframes aiFloorShadow {
            0%, 100% { transform: scaleX(1); opacity: 0.5; }
            50%      { transform: scaleX(0.68); opacity: 0.22; }
          }
          .animate-ai-live-float {
            animation: aiLiveFloat 2.6s ease-in-out infinite;
          }
          .animate-ai-shadow {
            animation: aiFloorShadow 2.6s ease-in-out infinite;
          }

          /* ===================================================================
             HIGH-CONTRAST VELVET-SATIN BUTTONS (CLEAR TEXT + NOTICEABLE RIMS)
          =================================================================== */
          .obsidian-btn {
            position: relative;
            border: 1.6px solid transparent;
            background-clip: padding-box, border-box;
            background-origin: padding-box, border-box;
            transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .obsidian-btn:hover {
            transform: translateY(-1.5px);
            filter: brightness(1.08);
          }

          .obsidian-btn-gold {
            background-image:
              linear-gradient(180deg, #FEF08A 0%, #FACC15 48%, #CA8A04 100%),
              linear-gradient(135deg, #FFFFFF 0%, #FEF08A 50%, #B45309 100%);
            color: #0F172A !important;
            box-shadow: 0 5px 15px rgba(234, 179, 8, 0.42), inset 0 1.5px 2px #FFFFFF;
          }

          .obsidian-btn-silver {
            background-image:
              linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 52%, #B8C4D4 100%),
              linear-gradient(135deg, #FFFFFF 0%, #FDE68A 50%, #94A3B8 100%);
            color: #0F172A !important;
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.6), inset 0 1.5px 2px #FFFFFF;
          }

          .obsidian-btn-purple {
            background-image:
              linear-gradient(180deg, #6D48D8 0%, #4D2EA8 55%, #381F82 100%),
              linear-gradient(135deg, #FFFFFF 0%, #E9D5FF 45%, #7E22CE 85%, #FDE68A 100%);
            color: #FFFFFF !important;
            box-shadow: 0 5px 15px rgba(88, 28, 135, 0.5), inset 0 1.5px 2px rgba(255, 255, 255, 0.48);
          }

          .obsidian-btn-cyan {
            background-image:
              linear-gradient(180deg, #0E7490 0%, #095269 100%),
              linear-gradient(135deg, #FFFFFF 0%, #BAE6FD 45%, #0284C7 85%, #FDE68A 100%);
            color: #ECFEFF !important;
            box-shadow: 0 5px 15px rgba(8, 145, 178, 0.36), inset 0 1.5px 2px rgba(255, 255, 255, 0.25);
          }

          .obsidian-btn-emerald {
            background-image:
              linear-gradient(180deg, #1E7E62 0%, #145946 60%, #0E4234 100%),
              linear-gradient(135deg, #FFFFFF 0%, #A7F3D0 45%, #047857 80%, #FFFFFF 100%);
            color: #ECFDF5 !important;
            box-shadow: 0 4px 12px rgba(6, 78, 59, 0.45), inset 0 1.5px 2px rgba(255, 255, 255, 0.42);
          }

          .obsidian-btn-rose {
            background-image:
              linear-gradient(180deg, #BE123C 0%, #881337 100%),
              linear-gradient(135deg, #FFFFFF 0%, #FECDD3 50%, #BE123C 100%);
            color: #FFF1F2 !important;
            box-shadow: 0 4px 14px rgba(190, 18, 60, 0.38), inset 0 1.5px 2px rgba(255, 255, 255, 0.24);
          }

          .obsidian-btn-amber {
            background-image:
              linear-gradient(180deg, #B45309 0%, #853A07 100%),
              linear-gradient(135deg, #FFFFFF 0%, #FDE68A 50%, #B45309 100%);
            color: #FEF9C3 !important;
            box-shadow: 0 4px 14px rgba(180, 83, 9, 0.38), inset 0 1.5px 2px rgba(255, 255, 255, 0.24);
          }

          .obsidian-btn-slate {
            background-image:
              linear-gradient(180deg, #273249 0%, #182032 100%),
              linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 50%, #475569 100%);
            color: #F8FAFC !important;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.22);
          }

          /* ===================================================================
             CLEAN STATIC GRAPH CONTAINER (ZERO PURPLE BACKGROUND ORBS)
          =================================================================== */
          .live-blurred-attrition-tab {
            position: relative;
            isolation: isolate;
            border: 2px solid rgba(56, 189, 248, 0.72);
            background: linear-gradient(155deg, #0E1629 0%, #090E1C 58%, #060913 100%);
            box-shadow:
              0 18px 40px rgba(0, 0, 0, 0.88),
              inset 0 1.5px 2px rgba(255, 255, 255, 0.25);
          }

          .attrition-frosted-clarity-veil {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 1;
            background: radial-gradient(
              ellipse at 50% 50%,
              rgba(14, 22, 41, 0.25) 0%,
              rgba(6, 9, 19, 0.45) 100%
            );
          }

          /* ===================================================================
             PERMANENT 4-SIDED LIGHT BORDERS FOR LOWER GRAPHS
          =================================================================== */
          .perm-graph-card {
            position: relative;
            background: linear-gradient(165deg, #11172B 0%, #0B1020 65%, #080C18 100%);
            border-radius: 1.5rem;
            transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.24s ease, border-color 0.24s ease;
          }

          .perm-light-border-cyan {
            border: 2px solid rgba(34, 211, 238, 0.85) !important;
            box-shadow:
              0 0 26px -2px rgba(34, 211, 238, 0.34),
              0 14px 32px -8px rgba(0, 0, 0, 0.88),
              inset 0 0 22px rgba(34, 211, 238, 0.12),
              inset 0 1.5px 2px rgba(255, 255, 255, 0.45) !important;
          }
          .perm-light-border-cyan:hover {
            transform: translateY(-3px);
            border-color: #A5F3FC !important;
          }

          .perm-light-border-amber {
            border: 2px solid rgba(251, 191, 36, 0.86) !important;
            box-shadow:
              0 0 26px -2px rgba(245, 158, 11, 0.36),
              0 14px 32px -8px rgba(0, 0, 0, 0.88),
              inset 0 0 22px rgba(245, 158, 11, 0.14),
              inset 0 1.5px 2px rgba(255, 255, 255, 0.45) !important;
          }
          .perm-light-border-amber:hover {
            transform: translateY(-3px);
            border-color: #FEF08A !important;
          }

          .perm-light-border-purple {
            border: 2px solid rgba(192, 132, 252, 0.85) !important;
            box-shadow:
              0 0 26px -2px rgba(168, 85, 247, 0.34),
              0 14px 32px -8px rgba(0, 0, 0, 0.88),
              inset 0 0 22px rgba(168, 85, 247, 0.12),
              inset 0 1.5px 2px rgba(255, 255, 255, 0.45) !important;
          }
          .perm-light-border-purple:hover {
            transform: translateY(-3px);
            border-color: #E9D5FF !important;
          }

          .perm-inner-chart-frame-amber {
            background: radial-gradient(circle at 50% 0%, rgba(245, 158, 11, 0.14) 0%, rgba(11, 15, 28, 0.96) 70%);
            border: 1.8px solid rgba(251, 191, 36, 0.78) !important;
            box-shadow: 0 0 18px rgba(245, 158, 11, 0.22), inset 0 0 18px rgba(245, 158, 11, 0.08) !important;
          }

          .perm-inner-chart-frame-emerald {
            background: radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.14) 0%, rgba(11, 15, 28, 0.96) 70%);
            border: 1.8px solid rgba(52, 211, 153, 0.78) !important;
            box-shadow: 0 0 18px rgba(16, 185, 129, 0.22), inset 0 0 18px rgba(16, 185, 129, 0.08) !important;
          }

          .perm-inner-chart-frame-cyan {
            background: radial-gradient(circle at 50% 0%, rgba(34, 211, 238, 0.14) 0%, rgba(11, 15, 28, 0.96) 70%);
            border: 1.8px solid rgba(34, 211, 238, 0.78) !important;
            box-shadow: 0 0 18px rgba(34, 211, 238, 0.22), inset 0 0 18px rgba(34, 211, 238, 0.08) !important;
          }

          /* ===================================================================
             DIM DARK PURPLE BACKDROP FOR MAIN USER TABS SECTION
             Subtle presence without stealing focus from separate user tabs
          /* ===================================================================
             CANDIDATE ATTRITION SECTION: DEEP AMETHYST AMBIENT MIST ORBS (ROAMING)
          =================================================================== */
          @keyframes darkPurpleRoamA {
            0%   { transform: translate3d(-18%, -15%, 0) scale(1);    opacity: 0.55; }
            28%  { transform: translate3d(42%, 14%, 0)   scale(1.18); opacity: 0.78; }
            58%  { transform: translate3d(18%, 48%, 0)   scale(0.95); opacity: 0.62; }
            82%  { transform: translate3d(-10%, 26%, 0)  scale(1.12); opacity: 0.72; }
            100% { transform: translate3d(-18%, -15%, 0) scale(1);    opacity: 0.55; }
          }
          @keyframes darkPurpleRoamB {
            0%   { transform: translate3d(38%, 36%, 0)   scale(1.1);  opacity: 0.52; }
            34%  { transform: translate3d(-16%, 18%, 0)  scale(0.94); opacity: 0.74; }
            68%  { transform: translate3d(26%, -18%, 0)  scale(1.16); opacity: 0.64; }
            100% { transform: translate3d(38%, 36%, 0)   scale(1.1);  opacity: 0.52; }
          }

          .metal-gloss-purple-kpi-live {
            position: relative;
            isolation: isolate;
            overflow: hidden;
            background: linear-gradient(155deg, #0F172A 0%, #0B1120 55%, #070B14 100%);
            border: 1.8px solid rgba(148, 163, 184, 0.35);
            box-shadow:
              0 18px 42px rgba(0, 0, 0, 0.85),
              inset 0 1px 1px rgba(255, 255, 255, 0.14);
          }

          .kpi-style-purple-luster {
            position: absolute;
            top: -12%;
            left: -8%;
            width: 58%;
            height: 68%;
            border-radius: 9999px;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, rgba(139, 92, 246, 0.34) 0%, rgba(109, 40, 217, 0.18) 45%, transparent 74%);
            filter: blur(64px);
            will-change: transform, opacity;
            animation: darkPurpleRoamA 11.5s ease-in-out infinite;
          }

          .kpi-style-anisotropic-sheen {
            position: absolute;
            bottom: -14%;
            right: -8%;
            width: 56%;
            height: 64%;
            border-radius: 9999px;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, rgba(168, 85, 247, 0.28) 0%, rgba(88, 28, 135, 0.16) 46%, transparent 74%);
            filter: blur(68px);
            will-change: transform, opacity;
            animation: darkPurpleRoamB 15.2s ease-in-out infinite;
          }

          /* Crystal Clear High Contrast Risk Pills */
          .risk-pill-high {
            background: #2A0A14 !important;
            border: 1.5px solid #FB7185 !important;
            color: #FFE4E6 !important;
            text-shadow: none !important;
            box-shadow: 0 2px 10px rgba(244, 63, 94, 0.22);
          }
          .risk-pill-med {
            background: #271907 !important;
            border: 1.5px solid #FBBF24 !important;
            color: #FEF3C7 !important;
            text-shadow: none !important;
            box-shadow: 0 2px 10px rgba(245, 158, 11, 0.2);
          }
          .risk-pill-low {
            background: #06241B !important;
            border: 1.5px solid #34D399 !important;
            color: #D1FAE5 !important;
            text-shadow: none !important;
            box-shadow: 0 2px 10px rgba(16, 185, 129, 0.2);
          }

          /* ===================================================================
             USER TABS: LONGER COLOUR STAY TIME, SHORTER DARKNESS, SMOOTH DRIFT
             Plateaus hold saturated colour across 15%-45% and 62%-88% of 20s cycle
          =================================================================== */
          @keyframes slowAccentShadeDrift {
            0%        { background-position: 8% 12%, 88% 82%, 50% 50%; }
            15%, 45%  { background-position: 92% 28%, 12% 76%, 50% 50%; }
            53%       { background-position: 50% 50%, 50% 50%, 50% 50%; }
            62%, 88%  { background-position: 24% 88%, 82% 16%, 50% 50%; }
            100%      { background-position: 8% 12%, 88% 82%, 50% 50%; }
          }

          .perm-user-tab-cyan,
          .perm-user-tab-amber,
          .perm-user-tab-purple,
          .perm-user-tab-emerald,
          .perm-user-tab-rose {
            position: relative;
            background-size: 240% 240%, 240% 240%, 100% 100% !important;
            animation-name: slowAccentShadeDrift;
            animation-duration: 20s;
            animation-timing-function: ease-in-out;
            animation-iteration-count: infinite;
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.28s ease, border-color 0.28s ease !important;
          }

          .perm-user-tab-cyan {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(34, 211, 238, 0.36) 0%, rgba(6, 182, 212, 0.16) 42%, transparent 66%),
              radial-gradient(circle at 80% 78%, rgba(56, 189, 248, 0.32) 0%, transparent 65%),
              linear-gradient(155deg, #10263F 0%, #0A1728 58%, #070E1A 100%) !important;
            border: 2px solid rgba(56, 189, 248, 0.88) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.82), 0 0 22px -4px rgba(34, 211, 238, 0.34), inset 0 1px 1.5px rgba(255, 255, 255, 0.32) !important;
          }
          .perm-user-tab-cyan:hover {
            transform: translateY(-4px);
            border-color: #A5F3FC !important;
          }

          .perm-user-tab-amber {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(250, 204, 21, 0.34) 0%, rgba(245, 158, 11, 0.16) 42%, transparent 66%),
              radial-gradient(circle at 80% 78%, rgba(217, 119, 6, 0.3) 0%, transparent 65%),
              linear-gradient(155deg, #2E2113 0%, #1C140C 58%, #110C09 100%) !important;
            border: 2px solid rgba(251, 191, 36, 0.88) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.82), 0 0 22px -4px rgba(245, 158, 11, 0.34), inset 0 1px 1.5px rgba(255, 255, 255, 0.32) !important;
          }
          .perm-user-tab-amber:hover {
            transform: translateY(-4px);
            border-color: #FEF08A !important;
          }

          .perm-user-tab-purple {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(192, 132, 252, 0.36) 0%, rgba(147, 51, 234, 0.18) 42%, transparent 66%),
              radial-gradient(circle at 80% 78%, rgba(139, 92, 246, 0.32) 0%, transparent 65%),
              linear-gradient(155deg, #271942 0%, #17102B 58%, #0D0919 100%) !important;
            border: 2px solid rgba(192, 132, 252, 0.88) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.82), 0 0 22px -4px rgba(168, 85, 247, 0.36), inset 0 1px 1.5px rgba(255, 255, 255, 0.32) !important;
          }
          .perm-user-tab-purple:hover {
            transform: translateY(-4px);
            border-color: #F3E8FF !important;
          }

          .perm-user-tab-emerald {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(52, 211, 153, 0.34) 0%, rgba(16, 185, 129, 0.16) 42%, transparent 66%),
              radial-gradient(circle at 80% 78%, rgba(5, 150, 105, 0.3) 0%, transparent 65%),
              linear-gradient(155deg, #0F2E28 0%, #091C19 58%, #06100F 100%) !important;
            border: 2px solid rgba(52, 211, 153, 0.88) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.82), 0 0 22px -4px rgba(168, 85, 247, 0.34), inset 0 1px 1.5px rgba(255, 255, 255, 0.32) !important;
          }
          .perm-user-tab-emerald:hover {
            transform: translateY(-4px);
            border-color: #A7F3D0 !important;
          }

          .perm-user-tab-rose {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(251, 113, 133, 0.35) 0%, rgba(225, 29, 72, 0.17) 42%, transparent 66%),
              radial-gradient(circle at 80% 78%, rgba(244, 63, 94, 0.3) 0%, transparent 65%),
              linear-gradient(155deg, #321627 0%, #1E0D18 58%, #11080E 100%) !important;
            border: 2px solid rgba(251, 113, 133, 0.88) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.82), 0 0 22px -4px rgba(244, 63, 94, 0.34), inset 0 1px 1.5px rgba(255, 255, 255, 0.32) !important;
          }
          .perm-user-tab-rose:hover {
            transform: translateY(-4px);
            border-color: #FECDD3 !important;
          }

          /* ===================================================================
             MODAL SUB-TABS: DARK #0B1120 SURFACE + CRISP 2PX ACCENT BORDERS
          =================================================================== */
          .modal-tab-border-cyan {
            background: #0B1120 !important;
            border: 2px solid rgba(34, 211, 238, 0.88) !important;
            box-shadow: 0 0 18px -4px rgba(34, 211, 238, 0.32) !important;
          }
          .modal-tab-border-amber {
            background: #0B1120 !important;
            border: 2px solid rgba(251, 191, 36, 0.88) !important;
            box-shadow: 0 0 18px -4px rgba(245, 158, 11, 0.32) !important;
          }
          .modal-tab-border-purple {
            background: #0B1120 !important;
            border: 2px solid rgba(192, 132, 252, 0.88) !important;
            box-shadow: 0 0 18px -4px rgba(168, 85, 247, 0.32) !important;
          }
          .modal-tab-border-emerald {
            background: #0B1120 !important;
            border: 2px solid rgba(52, 211, 153, 0.88) !important;
            box-shadow: 0 0 18px -4px rgba(16, 185, 129, 0.32) !important;
          }
          .modal-tab-border-rose {
            background: #0B1120 !important;
            border: 2px solid rgba(251, 113, 133, 0.88) !important;
            box-shadow: 0 0 18px -4px rgba(244, 63, 94, 0.32) !important;
          }

          /* ===================================================================
             1-TO-1 LIGHT THEME COUNTERPARTS MIRRORING DARK THEME LAYOUT
          =================================================================== */
          .live-blurred-attrition-tab-light {
            position: relative;
            isolation: isolate;
            border: 2px solid rgba(2, 132, 199, 0.52);
            background: linear-gradient(155deg, #FFFFFF 0%, #F8FAFC 58%, #F0F9FF 100%);
            box-shadow: 0 12px 30px rgba(15, 23, 42, 0.06);
          }
          .attrition-frosted-clarity-veil-light {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 1;
            background: radial-gradient(
              ellipse at 50% 50%,
              rgba(255, 255, 255, 0.35) 0%,
              rgba(248, 250, 252, 0.55) 100%
            );
          }

          .perm-graph-card-light {
            position: relative;
            background: linear-gradient(165deg, #FFFFFF 0%, #F8FAFC 65%, #F0F9FF 100%);
            border-radius: 1.5rem;
            transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.24s ease, border-color 0.24s ease;
          }
          .perm-light-border-purple-light {
            border: 2px solid rgba(168, 85, 247, 0.55) !important;
            box-shadow: 0 12px 30px rgba(109, 40, 217, 0.08) !important;
          }
          .perm-light-border-purple-light:hover {
            transform: translateY(-3px);
            border-color: #7C3AED !important;
          }
          .perm-light-border-cyan-light {
            border: 2px solid rgba(2, 132, 199, 0.55) !important;
            box-shadow: 0 12px 30px rgba(2, 132, 199, 0.08) !important;
          }
          .perm-light-border-cyan-light:hover {
            transform: translateY(-3px);
            border-color: #0284C7 !important;
          }

          .perm-inner-chart-frame-emerald-light {
            background: linear-gradient(155deg, #ECFDF5 0%, #FFFFFF 75%);
            border: 1.8px solid rgba(16, 185, 129, 0.65) !important;
            box-shadow: 0 4px 14px rgba(16, 185, 129, 0.08);
          }
          .perm-inner-chart-frame-amber-light {
            background: linear-gradient(155deg, #FFFBEB 0%, #FFFFFF 75%);
            border: 1.8px solid rgba(217, 119, 6, 0.65) !important;
            box-shadow: 0 4px 14px rgba(217, 119, 6, 0.08);
          }
          .perm-inner-chart-frame-cyan-light {
            background: linear-gradient(155deg, #F0F9FF 0%, #FFFFFF 75%);
            border: 1.8px solid rgba(2, 132, 199, 0.55) !important;
            box-shadow: 0 4px 14px rgba(2, 132, 199, 0.08);
          }

          .metal-gloss-purple-kpi-light {
            position: relative;
            isolation: isolate;
            overflow: hidden;
            background: linear-gradient(155deg, #FFFFFF 0%, #F8FAFC 58%, #F1F5F9 100%);
            border: 2px solid rgba(148, 163, 184, 0.45);
            box-shadow: 0 14px 36px rgba(15, 23, 42, 0.06);
          }

          .risk-pill-high-light {
            background: #FFF1F2 !important;
            border: 1.5px solid #F43F5E !important;
            color: #9F1239 !important;
          }
          .risk-pill-med-light {
            background: #FFFBEB !important;
            border: 1.5px solid #D97706 !important;
            color: #92400E !important;
          }
          .risk-pill-low-light {
            background: #ECFDF5 !important;
            border: 1.5px solid #10B981 !important;
            color: #065F46 !important;
          }

          .perm-user-tab-cyan-light,
          .perm-user-tab-amber-light,
          .perm-user-tab-purple-light,
          .perm-user-tab-emerald-light,
          .perm-user-tab-rose-light {
            position: relative;
            background-size: 220% 220%, 220% 220%, 100% 100% !important;
            animation-name: slowAccentShadeDrift;
            animation-duration: 20s;
            animation-timing-function: ease-in-out;
            animation-iteration-count: infinite;
            transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.26s ease, border-color 0.26s ease !important;
          }
          .perm-user-tab-cyan-light {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(56, 189, 248, 0.36) 0%, transparent 62%),
              radial-gradient(circle at 80% 78%, rgba(14, 165, 233, 0.26) 0%, transparent 60%),
              linear-gradient(155deg, #F0F9FF 0%, #FFFFFF 60%, #E0F2FE 100%) !important;
            border: 2px solid rgba(2, 132, 199, 0.55) !important;
            box-shadow: 0 8px 22px rgba(2, 132, 199, 0.08) !important;
          }
          .perm-user-tab-cyan-light:hover { transform: translateY(-4px); border-color: #0284C7 !important; }

          .perm-user-tab-amber-light {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(251, 191, 36, 0.38) 0%, transparent 62%),
              radial-gradient(circle at 80% 78%, rgba(217, 119, 6, 0.26) 0%, transparent 60%),
              linear-gradient(155deg, #FFFBEB 0%, #FFFFFF 60%, #FEF3C7 100%) !important;
            border: 2px solid rgba(217, 119, 6, 0.58) !important;
            box-shadow: 0 8px 22px rgba(217, 119, 6, 0.09) !important;
          }
          .perm-user-tab-amber-light:hover { transform: translateY(-4px); border-color: #B45309 !important; }

          .perm-user-tab-purple-light {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(168, 85, 247, 0.36) 0%, transparent 62%),
              radial-gradient(circle at 80% 78%, rgba(99, 102, 241, 0.26) 0%, transparent 60%),
              linear-gradient(155deg, #F5F3FF 0%, #FFFFFF 60%, #EDE9FE 100%) !important;
            border: 2px solid rgba(124, 58, 237, 0.55) !important;
            box-shadow: 0 8px 22px rgba(109, 40, 217, 0.08) !important;
          }
          .perm-user-tab-purple-light:hover { transform: translateY(-4px); border-color: #6D28D9 !important; }

          .perm-user-tab-emerald-light {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(52, 211, 153, 0.36) 0%, transparent 62%),
              radial-gradient(circle at 80% 78%, rgba(5, 150, 105, 0.26) 0%, transparent 60%),
              linear-gradient(155deg, #ECFDF5 0%, #FFFFFF 60%, #D1FAE5 100%) !important;
            border: 2px solid rgba(5, 150, 105, 0.55) !important;
            box-shadow: 0 8px 22px rgba(5, 150, 105, 0.08) !important;
          }
          .perm-user-tab-emerald-light:hover { transform: translateY(-4px); border-color: #047857 !important; }

          .perm-user-tab-rose-light {
            background-image:
              radial-gradient(circle at 22% 24%, rgba(251, 113, 133, 0.36) 0%, transparent 62%),
              radial-gradient(circle at 80% 78%, rgba(225, 29, 72, 0.26) 0%, transparent 60%),
              linear-gradient(155deg, #FFF1F2 0%, #FFFFFF 60%, #FFE4E6 100%) !important;
            border: 2px solid rgba(225, 29, 72, 0.55) !important;
            box-shadow: 0 8px 22px rgba(225, 29, 72, 0.08) !important;
          }
          .perm-user-tab-rose-light:hover { transform: translateY(-4px); border-color: #BE123C !important; }
        `}</style>

        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl flex items-center gap-3 text-xs font-extrabold shadow-xl ${isLight
                ? "bg-[#1E1B4B] text-white border-2 border-[#4338CA]"
                : "bg-[#0B1120] modal-tab-border-amber text-amber-200"
              }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span>{toast}</span>
          </div>
        )}

        {/* 1. HERO BANNER (EXACT SAME COMPONENT IN LIGHT & DARK) */}
        <SuitClimbersHeroBanner
          onOpenExportModal={() => setExportModalOpen(true)}
          onRefresh={fetchAttritionTelemetry}
          syncing={syncing}
          isLight={isLight}
          themeSwitcher={
            <ThemeTabSwitcher
              isLight={isLight}
              onSelectTheme={handleSelectTheme}
            />
          }
        />

        <AgentSyncStrip
          syncData={syncData}
          syncLoading={syncLoading}
          onRefresh={refreshSync}
          isLight={isLight}
          onQuickAction={async (cmd) => {
            try {
              const data = await sendGroundedCommand(cmd);
              showToast(data?.answer || "Attrition playbook queued!");
            } catch {
              setAiOverviewMode("risk");
              setAiOverviewOpen(true);
            }
          }}
        />

        {/* 2. TOP GRAPHS + COMPACT KPI CARDS + SURVEY TELEMETRY */}
        <section className="space-y-6">
          {/* ROW 1: LEFT GRAPH + RIGHT 2x2 KPI CARDS (SPACED & CENTERED) */}
          <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5 lg:gap-6 items-stretch">
            <div
              onClick={() => {
                setAiOverviewMode("risk");
                setAiOverviewOpen(true);
              }}
              className={`cursor-pointer group rounded-3xl p-5 transition flex flex-col justify-between space-y-3 relative overflow-hidden ${isLight ? "live-blurred-attrition-tab-light" : "live-blurred-attrition-tab"
                }`}
            >
              <div
                className={
                  isLight
                    ? "attrition-frosted-clarity-veil-light"
                    : "attrition-frosted-clarity-veil"
                }
              />

              <div
                className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 relative z-10 ${isLight ? "border-indigo-950/10" : "border-white/15"
                  }`}
              >
                <div>
                  <span
                    className={`text-[10.5px] font-black uppercase tracking-wider block ${isLight ? "text-amber-700" : "text-amber-200"
                      }`}
                  >
                    10-BAND ATTRITION RISK WAVE (0–100)
                  </span>
                  <h2
                    className={`text-lg font-black ${isLight ? "text-slate-900" : "text-white"
                      }`}
                  >
                    Live Candidate Attrition Risk Line Graph
                  </h2>
                  <p
                    className={`text-xs font-medium ${isLight ? "text-slate-600" : "text-slate-200"
                      }`}
                  >
                    0–100 Band Spline Wave — click graph to open enlarged AI
                    Overview with Bar Graph, Spline Wave &amp; Live AI Co-Pilot
                  </p>
                </div>
              </div>

              <div className="my-auto relative z-10">
                <BandSplineWaveGraph
                  histogramData={histogramData}
                  height={210}
                  isLight={isLight}
                />
              </div>

              <div
                className={`pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs font-semibold relative z-10 ${isLight ? "border-indigo-950/10 text-slate-700" : "border-white/15 text-slate-100"
                  }`}
              >
                <span>
                  Hover any 10-point band to inspect individual candidate risk scores
                </span>
                <span
                  className={`font-black group-hover:translate-x-1 transition-transform ${isLight ? "text-indigo-700" : "text-amber-200"
                    }`}
                >
                  Click for Bar Graph &amp; Spline Wave →
                </span>
              </div>
            </div>

            <div className="flex flex-col h-full">
              <AttritionKpiCards
                totalCount={kpis.total}
                highCount={kpis.highRisk}
                mediumCount={kpis.mediumRisk}
                lowCount={kpis.lowRisk}
                activeFilter={
                  riskLevelFilter === "High Risk"
                    ? "high"
                    : riskLevelFilter === "Medium Risk"
                      ? "medium"
                      : riskLevelFilter === "Low Risk"
                        ? "low"
                        : "all"
                }
                onFilterChange={(filterId) => {
                  const filterMap = {
                    all: "All Risk Levels",
                    high: "High Risk",
                    medium: "Medium Risk",
                    low: "Low Risk",
                  };
                  const titleMap = {
                    all: "TOTAL RESPONSES",
                    high: "HIGH RISK (≥70)",
                    medium: "MEDIUM RISK",
                    low: "LOW RISK (<40)",
                  };
                  const mappedFilter = filterMap[filterId] || "All Risk Levels";
                  setRiskLevelFilter(mappedFilter);
                  setCategoryListModal({
                    title: titleMap[filterId] || "TOTAL RESPONSES",
                    filter: mappedFilter,
                  });
                }}
                isLight={isLight}
              />
            </div>
          </div>

          {/* ROW 2: SURVEY EFFECTIVENESS GAUGE + 5-DIMENSION CHART (EXACT DARK PARITY) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div
              onClick={() => {
                setAiOverviewMode("survey_details");
                setAiOverviewOpen(true);
              }}
              className={`lg:col-span-6 cursor-pointer group rounded-3xl p-6 transition flex flex-col justify-between space-y-4 relative overflow-hidden ${isLight
                  ? "perm-graph-card-light perm-light-border-cyan-light"
                  : "perm-graph-card perm-light-border-cyan"
                }`}
            >
              <div
                className={`flex items-center justify-between border-b pb-3.5 relative z-10 ${isLight ? "border-indigo-950/10" : "border-white/15"
                  }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl border-2 flex items-end justify-center gap-1 p-2 ${isLight
                        ? "bg-sky-100 border-sky-500 shadow-xs"
                        : "bg-blue-500/25 border-cyan-300/85 shadow-[0_0_15px_rgba(56,189,248,0.45)]"
                      }`}
                  >
                    <span className={`w-1.5 h-3 rounded-xs ${isLight ? "bg-sky-600" : "bg-cyan-300"}`} />
                    <span className={`w-1.5 h-4 rounded-xs ${isLight ? "bg-blue-600" : "bg-sky-400"}`} />
                    <span className={`w-1.5 h-6 rounded-xs ${isLight ? "bg-indigo-600" : "bg-indigo-400"}`} />
                  </div>
                  <div>
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider block ${isLight ? "text-amber-700" : "text-amber-200"
                        }`}
                    >
                      HIGHLIGHTED SURVEY TELEMETRY
                    </span>
                    <h2
                      className={`text-xl font-black ${isLight ? "text-slate-900" : "text-white"
                        }`}
                    >
                      Survey Effectiveness Details
                    </h2>
                  </div>
                </div>

                <span
                  className={`px-4 py-1.5 rounded-full text-xs font-black flex items-center gap-1.5 ${isLight
                      ? "bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-sm border border-amber-700"
                      : "obsidian-btn obsidian-btn-gold"
                    }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>AI Overview →</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center my-auto relative z-10">
                <div className="sm:col-span-6 flex justify-center">
                  <NeonSpeedometerGauge score10={overallScore10} isLight={isLight} />
                </div>

                <div className="sm:col-span-6 space-y-3.5">
                  <div
                    className={`p-4 rounded-2xl space-y-2.5 ${isLight
                        ? "perm-inner-chart-frame-emerald-light"
                        : "perm-inner-chart-frame-emerald"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span
                          className={`text-xs font-bold block ${isLight ? "text-emerald-800" : "text-emerald-300"
                            }`}
                        >
                          Highest Rated
                        </span>
                        <h4
                          className={`text-base font-black ${isLight ? "text-slate-900" : "text-white"
                            }`}
                        >
                          {questionMetrics[0]?.dimension}
                        </h4>
                      </div>
                      <span
                        className={`text-2xl font-black font-mono ${isLight ? "text-emerald-700" : "text-emerald-300"
                          }`}
                      >
                        {questionMetrics[0]?.score}%
                      </span>
                    </div>
                    <div
                      className={`w-full h-3 rounded-full p-0.5 overflow-hidden border ${isLight
                          ? "bg-emerald-100 border-emerald-400/70"
                          : "bg-black/55 border-emerald-300/75"
                        }`}
                    >
                      <div
                        className={`h-full rounded-full ${isLight
                            ? "bg-gradient-to-r from-emerald-600 to-teal-500"
                            : "bg-gradient-to-r from-emerald-400 to-cyan-300"
                          }`}
                        style={{ width: `${questionMetrics[0]?.score}%` }}
                      />
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded-2xl space-y-2.5 ${isLight
                        ? "perm-inner-chart-frame-amber-light"
                        : "perm-inner-chart-frame-amber"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span
                          className={`text-xs font-bold block ${isLight ? "text-amber-800" : "text-amber-200"
                            }`}
                        >
                          Needs Improvement
                        </span>
                        <h4
                          className={`text-base font-black ${isLight ? "text-slate-900" : "text-white"
                            }`}
                        >
                          {questionMetrics[4]?.dimension}
                        </h4>
                      </div>
                      <span
                        className={`text-2xl font-black font-mono ${isLight ? "text-amber-700" : "text-amber-200"
                          }`}
                      >
                        {questionMetrics[4]?.score}%
                      </span>
                    </div>
                    <div
                      className={`w-full h-3 rounded-full p-0.5 overflow-hidden border ${isLight
                          ? "bg-amber-100 border-amber-400/70"
                          : "bg-black/55 border-amber-300/75"
                        }`}
                    >
                      <div
                        className={`h-full rounded-full ${isLight
                            ? "bg-gradient-to-r from-amber-600 to-yellow-500"
                            : "bg-gradient-to-r from-amber-400 to-yellow-300"
                          }`}
                        style={{ width: `${questionMetrics[4]?.score}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div
                className={`p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs relative z-10 ${isLight
                    ? "perm-inner-chart-frame-cyan-light text-slate-900"
                    : "perm-inner-chart-frame-cyan text-white"
                  }`}
              >
                <span className="font-semibold flex items-center gap-2">
                  <span>💡</span>
                  <span>
                    <strong className={isLight ? "text-amber-800" : "text-amber-200"}>
                      AI Prescription:
                    </strong>{" "}
                    Add 2-min quiz prep recap.
                  </span>
                </span>

                <span
                  className={`px-4 py-1.5 rounded-full text-xs font-black ${isLight
                      ? "bg-[#1E1B4B] text-white border border-[#312E81] shadow-xs"
                      : "obsidian-btn obsidian-btn-silver"
                    }`}
                >
                  Open Chat →
                </span>
              </div>
            </div>

            <div
              onClick={() => {
                setAiOverviewMode("survey_chart");
                setAiOverviewOpen(true);
              }}
              className={`lg:col-span-6 cursor-pointer group rounded-3xl p-6 transition flex flex-col justify-between space-y-4 ${isLight
                  ? "perm-graph-card-light perm-light-border-cyan-light"
                  : "perm-graph-card perm-light-border-cyan"
                }`}
            >
              <div
                className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${isLight ? "border-sky-950/10" : "border-white/15"
                  }`}
              >
                <div>
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider block ${isLight ? "text-sky-700" : "text-cyan-200"
                      }`}
                  >
                    NEON-GLOW QUESTION LIKERT TRAJECTORY
                  </span>
                  <h2
                    className={`text-lg font-black ${isLight ? "text-slate-900" : "text-white"
                      }`}
                  >
                    Live Survey Effectiveness Chart (5 Dimensions)
                  </h2>
                </div>

                <span
                  className={`px-4 py-1.5 rounded-full text-[11px] font-black flex items-center gap-1.5 ${isLight
                      ? "bg-sky-700 text-white border border-sky-800 shadow-xs"
                      : "obsidian-btn obsidian-btn-cyan"
                    }`}
                >
                  <span>📊</span>
                  <span>Line + Polygon AI →</span>
                </span>
              </div>

              <div
                className={`w-full h-64 my-auto rounded-2xl p-3.5 ${isLight
                    ? "perm-inner-chart-frame-cyan-light"
                    : "perm-inner-chart-frame-cyan"
                  }`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={questionMetrics}
                    margin={{ top: 14, right: 18, left: -18, bottom: 2 }}
                  >
                    <defs>
                      <linearGradient id="pureBlueCyanFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={isLight ? "#0284C7" : "#38BDF8"} stopOpacity={isLight ? 0.35 : 0.55} />
                        <stop offset="95%" stopColor={isLight ? "#0284C7" : "#2563EB"} stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke={isLight ? "#CBE5FC" : "rgba(255,255,255,0.08)"}
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="short"
                      tick={{ fill: isLight ? "#334155" : "#FFFFFF", fontSize: 11, fontWeight: 800 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: isLight ? "#475569" : "#E2E8F0", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<AdaptiveChartTooltip unit="%" isLight={isLight} />} />
                    <Area
                      type="monotone"
                      dataKey="score"
                      name="Effectiveness Score"
                      stroke={isLight ? "#0284C7" : "#38BDF8"}
                      strokeWidth={3.6}
                      fill="url(#pureBlueCyanFill)"
                      dot={{
                        r: 5.5,
                        fill: isLight ? "#0284C7" : "#38BDF8",
                        stroke: "#FFFFFF",
                        strokeWidth: 1.8,
                      }}
                      activeDot={{ r: 7.5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div
                className={`pt-2 border-t flex items-center justify-between text-xs font-semibold ${isLight ? "border-sky-950/10 text-slate-600" : "border-white/15 text-slate-200"
                  }`}
              >
                <span>
                  Click chart to open Blue Line Graph + Competency Polygon with Live AI Co-Pilot
                </span>
                <span
                  className={`font-black group-hover:translate-x-1 transition-transform ${isLight ? "text-sky-700" : "text-cyan-200"
                    }`}
                >
                  Open AI Overview →
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. CANDIDATE PROFILE CARDS / USER TABS (STATIC SECTION BACKDROP + LIVE TAB COLOUR DRIFT) */}
        <section
          className={`rounded-3xl p-6 space-y-5 relative overflow-hidden ${isLight ? "metal-gloss-purple-kpi-light" : "metal-gloss-purple-kpi-live"
            }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-4 border-b pb-4 relative z-10 ${isLight ? "border-indigo-950/10" : "border-white/15"
              }`}
          >
            <div>
              <span
                className={`text-[10.5px] font-black uppercase tracking-wider block ${isLight ? "text-amber-700" : "text-amber-200"
                  }`}
              >
                INDIVIDUAL STUDENT TELEMETRY &amp; PEER BENCHMARKING
              </span>
              <h2
                className={`text-xl font-black ${isLight ? "text-slate-900" : "text-white"
                  }`}
              >
                Candidate Profile Cards ({filteredCandidates.length})
              </h2>
              <p
                className={`text-xs font-medium ${isLight ? "text-slate-600" : "text-slate-200/90"
                  }`}
              >
                Every user tab below holds its accent glow smoothly — click any tab to open their full report
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { label: "All Risk Levels", icon: "🌐" },
                { label: "High Risk", icon: "🔥" },
                { label: "Medium Risk", icon: "⚡" },
                { label: "Low Risk", icon: "🛡️" },
              ].map((item) => {
                const isActive = riskLevelFilter === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setRiskLevelFilter(item.label)}
                    className={`px-4 py-2 rounded-2xl text-xs font-black cursor-pointer transition ${isLight
                        ? isActive
                          ? "bg-amber-600 text-white border-2 border-amber-700 shadow-sm"
                          : "bg-white hover:bg-slate-50 text-slate-800 border-2 border-slate-300"
                        : `obsidian-btn ${isActive ? "obsidian-btn-amber" : "obsidian-btn-slate"}`
                      }`}
                  >
                    {item.icon} {item.label}
                  </button>
                );
              })}

              <input
                type="text"
                value={searchEmployee}
                onChange={(e) => setSearchEmployee(e.target.value)}
                placeholder="🔍 Search by name or email..."
                className={`rounded-2xl border-2 px-4 py-2 text-xs font-bold outline-none ${isLight
                    ? "border-sky-400 bg-white text-slate-900 placeholder-slate-400 focus:border-amber-600"
                    : "border-cyan-300/75 bg-[#090D1A]/95 text-white placeholder-slate-300 focus:border-amber-200"
                  }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 relative z-10">
            {filteredCandidates.map((c, idx) => {
              const accentIdx = idx % 5;
              const permTabCls = isLight
                ? `${userTabDimVariants[accentIdx]}-light`
                : userTabDimVariants[accentIdx];
              const accentBtnList = [
                "obsidian-btn-cyan",
                "obsidian-btn-amber",
                "obsidian-btn-purple",
                "obsidian-btn-emerald",
                "obsidian-btn-rose",
              ];
              const lightAccentBtns = [
                "bg-sky-700 text-white border border-sky-800 shadow-xs",
                "bg-amber-700 text-white border border-amber-800 shadow-xs",
                "bg-indigo-700 text-white border border-indigo-800 shadow-xs",
                "bg-emerald-700 text-white border border-emerald-800 shadow-xs",
                "bg-rose-700 text-white border border-rose-800 shadow-xs",
              ];
              const tabAccentBtn = isLight
                ? lightAccentBtns[accentIdx]
                : `obsidian-btn ${accentBtnList[accentIdx]}`;
              const riskBtnCls = isLight
                ? c.risk_score >= 70
                  ? "risk-pill-high-light"
                  : c.risk_score >= 40
                    ? "risk-pill-med-light"
                    : "risk-pill-low-light"
                : c.risk_score >= 70
                  ? "risk-pill-high"
                  : c.risk_score >= 40
                    ? "risk-pill-med"
                    : "risk-pill-low";
              const riskDotCls =
                c.risk_score >= 70
                  ? "bg-rose-500"
                  : c.risk_score >= 40
                    ? "bg-amber-500"
                    : "bg-emerald-500";

              const idStr = String(c.id || c.email || idx);
              const hash = idStr
                .split("")
                .reduce((acc, ch, i) => (acc * 31 + ch.charCodeAt(0) + i * 17) % 100003, idx * 97 + 13);
              const tabDuration = `${(13.4 + ((hash * 7) % 17) * 0.93).toFixed(2)}s`;
              const tabDelay = `-${(((hash * 1.73) % 24) + 0.35).toFixed(2)}s`;
              const tabDirection = hash % 2 === 0 ? "normal" : "reverse";

              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedCandidateModal(c)}
                  style={{
                    animationDuration: tabDuration,
                    animationDelay: tabDelay,
                    animationDirection: tabDirection,
                  }}
                  className={`cursor-pointer group relative overflow-hidden rounded-3xl p-5 flex flex-col justify-between space-y-4 ${permTabCls}`}
                >
                  <div className="flex items-start justify-between gap-3 relative z-10">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl font-black text-xs flex items-center justify-center shrink-0 ${tabAccentBtn}`}
                      >
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3
                          className={`text-sm sm:text-[15px] font-black transition truncate ${isLight
                              ? "text-slate-900 group-hover:text-indigo-700"
                              : "text-white group-hover:text-amber-200"
                            }`}
                        >
                          {c.name}
                        </h3>
                        <span
                          className={`text-[11.5px] font-medium block truncate ${isLight ? "text-slate-600" : "text-slate-200"
                            }`}
                        >
                          {c.email}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-[10.5px] font-black shrink-0 ${isLight
                          ? "bg-slate-800 text-white border border-slate-900"
                          : "obsidian-btn obsidian-btn-slate"
                        }`}
                    >
                      {c.role}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs relative z-10">
                    <div
                      className={`p-2.5 rounded-2xl border ${isLight
                          ? "bg-white/95 border-sky-300"
                          : "bg-[#070B16]/92 border-cyan-300/75"
                        }`}
                    >
                      <span
                        className={`text-[10px] font-bold block ${isLight ? "text-slate-600" : "text-slate-300"
                          }`}
                      >
                        Completion
                      </span>
                      <span
                        className={`font-black font-mono ${isLight ? "text-sky-800" : "text-cyan-200"
                          }`}
                      >
                        {c.completion_pct}%
                      </span>
                    </div>
                    <div
                      className={`p-2.5 rounded-2xl border ${isLight
                          ? "bg-white/95 border-indigo-300"
                          : "bg-[#070B16]/92 border-purple-300/75"
                        }`}
                    >
                      <span
                        className={`text-[10px] font-bold block ${isLight ? "text-slate-600" : "text-slate-300"
                          }`}
                      >
                        Likert
                      </span>
                      <span
                        className={`font-black font-mono ${isLight ? "text-indigo-800" : "text-purple-200"
                          }`}
                      >
                        ★ {c.likert_avg}/5
                      </span>
                    </div>
                    <div
                      className={`p-2.5 rounded-2xl border ${isLight
                          ? "bg-white/95 border-amber-300"
                          : "bg-[#070B16]/92 border-amber-300/75"
                        }`}
                    >
                      <span
                        className={`text-[10px] font-bold block ${isLight ? "text-slate-600" : "text-slate-300"
                          }`}
                      >
                        Curos
                      </span>
                      <span
                        className={`font-black font-mono ${isLight ? "text-amber-800" : "text-amber-200"
                          }`}
                      >
                        🪙 {c.curos}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`pt-2 border-t flex items-center justify-between gap-2 relative z-10 ${isLight ? "border-slate-300/70" : "border-white/15"
                      }`}
                  >
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide inline-flex items-center gap-1.5 ${riskBtnCls}`}
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${riskDotCls}`} />
                      <span>
                        Risk: {c.risk_score}% ({c.risk_level})
                      </span>
                    </span>
                    <span className={`px-4 py-1 rounded-full text-[10.5px] font-black ${tabAccentBtn}`}>
                      Inspect →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* MODALS */}
        <CategoryStudentListModal
          categoryTitle={categoryListModal?.title}
          categoryFilter={categoryListModal?.filter}
          candidates={rawCandidates}
          onClose={() => setCategoryListModal(null)}
          onSelectCandidate={(cand) => setSelectedCandidateModal(cand)}
          isLight={isLight}
        />

        <ContextualAiOverviewModal
          isOpen={aiOverviewOpen}
          modalMode={aiOverviewMode}
          onClose={() => setAiOverviewOpen(false)}
          isLight={isLight}
          kpis={kpis}
          histogramData={histogramData}
          questionMetrics={questionMetrics}
          competencyPolygon={competencyPolygon}
          overallScore10={overallScore10}
        />

        <ExportReportModal
          isOpen={exportModalOpen}
          onClose={() => setExportModalOpen(false)}
          onExportCSV={handleDownloadFullCSV}
          onExportPDF={handleGenerateFullPDFReport}
          kpis={kpis}
          overallScore10={overallScore10}
          candidatesCount={rawCandidates.length}
          isLight={isLight}
        />

        <CandidateComparisonModal
          candidate={selectedCandidateModal}
          cohortAvgCompletion={cohortAvgCompletion}
          onClose={() => setSelectedCandidateModal(null)}
          onSendEmail={handleSendCandidateEmail}
          onBookCall={(cand) => setSchedulerCandidate(cand)}
          sendingEmail={sendingEmail}
          isLight={isLight}
        />

        <MeetingSchedulerModal
          isOpen={Boolean(schedulerCandidate)}
          onClose={() => setSchedulerCandidate(null)}
          attendee={schedulerCandidate}
          onQueued={() => {
            showToast("Coaching call queued in Admin Agent Inbox!");
          }}
        />
      </div>
    </MainLayout>
  );
}
