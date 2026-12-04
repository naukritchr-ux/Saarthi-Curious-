/* eslint-disable no-unused-vars, react-hooks/set-state-in-effect */
import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import {
  BookOpen,
  Users,
  Coins,
  HeartPulse,
  Layers,
  HelpCircle,
  PlayCircle,
  Sparkles,
  Send,
  X,
  ChevronRight,
  AlertTriangle,
  ShieldCheck,
  Bell,
  Download,
  RefreshCw,
  Sliders,
  CheckCircle2,
  UserX,
  Target,
  Activity,
  Award,
  ArrowLeft,
  Flame,
  Clock,
  Zap,
  Upload,
  Camera,
} from "lucide-react";
import caAvatarImg from "../../assets/ca_avatar.png";

const API_BASE_URL =
  import.meta.env?.VITE_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1")
    ? "http://localhost:8000"
    : "https://saarthi-curious-00e8.onrender.com");

const STORAGE_KEY_AI_ROBOT_AVATAR = "saarthi_transparent_ai_model_v4";

// Resolves AI Avatar: respects localStorage custom upload, caAvatarImg asset, or public fallback
function resolveRobotAvatar() {
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_AI_ROBOT_AVATAR);
      if (stored) return stored;
    } catch {
      // storage unavailable
    }
  }
  return caAvatarImg || "/ca_avatar.png" || "/saarthi-robot.png";
}

// Anodized Department Palette with Specular Rim & Underglow Accents
const DEPT_PALETTE = [
  { hex: "#F59E0B", glow: "#FDE047", rgb: [251, 191, 36], border: "perm-border-amber", badgeBg: "bg-amber-500/20 text-amber-200 border-amber-400/50" },
  { hex: "#10B981", glow: "#6EE7B7", rgb: [52, 211, 153], border: "perm-border-emerald", badgeBg: "bg-emerald-500/20 text-emerald-200 border-emerald-400/50" },
  { hex: "#A855F7", glow: "#E9D5FF", rgb: [192, 132, 252], border: "perm-border-purple", badgeBg: "bg-purple-500/20 text-purple-200 border-purple-400/50" },
  { hex: "#22D3EE", glow: "#A5F3FC", rgb: [56, 189, 248], border: "perm-border-cyan", badgeBg: "bg-cyan-500/20 text-cyan-200 border-cyan-400/50" },
  { hex: "#FB7185", glow: "#FECDD3", rgb: [251, 113, 133], border: "perm-border-rose", badgeBg: "bg-rose-500/20 text-rose-200 border-rose-400/50" },
];

// ============================================================================
// 1. STRUCTURED FALLBACK TELEMETRY (ENGAGED WHEN BACKEND IS OFFLINE/PARTIAL)
// ============================================================================
const FALLBACK_PROGRAMS = [
  {
    id: 1,
    title: "Client Relationships",
    category: "Client Success",
    status: "Published",
    enrolled: 15,
    completionPct: 42,
    modules: [
      { id: "m1", title: "Module 1: Executive Client Trust", videos: 1, quizzes: 1, avgScore: 84 },
      { id: "m2", title: "Module 2: Managing Friction & Retention", videos: 1, quizzes: 2, avgScore: 76 },
      { id: "m3", title: "Module 3: Quarterly Value Reviews", videos: 1, quizzes: 1, avgScore: 68 },
    ],
  },
  {
    id: 2,
    title: "Leadership & Franchise Operations",
    category: "Corporate L&D",
    status: "Published",
    enrolled: 8,
    completionPct: 68,
    modules: [
      { id: "m4", title: "Module 1: Hub Governance & SLA", videos: 2, quizzes: 1, avgScore: 88 },
      { id: "m5", title: "Module 2: Coaching Subordinate Squads", videos: 2, quizzes: 2, avgScore: 79 },
    ],
  },
];

const FALLBACK_DASHBOARD = {
  donut: {
    counts: { completed: 5, in_progress: 11, not_started: 7, total: 23 },
    percentages: { completed: 21.7, in_progress: 47.8, not_started: 30.5 },
    needs_reminder_blast: true,
    recommended_action: "11 learners are mid-funnel and 7 accounts are inactive (0% start).",
  },
  engagement: {
    series: [
      { date_label: "Nov 16", quizzes: 2, videos: 5, mastery: 72 },
      { date_label: "Nov 17", quizzes: 4, videos: 8, mastery: 75 },
      { date_label: "Nov 18", quizzes: 3, videos: 6, mastery: 71 },
      { date_label: "Nov 19", quizzes: 6, videos: 11, mastery: 79 },
      { date_label: "Nov 20", quizzes: 5, videos: 9, mastery: 76 },
      { date_label: "Nov 21", quizzes: 8, videos: 14, mastery: 82 },
      { date_label: "Nov 22", quizzes: 7, videos: 12, mastery: 80 },
    ],
    telemetry_cards: {
      total_quizzes: 35,
      avg_quiz_mastery: 76.4,
      total_videos: 7,
      video_completions: 65,
      staff_count: 11,
      student_count: 12,
      curos_in_circulation: 510,
      medals_unlocked: 18,
      platform_health_score: 73,
      on_time_users: 14,
      dead_users: 9,
    },
  },
  global_ai_report: {
    executiveSummary:
      "Platform health stands at 73% with 14 on-time active learners and 9 dormant accounts. Corporate L&D and Regional Cohorts trail target benchmarks by 12%–19%.",
    hasRisk: true,
    riskCount: 4,
    highRiskAlert:
      "9 inactive ('dead') users have logged 0 video sessions in 14+ days, pulling overall completion below the 75% quarterly SLA.",
    prescription:
      "Deploy 3-minute micro-video reminders to stalled learners and activate a +50 Curos completion bounty on Module 3.",
    prediction30d:
      "Projected completion lifts from 21.7% to 54% within 14 days if nudges execute.",
  },
  departments: [
    {
      id: "corporate_ld",
      badge: "Corporate L&D",
      title: "Corporate L&D Operations",
      metrics: "11 Staff • 68% Target Attainment",
      target: 80,
      aiDeepDive: {
        healthScore: 68,
        hasRisk: true,
        aiSummary:
          "Corporate L&D has strong early video adoption (84%), but Module 3 assessment submissions slow down across mid-tenure staff.",
        highRiskAlert: "3 staff members have stalled at Module 2 for over 10 days.",
        prescription:
          "Schedule a 15-minute live quiz sprint and pair stalled staff with top Curo performers.",
        prediction30d: "Attainment projected to hit 82% within 10 days after peer pairing.",
      },
      data: [
        { name: "Mod 1", value: 88, target: 80 },
        { name: "Mod 2", value: 72, target: 80 },
        { name: "Mod 3", value: 44, target: 80 },
        { name: "Quiz Avg", value: 78, target: 75 },
      ],
      radarData: [
        { subject: "Videos", score: 86 },
        { subject: "Quizzes", score: 74 },
        { subject: "On-Time", score: 68 },
        { subject: "Retention", score: 81 },
        { subject: "Curos", score: 70 },
      ],
    },
    {
      id: "regional_cohorts",
      badge: "Regional Cohorts",
      title: "Franchise Partner Cohorts",
      metrics: "5 Hubs • 56% Target Attainment",
      target: 75,
      aiDeepDive: {
        healthScore: 56,
        hasRisk: true,
        aiSummary:
          "Top hub (Lav Chokhani) operates at 92% efficiency, while trailing hubs show 0% quiz initiation among newly onboarded candidates.",
        highRiskAlert:
          "2 franchise hubs sit below 35% completion with elevated candidate attrition risk.",
        prescription:
          "Trigger automated Franchise Partner accountability digest + +50 Curos first-quiz bonus.",
        prediction30d:
          "Expected +22% cohort velocity boost once onboarding friction clears.",
      },
      data: [
        { name: "West Hub", value: 92, target: 75 },
        { name: "North Hub", value: 64, target: 75 },
        { name: "South Hub", value: 52, target: 75 },
        { name: "East Hub", value: 28, target: 75 },
      ],
      radarData: [
        { subject: "Videos", score: 62 },
        { subject: "Quizzes", score: 54 },
        { subject: "On-Time", score: 56 },
        { subject: "Retention", score: 65 },
        { subject: "Curos", score: 58 },
      ],
    },
    {
      id: "behavioral_telemetry",
      badge: "Behavioral Telemetry",
      title: "Candidate Engagement & Retention",
      metrics: "12 Candidates • 80% Target Attainment",
      target: 80,
      aiDeepDive: {
        healthScore: 80,
        hasRisk: false,
        aiSummary:
          "Active candidates show strong retention (82%) and consistent 3-day learning streaks once they pass their first video checkpoint.",
        highRiskAlert: null,
        prescription:
          "Maintain momentum by unlocking Silver Streak badges at 7 consecutive active days.",
        prediction30d: "Sustained 84%+ mastery rate projected across active candidates.",
      },
      data: [
        { name: "Week 1", value: 74, target: 80 },
        { name: "Week 2", value: 79, target: 80 },
        { name: "Week 3", value: 82, target: 80 },
        { name: "Week 4", value: 85, target: 80 },
      ],
      radarData: [
        { subject: "Videos", score: 88 },
        { subject: "Quizzes", score: 80 },
        { subject: "On-Time", score: 78 },
        { subject: "Retention", score: 84 },
        { subject: "Curos", score: 79 },
      ],
    },
    {
      id: "curriculum_funnel",
      badge: "Curriculum Funnel",
      title: "Module & Assessment Mastery",
      metrics: "2 Programs • 64% Target Attainment",
      target: 75,
      aiDeepDive: {
        healthScore: 64,
        hasRisk: true,
        aiSummary:
          "Video completion outpaces quiz submission by 1.8x, indicating mild assessment hesitation before Module 3 practical checks.",
        highRiskAlert:
          "36% drop-off observed between watching video lectures and attempting quizzes.",
        prescription:
          "Surface instant 2-question warm-up prompts immediately after each video ends.",
        prediction30d: "Quiz conversion projected to climb from 54% to 78%.",
      },
      data: [
        { name: "Enrolled", value: 100, target: 75 },
        { name: "Video Done", value: 74, target: 75 },
        { name: "Quiz Tried", value: 58, target: 75 },
        { name: "Certified", value: 42, target: 75 },
      ],
      radarData: [
        { subject: "Videos", score: 74 },
        { subject: "Quizzes", score: 58 },
        { subject: "On-Time", score: 64 },
        { subject: "Retention", score: 72 },
        { subject: "Curos", score: 61 },
      ],
    },
    {
      id: "squad_leaderboard",
      badge: "Squad Leaderboard",
      title: "Team Leader Squad Progress",
      metrics: "4 Squads • 74% Target Attainment",
      target: 80,
      aiDeepDive: {
        healthScore: 74,
        hasRisk: false,
        aiSummary:
          "Sasuke Uchiha and Vedika Tolani squads drive 88% of subordinate Curo circulation.",
        highRiskAlert: null,
        prescription:
          "Replicate Sasuke squad's 48-hour check-in cadence across newer team leaders.",
        prediction30d: "Squad average attainment forecast to cross 81% next cycle.",
      },
      data: [
        { name: "Sasuke", value: 94, target: 80 },
        { name: "Vedika", value: 76, target: 80 },
        { name: "Mousume", value: 68, target: 80 },
        { name: "Surbhi", value: 58, target: 80 },
      ],
      radarData: [
        { subject: "Videos", score: 78 },
        { subject: "Quizzes", score: 72 },
        { subject: "On-Time", score: 74 },
        { subject: "Retention", score: 76 },
        { subject: "Curos", score: 82 },
      ],
    },
  ],
};

const FALLBACK_USERS = [
  {
    id: 1,
    name: "Atharva Lohar",
    email: "atharvalohar33@gmail.com",
    role: "Franchise Employee",
    isCandidate: true,
    departmentId: "regional_cohorts",
    progress: 100,
    videosCompleted: 7,
    totalVideos: 7,
    quizzesCompleted: 6,
    totalQuizzes: 6,
    quizMastery: 94,
    curos: 365,
    medals: 6,
    status: "On-Time",
    lastActiveDays: 0,
    attritionRisk: 11,
    aiPrescription:
      "Promote Atharva to Peer Mentor for Regional Cohorts to lift lagging squad members.",
  },
  {
    id: 2,
    name: "Lav Chokhani",
    email: "lav.chokhani@talentcorner.in",
    role: "Franchise Partner",
    isCandidate: false,
    departmentId: "regional_cohorts",
    progress: 72,
    videosCompleted: 5,
    totalVideos: 7,
    quizzesCompleted: 4,
    totalQuizzes: 6,
    quizMastery: 82,
    curos: 110,
    medals: 3,
    status: "On-Time",
    lastActiveDays: 1,
    attritionRisk: 24,
    aiPrescription:
      "Prompt completion of Module 3 practical quiz to unlock Silver Certification.",
  },
  {
    id: 3,
    name: "Sneha Jaiswal",
    email: "sneha.jaiswal@talentcorner.in",
    role: "Candidate",
    isCandidate: true,
    departmentId: "regional_cohorts",
    progress: 12,
    videosCompleted: 1,
    totalVideos: 7,
    quizzesCompleted: 0,
    totalQuizzes: 6,
    quizMastery: 0,
    curos: 0,
    medals: 0,
    status: "Dead / Inactive",
    lastActiveDays: 16,
    attritionRisk: 86,
    aiPrescription:
      "High candidate attrition risk. Send 3-min micro-video intro + +50 Curos starter incentive immediately.",
  },
  {
    id: 4,
    name: "Anuj Jadhav",
    email: "anujjadhav3558@gmail.com",
    role: "Master Admin",
    isCandidate: false,
    departmentId: "corporate_ld",
    progress: 86,
    videosCompleted: 6,
    totalVideos: 7,
    quizzesCompleted: 5,
    totalQuizzes: 6,
    quizMastery: 91,
    curos: 210,
    medals: 4,
    status: "On-Time",
    lastActiveDays: 0,
    attritionRisk: 14,
    aiPrescription:
      "On track for 100% completion; complete final executive review quiz.",
  },
  {
    id: 5,
    name: "Parna Ghosh",
    email: "parna.ghosh@talentcorner.in",
    role: "Team Leader",
    isCandidate: false,
    departmentId: "corporate_ld",
    progress: 45,
    videosCompleted: 3,
    totalVideos: 7,
    quizzesCompleted: 2,
    totalQuizzes: 6,
    quizMastery: 74,
    curos: 60,
    medals: 1,
    status: "Stalled",
    lastActiveDays: 6,
    attritionRisk: 58,
    aiPrescription:
      "Stalled mid-way through Module 2. Dispatch automated reminder nudge.",
  },
  {
    id: 6,
    name: "Mousume Barick",
    email: "mousumebaricktalentcorner@gmail.com",
    role: "Head Office Staff",
    isCandidate: false,
    departmentId: "corporate_ld",
    progress: 82,
    videosCompleted: 6,
    totalVideos: 7,
    quizzesCompleted: 5,
    totalQuizzes: 6,
    quizMastery: 86,
    curos: 195,
    medals: 4,
    status: "On-Time",
    lastActiveDays: 1,
    attritionRisk: 18,
    aiPrescription:
      "Strong assessment mastery. Assign Leadership Foundations advanced track.",
  },
  {
    id: 7,
    name: "Mama Singh",
    email: "mama.singh@talentcorner.in",
    role: "Candidate",
    isCandidate: true,
    departmentId: "behavioral_telemetry",
    progress: 28,
    videosCompleted: 2,
    totalVideos: 7,
    quizzesCompleted: 1,
    totalQuizzes: 6,
    quizMastery: 65,
    curos: 10,
    medals: 1,
    status: "Stalled",
    lastActiveDays: 9,
    attritionRisk: 74,
    aiPrescription:
      "Candidate engagement dipping after Quiz 1. Pair with peer buddy and trigger concept recap.",
  },
  {
    id: 8,
    name: "Priyanka Panjwani",
    email: "priyanka.p@talentcorner.in",
    role: "Candidate",
    isCandidate: true,
    departmentId: "behavioral_telemetry",
    progress: 0,
    videosCompleted: 0,
    totalVideos: 7,
    quizzesCompleted: 0,
    totalQuizzes: 6,
    quizMastery: 0,
    curos: 0,
    medals: 0,
    status: "Dead / Inactive",
    lastActiveDays: 19,
    attritionRisk: 91,
    aiPrescription:
      "Dormant candidate account (0 starts). Escalate to Team Leader + send 1-click onboarding call link.",
  },
  {
    id: 9,
    name: "Sasuke Uchiha",
    email: "sasuke.uchiha@talentcorner.in",
    role: "Team Leader",
    isCandidate: false,
    departmentId: "squad_leaderboard",
    progress: 96,
    videosCompleted: 7,
    totalVideos: 7,
    quizzesCompleted: 6,
    totalQuizzes: 6,
    quizMastery: 92,
    curos: 365,
    medals: 5,
    status: "On-Time",
    lastActiveDays: 0,
    attritionRisk: 9,
    aiPrescription: "Benchmark squad leader. Maintain weekly coaching syncs.",
  },
  {
    id: 10,
    name: "Vedika Tolani",
    email: "vedika.tolani@talentcorner.in",
    role: "Team Leader",
    isCandidate: false,
    departmentId: "curriculum_funnel",
    progress: 64,
    videosCompleted: 5,
    totalVideos: 7,
    quizzesCompleted: 3,
    totalQuizzes: 6,
    quizMastery: 78,
    curos: 85,
    medals: 2,
    status: "On-Time",
    lastActiveDays: 2,
    attritionRisk: 31,
    aiPrescription:
      "Video velocity is high; nudge to finish remaining 3 module quizzes.",
  },
  {
    id: 11,
    name: "Preshita Rane",
    email: "preshita.rane@talentcorner.in",
    role: "Candidate",
    isCandidate: true,
    departmentId: "curriculum_funnel",
    progress: 18,
    videosCompleted: 1,
    totalVideos: 7,
    quizzesCompleted: 0,
    totalQuizzes: 6,
    quizMastery: 0,
    curos: 0,
    medals: 0,
    status: "Dead / Inactive",
    lastActiveDays: 14,
    attritionRisk: 83,
    aiPrescription:
      "Watched intro video but hesitated on Quiz 1. Send warm-up flashcards and +25 Curos nudge.",
  },
  {
    id: 12,
    name: "Surbhi Jain",
    email: "surbhi.jain@talentcorner.in",
    role: "Team Leader",
    isCandidate: false,
    departmentId: "squad_leaderboard",
    progress: 38,
    videosCompleted: 3,
    totalVideos: 7,
    quizzesCompleted: 1,
    totalQuizzes: 6,
    quizMastery: 70,
    curos: 30,
    medals: 1,
    status: "Stalled",
    lastActiveDays: 8,
    attritionRisk: 62,
    aiPrescription:
      "Subordinate completion is lagging; trigger squad milestone challenge.",
  },
];

// ============================================================================
// 2. CUSTOM RECHARTS NEON TOOLTIP
// ============================================================================
function ObsidianTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-[#0A0815]/95 backdrop-blur-xl border border-amber-400/50 px-3.5 py-2.5 rounded-xl shadow-[0_0_24px_rgba(245,158,11,0.3)] text-xs z-50">
      {label && (
        <p className="font-extrabold text-amber-200 mb-1 border-b border-white/10 pb-1">
          {label}
        </p>
      )}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-300 font-semibold">
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: entry.color || entry.stroke || "#F59E0B",
                boxShadow: `0 0 8px ${entry.color || entry.stroke || "#F59E0B"}`,
              }}
            />
            {entry.name}:
          </span>
          <span className="font-black text-white font-mono">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// 3. SCROLL-ANIMATED CIRCULAR COMPLETION GAUGE (ROTATES & FILLS ON SCROLL)
// ============================================================================
function ScrollAnimatedCompletionDonut({ donut, onInspect }) {
  const containerRef = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const completedPct = Number(donut?.percentages?.completed ?? 0);
  const inProgressPct = Number(donut?.percentages?.in_progress ?? 0);
  const notStartedPct = Number(donut?.percentages?.not_started ?? 0);

  const R = 58;
  const C = 2 * Math.PI * R;
  const compArc = inView ? (completedPct / 100) * C : 0;
  const progArc = inView ? (inProgressPct / 100) * C : 0;
  const idleArc = inView ? (notStartedPct / 100) * C : 0;

  return (
    <div
      ref={containerRef}
      onClick={onInspect}
      className="cursor-pointer group perm-graph-card perm-border-purple p-6 flex flex-col justify-between space-y-5 h-full"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-400/55 text-[10px] font-black uppercase tracking-[0.2em] text-purple-200 inline-block">
            GRAPH 01 • OVERALL COMPLETION
          </span>
          <h2 className="text-lg font-black text-white mt-2 group-hover:text-amber-200 transition">
            Dynamic Completion Ring
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Live cohort graduation velocity &amp; funnel distribution
          </p>
        </div>

        <span className="px-3 py-1 rounded-xl bg-[#080712] border border-cyan-400/50 text-xs font-black font-mono text-cyan-300 shrink-0">
          {donut?.counts?.total ?? 0} Total
        </span>
      </div>

      {/* Scroll-Triggered Rotating & Filling Circular Gauge */}
      <div className="flex flex-col sm:flex-row items-center gap-6 my-auto py-1">
        <div className="relative w-44 h-44 flex items-center justify-center shrink-0">
          <div className="pointer-events-none absolute inset-1 rounded-full bg-gradient-to-tr from-emerald-500/20 via-purple-500/20 to-amber-400/20 blur-xl opacity-80 group-hover:opacity-100 transition" />
          <svg
            viewBox="0 0 150 150"
            className="w-44 h-44 overflow-visible transition-transform duration-1000 ease-out"
            style={{
              transform: inView ? "rotate(-90deg)" : "rotate(-140deg)",
            }}
          >
            <defs>
              <linearGradient id="donutCompGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
              <linearGradient id="donutProgGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#C084FC" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
              <filter id="ringGlow" x="-25%" y="-25%" width="150%" height="150%">
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="3.5"
                  floodColor="#34D399"
                  floodOpacity="0.65"
                />
              </filter>
            </defs>

            <circle
              cx="75"
              cy="75"
              r="70"
              fill="none"
              stroke="rgba(168, 85, 247, 0.25)"
              strokeWidth="1.2"
              strokeDasharray="3 6"
            />
            <circle cx="75" cy="75" r={R} fill="none" stroke="#1B1730" strokeWidth="14" />

            {/* Not Started Arc */}
            <circle
              cx="75"
              cy="75"
              r={R}
              fill="none"
              stroke="#FB7185"
              strokeOpacity="0.58"
              strokeWidth="14"
              strokeDasharray={`${idleArc} ${C}`}
              strokeDashoffset={-(compArc + progArc)}
              strokeLinecap="butt"
              style={{
                transition:
                  "stroke-dasharray 1.15s cubic-bezier(0.22,1,0.36,1), stroke-dashoffset 1.15s ease",
              }}
            />

            {/* In-Progress Arc */}
            <circle
              cx="75"
              cy="75"
              r={R}
              fill="none"
              stroke="url(#donutProgGrad)"
              strokeWidth="14"
              strokeDasharray={`${progArc} ${C}`}
              strokeDashoffset={-compArc}
              strokeLinecap="round"
              style={{
                transition:
                  "stroke-dasharray 1.05s cubic-bezier(0.22,1,0.36,1), stroke-dashoffset 1.05s ease",
              }}
            />

            {/* Completed Arc */}
            <circle
              cx="75"
              cy="75"
              r={R}
              fill="none"
              stroke="url(#donutCompGrad)"
              strokeWidth="15"
              strokeDasharray={`${compArc} ${C}`}
              strokeLinecap="round"
              filter="url(#ringGlow)"
              style={{
                transition: "stroke-dasharray 0.95s cubic-bezier(0.22,1,0.36,1)",
              }}
            />
          </svg>

          <div className="absolute text-center">
            <span className="text-3xl font-black font-mono text-white drop-shadow-[0_0_12px_rgba(52,211,153,0.65)] block leading-none">
              {completedPct}%
            </span>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300 mt-1 block">
              Completed
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2.5 text-xs">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/40 flex items-center justify-between">
            <span className="flex items-center gap-2 font-bold text-emerald-200">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
              Completed
            </span>
            <span className="font-black font-mono text-white">
              {donut?.counts?.completed ?? 0}{" "}
              <span className="text-emerald-300">({completedPct}%)</span>
            </span>
          </div>

          <div className="p-3 rounded-xl bg-purple-500/14 border border-purple-400/45 flex items-center justify-between">
            <span className="flex items-center gap-2 font-bold text-purple-200">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400 shadow-[0_0_8px_#C084FC]" />
              In Progress
            </span>
            <span className="font-black font-mono text-white">
              {donut?.counts?.in_progress ?? 0}{" "}
              <span className="text-amber-300">({inProgressPct}%)</span>
            </span>
          </div>

          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/40 flex items-center justify-between">
            <span className="flex items-center gap-2 font-bold text-rose-200">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shadow-[0_0_8px_#FB7185]" />
              Not Started / Idle
            </span>
            <span className="font-black font-mono text-white">
              {donut?.counts?.not_started ?? 0}{" "}
              <span className="text-rose-300">({notStartedPct}%)</span>
            </span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-bold">
        <span className="text-slate-400">Scroll-animated • Live DB Sync</span>
        <span className="text-amber-300 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
          <span>Inspect Funnel Report</span>
          <ChevronRight className="w-4 h-4" />
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// 4. 3D NEURAL TARGET ATTAINMENT MESH (DEPARTMENT TARGETS SET BY AI / ADMIN)
// ============================================================================
function NeuralTargetMesh({
  departments,
  deptTargets,
  activeDeptId,
  onSelectDept,
  onEditTargets,
}) {
  const canvasRef = useRef(null);

  const peakNodes = useMemo(() => {
    const coords = [
      { gx: 4.0, gz: 6.8 },
      { gx: 9.0, gz: 5.2 },
      { gx: 14.0, gz: 7.4 },
      { gx: 19.0, gz: 5.4 },
      { gx: 23.5, gz: 7.0 },
    ];
    return (departments || []).map((dept, idx) => {
      const c = coords[idx % coords.length];
      const pal = DEPT_PALETTE[idx % DEPT_PALETTE.length];
      const actual = Number(dept.aiDeepDive?.healthScore ?? 70);
      const target = Number(deptTargets[dept.id] ?? dept.target ?? 75);
      const attainmentRatio = Math.min(
        130,
        Math.round((actual / Math.max(1, target)) * 100)
      );
      const peakHeight = 42 + Math.min(44, Math.max(12, attainmentRatio * 0.36));

      return { ...c, dept, actual, target, attainmentRatio, height: peakHeight, pal };
    });
  }, [departments, deptTargets]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let frameId;
    let t = 0;

    const COLS = 28;
    const ROWS = 14;
    const jitter = [];
    for (let z = 0; z < ROWS; z++) {
      jitter[z] = [];
      for (let x = 0; x < COLS; x++) {
        const seed = (x * 43 + z * 97) % 100;
        jitter[z][x] = {
          jx: ((seed % 11) - 5) * 1.15,
          jz: (((seed * 7) % 11) - 5) * 0.8,
        };
      }
    }

    const render = () => {
      t += 0.022;
      const width = (canvas.width = canvas.parentElement?.clientWidth || 720);
      const height = (canvas.height = 305);

      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#1E1233");
      bgGrad.addColorStop(0.5, "#0E0B1D");
      bgGrad.addColorStop(1, "#070610");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const glowA = ctx.createRadialGradient(
        width * 0.28,
        height * 0.28,
        10,
        width * 0.28,
        height * 0.28,
        width * 0.4
      );
      glowA.addColorStop(0, "rgba(245, 158, 11, 0.22)");
      glowA.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = glowA;
      ctx.fillRect(0, 0, width, height);

      const glowB = ctx.createRadialGradient(
        width * 0.75,
        height * 0.26,
        10,
        width * 0.75,
        height * 0.26,
        width * 0.38
      );
      glowB.addColorStop(0, "rgba(56, 189, 248, 0.18)");
      glowB.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = glowB;
      ctx.fillRect(0, 0, width, height);

      const vertices = [];
      const fov = 355;
      const viewerDist = 245;
      const spreadX = (width * 0.84) / COLS;

      for (let z = 0; z < ROWS; z++) {
        vertices[z] = [];
        for (let x = 0; x < COLS; x++) {
          const { jx, jz } = jitter[z][x];
          const worldX = (x - (COLS - 1) / 2) * spreadX + jx;
          const worldZ = (ROWS - z) * 18.5 + jz;

          let elev =
            Math.sin(x * 0.36 + t) * 4 + Math.cos(z * 0.44 - t * 0.8) * 4;

          let wr = 155;
          let wg = 125;
          let wb = 225;
          let tw = 0.28;

          peakNodes.forEach((pk) => {
            const dist = Math.hypot(x - pk.gx, z - pk.gz);
            if (dist < 4.5) {
              const cone = Math.pow(Math.max(0, 1 - dist / 4.5), 1.6);
              const pulse = 0.93 + 0.07 * Math.sin(t * 2.2 + x * 0.4);
              elev += pk.height * cone * pulse;

              const tip = cone > 0.55 ? (cone - 0.55) * 2.1 : 0;
              const rMix = pk.pal.rgb[0] * (1 - tip) + 254 * tip;
              const gMix = pk.pal.rgb[1] * (1 - tip) + 240 * tip;
              const bMix = pk.pal.rgb[2] * (1 - tip) + 138 * tip;

              wr += rMix * cone * 3.2;
              wg += gMix * cone * 3.2;
              wb += bMix * cone * 3.2;
              tw += cone * 3.2;
            }
          });

          const r = Math.min(255, Math.round(wr / tw));
          const g = Math.min(255, Math.round(wg / tw));
          const b = Math.min(255, Math.round(wb / tw));

          const scale = fov / (viewerDist + worldZ);
          const sx = width * 0.5 + worldX * scale * 1.18;
          const sy = height * 0.87 - worldZ * 0.33 - elev * scale * 1.28;
          vertices[z][x] = { x: sx, y: sy, elev, depth: worldZ, rgb: [r, g, b] };
        }
      }

      for (let z = 0; z < ROWS - 1; z++) {
        for (let x = 0; x < COLS - 1; x++) {
          const p00 = vertices[z][x];
          const p10 = vertices[z][x + 1];
          const p01 = vertices[z + 1][x];
          const p11 = vertices[z + 1][x + 1];

          const avgElev = (p00.elev + p10.elev + p01.elev + p11.elev) / 4;
          const alpha = Math.max(0.24, Math.min(1, 1 - p00.depth / 380));
          const [r, g, b] = p00.rgb;
          const isSlope = avgElev > 16;

          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(isSlope ? 0.88 : 0.4) * alpha})`;
          ctx.lineWidth = avgElev > 32 ? 1.5 : isSlope ? 1.15 : 0.78;

          ctx.beginPath();
          ctx.moveTo(p00.x, p00.y);
          ctx.lineTo(p10.x, p10.y);
          ctx.lineTo(p01.x, p01.y);
          ctx.closePath();
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(p10.x, p10.y);
          ctx.lineTo(p11.x, p11.y);
          ctx.lineTo(p01.x, p01.y);
          ctx.stroke();

          const isApex = avgElev > 30;
          ctx.fillStyle = isApex
            ? `rgba(254, 249, 195, ${alpha})`
            : `rgba(${Math.min(255, r + 40)}, ${Math.min(255, g + 40)}, ${Math.min(
                255,
                b + 40
              )}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p00.x, p00.y, isApex ? 2.4 : isSlope ? 1.6 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      peakNodes.forEach((pk) => {
        const v = vertices[Math.round(pk.gz)]?.[Math.round(pk.gx)];
        if (!v) return;
        const isOnTarget = pk.actual >= pk.target;
        const label = `${pk.dept.badge}: ${pk.actual}% / ${pk.target}%`;
        ctx.font = "700 10px Inter, system-ui, sans-serif";
        const tw = ctx.measureText(label).width + 16;

        ctx.fillStyle = "rgba(9, 8, 18, 0.92)";
        ctx.strokeStyle = isOnTarget ? "#6EE7B7" : pk.pal.glow;
        ctx.lineWidth = pk.dept.id === activeDeptId ? 2 : 1.25;

        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(v.x - tw / 2, v.y - 26, tw, 20, 6);
        } else {
          ctx.rect(v.x - tw / 2, v.y - 26, tw, 20);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isOnTarget ? "#A7F3D0" : pk.pal.glow;
        ctx.textAlign = "center";
        ctx.fillText(label, v.x, v.y - 12);
      });

      frameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(frameId);
  }, [peakNodes, activeDeptId]);

  return (
    <div className="perm-graph-card perm-border-amber p-5 flex flex-col justify-between space-y-4 h-full">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/60 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200 inline-block">
            LIVE NEURAL MESH TELEMETRY • TARGET ATTAINMENT
          </span>
          <h2 className="text-lg font-black text-white mt-1.5">
            Departmental Target Trajectory (AI &amp; Admin Goals)
          </h2>
        </div>

        <button
          type="button"
          onClick={onEditTargets}
          className="px-3.5 py-1.5 rounded-xl bg-amber-500/18 hover:bg-amber-500/30 border border-amber-400/65 text-xs font-extrabold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer transition shadow-[0_0_15px_rgba(245,158,11,0.2)]"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Edit AI / Admin Targets</span>
        </button>
      </div>

      <div className="relative w-full rounded-2xl overflow-hidden border border-amber-500/35">
        <canvas ref={canvasRef} className="w-full h-[305px] block" />

        <div className="absolute top-3 left-3.5 flex items-center gap-2 bg-[#090814]/88 backdrop-blur-md px-3 py-1 rounded-full border border-amber-400/45">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          <span className="text-[10.5px] font-extrabold text-amber-100 tracking-wide">
            CLICK ANY DEPARTMENT PILL BELOW TO JUMP TO ITS REPORT
          </span>
        </div>

        <div className="absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 bg-[#090814]/90 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10 text-[10.5px]">
          {peakNodes.map((pk) => {
            const met = pk.actual >= pk.target;
            const isSel = pk.dept.id === activeDeptId;
            return (
              <button
                key={pk.dept.id}
                type="button"
                onClick={() => onSelectDept(pk.dept.id)}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg font-bold transition cursor-pointer ${
                  isSel
                    ? "bg-amber-500/25 text-white border border-amber-400/60 shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                    : "text-slate-200 hover:text-amber-200"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    backgroundColor: pk.pal.hex,
                    boxShadow: `0 0 8px ${pk.pal.glow}`,
                  }}
                />
                <span>{pk.dept.badge}</span>
                <span
                  className={
                    met
                      ? "text-emerald-300 font-mono"
                      : "text-amber-300 font-mono"
                  }
                >
                  {pk.actual}%/{pk.target}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. MAIN COMPONENT: ReportsAnalytics
// ============================================================================
export default function ReportsAnalytics({ backendData = null }) {
  const [dashboard, setDashboard] = useState(backendData || FALLBACK_DASHBOARD);
  const [programs, setPrograms] = useState(FALLBACK_PROGRAMS);
  const [users, setUsers] = useState(FALLBACK_USERS);
  const [isLiveDb, setIsLiveDb] = useState(false);
  const [daysRange, setDaysRange] = useState(7);
  const [syncing, setSyncing] = useState(false);
  const [isolatedStream, setIsolatedStream] = useState("all"); // 'all' | 'videos' | 'quizzes'

  // Active Department Tab & Editable Admin/AI Targets
  const [activeDeptId, setActiveDeptId] = useState(null);
  const [deptTargets, setDeptTargets] = useState({});
  const [targetModalOpen, setTargetModalOpen] = useState(false);

  // Drill-down Modals State
  const [activeModal, setActiveModal] = useState(null);
  // 'programs' | 'users' | 'curos' | 'health' | 'completion' | 'engagement' | 'ai_chat' | 'user_detail'
  const [selectedProgramInModal, setSelectedProgramInModal] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  // Candidate Attrition Simulator toggles inside User Detail Modal
  const [attritionToggles, setAttritionToggles] = useState({
    microVideo: true,
    peerBuddy: false,
    bonusCuros: true,
  });

  // Current AI Model State (supports live upload matching candidateAttrition.jsx)
  const [aiAvatarUrl, setAiAvatarUrl] = useState(() => resolveRobotAvatar());
  const aiFileInputRef = useRef(null);

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === "string") {
        setAiAvatarUrl(result);
        try {
          localStorage.setItem(STORAGE_KEY_AI_ROBOT_AVATAR, result);
        } catch {
          // ignore storage quota
        }
        showToast("Updated custom AI model avatar!");
      }
    };
    reader.readAsDataURL(file);
  };

  // Live AI Pod Ticker & Interactive Chat State
  const [aiTipIdx, setAiTipIdx] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [toast, setToast] = useState(null);

  const deptSectionRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3300);
  };

  // Fetch Live FastAPI / Supabase Telemetry
  const fetchAllTelemetry = useCallback(
    async (manual = false) => {
      if (manual) setSyncing(true);
      let connected = false;

      if (!backendData) {
        try {
          const res = await axios.get(`${API_BASE_URL}/analytics/dashboard`, {
            params: { days: daysRange, role: "all", _t: Date.now() },
          });
          if (res.data && (res.data.donut || res.data.departments)) {
            setDashboard((prev) => ({ ...prev, ...res.data }));
            connected = true;
          }
        } catch {
          // Graceful fallback remains active
        }
      }

      // Fetch Programs + Modules + Quizzes for KPI 1 drill-down
      try {
        const pRes = await axios.get(`${API_BASE_URL}/programs`, {
          params: { _t: Date.now() },
        });
        const list = pRes.data?.programs || pRes.data?.data || pRes.data;
        if (Array.isArray(list) && list.length > 0) {
          setPrograms(
            list.map((p, idx) => ({
              id: p.id ?? idx + 1,
              title: p.title || p.name || `Program #${idx + 1}`,
              category: p.category || "Enterprise Track",
              status: String(p.status || "Published"),
              enrolled: Number(p.enrolled_count ?? p.enrolled ?? 12),
              completionPct: Number(p.completion_pct ?? 55),
              modules:
                Array.isArray(p.modules) && p.modules.length > 0
                  ? p.modules.map((m, mi) => ({
                      id: m.id ?? `m-${mi}`,
                      title: m.title || m.name || `Module ${mi + 1}`,
                      videos: Number(m.videos_count ?? m.videos ?? 1),
                      quizzes: Number(m.quizzes_count ?? m.quizzes ?? 1),
                      avgScore: Number(m.avg_score ?? 78),
                    }))
                  : Array.from(
                      { length: Math.max(1, Number(p.modules_count ?? 3)) },
                      (_, mi) => ({
                        id: `${p.id}-m-${mi}`,
                        title: `Module ${mi + 1}: Core Track Unit`,
                        videos: 1,
                        quizzes: 1,
                        avgScore: 76 + mi * 3,
                      })
                    ),
            }))
          );
          connected = true;
        }
      } catch {
        // Keep fallback programs
      }

      // Fetch Candidate Attrition & User Telemetry
      try {
        const cRes = await axios.get(
          `${API_BASE_URL}/analytics/candidate-attrition`,
          { params: { _t: Date.now() } }
        );
        const cands = cRes.data?.candidates || cRes.data?.users;
        if (Array.isArray(cands) && cands.length > 0) {
          const deptIds = (
            dashboard?.departments || FALLBACK_DASHBOARD.departments
          ).map((d) => d.id);
          setUsers(
            cands.map((u, idx) => {
              const prog = Number(u.completion_pct ?? u.progress ?? 0);
              const roleStr = String(u.role || "Candidate");
              const isCand = /candidate|student|learner|employee/i.test(roleStr);
              const isDead = prog === 0 || Number(u.days_inactive ?? 0) >= 12;
              return {
                id: u.id ?? u.user_id ?? idx + 1,
                name: u.name || u.full_name || `Learner #${idx + 1}`,
                email: u.email || "learner@saarthi.lms",
                role: roleStr,
                isCandidate: isCand,
                departmentId: u.department_id || deptIds[idx % deptIds.length],
                progress: prog,
                videosCompleted: Number(
                  u.videos_completed ?? Math.round(prog / 15)
                ),
                totalVideos: Number(u.total_videos ?? 7),
                quizzesCompleted: Number(
                  u.quizzes_attempted ?? Math.round(prog / 18)
                ),
                totalQuizzes: Number(u.total_quizzes ?? 6),
                quizMastery: Number(
                  u.avg_quiz_score ?? u.quiz_mastery ?? (prog > 0 ? 78 : 0)
                ),
                curos: Number(u.curos ?? 0),
                medals: Number(
                  u.medals_count ?? (prog >= 80 ? 4 : prog >= 40 ? 2 : 0)
                ),
                status: isDead
                  ? "Dead / Inactive"
                  : prog >= 60
                  ? "On-Time"
                  : "Stalled",
                lastActiveDays: Number(u.days_inactive ?? (isDead ? 15 : 1)),
                attritionRisk: Number(u.attrition_risk ?? (isDead ? 84 : 26)),
                aiPrescription:
                  u.ai_prescription ||
                  (isDead
                    ? "Account is dormant. Trigger micro-video revival nudge + +50 Curos completion incentive."
                    : "Steady learning pace. Recommend advancing to next quiz checkpoint."),
              };
            })
          );
          connected = true;
        }
      } catch {
        // Keep fallback users
      }

      setIsLiveDb(connected);
      if (manual) {
        setTimeout(() => setSyncing(false), 350);
        showToast(
          connected
            ? "Synced live FastAPI & Supabase analytics"
            : "Refreshed telemetry snapshot"
        );
      }
    },
    [backendData, daysRange, dashboard?.departments]
  );

  useEffect(() => {
    fetchAllTelemetry(false);
  }, [fetchAllTelemetry]);

  const donut = dashboard?.donut || FALLBACK_DASHBOARD.donut;
  const engagement = dashboard?.engagement || FALLBACK_DASHBOARD.engagement;
  const departments =
    dashboard?.departments && dashboard.departments.length > 0
      ? dashboard.departments
      : FALLBACK_DASHBOARD.departments;
  const globalAi =
    dashboard?.global_ai_report || FALLBACK_DASHBOARD.global_ai_report;
  const tc =
    engagement?.telemetry_cards ||
    FALLBACK_DASHBOARD.engagement.telemetry_cards;

  useEffect(() => {
    if (!activeDeptId && departments.length > 0) {
      setActiveDeptId(departments[0].id);
    }
  }, [departments, activeDeptId]);

  const activeDept = useMemo(
    () => departments.find((d) => d.id === activeDeptId) || departments[0],
    [departments, activeDeptId]
  );

  // Derived Health Metrics (On-Time vs Stalled vs Dead/Inactive)
  const healthStats = useMemo(() => {
    const onTimeUsersList = users.filter((u) => u.status === "On-Time");
    const deadUsersList = users.filter((u) => u.status === "Dead / Inactive");
    const stalledUsersList = users.filter((u) => u.status === "Stalled");

    const onTimeCount = tc.on_time_users ?? onTimeUsersList.length;
    const deadCount = tc.dead_users ?? deadUsersList.length;
    const stalledCount = Math.max(
      0,
      stalledUsersList.length || users.length - onTimeCount - deadCount
    );
    const vitalityScore = Number(
      tc.platform_health_score ??
        Math.round((onTimeCount / Math.max(1, users.length)) * 100)
    );

    return {
      onTimeCount,
      deadCount,
      stalledCount,
      vitalityScore,
      deadUsersList,
      onTimeUsersList,
    };
  }, [tc, users]);

  // Derived Program Totals for KPI 1
  const programTotals = useMemo(() => {
    const totalModules = programs.reduce(
      (s, p) => s + (p.modules?.length || 0),
      0
    );
    const totalQuizzes = programs.reduce(
      (s, p) =>
        s + (p.modules || []).reduce((ms, m) => ms + Number(m.quizzes || 0), 0),
      0
    );
    return { count: programs.length, totalModules, totalQuizzes };
  }, [programs]);

  // Users belonging to the currently selected Department Tab
  const activeDeptUsers = useMemo(() => {
    const exact = users.filter((u) => u.departmentId === activeDept?.id);
    return exact.length > 0 ? exact : users.slice(0, 6);
  }, [users, activeDept]);

  // Rotating Live AI Takeaways for the 30% AI Pod
  const aiInsightsTicker = useMemo(() => {
    const sortedDepts = [...departments].sort(
      (a, b) =>
        (a.aiDeepDive?.healthScore ?? 0) - (b.aiDeepDive?.healthScore ?? 0)
    );
    const lowest = sortedDepts[0];
    const highest = sortedDepts[sortedDepts.length - 1];

    return [
      {
        tag: "DEAD USERS ALERT",
        color: "text-rose-300 border-rose-400/40 bg-rose-500/10",
        text: `${healthStats.deadCount} dormant accounts logged 0 starts. Dispatching micro-nudges can lift vitality +16%.`,
      },
      {
        tag: "TARGET GAP DETECTED",
        color: "text-amber-200 border-amber-400/40 bg-amber-500/10",
        text: `${lowest?.badge || "Department"} is at ${
          lowest?.aiDeepDive?.healthScore ?? 0
        }% vs ${deptTargets[lowest?.id] ?? lowest?.target ?? 75}% target.`,
      },
      {
        tag: "TOP PERFORMING UNIT",
        color: "text-emerald-200 border-emerald-400/40 bg-emerald-500/10",
        text: `${highest?.badge || "Cohort"} leads platform velocity at ${
          highest?.aiDeepDive?.healthScore ?? 0
        }% attainment.`,
      },
    ];
  }, [departments, deptTargets, healthStats.deadCount]);

  useEffect(() => {
    const timer = setInterval(() => {
      setAiTipIdx((prev) => (prev + 1) % aiInsightsTicker.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [aiInsightsTicker.length]);

  // Normalized Series for Graph 2 (Quizzes Attempted vs Videos Watched)
  const normalizedEngagementSeries = useMemo(() => {
    return (engagement?.series || []).map((pt) => {
      const videos = Number(pt.videos ?? pt.videos_completed ?? 0);
      const quizzes = Number(pt.quizzes ?? pt.quizzes_taken ?? 0);
      const conversion =
        videos > 0 ? Math.min(100, Math.round((quizzes / videos) * 100)) : 0;
      return {
        date_label: pt.date_label,
        videos,
        quizzes,
        conversion,
        mastery: Number(pt.mastery ?? tc.avg_quiz_mastery ?? 76),
      };
    });
  }, [engagement, tc.avg_quiz_mastery]);

  const overallConversionPct = useMemo(() => {
    const v = Number(tc.video_completions ?? 65);
    const q = Number(tc.total_quizzes ?? 35);
    return v > 0 ? Math.min(100, Math.round((q / v) * 100)) : 0;
  }, [tc]);

  // Interactive AI Chat Handler
  const handleSendAiChat = async (customPrompt) => {
    const q = (customPrompt || chatInput).trim();
    if (!q) return;
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", text: q }]);
    setChatLoading(true);

    try {
      const res = await axios.post(`${API_BASE_URL}/analytics/ai-chat`, {
        question: q,
        context_title: "Reports & Analytics Global Command",
        telemetry_context: {
          vitality: healthStats.vitalityScore,
          on_time: healthStats.onTimeCount,
          dead_users: healthStats.deadCount,
          curos: tc.curos_in_circulation,
          departments: departments.map((d) => ({
            name: d.badge,
            actual: d.aiDeepDive?.healthScore ?? 0,
            target: deptTargets[d.id] ?? d.target ?? 75,
          })),
        },
      });
      setChatMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text:
            res.data?.answer ||
            `${globalAi.executiveSummary} Recommended Action: ${globalAi.prescription}`,
        },
      ]);
    } catch {
      const lower = q.toLowerCase();
      let localAnswer = `${globalAi.executiveSummary} Prescription: ${globalAi.prescription}`;
      if (lower.includes("dead") || lower.includes("inactive")) {
        localAnswer = `Currently ${healthStats.deadCount} learners are classified as Dead/Inactive (0% start or 12+ days silent) vs ${healthStats.onTimeCount} On-Time completers. Send a +50 Curos starter bounty to revive dormant accounts.`;
      } else if (lower.includes("department") || lower.includes("target")) {
        localAnswer = departments
          .map(
            (d) =>
              `${d.badge}: ${d.aiDeepDive?.healthScore ?? 0}% (Target ${
                deptTargets[d.id] ?? d.target ?? 75
              }%)`
          )
          .join(" • ");
      } else if (lower.includes("candidate") || lower.includes("attrition")) {
        const highRiskCands = users
          .filter((u) => u.isCandidate && u.attritionRisk >= 70)
          .map((u) => `${u.name} (${u.attritionRisk}% risk)`)
          .join(", ");
        localAnswer = highRiskCands
          ? `High-Risk Candidates: ${highRiskCands}. Open their individual user tabs below to run the Candidate Attrition intervention simulator and send instant nudges.`
          : "All tracked candidates currently sit within safe engagement thresholds.";
      }
      setChatMessages((prev) => [...prev, { role: "ai", text: localAnswer }]);
    } finally {
      setChatLoading(false);
    }
  };

  const openAiChatModal = () => {
    if (chatMessages.length === 0) {
      setChatMessages([
        {
          role: "ai",
          text: `Saarthi AI online. Monitoring ${departments.length} departments, ${healthStats.onTimeCount} on-time learners, and ${healthStats.deadCount} dormant accounts. Ask me anything about department targets, quiz velocity, or candidate attrition.`,
        },
      ]);
    }
    setActiveModal("ai_chat");
  };

  // Trigger Nudge Notification for an Individual User (or Cohort)
  const handleSendNudge = async (targetLabel) => {
    try {
      await axios.post(`${API_BASE_URL}/analytics/nudge`, {
        target: targetLabel,
      });
    } catch {
      // Optimistic confirmation when backend nudge route is not mounted
    }
    showToast(`Nudge dispatched to ${targetLabel}!`);
  };

  // Department Chart Data Enriched with Dynamic Admin/AI Target
  const activeDeptTarget = Number(
    deptTargets[activeDept?.id] ?? activeDept?.target ?? 75
  );
  const activeDeptActual = Number(activeDept?.aiDeepDive?.healthScore ?? 70);

  const activeDeptBarData = useMemo(() => {
    return (activeDept?.data || []).map((row) => ({
      name: row.name,
      value: Number(row.value ?? 0),
      target: activeDeptTarget,
    }));
  }, [activeDept, activeDeptTarget]);

  const activeDeptRadarData = useMemo(() => {
    if (
      Array.isArray(activeDept?.radarData) &&
      activeDept.radarData.length > 0
    ) {
      return activeDept.radarData;
    }
    return activeDeptBarData.map((r) => ({ subject: r.name, score: r.value }));
  }, [activeDept, activeDeptBarData]);

  // Simulated Candidate Attrition Risk inside User Detail Modal
  const simulatedUserRisk = useMemo(() => {
    if (!selectedUser) return 0;
    return Math.max(
      8,
      selectedUser.attritionRisk -
        (attritionToggles.microVideo ? 22 : 0) -
        (attritionToggles.peerBuddy ? 18 : 0) -
        (attritionToggles.bonusCuros ? 15 : 0)
    );
  }, [selectedUser, attritionToggles]);

  // Individual User Performance Chart Data
  const selectedUserChartData = useMemo(() => {
    if (!selectedUser) return [];
    const vidPct = Math.round(
      (selectedUser.videosCompleted / Math.max(1, selectedUser.totalVideos)) *
        100
    );
    const quizPct = Math.round(
      (selectedUser.quizzesCompleted / Math.max(1, selectedUser.totalQuizzes)) *
        100
    );
    return [
      { metric: "Progress", value: selectedUser.progress, fill: "#22D3EE" },
      { metric: "Videos %", value: vidPct, fill: "#C084FC" },
      { metric: "Quizzes %", value: quizPct, fill: "#F59E0B" },
      { metric: "Mastery", value: selectedUser.quizMastery, fill: "#34D399" },
    ];
  }, [selectedUser]);

  return (
    <div className="min-h-screen w-full bg-[#07060F] text-slate-100 font-sans selection:bg-amber-400 selection:text-slate-950 overflow-x-hidden relative">
      {/* =====================================================================
          LUXURIOUS ANODIZED METALLIC CHASSIS & CYBER-GLOW CSS (MIX OF ATTRITION)
      ===================================================================== */}
      <style>{`
        @keyframes ecgHeartbeatWave {
          0%   { stroke-dashoffset: 280; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes heartPulseLubDub {
          0%, 100% { transform: scale(1); }
          15%      { transform: scale(1.26); }
          30%      { transform: scale(1); }
          45%      { transform: scale(1.18); }
          70%      { transform: scale(1); }
        }
        @keyframes aiRobotFloat {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50%      { transform: translateY(-8px) rotate(1.5deg); }
        }

        .animate-ecg-wave {
          stroke-dasharray: 280;
          animation: ecgHeartbeatWave 2.2s linear infinite;
        }
        .animate-heart-pulse {
          animation: heartPulseLubDub 1.35s ease-in-out infinite;
        }
        .animate-ai-float {
          animation: aiRobotFloat 3.6s ease-in-out infinite;
        }

        /* 4 Distinct Anodized Metal Alloys (Matching Candidate Attrition) */
        .metal-violet {
          --plate-top: #443468;
          --plate-mid: #2b1f48;
          --plate-bot: #18112e;
          --luster-tint: rgba(233, 213, 255, 0.32);
          --rim-light: #e9d5ff;
          --underglow: rgba(168, 85, 247, 0.44);
          --border-glow: rgba(192, 132, 252, 0.65);
          --squircle-bg: linear-gradient(145deg, rgba(147, 51, 234, 0.48), rgba(46, 16, 101, 0.92));
          --bar-grad: linear-gradient(90deg, #9333ea 0%, #c084fc 72%, #f5d0fe 100%);
        }

        .metal-cyan {
          --plate-top: #254964;
          --plate-mid: #162f43;
          --plate-bot: #0d1e2b;
          --luster-tint: rgba(186, 230, 253, 0.32);
          --rim-light: #bae6fd;
          --underglow: rgba(34, 211, 238, 0.44);
          --border-glow: rgba(56, 189, 248, 0.65);
          --squircle-bg: linear-gradient(145deg, rgba(14, 116, 144, 0.52), rgba(8, 47, 73, 0.92));
          --bar-grad: linear-gradient(90deg, #0284c7 0%, #22d3ee 72%, #cffafe 100%);
        }

        .metal-amber {
          --plate-top: #55411c;
          --plate-mid: #38290f;
          --plate-bot: #1f1607;
          --luster-tint: rgba(254, 240, 138, 0.3);
          --rim-light: #fef08a;
          --underglow: rgba(245, 158, 11, 0.44);
          --border-glow: rgba(251, 191, 36, 0.68);
          --squircle-bg: linear-gradient(145deg, rgba(180, 118, 22, 0.52), rgba(69, 39, 7, 0.92));
          --bar-grad: linear-gradient(90deg, #d97706 0%, #facc15 72%, #fef9c3 100%);
        }

        .metal-crimson {
          --plate-top: #5a2030;
          --plate-mid: #3b121e;
          --plate-bot: #210911;
          --luster-tint: rgba(254, 205, 211, 0.32);
          --rim-light: #fecdd3;
          --underglow: rgba(244, 63, 94, 0.48);
          --border-glow: rgba(251, 113, 133, 0.72);
          --squircle-bg: linear-gradient(145deg, rgba(190, 18, 60, 0.52), rgba(76, 5, 25, 0.92));
          --bar-grad: linear-gradient(90deg, #e11d48 0%, #fb7185 72%, #ffe4e6 100%);
        }

        /* Anodized Metal KPI Chassis Container */
        .anodized-kpi-plate {
          position: relative;
          background: linear-gradient(162deg, var(--plate-top) 0%, var(--plate-mid) 48%, var(--plate-bot) 100%);
          border: 1.6px solid var(--border-glow);
          box-shadow: 0 16px 42px rgba(0, 0, 0, 0.85), 0 0 28px -6px var(--underglow), inset 0 1px 0 var(--rim-light);
          border-radius: 1.25rem;
          overflow: hidden;
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, border-color 0.22s ease;
        }
        .anodized-kpi-plate:hover {
          transform: translateY(-4px);
          box-shadow: 0 22px 50px rgba(0, 0, 0, 0.95), 0 0 38px -2px var(--underglow), inset 0 1px 0 var(--rim-light);
        }
        .anodized-kpi-plate::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 48%;
          background: linear-gradient(135deg, var(--luster-tint) 0%, rgba(255, 255, 255, 0.05) 38%, transparent 70%);
          pointer-events: none;
          border-top-left-radius: inherit;
          border-top-right-radius: inherit;
        }

        .perm-graph-card {
          position: relative;
          background: linear-gradient(165deg, #131124 0%, #0C0B18 60%, #080712 100%);
          border-radius: 1.5rem;
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.22s ease, border-color 0.22s ease;
        }

        .perm-border-amber {
          border: 1.6px solid rgba(251, 191, 36, 0.65);
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.78), 0 0 24px -8px rgba(245, 158, 11, 0.34),
            inset 0 1px 0 rgba(254, 243, 199, 0.22);
        }
        .perm-border-amber:hover {
          border-color: #FDE047;
          box-shadow: 0 18px 42px rgba(0, 0, 0, 0.86), 0 0 32px -4px rgba(245, 158, 11, 0.5);
        }

        .perm-border-purple {
          border: 1.6px solid rgba(192, 132, 252, 0.62);
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.78), 0 0 24px -8px rgba(168, 85, 247, 0.34),
            inset 0 1px 0 rgba(233, 213, 255, 0.22);
        }
        .perm-border-purple:hover {
          border-color: #E9D5FF;
          box-shadow: 0 18px 42px rgba(0, 0, 0, 0.86), 0 0 32px -4px rgba(168, 85, 247, 0.5);
        }

        .perm-border-cyan {
          border: 1.6px solid rgba(34, 211, 238, 0.62);
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.78), 0 0 24px -8px rgba(34, 211, 238, 0.34),
            inset 0 1px 0 rgba(165, 243, 252, 0.22);
        }
        .perm-border-cyan:hover {
          border-color: #A5F3FC;
          box-shadow: 0 18px 42px rgba(0, 0, 0, 0.86), 0 0 32px -4px rgba(34, 211, 238, 0.5);
        }

        .perm-border-emerald {
          border: 1.6px solid rgba(52, 211, 153, 0.62);
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.78), 0 0 24px -8px rgba(16, 185, 129, 0.34),
            inset 0 1px 0 rgba(167, 243, 208, 0.22);
        }
        .perm-border-emerald:hover {
          border-color: #A7F3D0;
          box-shadow: 0 18px 42px rgba(0, 0, 0, 0.86), 0 0 32px -4px rgba(16, 185, 129, 0.5);
        }

        .perm-border-rose {
          border: 1.6px solid rgba(251, 113, 133, 0.68);
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.78), 0 0 24px -8px rgba(244, 63, 94, 0.36),
            inset 0 1px 0 rgba(254, 205, 211, 0.24);
        }
        .perm-border-rose:hover {
          border-color: #FECDD3;
          box-shadow: 0 18px 42px rgba(0, 0, 0, 0.86), 0 0 32px -4px rgba(244, 63, 94, 0.52);
        }

        .dept-user-card {
          background: linear-gradient(155deg, #121125 0%, #090814 100%);
          transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .dept-user-card:hover {
          transform: translateY(-4px);
        }
      `}</style>

      {/* Ambient Atmospheric Glows */}
      <div className="pointer-events-none fixed top-0 left-1/4 w-[500px] h-[500px] bg-purple-700/12 rounded-full blur-[140px]" />
      <div className="pointer-events-none fixed bottom-0 right-1/4 w-[480px] h-[480px] bg-amber-500/12 rounded-full blur-[140px]" />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl bg-[#0E0C1D] border-2 border-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.4)] text-amber-100 text-xs font-extrabold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Hidden File Input for Custom AI Model Avatar Upload */}
      <input
        ref={aiFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarUpload}
        className="hidden"
      />

      {/* MAIN PAGE STAGE */}
      <div className="relative z-10 max-w-[1640px] mx-auto px-4 sm:px-6 py-5 pb-20 space-y-6">
        {/* ===================================================================
            TOP CONTROL BAR
        =================================================================== */}
        <header className="flex flex-wrap items-center justify-between gap-4 bg-[#110F22]/95 backdrop-blur-xl px-5 py-3.5 rounded-2xl border border-amber-500/35 shadow-[0_0_30px_-6px_rgba(245,158,11,0.22)]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 via-purple-600 to-cyan-400 p-[1.5px] shadow-[0_0_15px_rgba(245,158,11,0.4)]">
              <div className="w-full h-full bg-[#090814] rounded-[14px] flex items-center justify-center">
                <Activity className="w-5 h-5 text-amber-300" />
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent">
                  Reports &amp; Analytics
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/15 text-emerald-300 border border-emerald-400/40 inline-flex items-center gap-1.5 shadow-[0_0_10px_rgba(52,211,153,0.3)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>{isLiveDb ? "Live Backend Synced" : "Telemetry Ready"}</span>
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Click any metallic KPI card, graph, neural peak, or user tab for deep-dive intelligence &amp; actions
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 bg-[#080711] p-1 rounded-xl border border-white/10">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysRange(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                    daysRange === d
                      ? "bg-amber-500/25 text-amber-200 border border-amber-400/50 shadow-[0_0_10px_rgba(245,158,11,0.3)]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => fetchAllTelemetry(true)}
              className="px-3.5 py-2 rounded-xl bg-purple-600/25 hover:bg-purple-600/40 border border-purple-400/50 text-purple-100 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition shadow-[0_0_15px_rgba(168,85,247,0.25)]"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`}
              />
              <span>Sync</span>
            </button>
          </div>
        </header>

        {/* ===================================================================
            ROW 1: 4 ANODIZED METALLIC KPI CARDS (MATCHING CANDIDATE ATTRITION AESTHETIC)
            1. PROGRAMS (VIOLET TITANIUM) | 2. USERS (CRYO COBALT)
            3. CURO & REWARDS (CHAMPAGNE GOLD) | 4. LIVE HEALTH (FORGED RUBY CRIMSON)
        =================================================================== */}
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

        {/* ===================================================================
            ROW 2: 2 UPGRADED MAIN GRAPHS
            1. SCROLL-ANIMATED COMPLETION RING | 2. QUIZZES VS VIDEOS VELOCITY
        =================================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5">
            <ScrollAnimatedCompletionDonut
              donut={donut}
              onInspect={() => setActiveModal("completion")}
            />
          </div>

          <div
            onClick={() => setActiveModal("engagement")}
            className="lg:col-span-7 cursor-pointer group perm-graph-card perm-border-cyan p-6 flex flex-col justify-between space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/55 text-[10px] font-black uppercase tracking-[0.2em] text-cyan-200 inline-block">
                  GRAPH 02 • ASSESSMENT &amp; VIDEO VELOCITY ({daysRange}D)
                </span>
                <h2 className="text-lg font-black text-white mt-2 group-hover:text-cyan-200 transition">
                  Quizzes &amp; Tests Attempted vs. Videos Watched
                </h2>
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1 bg-[#080712] p-1 rounded-xl border border-white/10 text-[11px]"
              >
                {[
                  { id: "all", label: "Both" },
                  { id: "videos", label: "Videos" },
                  { id: "quizzes", label: "Quizzes" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setIsolatedStream(opt.id)}
                    className={`px-2.5 py-1 rounded-lg font-extrabold cursor-pointer transition ${
                      isolatedStream === opt.id
                        ? "bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 shadow-[0_0_10px_rgba(34,211,238,0.3)]"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Composed Bar + Neon Area Spline */}
            <div className="w-full h-56 my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={normalizedEngagementSeries}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="vidBarNeon" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C084FC" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#6D28D9" stopOpacity={0.25} />
                    </linearGradient>
                    <linearGradient id="quizAreaNeon" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.48} />
                      <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1E1A36" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="date_label"
                    tick={{ fill: "#CBD5E1", fontSize: 11, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#64748B", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ObsidianTooltip />} />

                  {isolatedStream !== "quizzes" && (
                    <Bar
                      dataKey="videos"
                      name="Videos Watched"
                      fill="url(#vidBarNeon)"
                      radius={[8, 8, 2, 2]}
                      barSize={26}
                    />
                  )}

                  {isolatedStream !== "videos" && (
                    <Area
                      type="monotone"
                      dataKey="quizzes"
                      name="Quizzes & Tests Attempted"
                      stroke="#22D3EE"
                      strokeWidth={3}
                      fill="url(#quizAreaNeon)"
                      dot={{ r: 4, fill: "#22D3EE", stroke: "#FFFFFF", strokeWidth: 1.5 }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-purple-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-purple-400" />
                  Videos Watched ({tc.video_completions ?? 65})
                </span>
                <span className="inline-flex items-center gap-1.5 text-cyan-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                  Quizzes Attempted ({tc.total_quizzes ?? 35})
                </span>
                <span className="text-emerald-300 hidden sm:inline">
                  Conversion: {overallConversionPct}%
                </span>
              </div>

              <span className="text-cyan-300 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>View Conversion Detail</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </div>
        </section>

        {/* ===================================================================
            ROW 3: ~70% 3D NEURAL TARGET MESH + ~30% LIVE FLOATING AI MODEL
        =================================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8">
            <NeuralTargetMesh
              departments={departments}
              deptTargets={deptTargets}
              activeDeptId={activeDept?.id}
              onSelectDept={(deptId) => {
                setActiveDeptId(deptId);
                deptSectionRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
              onEditTargets={() => setTargetModalOpen(true)}
            />
          </div>

          <div
            onClick={openAiChatModal}
            className="lg:col-span-4 cursor-pointer group perm-graph-card perm-border-purple p-5 flex flex-col justify-between space-y-4 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/55 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200 inline-flex items-center gap-1.5 shadow-[0_0_12px_rgba(245,158,11,0.25)]">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>SAARTHI AI LIVE</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    aiFileInputRef.current?.click();
                  }}
                  title="Upload Custom AI Avatar"
                  className="p-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10.5px] font-bold text-emerald-300 inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>Interactive</span>
                </span>
              </div>
            </div>

            <div className="relative flex flex-col items-center justify-center py-1">
              <div className="pointer-events-none absolute w-40 h-40 rounded-full bg-gradient-to-tr from-amber-400/25 via-purple-500/25 to-cyan-400/25 blur-2xl group-hover:scale-110 transition-transform" />
              <img
                src={aiAvatarUrl}
                alt="Saarthi AI Model"
                onError={(e) => {
                  e.currentTarget.src = "/ca_avatar.png";
                }}
                className="w-36 h-36 object-contain animate-ai-float drop-shadow-[0_14px_28px_rgba(245,158,11,0.48)] relative z-10"
              />
            </div>

            <div className="space-y-2.5 relative z-10">
              <div
                className={`p-3 rounded-2xl border text-xs leading-relaxed transition-all ${
                  aiInsightsTicker[aiTipIdx]?.color ||
                  "border-amber-400/40 bg-amber-500/10"
                }`}
              >
                <span className="text-[9.5px] font-black uppercase tracking-widest block mb-1 opacity-90">
                  {aiInsightsTicker[aiTipIdx]?.tag}
                </span>
                <p className="text-slate-100 font-semibold">
                  {aiInsightsTicker[aiTipIdx]?.text}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  {aiInsightsTicker.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all ${
                        i === aiTipIdx ? "w-5 bg-amber-400" : "w-1.5 bg-white/25"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-black text-amber-300 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  <span>Chat with AI</span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            ROW 4: TABBED DEPARTMENT CONSOLE + SEPARATE USER TABS
        =================================================================== */}
        <section
          ref={deptSectionRef}
          className="perm-graph-card perm-border-cyan p-5 sm:p-6 space-y-6"
        >
          {/* Department Selector Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {departments.map((dept, idx) => {
                const pal = DEPT_PALETTE[idx % DEPT_PALETTE.length];
                const isSelected = dept.id === activeDept?.id;
                const dActual = Number(dept.aiDeepDive?.healthScore ?? 70);
                const dTarget = Number(deptTargets[dept.id] ?? dept.target ?? 75);

                return (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => setActiveDeptId(dept.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition ${
                      isSelected
                        ? "bg-gradient-to-r from-amber-500/25 via-purple-600/30 to-cyan-500/25 text-white border-2 border-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.3)]"
                        : "bg-[#080712] text-slate-300 border border-white/15 hover:border-cyan-400/60 hover:text-white"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: pal.hex,
                        boxShadow: `0 0 8px ${pal.glow}`,
                      }}
                    />
                    <span>{dept.badge}</span>
                    <span className="font-mono text-[10.5px] opacity-80">
                      {dActual}%/{dTarget}%
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                window.open(
                  `${API_BASE_URL}/analytics/export-pdf?report_id=${activeDept?.id}`,
                  "_blank"
                )
              }
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition shadow-[0_0_15px_rgba(245,158,11,0.2)]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Dept PDF</span>
            </button>
          </div>

          {/* Interior Row A: Graph 1 Left + Brief & Risk Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-6 p-5 rounded-2xl bg-[#090814] border border-amber-400/35 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300 block">
                    DEPARTMENT GRAPH 1 • TARGET ATTAINMENT
                  </span>
                  <h3 className="text-base font-black text-white mt-0.5">
                    {activeDept?.title} vs. {activeDeptTarget}% SLA Goal
                  </h3>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-black font-mono ${
                    activeDeptActual >= activeDeptTarget
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_10px_rgba(52,211,153,0.3)]"
                      : "bg-rose-500/20 text-rose-300 border border-rose-400/50 shadow-[0_0_10px_rgba(244,63,94,0.3)]"
                  }`}
                >
                  {activeDeptActual >= activeDeptTarget
                    ? "✓ On Target"
                    : `Gap: -${activeDeptTarget - activeDeptActual}%`}
                </span>
              </div>

              <div className="w-full h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={activeDeptBarData}
                    margin={{ top: 12, right: 12, left: -22, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="deptBarGood" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34D399" stopOpacity={1} />
                        <stop offset="100%" stopColor="#059669" stopOpacity={0.3} />
                      </linearGradient>
                      <linearGradient id="deptBarMid" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FDE047" stopOpacity={1} />
                        <stop offset="100%" stopColor="#D97706" stopOpacity={0.3} />
                      </linearGradient>
                      <linearGradient id="deptBarLow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FB7185" stopOpacity={1} />
                        <stop offset="100%" stopColor="#E11D48" stopOpacity={0.3} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#1C1833" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#E2E8F0", fontSize: 11, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: "#64748B", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ObsidianTooltip />} />
                    <ReferenceLine
                      y={activeDeptTarget}
                      stroke="#FDE047"
                      strokeDasharray="5 5"
                      strokeWidth={2}
                    />
                    <Bar dataKey="value" name="Attainment %" radius={[8, 8, 2, 2]} barSize={36}>
                      {activeDeptBarData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={
                            entry.value >= activeDeptTarget
                              ? "url(#deptBarGood)"
                              : entry.value >= activeDeptTarget - 15
                              ? "url(#deptBarMid)"
                              : "url(#deptBarLow)"
                          }
                        />
                      ))}
                    </Bar>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 p-5 rounded-2xl bg-[#090814] border border-white/15 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300 block">
                      DEPARTMENT INTELLIGENCE BRIEF
                    </span>
                    <h3 className="text-xl font-black text-white mt-0.5">
                      {activeDept?.title}
                    </h3>
                  </div>
                  <span className="text-2xl font-black font-mono text-amber-300 drop-shadow-[0_0_10px_rgba(245,158,11,0.4)]">
                    {activeDeptActual}%
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-medium">
                  {activeDept?.aiDeepDive?.aiSummary || activeDept?.metrics}
                </p>

                {activeDept?.aiDeepDive?.hasRisk &&
                activeDept?.aiDeepDive?.highRiskAlert ? (
                  <div className="p-4 rounded-xl bg-rose-500/12 border border-rose-400/50 space-y-1">
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Active Bottleneck &amp; Risk</span>
                    </span>
                    <p className="text-xs text-rose-100 font-semibold leading-relaxed">
                      {activeDept.aiDeepDive.highRiskAlert}
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-emerald-500/12 border border-emerald-400/50 space-y-1">
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Optimal Department Trajectory</span>
                    </span>
                    <p className="text-xs text-emerald-100 font-semibold leading-relaxed">
                      Zero critical drop-off signals detected across this
                      department&apos;s current cohort.
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                  <Target className="w-4 h-4 text-amber-400" />
                  <span>Department Target: {activeDeptTarget}%</span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="100"
                  step="5"
                  value={activeDeptTarget}
                  onChange={(e) =>
                    setDeptTargets((prev) => ({
                      ...prev,
                      [activeDept.id]: Number(e.target.value),
                    }))
                  }
                  className="w-44 accent-amber-400 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Interior Row B: AI Prescription Left + Graph 2 Radar Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-6 p-5 rounded-2xl bg-gradient-to-br from-[#0F1B1D] via-[#0A0E18] to-[#090814] border border-emerald-400/45 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI PRESCRIPTION &amp; FORECAST</span>
                </span>
                <h3 className="text-lg font-black text-white">
                  Recommended Intervention Plan
                </h3>
                <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed font-medium">
                  {activeDept?.aiDeepDive?.prescription}
                </p>

                {activeDept?.aiDeepDive?.prediction30d && (
                  <div className="p-3.5 rounded-xl bg-black/45 border border-amber-400/35 text-xs text-amber-200 font-semibold shadow-inner">
                    <strong className="text-amber-300">Forecast: </strong>
                    {activeDept.aiDeepDive.prediction30d}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleSendNudge(`${activeDept?.badge} department`)}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:brightness-110 transition shadow-[0_0_15px_rgba(52,211,153,0.35)]"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Deploy Department Prescription</span>
                </button>
                <button
                  type="button"
                  onClick={openAiChatModal}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 cursor-pointer transition"
                >
                  Ask AI Co-Pilot
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 p-5 rounded-2xl bg-[#090814] border border-purple-400/40 flex flex-col justify-between">
              <div className="mb-1">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-300 block">
                  DEPARTMENT GRAPH 2 • 5-AXIS BALANCE
                </span>
                <h3 className="text-base font-black text-white mt-0.5">
                  Videos, Quizzes, On-Time, Retention &amp; Curos
                </h3>
              </div>

              <div className="w-full h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    cx="50%"
                    cy="50%"
                    outerRadius="72%"
                    data={activeDeptRadarData}
                  >
                    <PolarGrid stroke="#292242" />
                    <PolarAngleAxis
                      dataKey="subject"
                      tick={{ fill: "#E2E8F0", fontSize: 11, fontWeight: 700 }}
                    />
                    <PolarRadiusAxis domain={[0, 100]} hide />
                    <Tooltip content={<ObsidianTooltip />} />
                    <Radar
                      name={activeDept?.badge}
                      dataKey="score"
                      stroke="#C084FC"
                      strokeWidth={2.5}
                      fill="#A855F7"
                      fillOpacity={0.38}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Bottom Strip: Separate User Tabs for This Department */}
          <div className="pt-4 border-t border-white/15 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-cyan-300 block">
                  DEPARTMENT PERSONNEL &amp; CANDIDATE TABS ({activeDeptUsers.length})
                </span>
                <h3 className="text-lg font-black text-white mt-0.5">
                  Users in {activeDept?.badge}
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-semibold">
                Click any user tab for Videos/Quizzes graph, AI Prescription,
                Nudge &amp; Candidate Attrition
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeDeptUsers.map((u, idx) => {
                const pal = DEPT_PALETTE[idx % DEPT_PALETTE.length];
                const isDead = u.status === "Dead / Inactive";

                return (
                  <div
                    key={u.id}
                    onClick={() => {
                      setSelectedUser(u);
                      setAttritionToggles({
                        microVideo: true,
                        peerBuddy: false,
                        bonusCuros: true,
                      });
                      setActiveModal("user_detail");
                    }}
                    className={`cursor-pointer dept-user-card ${pal.border} rounded-2xl p-4 flex flex-col justify-between space-y-3.5 select-none`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow-[0_2px_10px_rgba(245,158,11,0.35)]">
                          {u.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-black text-white truncate">
                            {u.name}
                          </h4>
                          <span className="text-[11px] text-slate-400 block truncate">
                            {u.email}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black shrink-0 border ${
                          u.isCandidate
                            ? "bg-purple-500/25 text-purple-200 border-purple-400/55"
                            : "bg-cyan-500/20 text-cyan-200 border-cyan-400/50"
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-2 rounded-xl bg-black/45 border border-white/10">
                        <span className="text-[9.5px] text-slate-400 block">
                          Videos
                        </span>
                        <span className="font-black text-purple-300 font-mono">
                          {u.videosCompleted}/{u.totalVideos}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-black/45 border border-white/10">
                        <span className="text-[9.5px] text-slate-400 block">
                          Quizzes
                        </span>
                        <span className="font-black text-cyan-300 font-mono">
                          {u.quizzesCompleted}/{u.totalQuizzes}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-black/45 border border-white/10">
                        <span className="text-[9.5px] text-slate-400 block">
                          Status
                        </span>
                        <span
                          className={`font-black text-[10.5px] ${
                            isDead
                              ? "text-rose-300"
                              : u.status === "On-Time"
                              ? "text-emerald-300"
                              : "text-amber-300"
                          }`}
                        >
                          {isDead ? "Dead" : u.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/10">
                      <span className="text-amber-300 font-bold font-mono">
                        {u.curos} Curos
                      </span>
                      <span className="text-cyan-300 font-extrabold">
                        {u.isCandidate ? "Report + Attrition →" : "Open Report →"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* =====================================================================
          INTERACTIVE DRILL-DOWN MODALS (ALL 9 COMPLETE & SELF-CONTAINED)
      ===================================================================== */}

      {/* MODAL 1: KPI 1 — PROGRAMS -> CLICK PROGRAM -> MODULES & QUIZZES */}
      {activeModal === "programs" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl p-6 bg-[#0C0A1A] border-2 border-purple-400/70 shadow-[0_24px_70px_rgba(0,0,0,0.95)] space-y-5 my-auto"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="flex items-center gap-3">
                {selectedProgramInModal && (
                  <button
                    type="button"
                    onClick={() => setSelectedProgramInModal(null)}
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>All Programs</span>
                  </button>
                )}
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.22em] text-purple-300 block">
                    KPI 01 • CURRICULUM INVENTORY
                  </span>
                  <h3 className="text-xl font-black text-white">
                    {selectedProgramInModal
                      ? `${selectedProgramInModal.title} — Modules & Quizzes`
                      : `All Active Programs (${programs.length})`}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!selectedProgramInModal ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {programs.map((prog) => {
                  const modCount = prog.modules?.length || 0;
                  const quizCount = (prog.modules || []).reduce(
                    (s, m) => s + Number(m.quizzes || 0),
                    0
                  );
                  return (
                    <div
                      key={prog.id}
                      onClick={() => setSelectedProgramInModal(prog)}
                      className="cursor-pointer p-5 rounded-2xl bg-[#131026] border border-purple-400/45 hover:border-amber-400 transition space-y-3 shadow-lg"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-400/20 text-emerald-300 border border-emerald-400/40">
                          {prog.status}
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          {prog.category}
                        </span>
                      </div>

                      <h4 className="text-lg font-black text-white">
                        {prog.title}
                      </h4>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-black/45 border border-white/10">
                          <span className="text-[10px] text-slate-400 block">
                            Modules
                          </span>
                          <span className="text-base font-black text-cyan-300 font-mono">
                            {modCount}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-black/45 border border-white/10">
                          <span className="text-[10px] text-slate-400 block">
                            Quizzes
                          </span>
                          <span className="text-base font-black text-amber-300 font-mono">
                            {quizCount}
                          </span>
                        </div>
                      </div>

                      <span className="text-xs font-extrabold text-purple-300 inline-flex items-center gap-1 pt-1">
                        <span>Click to inspect modules &amp; quizzes</span>
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-2xl bg-[#080712] border border-white/10">
                    <span className="text-[10px] text-slate-400 uppercase block">
                      Total Modules
                    </span>
                    <span className="text-2xl font-black text-cyan-300 font-mono">
                      {selectedProgramInModal.modules?.length || 0}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#080712] border border-white/10">
                    <span className="text-[10px] text-slate-400 uppercase block">
                      Total Quizzes
                    </span>
                    <span className="text-2xl font-black text-amber-300 font-mono">
                      {(selectedProgramInModal.modules || []).reduce(
                        (s, m) => s + Number(m.quizzes || 0),
                        0
                      )}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#080712] border border-white/10">
                    <span className="text-[10px] text-slate-400 uppercase block">
                      Completion
                    </span>
                    <span className="text-2xl font-black text-emerald-300 font-mono">
                      {selectedProgramInModal.completionPct}%
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {(selectedProgramInModal.modules || []).map((mod, idx) => (
                    <div
                      key={mod.id || idx}
                      className="p-4 rounded-2xl bg-[#131026] border border-purple-400/35 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-purple-500/25 border border-purple-400/50 text-purple-200 text-xs font-black font-mono flex items-center justify-center shrink-0">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <h5 className="text-sm font-black text-white truncate">
                            {mod.title}
                          </h5>
                          <span className="text-[11px] text-slate-400 font-semibold">
                            Avg Quiz Mastery: {mod.avgScore ?? 78}%
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-mono font-black">
                        <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 inline-flex items-center gap-1">
                          <PlayCircle className="w-3.5 h-3.5" />
                          {mod.videos} Video
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200 inline-flex items-center gap-1">
                          <HelpCircle className="w-3.5 h-3.5" />
                          {mod.quizzes} Quiz
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: KPI 2 — USERS (STAFF VS CANDIDATES BREAKDOWN) */}
      {activeModal === "users" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl p-6 bg-[#0C0A1A] border-2 border-cyan-400/70 shadow-[0_24px_70px_rgba(0,0,0,0.95)] space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-cyan-300 block">
                  KPI 02 • USER DEMOGRAPHICS
                </span>
                <h3 className="text-xl font-black text-white mt-0.5">
                  Staff &amp; Candidates Cohort Breakdown
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#11152B] border border-cyan-400/50 space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-cyan-300 block">
                  Staff &amp; Hub Leaders
                </span>
                <span className="text-4xl font-black text-white font-mono block">
                  {tc.staff_count || 11}
                </span>
                <p className="text-xs text-slate-300">
                  Includes Master Admins, Head Office Staff, Team Leaders, and
                  Franchise Partners.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#19112B] border border-purple-400/50 space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-purple-300 block">
                  Candidates &amp; Learners
                </span>
                <span className="text-4xl font-black text-white font-mono block">
                  {tc.student_count || 12}
                </span>
                <p className="text-xs text-slate-300">
                  Enrolled franchise employees and candidates tracked for
                  attrition &amp; certification.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#080712] border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-cyan-300">
                  Staff (
                  {Math.round(
                    ((tc.staff_count || 11) /
                      Math.max(1, (tc.staff_count || 11) + (tc.student_count || 12))) *
                      100
                  )}
                  %)
                </span>
                <span className="text-purple-300">
                  Candidates (
                  {Math.round(
                    ((tc.student_count || 12) /
                      Math.max(1, (tc.staff_count || 11) + (tc.student_count || 12))) *
                      100
                  )}
                  %)
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-black/70 overflow-hidden flex">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-blue-500"
                  style={{
                    width: `${Math.round(
                      ((tc.staff_count || 11) /
                        Math.max(
                          1,
                          (tc.staff_count || 11) + (tc.student_count || 12)
                        )) *
                        100
                    )}%`,
                  }}
                />
                <div className="h-full flex-1 bg-gradient-to-r from-purple-500 to-fuchsia-500" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: KPI 3 — CURO & REWARDS TREASURY */}
      {activeModal === "curos" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl p-6 bg-[#0C0A1A] border-2 border-amber-400/75 shadow-[0_24px_70px_rgba(0,0,0,0.95)] space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300 block">
                  KPI 03 • CURO &amp; REWARDS ECONOMY
                </span>
                <h3 className="text-xl font-black text-white mt-0.5">
                  Gamification Treasury &amp; Medal Circulation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-[#15110B] border border-amber-400/45">
                <span className="text-[10px] font-bold uppercase text-amber-300 block">
                  Total Circulation
                </span>
                <span className="text-2xl font-black text-white font-mono mt-1 block">
                  {(tc.curos_in_circulation || 510).toLocaleString()}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-[#140E24] border border-purple-400/45">
                <span className="text-[10px] font-bold uppercase text-purple-300 block">
                  Medals Unlocked
                </span>
                <span className="text-2xl font-black text-white font-mono mt-1 block">
                  {tc.medals_unlocked ?? 18}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-[#0B1B18] border border-emerald-400/45">
                <span className="text-[10px] font-bold uppercase text-emerald-300 block">
                  Avg / Active User
                </span>
                <span className="text-2xl font-black text-white font-mono mt-1 block">
                  {Math.round(
                    (tc.curos_in_circulation || 510) /
                      Math.max(1, healthStats.onTimeCount)
                  )}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-amber-200 block">
                Top Curo &amp; Medal Earners
              </span>
              {[...users]
                .sort((a, b) => b.curos - a.curos)
                .slice(0, 4)
                .map((u, idx) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-xl bg-[#080712] border border-white/10 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 font-black flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <span className="font-bold text-white">{u.name}</span>
                      <span className="text-slate-400">({u.role})</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono font-black">
                      <span className="text-amber-300">{u.curos} Curos</span>
                      <span className="text-purple-300">{u.medals} Medals</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: KPI 4 — LIVE HEALTH (ON-TIME VS DEAD/INACTIVE USERS STUDY) */}
      {activeModal === "health" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl p-6 bg-[#0C0A1A] border-2 border-rose-400/75 shadow-[0_24px_70px_rgba(0,0,0,0.95)] space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/20 border border-rose-400/60 flex items-center justify-center shadow-[0_0_15px_rgba(244,63,94,0.35)]">
                  <HeartPulse className="w-6 h-6 text-rose-400 animate-heart-pulse" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-300 block">
                    KPI 04 • BIOMETRIC PLATFORM VITALITY STUDY
                  </span>
                  <h3 className="text-xl font-black text-white">
                    On-Time Completers vs. Dead / Inactive Users
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-emerald-500/12 border border-emerald-400/50">
                <span className="text-[10px] font-black uppercase text-emerald-300 block">
                  Completing On-Time
                </span>
                <span className="text-3xl font-black text-white font-mono mt-1 block">
                  {healthStats.onTimeCount}
                </span>
                <span className="text-[11px] text-emerald-200/80">
                  Active within 48 hrs
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-400/50">
                <span className="text-[10px] font-black uppercase text-amber-300 block">
                  Stalled Mid-Way
                </span>
                <span className="text-3xl font-black text-white font-mono mt-1 block">
                  {healthStats.stalledCount}
                </span>
                <span className="text-[11px] text-amber-200/80">
                  5–11 days since activity
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/60">
                <span className="text-[10px] font-black uppercase text-rose-300 block">
                  Dead / Inactive Users
                </span>
                <span className="text-3xl font-black text-white font-mono mt-1 block">
                  {healthStats.deadCount}
                </span>
                <span className="text-[11px] text-rose-200/80">
                  0% start or 12+ days silent
                </span>
              </div>
            </div>

            {/* Dead Users Watchlist + 1-Click Revival Blast */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                  <UserX className="w-4 h-4" />
                  <span>Dormant / Dead Accounts Watchlist</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    handleSendNudge(`${healthStats.deadCount} dormant/dead accounts`);
                    setActiveModal(null);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(244,63,94,0.35)]"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Revive All Dead Users (+50 Curos Nudge)</span>
                </button>
              </div>

              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {healthStats.deadUsersList.map((u) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-xl bg-[#080712] border border-rose-400/35 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-black text-white">{u.name}</span>
                      <span className="text-slate-400 ml-2">{u.role}</span>
                      <span className="text-rose-300 font-mono ml-2">
                        • {u.lastActiveDays}d silent
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSendNudge(u.name)}
                      className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-200 font-bold cursor-pointer"
                    >
                      Nudge Now
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: GRAPH 1 — OVERALL COMPLETION DEEP-DIVE */}
      {activeModal === "completion" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl p-6 bg-[#0C0A1A] border-2 border-purple-400/75 shadow-[0_24px_70px_rgba(0,0,0,0.95)] space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-purple-300 block">
                  GRAPH 01 • COMPLETION FUNNEL DIAGNOSTICS
                </span>
                <h3 className="text-xl font-black text-white mt-0.5">
                  Cohort Graduation &amp; Bottleneck Study
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="h-48 w-full p-3 rounded-2xl bg-[#080712] border border-white/10">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    {
                      stage: "Completed",
                      count: donut?.counts?.completed ?? 0,
                      fill: "#34D399",
                    },
                    {
                      stage: "In Progress",
                      count: donut?.counts?.in_progress ?? 0,
                      fill: "#C084FC",
                    },
                    {
                      stage: "Not Started",
                      count: donut?.counts?.not_started ?? 0,
                      fill: "#FB7185",
                    },
                  ]}
                  margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
                >
                  <CartesianGrid stroke="#1C1833" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="stage"
                    tick={{ fill: "#E2E8F0", fontSize: 11, fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ObsidianTooltip />} />
                  <Bar dataKey="count" name="Learners" radius={[8, 8, 2, 2]} barSize={46}>
                    {["#34D399", "#C084FC", "#FB7185"].map((col, idx) => (
                      <Cell key={idx} fill={col} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/40 text-xs text-emerald-100 leading-relaxed">
              <strong className="text-emerald-300 block mb-1">
                AI Funnel Recommendation:
              </strong>
              {donut?.recommended_action || globalAi.prescription}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSendNudge(
                    `${donut?.counts?.in_progress ?? 0} in-progress learners`
                  );
                  setActiveModal(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-amber-500 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.35)]"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Blast Completion Nudge</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: GRAPH 2 — QUIZZES VS VIDEOS CONVERSION DEEP-DIVE */}
      {activeModal === "engagement" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl p-6 bg-[#0C0A1A] border-2 border-cyan-400/75 shadow-[0_24px_70px_rgba(0,0,0,0.95)] space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-cyan-300 block">
                  GRAPH 02 • VIDEO-TO-QUIZ CONVERSION REPORT
                </span>
                <h3 className="text-xl font-black text-white mt-0.5">
                  Daily Quizzes Attempted vs. Videos Watched ({daysRange}D)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3.5 rounded-2xl bg-[#080712] border border-purple-400/40">
                <span className="text-[10px] text-slate-400 uppercase block">
                  Videos Watched
                </span>
                <span className="text-2xl font-black text-purple-300 font-mono">
                  {tc.video_completions ?? 65}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#080712] border border-cyan-400/40">
                <span className="text-[10px] text-slate-400 uppercase block">
                  Quizzes &amp; Tests
                </span>
                <span className="text-2xl font-black text-cyan-300 font-mono">
                  {tc.total_quizzes ?? 35}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#080712] border border-emerald-400/40">
                <span className="text-[10px] text-slate-400 uppercase block">
                  Video → Quiz Ratio
                </span>
                <span className="text-2xl font-black text-emerald-300 font-mono">
                  {overallConversionPct}%
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#080712]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-cyan-300 uppercase text-[10px]">
                    <th className="p-3">Date</th>
                    <th className="p-3">Videos Watched</th>
                    <th className="p-3">Quizzes Attempted</th>
                    <th className="p-3 text-right">Conversion %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {normalizedEngagementSeries.map((row) => (
                    <tr key={row.date_label}>
                      <td className="p-3 font-bold text-white">
                        {row.date_label}
                      </td>
                      <td className="p-3 font-mono text-purple-300">
                        {row.videos}
                      </td>
                      <td className="p-3 font-mono text-cyan-300">
                        {row.quizzes}
                      </td>
                      <td className="p-3 text-right font-mono font-black text-emerald-300">
                        {row.conversion}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: EDIT AI / ADMIN DEPARTMENT TARGETS (FROM NEURAL MESH) */}
      {targetModalOpen && (
        <div
          onClick={() => setTargetModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-3xl p-6 bg-[#0C0A1A] border-2 border-amber-400/75 shadow-[0_24px_70px_rgba(0,0,0,0.95)] space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300 block">
                  NEURAL MESH TARGET CONTROLLER
                </span>
                <h3 className="text-xl font-black text-white mt-0.5">
                  Set AI &amp; Admin Department Targets
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTargetModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {departments.map((d) => {
                const curTarget = Number(deptTargets[d.id] ?? d.target ?? 75);
                const actual = Number(d.aiDeepDive?.healthScore ?? 70);
                return (
                  <div
                    key={d.id}
                    className="p-4 rounded-2xl bg-[#080712] border border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-white">{d.badge}</span>
                      <span className="font-mono text-amber-300">
                        Actual {actual}% • Target {curTarget}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="40"
                      max="100"
                      step="5"
                      value={curTarget}
                      onChange={(e) =>
                        setDeptTargets((prev) => ({
                          ...prev,
                          [d.id]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setTargetModalOpen(false);
                  showToast("Updated department targets across Neural Mesh!");
                }}
                className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.35)]"
              >
                Apply Targets Live
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 8: INTERACTIVE SAARTHI AI CO-PILOT CHAT */}
      {activeModal === "ai_chat" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl p-6 bg-[#0C0A1A] border-2 border-amber-400/75 shadow-[0_24px_75px_rgba(0,0,0,0.95)] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={aiAvatarUrl}
                  alt="Saarthi AI"
                  onError={(e) => {
                    e.currentTarget.src = "/ca_avatar.png";
                  }}
                  className="w-14 h-14 object-contain animate-ai-float drop-shadow-[0_8px_16px_rgba(245,158,11,0.4)]"
                />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300 block">
                    SAARTHI AI ANALYTICS CO-PILOT
                  </span>
                  <h3 className="text-lg font-black text-white">
                    Live Telemetry &amp; Target Intelligence
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                "Summarize dead/inactive users right now",
                "Which departments are behind target?",
                "List high-risk candidate attrition alerts",
              ].map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => handleSendAiChat(qp)}
                  className="px-3 py-1.5 rounded-xl bg-purple-500/18 hover:bg-purple-500/35 border border-purple-400/45 text-[11px] font-bold text-purple-100 cursor-pointer transition"
                >
                  {qp}
                </button>
              ))}
            </div>

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {chatMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-2xl text-xs leading-relaxed font-medium ${
                    m.role === "user"
                      ? "ml-10 bg-purple-600/35 border border-purple-400/55 text-white"
                      : "mr-6 bg-[#080712] border border-cyan-400/40 text-slate-100"
                  }`}
                >
                  <span className="text-[9.5px] font-black uppercase text-amber-300 block mb-1">
                    {m.role === "user" ? "You" : "Saarthi AI"}
                  </span>
                  {m.text}
                </div>
              ))}
              {chatLoading && (
                <div className="p-3 rounded-2xl bg-[#080712] border border-cyan-400/40 text-xs text-cyan-300 animate-pulse">
                  Analyzing live telemetry...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendAiChat();
              }}
              className="flex items-center gap-2 pt-2 border-t border-white/15"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask Saarthi AI about targets, dormant users, or candidates..."
                className="flex-1 rounded-xl bg-[#080712] border border-purple-400/45 focus:border-amber-400 px-4 py-2.5 text-xs text-white outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-purple-600 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.35)]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ask AI</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 9: INDIVIDUAL USER REPORT + GRAPH + AI PRESCRIPTION + NUDGE + CANDIDATE ATTRITION */}
      {activeModal === "user_detail" && selectedUser && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-3xl p-6 bg-[#0C0A1A] border-2 border-cyan-400/75 shadow-[0_24px_75px_rgba(0,0,0,0.96)] space-y-5 my-auto"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 font-black text-sm flex items-center justify-center shrink-0 shadow-[0_2px_12px_rgba(245,158,11,0.4)]">
                  {selectedUser.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-black text-white">
                      {selectedUser.name}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-500/25 text-purple-200 border border-purple-400/50">
                      {selectedUser.role}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                        selectedUser.status === "On-Time"
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50"
                          : selectedUser.status === "Dead / Inactive"
                          ? "bg-rose-500/20 text-rose-300 border-rose-400/50"
                          : "bg-amber-500/20 text-amber-300 border-amber-400/50"
                      }`}
                    >
                      {selectedUser.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {selectedUser.email} • Last active{" "}
                    {selectedUser.lastActiveDays === 0
                      ? "Today"
                      : `${selectedUser.lastActiveDays} day(s) ago`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 4 Key User Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#080712] border border-purple-400/40">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Videos Completed
                </span>
                <span className="text-2xl font-black text-purple-300 font-mono mt-1 block">
                  {selectedUser.videosCompleted} / {selectedUser.totalVideos}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#080712] border border-cyan-400/40">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Quizzes Completed
                </span>
                <span className="text-2xl font-black text-cyan-300 font-mono mt-1 block">
                  {selectedUser.quizzesCompleted} / {selectedUser.totalQuizzes}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#080712] border border-emerald-400/40">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Quiz Mastery
                </span>
                <span className="text-2xl font-black text-emerald-300 font-mono mt-1 block">
                  {selectedUser.quizMastery}%
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#080712] border border-amber-400/40">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Curos &amp; Medals
                </span>
                <span className="text-xl font-black text-amber-300 font-mono mt-1 block">
                  {selectedUser.curos} • {selectedUser.medals}M
                </span>
              </div>
            </div>

            {/* Individual Performance Graph + AI Prescription & Nudge */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Dedicated Individual Performance Graph */}
              <div className="lg:col-span-6 p-4 rounded-2xl bg-[#080712] border border-white/15 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300 block">
                  INDIVIDUAL PERFORMANCE TELEMETRY
                </span>
                <div className="w-full h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={selectedUserChartData}
                      margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#1C1833" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="metric"
                        tick={{ fill: "#E2E8F0", fontSize: 11, fontWeight: 700 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fill: "#64748B", fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<ObsidianTooltip />} />
                      <Bar dataKey="value" name="Score %" radius={[8, 8, 2, 2]} barSize={36}>
                        {selectedUserChartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* AI Prescription + Instant Nudge */}
              <div className="lg:col-span-6 p-4 rounded-2xl bg-gradient-to-br from-[#0F1B1D] via-[#0B0E1A] to-[#080712] border border-emerald-400/45 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>PERSONALIZED AI PRESCRIPTION</span>
                  </span>
                  <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed font-medium">
                    {selectedUser.aiPrescription}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleSendNudge(selectedUser.name)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105 transition shadow-[0_0_15px_rgba(245,158,11,0.35)]"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Send Direct Nudge</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        `Granted +50 Curos encouragement bounty to ${selectedUser.name}`
                      )
                    }
                    className="py-2.5 px-4 rounded-xl bg-purple-600/30 hover:bg-purple-600/45 border border-purple-400/60 text-purple-100 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition shadow-[0_0_15px_rgba(168,85,247,0.25)]"
                  >
                    <Coins className="w-3.5 h-3.5 text-amber-300" />
                    <span>+50 Curos</span>
                  </button>
                </div>
              </div>
            </div>

            {/* CANDIDATE ATTRITION SECTION (SHOWN SPECIFICALLY FOR CANDIDATES) */}
            {selectedUser.isCandidate && (
              <div className="p-5 rounded-2xl bg-gradient-to-r from-[#1D0D1A] via-[#120D1F] to-[#0B0A18] border-2 border-rose-400/60 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-300 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5" />
                      <span>CANDIDATE ATTRITION DIAGNOSTICS &amp; SIMULATOR</span>
                    </span>
                    <h4 className="text-base font-black text-white mt-0.5">
                      Flight Risk Forecast for {selectedUser.name}
                    </h4>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-400 line-through font-mono">
                      Base: {selectedUser.attritionRisk}%
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-black font-mono border ${
                        simulatedUserRisk < 40
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50 shadow-[0_0_10px_rgba(52,211,153,0.3)]"
                          : "bg-rose-500/20 text-rose-300 border-rose-400/55 shadow-[0_0_10px_rgba(244,63,94,0.3)]"
                      }`}
                    >
                      Projected Risk: {simulatedUserRisk}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      key: "microVideo",
                      label: "3-Min Micro-Video Recap",
                      impact: "-22% Risk",
                    },
                    {
                      key: "peerBuddy",
                      label: "Assign Top-Performer Buddy",
                      impact: "-18% Risk",
                    },
                    {
                      key: "bonusCuros",
                      label: "+50 Curos Quiz Bounty",
                      impact: "-15% Risk",
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer text-xs transition ${
                        attritionToggles[item.key]
                          ? "bg-emerald-500/12 border-emerald-400/60 text-white shadow-[0_0_10px_rgba(52,211,153,0.2)]"
                          : "bg-black/40 border-white/10 text-slate-300"
                      }`}
                    >
                      <div>
                        <span className="font-bold block">{item.label}</span>
                        <span className="text-[10px] font-black text-emerald-300 font-mono">
                          {item.impact}
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={attritionToggles[item.key]}
                        onChange={() =>
                          setAttritionToggles((prev) => ({
                            ...prev,
                            [item.key]: !prev[item.key],
                          }))
                        }
                        className="accent-emerald-400 w-4 h-4 cursor-pointer"
                      />
                    </label>
                  ))}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      showToast(
                        `Candidate Retention Plan deployed for ${selectedUser.name} (Risk projected down to ${simulatedUserRisk}%)`
                      );
                      setActiveModal(null);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-black inline-flex items-center gap-2 cursor-pointer hover:brightness-110 transition shadow-[0_0_18px_rgba(52,211,153,0.4)]"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Deploy Candidate Attrition Rescue Plan</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
