/* eslint-disable react-hooks/set-state-in-effect */
import "../admin/AttritionKpiCards.css";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import {
  Coins,
  Users,
  Award,
  TrendingUp,
  Search,
  Sliders,
  X,
  Plus,
  Minus,
  Check,
  Edit3,
  Send,
  Upload,
  ShieldCheck,
  Crown,
  Filter,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import MainLayout from "../../layout/mainLayout";
import { API_BASE } from "../../config/api";
import api from "../../utils/axios";
import ThemeToggleButton from "../../components/ui/ThemeToggleButton";
import { usePageTheme } from "../../utils/usePageTheme";
import curoAgentAvatar from "../../assets/curo_agent_transparent.png";
import curoBotAvatar from "../../assets/curo_bot.png";
import curoHeroCoinsImg from "../../assets/Golden Curo Coins Collection.png";
import curoHeroBannerLightImg from "../../assets/curo-hero-banner-light.jpg";

const API_BASE_URL =
  import.meta.env?.VITE_API_URL ||
  API_BASE ||
  (import.meta.env?.DEV
    ? "http://127.0.0.1:8000"
    : "https://saarthi-curious-00e8.onrender.com");

const STORAGE_KEY_AI_MODEL = "saarthi_celestial_curo_ai_model_v2";
const STORAGE_KEY_CURO_RULES = "saarthi_celestial_curo_rules_v1";
const STORAGE_KEY_BADGE_RULES = "saarthi_celestial_badge_rules_v1";
const STORAGE_KEY_USER_CUROS = "saarthi_celestial_user_curos_v1";

const DEFAULT_AI_MODEL_SRC = curoAgentAvatar || curoBotAvatar || "/curo_bot.png";

const REAL_MEDAL_PNGS = import.meta.glob("../../assets/medals/*.png", {
  eager: true,
  import: "default",
});

function resolveRealMedalPng(badge) {
  const entries = Object.entries(REAL_MEDAL_PNGS);
  const badgeId = String(badge?.id || "").toLowerCase();
  const tier = String(badge?.tier || "gold").toLowerCase();

  if (badgeId) {
    const exactMatch = entries.find(([path]) =>
      path.toLowerCase().includes(`/${badgeId}.png`)
    );
    if (exactMatch) return exactMatch[1];
  }

  const tierMatch = entries.find(([path]) => {
    const p = path.toLowerCase();
    return p.includes(`_${tier}.png`) || p.includes(`_${tier}_`);
  });
  return tierMatch ? tierMatch[1] : null;
}

// ============================================================================
// 1. 15 OFFICIAL BADGE DEFINITIONS & UNLOCK RULES (FROM REWARDS ENGINE)
// ============================================================================
const DEFAULT_BADGE_RULES = [
  // BRONZE TIER
  {
    id: "app_bronze",
    badge_id: 7,
    name: "Application Bronze",
    curos: 30,
    target: 1,
    metricKey: "application",
    unit: "Application Check",
    tier: "bronze",
    bezelType: "classic_mirror",
    emblem: "trophy_cup",
    hasWings: false,
    category: "Application",
    enabled: true,
    ruleText: "Pass at least 1 practical application check assessment.",
  },
  {
    id: "comp_bronze",
    badge_id: 1,
    name: "Completion Bronze",
    curos: 50,
    target: 1,
    metricKey: "completion",
    unit: "Completed Program",
    tier: "bronze",
    bezelType: "scalloped_seal",
    emblem: "pillars_11",
    number: "11",
    hasWings: false,
    category: "Completion",
    enabled: true,
    ruleText: "Complete 1 full learning program track from start to finish.",
  },
  {
    id: "curos_bronze",
    badge_id: 10,
    name: "Curos Bronze",
    curos: 10,
    target: 100,
    metricKey: "curos",
    unit: "Curos",
    tier: "bronze",
    bezelType: "classic_mirror",
    emblem: "curo_crest",
    hasWings: false,
    category: "Curos",
    enabled: true,
    ruleText: "Accumulate 100 Curos in your personal learning treasury.",
  },
  {
    id: "ret_bronze",
    badge_id: 4,
    name: "Retention Bronze",
    curos: 30,
    target: 3,
    metricKey: "retention",
    unit: "Retention Checks",
    tier: "bronze",
    bezelType: "concentric_ring",
    emblem: "shield_check",
    hasWings: false,
    category: "Retention",
    enabled: true,
    ruleText: "Maintain verified retention across 3 module assessments.",
  },
  {
    id: "strk_bronze",
    badge_id: 13,
    name: "Streak Bronze",
    curos: 10,
    target: 3,
    metricKey: "streak",
    unit: "Streak Days",
    tier: "bronze",
    bezelType: "classic_mirror",
    emblem: "flame_relief",
    hasWings: false,
    category: "Streak",
    enabled: true,
    ruleText: "Maintain an active learning streak for 3 consecutive days.",
  },
  // SILVER TIER
  {
    id: "app_silver",
    badge_id: 8,
    name: "Application Silver",
    curos: 75,
    target: 5,
    metricKey: "application",
    unit: "Application Checks",
    tier: "silver",
    bezelType: "scalloped_seal",
    emblem: "trophy_cup",
    hasWings: false,
    category: "Application",
    enabled: true,
    ruleText: "Pass 5 practical application checks with verified accuracy.",
  },
  {
    id: "comp_silver",
    badge_id: 2,
    name: "Completion Silver",
    curos: 100,
    target: 5,
    metricKey: "completion",
    unit: "Completed Programs",
    tier: "silver",
    bezelType: "scalloped_seal",
    emblem: "number_10",
    number: "10",
    hasWings: false,
    category: "Completion",
    enabled: true,
    ruleText: "Complete 5 core curriculum programs with certification.",
  },
  {
    id: "curos_silver",
    badge_id: 11,
    name: "Curos Silver",
    curos: 50,
    target: 500,
    metricKey: "curos",
    unit: "Curos",
    tier: "silver",
    bezelType: "classic_mirror",
    emblem: "curo_crest",
    hasWings: false,
    category: "Curos",
    enabled: true,
    ruleText: "Accumulate 500 Curos through active learning milestones.",
  },
  {
    id: "ret_silver",
    badge_id: 5,
    name: "Retention Silver",
    curos: 75,
    target: 7,
    metricKey: "retention",
    unit: "Retention Checks",
    tier: "silver",
    bezelType: "concentric_ring",
    emblem: "shield_check",
    hasWings: false,
    category: "Retention",
    enabled: true,
    ruleText: "Maintain an 80%+ retention score across 7 evaluations.",
  },
  {
    id: "strk_silver",
    badge_id: 14,
    name: "Streak Silver",
    curos: 50,
    target: 10,
    metricKey: "streak",
    unit: "Streak Days",
    tier: "silver",
    bezelType: "classic_mirror",
    emblem: "flame_relief",
    hasWings: true,
    category: "Streak",
    enabled: true,
    ruleText: "Complete a 10-day consecutive learning streak.",
  },
  // GOLD TIER
  {
    id: "comp_gold",
    badge_id: 3,
    name: "Completion Gold",
    curos: 200,
    target: 10,
    metricKey: "completion",
    unit: "Completed Programs",
    tier: "gold",
    bezelType: "scalloped_seal",
    emblem: "open_book",
    hasWings: true,
    category: "Completion",
    enabled: true,
    ruleText: "Graduate from 10 complete enterprise learning programs.",
  },
  {
    id: "app_gold",
    badge_id: 9,
    name: "Application Gold",
    curos: 150,
    target: 10,
    metricKey: "application",
    unit: "Application Checks",
    tier: "gold",
    bezelType: "classic_mirror",
    emblem: "trophy_cup",
    hasWings: true,
    category: "Application",
    enabled: true,
    ruleText: "Achieve mastery across 10 practical application evaluations.",
  },
  {
    id: "curos_gold",
    badge_id: 12,
    name: "Curos Gold",
    curos: 100,
    target: 1000,
    metricKey: "curos",
    unit: "Curos",
    tier: "gold",
    bezelType: "classic_mirror",
    emblem: "curo_crest",
    hasWings: true,
    category: "Curos",
    enabled: true,
    ruleText: "Accumulate 1,000+ Curos in your learning treasury.",
  },
  {
    id: "ret_gold",
    badge_id: 6,
    name: "Retention Gold",
    curos: 150,
    target: 15,
    metricKey: "retention",
    unit: "Retention Checks",
    tier: "gold",
    bezelType: "concentric_ring",
    emblem: "shield_check",
    hasWings: false,
    category: "Retention",
    enabled: true,
    ruleText: "Demonstrate 90%+ long-term retention across 15 evaluations.",
  },
  {
    id: "strk_gold",
    badge_id: 15,
    name: "Streak Gold",
    curos: 150,
    target: 30,
    metricKey: "streak",
    unit: "Streak Days",
    tier: "gold",
    bezelType: "scalloped_seal",
    emblem: "flame_relief",
    hasWings: true,
    category: "Streak",
    enabled: true,
    ruleText: "Complete a 30-day consecutive learning inferno streak.",
  },
];

// ============================================================================
// 2. DEFAULT CURO ECONOMY RULES & PROGRAM CONFIGURATION
// ============================================================================
const DEFAULT_CURO_CONFIG = {
  programs: [
    {
      id: "prog_client_rel",
      name: "Client Relationships",
      rewardAmount: 85,
      active: true,
      description: "Issued upon completing all track videos & final evaluation.",
    },
    {
      id: "prog_leadership",
      name: "Leadership Foundations",
      rewardAmount: 120,
      active: true,
      description: "Core enterprise leadership milestone treasury grant.",
    },
  ],
  rules: [
    {
      id: "rule_app_check",
      title: "Application Check Approval",
      reward: 35,
      trigger: "Per approved practical check",
      enabled: true,
    },
    {
      id: "rule_streak_3d",
      title: "3-Day Streak Ignition Bonus",
      reward: 15,
      trigger: "Upon reaching 3 consecutive days",
      enabled: true,
    },
    {
      id: "rule_retention_80",
      title: "High Retention Mastery (≥80%)",
      reward: 30,
      trigger: "Per verified retention checkpoint",
      enabled: true,
    },
    {
      id: "rule_leader_override",
      title: "Team Leader Subordinate Dividend",
      reward: 10,
      trigger: "10% bonus mirror on subordinate payouts",
      enabled: true,
    },
  ],
};

// ============================================================================
// 3. INITIAL ROSTER (SYNCED WITH PLATFORM SNAPSHOT)
// ============================================================================
const INITIAL_USERS = [
  {
    id: 1,
    name: "Atharva Lohar",
    role: "Learner",
    franchise_partner: "Sasuke Uchiha",
    curos: 365,
    completion: 5,
    application: 5,
    retention: 4,
    streak: 10,
  },
  {
    id: 2,
    name: "Lav Chokhani",
    role: "Franchise Partner",
    franchise_partner: "Vedika Tolani",
    curos: 110,
    completion: 1,
    application: 2,
    retention: 3,
    streak: 3,
  },
  {
    id: 3,
    name: "MOUSUME BARICK",
    role: "Team Leader",
    franchise_partner: "-",
    curos: 85,
    completion: 1,
    application: 1,
    retention: 2,
    streak: 5,
  },
  {
    id: 4,
    name: "Mama Singh",
    role: "Learner",
    franchise_partner: "-",
    curos: 10,
    completion: 0,
    application: 1,
    retention: 0,
    streak: 1,
  },
  {
    id: 5,
    name: "Sasuke Uchiha",
    role: "Team Leader",
    franchise_partner: "-",
    curos: 520,
    completion: 10,
    application: 10,
    retention: 8,
    streak: 12,
  },
  {
    id: 6,
    name: "Vedika Tolani",
    role: "Team Leader",
    franchise_partner: "-",
    curos: 60,
    completion: 1,
    application: 1,
    retention: 1,
    streak: 2,
  },
  {
    id: 7,
    name: "Shreya Jain",
    role: "Franchise Partner",
    franchise_partner: "-",
    curos: 0,
    completion: 0,
    application: 0,
    retention: 0,
    streak: 0,
  },
  {
    id: 8,
    name: "Anuj Jadhav",
    role: "Master Admin",
    franchise_partner: "-",
    curos: 140,
    completion: 2,
    application: 2,
    retention: 3,
    streak: 4,
  },
  {
    id: 9,
    name: "Priyanka Panjwani",
    role: "Franchise Developer",
    franchise_partner: "-",
    curos: 0,
    completion: 0,
    application: 0,
    retention: 0,
    streak: 0,
  },
  {
    id: 10,
    name: "Sneha Jaiswal",
    role: "Head Office Staff",
    franchise_partner: "-",
    curos: 0,
    completion: 0,
    application: 0,
    retention: 0,
    streak: 0,
  },
  {
    id: 11,
    name: "Amy Kaul",
    role: "Franchise Partner",
    franchise_partner: "-",
    curos: 0,
    completion: 0,
    application: 0,
    retention: 0,
    streak: 0,
  },
  {
    id: 12,
    name: "Surbhi Jain",
    role: "Team Leader",
    franchise_partner: "-",
    curos: 0,
    completion: 0,
    application: 0,
    retention: 0,
    streak: 0,
  },
];

// ============================================================================
// 4. PHOTOREALISTIC LIVE-SHINING 3D METALLIC MEDAL SVG (FULL & MINI SIZES)
// ============================================================================
function LiveShiningMetallicMedalSVG({
  badge,
  size = 42,
  showRibbon = true,
  isEarned = true,
  isLight = false,
}) {
  const {
    tier = "gold",
    bezelType = "classic_mirror",
    emblem = "trophy_cup",
    number,
    hasWings = false,
  } = badge || {};

  const uid = useMemo(
    () => `${badge?.id || "bdg"}-${Math.random().toString(36).slice(2, 7)}`,
    [badge?.id]
  );

  const palettes = {
    gold: {
      bezel: ["#FFFDF2", "#FDE047", "#D97706", "#78350F", "#FACC15", "#FEF9C3", "#92400E"],
      dish: ["#FFFDF2", "#FDE68A", "#EAB308", "#B45309", "#78350F"],
      lathe: ["#FFFBEB", "#FEF08A", "#FACC15", "#D97706", "#92400E"],
      rimOuter: isLight ? "#8A4F0B" : "#FEF08A",
      groove: isLight ? "#78350F" : "#713F12",
      emblemFill: ["#FFFDF5", "#FEF08A", "#CA8A04"],
      emblemStroke: "#5A2804",
      deepContrast: "#4A1E02",
      halo: isLight ? "rgba(217, 155, 24, 0.24)" : "rgba(250, 204, 21, 0.55)",
    },
    silver: {
      bezel: ["#FFFFFF", "#F8FAFC", "#CBD5E1", "#475569", "#E2E8F0", "#FFFFFF", "#334155"],
      dish: ["#FFFFFF", "#F1F5F9", "#CBD5E1", "#64748B", "#334155"],
      lathe: ["#FFFFFF", "#F8FAFC", "#CBD5E1", "#94A3B8", "#475569"],
      rimOuter: isLight ? "#334155" : "#F8FAFC",
      groove: isLight ? "#334155" : "#1E293B",
      emblemFill: ["#FFFFFF", "#E2E8F0", "#64748B"],
      emblemStroke: "#1E293B",
      deepContrast: "#0F172A",
      halo: isLight ? "rgba(100, 116, 139, 0.2)" : "rgba(226, 232, 240, 0.5)",
    },
    bronze: {
      bezel: ["#FFF7ED", "#FED7AA", "#EA580C", "#7C2D12", "#FB923C", "#FFEDD5", "#9A3412"],
      dish: ["#FFF7ED", "#FDBA74", "#EA580C", "#9A3412", "#5C1B07"],
      lathe: ["#FFF7ED", "#FED7AA", "#FB923C", "#C2410C", "#7C2D12"],
      rimOuter: isLight ? "#6C2208" : "#FDBA74",
      groove: isLight ? "#5C1D09" : "#431407",
      emblemFill: ["#FFF7ED", "#FED7AA", "#C2410C"],
      emblemStroke: "#4A1405",
      deepContrast: "#3B1004",
      halo: isLight ? "rgba(194, 82, 24, 0.22)" : "rgba(251, 146, 60, 0.48)",
    },
  };

  const p = palettes[tier] || palettes.gold;

  const [imgFailed, setImgFailed] = useState(false);
  const realMedalSrc = useMemo(() => resolveRealMedalPng(badge), [badge]);
  const scallopedStarPoints = useMemo(() => {
    const pts = [];
    const spikes = 20;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 52.5 : 47.8;
      const a = (i * Math.PI) / spikes;
      pts.push(`${(80 + r * Math.cos(a)).toFixed(1)},${(102 + r * Math.sin(a)).toFixed(1)}`);
    }
    return pts.join(" ");
  }, []);

  const viewBox = showRibbon ? "0 0 160 168" : "24 46 112 112";

  if (realMedalSrc && !imgFailed) {
    return (
      <div
        className="relative inline-flex items-center justify-center select-none shrink-0"
        style={{ width: size, height: size }}
        title={`${badge?.name || "Medal"} (+${badge?.curos || 0} Curos)`}
      >
        <div
          className={`pointer-events-none absolute inset-1.5 rounded-full blur-sm transition-opacity ${
            isEarned ? "opacity-75" : "opacity-20"
          }`}
          style={{ background: p.halo }}
        />
        <img
          src={realMedalSrc}
          alt={badge?.name || `${tier} medal`}
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-contain relative z-10 transition-transform duration-200 hover:scale-105 ${
            isLight
              ? "drop-shadow-[0_4px_7px_rgba(78,52,18,0.28)]"
              : "drop-shadow-[0_6px_12px_rgba(0,0,0,0.78)]"
          } ${!isEarned ? "opacity-45 grayscale" : ""}`}
        />
      </div>
    );
  }

  return (
    <div
      className="relative inline-flex items-center justify-center select-none shrink-0"
      style={{ width: size, height: size }}
      title={`${badge?.name || "Medal"} (+${badge?.curos || 0} Curos)`}
    >
      <div
        className={`pointer-events-none absolute inset-2 rounded-full blur-sm transition-opacity ${isEarned ? "opacity-80" : "opacity-25"
          }`}
        style={{ background: p.halo }}
      />
      <svg
        viewBox={viewBox}
        className={`w-full h-full relative z-10 overflow-visible ${isLight
            ? "drop-shadow-[0_3px_5px_rgba(88,58,18,0.28)]"
            : "drop-shadow-[0_5px_10px_rgba(0,0,0,0.8)]"
          } ${!isEarned ? "opacity-45 grayscale" : ""}`}
      >
        <defs>
          <linearGradient id={`bzl-${uid}`} x1="12%" y1="8%" x2="88%" y2="92%">
            <stop offset="0%" stopColor={p.bezel[0]} />
            <stop offset="18%" stopColor={p.bezel[1]} />
            <stop offset="40%" stopColor={p.bezel[2]} />
            <stop offset="56%" stopColor={p.bezel[3]} />
            <stop offset="74%" stopColor={p.bezel[4]} />
            <stop offset="90%" stopColor={p.bezel[5]} />
            <stop offset="100%" stopColor={p.bezel[6]} />
          </linearGradient>
          <radialGradient id={`dsh-${uid}`} cx="34%" cy="28%" r="74%">
            <stop offset="0%" stopColor={p.dish[0]} />
            <stop offset="28%" stopColor={p.dish[1]} />
            <stop offset="65%" stopColor={p.dish[2]} />
            <stop offset="88%" stopColor={p.dish[3]} />
            <stop offset="100%" stopColor={p.dish[4]} />
          </radialGradient>
          <linearGradient id={`lth-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor={p.emblemFill[0]} />
            <stop offset="48%" stopColor={p.emblemFill[1]} />
            <stop offset="100%" stopColor={p.emblemFill[2]} />
          </linearGradient>
          <linearGradient id={`sweep-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="44%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="56%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`coinClip-${uid}`}>
            <circle cx="80" cy="102" r="50.5" />
          </clipPath>
        </defs>

        {showRibbon && (
          <g>
            <polygon points="38,2 66,42 56,46 26,2" fill="#1D3B8B" />
            <polygon points="45,2 71,42 63,44 36,2" fill="#F8FAFC" />
            <polygon points="53,2 77,42 70,43 45,2" fill="#C81E32" />
            <polygon points="107,2 83,42 90,43 115,2" fill="#C81E32" />
            <polygon points="115,2 89,42 97,44 124,2" fill="#F8FAFC" />
            <polygon points="122,2 94,42 104,46 134,2" fill="#1D3B8B" />
            <rect
              x="62"
              y="33"
              width="36"
              height="14"
              rx="4"
              fill="none"
              stroke={`url(#bzl-${uid})`}
              strokeWidth="5"
            />
            <rect
              x="62"
              y="33"
              width="36"
              height="14"
              rx="4"
              fill="none"
              stroke={p.rimOuter}
              strokeWidth="1"
              opacity="0.7"
            />
          </g>
        )}

        {hasWings && showRibbon && (
          <g fill={`url(#bzl-${uid})`} stroke={p.rimOuter} strokeWidth="0.9">
            <path d="M32,88 C10,76 2,54 1,34 C15,44 28,58 38,70 Z" />
            <path d="M30,98 C8,90 1,72 0,54 C14,62 27,74 37,84 Z" />
            <path d="M128,88 C150,76 158,54 159,34 C145,44 132,58 122,70 Z" />
            <path d="M130,98 C152,90 159,72 160,54 C146,62 133,74 123,84 Z" />
          </g>
        )}

        {/* Crisp Bevel Rim & Sunburst Medallion Coin Face */}
        {bezelType === "scalloped_seal" ? (
          <polygon
            points={scallopedStarPoints}
            fill={`url(#bzl-${uid})`}
            stroke={p.rimOuter}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        ) : (
          <circle
            cx="80"
            cy="102"
            r="51.5"
            fill={`url(#bzl-${uid})`}
            stroke={p.rimOuter}
            strokeWidth="1.8"
          />
        )}

        {/* Inner Machined Channel & Concentric Sunburst Field */}
        <circle
          cx="80"
          cy="102"
          r="43.5"
          fill={`url(#dsh-${uid})`}
          stroke={p.groove}
          strokeWidth="1.8"
        />
        <circle
          cx="80"
          cy="102"
          r="40"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.1"
          opacity="0.72"
        />
        {bezelType === "concentric_ring" && (
          <circle
            cx="80"
            cy="102"
            r="34"
            fill="none"
            stroke={p.groove}
            strokeWidth="1.1"
            strokeDasharray="3.2 2.4"
            opacity="0.55"
          />
        )}

        {/* High-Clarity Sculpted Center Relief Emblem */}
        <g transform="translate(80, 102)">
          {emblem === "trophy_cup" && (
            <>
              <path
                d="M-13.5,-19 L13.5,-19 C13.5,-2 6.8,6 0,6 C-6.8,6 -13.5,-2 -13.5,-19 Z"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M-13,-16 C-21.5,-16 -21.5,-3 -11.5,-2 M13,-16 C21.5,-16 21.5,-3 11.5,-2"
                fill="none"
                stroke={p.emblemStroke}
                strokeWidth="3.6"
                strokeLinecap="round"
              />
              <path
                d="M-13,-16 C-21.5,-16 -21.5,-3 -11.5,-2 M13,-16 C21.5,-16 21.5,-3 11.5,-2"
                fill="none"
                stroke={`url(#lth-${uid})`}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M-3.2,6 L3.2,6 L5,14.5 L-5,14.5 Z"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <rect
                x="-12"
                y="14.5"
                width="24"
                height="5"
                rx="2"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.5"
              />
            </>
          )}

          {emblem === "curo_crest" && (
            <>
              <polygon
                points="0,-24 17,-17 24,0 17,17 0,24 -17,17 -24,0 -17,-17"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle
                cx="0"
                cy="0"
                r="14.5"
                fill={`url(#dsh-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.6"
              />
              <text
                x="0"
                y="6.2"
                textAnchor="middle"
                fill={p.deepContrast}
                fontSize="19"
                fontWeight="900"
                fontFamily="Georgia, serif"
              >
                C
              </text>
            </>
          )}

          {emblem === "shield_check" && (
            <>
              <path
                d="M0,-22 L17,-14 L17,2 C17,13 0,22 0,22 C0,22 -17,13 -17,2 L-17,-14 Z"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <polyline
                points="-7.5,0.5 -2,6.5 9,-6.5"
                fill="none"
                stroke={p.deepContrast}
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {emblem === "flame_relief" && (
            <>
              <path
                d="M0,-24 C9,-12 16,-3 14,9 C12,17 6,21 0,21 C-7,21 -14,15 -14,6 C-14,-2 -7,-7 -4,-14 C-2,-9 1,-7 0,-24 Z"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M0,-5 C4.2,0.5 7.2,5 5.4,11 C4.4,14.8 2.1,16.8 0,16.8 C-3.4,16.8 -5.8,13.6 -5.8,9.2 C-5.8,4.8 -2.2,1.5 0,-5 Z"
                fill="#FFFFFF"
                stroke={p.emblemStroke}
                strokeWidth="1.1"
              />
            </>
          )}

          {emblem === "open_book" && (
            <>
              <polygon
                points="0,-24 2.8,-17.5 9.5,-17.5 4.2,-13.4 6.2,-7 0,-11 -6.2,-7 -4.2,-13.4 -9.5,-17.5 -2.8,-17.5"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.3"
              />
              <path
                d="M0,-2 C-7,-7 -16,-7 -21,-3 L-21,15 C-15,11 -6,12 0,16 C6,12 15,11 21,15 L21,-3 C16,-7 7,-7 0,-2 Z"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <line x1="0" y1="-2" x2="0" y2="16" stroke={p.emblemStroke} strokeWidth="2" />
              <path
                d="M-15,3 Q-8,1 -4,4 M-15,8 Q-8,6 -4,9 M4,4 Q8,1 15,3 M4,9 Q8,6 15,8"
                fill="none"
                stroke={p.emblemStroke}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </>
          )}

          {emblem === "pillars_11" && (
            <>
              <polygon
                points="-19,-11 0,-23 19,-11"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <rect
                x="-19"
                y="13"
                width="38"
                height="5.5"
                rx="1.5"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.6"
              />
              <rect
                x="-15"
                y="-11"
                width="6.5"
                height="24"
                rx="1"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.5"
              />
              <rect
                x="8.5"
                y="-11"
                width="6.5"
                height="24"
                rx="1"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.5"
              />
              <text
                x="0"
                y="6.5"
                textAnchor="middle"
                fill={p.deepContrast}
                fontSize="16"
                fontWeight="900"
                fontFamily="Georgia, serif"
              >
                {number || "I"}
              </text>
            </>
          )}

          {emblem === "number_10" && (
            <>
              <polygon
                points="0,-24 6,-9 22,-9 9.5,1 14,17 0,8 -14,17 -9.5,1 -22,-9 -6,-9"
                fill={`url(#lth-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <circle
                cx="0"
                cy="1"
                r="12"
                fill={`url(#dsh-${uid})`}
                stroke={p.emblemStroke}
                strokeWidth="1.6"
              />
              <text
                x="0"
                y="6.2"
                textAnchor="middle"
                fill={p.deepContrast}
                fontSize="15.5"
                fontWeight="900"
                fontFamily="Georgia, serif"
              >
                {number || "V"}
              </text>
            </>
          )}
        </g>

        {/* Live Animated Specular Sheen Sweep */}
        {isEarned && (
          <g clipPath={`url(#coinClip-${uid})`}>
            <rect
              x="-90"
              y="40"
              width="75"
              height="140"
              fill={`url(#sweep-${uid})`}
              transform="rotate(28 80 102)"
              className="celestial-medal-sheen"
            />
          </g>
        )}

        {/* Twinkling Rim Sparkle */}
        {isEarned && (
          <g transform="translate(46, 68)" fill="#FFFFFF" className="animate-pulse">
            <polygon points="0,-6.5 1.5,-1.5 6.5,0 1.5,1.5 0,6.5 -1.5,1.5 -6.5,0 -1.5,-1.5" />
          </g>
        )}
      </svg>
    </div>
  );
}

// ============================================================================
// 5. FLOATING TRANSPARENT AI AGENT MODEL (PURE TRANSPARENT PNG + FLOAT MOTION)
// ============================================================================
function CelestialAiModelAvatar({
  size = 86,
  allowUpload = false,
  standalone = false,
  isLight = false,
}) {
  const [src, setSrc] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_AI_MODEL);
      if (stored && !stored.includes("ai_avatar")) return stored;
    } catch { }
    return DEFAULT_AI_MODEL_SRC || curoAgentAvatar || curoBotAvatar || "/curo_bot.png";
  });
  const [imgError, setImgError] = useState(false);
  const fileRef = useRef(null);

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === "string") {
        setSrc(ev.target.result);
        setImgError(false);
        try {
          localStorage.setItem(STORAGE_KEY_AI_MODEL, ev.target.result);
        } catch {
          // Ignore quota
        }
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      onClick={(e) => {
        if (allowUpload) {
          e.stopPropagation();
          fileRef.current?.click();
        }
      }}
      title={allowUpload ? "Click to swap custom transparent AI PNG" : "Curo AI Agent — Click to command"}
      style={{ width: size, height: size }}
      className={`relative flex items-center justify-center shrink-0 select-none ${
        allowUpload ? "cursor-pointer" : ""
      }`}
    >
      {allowUpload && (
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleUpload}
          className="hidden"
        />
      )}

      {/* Subtle ambient glow only inside modal header; standalone sits transparently directly on canvas */}
      {!standalone && !isLight && (
        <div className="pointer-events-none absolute -inset-2 rounded-3xl bg-gradient-to-tr from-cyan-400/20 via-indigo-500/15 to-amber-300/15 blur-xl" />
      )}

      {/* Live Floating Transparent PNG Model */}
      <div className="relative z-10 w-full h-full flex items-center justify-center celestial-ai-float">
        {src && !imgError ? (
          <img
            src={src}
            alt="Saarthi Curo AI Agent"
            onError={() => {
              if (src !== curoAgentAvatar) {
                setSrc(curoAgentAvatar);
              } else if (src !== curoBotAvatar) {
                setSrc(curoBotAvatar);
              } else {
                setImgError(true);
              }
            }}
            className={`w-full h-full object-contain transition-transform duration-300 group-hover:scale-105 ${
              isLight
                ? "drop-shadow-[0_14px_20px_rgba(78,52,18,0.22)]"
                : "drop-shadow-[0_14px_26px_rgba(56,189,248,0.45)]"
            }`}
          />
        ) : (
          <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-[0_10px_20px_rgba(56,189,248,0.65)]">
            <defs>
              <linearGradient id="celAiBody" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#BAE6FD" />
                <stop offset="100%" stopColor="#3B82F6" />
              </linearGradient>
              <linearGradient id="celAiGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <ellipse cx="60" cy="14" rx="22" ry="5" fill="none" stroke="#38BDF8" strokeWidth="2.6" />
            <rect x="28" y="26" width="64" height="46" rx="20" fill="url(#celAiBody)" stroke="#FFFFFF" strokeWidth="1.6" />
            <rect x="36" y="36" width="48" height="24" rx="10" fill="#070B1C" stroke="#38BDF8" strokeWidth="1.6" />
            <circle cx="50" cy="48" r="5" fill="#38BDF8" />
            <circle cx="70" cy="48" r="5" fill="#38BDF8" />
            <circle cx="51.5" cy="46" r="1.8" fill="#FFFFFF" />
            <circle cx="71.5" cy="46" r="1.8" fill="#FFFFFF" />
            <path d="M40 76 L80 76 L73 102 C71 107 49 107 47 102 Z" fill="url(#celAiBody)" stroke="#FFFFFF" strokeWidth="1.4" />
            <circle cx="60" cy="90" r="7" fill="url(#celAiGold)" />
          </svg>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 6. MODAL 1: CURO MANAGEMENT RULES & PROGRAM CONFIG EDITOR (FROM TAB 1)
// ============================================================================
function CuroRulesModal({
  isOpen,
  onClose,
  config,
  onUpdateProgram,
  onUpdateRule,
  onAddProgram,
  onResetDefaults,
  isLight = false,
}) {
  const [newProgName, setNewProgName] = useState("");
  const [newProgReward, setNewProgReward] = useState("100");

  if (!isOpen) return null;

  const handleCreateProgram = (e) => {
    e.preventDefault();
    if (!newProgName.trim()) return;
    onAddProgram({
      id: `prog_${Date.now()}`,
      name: newProgName.trim(),
      rewardAmount: Math.max(5, Number(newProgReward) || 50),
      active: true,
      description: "Custom program completion Curo allocation.",
    });
    setNewProgName("");
    setNewProgReward("100");
  };

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto ${isLight ? "bg-slate-900/45 backdrop-blur-sm" : "bg-black/82 backdrop-blur-md"
        }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-3xl rounded-3xl p-6 space-y-6 my-auto relative overflow-hidden ${isLight
            ? "bg-[#FDFBF6] border border-[#D9CBB2] shadow-[0_24px_60px_rgba(72,52,22,0.18)] text-[#1F170E]"
            : "bg-[#070B1D] border-2 border-[#FDE047] shadow-[0_0_55px_rgba(250,204,21,0.3),0_28px_70px_rgba(0,0,0,0.95)] text-white"
          }`}
      >
        <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${isLight ? "border-[#E6DDD0]" : "border-white/15"}`}>
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center ${isLight ? "bg-[#78350F] text-amber-200 shadow-xs" : "celestial-btn-gold"
                }`}
            >
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <span className={`text-[10px] font-black uppercase tracking-[0.24em] block ${isLight ? "text-amber-800" : "text-[#FDE047]"}`}>
                TAB 1 • TREASURY ENGINE CONFIGURATION
              </span>
              <h2 className={`text-xl font-black ${isLight ? "text-slate-900" : "text-white"}`}>
                Curo Management &amp; Economy Rules
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetDefaults}
              className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition ${isLight
                  ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800"
                  : "celestial-btn-slate"
                }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition ${isLight
                  ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700"
                  : "celestial-btn-slate"
                }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Section A: Program Curo Payouts */}
        <div className="space-y-3">
          <span className={`text-xs font-black uppercase tracking-wider block ${isLight ? "text-emerald-800" : "text-cyan-300"}`}>
            Program Completion Curo Rates
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {config.programs.map((prog) => (
              <div
                key={prog.id}
                className={`rounded-2xl p-4 border space-y-3 ${isLight ? "bg-[#FEF9EB]/70 border-[#EED99D]" : "bg-[#0B122B] border-amber-400/50"
                  }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className={`text-sm font-black ${isLight ? "text-slate-900" : "text-white"}`}>{prog.name}</h4>
                    <p className={`text-[11px] mt-0.5 ${isLight ? "text-slate-600" : "text-slate-300"}`}>{prog.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateProgram(prog.id, { active: !prog.active })}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black cursor-pointer ${prog.active
                        ? isLight
                          ? "bg-emerald-700 text-white"
                          : "bg-emerald-400 text-slate-950"
                        : isLight
                          ? "bg-slate-200 text-slate-700"
                          : "bg-slate-700 text-slate-300"
                      }`}
                  >
                    {prog.active ? "Active" : "Paused"}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="5"
                    step="5"
                    value={prog.rewardAmount}
                    onChange={(e) =>
                      onUpdateProgram(prog.id, {
                        rewardAmount: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className={`w-24 rounded-xl border px-3 py-1.5 text-sm font-black outline-none ${isLight
                        ? "bg-white border-amber-300 text-amber-900"
                        : "bg-[#050816] border-amber-300/60 text-amber-200"
                      }`}
                  />
                  <span className={`text-xs font-bold ${isLight ? "text-slate-600" : "text-slate-300"}`}>Curos</span>
                  <div className="ml-auto flex gap-1">
                    {[50, 85, 120].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => onUpdateProgram(prog.id, { rewardAmount: v })}
                        className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${prog.rewardAmount === v
                            ? isLight
                              ? "bg-amber-700 text-white"
                              : "bg-amber-400 text-slate-950"
                            : isLight
                              ? "bg-white border border-slate-200 text-slate-700 hover:bg-amber-50"
                              : "bg-white/10 text-slate-200 hover:bg-white/20"
                          }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add New Program Rule Inline */}
          <form
            onSubmit={handleCreateProgram}
            className="flex flex-wrap items-center gap-2.5 pt-1"
          >
            <input
              type="text"
              value={newProgName}
              onChange={(e) => setNewProgName(e.target.value)}
              placeholder="Add program track name..."
              className={`flex-1 min-w-[180px] rounded-xl border px-3.5 py-2 text-xs font-bold outline-none ${isLight
                  ? "bg-slate-50 border-slate-300 focus:border-emerald-600 text-slate-900 placeholder:text-slate-400"
                  : "bg-[#050816] border-white/20 focus:border-cyan-400 text-white"
                }`}
            />
            <input
              type="number"
              min="5"
              value={newProgReward}
              onChange={(e) => setNewProgReward(e.target.value)}
              className={`w-24 rounded-xl border px-3 py-2 text-xs font-black outline-none ${isLight
                  ? "bg-slate-50 border-slate-300 focus:border-amber-600 text-amber-900"
                  : "bg-[#050816] border-white/20 focus:border-amber-300 text-amber-200"
                }`}
            />
            <button
              type="submit"
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition ${isLight
                  ? "bg-[#065F46] hover:bg-[#044E3A] text-white"
                  : "celestial-btn-cyan"
                }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Program</span>
            </button>
          </form>
        </div>

        {/* Section B: Automated Earning Rules */}
        <div className={`space-y-3 pt-2 border-t ${isLight ? "border-slate-200" : "border-white/15"}`}>
          <span className={`text-xs font-black uppercase tracking-wider block ${isLight ? "text-indigo-800" : "text-purple-300"}`}>
            Automated Curo Earning Rules
          </span>
          <div className="space-y-2.5">
            {config.rules.map((rule) => (
              <div
                key={rule.id}
                className={`rounded-2xl p-3.5 border flex flex-wrap items-center justify-between gap-3 ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#0A1026] border-white/15"
                  }`}
              >
                <div className="min-w-0">
                  <h4 className={`text-sm font-black ${isLight ? "text-slate-900" : "text-white"}`}>{rule.title}</h4>
                  <p className={`text-[11px] font-semibold ${isLight ? "text-slate-600" : "text-slate-400"}`}>{rule.trigger}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex items-center gap-1.5 border rounded-xl px-2.5 py-1 ${isLight ? "bg-white border-amber-300" : "bg-[#050816] border-amber-300/45"
                      }`}
                  >
                    <span className={`text-xs font-black ${isLight ? "text-amber-700" : "text-amber-300"}`}>+</span>
                    <input
                      type="number"
                      min="0"
                      value={rule.reward}
                      onChange={(e) =>
                        onUpdateRule(rule.id, {
                          reward: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className={`w-14 bg-transparent text-xs font-black outline-none text-center ${isLight ? "text-slate-900" : "text-white"
                        }`}
                    />
                    <span className={`text-[10px] font-bold ${isLight ? "text-slate-500" : "text-slate-400"}`}>Curos</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateRule(rule.id, { enabled: !rule.enabled })}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer border ${rule.enabled
                        ? isLight
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-emerald-400/20 text-emerald-300 border-emerald-400/60"
                        : isLight
                          ? "bg-slate-100 text-slate-600 border-slate-200"
                          : "bg-slate-800 text-slate-400 border-slate-600"
                      }`}
                  >
                    {rule.enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. MODAL 2: REWARDS MANAGEMENT & 15-MEDAL RULES EDITOR (FROM TAB 2)
// ============================================================================
function RewardsRulesModal({
  isOpen,
  onClose,
  badgeRules,
  onUpdateBadge,
  onResetBadges,
  isLight = false,
}) {
  const [tierTab, setTierTab] = useState("all");
  const [editingId, setEditingId] = useState(null);

  if (!isOpen) return null;

  const visibleBadges = badgeRules.filter((b) =>
    tierTab === "all" ? true : b.tier === tierTab
  );

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto ${isLight ? "bg-slate-900/45 backdrop-blur-sm" : "bg-black/82 backdrop-blur-md"
        }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl rounded-3xl p-6 space-y-5 my-auto relative overflow-hidden ${isLight
            ? "bg-[#FDFBF6] border border-[#C6C1EB] shadow-[0_24px_60px_rgba(49,46,129,0.16)] text-[#1F170E]"
            : "bg-[#070B1D] border-2 border-[#C084FC] shadow-[0_0_60px_rgba(192,132,252,0.35),0_28px_70px_rgba(0,0,0,0.95)] text-white"
          }`}
      >
        {/* Header */}
        <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${isLight ? "border-[#E6DDD0]" : "border-white/15"}`}>
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center ${isLight ? "bg-[#312E81] text-white shadow-xs" : "celestial-btn-purple"
                }`}
            >
              <Award className="w-5 h-5" />
            </div>
            <div>
              <span className={`text-[10px] font-black uppercase tracking-[0.24em] block ${isLight ? "text-indigo-700" : "text-purple-300"}`}>
                TAB 2 • 15 OFFICIAL MEDALS &amp; UNLOCK CRITERIA
              </span>
              <h2 className={`text-xl font-black ${isLight ? "text-slate-900" : "text-white"}`}>
                Rewards &amp; Shining Medal Rules Engine
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetBadges}
              className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition ${isLight
                  ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800"
                  : "celestial-btn-slate"
                }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Rules</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition ${isLight
                  ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700"
                  : "celestial-btn-slate"
                }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tier Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: `All Medals (${badgeRules.length})` },
              { id: "gold", label: "Sovereign Gold (5)" },
              { id: "silver", label: "Sterling Silver (5)" },
              { id: "bronze", label: "Burnished Bronze (5)" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTierTab(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer transition ${tierTab === t.id
                    ? isLight
                      ? "bg-[#78350F] text-amber-100 shadow-xs"
                      : "celestial-btn-gold"
                    : isLight
                      ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700"
                      : "celestial-btn-slate"
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <span className={`text-[11px] font-bold ${isLight ? "text-emerald-800" : "text-cyan-300"}`}>
            Edits recalculate user medals live in the table below
          </span>
        </div>

        {/* Editable Medal Rules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[470px] overflow-y-auto pr-1">
          {visibleBadges.map((b) => {
            const isEditing = editingId === b.id;
            return (
              <div
                key={b.id}
                className={`rounded-2xl p-4 border transition space-y-3 ${isLight
                    ? b.enabled
                      ? b.tier === "gold"
                        ? "bg-[#FCF6E6] border-[#DFC584] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                        : b.tier === "silver"
                          ? "bg-[#F4F5F7] border-[#C6CDD8] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                          : "bg-[#FCF2EA] border-[#E0B79E] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                      : "bg-[#F4EFE5] border-[#DDD3C1] opacity-65"
                    : b.enabled
                      ? b.tier === "gold"
                        ? "bg-[#0B1128] border-amber-400/65"
                        : b.tier === "silver"
                          ? "bg-[#0B1128] border-slate-300/55"
                          : "bg-[#0B1128] border-orange-400/55"
                      : "bg-[#0B1128] border-white/10 opacity-60"
                  }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`rounded-2xl p-1.5 shrink-0 ${isLight
                        ? "bg-[#FAF6EC] border border-[#DDD1B8] shadow-[inset_0_2px_5px_rgba(72,52,22,0.08)]"
                        : ""
                      }`}
                  >
                    <LiveShiningMetallicMedalSVG
                      badge={b}
                      size={58}
                      showRibbon={true}
                      isEarned={b.enabled}
                      isLight={isLight}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className={`text-sm font-black truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                        {b.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setEditingId(isEditing ? null : b.id)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0 transition ${isLight
                            ? "bg-white hover:bg-slate-100 border border-slate-200 text-indigo-800"
                            : "bg-white/10 hover:bg-white/20 text-cyan-200"
                          }`}
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>{isEditing ? "Done" : "Edit"}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${isLight
                            ? "bg-amber-50 text-amber-900 border-amber-200"
                            : "bg-amber-400/20 text-amber-200 border-amber-400/40"
                          }`}
                      >
                        +{b.curos} Curos
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${isLight
                            ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                            : "bg-cyan-500/15 text-cyan-200 border-cyan-400/35"
                          }`}
                      >
                        Target: {b.target} {b.unit}
                      </span>
                      <span className={`text-[10px] font-bold uppercase ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                        • {b.category}
                      </span>
                    </div>

                    <p className={`text-[11px] mt-1.5 leading-snug ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                      {b.ruleText}
                    </p>
                  </div>
                </div>

                {/* Inline Rule Editor Controls */}
                {isEditing && (
                  <div className={`pt-3 border-t space-y-2.5 ${isLight ? "border-slate-200" : "border-white/15"}`}>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className={`text-[9.5px] font-black uppercase block mb-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                          Target ({b.metricKey})
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={b.target}
                          onChange={(e) =>
                            onUpdateBadge(b.id, {
                              target: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-black outline-none ${isLight
                              ? "bg-white border-slate-300 text-slate-900"
                              : "bg-[#050816] border-cyan-400/60 text-white"
                            }`}
                        />
                      </div>
                      <div>
                        <label className={`text-[9.5px] font-black uppercase block mb-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                          Bonus Curos
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={b.curos}
                          onChange={(e) =>
                            onUpdateBadge(b.id, {
                              curos: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-black outline-none ${isLight
                              ? "bg-white border-amber-300 text-amber-900"
                              : "bg-[#050816] border-amber-400/60 text-amber-200"
                            }`}
                        />
                      </div>
                      <div className="flex flex-col justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateBadge(b.id, { enabled: !b.enabled })
                          }
                          className={`w-full py-1.5 rounded-lg text-[11px] font-black cursor-pointer border ${b.enabled
                              ? isLight
                                ? "bg-emerald-700 border-emerald-700 text-white"
                                : "bg-emerald-400 border-emerald-400 text-slate-950"
                              : isLight
                                ? "bg-rose-50 border-rose-200 text-rose-800"
                                : "bg-rose-500/25 text-rose-200 border-rose-400/50"
                            }`}
                        >
                          {b.enabled ? "Active ✓" : "Disabled"}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className={`text-[9.5px] font-black uppercase block mb-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                        Rule Description
                      </label>
                      <input
                        type="text"
                        value={b.ruleText}
                        onChange={(e) =>
                          onUpdateBadge(b.id, { ruleText: e.target.value })
                        }
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none ${isLight
                            ? "bg-white border-slate-300 text-slate-900"
                            : "bg-[#050816] border-white/25 text-white"
                          }`}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. MODAL 3: AGENTIC CURO & REWARDS COMMAND CO-PILOT (DIRECT WORKFLOW EXECUTION)
// ============================================================================
function CelestialAiAssistantModal({
  isOpen,
  onClose,
  kpis,
  users,
  curoConfig,
  badgeRules,
  onAdjustUsersBatch,
  onUpdateProgram,
  onAddProgram,
  onUpdateRule,
  onUpdateBadge,
  onResetDefaults,
  onResetBadges,
  onSetTableViewMode,
  onSetSearchQuery,
  onSelectUser,
  isLight = false,
}) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([]);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      initializedRef.current = false;
      return;
    }
    if (!initializedRef.current) {
      initializedRef.current = true;
      setMessages([
        {
          role: "ai",
          text: `Curo AI Agent online (${kpis.totalCuros.toLocaleString()} Curos in circulation • ${kpis.activeHolders}/${kpis.totalUsers} active holders • ${kpis.totalMedalsUnlocked} medals unlocked). Tell me any change to execute directly — e.g. "Give +50 Curos to Aarav", "Grant 25 Curos to zero-balance learners", "Set Curos Bronze target to 80", or "Set Client Relationships reward to 120".`,
          actions: [],
        },
      ]);
    }
  }, [isOpen, kpis]);

  if (!isOpen) return null;

  const quickActions = [
    {
      label: "⚡ Grant +25 Curos to all 0-balance learners",
      prompt: "Grant +25 Curos to all zero balance learners",
    },
    {
      label: "⚡ Set Curos Bronze target to 80 Curos",
      prompt: "Set Curos Bronze target to 80",
    },
    {
      label: "⚡ Set Quiz Mastery Bonus rule to 35 Curos",
      prompt: "Set Quiz Mastery Bonus rule to 35 Curos",
    },
    {
      label: "📊 Audit top medalists & economy status",
      prompt: "Audit top medalists and nearest Bronze candidates",
    },
  ];

  // Fuzzy entity matchers for direct agentic execution
  const findMatchingUsers = (textLower) => {
    if (/(zero[\s-]?balance|0[\s-]?curos|empty wallet|no curos|unfunded)/i.test(textLower)) {
      return { label: "zero-balance learners", list: users.filter((u) => u.curos === 0) };
    }
    if (/\b(everyone|everybody|all learners|all users|every user|every learner)\b/i.test(textLower)) {
      return { label: "all learners", list: users };
    }
    const roleMatch = [
      "team leader",
      "franchise partner",
      "franchise employee",
      "franchise developer",
      "head office staff",
      "head office",
    ].find((r) => textLower.includes(r));
    if (roleMatch) {
      return {
        label: `all ${roleMatch} accounts`,
        list: users.filter((u) => u.role.toLowerCase().includes(roleMatch)),
      };
    }
    // Match exact or first-name user mentions (prefer longest match first)
    const sortedByLen = [...users].sort((a, b) => b.name.length - a.name.length);
    const matched = sortedByLen.filter((u) => {
      const full = u.name.toLowerCase();
      const first = full.split(/\s+/)[0];
      return textLower.includes(full) || (first.length >= 3 && new RegExp(`\\b${first}\\b`, "i").test(textLower));
    });
    if (matched.length > 0) {
      return { label: matched.map((u) => u.name).join(", "), list: matched };
    }
    return { label: "", list: [] };
  };

  const findMatchingBadge = (textLower) => {
    const sorted = [...badgeRules].sort((a, b) => b.name.length - a.name.length);
    return sorted.find((b) => textLower.includes(b.name.toLowerCase()));
  };

  const findMatchingProgram = (textLower) => {
    const progs = curoConfig?.programs || [];
    const exact = progs.find((p) => textLower.includes(p.name.toLowerCase()));
    if (exact) return exact;
    return progs.find((p) => {
      const words = p.name.toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
      return words.some((w) => textLower.includes(w));
    });
  };

  const findMatchingRule = (textLower) => {
    const rules = curoConfig?.rules || [];
    const exact = rules.find((r) => textLower.includes(r.title.toLowerCase()));
    if (exact) return exact;
    return rules.find((r) => {
      const words = r.title.toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
      return words.some((w) => textLower.includes(w));
    });
  };

  const handleAsk = async (customQ) => {
    const q = (customQ || input).trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);

    const lower = q.toLowerCase();
    const executedActions = [];
    const replyParts = [];

    // 1) UI / View / Wallet Navigation Actions
    if (/\b(sort|switch|show|view)\b.*\b(medals?)\b/i.test(lower) && !/\b(target|reward|curo|enable|disable|set)\b/i.test(lower)) {
      onSetTableViewMode("medals");
      executedActions.push("Switched leaderboard view → Shining Medals Registry");
    } else if (/\b(sort|switch|show|view)\b.*\b(curos?)\b/i.test(lower) && !/\b(give|grant|add|deduct|set|change)\b/i.test(lower)) {
      onSetTableViewMode("curos");
      executedActions.push("Switched leaderboard view → Curos Balance");
    }

    const filterMatch = q.match(/(?:filter|search)\s+(?:leaderboard\s+)?(?:for|by)?\s*["']?([a-z0-9\s.-]+?)["']?$/i);
    if (filterMatch && !/\bclear\b/i.test(lower)) {
      const term = filterMatch[1].trim();
      onSetSearchQuery(term);
      executedActions.push(`Filtered leaderboard by "${term}"`);
    } else if (/\bclear\s+(?:filter|search)\b/i.test(lower)) {
      onSetSearchQuery("");
      executedActions.push("Cleared leaderboard search filter");
    }

    if (/\bopen\b.*\b(wallet|profile|treasury)\b/i.test(lower)) {
      const { list } = findMatchingUsers(lower);
      if (list.length > 0) {
        onSelectUser(list[0].id);
        executedActions.push(`Opened ${list[0].name}'s Treasury Wallet`);
      }
    }

    // 2) Reset Commands
    if (/\breset\b.*\b(medal|badge)\b/i.test(lower)) {
      onResetBadges();
      executedActions.push("Restored all 15 medal rules to defaults");
    } else if (/\breset\b.*\b(curo|program|economy|all)\b/i.test(lower)) {
      onResetDefaults();
      executedActions.push("Restored Curo programs & earning rules to defaults");
    }

    // 3) Add New Program Rule: `add program "Name" with 150 curos`
    const addProgMatch = q.match(/add\s+(?:new\s+)?program\s+["']?([^"']+?)["']?(?:\s+(?:with|for|at|=|reward)\s+(\d+))?(?:\s*curos?)?$/i);
    if (addProgMatch) {
      const progName = addProgMatch[1].trim();
      const rewardAmt = Math.max(5, Number(addProgMatch[2]) || 100);
      await onAddProgram({
        id: `prog_${Date.now()}`,
        name: progName,
        rewardAmount: rewardAmt,
        active: true,
        description: "Created by Curo AI Agent.",
      });
      executedActions.push(`Created program "${progName}" (+${rewardAmt} Curos)`);
    }

    // 4) Modify Badge / Medal Rules (target, curos bonus, enable/disable)
    const matchedBadge = findMatchingBadge(lower);
    if (matchedBadge && /\b(set|change|update|make|lower|raise|increase|decrease|enable|disable|activate|pause|turn)\b/i.test(lower)) {
      const numMatch = q.match(/\b(\d+)\b/);
      const numVal = numMatch ? Number(numMatch[1]) : null;
      const patch = {};
      if (/\b(disable|deactivate|pause|turn off)\b/i.test(lower)) {
        patch.enabled = false;
      } else if (/\b(enable|activate|turn on)\b/i.test(lower)) {
        patch.enabled = true;
      }
      if (numVal !== null) {
        if (/\b(reward|bonus|payout|prize|curos?\s*reward|curo\s*bonus)\b/i.test(lower)) {
          patch.curos = Math.max(0, numVal);
        } else {
          patch.target = Math.max(1, numVal);
        }
      }
      if (Object.keys(patch).length > 0) {
        await onUpdateBadge(matchedBadge.id, patch);
        const changes = Object.entries(patch)
          .map(([k, v]) => `${k}: ${v}`)
          .join(", ");
        executedActions.push(`Updated ${matchedBadge.name} (${changes})`);
      }
    }

    // 5) Modify Existing Program Completion Reward / Status
    const matchedProgram = !addProgMatch ? findMatchingProgram(lower) : null;
    if (matchedProgram && !matchedBadge && /\b(set|change|update|make|pause|disable|enable|activate|raise|lower)\b/i.test(lower)) {
      const numMatch = q.match(/\b(\d+)\b/);
      const numVal = numMatch ? Number(numMatch[1]) : null;
      const patch = {};
      if (/\b(pause|disable|deactivate)\b/i.test(lower)) patch.active = false;
      if (/\b(activate|enable|resume)\b/i.test(lower)) patch.active = true;
      if (numVal !== null) patch.rewardAmount = Math.max(5, numVal);
      if (Object.keys(patch).length > 0) {
        await onUpdateProgram(matchedProgram.id, patch);
        const changes = Object.entries(patch)
          .map(([k, v]) => `${k}: ${v}`)
          .join(", ");
        executedActions.push(`Updated program "${matchedProgram.name}" (${changes})`);
      }
    }

    // 6) Modify Automated Earning Rule
    const matchedRule = findMatchingRule(lower);
    if (matchedRule && !matchedBadge && !matchedProgram && /\b(set|change|update|make|enable|disable|activate|pause|turn)\b/i.test(lower)) {
      const numMatch = q.match(/\b(\d+)\b/);
      const numVal = numMatch ? Number(numMatch[1]) : null;
      const patch = {};
      if (/\b(disable|pause|turn off)\b/i.test(lower)) patch.enabled = false;
      if (/\b(enable|activate|turn on)\b/i.test(lower)) patch.enabled = true;
      if (numVal !== null) patch.reward = Math.max(0, numVal);
      if (Object.keys(patch).length > 0) {
        onUpdateRule(matchedRule.id, patch);
        const changes = Object.entries(patch)
          .map(([k, v]) => `${k}: ${v}`)
          .join(", ");
        executedActions.push(`Updated rule "${matchedRule.title}" (${changes})`);
      }
    }

    // 7) Grant / Deduct Curos to Learner(s) or Group(s)
    const isGrant = /\b(give|grant|add|award|boost|credit|send)\b/i.test(lower);
    const isDeduct = /\b(deduct|remove|subtract|debit|reduce|penalize)\b/i.test(lower);
    if ((isGrant || isDeduct) && !matchedBadge && !matchedProgram && !matchedRule) {
      const amtMatch = q.match(/[+-]?\s*(\d+)\s*(?:curos?)?/i);
      const amt = amtMatch ? Math.max(1, Number(amtMatch[1])) : 25;
      const signedDelta = isDeduct ? -amt : amt;
      const { label, list } = findMatchingUsers(lower);
      if (list.length > 0) {
        await onAdjustUsersBatch(list, signedDelta);
        const verb = signedDelta > 0 ? `Granted +${signedDelta}` : `Deducted ${Math.abs(signedDelta)}`;
        executedActions.push(`${verb} Curos → ${list.length} account(s) (${label})`);
        replyParts.push(
          `Done! ${verb} Curos across ${list.length} learner(s) (${label}). KPIs, wallet balances, and earned medals have been recalculated live.`
        );
      } else {
        replyParts.push(
          `I understood "${isDeduct ? "deduct" : "grant"} ${amt} Curos", but couldn't match a learner name or group. Try naming a learner (e.g. "${users[0]?.name?.split(" ")[0] || "Aarav"}"), a role (e.g. "Team Leader"), or "zero balance learners".`
        );
      }
    }

    // Build agent summary response when actions were executed
    if (executedActions.length > 0 && replyParts.length === 0) {
      replyParts.push(
        `Executed ${executedActions.length} direct update${executedActions.length > 1 ? "s" : ""} on the Curo & Rewards ledger. All dashboard totals and medals are now live-synced.`
      );
    }

    // 8) Fallback: Live Audit / Backend Agent / Analytics Q&A if no mutation executed
    if (executedActions.length === 0 && replyParts.length === 0) {
      if (lower.includes("medal") || lower.includes("most") || lower.includes("top") || lower.includes("audit")) {
        const topByMedals = [...users]
          .sort((a, b) => b.earnedMedals.length - a.earnedMedals.length || b.curos - a.curos)
          .slice(0, 3)
          .map((u) => `${u.name} (${u.earnedMedals.length} medals, ${u.curos} Curos)`)
          .join(" • ");
        const nearBronze = users
          .filter((u) => u.curos > 0 && u.curos < 100)
          .map((u) => `${u.name} (${u.curos}/100)`)
          .join(", ");
        const zeroCount = users.filter((u) => u.curos === 0).length;
        replyParts.push(
          `Economy Audit: Leaders → ${topByMedals}. ${
            nearBronze ? `Near Curos Bronze: ${nearBronze}. ` : ""
          }${zeroCount} learners have 0 Curos — tell me "Grant +25 Curos to zero balance learners" and I'll execute it right now.`
        );
      } else if (lower.includes("closest") || lower.includes("bronze")) {
        const nearBronze = users
          .filter((u) => u.curos > 0 && u.curos < 100)
          .map((u) => `${u.name} (${u.curos}/100 Curos)`)
          .join(", ");
        replyParts.push(
          nearBronze
            ? `Learners closest to Curos Bronze: ${nearBronze}. Say "Set Curos Bronze target to 80" or "Give +30 Curos to ${nearBronze.split(" ")[0]}" to execute.`
            : `Every funded learner has crossed 100 Curos! Ask me to boost earners toward Curos Silver (500) or adjust badge targets.`
        );
      } else {
        // Attempt backend AI Agent Command if FastAPI server is active
        let backendReply = "";
        try {
          const token = localStorage.getItem("token") || localStorage.getItem("access_token");
          const headers = token ? { Authorization: `Bearer ${token}` } : {};
          const res = await axios.post(`${API_BASE_URL}/api/agent/command`, { prompt: q }, { headers });
          backendReply = res.data?.answer || "";
        } catch {
          // Local deterministic copilot remains seamless offline
        }
        const zeroCount = users.filter((u) => u.curos === 0).length;
        replyParts.push(
          backendReply ||
            `Live Telemetry: ${kpis.totalCuros.toLocaleString()} Curos held across ${kpis.activeHolders}/${kpis.totalUsers} users (${zeroCount} at 0 Curos). You can command me directly to grant/deduct Curos, edit any medal target or reward, pause/add programs, or switch leaderboard views.`
        );
      }
    }

    setMessages((prev) => [
      ...prev,
      { role: "user", text: q },
      { role: "ai", text: replyParts.join(" "), actions: executedActions },
    ]);
    setBusy(false);
  };

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        isLight ? "bg-slate-900/45 backdrop-blur-sm" : "bg-black/82 backdrop-blur-md"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl rounded-3xl p-6 space-y-5 relative overflow-hidden ${
          isLight
            ? "bg-[#FDFBF6] border-2 border-[#C7A96D] shadow-[0_24px_60px_rgba(72,48,18,0.22)] text-[#1F170E]"
            : "bg-[#070B1D] border-2 border-[#38BDF8] shadow-[0_0_60px_rgba(56,189,248,0.35),0_28px_70px_rgba(0,0,0,0.95)] text-white"
        }`}
      >
        <div className={`flex items-center justify-between gap-4 border-b pb-4 ${isLight ? "border-[#E6DDD0]" : "border-white/15"}`}>
          <div className="flex items-center gap-4">
            <CelestialAiModelAvatar size={76} allowUpload={true} isLight={isLight} />
            <div>
              <span className={`text-[10px] font-black uppercase tracking-[0.22em] block ${isLight ? "text-[#7A440B]" : "text-[#38BDF8]"}`}>
                AGENTIC WORKFLOW • DIRECT EXECUTION ENABLED
              </span>
              <h2 className={`text-xl font-black ${isLight ? "text-[#1A120A]" : "text-white"}`}>
                Curo Autonomous AI Agent
              </h2>
              <p className={`text-[11px] font-semibold ${isLight ? "text-[#5C4B38]" : "text-slate-300"}`}>
                Ask me to grant Curos, edit medal/program rules, or filter the leaderboard • Click avatar to swap PNG
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition ${
              isLight
                ? "bg-[#F4EDE0] hover:bg-[#E7DEC9] border border-[#D4C5AA] text-[#3B2C1B]"
                : "celestial-btn-slate"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Agentic Quick Execution Workflows */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {quickActions.map((qa, idx) => (
            <button
              key={idx}
              type="button"
              disabled={busy}
              onClick={() => handleAsk(qa.prompt)}
              className={`text-left px-3.5 py-2.5 rounded-xl border text-[11.5px] font-bold flex items-center justify-between gap-2 cursor-pointer transition disabled:opacity-50 ${
                isLight
                  ? "bg-[#FCF7E8] border-[#DFC68B] hover:border-[#A87D10] text-[#4D2903]"
                  : "bg-[#0D1633] border-cyan-400/45 hover:border-amber-300 text-slate-100"
              }`}
            >
              <span className="truncate">{qa.label}</span>
              <ChevronRight className={`w-4 h-4 shrink-0 ${isLight ? "text-[#8A5A08]" : "text-amber-300"}`} />
            </button>
          ))}
        </div>

        {/* Agent Conversation & Execution Log */}
        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`p-3.5 rounded-2xl text-xs leading-relaxed font-semibold space-y-2 ${
                m.role === "user"
                  ? isLight
                    ? "ml-10 bg-[#7A440B] text-amber-50"
                    : "ml-10 bg-purple-600/35 border border-purple-400/60 text-white"
                  : isLight
                  ? "mr-4 bg-[#F6F1E6] border border-[#D8CBB4] text-[#24180C]"
                  : "mr-4 bg-[#0B132B] border border-cyan-400/45 text-slate-100"
              }`}
            >
              <div>{m.text}</div>
              {Array.isArray(m.actions) && m.actions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {m.actions.map((act, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black border ${
                        isLight
                          ? "bg-[#DCF4E7] border-[#1E8259] text-[#084D35]"
                          : "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      <span>{act}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Agent Command Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className={`flex items-center gap-2 pt-2 border-t ${isLight ? "border-[#E6DDD0]" : "border-white/15"}`}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Command agent directly (e.g. "Give +50 Curos to Aarav" or "Set Curos Bronze target to 80")...'
            className={`flex-1 rounded-xl border px-4 py-2.5 text-xs font-bold outline-none ${
              isLight
                ? "bg-[#FFFDF8] border-[#CBBBA0] focus:border-[#8A5A08] text-[#1F170E] placeholder:text-[#8E7D6A]"
                : "bg-[#050816] border-cyan-400/55 focus:border-amber-300 text-white"
            }`}
          />
          <button
            type="submit"
            disabled={busy}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50 ${
              isLight ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100" : "celestial-btn-gold"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{busy ? "Running..." : "Execute"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 9. USER INSPECT & CURO ADJUSTMENT MODAL (CLICK ANY USER TAB IN TABLE)
// ============================================================================
function UserTreasuryModal({ user, onClose, onAdjustCuros, isLight = false }) {
  const [deltaAmt, setDeltaAmt] = useState("25");

  if (!user) return null;
  const amt = Math.max(1, Number(deltaAmt) || 0);

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto ${isLight ? "bg-slate-900/45 backdrop-blur-sm" : "bg-black/82 backdrop-blur-md"
        }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl rounded-3xl p-6 space-y-5 my-auto ${isLight
            ? "bg-[#FDFBF6] border border-[#DEC897] shadow-[0_24px_60px_rgba(72,52,22,0.18)] text-[#1F170E]"
            : "bg-[#070B1D] border-2 border-[#FDE047] shadow-[0_0_55px_rgba(250,204,21,0.3),0_28px_70px_rgba(0,0,0,0.95)] text-white"
          }`}
      >
        <div className={`flex items-start justify-between gap-3 border-b pb-4 ${isLight ? "border-[#E6DDD0]" : "border-white/15"}`}>
          <div>
            <span className={`text-[10px] font-black uppercase tracking-[0.22em] block ${isLight ? "text-emerald-800" : "text-cyan-300"}`}>
              INDIVIDUAL WALLET &amp; MEDAL VAULT
            </span>
            <h3 className={`text-xl font-black mt-0.5 ${isLight ? "text-slate-900" : "text-white"}`}>{user.name}</h3>
            <p className={`text-xs font-semibold mt-0.5 ${isLight ? "text-slate-600" : "text-slate-300"}`}>
              {user.role} • Partner: {user.franchise_partner || "-"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition ${isLight
                ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700"
                : "celestial-btn-slate"
              }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Balance + Medal Summary */}
        <div className="grid grid-cols-2 gap-3">
          <div className={`p-4 rounded-2xl border ${isLight ? "bg-[#FEF9EB] border-[#EED99D]" : "bg-[#0B122B] border-amber-400/55"}`}>
            <span className={`text-[10px] font-black uppercase block ${isLight ? "text-amber-800" : "text-amber-300"}`}>
              Current Curos
            </span>
            <span className={`text-3xl font-black mt-1 block font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
              {user.curos}
            </span>
          </div>
          <div className={`p-4 rounded-2xl border ${isLight ? "bg-[#F3F2FF] border-[#D3CFFB]" : "bg-[#0B122B] border-purple-400/55"}`}>
            <span className={`text-[10px] font-black uppercase block ${isLight ? "text-indigo-800" : "text-purple-300"}`}>
              Unlocked Medals
            </span>
            <span className={`text-3xl font-black mt-1 block font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
              {user.earnedMedals?.length || 0}{" "}
              <span className={`text-sm ${isLight ? "text-slate-500" : "text-slate-400"}`}>/ 15</span>
            </span>
          </div>
        </div>

        {/* Shining Earned Medals Showcase */}
        <div className="space-y-2">
          <span className={`text-[11px] font-black uppercase tracking-wider block ${isLight ? "text-amber-800" : "text-amber-200"}`}>
            Unlocked Shining Medals ({user.earnedMedals?.length || 0})
          </span>
          {!user.earnedMedals || user.earnedMedals.length === 0 ? (
            <div
              className={`p-4 rounded-2xl border text-xs font-semibold text-center ${isLight ? "bg-slate-50 border-slate-200 text-slate-600" : "bg-[#050816] border-white/10 text-slate-400"
                }`}
            >
              No medals unlocked yet — grant Curos below to trigger Curos Bronze (100).
            </div>
          ) : (
            <div
              className={`flex flex-wrap items-center gap-3 p-3.5 rounded-2xl border ${isLight ? "cream-medal-tray" : "bg-[#050816] border-white/15"
                }`}
            >
              {user.earnedMedals.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col items-center text-center w-20"
                >
                  <LiveShiningMetallicMedalSVG
                    badge={m}
                    size={54}
                    showRibbon={true}
                    isEarned={true}
                    isLight={isLight}
                  />
                  <span className={`text-[9.5px] font-extrabold mt-1 leading-tight ${isLight ? "text-slate-800" : "text-slate-200"}`}>
                    {m.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Adjust Curos Controls */}
        <div className={`space-y-2.5 pt-2 border-t ${isLight ? "border-slate-200" : "border-white/15"}`}>
          <span className={`text-[11px] font-black uppercase tracking-wider block ${isLight ? "text-emerald-800" : "text-cyan-300"}`}>
            Adjust Curos Balance
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {[25, 50, 100].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => onAdjustCuros(user, val)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer transition ${isLight ? "bg-amber-600 hover:bg-amber-700 text-white" : "celestial-btn-gold"
                  }`}
              >
                +{val} Curos
              </button>
            ))}
            <input
              type="number"
              min="1"
              value={deltaAmt}
              onChange={(e) => setDeltaAmt(e.target.value)}
              className={`w-20 rounded-xl border px-3 py-2 text-xs font-black outline-none ml-auto ${isLight
                  ? "bg-slate-50 border-slate-300 text-slate-900"
                  : "bg-[#050816] border-white/25 text-white"
                }`}
            />
            <button
              type="button"
              onClick={() => onAdjustCuros(user, amt)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer transition ${isLight ? "bg-[#065F46] hover:bg-[#044E3A] text-white" : "celestial-btn-cyan"
                }`}
            >
              Grant
            </button>
            <button
              type="button"
              disabled={user.curos <= 0}
              onClick={() => onAdjustCuros(user, -amt)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer disabled:opacity-40 transition ${isLight
                  ? "bg-slate-200 hover:bg-slate-300 text-slate-800"
                  : "celestial-btn-slate"
                }`}
            >
              Deduct
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 10. MAIN COMPONENT: CuroManagement (DIGITAL + CELESTIAL EDITION)
// ============================================================================
export default function CuroManagement() {
  const { isLight, toggleTheme } = usePageTheme();
  const [rawUsers, setRawUsers] = useState([]);
  const [syncing, setSyncing] = useState(false);

  // Editable Curo Config (Tab 1)
  const [curoConfig, setCuroConfig] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CURO_RULES);
      return saved ? JSON.parse(saved) : DEFAULT_CURO_CONFIG;
    } catch {
      return DEFAULT_CURO_CONFIG;
    }
  });

  // Editable 15-Medal Rules (Tab 2)
  const [badgeRules, setBadgeRules] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BADGE_RULES);
      return saved ? JSON.parse(saved) : DEFAULT_BADGE_RULES;
    } catch {
      return DEFAULT_BADGE_RULES;
    }
  });

  // User Curo Adjustments
  const [userCuroOverrides, setUserCuroOverrides] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USER_CUROS);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CURO_RULES, JSON.stringify(curoConfig));
    } catch {
      // Ignore quota
    }
  }, [curoConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BADGE_RULES, JSON.stringify(badgeRules));
    } catch {
      // Ignore quota
    }
  }, [badgeRules]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_USER_CUROS,
        JSON.stringify(userCuroOverrides)
      );
    } catch {
      // Ignore quota
    }
  }, [userCuroOverrides]);

  // Modals & Table Filter State
  const [curoModalOpen, setCuroModalOpen] = useState(false);
  const [rewardsModalOpen, setRewardsModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);

  // Outside-table Primary Filter: 'curos' | 'medals'
  const [tableViewMode, setTableViewMode] = useState("curos");
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Sync live backend telemetry
  const fetchLiveEconomy = useCallback(async (isRefresh = false) => {
    if (isRefresh) setSyncing(true);
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("access_token") || localStorage.getItem("token")
        : null;
    const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      // Also fetch live badges if available
      const badgesRes = await axios.get(`${API_BASE_URL}/badges/all`, {
        params: { _t: Date.now() },
        headers: authHeaders,
      });
      if (Array.isArray(badgesRes.data) && badgesRes.data.length > 0) {
        setBadgeRules((prev) =>
          prev.map((r) => {
            const dbMatch = badgesRes.data.find((b) => b.badge_id === r.badge_id || b.name === r.name);
            if (dbMatch) {
              return {
                ...r,
                target: dbMatch.requirement_value ?? r.target,
                curos: dbMatch.curos_reward ?? r.curos,
                ruleText: dbMatch.description ?? r.ruleText,
                enabled: dbMatch.is_active ?? r.enabled,
              };
            }
            return r;
          })
        );
      }
    } catch {
      // Ignore optional badge sync
    }

    try {
      // Fetch live programs if available
      const progRes = await axios.get(`${API_BASE_URL}/curo/programs`, {
        params: { _t: Date.now() },
        headers: authHeaders,
      });
      if (Array.isArray(progRes.data) && progRes.data.length > 0) {
        setCuroConfig((prev) => ({
          ...prev,
          programs: progRes.data.map((p) => ({
            id: p.id || `prog_${p.program_id}`,
            name: p.name || p.program_name || "Program",
            rewardAmount: p.reward_amount || p.curos || 85,
            active: p.status === "Active" || p.active !== false,
            description: p.description || "Active curriculum module completion grant.",
          })),
        }));
      }
    } catch {
      // Fall back to default config
    }

    const rosterEndpoints = [
      `${API_BASE_URL}/analytics/leaderboards`,
      `${API_BASE_URL}/admin/curo-management`,
    ];

    for (const url of rosterEndpoints) {
      try {
        const res = await axios.get(url, {
          params: { _t: Date.now() },
          headers: authHeaders,
        });
        const list = res.data?.competitors || res.data?.users;
        if (Array.isArray(list) && list.length > 0) {
          setRawUsers(
            list.map((u, idx) => ({
              id: u.id ?? u.user_id ?? idx + 1,
              name: u.name || u.full_name || `Learner #${idx + 1}`,
              role: u.role || "Learner",
              franchise_partner: u.franchise_partner || u.manager_name || "-",
              curos: Number(u.curos ?? u.curos_balance ?? 0),
              completion: Number(u.programs_completed ?? u.completion ?? 0),
              application:
                Number(u.application_pct || 0) >= 80
                  ? 5
                  : Number(u.application_pct || 0) > 0
                    ? 1
                    : 0,
              retention:
                Number(u.retention_pct || 0) >= 80
                  ? 3
                  : Number(u.retention_pct || 0) > 0
                    ? 1
                    : 0,
              streak: Number(u.streak_days ?? u.current_streak ?? 0),
            }))
          );
          setSyncing(false);
          return;
        }
      } catch {
        // Continue to next endpoint
      }
    }
    setSyncing(false);
  }, []);

  useEffect(() => {
    fetchLiveEconomy(false);
  }, [fetchLiveEconomy]);

  // Dynamically Compute Every User's Earned Shining Medals from Active Badge Rules
  const enrichedUsers = useMemo(() => {
    const activeRules = badgeRules.filter((b) => b.enabled);
    return rawUsers.map((u) => {
      const liveCuros =
        userCuroOverrides[u.id] !== undefined ? userCuroOverrides[u.id] : u.curos;
      const metrics = {
        curos: liveCuros,
        completion: Number(u.completion || 0),
        application: Number(u.application || 0),
        retention: Number(u.retention || 0),
        streak: Number(u.streak || 0),
      };

      const earnedMedals = activeRules
        .filter((rule) => Number(metrics[rule.metricKey] || 0) >= rule.target)
        .sort((a, b) => {
          const rankOrder = { gold: 3, silver: 2, bronze: 1 };
          return (rankOrder[b.tier] || 0) - (rankOrder[a.tier] || 0);
        });

      const goldCount = earnedMedals.filter((m) => m.tier === "gold").length;
      const silverCount = earnedMedals.filter((m) => m.tier === "silver").length;
      const bronzeCount = earnedMedals.filter((m) => m.tier === "bronze").length;

      return {
        ...u,
        curos: liveCuros,
        earnedMedals,
        goldCount,
        silverCount,
        bronzeCount,
      };
    });
  }, [rawUsers, userCuroOverrides, badgeRules]);

  // Sorted & Filtered Roster Based on Outside 'Curos' vs 'Medals' Toggle
  const displayedUsers = useMemo(() => {
    const filtered = enrichedUsers.filter((u) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          u.name.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q) ||
          u.earnedMedals.some((m) => m.name.toLowerCase().includes(q))
        );
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (tableViewMode === "medals") {
        return (
          b.earnedMedals.length - a.earnedMedals.length ||
          b.goldCount - a.goldCount ||
          b.silverCount - a.silverCount ||
          b.curos - a.curos
        );
      }
      return (
        b.curos - a.curos ||
        b.earnedMedals.length - a.earnedMedals.length ||
        a.name.localeCompare(b.name)
      );
    });
  }, [enrichedUsers, searchQuery, tableViewMode]);

  // Live KPI Aggregates
  const kpis = useMemo(() => {
    const totalCuros = enrichedUsers.reduce((s, u) => s + u.curos, 0);
    const activeHolders = enrichedUsers.filter((u) => u.curos > 0).length;
    const totalMedalsUnlocked = enrichedUsers.reduce(
      (s, u) => s + u.earnedMedals.length,
      0
    );
    const avgCuros =
      activeHolders > 0 ? Math.round(totalCuros / activeHolders) : 0;
    const participationPct =
      enrichedUsers.length > 0
        ? Math.round((activeHolders / enrichedUsers.length) * 100)
        : 0;

    return {
      totalCuros,
      activeHolders,
      totalMedalsUnlocked,
      avgCuros,
      totalUsers: enrichedUsers.length,
      participationPct,
    };
  }, [enrichedUsers]);

  const activeSelectedUser = useMemo(
    () => enrichedUsers.find((u) => u.id === selectedUserId) || null,
    [enrichedUsers, selectedUserId]
  );

  // Handlers for Tab 1 (Curo Config)
  const handleUpdateProgram = async (id, patch) => {
    setCuroConfig((prev) => ({
      ...prev,
      programs: prev.programs.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    try {
      const numId = typeof id === "number" ? id : parseInt(String(id).replace("prog_", ""), 10);
      if (numId && !isNaN(numId)) {
        await api.put(`/curo/programs/${numId}`, patch);
      }
    } catch {
      // Saved in state
    }
    showToast("Updated Curo program allocation");
  };

  const handleAddProgram = async (prog) => {
    setCuroConfig((prev) => ({
      ...prev,
      programs: [...prev.programs, prog],
    }));
    try {
      await api.post("/curo/programs", {
        name: prog.name,
        reward_amount: prog.rewardAmount,
        status: prog.active ? "Active" : "Paused",
        description: prog.description,
      });
    } catch {
      // Saved in state
    }
    showToast(`Added "${prog.name}" (${prog.rewardAmount} Curos)`);
  };

  const handleUpdateRule = (id, patch) => {
    setCuroConfig((prev) => ({
      ...prev,
      rules: prev.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
    showToast("Updated Curo earning rule");
  };

  // Handler for Tab 2 (15-Medal Rules)
  const handleUpdateBadgeRule = async (id, patch) => {
    setBadgeRules((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...patch } : b))
    );
    const targetBadge = badgeRules.find((b) => b.id === id);
    if (targetBadge?.badge_id) {
      try {
        await api.put(`/badges/${targetBadge.badge_id}`, {
          requirement_value: patch.target,
          curos_reward: patch.curos,
          description: patch.ruleText,
          is_active: patch.enabled,
        });
      } catch {
        // Saved in state
      }
    }
    showToast("Updated medal unlock rule");
  };

  // Handler for Individual User Curo Adjustment
  const handleAdjustUserCuros = async (user, delta) => {
    const nextVal = Math.max(0, user.curos + delta);
    setUserCuroOverrides((prev) => ({ ...prev, [user.id]: nextVal }));
    try {
      await api.post("/curo/adjust", {
        user_id: user.id,
        delta: delta,
      });
    } catch {
      // Saved in state
    }
    showToast(
      delta > 0
        ? `Granted +${delta} Curos to ${user.name} (New Total: ${nextVal})`
        : `Deducted ${Math.abs(delta)} Curos from ${user.name} (New Total: ${nextVal})`
    );
  };

  // Batch Agentic User Curo Adjustment (used by Curo AI Agent workflows)
  const handleAdjustUsersBatch = async (targetUsers, delta) => {
    if (!Array.isArray(targetUsers) || targetUsers.length === 0) return;
    setUserCuroOverrides((prev) => {
      const next = { ...prev };
      targetUsers.forEach((u) => {
        const cur = prev[u.id] !== undefined ? prev[u.id] : u.curos;
        next[u.id] = Math.max(0, cur + delta);
      });
      return next;
    });
    await Promise.allSettled(
      targetUsers.map((u) =>
        api.post("/curo/adjust", {
          user_id: u.id,
          delta: delta,
        })
      )
    );
    showToast(
      delta > 0
        ? `AI Agent granted +${delta} Curos to ${targetUsers.length} learner${targetUsers.length > 1 ? "s" : ""}`
        : `AI Agent deducted ${Math.abs(delta)} Curos from ${targetUsers.length} learner${targetUsers.length > 1 ? "s" : ""}`
    );
  };

  // Sample 3 Shining Real Reward Medals (1 of 5 Rewards families: Curos) displayed on Tab 2
  const sampleGold = badgeRules.find((b) => b.id === "curos_gold") || badgeRules.find((b) => b.tier === "gold") || badgeRules[10];
  const sampleSilver = badgeRules.find((b) => b.id === "curos_silver") || badgeRules.find((b) => b.tier === "silver") || badgeRules[5];
  const sampleBronze = badgeRules.find((b) => b.id === "curos_bronze") || badgeRules.find((b) => b.tier === "bronze") || badgeRules[0];

  return (
    <MainLayout dark={!isLight} mainClassName={isLight ? "!bg-[#FAF7F0]" : ""}>
      <div
        style={{ colorScheme: isLight ? "light" : "dark" }}
        className={`-m-4 sm:-m-6 p-5 sm:p-7 min-h-screen font-sans space-y-6 overflow-x-hidden relative ${isLight
            ? "cream-atelier-stage text-[#24180C] selection:bg-amber-200 selection:text-[#1F170E]"
            : "celestial-digital-stage text-slate-100 selection:bg-cyan-400 selection:text-slate-950"
          }`}
      >
        {/* ===================================================================
        DIGITAL + CELESTIAL CSS SYSTEM
        - Deep Starlight Cosmos + Subtle Digital Coordinate Grid
        - 4 Streak-Style Digital Live-Glow KPI Cards
        - 3 Celestial Interactive Command Tabs (Curos / Rewards / AI Model)
        - Premium Bordered Table Vault with Separate Opaque User Tabs &
          Live-Shining 3D Mini Medals
        =================================================================== */}
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&display=swap');

          .font-curo-serif {
            font-family: 'Playfair Display', Georgia, Cambria, serif;
          }

          @property --cmrx1 { syntax: "<percentage>"; inherits: false; initial-value: 6%; }
          @property --cmry1 { syntax: "<percentage>"; inherits: false; initial-value: 8%; }
          @property --cmrx2 { syntax: "<percentage>"; inherits: false; initial-value: 46%; }
          @property --cmry2 { syntax: "<percentage>"; inherits: false; initial-value: 92%; }

          @keyframes cmTitleLiquidGold {
            0%   { background-position: 0% 50%; }
            50%  { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          @keyframes cmWarmAmbientDrift {
            0%, 100% { transform: translate3d(-6%, -4%, 0) scale(1); opacity: 0.72; }
            50%      { transform: translate3d(10%, 6%, 0) scale(1.12); opacity: 1; }
          }
          @keyframes cmGoldPathA {
            0%   { --cmrx1: 5%;  --cmry1: 6%;  }
            28%  { --cmrx1: 50%; --cmry1: 10%; }
            55%  { --cmrx1: 40%; --cmry1: 94%; }
            80%  { --cmrx1: 4%;  --cmry1: 72%; }
            100% { --cmrx1: 5%;  --cmry1: 6%;  }
          }
          @keyframes cmGoldPathB {
            0%   { --cmrx2: 46%; --cmry2: 92%; }
            34%  { --cmrx2: 8%;  --cmry2: 44%; }
            68%  { --cmrx2: 36%; --cmry2: 4%;  }
            100% { --cmrx2: 46%; --cmry2: 92%; }
          }

          /* 1. DIGITAL + CELESTIAL STARFIELD BACKDROP */
          .celestial-digital-stage {
            background-color: #030614;
            background-image:
              radial-gradient(1.5px 1.5px at 14% 18%, rgba(255, 255, 255, 0.55) 50%, transparent 100%),
              radial-gradient(1px 1px at 42% 9%, rgba(186, 230, 253, 0.5) 50%, transparent 100%),
              radial-gradient(1.5px 1.5px at 76% 24%, rgba(254, 240, 138, 0.6) 50%, transparent 100%),
              radial-gradient(1px 1px at 88% 62%, rgba(216, 180, 254, 0.55) 50%, transparent 100%),
              radial-gradient(1.2px 1.2px at 26% 74%, rgba(255, 255, 255, 0.45) 50%, transparent 100%),
              radial-gradient(ellipse 52% 38% at 84% 8%, rgba(56, 189, 248, 0.16) 0%, transparent 68%),
              radial-gradient(ellipse 48% 36% at 14% 22%, rgba(139, 92, 246, 0.18) 0%, transparent 68%),
              linear-gradient(rgba(56, 189, 248, 0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(168, 85, 247, 0.03) 1px, transparent 1px);
            background-size:
              100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%,
              100% 100%, 100% 100%, 52px 52px, 52px 52px;
          }

          /* Live Medal Specular Sweep */
          @keyframes celestialMedalSweep {
            0% { transform: translateX(-140px) rotate(25deg); opacity: 0; }
            22% { opacity: 0.92; }
            48% { transform: translateX(260px) rotate(25deg); opacity: 0; }
            100% { transform: translateX(260px) rotate(25deg); opacity: 0; }
          }
          .celestial-medal-sheen {
            animation: celestialMedalSweep 4.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          }

          /* Floating Celestial AI Model */
          @keyframes celestialAiFloat {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            50% { transform: translateY(-7px) rotate(1.5deg); }
          }
          .celestial-ai-float {
            animation: celestialAiFloat 3.4s ease-in-out infinite;
          }

          /* 2. WARM SUNLIT WALNUT + LIQUID-GOLD CURO HERO BANNER */
          .cm-hero-shell {
            position: relative;
            overflow: hidden;
            border-radius: 1.5rem;
            background:
              /* Dark espresso vignette on left so Playfair title & balance pod pop crisply */
              linear-gradient(
                90deg,
                rgba(22, 11, 5, 0.96) 0%,
                rgba(34, 18, 9, 0.88) 44%,
                rgba(52, 28, 14, 0.44) 66%,
                transparent 84%
              ),
              /* Warm morning-lit wall & varnished walnut desk matching Golden Curo Coins photo */
              linear-gradient(
                180deg,
                #6C5242 0%,
                #64483C 34%,
                #9A6038 48%,
                #8C4E27 72%,
                #6B381B 100%
              );
            box-shadow:
              0 18px 46px rgba(0, 0, 0, 0.85),
              0 0 34px -10px rgba(245, 196, 81, 0.34),
              inset 0 1px 1px rgba(254, 240, 138, 0.25);
          }

          .cm-hero-studio-glow {
            position: absolute;
            top: -28%;
            left: 6%;
            width: 48%;
            height: 155%;
            border-radius: 9999px;
            pointer-events: none;
            z-index: 1;
            background: radial-gradient(
              ellipse at center,
              rgba(251, 191, 36, 0.24) 0%,
              rgba(194, 108, 42, 0.16) 45%,
              transparent 74%
            );
            filter: blur(48px);
            animation: cmWarmAmbientDrift 11s ease-in-out infinite;
          }

          .cm-hero-border-mask {
            position: absolute;
            inset: 0;
            border-radius: inherit;
            pointer-events: none;
            z-index: 25;
            -webkit-mask-image: linear-gradient(
              90deg,
              #000 0%,
              #000 54%,
              rgba(0, 0, 0, 0.25) 64%,
              transparent 72%
            );
            mask-image: linear-gradient(
              90deg,
              #000 0%,
              #000 54%,
              rgba(0, 0, 0, 0.25) 64%,
              transparent 72%
            );
          }

          .cm-hero-live-gold-rim {
            position: absolute;
            inset: 0;
            border-radius: inherit;
            padding: 2.8px;
            background:
              radial-gradient(ellipse 36% 58% at var(--cmrx1) var(--cmry1), #FFFFFF 0%, #FEF08A 24%, transparent 66%),
              radial-gradient(ellipse 42% 60% at var(--cmrx2) var(--cmry2), #FDE047 0%, #D97706 34%, transparent 68%),
              linear-gradient(135deg, #F5CE67 0%, #8A5A14 45%, #FEF08A 80%, #B46914 100%);
            -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            -webkit-mask-composite: xor;
            mask-composite: exclude;
            animation:
              cmGoldPathA 10.4s ease-in-out infinite,
              cmGoldPathB 15.2s ease-in-out infinite;
          }

          .cm-hero-photo-blend {
            -webkit-mask-image: linear-gradient(
              90deg,
              transparent 0%,
              rgba(0, 0, 0, 0.45) 16%,
              #000 36%,
              #000 100%
            );
            mask-image: linear-gradient(
              90deg,
              transparent 0%,
              rgba(0, 0, 0, 0.45) 16%,
              #000 36%,
              #000 100%
            );
          }

          /* LIGHT MODE: FULL-BLEED SUNLIT STUDIO HERO BANNER */
          .cm-hero-shell-light {
            position: relative;
            overflow: hidden;
            border-radius: 1.5rem;
            border: 2px solid #9E855F;
            background-color: #EFE6D8;
            box-shadow:
              0 12px 30px rgba(84, 54, 22, 0.12),
              inset 0 1px 0 rgba(255, 255, 255, 0.72);
          }

          /* LIGHT MODE: WHITISH-CREAM SMOOTH PAPER CANVAS + SATIN CARD SYSTEM (NO CUBE PATTERN) */
          .cream-atelier-stage {
            background-color: #FAF7F0;
            background-image:
              radial-gradient(ellipse 68% 42% at 14% 0%, rgba(255, 254, 250, 0.94) 0%, transparent 72%),
              radial-gradient(ellipse 56% 40% at 90% 18%, rgba(244, 232, 206, 0.45) 0%, transparent 70%);
          }

          .cream-tex-surface {
            position: relative;
            overflow: hidden;
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.84),
              inset 0 -1px 0 rgba(92, 64, 24, 0.11),
              0 8px 22px rgba(72, 48, 18, 0.09);
          }
          .cream-tex-surface::after {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: inherit;
            pointer-events: none;
            z-index: 0;
            background-image: linear-gradient(
              180deg,
              rgba(255, 255, 255, 0.24) 0%,
              rgba(255, 255, 255, 0) 45%,
              rgba(120, 88, 38, 0.04) 100%
            );
          }

          .cream-medal-tray {
            background: linear-gradient(180deg, #FBF8F1 0%, #F0E7D5 100%);
            border: 1.5px solid #BEA984;
            box-shadow:
              inset 0 2px 5px rgba(72, 48, 18, 0.10),
              0 1px 0 rgba(255, 255, 255, 0.85);
          }

          .cm-hero-live-title {
            background-image: linear-gradient(
              105deg,
              #FFFBEB 0%,
              #FDE047 16%,
              #EA9A1C 32%,
              #FFFFFF 48%,
              #F59E0B 64%,
              #FDBA74 80%,
              #FFFBEB 100%
            );
            background-size: 280% 100%;
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            animation: cmTitleLiquidGold 6.2s ease-in-out infinite;
            filter:
              drop-shadow(0 3px 10px rgba(18, 8, 2, 0.85))
              drop-shadow(0 0 18px rgba(250, 204, 21, 0.34));
          }

          /* 3. DIGITAL LIVE-GLOW KPI CARDS (STREAK-MANAGEMENT STYLE + CELESTIAL PALETTE) */
          @keyframes digiBaseShift {
            0% { background-position: 0% 50%, 0% 0%; }
            50% { background-position: 100% 50%, 100% 100%; }
            100% { background-position: 0% 50%, 0% 0%; }
          }
          @keyframes digiPulseGold {
            0%, 100% { box-shadow: 0 0 14px rgba(250, 204, 21, 0.45), inset 0 0 20px rgba(250, 204, 21, 0.18); }
            50% { box-shadow: 0 0 26px rgba(253, 224, 71, 0.78), inset 0 0 28px rgba(250, 204, 21, 0.3); }
          }
          @keyframes digiPulseCyan {
            0%, 100% { box-shadow: 0 0 14px rgba(0, 240, 255, 0.48), inset 0 0 20px rgba(0, 240, 255, 0.18); }
            50% { box-shadow: 0 0 26px rgba(56, 189, 248, 0.82), inset 0 0 28px rgba(0, 240, 255, 0.3); }
          }
          @keyframes digiPulseViolet {
            0%, 100% { box-shadow: 0 0 14px rgba(176, 38, 255, 0.48), inset 0 0 20px rgba(176, 38, 255, 0.2); }
            50% { box-shadow: 0 0 26px rgba(192, 132, 252, 0.84), inset 0 0 28px rgba(176, 38, 255, 0.32); }
          }
          @keyframes digiPulseEmerald {
            0%, 100% { box-shadow: 0 0 14px rgba(16, 245, 160, 0.45), inset 0 0 20px rgba(16, 245, 160, 0.18); }
            50% { box-shadow: 0 0 26px rgba(52, 211, 153, 0.8), inset 0 0 28px rgba(16, 245, 160, 0.28); }
          }

          .digi-kpi-card {
            position: relative;
            isolation: isolate;
            overflow: hidden;
            background-size: 260% 260%, 200% 200% !important;
            transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .digi-kpi-card:hover {
            transform: translateY(-4px) scale(1.012);
          }
          .digi-kpi-gold {
            background-image:
              radial-gradient(circle at 22% 20%, rgba(253, 224, 71, 0.42) 0%, rgba(217, 119, 6, 0.2) 46%, transparent 72%),
              linear-gradient(135deg, #171003 0%, #3A2606 40%, #0A0703 74%, #312006 100%) !important;
            border: 2px solid #FDE047 !important;
            animation: digiBaseShift 6s ease-in-out infinite, digiPulseGold 3.8s ease-in-out infinite !important;
          }
          .digi-kpi-cyan {
            background-image:
              radial-gradient(circle at 80% 22%, rgba(0, 240, 255, 0.42) 0%, rgba(2, 132, 199, 0.22) 46%, transparent 72%),
              linear-gradient(135deg, #031224 0%, #072E4E 40%, #020914 74%, #082947 100%) !important;
            border: 2px solid #38BDF8 !important;
            animation: digiBaseShift 6s ease-in-out infinite, digiPulseCyan 3.8s ease-in-out infinite !important;
          }
          .digi-kpi-violet {
            background-image:
              radial-gradient(circle at 20% 78%, rgba(192, 132, 252, 0.44) 0%, rgba(124, 58, 237, 0.22) 46%, transparent 72%),
              linear-gradient(135deg, #0D0520 0%, #240D4F 40%, #060312 74%, #2B105C 100%) !important;
            border: 2px solid #C084FC !important;
            animation: digiBaseShift 6s ease-in-out infinite, digiPulseViolet 3.8s ease-in-out infinite !important;
          }
          .digi-kpi-emerald {
            background-image:
              radial-gradient(circle at 80% 78%, rgba(16, 245, 160, 0.4) 0%, rgba(5, 150, 105, 0.2) 46%, transparent 72%),
              linear-gradient(135deg, #031814 0%, #07382E 40%, #020C0A 74%, #063128 100%) !important;
            border: 2px solid #34D399 !important;
            animation: digiBaseShift 6s ease-in-out infinite, digiPulseEmerald 3.8s ease-in-out infinite !important;
          }

          /* 4. 3 INTERACTIVE COMMAND HUB TABS (SKETCH BOXES 1, 2, 3) */
          .celestial-hub-card {
            position: relative;
            overflow: hidden;
            background: linear-gradient(155deg, #0C132E 0%, #070B1C 58%, #050814 100%);
            transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease, border-color 0.24s ease;
          }
          .celestial-hub-card:hover {
            transform: translateY(-4px);
          }
          .hub-curo {
            border: 2px solid rgba(250, 204, 21, 0.78);
            box-shadow: 0 16px 38px rgba(0, 0, 0, 0.8), 0 0 24px -6px rgba(250, 204, 21, 0.35);
          }
          .hub-curo:hover {
            border-color: #FEF08A;
            box-shadow: 0 20px 44px rgba(0, 0, 0, 0.88), 0 0 34px -4px rgba(250, 204, 21, 0.52);
          }
          .hub-rewards {
            border: 2px solid rgba(192, 132, 252, 0.8);
            box-shadow: 0 16px 38px rgba(0, 0, 0, 0.8), 0 0 24px -6px rgba(192, 132, 252, 0.38);
          }
          .hub-rewards:hover {
            border-color: #E9D5FF;
            box-shadow: 0 20px 44px rgba(0, 0, 0, 0.88), 0 0 34px -4px rgba(192, 132, 252, 0.56);
          }
          .hub-ai {
            border: 2px solid rgba(56, 189, 248, 0.82);
            box-shadow: 0 16px 38px rgba(0, 0, 0, 0.8), 0 0 24px -6px rgba(56, 189, 248, 0.4);
          }
          .hub-ai:hover {
            border-color: #BAE6FD;
            box-shadow: 0 20px 44px rgba(0, 0, 0, 0.88), 0 0 34px -4px rgba(56, 189, 248, 0.58);
          }

          /* 5. PREMIUM CELESTIAL TABLE VAULT + SEPARATE OPAQUE USER TABS */
          @keyframes celestialNebulaDrift {
            0%, 100% { transform: translate3d(-12%, -10%, 0) scale(0.96); opacity: 0.42; }
            50% { transform: translate3d(38%, 26%, 0) scale(1.12); opacity: 0.68; }
          }
          .celestial-table-vault {
            position: relative;
            isolation: isolate;
            overflow: hidden;
            border: 2px solid transparent;
            background-clip: padding-box, border-box;
            background-origin: padding-box, border-box;
            background-image:
              linear-gradient(160deg, #090F24 0%, #050816 55%, #070A1A 100%),
              linear-gradient(135deg, #FEF08A 0%, #38BDF8 34%, #C084FC 68%, #FDE047 100%);
            box-shadow:
              0 24px 56px rgba(0, 0, 0, 0.9),
              0 0 36px -10px rgba(56, 189, 248, 0.32),
              0 0 30px -10px rgba(250, 204, 21, 0.28);
          }
          .vault-astral-mist-a {
            position: absolute;
            width: 58%;
            height: 75%;
            top: -12%;
            left: -8%;
            border-radius: 9999px;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, transparent 70%);
            filter: blur(58px);
            animation: celestialNebulaDrift 16s ease-in-out infinite;
          }
          .vault-astral-mist-b {
            position: absolute;
            width: 54%;
            height: 75%;
            bottom: -14%;
            right: -8%;
            border-radius: 9999px;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, rgba(250, 204, 21, 0.22) 0%, rgba(168, 85, 247, 0.16) 45%, transparent 72%);
            filter: blur(60px);
            animation: celestialNebulaDrift 21s ease-in-out infinite reverse;
          }

          /* Separate Opaque User Tabs Inside the Celestial Table */
          .celestial-user-tab {
            position: relative;
            z-index: 10;
            background: #070B1A !important;
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.2s ease;
          }
          .celestial-user-tab:hover {
            transform: translateY(-2px);
          }
          .utab-gold { border: 2px solid #FACC15 !important; box-shadow: 0 8px 22px rgba(0, 0, 0, 0.8), 0 0 14px -4px rgba(250, 204, 21, 0.42); }
          .utab-cyan { border: 2px solid #38BDF8 !important; box-shadow: 0 8px 22px rgba(0, 0, 0, 0.8), 0 0 14px -4px rgba(56, 189, 248, 0.42); }
          .utab-purple { border: 2px solid #C084FC !important; box-shadow: 0 8px 22px rgba(0, 0, 0, 0.8), 0 0 14px -4px rgba(192, 132, 252, 0.42); }
          .utab-emerald { border: 2px solid #34D399 !important; box-shadow: 0 8px 22px rgba(0, 0, 0, 0.8), 0 0 14px -4px rgba(52, 211, 153, 0.42); }
          .utab-rose { border: 2px solid #FB7185 !important; box-shadow: 0 8px 22px rgba(0, 0, 0, 0.8), 0 0 14px -4px rgba(251, 113, 133, 0.42); }

          /* 6. CRISP CELESTIAL BUTTONS */
          .celestial-btn-gold {
            background: linear-gradient(180deg, #FDE047 0%, #EAB308 100%);
            border: 1.5px solid #FEF9C3;
            color: #090704;
            box-shadow: 0 4px 14px rgba(234, 179, 8, 0.35);
            transition: transform 0.16s ease, filter 0.16s ease;
          }
          .celestial-btn-gold:hover { filter: brightness(1.06); transform: translateY(-1px); }
          .celestial-btn-cyan {
            background: linear-gradient(180deg, #38BDF8 0%, #0284C7 100%);
            border: 1.5px solid #BAE6FD;
            color: #04101D;
            box-shadow: 0 4px 14px rgba(56, 189, 248, 0.35);
            transition: transform 0.16s ease, filter 0.16s ease;
          }
          .celestial-btn-cyan:hover { filter: brightness(1.08); transform: translateY(-1px); }
          .celestial-btn-purple {
            background: linear-gradient(180deg, #8B5CF6 0%, #5B21B6 100%);
            border: 1.5px solid #DDD6FE;
            color: #FFFFFF;
            box-shadow: 0 4px 14px rgba(139, 92, 246, 0.38);
            transition: transform 0.16s ease, filter 0.16s ease;
          }
          .celestial-btn-purple:hover { filter: brightness(1.08); transform: translateY(-1px); }
          .celestial-btn-slate {
            background: #0D142B;
            border: 1.5px solid rgba(148, 163, 184, 0.45);
            color: #E2E8F0;
            transition: border-color 0.16s ease, color 0.16s ease, transform 0.16s ease;
          }
          .celestial-btn-slate:hover { border-color: #38BDF8; color: #BAE6FD; transform: translateY(-1px); }
        `}</style>

        {/* Toast Notification */}
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl flex items-center gap-3 text-xs font-extrabold ${isLight
                ? "bg-white border border-emerald-300 shadow-[0_12px_28px_rgba(6,95,70,0.14)] text-slate-900"
                : "bg-[#070C1F] border-2 border-[#38BDF8] shadow-[0_0_26px_rgba(56,189,248,0.45)] text-white animate-bounce"
              }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${isLight ? "bg-emerald-600" : "bg-emerald-400 animate-ping"}`} />
            <span>{toast}</span>
          </div>
        )}

        {/* ===================================================================
        ROW 1: SUNLIT STUDIO COIN HERO (LIGHT) / WALNUT LIQUID GOLD HERO (DARK)
        =================================================================== */}
        <header
          className={`grid grid-cols-1 lg:grid-cols-12 items-stretch ${isLight
              ? "cm-hero-shell-light min-h-[168px] sm:min-h-[184px] lg:h-[202px]"
              : "cm-hero-shell min-h-[164px] lg:h-[178px]"
            }`}
        >
          {isLight ? (
            <>
              <img
                src={curoHeroBannerLightImg}
                alt="Golden Curo Coins Banner"
                className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-[88%_52%]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#F9F4EC]/55 via-[#F9F4EC]/20 to-transparent"
              />
            </>
          ) : (
            <>
              <div className="cm-hero-studio-glow" aria-hidden="true" />
              <div className="cm-hero-border-mask" aria-hidden="true">
                <div className="cm-hero-live-gold-rim" />
              </div>
            </>
          )}

          {/* LEFT 7 COLS */}
          <div className="lg:col-span-7 px-6 py-5 sm:px-9 sm:py-6 flex flex-col justify-center space-y-2 relative z-20">
            <h1
              className={`font-curo-serif text-2xl sm:text-3xl lg:text-[40px] font-black tracking-tight leading-[1.06] ${isLight
                  ? "text-[#24160B] drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)]"
                  : "text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                }`}
            >
              Curo Management
            </h1>

            <p
              className={`text-xs sm:text-[13.5px] font-semibold max-w-md leading-relaxed ${isLight ? "text-[#4E3A26]" : "text-[#F7ECE0] drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]"
                }`}
            >
              Configure Curo treasury rules, manage 15 shining medal criteria, and monitor learner standings.
            </p>
          </div>

          {/* RIGHT 5 COLS (Dark Mode right-side artwork) */}
          {!isLight && (
            <div className="lg:col-span-5 relative z-10 flex items-center justify-end overflow-hidden h-[168px] lg:h-full">
              <img
                src={curoHeroCoinsImg}
                alt="Golden Curo Coins Collection"
                onError={(e) => {
                  if (!e.currentTarget.dataset.fb) {
                    e.currentTarget.dataset.fb = "1";
                    e.currentTarget.src = "/Golden Curo Coins Collection.png";
                  }
                }}
                className="cm-hero-photo-blend h-full w-auto max-w-full object-contain object-right ml-auto block select-none brightness-105 contrast-105"
              />
            </div>
          )}
        </header>

        {/* ===================================================================
        ROW 2 (SKETCH 4 BOXES): 4 MACHINED ANODIZED METALLIC KPI CARDS
        (FROM CANDIDATE ATTRITION & USER MGMT — PROPORTIONAL "NORMAL NOT TOO BIG")
        =================================================================== */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: "CUROS IN CIRCULATION",
              value: (kpis.totalCuros || 0).toLocaleString(),
              sub: `${kpis.participationPct}% Wallet Activity`,
              metal: "bronze",
              percent: Math.min(100, Math.max(10, kpis.participationPct || 70)),
              action: "Treasury",
              icon: (
                /* 3D Sculpted Gold Trophy / Coins Emblem */
                <svg viewBox="0 0 36 36" fill="none">
                  <defs>
                    <linearGradient id="curoKpi_goldCup" x1="10" y1="6" x2="26" y2="28" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#fef9c3" />
                      <stop offset="38%" stopColor="#facc15" />
                      <stop offset="80%" stopColor="#ca8a04" />
                      <stop offset="100%" stopColor="#854d0e" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M11 9.5H7.8c-.7 0-1.3.6-1.3 1.3 0 4.2 2.4 7.2 5.7 7.8M25 9.5h3.2c.7 0 1.3.6 1.3 1.3 0 4.2-2.4 7.2-5.7 7.8"
                    stroke="url(#curoKpi_goldCup)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path d="M11 7.5h14v7.8c0 4.2-3.1 7.5-7 7.5s-7-3.3-7-7.5V7.5z" fill="url(#curoKpi_goldCup)" />
                  <rect x="16.3" y="22.2" width="3.4" height="4.8" rx="1" fill="url(#curoKpi_goldCup)" />
                  <rect x="12" y="26.8" width="12" height="3" rx="1.5" fill="url(#curoKpi_goldCup)" />
                </svg>
              ),
              onClick: () => setTableViewMode("curos"),
            },
            {
              title: "ACTIVE CURO HOLDERS",
              value: kpis.activeHolders,
              sub: `of ${kpis.totalUsers} Enrolled Users`,
              metal: "cyan",
              percent: Math.round((kpis.activeHolders / Math.max(kpis.totalUsers, 1)) * 100) || 60,
              action: "Holders",
              icon: (
                /* 3D Glowing Cryo-Crystal / Star Shield */
                <svg viewBox="0 0 36 36" fill="none">
                  <defs>
                    <linearGradient id="curoKpi_iceCrystal" x1="8" y1="6" x2="28" y2="30" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="45%" stopColor="#67e8f9" />
                      <stop offset="100%" stopColor="#0284c7" />
                    </linearGradient>
                  </defs>
                  <g stroke="url(#curoKpi_iceCrystal)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="5.5" x2="18" y2="30.5" />
                    <line x1="7.2" y1="11.8" x2="28.8" y2="24.2" />
                    <line x1="28.8" y1="11.8" x2="7.2" y2="24.2" />
                    <path d="M15 8.5L18 11l3-2.5M15 27.5L18 25l3 2.5" />
                    <path d="M8.8 15.8l3.8-.6-1.3-3.6M27.2 20.2l-3.8.6 1.3 3.6" />
                    <path d="M24.7 11.6l-1.3 3.6 3.8.6M11.3 24.4l1.3-3.6-3.8-.6" />
                  </g>
                </svg>
              ),
              onClick: () => setTableViewMode("curos"),
            },
            {
              title: "SHINING MEDALS UNLOCKED",
              value: kpis.totalMedalsUnlocked,
              sub: `${badgeRules.filter((b) => b.enabled).length} Active Medal Rules`,
              metal: "violet",
              percent: Math.min(100, Math.max(15, Math.round((kpis.totalMedalsUnlocked / 25) * 100))),
              action: "Medals",
              icon: (
                /* 3D Lavender/Violet Medal & Users Cluster */
                <svg viewBox="0 0 36 36" fill="none">
                  <defs>
                    <linearGradient id="curoKpi_uBack" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e9d5ff" />
                      <stop offset="100%" stopColor="#9333ea" />
                    </linearGradient>
                    <linearGradient id="curoKpi_uFront" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="55%" stopColor="#d8b4fe" />
                      <stop offset="100%" stopColor="#7e22ce" />
                    </linearGradient>
                  </defs>
                  <circle cx="10.5" cy="14.5" r="3.6" fill="url(#curoKpi_uBack)" />
                  <path d="M4.5 25.5c0-3.1 2.7-5.5 6-5.5s6 2.4 6 5.5v1H4.5v-1z" fill="url(#curoKpi_uBack)" opacity="0.9" />
                  <circle cx="25.5" cy="14.5" r="3.6" fill="url(#curoKpi_uBack)" />
                  <path d="M19.5 25.5c0-3.1 2.7-5.5 6-5.5s6 2.4 6 5.5v1h-12v-1z" fill="url(#curoKpi_uBack)" opacity="0.9" />
                  <circle cx="18" cy="12.5" r="4.6" fill="url(#curoKpi_uFront)" />
                  <path d="M10 27c0-4.1 3.6-7.2 8-7.2s8 3.1 8 7.2v1.2H10V27z" fill="url(#curoKpi_uFront)" />
                </svg>
              ),
              onClick: () => setTableViewMode("medals"),
            },
            {
              title: "AVG CUROS / HOLDER",
              value: kpis.avgCuros,
              sub: "Mean Active Treasury",
              metal: "crimson",
              percent: 75,
              action: "Rules",
              icon: (
                /* 3D Multi-Layered Crimson Flame / Spark */
                <svg viewBox="0 0 36 36" fill="none">
                  <defs>
                    <linearGradient id="curoKpi_fireOuter" x1="18" y1="4" x2="18" y2="32" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#fb923c" />
                      <stop offset="55%" stopColor="#ef4444" />
                      <stop offset="100%" stopColor="#991b1b" />
                    </linearGradient>
                    <linearGradient id="curoKpi_fireInner" x1="18" y1="12" x2="18" y2="31" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="65%" stopColor="#facc15" />
                      <stop offset="100%" stopColor="#ea580c" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M18.8 4.5c.4 4.3-2.6 6.9-4.1 9.8-1.6 3.1-.8 5.8 1.2 6.8-.9-2.2.1-4.5 2.2-5.9-.2 2.7 1.7 4.4 2.9 6.6 1.5 2.8.4 6.8-3.1 8.4 5.9.5 10.6-4.1 10.6-10.1 0-5.4-3.7-9.6-5.7-11.8-.5 1.7-1.6 2.7-2.6 3-.2-2.6-.4-4.9-1.4-6.8z"
                    fill="url(#curoKpi_fireOuter)"
                  />
                  <path
                    d="M14.2 11.2c-3.9 3.2-6.7 7.4-6.7 11.7 0 5.5 4.5 9.6 10.5 9.6 6 0 10.5-4.1 10.5-9.6 0-4.7-3.1-8.9-6.6-12.1.3 2.6-.9 4.5-2.4 5.4.4-3.4-1.5-6.7-3.7-9-.1 2.1-.7 3.2-1.6 4z"
                    fill="url(#curoKpi_fireOuter)"
                  />
                  <path
                    d="M18.1 15.8c-2.3 2.3-4.6 5.1-4.6 8.4 0 3.4 2.5 5.8 5.2 5.8 3.1 0 5.3-2.4 5.3-5.6 0-2.8-1.9-5.2-3.6-7.2-.2 1.5-1.1 2.5-2.1 2.9.4-1.5.3-3-.2-4.3z"
                    fill="url(#curoKpi_fireInner)"
                  />
                </svg>
              ),
              onClick: () => setCuroModalOpen(true),
            },
          ].map((card, idx) => {
            if (isLight) {
              const lightThemes = {
                bronze: {
                  box: "bg-gradient-to-br from-[#CAE7FE] via-[#A6D4FC] to-[#82C0F9] border-2 border-[#1864AA] hover:border-[#0D4378]",
                  title: "text-[#0A3A6E]",
                  subText: "text-[#0E3F75]",
                  iconBg: "bg-[#13518E] border border-[#09325C]",
                  bar: "bg-[#13518E]",
                  track: "bg-[#72B0E8]",
                  pill: "bg-[#F8FCFF] border-[#1864AA] text-[#0A3A6E] hover:bg-[#DCEEFF]",
                },
                cyan: {
                  box: "bg-gradient-to-br from-[#BEEBD2] via-[#98D7B4] to-[#74C498] border-2 border-[#127048] hover:border-[#08472C]",
                  title: "text-[#063B25]",
                  subText: "text-[#074029]",
                  iconBg: "bg-[#0D5B3B] border border-[#063823]",
                  bar: "bg-[#0B5738]",
                  track: "bg-[#6FB590]",
                  pill: "bg-[#FAFFFC] border-[#127048] text-[#084D31] hover:bg-[#D6F3E4]",
                },
                violet: {
                  box: "bg-gradient-to-br from-[#FADBF0] via-[#F0B8DD] to-[#E290C5] border-2 border-[#9B2C72] hover:border-[#6E174E]",
                  title: "text-[#5C1241]",
                  subText: "text-[#57143F]",
                  iconBg: "bg-[#8A2163] border border-[#59113E]",
                  bar: "bg-[#8A2163]",
                  track: "bg-[#D27EB4]",
                  pill: "bg-[#FFF9FD] border-[#9B2C72] text-[#5C1241] hover:bg-[#FBE6F4]",
                },
                crimson: {
                  box: "bg-gradient-to-br from-[#FCE0C8] via-[#F6BE93] to-[#EE9B5F] border-2 border-[#B35012] hover:border-[#7F3405]",
                  title: "text-[#632806]",
                  subText: "text-[#572407]",
                  iconBg: "bg-[#993E0A] border border-[#612503]",
                  bar: "bg-[#993E0A]",
                  track: "bg-[#DC8D56]",
                  pill: "bg-[#FFFBF7] border-[#B35012] text-[#632806] hover:bg-[#FDE9D7]",
                },
              }[card.metal];

              return (
                <div
                  key={card.title}
                  onClick={card.onClick}
                  className={`cream-tex-surface cursor-pointer group rounded-3xl p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-4 select-none ${lightThemes.box}`}
                >
                  <div className="relative z-10 flex items-center gap-3.5">
                    <div className={`w-12 h-12 p-2.5 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${lightThemes.iconBg}`}>
                      {card.icon}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <span className={`text-[10.5px] font-black uppercase tracking-[0.14em] block truncate ${lightThemes.title}`}>
                        {card.title}
                      </span>
                      <span className="text-3xl sm:text-[32px] font-black text-[#1A120A] font-mono leading-none block">
                        {card.value}
                      </span>
                    </div>
                  </div>
                  <div className="relative z-10 flex items-center justify-between gap-2 text-[11.5px] pt-0.5">
                    <span className={`font-bold truncate ${lightThemes.subText}`}>{card.sub}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        card.onClick();
                      }}
                      className={`px-3 py-1 rounded-full border text-[10.5px] font-black cursor-pointer shrink-0 transition ${lightThemes.pill}`}
                    >
                      {card.action} →
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={card.title}
                onClick={card.onClick}
                style={{ "--phase": `${idx * -1.15}s` }}
                className={`metal-kpi-card metal-${card.metal}`}
              >
                {/* 1. Brushed Metal Micro-Grain */}
                <div className="metal-brushed-surface" aria-hidden="true" />

                {/* 2. Studio Corner Specular Reflections */}
                <div className="metal-studio-bevel" aria-hidden="true" />

                {/* 3. 120FPS Live Anisotropic Metal Shine */}
                <div className="metal-live-luster" aria-hidden="true" />
                <div className="metal-live-underglow" aria-hidden="true" />

                {/* 4. Machined 3D Rim Highlight */}
                <div className="metal-chamfer-rim" aria-hidden="true" />

                {/* 5. Card Content */}
                <div className="metal-kpi-inner">
                  {/* Top Row: Squircle Icon + Title & Metric */}
                  <div className="metal-top-section">
                    <div className="metal-icon-squircle">{card.icon}</div>
                    <div className="metal-title-stack">
                      <span className="metal-kpi-title">{card.title}</span>
                      <span className="metal-kpi-number">{card.value}</span>
                    </div>
                  </div>

                  {/* Middle Row: Progress Track */}
                  <div className="metal-progress-track">
                    <div
                      className="metal-progress-bar"
                      style={{ width: `${card.percent}%` }}
                    />
                  </div>

                  {/* Bottom Row: Subtitle + Action Button */}
                  <div className="metal-bottom-section">
                    <span className="metal-kpi-sub">{card.sub}</span>
                    <button
                      type="button"
                      className="metal-filter-pill"
                      onClick={(e) => {
                        e.stopPropagation();
                        card.onClick();
                      }}
                    >
                      {card.action} <span className="metal-filter-arrow">→</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* ===================================================================
        ROW 3 (MATCHING SKETCH):
        - TAB 1 (5 COLS): CURO MANAGEMENT
        - TAB 2 (5 COLS): REWARDS MANAGEMENT
        - SLOT 3 (2 COLS): STANDALONE FLOATING TRANSPARENT AI AGENT MODEL
        =================================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* TAB 1 (5 COLS): CURO MANAGEMENT COMMAND TAB */}
          <div
            onClick={() => setCuroModalOpen(true)}
            className={`lg:col-span-5 cursor-pointer group rounded-3xl p-5 flex flex-col justify-between space-y-4 select-none transition-all duration-200 ${isLight
                ? "cream-tex-surface bg-gradient-to-br from-[#F5D68B] via-[#EBBF59] to-[#DEA631] border-2 border-[#9A6008] hover:border-[#6B4002] hover:-translate-y-0.5"
                : "celestial-hub-card hub-curo"
              }`}
          >
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${isLight
                      ? "bg-[#6E3B06] border-[#452302] text-amber-100"
                      : "bg-amber-400/15 border-amber-300/70"
                    }`}
                >
                  <Sliders className={`w-5 h-5 ${isLight ? "text-amber-100" : "text-[#FDE047]"}`} />
                </div>
                <div>
                  <span className={`text-[10px] font-black uppercase tracking-[0.2em] block ${isLight ? "text-[#4D2903]" : "text-amber-300"}`}>
                    01 • TREASURY RULES
                  </span>
                  <h2 className={`text-lg font-black transition ${isLight ? "text-[#1A120A] group-hover:text-[#5D3306]" : "text-white group-hover:text-amber-200"}`}>
                    Curo Management
                  </h2>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${isLight
                    ? "bg-[#FFFDF7] text-[#5D3306] border-[#9A6008]"
                    : "bg-amber-400/20 text-amber-200 border-amber-300/50"
                  }`}
              >
                Edit Rules
              </span>
            </div>

            {/* Live Program & Rules Preview */}
            <div className="relative z-10 space-y-2">
              {curoConfig.programs.slice(0, 2).map((p) => (
                <div
                  key={p.id}
                  className={`px-3.5 py-2 rounded-xl border flex items-center justify-between text-xs ${isLight ? "bg-[#FFFDF7] border-[#9A6008]/60" : "bg-[#050816] border-white/10"
                    }`}
                >
                  <span className={`font-bold truncate pr-2 ${isLight ? "text-[#2A1D10]" : "text-slate-200"}`}>
                    {p.name}
                  </span>
                  <span className={`font-black shrink-0 font-mono ${isLight ? "text-[#6E3B06]" : "text-[#FDE047]"}`}>
                    +{p.rewardAmount} Curos
                  </span>
                </div>
              ))}
            </div>

            <div className={`relative z-10 pt-2 border-t flex items-center justify-between text-xs font-extrabold ${isLight ? "border-[#7D4D06]/35" : "border-white/10"}`}>
              <span className={isLight ? "text-[#3B2003]" : "text-slate-400"}>
                {curoConfig.rules.filter((r) => r.enabled).length} active earning rules
              </span>
              <span className={`inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform ${isLight ? "text-[#4D2903]" : "text-[#FDE047]"}`}>
                <span>Configure</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* TAB 2 (5 COLS): REWARDS MANAGEMENT TAB */}
          <div
            onClick={() => setRewardsModalOpen(true)}
            className={`lg:col-span-5 cursor-pointer group rounded-3xl p-5 flex flex-col justify-between space-y-4 select-none transition-all duration-200 ${isLight
                ? "cream-tex-surface bg-gradient-to-br from-[#D8D1FB] via-[#C2B6F8] to-[#AB9CF3] border-2 border-[#4638B5] hover:border-[#2B2082] hover:-translate-y-0.5"
                : "celestial-hub-card hub-rewards"
              }`}
          >
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${isLight
                      ? "bg-[#382C96] border-[#221963] text-indigo-100"
                      : "bg-purple-500/20 border-purple-300/70"
                    }`}
                >
                  <Award className={`w-5 h-5 ${isLight ? "text-indigo-100" : "text-purple-200"}`} />
                </div>
                <div>
                  <span className={`text-[10px] font-black uppercase tracking-[0.2em] block ${isLight ? "text-[#221A66]" : "text-purple-300"}`}>
                    02 • MEDAL VAULT RULES
                  </span>
                  <h2 className={`text-lg font-black transition ${isLight ? "text-[#18133D] group-hover:text-[#2B2082]" : "text-white group-hover:text-purple-200"}`}>
                    Rewards Management
                  </h2>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${isLight
                    ? "bg-[#FDFCFF] text-[#2B2082] border-[#4638B5]"
                    : "bg-purple-500/25 text-purple-200 border-purple-300/50"
                  }`}
              >
                15 Medals
              </span>
            </div>

            {/* Mini Live-Shining Metallic Medals Displayed Directly Inside Tab 2 */}
            <div
              className={`relative z-10 px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2 ${isLight ? "bg-[#FFFDF9] border-[#594DC7] shadow-[inset_0_2px_6px_rgba(43,32,130,0.12)]" : "bg-[#050816] border-purple-400/35"
                }`}
            >
              <div className="flex items-center gap-2">
                <LiveShiningMetallicMedalSVG
                  badge={sampleGold}
                  size={46}
                  showRibbon={false}
                  isEarned={true}
                  isLight={isLight}
                />
                <LiveShiningMetallicMedalSVG
                  badge={sampleSilver}
                  size={46}
                  showRibbon={false}
                  isEarned={true}
                  isLight={isLight}
                />
                <LiveShiningMetallicMedalSVG
                  badge={sampleBronze}
                  size={46}
                  showRibbon={false}
                  isEarned={true}
                  isLight={isLight}
                />
              </div>
              <div className="text-right">
                <span className={`text-[10px] font-black uppercase block ${isLight ? "text-[#2B2082]" : "text-purple-300"}`}>
                  5 × 3 Matrix
                </span>
                <span className={`text-xs font-extrabold ${isLight ? "text-[#18133D]" : "text-white"}`}>
                  Gold • Silver • Bronze
                </span>
              </div>
            </div>

            <div className={`relative z-10 pt-2 border-t flex items-center justify-between text-xs font-extrabold ${isLight ? "border-[#4638B5]/35" : "border-white/10"}`}>
              <span className={isLight ? "text-[#251E5E]" : "text-slate-400"}>
                Edit targets, Curo bonuses &amp; rules
              </span>
              <span className={`inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform ${isLight ? "text-[#221A66]" : "text-purple-300"}`}>
                <span>Manage Medals</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* SLOT 3 (2 COLS): DISTINCT SIDE AI AGENT DOCK (CLEAN SLATE-SILVER RECESSED FRAME, FULL-SIZE MODEL + "COMMAND AGENT") */}
          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            aria-label="Open Curo AI Agent"
            title="Curo AI Agent — Click to command direct updates"
            className={`lg:col-span-2 relative cursor-pointer group rounded-3xl p-3 flex flex-col items-center justify-center gap-1.5 select-none transition-all duration-200 focus:outline-none border-2 border-dashed ${isLight
                ? "bg-[#E6ECF3]/90 border-[#64748B] hover:border-[#1E3A5F] shadow-[inset_0_2px_12px_rgba(30,58,95,0.10)]"
                : "bg-[#060B1E]/65 border-cyan-400/55 hover:border-amber-300 shadow-[inset_0_2px_14px_rgba(0,0,0,0.65)]"
              }`}
          >
            <span
              className={`absolute top-2.5 right-3 text-[8.5px] font-black uppercase tracking-[0.18em] ${isLight ? "text-[#475569]" : "text-cyan-300/80"
                }`}
            >
              AI Sidekick
            </span>
            <div className="flex items-center justify-center">
              <CelestialAiModelAvatar
                size={154}
                allowUpload={false}
                standalone={true}
                isLight={isLight}
              />
            </div>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-black tracking-wide inline-flex items-center gap-1.5 transition ${isLight
                  ? "bg-[#1E3A5F] group-hover:bg-[#132945] text-white shadow-xs"
                  : "celestial-btn-cyan"
                }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isLight ? "bg-amber-300 animate-pulse" : "bg-slate-950 animate-ping"}`} />
              <span>Command Agent</span>
            </span>
          </button>
        </section>

        {/* ===================================================================
        OUTSIDE TOP OF MAIN TABLE: TWO PRIMARY OPTIONS ("CUROS" & "MEDALS")
        + LIVE SEARCH FILTER
        =================================================================== */}
        <section className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            className={`flex items-center gap-2.5 p-1.5 rounded-2xl border-2 ${isLight
                ? "cream-tex-surface bg-[#EAE1D0] border-[#AE9A79]"
                : "bg-[#070C1F] border-2 border-cyan-400/45 shadow-[0_10px_28px_rgba(0,0,0,0.75)]"
              }`}
          >
            <button
              type="button"
              onClick={() => setTableViewMode("curos")}
              className={`relative z-10 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition ${tableViewMode === "curos"
                  ? isLight
                    ? "bg-[#7C470D] text-amber-50 border border-[#5D3306] shadow-xs"
                    : "celestial-btn-gold"
                  : isLight
                    ? "text-[#473521] hover:text-[#1A120A] hover:bg-[#FFFDF8]"
                    : "text-slate-300 hover:text-white"
                }`}
            >
              <Coins className="w-4 h-4" />
              <span>Curos</span>
            </button>
            <button
              type="button"
              onClick={() => setTableViewMode("medals")}
              className={`relative z-10 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition ${tableViewMode === "medals"
                  ? isLight
                    ? "bg-[#382E8A] text-white border border-[#261E66] shadow-xs"
                    : "celestial-btn-purple"
                  : isLight
                    ? "text-[#473521] hover:text-[#1A120A] hover:bg-[#FFFDF8]"
                    : "text-slate-300 hover:text-white"
                }`}
            >
              <Award className="w-4 h-4" />
              <span>Medals</span>
            </button>
          </div>

          {/* Search Input + Theme Switcher */}
          <div className="flex items-center gap-2.5 flex-1 min-w-[260px] max-w-lg justify-end">
            <div className="relative flex-1">
              <Search className={`w-4 h-4 absolute left-4 top-3.5 ${isLight ? "text-[#7A440B]" : "text-cyan-300"}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search learner, role, or medal name..."
                className={`w-full rounded-2xl border-2 pl-11 pr-4 py-2.5 text-xs font-bold outline-none transition ${isLight
                    ? "bg-[#FFFDF8] border-[#BCA98A] focus:border-[#8C5810] text-[#1F170E] placeholder:text-[#7D6C58] shadow-[inset_0_1px_2px_rgba(72,52,22,0.06)]"
                    : "bg-[#070C1F] border-2 border-white/15 focus:border-cyan-400 text-white placeholder-slate-400"
                  }`}
              />
            </div>
            <ThemeToggleButton isLight={isLight} onToggle={toggleTheme} />
          </div>
        </section>

        {/* ===================================================================
        ROW 4 (SKETCH BOTTOM): PREMIUM CELESTIAL TABLE WITH SEPARATE
        OPAQUE USER TABS DISPLAYING CUROS + MINI SHINING 3D MEDALS
        =================================================================== */}
        <section
          className={`rounded-3xl p-5 sm:p-6 space-y-4 ${isLight
              ? "cream-tex-surface bg-[#ECE4D5] border-2 border-[#B3A182]"
              : "celestial-table-vault"
            }`}
        >
          {!isLight && (
            <>
              <div className="vault-astral-mist-a" />
              <div className="vault-astral-mist-b" />
            </>
          )}

          {/* Table Header */}
          <div className={`relative z-10 flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${isLight ? "border-[#C4B497]" : "border-white/15"}`}>
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${isLight
                    ? "bg-[#6E3B06] border-[#452302] text-amber-200"
                    : "bg-[#070B1A] border-2 border-[#FDE047]"
                  }`}
              >
                {tableViewMode === "medals" ? (
                  <Crown className={`w-5 h-5 ${isLight ? "text-amber-200" : "text-[#FDE047]"}`} />
                ) : (
                  <Coins className={`w-5 h-5 ${isLight ? "text-amber-200" : "text-[#FDE047]"}`} />
                )}
              </div>
              <div>
                <h2 className={`text-xl font-black tracking-tight ${isLight ? "text-[#1A120A]" : "text-white"}`}>
                  {tableViewMode === "medals"
                    ? "Shining Medals & Curos Registry"
                    : "Curos & Shining Medals Leaderboard"}
                </h2>
                <p className={`text-xs font-bold ${isLight ? "text-[#5D3306]" : "text-cyan-200/85"}`}>
                  Sorted by{" "}
                  {tableViewMode === "medals"
                    ? "Total Shining Medals Earned"
                    : "Current Curo Balance"}{" "}
                  • Showing {displayedUsers.length} learners
                </p>
              </div>
            </div>

            <span
              className={`px-3.5 py-1.5 rounded-full border text-[11px] font-extrabold ${isLight
                  ? "bg-[#FFFDF7] border-[#B6A382] text-[#4A3722]"
                  : "bg-[#070B1A] border-cyan-300/50 text-cyan-200"
                }`}
            >
              Click any learner tab to inspect medals or grant Curos
            </span>
          </div>

          {/* Aligned Columns + Separate User Tabs */}
          <div className="relative z-10 overflow-x-auto">
            <div className="min-w-[920px] space-y-3">
              {/* Column Strip */}
              <div
                className={`grid grid-cols-12 items-center gap-3 px-5 py-3 rounded-2xl border-2 text-[10.5px] font-black uppercase tracking-[0.16em] ${isLight
                    ? "bg-[#DFD4BF] border-[#B29E7D] text-[#3B2C1B]"
                    : "bg-[#050814]/85 border-white/15 text-cyan-200"
                  }`}
              >
                <div className="col-span-1">RANK</div>
                <div className="col-span-2">LEARNER</div>
                <div className="col-span-2">ROLE</div>
                <div className="col-span-2 text-center">CUROS BALANCE</div>
                <div className="col-span-4">SHINING MEDALS EARNED</div>
                <div className="col-span-1 text-right">ACTION</div>
              </div>

              {displayedUsers.map((u, idx) => {
                const borderCycle = [
                  "utab-gold",
                  "utab-cyan",
                  "utab-purple",
                  "utab-emerald",
                  "utab-rose",
                ];
                const lightRowAccents = [
                  "cream-tex-surface bg-gradient-to-r from-[#F6DA95] to-[#E9BF5C] border-2 border-[#9A6008] hover:border-[#6B4002]",
                  "cream-tex-surface bg-gradient-to-r from-[#C4ECD6] to-[#98D7B4] border-2 border-[#127048] hover:border-[#08472C]",
                  "cream-tex-surface bg-gradient-to-r from-[#DAD3FB] to-[#B9ACF5] border-2 border-[#4638B5] hover:border-[#2B2082]",
                  "cream-tex-surface bg-gradient-to-r from-[#C1E2FB] to-[#94CAF5] border-2 border-[#1963A3] hover:border-[#0B3F70]",
                  "cream-tex-surface bg-gradient-to-r from-[#F8CAC0] to-[#EE9E8E] border-2 border-[#A63122] hover:border-[#701B11]",
                ];
                const tabBorder = borderCycle[idx % borderCycle.length];
                const visibleMedals = u.earnedMedals.slice(
                  0,
                  tableViewMode === "medals" ? 6 : 4
                );
                const overflowCount = Math.max(
                  0,
                  u.earnedMedals.length - visibleMedals.length
                );

                return (
                  <div
                    key={u.id}
                    onClick={() => setSelectedUserId(u.id)}
                    className={`cursor-pointer group rounded-2xl px-5 py-3.5 grid grid-cols-12 items-center gap-3 select-none transition-all duration-200 ${isLight
                        ? `hover:-translate-y-0.5 ${lightRowAccents[idx % lightRowAccents.length]}`
                        : `celestial-user-tab ${tabBorder}`
                      }`}
                  >
                    {/* RANK */}
                    <div className="relative z-10 col-span-1">
                      <span
                        className={`inline-flex items-center justify-center px-2.5 py-1 rounded-xl text-xs font-black font-mono ${idx === 0
                            ? "bg-[#FDE047] text-slate-950 border border-[#9E6B09]"
                            : idx === 1
                              ? "bg-slate-200 text-slate-950 border border-slate-500/60"
                              : idx === 2
                                ? "bg-orange-300 text-slate-950 border border-orange-600/60"
                                : isLight
                                  ? "bg-[#FFFDF7] text-[#3F2E1C] border border-[#AA9470]"
                                  : "bg-[#111936] text-slate-200 border border-white/15"
                          }`}
                      >
                        #{idx + 1}
                      </span>
                    </div>

                    {/* LEARNER NAME */}
                    <div className="relative z-10 col-span-2 min-w-0">
                      <span
                        className={`text-[15px] font-black transition truncate block ${isLight ? "text-[#181008] group-hover:text-[#4D2903]" : "text-white group-hover:text-amber-200"
                          }`}
                      >
                        {u.name}
                      </span>
                    </div>

                    {/* ROLE */}
                    <div className="relative z-10 col-span-2 min-w-0">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[11px] font-extrabold border truncate max-w-full ${isLight
                            ? "bg-[#FFFDF8] text-[#2F2113] border-[#AA9470]"
                            : "bg-[#131B3B] text-cyan-100 border-cyan-400/40"
                          }`}
                      >
                        {u.role}
                      </span>
                    </div>

                    {/* CUROS */}
                    <div className="relative z-10 col-span-2 flex justify-center">
                      <span
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black font-mono inline-flex items-center gap-1.5 border ${isLight
                            ? tableViewMode === "curos" && u.curos > 0
                              ? "bg-[#FCE8B2] text-[#4D2402] border-[#9A6008]"
                              : u.curos > 0
                                ? "bg-[#FFFDF7] text-[#5D3306] border-[#9A6008]"
                                : "bg-[#FFFDF8]/90 text-[#4F402F] border-[#AA9470]"
                            : tableViewMode === "curos" && u.curos > 0
                              ? "bg-amber-400/20 text-[#FEF08A] border-[#FDE047] shadow-[0_0_14px_rgba(250,204,21,0.3)]"
                              : u.curos > 0
                                ? "bg-amber-400/12 text-amber-200 border-amber-400/45"
                                : "bg-black/45 text-slate-400 border-white/15"
                          }`}
                      >
                        <Coins className={`w-3.5 h-3.5 ${isLight ? "text-[#8A4F04]" : "text-[#FDE047]"}`} />
                        <span>{u.curos}</span>
                      </span>
                    </div>

                    {/* MINI SHINING 3D METALLIC MEDALS */}
                    <div className="relative z-10 col-span-4 flex items-center gap-2 min-w-0">
                      {u.earnedMedals.length === 0 ? (
                        <span className={`text-xs font-bold italic ${isLight ? "text-[#4D3E2D]" : "text-slate-500"}`}>
                          No medals unlocked yet
                        </span>
                      ) : (
                        <>
                          <div
                            className={`flex items-center gap-1.5 flex-wrap ${isLight ? "cream-medal-tray rounded-xl px-2.5 py-1" : ""
                              }`}
                          >
                            {visibleMedals.map((medal) => (
                              <LiveShiningMetallicMedalSVG
                                key={medal.id}
                                badge={medal}
                                size={tableViewMode === "medals" ? 44 : 36}
                                showRibbon={false}
                                isEarned={true}
                                isLight={isLight}
                              />
                            ))}
                          </div>
                          {overflowCount > 0 && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black border shrink-0 ${isLight
                                  ? "bg-[#FFFDF9] text-[#2B2082] border-[#4638B5]"
                                  : "bg-purple-500/25 text-purple-200 border-purple-400/50"
                                }`}
                            >
                              +{overflowCount}
                            </span>
                          )}
                          <span className={`ml-auto text-[11px] font-black shrink-0 hidden xl:inline ${isLight ? "text-[#3D2204]" : "text-amber-200"}`}>
                            {u.earnedMedals.length} Medals
                          </span>
                        </>
                      )}
                    </div>

                    {/* ACTION */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="relative z-10 col-span-1 flex justify-end"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(u.id)}
                        className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition ${isLight
                            ? "bg-[#0B5D42] hover:bg-[#084732] text-white shadow-xs"
                            : "celestial-btn-gold"
                          }`}
                      >
                        Manage
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===================================================================
        MODALS FOR TAB 1 (CUROS), TAB 2 (REWARDS), TAB 3 (AI), & USER ROW
        =================================================================== */}
        <CuroRulesModal
          isOpen={curoModalOpen}
          onClose={() => setCuroModalOpen(false)}
          config={curoConfig}
          isLight={isLight}
          onUpdateProgram={handleUpdateProgram}
          onUpdateRule={handleUpdateRule}
          onAddProgram={handleAddProgram}
          onResetDefaults={() => {
            setCuroConfig(DEFAULT_CURO_CONFIG);
            showToast("Restored default Curo economy rules");
          }}
        />

        <RewardsRulesModal
          isOpen={rewardsModalOpen}
          onClose={() => setRewardsModalOpen(false)}
          badgeRules={badgeRules}
          isLight={isLight}
          onUpdateBadge={handleUpdateBadgeRule}
          onResetBadges={() => {
            setBadgeRules(DEFAULT_BADGE_RULES);
            showToast("Restored default 15-medal rules");
          }}
        />

        <CelestialAiAssistantModal
          isOpen={aiModalOpen}
          onClose={() => setAiModalOpen(false)}
          kpis={kpis}
          users={enrichedUsers}
          curoConfig={curoConfig}
          badgeRules={badgeRules}
          onAdjustUsersBatch={handleAdjustUsersBatch}
          onUpdateProgram={handleUpdateProgram}
          onAddProgram={handleAddProgram}
          onUpdateRule={handleUpdateRule}
          onUpdateBadge={handleUpdateBadgeRule}
          onResetDefaults={() => {
            setCuroConfig(DEFAULT_CURO_CONFIG);
            showToast("AI Agent restored default Curo economy rules");
          }}
          onResetBadges={() => {
            setBadgeRules(DEFAULT_BADGE_RULES);
            showToast("AI Agent restored default 15-medal rules");
          }}
          onSetTableViewMode={setTableViewMode}
          onSetSearchQuery={setSearchQuery}
          onSelectUser={setSelectedUserId}
          isLight={isLight}
        />

        <UserTreasuryModal
          user={activeSelectedUser}
          onClose={() => setSelectedUserId(null)}
          onAdjustCuros={handleAdjustUserCuros}
          isLight={isLight}
        />
      </div>
    </MainLayout>
  );
}
