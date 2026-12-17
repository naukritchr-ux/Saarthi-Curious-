/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import api from "../../utils/axios";
import MainLayout from "../../layout/mainLayout";
import { usePageTheme } from "../../utils/usePageTheme";
import {
  UsersRound,
  UserCog,
  BadgeCheck,
  Hourglass,
  Send,
  Bot,
  Upload,
  UserPlus,
  SlidersHorizontal,
  FileDown,
  RefreshCw,
  BarChart3,
  Clock,
  Inbox,
  RotateCcw,
  ClipboardCheck,
  Megaphone,
  BellRing,
  Search,
  FilterX,
  MapPin,
  Eye,
  MoreVertical,
  Contact,
  Pencil,
  KeyRound,
  LogOut,
  PauseCircle,
  PlayCircle,
  Ban,
  ScrollText,
  UserX,
  Lock,
  Unlock,
  Shield,
  Laptop,
  Smartphone,
  Mail,
  X,
  Sun,
  Moon,
} from "lucide-react";
import localAiAvatarImg from "../../assets/ai_avatar.png";

const STORAGE_KEY_AI_ROBOT_AVATAR = "saarthi_transparent_ai_model_v5";

const DEACTIVATION_REASONS = [
  { id: "Left Company", label: "Left Company / Offboarded", icon: "🚪" },
  { id: "Inactivity", label: "Extended Inactivity (Dormant 30d+)", icon: "💤" },
  { id: "Policy Violation", label: "Security or Policy Violation", icon: "🛡️" },
  { id: "Contract Ended", label: "Internship / Temp Access Expired", icon: "⏳" },
  { id: "Other", label: "Other Administrative Reason", icon: "📝" },
];

const DEFAULT_ROLE_NAMES = {
  1: "Master Admin",
  2: "Admin",
  3: "Team Leader",
  4: "Franchise Partner",
  5: "Franchise Employee",
  6: "Franchise Developer",
  7: "Head Office Staff",
};

const ROLE_OPTIONS = [
  "Master Admin",
  "Admin",
  "Team Leader",
  "Franchise Partner",
  "Franchise Developer",
  "Franchise Employee",
  "Head Office Staff",
];

// ============================================================================
// HELPER UTILITIES
// ============================================================================
function formatDisplayName(value) {
  if (!value || typeof value !== "string") return "";
  return value
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (!word) return "";
      if (/^[A-Z0-9&]{2,4}$/.test(word) && word.includes("&")) return word;
      return word
        .split("-")
        .map((seg) => (seg ? seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase() : ""))
        .join("-");
    })
    .join(" ");
}

function isPureLearnerUser(u) {
  if (!u) return false;
  const rid = Number(u.role_id);
  const rLower = String(u.role || "").trim().toLowerCase();
  return rid === 5 || rLower === "franchise employee" || rLower === "learner";
}

function hasLearnerAccessUser(u) {
  if (!u) return false;
  const rid = Number(u.role_id);
  const rLower = String(u.role || "").trim().toLowerCase();
  if (rid === 1 || rid === 2 || rLower === "master admin" || rLower === "admin") {
    return false;
  }
  return true;
}

const GENERIC_NUMBERED_USER_RE = /^user\s+(\d+)$/i;

function compareUsersForDirectory(a, b) {
  const aMatch = GENERIC_NUMBERED_USER_RE.exec(String(a?.name || "").trim());
  const bMatch = GENERIC_NUMBERED_USER_RE.exec(String(b?.name || "").trim());
  if (aMatch && bMatch) {
    const diff = Number(aMatch[1]) - Number(bMatch[1]);
    return diff !== 0 ? diff : Number(a?.id || 0) - Number(b?.id || 0);
  }
  if (aMatch) return 1;
  if (bMatch) return -1;
  return Number(a?.id || 0) - Number(b?.id || 0);
}

function computeDaysSince(dateStr) {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return null;
  const diffMs = Math.max(0, Date.now() - parsed.getTime());
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

function computeDaysUntilExpiry(dateStr) {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return null;
  const diffMs = parsed.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function formatDateTimeReadable(dateStr) {
  if (!dateStr) return { datePart: "Never logged in", timePart: "Invite Pending" };
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return { datePart: String(dateStr), timePart: "" };
  const datePart = d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { datePart, timePart };
}

function formatRelativeAgo(days) {
  if (days === null || days === undefined) return "Never logged in";
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

// ============================================================================
// 1. LIVE-MOVING ANTIGRAVITY AI AVATAR MODEL (`../../assets/ai_avatar.png`)
//    Loads the uploaded Antigravity image automatically & floats continuously!
// ============================================================================
// 1. EDGE-FLOOD-FILL TRANSPARENT 3D AI AVATAR (ZERO BLACK BACKGROUND PATCH)
//    Samples the outer border of `ai_avatar.png` and flood-fills inward to
//    erase 100% of the dark/black background while keeping the robot crisp!
// ============================================================================
function FloatingTransparentAiModel({
  size = 122,
  onClickModel,
  captionText = "",
}) {
  const [rawSrc] = useState(
    () =>
      localStorage.getItem(STORAGE_KEY_AI_ROBOT_AVATAR) ||
      localAiAvatarImg ||
      "/ai_avatar.png"
  );
  const [transparentDataUrl, setTransparentDataUrl] = useState(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!rawSrc) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = img.naturalWidth || 256;
        const h = img.naturalHeight || 256;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;

        // Sample corner pixel as reference dark background color
        const bgR = d[0];
        const bgG = d[1];
        const bgB = d[2];

        const isDarkBackgroundPixel = (idx) => {
          const r = d[idx];
          const g = d[idx + 1];
          const b = d[idx + 2];
          const dist = Math.sqrt(
            (r - bgR) * (r - bgR) +
            (g - bgG) * (g - bgG) +
            (b - bgB) * (b - bgB)
          );
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const maxC = Math.max(r, g, b);
          // Match corner background color distance OR dark low-luminance backdrop
          return dist < 84 || (lum < 60 && maxC < 96);
        };

        // Flood-fill from all 4 outer edges so only outer background is stripped
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const pushSeed = (x, y) => {
          const p = y * w + x;
          if (!visited[p] && isDarkBackgroundPixel(p * 4)) {
            visited[p] = 1;
            queue[tail++] = p;
          }
        };

        for (let x = 0; x < w; x++) {
          pushSeed(x, 0);
          pushSeed(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushSeed(0, y);
          pushSeed(w - 1, y);
        }

        while (head < tail) {
          const p = queue[head++];
          const idx = p * 4;
          d[idx + 3] = 0; // Make background pixel 100% transparent

          const x = p % w;
          const y = (p / w) | 0;

          if (x > 0) pushSeed(x - 1, y);
          if (x < w - 1) pushSeed(x + 1, y);
          if (y > 0) pushSeed(x, y - 1);
          if (y < h - 1) pushSeed(x, y + 1);
        }

        // Softly feather any remaining dark halo pixels touching transparent regions
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            const idx = p * 4;
            if (d[idx + 3] > 0) {
              const hasTransparentNeighbor =
                visited[p - 1] ||
                visited[p + 1] ||
                visited[p - w] ||
                visited[p + w];
              if (hasTransparentNeighbor) {
                const lum =
                  0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
                if (lum < 95) {
                  d[idx + 3] = Math.round(d[idx + 3] * 0.25);
                }
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        setTransparentDataUrl(canvas.toDataURL("image/png"));
      } catch {
        setTransparentDataUrl(rawSrc);
      }
    };
    img.onerror = () => setImgError(true);
    img.src = rawSrc;
  }, [rawSrc]);

  return (
    <div
      onClick={onClickModel}
      title="Click Live AI Model to Toggle 50/50 Split Chat"
      className="relative inline-flex flex-col items-center justify-center select-none cursor-pointer group shrink-0 bg-transparent"
    >
      {/* Live Floating 3D AI Avatar on clean transparent background (no purple shade) */}
      <div
        style={{ width: size, height: size }}
        className="relative z-10 animate-ai-free-float flex items-center justify-center group-hover:scale-105 transition-transform duration-300 bg-transparent"
      >
        {(transparentDataUrl || rawSrc) && !imgError ? (
          <img
            src={transparentDataUrl || rawSrc}
            alt="Saarthi Live AI Model"
            onError={() => setImgError(true)}
            style={{ backgroundColor: "transparent" }}
            className="w-full h-full object-contain bg-transparent"
          />
        ) : (
          <svg
            viewBox="0 0 130 130"
            className="w-full h-full overflow-visible"
          >
            <circle cx="65" cy="15" r="4.5" fill="#67E8F9" />
            <line x1="65" y1="16" x2="65" y2="26" stroke="#38BDF8" strokeWidth="3.2" />
            <rect x="31" y="25" width="68" height="48" rx="22" fill="#E2E8F0" stroke="#FFFFFF" strokeWidth="1.8" />
            <rect x="39" y="35" width="52" height="25" rx="11" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
            <ellipse cx="53" cy="47.5" rx="5.2" ry="5.8" fill="#38BDF8" />
            <ellipse cx="77" cy="47.5" rx="5.2" ry="5.8" fill="#38BDF8" />
            <path d="M41 77 C41 72, 89 72, 89 77 L81 104 C79 110, 51 110, 49 104 Z" fill="#CBD5E1" stroke="#FFFFFF" strokeWidth="1.4" />
          </svg>
        )}
      </div>

      {/* Subtle Neutral Floor Shadow */}
      <div className="w-14 h-1.5 rounded-full bg-stone-900/15 blur-[3px] animate-ai-shadow" />

      {captionText && (
        <span className="mt-2 px-3 py-1 rounded-full bg-[#070B18] group-hover:bg-[#131C3A] border border-amber-400/65 text-[10px] font-black uppercase tracking-wider text-amber-200 shadow-sm transition flex items-center gap-1.5">
          <Bot className="w-3.5 h-3.5 text-amber-300" />
          <span>{captionText}</span>
        </span>
      )}
    </div>
  );
}

// ============================================================================
// 2. COMMAND AGENT SECTION
// ============================================================================
function renderInlineBold(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={idx} className="font-extrabold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    )
  );
}

function AiWorkforceAnalystSection({
  summaryStats,
  enrichedUsers,
  onApplySavedView,
  onSendBulkReminder,
  onRefreshUsers,
  onToast,
  isLight,
}) {
  const [isSplitChatOpen, setIsSplitChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [isAskingAgent, setIsAskingAgent] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const chatScrollRef = useRef(null);

  const expiringSoonUsers = useMemo(
    () =>
      enrichedUsers.filter(
        (u) =>
          u.days_until_expiry !== null &&
          u.days_until_expiry >= 0 &&
          u.days_until_expiry <= 14
      ),
    [enrichedUsers]
  );

  useEffect(() => {
    setChatHistory((prev) => {
      if (prev.length > 1) return prev;
      return [
        {
          role: "ai",
          text: `Saarthi AI Agent ready (${summaryStats.total} users synced: ${summaryStats.learners} learners, ${summaryStats.activeAccounts} active, ${summaryStats.needsReview} need review). Ask any question or tell me to add/edit users, workflows, programs, or roles.`,
        },
      ];
    });
  }, [summaryStats]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatHistory, isAskingAgent]);

  const quickPrompts = [
    "Add a user",
    "How many learners and Team Leaders do we have?",
    "Which users are dormant over 60 days?",
    "List users who have never logged in.",
  ];

  const handleAskAi = async (customPrompt) => {
    const q = (customPrompt || chatInput).trim();
    if (!q || isAskingAgent) return;
    const recentHistory = chatHistory.slice(-6).map((m) => ({
      role: m.role === "user" ? "user" : "ai",
      text: String(m.text || ""),
    }));
    setChatInput("");
    setChatHistory((prev) => [...prev, { role: "user", text: q }]);
    setIsAskingAgent(true);

    try {
      const res = await api.post("/api/agent/command", {
        prompt: q,
        tab_scope: "universal:users",
        route_path: "/admin/users",
        history: recentHistory,
      });
      const data = res.data || {};
      const answerText =
        data.answer || "Action completed with no additional message.";

      setChatHistory((prev) => [
        ...prev,
        {
          role: "ai",
          text: answerText,
          mutated: Boolean(data.mutated),
          queuedAction: data.queued_action || null,
        },
      ]);

      if (data.mutated) {
        onRefreshUsers?.();
        onToast?.("Live change applied by Saarthi AI Agent.");
      } else if (data.queued_action) {
        onToast?.("Action queued in Saarthi AI Agent approvals.");
      }
    } catch (err) {
      const detail =
        err?.response?.data?.detail ||
        "Unable to reach Saarthi AI Agent backend. Please verify the API server and your Admin session.";
      setChatHistory((prev) => [
        ...prev,
        { role: "ai", text: detail, isError: true },
      ]);
    } finally {
      setIsAskingAgent(false);
    }
  };

  return (
    <section
      className={`w-full rounded-3xl p-5 sm:p-6 relative overflow-hidden transition-all duration-300 ${isLight ? "cream-ai-light-shell" : "ai-unified-main-tab-light"
        }`}
    >
      {/* Clean Static Luxury Background */}

      {/* =====================================================================
          STATE A: STRUCTURED 3-ROW LAYOUT
      ===================================================================== */}
      {!isSplitChatOpen ? (
        <div className="space-y-4 relative z-10">
          {/* TOP HEADER: Bold Title */}
          <div>
            <h2
              className={`text-xl sm:text-2xl font-black tracking-tight leading-tight ${isLight
                ? "text-stone-950"
                : "text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                }`}
            >
              Saarthi AI Agent
            </h2>
          </div>

          {/* ROW 1 (100% WIDTH): CURRENT WORKFORCE & DORMANCY TELEMETRY REPORT */}
          <div
            className={`w-full rounded-2xl px-5 py-3.5 space-y-1.5 ${isLight ? "cream-ai-pod-cyan" : "ai-inner-glass-strip"
              }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${isLight ? "text-sky-900" : "text-cyan-300"
                  }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>CURRENT WORKFORCE &amp; DORMANCY TELEMETRY REPORT</span>
              </span>
              <span
                className={`text-[11px] font-extrabold ${isLight ? "text-stone-700" : "text-white/95"
                  }`}
              >
                Synced with {summaryStats.total} Organization Accounts
              </span>
            </div>

            <div
              className={`text-xs sm:text-[13.5px] leading-relaxed font-semibold space-y-0.5 ${isLight ? "text-stone-900" : "text-white"
                }`}
            >
              <p>
                • <strong className="font-black">Active Login Velocity:</strong>{" "}
                <span className={`${isLight ? "text-emerald-700" : "text-emerald-300"} font-black`}>
                  {summaryStats.activeRecently} users
                </span>{" "}
                logged in within the last 30 days, generating{" "}
                <span className={`${isLight ? "text-sky-700" : "text-cyan-200"} font-black`}>
                  {summaryStats.totalLogins30d} verified sessions
                </span>{" "}
                across branches.
              </p>
              <p>
                •{" "}
                <strong className="font-black">
                  Dormancy &amp; Onboarding Risk:
                </strong>{" "}
                <span className={`${isLight ? "text-amber-700" : "text-amber-300"} font-black`}>
                  {summaryStats.dormant30} active accounts
                </span>{" "}
                have been dormant for 30+ days ({summaryStats.dormant60} exceed
                60 days), while{" "}
                <span className={`${isLight ? "text-rose-700" : "text-rose-300"} font-black`}>
                  {summaryStats.invited} invited users
                </span>{" "}
                have recorded 0 logins since invitation dispatch.
              </p>
            </div>
          </div>

          {/* ROW 2 (100% WIDTH): 3 STATIC PASTEL ACTION TABS (WISE BASE COLOURS, ZERO ANIMATION) */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* Card 1: Amber Light Base */}
            <div
              onClick={() => onApplySavedView("NEEDS_REVIEW")}
              className={`cursor-pointer rounded-2xl px-5 py-4 flex flex-col justify-between space-y-2 select-none transition ${isLight
                ? "cream-ai-pod-amber hover:border-amber-800"
                : "mini-kpi-live-amber"
                }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${isLight ? "text-amber-800" : "text-amber-300"}`}>
                  <Clock className="w-3.5 h-3.5" />
                  <span>ACTION NEEDED #1</span>
                </span>
                <span className={`text-xs font-black ${isLight ? "text-amber-800" : "text-amber-300"}`}>
                  Filter →
                </span>
              </div>

              <div className="flex items-baseline gap-2.5">
                <span
                  className={`text-3xl font-black tracking-tight leading-none ${isLight ? "text-stone-950" : "text-white"
                    }`}
                >
                  {summaryStats.needsReview}
                </span>
                <span
                  className={`text-sm font-black ${isLight ? "text-amber-950" : "text-amber-100"
                    }`}
                >
                  Accounts Need Review
                </span>
              </div>

              <span className={`text-[11.5px] font-bold pt-0.5 block ${isLight ? "text-amber-900/80" : "text-amber-200/95"}`}>
                {summaryStats.dormant60} accounts are 60d+ dormant
              </span>
            </div>

            {/* Card 2: Rose Light Base */}
            <div
              onClick={() => onApplySavedView("INVITED")}
              className={`cursor-pointer rounded-2xl px-5 py-4 flex flex-col justify-between space-y-2 select-none transition ${isLight ? "cream-ai-pod-rose hover:border-rose-800" : "mini-kpi-live-rose"
                }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${isLight ? "text-rose-800" : "text-rose-300"}`}>
                  <Inbox className="w-3.5 h-3.5" />
                  <span>ACTION NEEDED #2</span>
                </span>
                <span className={`text-xs font-black ${isLight ? "text-rose-800" : "text-rose-300"}`}>
                  Filter →
                </span>
              </div>

              <div className="flex items-baseline gap-2.5">
                <span
                  className={`text-3xl font-black tracking-tight leading-none ${isLight ? "text-stone-950" : "text-white"
                    }`}
                >
                  {summaryStats.invited}
                </span>
                <span
                  className={`text-sm font-black ${isLight ? "text-rose-950" : "text-rose-100"
                    }`}
                >
                  Unaccepted Invites
                </span>
              </div>

              <span className={`text-[11.5px] font-bold pt-0.5 block ${isLight ? "text-rose-900/80" : "text-rose-200/95"}`}>
                0 logins recorded since invite dispatch
              </span>
            </div>

            {/* Card 3: Lavender Light Base */}
            <div
              onClick={() => onApplySavedView("REACTIVATION")}
              className={`cursor-pointer rounded-2xl px-5 py-4 flex flex-col justify-between space-y-2 select-none transition ${isLight
                ? "cream-ai-pod-purple hover:border-violet-800"
                : "mini-kpi-live-purple"
                }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${isLight ? "text-purple-800" : "text-purple-300"}`}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ACTION NEEDED #3</span>
                </span>
                <span className={`text-xs font-black ${isLight ? "text-purple-800" : "text-purple-300"}`}>
                  Filter →
                </span>
              </div>

              <div className="flex items-baseline gap-2.5">
                <span
                  className={`text-3xl font-black tracking-tight leading-none ${isLight ? "text-stone-950" : "text-white"
                    }`}
                >
                  {summaryStats.reactivationRequests}
                </span>
                <span
                  className={`text-sm font-black ${isLight ? "text-purple-950" : "text-purple-100"
                    }`}
                >
                  Reactivation Request
                </span>
              </div>

              <span className={`text-[11.5px] font-bold pt-0.5 block ${isLight ? "text-purple-900/80" : "text-purple-200/95"}`}>
                Plus {expiringSoonUsers.length} interns expiring &lt;14d
              </span>
            </div>
          </div>

          {/* ROW 3 (100% WIDTH): LEFT PRESCRIPTION (9 COLS) + RIGHT TRANSPARENT AI AVATAR (3 COLS) */}
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Left 9 Cols: AI Governance Prescription */}
            <div
              className={`lg:col-span-9 rounded-2xl px-5 py-4 flex flex-col justify-between space-y-2 ${isLight ? "cream-ai-pod-emerald" : "ai-inner-glass-strip"
                }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${isLight ? "text-emerald-900" : "text-emerald-300"
                    }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>RECOMMENDED ACTIONS</span>
                </span>
                <button
                  type="button"
                  onClick={onSendBulkReminder}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer inline-flex items-center gap-1.5 ${isLight ? "glass-btn-mail" : "vibe-btn-emerald"
                    }`}
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>Dispatch Nudge to {summaryStats.needsReview} Review Users</span>
                </button>
              </div>

              <div
                className={`text-xs sm:text-[13.5px] leading-relaxed font-semibold space-y-0.5 ${isLight ? "text-stone-900" : "text-white"
                  }`}
              >
                <p>
                  1.{" "}
                  <strong className={`font-black ${isLight ? "text-amber-800" : "text-amber-300"}`}>
                    Dormant 60d+ Accounts ({summaryStats.dormant60}):
                  </strong>{" "}
                  Send a 48-hour final login reminder; if unverified, suspend
                  via the <code>⋮</code> menu with mandatory reason{" "}
                  <em className={`${isLight ? "text-sky-800" : "text-cyan-200"} font-bold`}>
                    &ldquo;Extended Inactivity (Dormant 30d+)&rdquo;
                  </em>
                  .
                </p>
                <p>
                  2.{" "}
                  <strong className={`font-black ${isLight ? "text-emerald-800" : "text-emerald-300"}`}>
                    Expiring Intern Access ({expiringSoonUsers.length}):
                  </strong>{" "}
                  Inspect intern contracts expiring within 14 days in the{" "}
                  <strong className="font-black">
                    Unified Drawer → Access &amp; Security
                  </strong>{" "}
                  tab.
                </p>
              </div>
            </div>

            {/* Right 3 Cols: Borderless Transparent Free-Floating Saarthi AI Agent Avatar */}
            <div className="lg:col-span-3 flex flex-col items-center justify-center select-none">
              <FloatingTransparentAiModel
                size={122}
                onClickModel={() => setIsSplitChatOpen(true)}
                captionText="Click Saarthi AI Agent to Chat →"
              />
            </div>
          </div>
        </div>
      ) : (
        /* =====================================================================
           STATE B: 50% / 50% SPLIT VIEW WHEN SAARTHI AI AGENT AVATAR IS CLICKED
        ===================================================================== */
        <div className="space-y-4 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              className={`text-xl sm:text-2xl font-black tracking-tight ${isLight ? "text-stone-950" : "text-white"
                }`}
            >
              Saarthi AI Agent
            </h2>
            <button
              type="button"
              onClick={() => setIsSplitChatOpen(false)}
              className={`px-4 py-1.5 rounded-xl text-xs font-black cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"
                }`}
            >
              ← Return to Full Report
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT HALF (50%) */}
            <div
              className={`lg:col-span-6 rounded-2xl p-5 flex flex-col justify-between space-y-4 ${isLight ? "cream-ai-pod-cyan" : "ai-inner-glass-strip"
                }`}
            >
              <div className="space-y-1.5">
                <span className={`text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${isLight ? "text-sky-900" : "text-cyan-300"}`}>
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>CURRENT WORKFORCE &amp; DORMANCY TELEMETRY REPORT</span>
                </span>
                <p className={`text-xs sm:text-sm leading-relaxed font-semibold ${isLight ? "text-stone-900" : "text-white"}`}>
                  Out of <strong>{summaryStats.total} users</strong>,{" "}
                  <strong className={`${isLight ? "text-emerald-700" : "text-emerald-300"} font-black`}>
                    {summaryStats.activeAccounts} are Active
                  </strong>{" "}
                  ({summaryStats.activeRecently} logged in &lt;30d),{" "}
                  <strong className={`${isLight ? "text-amber-700" : "text-amber-300"} font-black`}>
                    {summaryStats.dormant30} are Dormant (30d+)
                  </strong>
                  , and{" "}
                  <strong className={`${isLight ? "text-rose-700" : "text-rose-300"} font-black`}>
                    {summaryStats.invited} are Pending Invite
                  </strong>
                  .
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  onClick={() => onApplySavedView("NEEDS_REVIEW")}
                  className={`cursor-pointer rounded-2xl p-3.5 flex flex-col justify-between space-y-1 ${isLight ? "cream-ai-pod-amber" : "mini-kpi-live-amber"}`}
                >
                  <span className={`text-[10px] font-black uppercase inline-flex items-center gap-1 ${isLight ? "text-amber-800" : "text-amber-300"}`}>
                    <Clock className="w-3 h-3" />
                    <span>ACTION #1</span>
                  </span>
                  <div className={`text-2xl font-black leading-none ${isLight ? "text-stone-950" : "text-white"}`}>
                    {summaryStats.needsReview}
                  </div>
                  <span className={`text-[11px] font-bold block ${isLight ? "text-amber-900" : "text-amber-100"}`}>
                    Need Review →
                  </span>
                </div>

                <div
                  onClick={() => onApplySavedView("INVITED")}
                  className={`cursor-pointer rounded-2xl p-3.5 flex flex-col justify-between space-y-1 ${isLight ? "cream-ai-pod-rose" : "mini-kpi-live-rose"}`}
                >
                  <span className={`text-[10px] font-black uppercase inline-flex items-center gap-1 ${isLight ? "text-rose-800" : "text-rose-300"}`}>
                    <Inbox className="w-3 h-3" />
                    <span>ACTION #2</span>
                  </span>
                  <div className={`text-2xl font-black leading-none ${isLight ? "text-stone-950" : "text-white"}`}>
                    {summaryStats.invited}
                  </div>
                  <span className={`text-[11px] font-bold block ${isLight ? "text-rose-900" : "text-rose-100"}`}>
                    Invited →
                  </span>
                </div>

                <div
                  onClick={() => onApplySavedView("REACTIVATION")}
                  className={`cursor-pointer rounded-2xl p-3.5 flex flex-col justify-between space-y-1 ${isLight ? "cream-ai-pod-purple" : "mini-kpi-live-purple"}`}
                >
                  <span className={`text-[10px] font-black uppercase inline-flex items-center gap-1 ${isLight ? "text-purple-800" : "text-purple-300"}`}>
                    <RotateCcw className="w-3 h-3" />
                    <span>ACTION #3</span>
                  </span>
                  <div className={`text-2xl font-black leading-none ${isLight ? "text-stone-950" : "text-white"}`}>
                    {summaryStats.reactivationRequests}
                  </div>
                  <span className={`text-[11px] font-bold block ${isLight ? "text-purple-900" : "text-purple-100"}`}>
                    Reactivation →
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${isLight ? "text-emerald-800" : "text-emerald-300"}`}>
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>RECOMMENDED ACTIONS</span>
                  </span>
                  <button
                    type="button"
                    onClick={onSendBulkReminder}
                    className={`px-3 py-1 rounded-xl text-[11px] font-black cursor-pointer inline-flex items-center gap-1.5 ${isLight ? "glass-btn-mail" : "vibe-btn-emerald"}`}
                  >
                    <Megaphone className="w-3 h-3" />
                    <span>Nudge {summaryStats.needsReview} Users</span>
                  </button>
                </div>
                <p className={`text-xs sm:text-sm leading-relaxed font-semibold ${isLight ? "text-stone-800" : "text-white"}`}>
                  1.{" "}
                  <strong className={isLight ? "text-amber-800" : "text-amber-300"}>
                    Dormant 60d+ ({summaryStats.dormant60}):
                  </strong>{" "}
                  Send 48h login reminder before suspending.
                  <br />
                  2.{" "}
                  <strong className={isLight ? "text-emerald-800" : "text-emerald-300"}>
                    Expiring Interns ({expiringSoonUsers.length}):
                  </strong>{" "}
                  Review access expiry dates in Unified Drawer.
                </p>
              </div>
            </div>

            {/* RIGHT HALF (50%) */}
            <div
              className={`lg:col-span-6 rounded-2xl p-5 flex flex-col justify-between space-y-3.5 ${isLight ? "cream-graph-canvas" : "ai-inner-glass-strip"
                }`}
            >
              <div className="flex items-center justify-between gap-4">
                <FloatingTransparentAiModel
                  size={92}
                  onClickModel={() => setIsSplitChatOpen(false)}
                />

                <div className="flex-1 min-w-0 space-y-1">
                  <h3 className={`text-base sm:text-lg font-black ${isLight ? "text-[#1C1917]" : "text-white"}`}>
                    Saarthi AI Agent
                  </h3>
                  <p className={`text-xs font-semibold ${isLight ? "text-sky-800" : "text-cyan-200"}`}>
                    Chat or command changes (add users, roles, workflows). Click the agent to collapse.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {quickPrompts.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAskingAgent}
                    onClick={() => handleAskAi(q)}
                    className={`text-left px-3 py-2 rounded-xl text-[11px] font-bold flex items-center justify-between gap-2 cursor-pointer border transition disabled:opacity-60 ${isLight
                      ? "bg-white hover:bg-[#FAF6EC] border-[#DFD5BE] hover:border-sky-400 text-[#1C1917]"
                      : "bg-[#080C18]/90 hover:bg-[#10182E] border-white/20 hover:border-amber-300 text-white"
                      }`}
                  >
                    <span className="truncate">{q}</span>
                    <span className={`${isLight ? "text-sky-700" : "text-amber-300"} font-black shrink-0`}>→</span>
                  </button>
                ))}
              </div>

              <div
                ref={chatScrollRef}
                className={`rounded-2xl p-3 space-y-2 h-44 overflow-y-auto border ${isLight
                  ? "bg-white border-[#E5DEC9]"
                  : "bg-[#060913]/85 border-white/20"
                  }`}
              >
                {chatHistory.map((m, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-2xl text-xs leading-relaxed font-medium whitespace-pre-wrap ${m.role === "user"
                      ? isLight
                        ? "bg-violet-100 text-violet-950 border border-violet-200 ml-8"
                        : "vibe-btn-purple ml-8"
                      : m.isError
                        ? isLight
                          ? "bg-rose-50 text-rose-800 border border-rose-200"
                          : "bg-rose-950/60 text-rose-200 border border-rose-400/50"
                        : isLight
                          ? "bg-[#EFF7FE] text-[#1C1917] border border-[#C8E4FB]"
                          : "bg-[#10182E] text-white border border-cyan-400/50"
                      }`}
                  >
                    {m.mutated && (
                      <div className={`mb-1 text-[10.5px] font-black uppercase ${isLight ? "text-emerald-700" : "text-emerald-300"}`}>
                        ✓ Live Change Applied
                      </div>
                    )}
                    {renderInlineBold(m.text)}
                    {m.queuedAction && (
                      <div className={`mt-1.5 text-[11px] font-bold ${isLight ? "text-amber-800" : "text-amber-300"}`}>
                        Queued in Saarthi AI Agent: {m.queuedAction.summary}
                      </div>
                    )}
                  </div>
                ))}
                {isAskingAgent && (
                  <div
                    className={`p-2.5 rounded-2xl text-xs font-semibold italic ${isLight
                      ? "bg-[#EFF7FE] text-sky-800 border border-[#C8E4FB]"
                      : "bg-[#10182E] text-cyan-200 border border-cyan-400/40"
                      }`}
                  >
                    Saarthi AI Agent is thinking...
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskAi();
                }}
                className={`p-2 rounded-2xl flex items-center gap-2 border ${isLight
                  ? "bg-white border-[#D8CEB8]"
                  : "bg-[#060913]/95 border-white/30"
                  }`}
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={isAskingAgent}
                  placeholder="Ask Saarthi AI Agent to add users, edit roles, query learners, or run actions..."
                  className={`flex-1 bg-transparent px-3 py-1 text-xs font-bold outline-none disabled:opacity-60 ${isLight
                    ? "text-[#1C1917] placeholder-[#8C8377]"
                    : "text-white placeholder-slate-300"
                    }`}
                />
                <button
                  type="submit"
                  disabled={isAskingAgent || !chatInput.trim()}
                  className="px-4 py-1.5 rounded-xl bg-[#070B18] hover:bg-[#131C3A] border border-amber-400/70 text-amber-200 text-xs font-black cursor-pointer shrink-0 disabled:opacity-60 shadow-md inline-flex items-center gap-1.5 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isAskingAgent ? "Thinking..." : "Chat →"}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ============================================================================
function UnifiedUserDrawer({
  user,
  initialTab = "profile",
  allUsers = [],
  onClose,
  onSaveProfile,
  onOpenDeactivateModal,
  onOpenReactivateModal,
  onUpdateExpiry,
  onForceLogout,
  onResetPassword,
  isLight,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [reportingManager, setReportingManager] = useState("");
  const [role, setRole] = useState("");
  const [franchise, setFranchise] = useState("");
  const [joinedDate, setJoinedDate] = useState("");
  const [expiryInput, setExpiryInput] = useState("");

  useEffect(() => {
    setActiveTab(initialTab || "profile");
  }, [initialTab, user?.id]);

  useEffect(() => {
    if (!user) return;
    setFullName(user.name || "");
    setEmail(user.email || "");
    setPhone(user.phone || "");
    setReportingManager(user.reporting_manager || "");
    setRole(user.role || "Franchise Employee");
    setFranchise(user.franchise || "");
    setJoinedDate(user.joined_date || "");
    setExpiryInput(user.access_expiry || "");
  }, [user]);

  const managerChoices = useMemo(() => {
    return Array.from(
      new Set([
        "Self-managed",
        ...allUsers.map((u) => u.name).filter(Boolean),
        ...(user?.reporting_manager ? [user.reporting_manager] : []),
      ])
    );
  }, [allUsers, user]);

  const locationChoices = useMemo(() => {
    return Array.from(
      new Set([
        ...allUsers.map((u) => u.franchise).filter((v) => v && v !== "Unassigned"),
        ...(user?.franchise ? [user.franchise] : []),
      ])
    );
  }, [allUsers, user]);

  const activeSessions = useMemo(() => {
    if (!user || !user.last_login || user.account_status !== "Active") {
      return [];
    }
    const { datePart, timePart } = formatDateTimeReadable(user.last_login);
    return [
      {
        id: `login_${user.id}`,
        device: `Authenticated Web Session (${user.role})`,
        ip: user.emp_id || `UID-${user.id}`,
        location: user.franchise && user.franchise !== "Unassigned" ? user.franchise : "Verified Login",
        started: `Last login: ${datePart}${timePart ? ` at ${timePart}` : ""}`,
        type: "laptop",
      },
    ];
  }, [user]);

  const auditHistory = useMemo(() => {
    if (!user) return [];
    const logs = [...(user.status_history || [])];
    if (user.deactivated_on && logs.length === 0) {
      logs.push({
        id: "init_deact",
        action: `Account ${user.account_status}`,
        actor: user.deactivated_by || "Admin",
        date: user.deactivated_on,
        reason: user.deactivated_reason || "Account status updated",
      });
    }
    logs.push({
      id: "acct_created",
      action: `Account (${user.role})`,
      actor: user.reporting_manager || "System",
      date: user.joined_date || "—",
      reason: `Registered email: ${user.email}`,
    });
    return logs;
  }, [user]);

  if (!user) return null;

  const accountStatusBadge =
    user.account_status === "Active"
      ? "vibe-btn-emerald"
      : user.account_status === "Suspended"
        ? "vibe-btn-rose"
        : user.account_status === "Invited"
          ? "vibe-btn-cyan"
          : "vibe-btn-slate";

  const activityBadge = user.never_logged_in
    ? "vibe-btn-cyan"
    : user.is_dormant_60
      ? "vibe-btn-rose"
      : user.is_dormant_30
        ? "vibe-btn-amber"
        : "vibe-btn-emerald";

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    onSaveProfile(user.id, {
      name: fullName.trim() || user.name,
      email: email.trim() || user.email,
      phone: phone.trim(),
      reporting_manager: reportingManager,
      role,
      franchise,
      joined_date: joinedDate,
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl h-full p-6 overflow-y-auto flex flex-col justify-between space-y-6 border-l-2 shadow-[0_0_90px_rgba(0,0,0,0.95)] ${isLight
          ? "bg-[#FAF7F0] border-[#C8B99E] text-stone-900"
          : "bg-[#090E1E] border-cyan-400/60 text-slate-100"
          }`}
      >
        <div className="space-y-5">
          {/* Drawer Header */}
          <div className="flex items-start justify-between gap-4 border-b border-current/15 pb-4">
            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl font-black text-lg flex items-center justify-center shrink-0 ${isLight ? "cream-pill-gold" : "vibe-btn-purple"
                  }`}
              >
                {user.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl font-black">{user.name}</h2>
                <p className="text-xs opacity-80 mt-0.5">{user.email}</p>

                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span
                    className={`px-3 py-0.5 rounded-full text-[10px] font-black uppercase ${accountStatusBadge}`}
                  >
                    ● Status: {user.account_status}
                  </span>
                  <span
                    className={`px-3 py-0.5 rounded-full text-[10px] font-black uppercase ${activityBadge}`}
                  >
                    ⚡ Activity: {user.activity_label}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"
                }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4 Drawer Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-b border-current/15 pb-3">
            {[
              { id: "profile", label: "Profile" },
              { id: "security", label: "Access & Security" },
              { id: "learning", label: "Learning" },
              { id: "history", label: "History" },
            ].map((t) => {
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`py-2 px-3 rounded-xl text-xs font-black cursor-pointer transition ${isLight
                    ? isActive
                      ? "cream-pill-gold"
                      : "cream-dark-btn"
                    : isActive
                      ? "vibe-btn-amber"
                      : "vibe-btn-slate"
                    }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: PROFILE */}
          {activeTab === "profile" && (
            <form onSubmit={handleProfileSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="font-black uppercase tracking-wider opacity-80 block mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-bold outline-none ${isLight
                      ? "bg-white border-stone-400 text-stone-900"
                      : "bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300"
                      }`}
                  />
                </div>

                <div>
                  <label className="font-black uppercase tracking-wider opacity-80 block mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-bold outline-none ${isLight
                      ? "bg-white border-stone-400 text-stone-900"
                      : "bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300"
                      }`}
                  />
                </div>

                <div>
                  <label className="font-black uppercase tracking-wider opacity-80 block mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-bold outline-none ${isLight
                      ? "bg-white border-stone-400 text-stone-900"
                      : "bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300"
                      }`}
                  />
                </div>

                <div>
                  <label className="font-black uppercase tracking-wider opacity-80 block mb-1">
                    Reporting Manager
                  </label>
                  <select
                    value={reportingManager}
                    onChange={(e) => setReportingManager(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-bold outline-none ${isLight
                      ? "bg-white border-stone-400 text-stone-900"
                      : "bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300"
                      }`}
                  >
                    {managerChoices.map((m) => (
                      <option key={m} value={m} className="bg-[#0B1120] text-white">
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-black uppercase tracking-wider opacity-80 block mb-1">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-bold outline-none ${isLight
                      ? "bg-white border-stone-400 text-stone-900"
                      : "bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300"
                      }`}
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r} className="bg-[#0B1120] text-white">
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-black uppercase tracking-wider opacity-80 block mb-1">
                    Location / Franchise
                  </label>
                  <input
                    type="text"
                    value={franchise}
                    onChange={(e) => setFranchise(e.target.value)}
                    list="uac-drawer-location-list"
                    placeholder="City / Branch"
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-bold outline-none ${isLight
                      ? "bg-white border-stone-400 text-stone-900"
                      : "bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300"
                      }`}
                  />
                  <datalist id="uac-drawer-location-list">
                    {locationChoices.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-2">
                  <label className="font-black uppercase tracking-wider opacity-80 block mb-1">
                    Date of Joining
                  </label>
                  <input
                    type="date"
                    value={joinedDate}
                    onChange={(e) => setJoinedDate(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-bold outline-none ${isLight
                      ? "bg-white border-stone-400 text-stone-900"
                      : "bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300"
                      }`}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-current/15 flex justify-end">
                <button
                  type="submit"
                  className={`px-6 py-2.5 rounded-xl text-xs font-black cursor-pointer ${isLight ? "cream-pill-gold" : "vibe-btn-amber"
                    }`}
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: ACCESS & SECURITY */}
          {activeTab === "security" && (
            <div className="space-y-5 text-xs">
              {user.reactivation_requested && (
                <div className="p-4 rounded-2xl modal-tab-border-amber flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
                      🔓 PENDING REACTIVATION REQUEST
                    </span>
                    <p className="text-xs font-semibold mt-0.5">
                      {user.name} requested account reactivation via manager{" "}
                      {user.reporting_manager}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenReactivateModal(user)}
                    className="vibe-btn-emerald px-3.5 py-2 rounded-xl text-xs font-black shrink-0 cursor-pointer"
                  >
                    Approve &amp; Reactivate
                  </button>
                </div>
              )}

              <div
                className={`p-4 rounded-2xl space-y-3 ${isLight ? "cream-inner-pod-rose" : "modal-tab-border-rose"
                  }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-rose-300">
                    🛡️ Account Lifecycle &amp; Danger Zone
                  </span>
                  <span className="text-[10.5px] font-bold opacity-80">
                    Explicit Logged Actions Only
                  </span>
                </div>
                <p className="text-xs opacity-85">
                  Every status change requires confirmation and is permanently
                  logged in the governance audit trail.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {user.account_status === "Active" ||
                    user.account_status === "Invited" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenDeactivateModal([user], "Suspended")}
                        className="vibe-btn-amber px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>Suspend Account</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDeactivateModal([user], "Deactivated")
                        }
                        className="vibe-btn-rose px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Deactivate Account</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenReactivateModal(user)}
                      className="vibe-btn-emerald px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Reactivate Account</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onResetPassword(user)}
                    className="vibe-btn-cyan px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Reset Password</span>
                  </button>
                </div>
              </div>

              <div
                className={`p-4 rounded-2xl space-y-2.5 ${isLight ? "cream-inner-pod-amber" : "modal-tab-border-amber"
                  }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Access Expiry (Interns &amp; Contractors)</span>
                  </span>
                  <span className="text-[10.5px] font-bold opacity-85">
                    {user.access_expiry
                      ? `Expires: ${user.access_expiry}`
                      : "Permanent Access"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={expiryInput}
                    onChange={(e) => setExpiryInput(e.target.value)}
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold outline-none ${isLight
                      ? "bg-white border-stone-400 text-stone-900"
                      : "bg-[#070B16] border-white/20 text-white focus:border-cyan-400"
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateExpiry(user.id, expiryInput || null)}
                    className="vibe-btn-cyan px-4 py-2 rounded-xl text-xs font-black cursor-pointer"
                  >
                    Save Expiry
                  </button>
                  {user.access_expiry && (
                    <button
                      type="button"
                      onClick={() => {
                        setExpiryInput("");
                        onUpdateExpiry(user.id, null);
                      }}
                      className="vibe-btn-slate px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Set Permanent
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-cyan-300">
                    Active Sessions ({activeSessions.length})
                  </span>
                  {activeSessions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onForceLogout(user)}
                      className="text-[11px] font-black text-rose-400 hover:underline cursor-pointer"
                    >
                      Force Logout All
                    </button>
                  )}
                </div>

                {activeSessions.length === 0 ? (
                  <div className="p-3.5 rounded-2xl bg-black/30 border border-white/10 text-xs opacity-75">
                    No active authenticated sessions for this account.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeSessions.map((s) => (
                      <div
                        key={s.id}
                        className={`p-3.5 rounded-2xl flex items-center justify-between gap-3 ${isLight
                          ? "cream-inner-pod-cyan"
                          : "modal-tab-border-cyan"
                          }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                            {s.type === "laptop" ? (
                              <Laptop className="w-4 h-4" />
                            ) : (
                              <Smartphone className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <div className="font-extrabold">{s.device}</div>
                            <div className="text-[10.5px] opacity-75">
                              IP: {s.ip} • {s.location} •{" "}
                              <span className="text-emerald-400 font-bold">
                                {s.started}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onForceLogout(user)}
                          className="vibe-btn-rose px-3 py-1.5 rounded-lg text-[10.5px] font-black cursor-pointer"
                        >
                          Force Logout
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: LEARNING */}
          {activeTab === "learning" && (
            <div className="space-y-5 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div
                  className={`p-3.5 rounded-2xl ${isLight ? "cream-inner-pod-amber" : "modal-tab-border-amber"
                    }`}
                >
                  <span className="text-[10px] font-black uppercase opacity-75 block">
                    Curos Balance
                  </span>
                  <span className="text-2xl font-black text-amber-400 mt-1 block">
                    🪙 {user.curos ?? 0}
                  </span>
                </div>

                <div
                  className={`p-3.5 rounded-2xl ${isLight ? "cream-inner-pod-rose" : "modal-tab-border-rose"
                    }`}
                >
                  <span className="text-[10px] font-black uppercase opacity-75 block">
                    Current Streak
                  </span>
                  <span className="text-2xl font-black text-rose-400 mt-1 block">
                    🔥 {user.streak_days ?? 0}d
                  </span>
                </div>

                <div
                  className={`p-3.5 rounded-2xl ${isLight ? "cream-inner-pod-cyan" : "modal-tab-border-cyan"
                    }`}
                >
                  <span className="text-[10px] font-black uppercase opacity-75 block">
                    Completion Avg
                  </span>
                  <span className="text-2xl font-black text-cyan-400 mt-1 block">
                    {user.completion_pct ?? 0}%
                  </span>
                </div>

                <div
                  className={`p-3.5 rounded-2xl ${isLight
                    ? "cream-inner-pod-emerald"
                    : "modal-tab-border-emerald"
                    }`}
                >
                  <span className="text-[10px] font-black uppercase opacity-75 block">
                    Certificates
                  </span>
                  <span className="text-2xl font-black text-emerald-400 mt-1 block">
                    🎓 {user.certificates ?? 0}
                  </span>
                </div>
              </div>

              <div
                className={`p-4 rounded-2xl space-y-3.5 ${isLight ? "cream-graph-canvas" : "modal-tab-border-cyan"
                  }`}
              >
                <span className="text-[11px] font-black uppercase tracking-wider text-cyan-300 block">
                  📚 Enrolled Learning Programs ({(user.programs || []).length})
                </span>

                <div className="space-y-3">
                  {(user.programs || []).length === 0 ? (
                    <div className="text-xs opacity-75">
                      No program progress recorded yet in database.
                    </div>
                  ) : (
                    user.programs.map((prog, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex items-center justify-between font-bold">
                          <span>{prog.name}</span>
                          <span className="text-cyan-400 font-black">
                            {prog.progress}% Completed
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-black/45 p-0.5 border border-white/15 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300"
                            style={{ width: `${Math.max(4, prog.progress)}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: HISTORY */}
          {activeTab === "history" && (
            <div className="space-y-3 text-xs">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 block">
                📜 Complete Account &amp; Role Audit Log ({auditHistory.length} Events)
              </span>
              <div className="relative pl-4 border-l-2 border-purple-400/50 space-y-3">
                {auditHistory.map((ev) => (
                  <div
                    key={ev.id}
                    className={`p-3.5 rounded-2xl space-y-1 ${isLight
                      ? "cream-inner-pod-purple"
                      : "modal-tab-border-purple"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm">{ev.action}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-400/40">
                        {ev.date}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-85">
                      Actor: <strong>{ev.actor}</strong> • Details:{" "}
                      <strong>{ev.reason}</strong>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. ZONE 9 MODALS (INVITE, IMPORT CSV, DEACTIVATE, REACTIVATE)
// ============================================================================
function InviteUserModal({ isOpen, onClose, onInvite, allUsers = [], isLight }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Franchise Employee");
  const [manager, setManager] = useState("");
  const [location, setLocation] = useState("");
  const [expiry, setExpiry] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onInvite({
      name: name.trim(),
      email: email.trim(),
      password: password.trim() || "Saarthi@1234",
      role,
      reporting_manager: manager || null,
      franchise: location.trim() || null,
      access_expiry: expiry || null,
    });
    setName("");
    setEmail("");
    setPassword("");
    setExpiry("");
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-3xl p-6 space-y-5 border-2 ${isLight
          ? "cream-gloss-surface text-stone-900"
          : "bg-[#0B1020] border-cyan-400/65 text-slate-100 shadow-2xl"
          }`}
      >
        <div className="flex items-center justify-between border-b border-current/15 pb-3.5">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300 block">
              WORKFORCE ONBOARDING
            </span>
            <h3 className="text-xl font-black mt-0.5">Invite New User</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="vibe-btn-slate w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-black uppercase block mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Riya Deshmukh"
                className="w-full rounded-xl bg-[#090D1A] border border-white/20 px-3.5 py-2.5 font-bold text-white outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="font-black uppercase block mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="riya@talentcorner.in"
                className="w-full rounded-xl bg-[#090D1A] border border-white/20 px-3.5 py-2.5 font-bold text-white outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="font-black uppercase block mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl bg-[#090D1A] border border-white/20 px-3.5 py-2.5 font-bold text-white outline-none"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-black uppercase block mb-1">
                Reporting Manager
              </label>
              <select
                value={manager}
                onChange={(e) => setManager(e.target.value)}
                className="w-full rounded-xl bg-[#090D1A] border border-white/20 px-3.5 py-2.5 font-bold text-white outline-none"
              >
                <option value="">Unassigned / Self-managed</option>
                {Array.from(
                  new Set(allUsers.map((u) => u.name).filter(Boolean))
                ).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-black uppercase block mb-1">
                City / Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Mumbai"
                className="w-full rounded-xl bg-[#090D1A] border border-white/20 px-3.5 py-2.5 font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="font-black uppercase block mb-1">
                Initial Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Default temporary password if blank"
                className="w-full rounded-xl bg-[#090D1A] border border-white/20 px-3.5 py-2.5 font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="font-black uppercase block mb-1">
                Access Expiry (Optional)
              </label>
              <input
                type="date"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="w-full rounded-xl bg-[#090D1A] border border-white/20 px-3.5 py-2.5 font-bold text-white outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/15">
            <button
              type="button"
              onClick={onClose}
              className="vibe-btn-slate px-4 py-2.5 rounded-xl font-black cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="vibe-btn-cyan px-5 py-2.5 rounded-xl font-black cursor-pointer"
            >
              ✉️ Send Invitation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ImportCsvModal({ isOpen, onClose, onImportUsers, isLight }) {
  const [csvText, setCsvText] = useState("");

  if (!isOpen) return null;

  const handleImport = (e) => {
    e.preventDefault();
    const rows = csvText
      .split("\n")
      .map((r) => r.trim())
      .filter(Boolean);
    const parsed = rows.map((line, idx) => {
      const [name, email, role, reporting_manager, franchise] = line
        .split(",")
        .map((s) => s?.trim());
      return {
        name: name || `Imported User ${idx + 1}`,
        email: email || "",
        role: role || "Franchise Employee",
        reporting_manager: reporting_manager || null,
        franchise: franchise || null,
      };
    });
    onImportUsers(parsed);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-3xl p-6 space-y-4 border-2 ${isLight
          ? "cream-gloss-surface text-stone-900"
          : "bg-[#0B1020] border-purple-400/65 text-slate-100 shadow-2xl"
          }`}
      >
        <div className="flex items-center justify-between border-b border-current/15 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-300 block">
              BULK CSV ONBOARDING
            </span>
            <h3 className="text-xl font-black mt-0.5">
              Import Users via CSV
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="vibe-btn-slate w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleImport} className="space-y-3 text-xs">
          <p className="opacity-80">
            Format: <code>Full Name, Email, Role, Reporting Manager, Location</code>
          </p>
          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-2xl bg-[#090D1A] border border-white/20 p-3.5 font-mono text-xs text-cyan-200 outline-none focus:border-amber-300"
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="vibe-btn-slate px-4 py-2 rounded-xl font-black cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="vibe-btn-purple px-5 py-2 rounded-xl font-black cursor-pointer"
            >
              📥 Import &amp; Send Invites
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MandatoryDeactivationModal({
  isOpen,
  targetUsers = [],
  actionType = "Deactivated",
  onClose,
  onConfirm,
  isLight = false,
}) {
  const [selectedReason, setSelectedReason] = useState("Inactivity");
  const [customNote, setCustomNote] = useState("");
  const [adminActor, setAdminActor] = useState("L&D Lead Admin");

  useEffect(() => {
    if (isOpen) {
      setSelectedReason("Inactivity");
      setCustomNote("");
    }
  }, [isOpen]);

  if (!isOpen || targetUsers.length === 0) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalReason =
      selectedReason === "Other" && customNote.trim()
        ? `Other: ${customNote.trim()}`
        : customNote.trim()
          ? `${selectedReason} (${customNote.trim()})`
          : selectedReason;

    onConfirm({
      users: targetUsers,
      newStatus: actionType,
      reason: finalReason,
      deactivatedBy: adminActor || "Admin",
      deactivatedOn: new Date().toISOString().split("T")[0],
    });
  };

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${isLight ? "bg-slate-900/45 backdrop-blur-xs" : "bg-black/80 backdrop-blur-md"
        }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-3xl p-6 space-y-5 border-2 ${isLight
          ? "bg-white border-rose-300 text-[#1C1917] shadow-2xl"
          : "metal-gloss-rose-kpi-live text-slate-100 border-rose-400/65"
          }`}
      >
        <div className={`flex items-start justify-between gap-3 border-b pb-3.5 ${isLight ? "border-[#E5DEC9]" : "border-white/15"}`}>
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${isLight ? "bg-rose-600 text-white" : "vibe-btn-rose"}`}>
              <UserX className="w-5 h-5" />
            </div>
            <div>
              <span className={`text-[10px] font-black uppercase tracking-widest block ${isLight ? "text-rose-700" : "text-rose-300"}`}>
                MANDATORY GOVERNANCE AUDIT
              </span>
              <h3 className={`text-lg font-black ${isLight ? "text-[#1C1917]" : "text-white"}`}>
                {actionType === "Suspended"
                  ? `Suspend ${targetUsers.length} Account(s)`
                  : `Deactivate ${targetUsers.length} Account(s)`}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`p-3 rounded-2xl border text-xs space-y-1 ${isLight ? "bg-[#FCF8EE] border-[#DECFA8]" : "bg-black/40 border-white/10"}`}>
          <span className={`text-[10px] font-black uppercase tracking-wider block ${isLight ? "text-[#787062]" : "text-slate-400"}`}>
            Target Account(s):
          </span>
          <div className="flex flex-wrap gap-1.5 pt-1 max-h-20 overflow-y-auto">
            {targetUsers.map((u) => (
              <span
                key={u.id}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${isLight ? "bg-white border border-[#DECFA8] text-[#1C1917]" : "bg-white/10 text-white"}`}
              >
                {u.name} ({u.role})
              </span>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className={`font-black uppercase tracking-wider block mb-2 ${isLight ? "text-amber-800" : "text-amber-300"}`}>
              1. Select Mandatory Reason *
            </label>
            <div className="grid grid-cols-1 gap-2">
              {DEACTIVATION_REASONS.map((r) => (
                <label
                  key={r.id}
                  onClick={() => setSelectedReason(r.id)}
                  className={`cursor-pointer p-3 rounded-2xl border flex items-center justify-between transition ${selectedReason === r.id
                    ? isLight
                      ? "bg-rose-50 border-rose-400 text-rose-950 shadow-2xs"
                      : "bg-rose-500/25 border-rose-300 text-white shadow-[0_0_15px_rgba(244,63,94,0.3)]"
                    : isLight
                      ? "bg-[#FCF8EE] border-[#DECFA8] text-[#1C1917] hover:border-rose-300"
                      : "bg-[#090D1A]/80 border-white/10 text-slate-300 hover:border-white/30"
                    }`}
                >
                  <span className="font-extrabold flex items-center gap-2.5">
                    <span>{r.icon}</span>
                    <span>{r.label}</span>
                  </span>
                  <input
                    type="radio"
                    name="deactReason"
                    checked={selectedReason === r.id}
                    onChange={() => setSelectedReason(r.id)}
                    className="accent-rose-600"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`font-bold block mb-1 ${isLight ? "text-[#44403C]" : "text-slate-300"}`}>
                Authorized By (Admin) *
              </label>
              <input
                type="text"
                required
                value={adminActor}
                onChange={(e) => setAdminActor(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 font-bold outline-none ${isLight
                  ? "bg-[#FCF8EE] border-[#DECFA8] text-[#1C1917] focus:border-amber-600"
                  : "bg-[#090D1A] border-white/20 text-white focus:border-amber-300"
                  }`}
              />
            </div>
            <div>
              <label className={`font-bold block mb-1 ${isLight ? "text-[#44403C]" : "text-slate-300"}`}>
                Audit Ticket / Notes (Optional)
              </label>
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="e.g., HR Offboarding #402..."
                className={`w-full rounded-xl border px-3 py-2 font-semibold outline-none ${isLight
                  ? "bg-[#FCF8EE] border-[#DECFA8] text-[#1C1917] placeholder-[#78716C] focus:border-amber-600"
                  : "bg-[#090D1A] border-white/20 text-white placeholder-slate-500 focus:border-amber-300"
                  }`}
              />
            </div>
          </div>

          <div className={`flex items-center justify-end gap-2.5 pt-2 border-t ${isLight ? "border-[#E5DEC9]" : "border-white/15"}`}>
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2.5 rounded-xl font-black cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2.5 rounded-xl font-black flex items-center gap-2 cursor-pointer ${isLight ? "bg-rose-600 hover:bg-rose-700 text-white shadow-sm" : "vibe-btn-rose"
                }`}
            >
              <Lock className="w-4 h-4" />
              <span>
                Confirm{" "}
                {actionType === "Suspended" ? "Suspension" : "Deactivation"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ReactivateConfirmationModal({ isOpen, user, onClose, onConfirm, isLight = false }) {
  const [note, setNote] = useState("Verified manager approval & restored access");

  if (!isOpen || !user) return null;

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${isLight ? "bg-slate-900/45 backdrop-blur-xs" : "bg-black/80 backdrop-blur-md"
        }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-3xl p-6 space-y-4 border-2 ${isLight
          ? "bg-white border-emerald-300 text-[#1C1917] shadow-2xl"
          : "metal-gloss-cyan-kpi-live text-slate-100 border-emerald-400/65"
          }`}
      >
        <div className={`flex items-center justify-between border-b pb-3 ${isLight ? "border-[#E5DEC9]" : "border-white/15"}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isLight ? "bg-emerald-600 text-white" : "vibe-btn-emerald"}`}>
              <Unlock className="w-5 h-5" />
            </div>
            <div>
              <span className={`text-[10px] font-black uppercase tracking-widest block ${isLight ? "text-emerald-700" : "text-emerald-300"}`}>
                ACCOUNT REACTIVATION
              </span>
              <h3 className={`text-lg font-black ${isLight ? "text-[#1C1917]" : "text-white"}`}>
                Reactivate {user.name}?
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className={`text-xs leading-relaxed ${isLight ? "text-[#44403C]" : "text-slate-200"}`}>
          Are you sure you want to restore <strong>{user.name}</strong> (
          {user.role}) to <strong>Active</strong> status? They will immediately
          regain login access.
        </p>

        <div className="text-xs">
          <label className={`font-bold block mb-1 ${isLight ? "text-emerald-800" : "text-emerald-200"}`}>
            Audit Note (Optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={`w-full rounded-xl border px-3 py-2 font-semibold outline-none ${isLight
              ? "bg-[#FCF8EE] border-[#DECFA8] text-[#1C1917] focus:border-emerald-600"
              : "bg-[#071412] border-emerald-300/40 text-white"
              }`}
          />
        </div>

        <div className={`flex justify-end gap-2.5 pt-2 border-t text-xs ${isLight ? "border-[#E5DEC9]" : "border-white/15"}`}>
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl font-black cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"}`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm([user], note);
              onClose();
            }}
            className={`px-5 py-2 rounded-xl font-black cursor-pointer ${isLight ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm" : "vibe-btn-emerald"
              }`}
          >
            ✓ Confirm Reactivation
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// RESET PASSWORD MODAL (ADMIN & MASTER ADMIN ONLY)
// ============================================================================
function ResetPasswordModal({ user, onClose, onSuccess, isLight }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (newPassword.trim().length < 4) {
      setErrorMsg("Password must be at least 4 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/users/${user.id}/reset-password`, {
        new_password: newPassword.trim(),
      });
      onSuccess?.(user);
      onClose();
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.detail || "Failed to reset password. Check permissions."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-3xl p-6 space-y-5 relative ${
          isLight
            ? "bg-white border-2 border-[#DECFA8] shadow-2xl text-[#1C1917]"
            : "bg-[#080C1C] border-2 border-amber-400/75 shadow-[0_0_50px_rgba(245,158,11,0.35)] text-white"
        }`}
      >
        <div className={`flex items-center justify-between border-b pb-3.5 ${isLight ? "border-[#E5DEC9]" : "border-white/15"}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isLight ? "bg-amber-600 text-white" : "vibe-btn-amber"}`}>
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <span className={`text-[10px] font-black uppercase tracking-widest block ${isLight ? "text-amber-700" : "text-amber-300"}`}>
                ADMIN &amp; MASTER ADMIN CONTROL
              </span>
              <h3 className={`text-lg font-black ${isLight ? "text-[#1C1917]" : "text-white"}`}>
                Reset Password
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`text-xs rounded-2xl p-3 border ${isLight ? "bg-[#FCF8EE] border-[#E5DEC9] text-[#44403C]" : "bg-[#0B1120] border-white/10 text-slate-200"}`}>
          Setting new login password for <strong>{user.name}</strong> ({user.email}).
        </div>

        {errorMsg && (
          <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label className={`font-bold block mb-1 ${isLight ? "text-[#44403C]" : "text-slate-200"}`}>
              New Password *
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password (min 4 chars)"
              className={`w-full rounded-xl border px-3 py-2 font-semibold outline-none ${
                isLight
                  ? "bg-[#FCF8EE] border-[#DECFA8] text-[#1C1917] focus:border-amber-600"
                  : "bg-[#070B18] border-white/20 text-white"
              }`}
            />
          </div>
          <div>
            <label className={`font-bold block mb-1 ${isLight ? "text-[#44403C]" : "text-slate-200"}`}>
              Confirm Password *
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className={`w-full rounded-xl border px-3 py-2 font-semibold outline-none ${
                isLight
                  ? "bg-[#FCF8EE] border-[#DECFA8] text-[#1C1917] focus:border-amber-600"
                  : "bg-[#070B18] border-white/20 text-white"
              }`}
            />
          </div>
        </div>

        <div className={`flex justify-end gap-2.5 pt-2 border-t text-xs ${isLight ? "border-[#E5DEC9]" : "border-white/15"}`}>
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl font-black cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"}`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`px-5 py-2 rounded-xl font-black cursor-pointer disabled:opacity-60 ${
              isLight
                ? "bg-gradient-to-b from-[#D97706] to-[#B45309] text-white shadow-sm"
                : "vibe-btn-amber"
            }`}
          >
            {saving ? "Resetting..." : "Confirm Reset Password"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// 5. MAIN COMPONENT: Users & Access (UserAccessControl.jsx)
// ============================================================================
export default function UserAccessControl() {
  const { isLight, toggleTheme: handleToggleTheme } = usePageTheme();

  const [dbUsers, setDbUsers] = useState([]);
  const [rolesLookup, setRolesLookup] = useState(DEFAULT_ROLE_NAMES);
  const [syncing, setSyncing] = useState(true);
  const [auditMap, setAuditMap] = useState({});

  const [alertBannerDismissed, setAlertBannerDismissed] = useState(false);
  const [headerOverflowOpen, setHeaderOverflowOpen] = useState(false);

  // Search, Filters & Saved Views
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [locationFilter, setLocationFilter] = useState("All Locations");
  const [accountStatusFilter, setAccountStatusFilter] = useState("All");
  const [activityFilter, setActivityFilter] = useState("Any");
  const [savedView, setSavedView] = useState("ALL");

  // KPI Card selection (none as default; deselects on outside click) & Filters
  const kpiGridRef = useRef(null);
  const [selectedKpiCard, setSelectedKpiCard] = useState(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (kpiGridRef.current && !kpiGridRef.current.contains(e.target)) {
        setSelectedKpiCard(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Row Menu, Drawer & Modals
  const [openMenuUserId, setOpenMenuUserId] = useState(null);
  const [drawerState, setDrawerState] = useState({
    userId: null,
    tab: "profile",
  });
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [importCsvModalOpen, setImportCsvModalOpen] = useState(false);
  const [deactModalState, setDeactModalState] = useState({
    isOpen: false,
    users: [],
    actionType: "Deactivated",
  });
  const [reactivateModalUser, setReactivateModalUser] = useState(null);
  const [resetPwdModalUser, setResetPwdModalUser] = useState(null);
  const [toast, setToast] = useState(null);

  const actorRoleId = Number(localStorage.getItem("role_id") || 0);
  const canResetPasswords = actorRoleId === 1 || actorRoleId === 2;

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3600);
  };

  const fetchUsersFromDB = useCallback(async () => {
    setSyncing(true);
    try {
      const [usersRes, rolesRes, streaksRes, certsRes, lbRes] = await Promise.all([
        api.get("/users", { params: { _t: Date.now() } }),
        api.get("/roles", { params: { _t: Date.now() } }).catch(() => ({ data: [] })),
        api.get("/streaks/admin", { params: { _t: Date.now() } }).catch(() => ({ data: [] })),
        api.get("/certificates/admin", { params: { _t: Date.now() } }).catch(() => ({ data: { certificates: [] } })),
        api.get("/analytics/leaderboards", { params: { _t: Date.now() } }).catch(() => ({ data: {} })),
      ]);

      const rolesArr = Array.isArray(rolesRes.data) ? rolesRes.data : [];
      const nextRoleLookup = { ...DEFAULT_ROLE_NAMES };
      rolesArr.forEach((r) => {
        if (r?.id && r?.role_name) nextRoleLookup[r.id] = r.role_name;
      });
      setRolesLookup(nextRoleLookup);

      const streakMap = new Map(
        (Array.isArray(streaksRes.data) ? streaksRes.data : []).map((s) => [
          Number(s.user_id),
          Number(s.current_streak || 0),
        ])
      );

      const certCountMap = new Map();
      (certsRes.data?.certificates || []).forEach((c) => {
        if (c?.status === "Issued" && c?.user_id) {
          const uid = Number(c.user_id);
          certCountMap.set(uid, (certCountMap.get(uid) || 0) + 1);
        }
      });

      const lbMap = new Map(
        (lbRes.data?.competitors || []).map((c) => [Number(c.id), c])
      );

      const list = Array.isArray(usersRes.data)
        ? usersRes.data
        : usersRes.data?.users || usersRes.data?.data || [];

      setDbUsers(
        list.map((u, idx) => {
          const uid = Number(u.user_id ?? u.id ?? idx + 1);
          const lb = lbMap.get(uid);
          const roleId = u.role_id ? Number(u.role_id) : undefined;
          const resolvedRole =
            u.role || (roleId ? nextRoleLookup[roleId] : null) || "Member";

          return {
            id: uid,
            user_id: uid,
            role_id: roleId,
            emp_id: u.emp_id || `EMP-${uid}`,
            name: u.full_name || u.name || u.username || u.email || `User #${uid}`,
            email: u.email || "",
            phone: u.phone && u.phone !== "N/A" ? u.phone : "",
            role: resolvedRole,
            reporting_manager:
              u.reporting_manager || u.manager_name || u.team_leader_name || "Self-managed",
            franchise:
              (u.city && u.city !== "N/A" ? u.city : null) ||
              (u.location && u.location !== "N/A" ? u.location : null) ||
              (u.franchise && u.franchise !== "N/A" ? u.franchise : null) ||
              "Unassigned",
            joined_date: u.date_of_joining || "",
            last_login: u.last_login ?? null,
            login_count_30d: Number(u.login_count_30d ?? 0),
            is_active: u.is_active !== undefined ? Boolean(u.is_active) : true,
            status_override: u.status || (u.is_active === false ? "Deactivated" : "Active"),
            access_expiry: u.access_expiry ?? null,
            reactivation_requested: Boolean(u.reactivation_requested),
            curos: Number(u.curos ?? lb?.curos ?? 0),
            streak_days: Number(streakMap.get(uid) ?? lb?.streak_days ?? 0),
            completion_pct: Number(lb?.completion_pct ?? 0),
            certificates: Number(certCountMap.get(uid) ?? 0),
            programs: lb?.program_name
              ? [{ name: lb.program_name, progress: Number(lb.completion_pct || 0) }]
              : [],
          };
        })
      );
    } catch (err) {
      console.error("Failed to fetch users from backend database:", err);
      setDbUsers([]);
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    fetchUsersFromDB();
    const handleAgentMutation = () => fetchUsersFromDB();
    window.addEventListener("saarthi:agent-mutated", handleAgentMutation);
    return () => window.removeEventListener("saarthi:agent-mutated", handleAgentMutation);
  }, [fetchUsersFromDB]);

  // Enrich Users
  const enrichedUsers = useMemo(() => {
    return dbUsers.map((u) => {
      const ov = auditMap[u.id] || {};
      const name = ov.name ?? u.name;
      const email = ov.email ?? u.email;
      const phone = ov.phone ?? u.phone ?? "";
      const role = ov.role ?? u.role;
      const reporting_manager = ov.reporting_manager ?? u.reporting_manager ?? "Self-managed";
      const franchise = ov.franchise ?? u.franchise ?? "Unassigned";
      const joined_date = ov.joined_date ?? u.joined_date ?? "";

      const isActive =
        ov.is_active !== undefined ? ov.is_active : Boolean(u.is_active);
      const lastLogin =
        ov.last_login !== undefined ? ov.last_login : u.last_login;
      const daysSinceLogin = computeDaysSince(lastLogin);
      const neverLoggedIn = !lastLogin;

      let accountStatus = "Active";
      if (!isActive) {
        const rawOverride =
          ov.status_override || u.status_override || "Deactivated";
        accountStatus =
          rawOverride === "Suspended" ? "Suspended" : "Deactivated";
      } else if (
        neverLoggedIn ||
        ov.status_override === "Invited" ||
        u.status_override === "Invited"
      ) {
        accountStatus = "Invited";
      }

      const isDormant30 =
        isActive && daysSinceLogin !== null && daysSinceLogin >= 30;
      const isDormant60 =
        isActive && daysSinceLogin !== null && daysSinceLogin >= 60;
      const isActiveRecently =
        isActive && daysSinceLogin !== null && daysSinceLogin < 30;

      const activityLabel = neverLoggedIn
        ? "Never Logged In"
        : isDormant60
          ? `Dormant (${daysSinceLogin}d)`
          : isDormant30
            ? `Dormant (${daysSinceLogin}d)`
            : `Active (${formatRelativeAgo(daysSinceLogin)})`;

      const accessExpiry =
        ov.access_expiry !== undefined ? ov.access_expiry : u.access_expiry;
      const daysUntilExpiry = computeDaysUntilExpiry(accessExpiry);
      const isExpiringSoon =
        daysUntilExpiry !== null &&
        daysUntilExpiry >= 0 &&
        daysUntilExpiry <= 14;

      const reactivationRequested =
        ov.reactivation_requested !== undefined
          ? ov.reactivation_requested
          : Boolean(u.reactivation_requested);

      const needsReview = isDormant30 || neverLoggedIn;

      return {
        ...u,
        name,
        email,
        phone,
        role,
        reporting_manager,
        franchise,
        joined_date,
        is_active: isActive,
        last_login: lastLogin,
        days_since_login: daysSinceLogin,
        never_logged_in: neverLoggedIn,
        account_status: accountStatus,
        activity_label: activityLabel,
        is_active_recently: isActiveRecently,
        is_dormant_30: isDormant30,
        is_dormant_60: isDormant60,
        needs_review: needsReview,
        deactivated_by: ov.deactivated_by ?? u.deactivated_by ?? null,
        deactivated_on: ov.deactivated_on ?? u.deactivated_on ?? null,
        deactivated_reason:
          ov.deactivated_reason ?? u.deactivated_reason ?? null,
        access_expiry: accessExpiry,
        days_until_expiry: daysUntilExpiry,
        is_expiring_soon: isExpiringSoon,
        reactivation_requested: reactivationRequested,
        status_history: ov.status_history || [],
      };
    }).sort(compareUsersForDirectory);
  }, [dbUsers, auditMap]);

  const summaryStats = useMemo(() => {
    const total = enrichedUsers.length;
    const learners = enrichedUsers.filter((u) => hasLearnerAccessUser(u)).length;
    const activeAccounts = enrichedUsers.filter(
      (u) => u.account_status === "Active"
    ).length;
    const needsReview = enrichedUsers.filter((u) => u.needs_review).length;
    const invited = enrichedUsers.filter(
      (u) => u.account_status === "Invited"
    ).length;
    const dormant30 = enrichedUsers.filter((u) => u.is_dormant_30).length;
    const dormant60 = enrichedUsers.filter((u) => u.is_dormant_60).length;
    const suspended = enrichedUsers.filter(
      (u) => u.account_status === "Suspended"
    ).length;
    const deactivated = enrichedUsers.filter(
      (u) => u.account_status === "Deactivated"
    ).length;
    const reactivationRequests = enrichedUsers.filter(
      (u) => u.reactivation_requested
    ).length;
    const activeRecently = enrichedUsers.filter(
      (u) => u.is_active_recently
    ).length;
    const totalLogins30d = enrichedUsers.reduce(
      (acc, u) => acc + (u.login_count_30d || 0),
      0
    );

    return {
      total,
      learners,
      activeAccounts,
      needsReview,
      invited,
      dormant30,
      dormant60,
      suspended,
      deactivated,
      reactivationRequests,
      activeRecently,
      totalLogins30d,
    };
  }, [enrichedUsers]);

  const distinctRoles = useMemo(
    () => Array.from(new Set(enrichedUsers.map((u) => u.role))),
    [enrichedUsers]
  );

  const distinctLocations = useMemo(() => {
    const seen = new Map();
    enrichedUsers.forEach((u) => {
      const trimmed = u.franchise?.trim();
      if (!trimmed || trimmed === "Unassigned") return;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) seen.set(key, trimmed);
    });
    return Array.from(seen.values());
  }, [enrichedUsers]);

  const handleApplySavedView = (viewKey) => {
    setSavedView(viewKey);
    setRoleFilter("All Roles");
    setLocationFilter("All Locations");
    setAccountStatusFilter("All");
    setActivityFilter("Any");
  };

  const handleClearAllFilters = () => {
    setSearchQuery("");
    setRoleFilter("All Roles");
    setLocationFilter("All Locations");
    setAccountStatusFilter("All");
    setActivityFilter("Any");
    setSavedView("ALL");
    setSelectedKpiCard(null);
  };

  const filteredUsers = useMemo(() => {
    return enrichedUsers.filter((u) => {
      if (savedView === "LEARNERS" && !hasLearnerAccessUser(u)) return false;
      if (savedView === "ACTIVE_ACCOUNTS" && u.account_status !== "Active")
        return false;
      if (savedView === "NEEDS_REVIEW" && !u.needs_review) return false;
      if (savedView === "DORMANT_30" && !u.is_dormant_30) return false;
      if (savedView === "INVITED" && u.account_status !== "Invited")
        return false;
      if (savedView === "SUSPENDED" && u.account_status !== "Suspended")
        return false;
      if (savedView === "REACTIVATION" && !u.reactivation_requested)
        return false;

      if (roleFilter === "Learner") {
        if (!hasLearnerAccessUser(u)) return false;
      } else if (roleFilter === "Learner Only") {
        if (!isPureLearnerUser(u)) return false;
      } else if (roleFilter !== "All Roles" && u.role !== roleFilter) {
        return false;
      }
      if (
        locationFilter !== "All Locations" &&
        !String(u.franchise || "")
          .trim()
          .toLowerCase()
          .startsWith(locationFilter.toLowerCase())
      )
        return false;
      if (
        accountStatusFilter !== "All" &&
        u.account_status !== accountStatusFilter
      )
        return false;

      if (activityFilter === "Active Recently" && !u.is_active_recently)
        return false;
      if (activityFilter === "Dormant 30d+" && !u.is_dormant_30) return false;
      if (activityFilter === "Never Logged In" && !u.never_logged_in)
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q) ||
          (hasLearnerAccessUser(u) && "learner".includes(q)) ||
          String(u.reporting_manager || "")
            .toLowerCase()
            .includes(q) ||
          String(u.franchise || "")
            .toLowerCase()
            .includes(q)
        );
      }

      return true;
    });
  }, [
    enrichedUsers,
    savedView,
    roleFilter,
    locationFilter,
    accountStatusFilter,
    activityFilter,
    searchQuery,
  ]);

  const resolveRoleIdByName = useCallback(
    (roleName) => {
      const target = String(roleName || "").trim().toLowerCase();
      const matchedEntry = Object.entries(rolesLookup).find(
        ([, rName]) => String(rName).trim().toLowerCase() === target
      );
      return matchedEntry ? Number(matchedEntry[0]) : 5;
    },
    [rolesLookup]
  );

  const handleSaveProfile = async (userId, updatedFields) => {
    const todayStr = new Date().toISOString().split("T")[0];
    try {
      await api.put(`/users/${userId}`, {
        full_name: updatedFields.name,
        email: updatedFields.email,
        city: updatedFields.franchise || null,
        reporting_manager:
          updatedFields.reporting_manager === "Self-managed"
            ? null
            : updatedFields.reporting_manager || null,
        role_id: resolveRoleIdByName(updatedFields.role),
        ...(updatedFields.joined_date
          ? { date_of_joining: updatedFields.joined_date }
          : {}),
      });
      await fetchUsersFromDB();
      showToast(`✓ Saved profile changes for ${updatedFields.name} to database!`);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to update user in backend database.";
      showToast(`⚠️ ${msg}`);
      return;
    }

    setAuditMap((prev) => {
      const prevEntry = prev[userId] || {};
      return {
        ...prev,
        [userId]: {
          ...prevEntry,
          status_history: [
            {
              id: `prof_${Date.now()}`,
              action: "Profile & Role Updated",
              actor: "Admin",
              date: todayStr,
              reason: `Role: ${updatedFields.role} • Location: ${updatedFields.franchise || "Unassigned"} • Mgr: ${updatedFields.reporting_manager || "Self-managed"}`,
            },
            ...(prevEntry.status_history || []),
          ],
        },
      };
    });
  };

  const handleInviteNewUser = async (newUserPayload) => {
    try {
      await api.post("/users", {
        full_name: newUserPayload.name,
        email: newUserPayload.email,
        city: newUserPayload.franchise || null,
        reporting_manager: newUserPayload.reporting_manager || null,
        role_id: resolveRoleIdByName(newUserPayload.role),
        password: newUserPayload.password || "Saarthi@1234",
      });
      await fetchUsersFromDB();
      showToast(`✉️ Created & invited ${newUserPayload.name} (${newUserPayload.email}) in database!`);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to create user in backend database.";
      showToast(`⚠️ ${msg}`);
    }
  };

  const handleImportCsvUsers = async (importedArray) => {
    let createdCount = 0;
    for (const item of importedArray) {
      if (!item.email) continue;
      try {
        await api.post("/users", {
          full_name: item.name,
          email: item.email,
          city: item.franchise || null,
          reporting_manager: item.reporting_manager || null,
          role_id: resolveRoleIdByName(item.role),
          password: "Saarthi@1234",
        });
        createdCount += 1;
      } catch {
        // Continue remaining valid CSV rows
      }
    }
    await fetchUsersFromDB();
    showToast(`📥 Imported ${createdCount} of ${importedArray.length} users into database!`);
  };

  const handleActivateUsers = async (
    targetList,
    customReason = "Admin Reactivation"
  ) => {
    const todayStr = new Date().toISOString().split("T")[0];
    try {
      await Promise.all(targetList.map((u) => api.put(`/users/${u.id}/activate`)));
      await fetchUsersFromDB();
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to activate account(s) in backend database.";
      showToast(`⚠️ ${msg}`);
      return;
    }

    setAuditMap((prev) => {
      const next = { ...prev };
      targetList.forEach((u) => {
        const prevEntry = next[u.id] || {};
        next[u.id] = {
          ...prevEntry,
          status_history: [
            {
              id: `act_${Date.now()}_${u.id}`,
              action: "Reactivated Account",
              actor: "Admin",
              date: todayStr,
              reason: customReason,
            },
            ...(prevEntry.status_history || []),
          ],
        };
      });
      return next;
    });

    showToast(`✓ Reactivated ${targetList.length} account(s) in database!`);
  };

  const handleConfirmDeactivation = async ({
    users,
    newStatus,
    reason,
    deactivatedBy,
    deactivatedOn,
  }) => {
    try {
      await Promise.all(users.map((u) => api.put(`/users/${u.id}/deactivate`)));
      await fetchUsersFromDB();
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to deactivate user(s) in backend database.";
      showToast(`⚠️ ${msg}`);
      return;
    }

    setAuditMap((prev) => {
      const next = { ...prev };
      users.forEach((u) => {
        const prevEntry = next[u.id] || {};
        next[u.id] = {
          ...prevEntry,
          status_override: newStatus,
          deactivated_by: deactivatedBy,
          deactivated_on: deactivatedOn,
          deactivated_reason: reason,
          status_history: [
            {
              id: `deact_${Date.now()}_${u.id}`,
              action:
                newStatus === "Suspended"
                  ? "Suspended Account"
                  : "Deactivated Account",
              actor: deactivatedBy,
              date: deactivatedOn,
              reason,
            },
            ...(prevEntry.status_history || []),
          ],
        };
      });
      return next;
    });

    setDeactModalState({
      isOpen: false,
      users: [],
      actionType: "Deactivated",
    });
    showToast(
      `🛡️ ${newStatus} ${users.length} account(s) in database • Reason: "${reason}"`
    );
  };

  const handleUpdateExpiry = (userId, newExpiryDate) => {
    const todayStr = new Date().toISOString().split("T")[0];
    setAuditMap((prev) => {
      const prevEntry = prev[userId] || {};
      return {
        ...prev,
        [userId]: {
          ...prevEntry,
          access_expiry: newExpiryDate,
          status_history: [
            {
              id: `exp_${Date.now()}`,
              action: newExpiryDate
                ? `Access Expiry Set to ${newExpiryDate}`
                : "Set to Permanent Access",
              actor: "L&D Lead Admin",
              date: todayStr,
              reason: "Temporary/Intern lifecycle governance update",
            },
            ...(prevEntry.status_history || []),
          ],
        },
      };
    });
    showToast(
      newExpiryDate
        ? `⏳ Set access expiry to ${newExpiryDate}`
        : "✓ Set account to Permanent Access"
    );
  };

  const handleExportAuditCSV = (targetArray = enrichedUsers) => {
    const headers = [
      "ID,Name,Email,Phone,Role,Reporting Manager,Location,Account Status,Activity,Last Login,30d Logins,Access Expiry,Deactivated By,Deactivated On,Reason,Curos,Risk Score",
    ];
    const rows = targetArray.map(
      (u) =>
        `${u.id},"${u.name}","${u.email}","${u.phone}","${u.role}","${u.reporting_manager
        }","${u.franchise}","${u.account_status}","${u.activity_label}","${u.last_login || "Never"
        }",${u.login_count_30d},"${u.access_expiry || "Permanent"}","${u.deactivated_by || "-"
        }","${u.deactivated_on || "-"}","${u.deactivated_reason || "-"}",${u.curos ?? 0
        },${u.risk_score ?? 0}%`
    );
    const blob = new Blob(["\uFEFF" + [...headers, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Saarthi_Users_And_Access_Audit_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`📊 Exported ${targetArray.length} user records to CSV!`);
  };

  const inspectedDrawerUser = useMemo(
    () => enrichedUsers.find((u) => u.id === drawerState.userId) || null,
    [enrichedUsers, drawerState.userId]
  );

  return (
    <MainLayout dark={!isLight} mainClassName={isLight ? "!bg-[#F7EFE0]" : ""}>
      <div
        onClick={() => {
          setOpenMenuUserId(null);
          setHeaderOverflowOpen(false);
        }}
        className={`-m-4 sm:-m-6 p-5 sm:p-7 min-h-screen font-sans space-y-6 overflow-x-hidden transition-colors duration-300 ${isLight
          ? "bg-[#F7EFE0] text-[#1C1917] selection:bg-amber-200 selection:text-amber-950"
          : "bg-[#060913] text-slate-100 selection:bg-cyan-400 selection:text-slate-950"
          }`}
      >
        {/* ===================================================================
            CALM STATIC DESIGN ARCHITECTURE (Notification-Tab Simplicity):
            - Warm alabaster light theme with static pastel base tabs
            - ONLY the floating 3D AI model retains continuous live motion
        =================================================================== */}
        <style>{`
          @keyframes aiFreeFloat3D {
            0%, 100% {
              transform: translate3d(0px, 0px, 0) rotate(-1.2deg) scale(1);
            }
            50% {
              transform: translate3d(0px, -10px, 0) rotate(1.5deg) scale(1.03);
            }
          }
          @keyframes aiFloorShadowPulse {
            0%, 100% { transform: scaleX(1); opacity: 0.45; }
            50% { transform: scaleX(0.72); opacity: 0.2; }
          }
          .animate-ai-free-float {
            animation: aiFreeFloat3D 3.2s ease-in-out infinite;
            will-change: transform;
          }
          .animate-ai-shadow {
            animation: aiFloorShadowPulse 3.2s ease-in-out infinite;
          }

          /* Notification-Tab-Matched Glass Buttons for Light Theme */
          .glass-btn-mail {
            background: linear-gradient(135deg, rgba(16, 185, 129, 0.88), rgba(13, 148, 136, 0.92));
            border: 1px solid rgba(255, 255, 255, 0.45);
            color: #ffffff;
            box-shadow: 0 4px 14px rgba(16, 185, 129, 0.22);
            transition: all 0.2s ease;
          }
          .glass-btn-mail:hover {
            background: linear-gradient(135deg, rgba(5, 150, 105, 0.96), rgba(15, 118, 110, 0.98));
            transform: translateY(-1px);
          }
          .glass-btn-blue {
            background: linear-gradient(135deg, rgba(56, 189, 248, 0.92), rgba(14, 165, 233, 0.95));
            border: 1px solid rgba(255, 255, 255, 0.55);
            color: #ffffff;
            box-shadow: 0 4px 14px rgba(14, 165, 233, 0.24);
            transition: all 0.2s ease;
          }
          .glass-btn-blue:hover {
            background: linear-gradient(135deg, rgba(14, 165, 233, 0.98), rgba(2, 132, 199, 1));
            transform: translateY(-1px);
          }

          /* Static Dark Mode Chassis & Cards (Zero live color shifting) */
          .ai-unified-main-tab-light,
          .ai-main-tab-dark-border {
            position: relative;
            isolation: isolate;
            overflow: hidden;
            background: linear-gradient(135deg, #0E0D1F 0%, #0A0B17 55%, #06060E 100%) !important;
            border: 2px solid rgba(245, 196, 81, 0.72) !important;
            box-shadow: 0 20px 44px rgba(0, 0, 0, 0.85) !important;
          }
          .ai-inner-glass-strip,
          .ai-middle-tab-light-border {
            position: relative;
            z-index: 10;
            background: rgba(14, 16, 32, 0.72) !important;
            border: 1.5px solid rgba(148, 163, 184, 0.35) !important;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45) !important;
          }
          .mini-kpi-live-amber {
            background: linear-gradient(135deg, #2D1D0C 0%, #1F150B 100%) !important;
            border: 1.5px solid rgba(251, 191, 36, 0.75) !important;
          }
          .mini-kpi-live-rose {
            background: linear-gradient(135deg, #331021 0%, #1D0A13 100%) !important;
            border: 1.5px solid rgba(251, 113, 133, 0.75) !important;
          }
          .mini-kpi-live-purple {
            background: linear-gradient(135deg, #241445 0%, #150C28 100%) !important;
            border: 1.5px solid rgba(192, 132, 252, 0.75) !important;
          }
          .normal-dark-table-shell {
            background: #070B14;
            border: 2px solid rgba(56, 189, 248, 0.55);
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.82);
          }
          .normal-dark-directory-section {
            background: #080D1A;
            border: 1.5px solid rgba(56, 189, 248, 0.42);
            box-shadow: 0 14px 34px rgba(0, 0, 0, 0.75);
          }

          /* Static Dark Mode User Row Tabs */
          .live-user-tab-cyan    { background: #0C2136; border: 1.5px solid rgba(56, 189, 248, 0.6); }
          .live-user-tab-amber   { background: #261A0E; border: 1.5px solid rgba(251, 191, 36, 0.6); }
          .live-user-tab-purple  { background: #1E1334; border: 1.5px solid rgba(192, 132, 252, 0.6); }
          .live-user-tab-emerald { background: #0B2520; border: 1.5px solid rgba(52, 211, 153, 0.6); }
          .live-user-tab-rose    { background: #2A101E; border: 1.5px solid rgba(251, 113, 133, 0.6); }

          .kpi-ambient-stage {
            position: relative;
            border-radius: 1.75rem;
            padding: 14px;
            background: #080812;
            border: 1.5px solid rgba(212, 175, 55, 0.35);
          }
          .dense-gold-kpi {
            position: relative;
            z-index: 10;
            overflow: hidden;
            border-radius: 1.25rem;
            border: 2px solid rgba(245, 196, 81, 0.6);
            transition: transform 0.2s ease, border-color 0.2s ease;
          }
          .dense-gold-kpi:hover { transform: translateY(-2px); border-color: #FDE047; }
          .dense-gold-kpi.is-active { box-shadow: 0 0 0 2px #FACC15; }
          .dense-gold-kpi-purple { background: linear-gradient(135deg, #2B244B 0%, #15142C 100%); }
          .dense-gold-kpi-cyan   { background: linear-gradient(135deg, #1B2F45 0%, #0E1728 100%); }
          .dense-gold-kpi-amber  { background: linear-gradient(135deg, #3A2C22 0%, #17141F 100%); }
          .dense-gold-kpi-rose   { background: linear-gradient(135deg, #3D1F31 0%, #17101E 100%); }

          .metal-gloss-amber-kpi-live {
            background: #2D1F12;
            border: 1.5px solid rgba(253, 224, 71, 0.55);
          }
          .metal-gloss-rose-kpi-live {
            background: #331624;
            border: 1.5px solid rgba(253, 164, 175, 0.55);
          }

          /* Crisp Static Buttons (Dark Mode) */
          .vibe-btn-cyan {
            background: rgba(14, 116, 144, 0.45);
            border: 1.5px solid rgba(56, 189, 248, 0.78);
            color: #E0F2FE;
            transition: all 0.2s ease;
          }
          .vibe-btn-cyan:hover { background: rgba(6, 182, 212, 0.6); color: #FFFFFF; }
          .vibe-btn-amber {
            background: rgba(180, 83, 9, 0.48);
            border: 1.5px solid rgba(251, 191, 36, 0.85);
            color: #FEF08A;
            transition: all 0.2s ease;
          }
          .vibe-btn-amber:hover { background: rgba(217, 119, 6, 0.65); color: #FFFFFF; }
          .vibe-btn-purple {
            background: rgba(109, 40, 217, 0.48);
            border: 1.5px solid rgba(192, 132, 252, 0.85);
            color: #F3E8FF;
            transition: all 0.2s ease;
          }
          .vibe-btn-purple:hover { background: rgba(126, 34, 206, 0.65); color: #FFFFFF; }
          .vibe-btn-emerald {
            background: rgba(5, 150, 105, 0.48);
            border: 1.5px solid rgba(52, 211, 153, 0.85);
            color: #D1FAE5;
            transition: all 0.2s ease;
          }
          .vibe-btn-emerald:hover { background: rgba(16, 185, 129, 0.65); color: #FFFFFF; }
          .vibe-btn-rose {
            background: rgba(190, 18, 60, 0.48);
            border: 1.5px solid rgba(251, 113, 133, 0.85);
            color: #FFE4E6;
            transition: all 0.2s ease;
          }
          .vibe-btn-rose:hover { background: rgba(225, 29, 72, 0.65); color: #FFFFFF; }
          .vibe-btn-slate {
            background: rgba(30, 41, 59, 0.85);
            border: 1.5px solid rgba(148, 163, 184, 0.6);
            color: #E2E8F0;
            transition: all 0.2s ease;
          }
          .vibe-btn-slate:hover { border-color: rgba(251, 191, 36, 0.8); color: #FEF08A; }

          /* Modal Sub-Tab Borders (Dark Mode) */
          .modal-tab-border-cyan { background: #0B1120; border: 1.5px solid rgba(34, 211, 238, 0.75); }
          .modal-tab-border-amber { background: #0B1120; border: 1.5px solid rgba(251, 191, 36, 0.75); }
          .modal-tab-border-purple { background: #0B1120; border: 1.5px solid rgba(192, 132, 252, 0.75); }
          .modal-tab-border-emerald { background: #0B1120; border: 1.5px solid rgba(52, 211, 153, 0.75); }
          .modal-tab-border-rose { background: #0B1120; border: 1.5px solid rgba(251, 113, 133, 0.75); }

          /* Architectural Cream & Mineral Gradient Light Theme Tokens */
          .cream-gloss-surface {
            background: #FFFFFF;
            border: 1.5px solid #DECFA8;
            color: #1C1917;
            box-shadow: 0 10px 28px rgba(120, 82, 24, 0.08);
          }
          .cream-hero-sunrise {
            background: #FFFFFF;
            border: 1.5px solid #DECFA8;
            color: #1C1917;
            box-shadow: 0 10px 28px rgba(120, 82, 24, 0.08);
          }
          .cream-dark-btn {
            background: #FCF8EE;
            border: 1px solid #DECFA8;
            color: #334155;
            transition: all 0.2s ease;
          }
          .cream-dark-btn:hover { background: #FFFFFF; border-color: #B45309; color: #1C1917; }
          .cream-pill-gold { background: linear-gradient(180deg, #D97706 0%, #B45309 100%); border: 1px solid #92400E; color: #FFFFFF; }
          .cream-pill-emerald { background: #ECFDF5; border: 1px solid #A7F3D0; color: #065F46; }
          .cream-graph-canvas { background: #FCF8EE; border: 2px solid #B89352; color: #1C1917; }
          .cream-inner-pod-emerald { background: linear-gradient(145deg, #ECFDF5 0%, #D1FAE5 100%); border: 1.5px solid #6EE7B7; color: #064E3B; }
          .cream-inner-pod-amber { background: linear-gradient(145deg, #FFFBEB 0%, #FDE68A 100%); border: 1.5px solid #F59E0B; color: #78350F; }
          .cream-inner-pod-cyan { background: linear-gradient(145deg, #F0F9FF 0%, #BAE6FD 100%); border: 1.5px solid #38BDF8; color: #0C4A6E; }
          .cream-inner-pod-purple { background: linear-gradient(145deg, #F5F3FF 0%, #DDD6FE 100%); border: 1.5px solid #A78BFA; color: #3B0764; }
          .cream-inner-pod-rose { background: linear-gradient(145deg, #FFF1F2 0%, #FECDD3 100%); border: 1.5px solid #FB7185; color: #881337; }
          /* Crisp white cardstock + thick textured darker border for AI Report Box */
          .cream-ai-light-shell {
            background-color: #FFFFFF;
            background-image:
              repeating-linear-gradient(
                135deg,
                rgba(180, 140, 72, 0.022) 0px,
                rgba(180, 140, 72, 0.022) 1px,
                transparent 1px,
                transparent 8px
              ),
              repeating-linear-gradient(
                45deg,
                rgba(202, 165, 96, 0.018) 0px,
                rgba(202, 165, 96, 0.018) 1px,
                transparent 1px,
                transparent 8px
              ),
              linear-gradient(135deg, #FFFFFF 0%, #FFFFFF 100%);
            border: 3px solid #9A7430;
            color: #1C1917;
            box-shadow:
              0 14px 34px rgba(120, 82, 24, 0.13),
              inset 0 2px 0 rgba(255, 255, 255, 0.98),
              inset 0 -2px 0 rgba(154, 116, 48, 0.18);
          }
          .cream-ai-pod-cyan { background: linear-gradient(145deg, #FAFDFF 0%, #EFF8FF 100%); border: 2px solid #0284C7; color: #0C4A6E; }
          .cream-ai-pod-amber { background: linear-gradient(145deg, #FFFEFA 0%, #FEF8E6 100%); border: 2px solid #D97706; color: #78350F; }
          .cream-ai-pod-rose { background: linear-gradient(145deg, #FFFCFD 0%, #FFF2F5 100%); border: 2px solid #E11D48; color: #881337; }
          .cream-ai-pod-purple { background: linear-gradient(145deg, #FDFCFF 0%, #F6F3FF 100%); border: 2px solid #7C3AED; color: #3B0764; }
          .cream-ai-pod-emerald { background: linear-gradient(145deg, #FAFFFD 0%, #EFFDF6 100%); border: 2px solid #059669; color: #064E3B; }
          .cream-user-tab-purple,
          .cream-user-tab-cyan,
          .cream-user-tab-amber,
          .cream-user-tab-emerald,
          .cream-user-tab-rose {
            transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
          }
          .cream-user-tab-purple:hover,
          .cream-user-tab-cyan:hover,
          .cream-user-tab-amber:hover,
          .cream-user-tab-emerald:hover,
          .cream-user-tab-rose:hover {
            transform: translateY(-2px);
          }
          .cream-user-tab-purple { background: linear-gradient(135deg, #F8F6FF 0%, #EDE9FE 100%); border: 1.5px solid #A78BFA; color: #1C1917; box-shadow: 0 3px 10px rgba(109, 40, 217, 0.08); }
          .cream-user-tab-purple:hover { border-color: #7C3AED; box-shadow: 0 8px 20px rgba(109, 40, 217, 0.16); }
          .cream-user-tab-cyan   { background: linear-gradient(135deg, #F2FAFF 0%, #E0F2FE 100%); border: 1.5px solid #38BDF8; color: #1C1917; box-shadow: 0 3px 10px rgba(2, 132, 199, 0.08); }
          .cream-user-tab-cyan:hover { border-color: #0284C7; box-shadow: 0 8px 20px rgba(2, 132, 199, 0.16); }
          .cream-user-tab-amber  { background: linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%); border: 1.5px solid #F59E0B; color: #1C1917; box-shadow: 0 3px 10px rgba(217, 119, 6, 0.09); }
          .cream-user-tab-amber:hover { border-color: #B45309; box-shadow: 0 8px 20px rgba(217, 119, 6, 0.18); }
          .cream-user-tab-emerald{ background: linear-gradient(135deg, #F0FDF7 0%, #D1FAE5 100%); border: 1.5px solid #34D399; color: #1C1917; box-shadow: 0 3px 10px rgba(5, 150, 105, 0.08); }
          .cream-user-tab-emerald:hover { border-color: #059669; box-shadow: 0 8px 20px rgba(5, 150, 105, 0.16); }
          .cream-user-tab-rose   { background: linear-gradient(135deg, #FFF5F7 0%, #FFE4E6 100%); border: 1.5px solid #FB7185; color: #1C1917; box-shadow: 0 3px 10px rgba(225, 29, 72, 0.08); }
          .cream-user-tab-rose:hover { border-color: #E11D48; box-shadow: 0 8px 20px rgba(225, 29, 72, 0.16); }
        `}</style>

        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl flex items-center gap-3 text-xs font-extrabold border shadow-xl ${isLight
              ? "bg-white border-[#E2E8F0] text-[#0F172A]"
              : "bg-[#141628] border-amber-400/60 text-amber-300"
              }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>{toast}</span>
          </div>
        )}

        {/* ===================================================================
            ZONE 1: UNIFIED HEADER (IDENTICAL LAYOUT IN LIGHT & DARK)
        =================================================================== */}
        <header
          className={`rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 relative overflow-visible ${isLight ? "cream-hero-sunrise" : "normal-dark-directory-section"
            }`}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${isLight
                ? "bg-gradient-to-br from-[#0284C7] to-[#0369A1] text-white border border-[#7DD3FC] shadow-sm"
                : "vibe-btn-cyan"
                }`}
            >
              <UserCog className="w-6 h-6" />
            </div>
            <div>
              <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${isLight ? "text-[#1C1917]" : ""}`}>
                Users &amp; Access
              </h1>
              <p className={`text-xs sm:text-sm font-medium mt-0.5 ${isLight ? "text-[#57534E]" : "opacity-80"}`}>
                Manage user profiles, roles, account status, and access lifecycles.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 ml-auto relative z-20">
            <button
              type="button"
              onClick={() => setImportCsvModalOpen(true)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"
                }`}
            >
              <Upload className={`w-3.5 h-3.5 ${isLight ? "text-[#44403C]" : ""}`} />
              <span>Import CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setInviteModalOpen(true)}
              className={`px-5 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${isLight
                ? "bg-gradient-to-b from-[#D97706] to-[#B45309] hover:brightness-110 text-white border border-[#92400E] shadow-sm"
                : "vibe-btn-amber"
                }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Invite User</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setHeaderOverflowOpen((prev) => !prev);
                }}
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"
                  }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>More</span>
              </button>

              {headerOverflowOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute right-0 mt-2 w-56 rounded-2xl border shadow-2xl py-2 z-50 text-xs ${isLight
                    ? "bg-[#FFFDF9] border-[#DFD3BC] text-[#1C1917]"
                    : "bg-[#0B1120] border-2 border-cyan-400/60 text-white"
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderOverflowOpen(false);
                      handleExportAuditCSV(enrichedUsers);
                    }}
                    className={`w-full px-4 py-2.5 flex items-center gap-2.5 font-bold cursor-pointer ${isLight ? "hover:bg-[#F9F5EB]" : "hover:bg-white/10"}`}
                  >
                    <FileDown className={`w-4 h-4 ${isLight ? "text-amber-700" : "text-amber-300"}`} />
                    <span>Export Audit CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderOverflowOpen(false);
                      fetchUsersFromDB();
                      showToast("Synced live workforce directory with DB.");
                    }}
                    className={`w-full px-4 py-2.5 flex items-center gap-2.5 font-bold cursor-pointer ${isLight ? "hover:bg-[#F9F5EB]" : "hover:bg-white/10"}`}
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${isLight ? "text-sky-700" : "text-cyan-300"} ${syncing ? "animate-spin" : ""}`}
                    />
                    <span>Sync DB</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ===================================================================
            ZONE 2: 4 KPI SUMMARY CARDS (DIRECT ON CANVAS IN LIGHT MODE)
        =================================================================== */}
        <section className={isLight ? "relative" : "kpi-ambient-stage"}>
          <div
            ref={kpiGridRef}
            className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {[
              {
                id: "ALL",
                label: "TOTAL USERS",
                value: summaryStats.total ?? 23,
                subtitle: "Everyone in the system",
                lightCard: "cream-inner-pod-purple",
                lightSelectedBorder:
                  "!border-[#6D28D9] ring-4 ring-[#8B5CF6]/25 shadow-[0_12px_28px_rgba(109,40,217,0.22)] -translate-y-0.5",
                lightIconBox: "bg-[#6D28D9] border border-[#A78BFA] text-white shadow-xs",
                lightLabelCls: "text-[#4C1D95]",
                themeCls: "dense-gold-kpi-purple",
                labelCls: "text-purple-200/90",
                numCls: isLight ? "text-[#1E1B4B]" : "text-white",
                iconBox: "bg-white/10 border border-white/20 text-purple-200",
                icon: <UsersRound className="w-5 h-5 stroke-[2.1]" />,
              },
              {
                id: "ACTIVE_ACCOUNTS",
                label: "ACTIVE ACCOUNTS",
                value: summaryStats.activeAccounts ?? 20,
                subtitle: "Can currently log in",
                lightCard: "cream-inner-pod-cyan",
                lightSelectedBorder:
                  "!border-[#0284C7] ring-4 ring-[#0EA5E9]/25 shadow-[0_12px_28px_rgba(2,132,199,0.22)] -translate-y-0.5",
                lightIconBox: "bg-[#0369A1] border border-[#38BDF8] text-white shadow-xs",
                lightLabelCls: "text-[#0C4A6E]",
                themeCls: "dense-gold-kpi-cyan",
                labelCls: "text-cyan-200/90",
                numCls: isLight ? "text-[#082F49]" : "text-cyan-300",
                iconBox: "bg-white/10 border border-white/20 text-cyan-200",
                icon: <BadgeCheck className="w-5 h-5 stroke-[2.1]" />,
              },
              {
                id: "NEEDS_REVIEW",
                label: "NEEDS REVIEW",
                value: summaryStats.needsReview ?? 14,
                subtitle: "Dormant 30d+ OR Never Logged In",
                lightCard: "cream-inner-pod-amber",
                lightSelectedBorder:
                  "!border-[#B45309] ring-4 ring-[#F59E0B]/25 shadow-[0_12px_28px_rgba(180,83,9,0.22)] -translate-y-0.5",
                lightIconBox: "bg-[#B45309] border border-[#F59E0B] text-white shadow-xs",
                lightLabelCls: "text-[#78350F]",
                themeCls: "dense-gold-kpi-amber",
                labelCls: "text-amber-200/90",
                numCls: isLight ? "text-[#451A03]" : "text-amber-300",
                iconBox: "bg-white/10 border border-white/20 text-amber-200",
                icon: <Hourglass className="w-5 h-5 stroke-[2.1]" />,
              },
              {
                id: "INVITED",
                label: "PENDING / INVITED",
                value: summaryStats.invited ?? 2,
                subtitle: "Invitation sent, not yet accepted",
                lightCard: "cream-inner-pod-rose",
                lightSelectedBorder:
                  "!border-[#BE123C] ring-4 ring-[#F43F5E]/25 shadow-[0_12px_28px_rgba(190,18,60,0.22)] -translate-y-0.5",
                lightIconBox: "bg-[#BE123C] border border-[#FB7185] text-white shadow-xs",
                lightLabelCls: "text-[#881337]",
                themeCls: "dense-gold-kpi-rose",
                labelCls: "text-rose-200/90",
                numCls: isLight ? "text-[#4C0519]" : "text-rose-300",
                iconBox: "bg-white/10 border border-white/20 text-rose-200",
                icon: <Send className="w-5 h-5 stroke-[2.1]" />,
              },
            ].map((card) => {
              const isSelected = selectedKpiCard === card.id;
              return (
                <div
                  key={card.id}
                  onClick={() => {
                    if (isSelected) {
                      setSelectedKpiCard(null);
                      handleApplySavedView("ALL");
                    } else {
                      setSelectedKpiCard(card.id);
                      handleApplySavedView(card.id);
                    }
                  }}
                  className={`${isLight
                    ? `${card.lightCard} rounded-[1.25rem] border-2 shadow-[0_6px_18px_rgba(120,82,24,0.08)] transition-all duration-200 hover:-translate-y-0.5`
                    : `dense-gold-kpi ${card.themeCls}`
                    } ${isSelected
                      ? isLight
                        ? card.lightSelectedBorder
                        : "is-active !border-amber-300 ring-2 ring-amber-400/50 -translate-y-0.5"
                      : ""
                    } cursor-pointer group px-5 py-4 flex flex-col justify-between space-y-3 select-none`}
                >
                  {/* Top Row: Label, Big Number & Unique Icon Capsule */}
                  <div className="flex items-start justify-between gap-3 relative z-10">
                    <div>
                      <span
                        className={`text-[11px] font-black uppercase tracking-[0.14em] block ${isLight ? card.lightLabelCls : card.labelCls
                          }`}
                      >
                        {card.label}
                      </span>
                      <span
                        className={`text-4xl sm:text-[42px] font-black font-mono leading-none mt-2 block ${card.numCls}`}
                      >
                        {card.value}
                      </span>
                    </div>

                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${isLight ? card.lightIconBox : card.iconBox
                        }`}
                    >
                      {card.icon}
                    </div>
                  </div>

                  {/* Bottom Row: Balanced Subtitle & Active Indicator (no horizontal line) */}
                  <div className="flex items-center justify-between gap-2 relative z-10 pt-0.5">
                    <span
                      className={`text-[12.5px] font-semibold leading-snug ${isLight ? "text-[#44403C]" : "text-slate-200"
                        }`}
                    >
                      {card.subtitle}
                    </span>
                    {isSelected && (
                      <span
                        className={`text-[10.5px] font-black whitespace-nowrap shrink-0 ${isLight ? card.lightLabelCls : "text-amber-300"
                          }`}
                      >
                        • Selected
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ===================================================================
            AI REPORT BOX WITH BOTTOM-RIGHT AVATAR & 50/50 SPLIT CHAT ON CLICK
            (Matches Sketch 1 `Screenshot 105` & Sketch 2 `Screenshot 106`)
        =================================================================== */}
        <AiWorkforceAnalystSection
          summaryStats={summaryStats}
          enrichedUsers={enrichedUsers}
          onApplySavedView={(viewKey) => handleApplySavedView(viewKey)}
          onSendBulkReminder={() =>
            showToast(
              `✉️ Dispatched login reminder nudge to all ${summaryStats.needsReview} accounts needing review!`
            )
          }
          onRefreshUsers={fetchUsersFromDB}
          onToast={showToast}
          isLight={isLight}
        />

        {/* ===================================================================
            ZONE 3: CONDITIONAL ALERT BANNER
        =================================================================== */}
        {summaryStats.needsReview > 0 && !alertBannerDismissed && (
          <section className={`rounded-3xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 ${isLight ? "cream-inner-pod-amber" : "metal-gloss-amber-kpi-live"}`}>
            <div className="flex items-center gap-3 relative z-10">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isLight ? "bg-[#FDECB8] text-[#B45309] border border-[#F3CF7A]" : "vibe-btn-amber"}`}>
                <BellRing className="w-4 h-4" />
              </div>
              <p className={`text-xs sm:text-sm font-bold ${isLight ? "text-amber-950" : "text-white"}`}>
                <strong>
                  {summaryStats.needsReview} active/invited accounts
                </strong>{" "}
                have not logged in for 30+ days ({summaryStats.dormant30}{" "}
                dormant, {summaryStats.invited} never logged in). Review them
                before changing access.
              </p>
            </div>

            <div className="flex items-center gap-2 relative z-10">
              <button
                type="button"
                onClick={() => handleApplySavedView("NEEDS_REVIEW")}
                className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${isLight ? "bg-amber-600 hover:bg-amber-700 text-white" : "vibe-btn-amber"}`}
              >
                Review Accounts
              </button>
              <button
                type="button"
                onClick={() => setAlertBannerDismissed(true)}
                className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* ===================================================================
            ZONE 4: SEARCH, FILTERS & SAVED VIEWS (3 STACKED ROWS)
        =================================================================== */}
        <section
          className={`rounded-3xl p-5 space-y-4 relative overflow-hidden ${isLight ? "cream-gloss-surface" : "normal-dark-directory-section"
            }`}
        >
          {/* Row A — Search Bar */}
          <div className="relative z-10">
            <Search className={`w-4 h-4 absolute left-4 top-3.5 ${isLight ? "text-[#8C8377]" : "text-slate-400"}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, manager, or location…"
              className={`w-full rounded-2xl border pl-11 pr-4 py-3 text-xs font-bold outline-none transition ${isLight
                ? "bg-[#F9F5EB] border-[#D8CEB8] text-[#1C1917] placeholder-[#8C8377] focus:border-sky-500"
                : "bg-[#0D1326] border-slate-400/35 text-white placeholder-slate-400 focus:border-cyan-400"
                }`}
            />
          </div>

          {/* Row B — Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2.5 relative z-10">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className={`rounded-2xl px-3.5 py-2.5 text-xs font-black outline-none cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"
                }`}
            >
              <option value="All Roles" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Role: All Roles ({enrichedUsers.length})
              </option>
              <option value="Learner" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Role: Learner ({summaryStats.learners})
              </option>
              <option value="Learner Only" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Role: Learner Only
              </option>
              {distinctRoles
                .filter((r) => String(r).toLowerCase() !== "franchise employee")
                .map((r) => (
                  <option key={r} value={r} className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                    Role: {r}
                  </option>
                ))}
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className={`rounded-2xl px-3.5 py-2.5 text-xs font-black outline-none cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"
                }`}
            >
              <option value="All Locations" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Location: All Franchises
              </option>
              {distinctLocations.map((loc) => (
                <option
                  key={loc}
                  value={loc}
                  className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}
                >
                  Location: {formatDisplayName(loc)}
                </option>
              ))}
            </select>

            <select
              value={accountStatusFilter}
              onChange={(e) => setAccountStatusFilter(e.target.value)}
              className={`rounded-2xl px-3.5 py-2.5 text-xs font-black outline-none cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"
                }`}
            >
              <option value="All" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Account Status: All
              </option>
              <option value="Active" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Active
              </option>
              <option value="Suspended" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Suspended
              </option>
              <option value="Deactivated" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Deactivated
              </option>
              <option value="Invited" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Invited
              </option>
            </select>

            <select
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value)}
              className={`rounded-2xl px-3.5 py-2.5 text-xs font-black outline-none cursor-pointer ${isLight ? "cream-dark-btn" : "vibe-btn-slate"
                }`}
            >
              <option value="Any" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Activity: Any
              </option>
              <option
                value="Active Recently"
                className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}
              >
                Active Recently (&lt;30d)
              </option>
              <option value="Dormant 30d+" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}>
                Dormant 30d+
              </option>
              <option
                value="Never Logged In"
                className={isLight ? "bg-white text-[#1C1917]" : "bg-[#0B1120] text-white"}
              >
                Never Logged In
              </option>
            </select>

            <button
              type="button"
              onClick={handleClearAllFilters}
              className={`ml-auto px-4 py-2.5 rounded-2xl text-xs font-black cursor-pointer inline-flex items-center gap-1.5 ${isLight ? "cream-inner-pod-rose hover:border-rose-400" : "vibe-btn-rose"
                }`}
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          </div>

          {/* Row C — Saved View Smart Filter Tabs */}
          <div className={`flex flex-wrap items-center justify-between gap-2 pt-3 border-t relative z-10 ${isLight ? "border-[#EDE6D6]" : "border-cyan-400/25"}`}>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "ALL", label: `All Users (${summaryStats.total})` },
                { id: "LEARNERS", label: `Learners (${summaryStats.learners})` },
                {
                  id: "NEEDS_REVIEW",
                  label: `Needs Review (${summaryStats.needsReview})`,
                },
                {
                  id: "DORMANT_30",
                  label: `Dormant 30d+ (${summaryStats.dormant30})`,
                },
                { id: "INVITED", label: `Invited (${summaryStats.invited})` },
                {
                  id: "SUSPENDED",
                  label: `Suspended (${summaryStats.suspended})`,
                },
                {
                  id: "REACTIVATION",
                  label: `Reactivation Requests (${summaryStats.reactivationRequests})`,
                },
              ].map((tab) => {
                const isActive = savedView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleApplySavedView(tab.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer transition ${isLight
                      ? isActive
                        ? "cream-pill-gold"
                        : "cream-dark-btn"
                      : isActive
                        ? "vibe-btn-amber"
                        : "vibe-btn-slate"
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span className={`text-xs font-bold ${isLight ? "text-[#575045]" : "opacity-80"}`}>
              Showing {filteredUsers.length} of {enrichedUsers.length} users
            </span>
          </div>
        </section>

        {/* ===================================================================
            ZONES 6 & 7: USER ACCESS TABLE & LIVE USER ROW TABS
        =================================================================== */}
        <section
          className={`rounded-3xl p-5 sm:p-6 space-y-4 relative overflow-visible ${isLight ? "cream-gloss-surface" : "normal-dark-table-shell"
            }`}
        >
          {/* TABLE TOP BAR: Title showing all matching users */}
          <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${isLight ? "border-[#EDE6D6]" : "border-cyan-400/25"}`}>
            <div>
              <span
                className={`text-[10px] font-black uppercase tracking-wider block ${isLight ? "text-[#787062]" : "text-cyan-300"
                  }`}
              >
                WORKFORCE DIRECTORY &amp; ACCESS LIFECYCLE TABLE
              </span>
              <h2 className={`text-xl font-black mt-0.5 ${isLight ? "text-[#1C1917]" : ""}`}>
                User Access Table ({filteredUsers.length} Users)
              </h2>
            </div>
          </div>

          {/* TABLE WRAPPER */}
          <div className="overflow-x-auto">
            <div className="min-w-[1140px] space-y-2.5">
              {/* ALIGNED TABLE COLUMN HEADERS */}
              <div
                className={`grid grid-cols-[1.65fr_1.7fr_1.35fr_2.2fr_1.6fr_1.15fr_1.35fr] items-center gap-3 px-4 py-3 rounded-xl border text-xs font-extrabold uppercase tracking-wider text-center ${isLight
                    ? "bg-[#F9F5EB] border-[#E5DEC9] text-[#575045]"
                    : "bg-[#0D1426] border-white/10 text-slate-300"
                  }`}
              >
                <div className="flex items-center justify-center">
                  <span>Name</span>
                </div>
                <div className="text-center">Role</div>
                <div className="text-center">Branch</div>
                <div className="text-center">Email</div>
                <div className="text-center">Activity</div>
                <div className="text-center">Status</div>
                <div className="text-center">Actions</div>
              </div>

              {/* ALTERNATING 3-TAB COLOUR GROUPS (FIRST 3 YELLOW, NEXT 3 SKY BLUE, NEXT 3 LAVENDER) */}
              {filteredUsers.map((u, rowIdx) => {
                const { datePart } = formatDateTimeReadable(u.last_login);
                const shortRelative =
                  u.days_since_login === null
                    ? "Never"
                    : u.days_since_login === 0
                      ? "Today"
                      : `${u.days_since_login}d ago`;
                const rawBranch =
                  u.franchise?.split(" ").slice(0, 2).join(" ") || "Unassigned";
                const shortBranch = formatDisplayName(rawBranch) || "Unassigned";

                const alternatingTones = ["amber", "cyan", "purple"];
                const semanticTone = alternatingTones[Math.floor(rowIdx / 3) % 3];

                const lightToneMap = {
                  rose: "cream-user-tab-rose",
                  cyan: "cream-user-tab-cyan",
                  amber: "cream-user-tab-amber",
                  purple: "cream-user-tab-purple",
                  emerald: "cream-user-tab-emerald",
                };
                const darkToneMap = {
                  rose: "live-user-tab-rose",
                  cyan: "live-user-tab-cyan",
                  amber: "live-user-tab-amber",
                  purple: "live-user-tab-purple",
                  emerald: "live-user-tab-emerald",
                };
                const rowTabCls = isLight
                  ? lightToneMap[semanticTone]
                  : darkToneMap[semanticTone];

                const vibeAccentBtns = {
                  rose: "vibe-btn-rose",
                  cyan: "vibe-btn-cyan",
                  amber: "vibe-btn-amber",
                  purple: "vibe-btn-purple",
                  emerald: "vibe-btn-emerald",
                };
                const rowVibeBtn = isLight
                  ? "cream-dark-btn"
                  : vibeAccentBtns[semanticTone];

                const statusBadgeCls = isLight
                  ? u.account_status === "Active"
                    ? "bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]"
                    : u.account_status === "Suspended" || u.account_status === "Deactivated"
                      ? "bg-[#FFF1F4] border border-[#F5CAD6] text-[#BE123C]"
                      : "bg-[#EFF7FE] border border-[#C8E4FB] text-[#0369A1]"
                  : u.account_status === "Active"
                    ? "vibe-btn-emerald"
                    : u.account_status === "Suspended"
                      ? "vibe-btn-rose"
                      : u.account_status === "Invited"
                        ? "vibe-btn-cyan"
                        : "vibe-btn-slate";

                const roleBtnCls = isLight
                  ? u.role.includes("Admin")
                    ? "bg-[#F3EFFE] border border-[#DDD3FA] text-[#5B21B6]"
                    : u.role.includes("Partner")
                      ? "bg-[#FEF7E3] border border-[#F3DC9F] text-[#B45309]"
                      : u.role.includes("Leader")
                        ? "bg-[#EFF7FE] border border-[#C8E4FB] text-[#0369A1]"
                        : u.role.includes("Developer")
                          ? "bg-[#EEF2FF] border border-[#C7D2FE] text-[#3730A3]"
                          : "bg-[#F5F5F4] border border-[#D6D3D1] text-[#44403C]"
                  : u.role.includes("Admin")
                    ? "vibe-btn-cyan"
                    : u.role.includes("Partner")
                      ? "vibe-btn-amber"
                      : u.role.includes("Leader")
                        ? "vibe-btn-purple"
                        : "vibe-btn-slate";

                const pureLearner = isPureLearnerUser(u);
                const alsoLearner = hasLearnerAccessUser(u) && !pureLearner;
                const learnerPillCls = isLight
                  ? "bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]"
                  : "vibe-btn-emerald";

                return (
                  <div
                    key={u.id}
                    onClick={() =>
                      setDrawerState({ userId: u.id, tab: "profile" })
                    }
                    className={`cursor-pointer group rounded-2xl px-4 py-3.5 grid grid-cols-[1.65fr_1.7fr_1.35fr_2.2fr_1.6fr_1.15fr_1.35fr] items-center gap-3 text-[13px] select-none transition ${openMenuUserId === u.id ? "relative z-[80]" : "relative z-0"
                      } ${rowTabCls}`}
                  >
                    {/* COL 1: Name only (bolder normalized Title Case, no 2-letter icon) */}
                    <div className="flex items-center justify-center gap-1.5 min-w-0 text-center">
                      <span className={`font-extrabold text-[15px] tracking-[-0.01em] leading-snug truncate transition ${isLight ? "group-hover:text-sky-700" : "group-hover:text-amber-300"}`}>
                        {formatDisplayName(u.name)}
                      </span>
                      {u.reactivation_requested && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-400 text-slate-950 shrink-0">
                          Req
                        </span>
                      )}
                    </div>

                    {/* COL 2: Role (Learner only if pure learner; primary Role + Learner stacked vertically if other learner-capable role) */}
                    <div className="min-w-0 flex flex-col items-center justify-center gap-1.5">
                      {pureLearner ? (
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold whitespace-nowrap max-w-full truncate ${learnerPillCls}`}
                        >
                          Learner
                        </span>
                      ) : (
                        <>
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold whitespace-nowrap max-w-full truncate ${roleBtnCls}`}
                          >
                            {u.role}
                          </span>
                          {alsoLearner && (
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold whitespace-nowrap ${learnerPillCls}`}
                            >
                              Learner
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    {/* COL 3: Branch */}
                    <div className={`min-w-0 text-[13.5px] font-bold flex items-center justify-center gap-1.5 ${isLight ? "text-[#3E3931]" : "text-cyan-300"}`}>
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate" title={formatDisplayName(u.franchise) || "Unassigned"}>{shortBranch}</span>
                    </div>

                    {/* COL 4: Email */}
                    <div className="min-w-0 text-center">
                      <span
                        title={u.email}
                        className={`font-semibold text-[13.5px] block truncate ${isLight ? "text-[#44403C]" : "text-slate-200"}`}
                      >
                        {u.email || "—"}
                      </span>
                    </div>

                    {/* COL 5: Activity with Last Login below */}
                    <div className="text-center">
                      <span
                        className={`font-extrabold text-[13.5px] block ${u.is_dormant_60
                          ? isLight ? "text-rose-700" : "text-rose-300"
                          : u.is_dormant_30
                            ? isLight ? "text-amber-700" : "text-amber-300"
                            : isLight ? "text-emerald-700" : "text-emerald-300"
                          }`}
                      >
                        {shortRelative}
                      </span>
                      <span className={`text-xs font-semibold block mt-1 ${isLight ? "text-sky-800" : "text-cyan-200"}`}>
                        Last Login: {u.never_logged_in ? "Never" : datePart}
                      </span>
                    </div>

                    {/* COL 6: Status Pill */}
                    <div className="flex justify-center">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${statusBadgeCls}`}
                      >
                        <span className="w-2 h-2 rounded-full bg-current" />
                        <span>{u.account_status}</span>
                      </span>
                    </div>

                    {/* COL 7: Actions (Inspect + Overflow Menu with Unique Icons) */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center justify-center gap-1.5 relative"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setDrawerState({ userId: u.id, tab: "profile" })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${rowVibeBtn}`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuUserId(
                            openMenuUserId === u.id ? null : u.id
                          );
                        }}
                        className={`w-8 h-8 rounded-xl inline-flex items-center justify-center cursor-pointer shrink-0 ${isLight ? "cream-dark-btn" : "vibe-btn-slate"
                          }`}
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {openMenuUserId === u.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`absolute right-0 ${rowIdx >= filteredUsers.length - 3 && filteredUsers.length > 4
                              ? "bottom-10"
                              : "top-10"
                            } w-52 rounded-2xl border shadow-2xl py-1.5 z-[100] text-left text-xs ${isLight
                              ? "bg-[#FFFDF9] border-[#DFD3BC] text-[#1C1917]"
                              : "bg-[#0B1120] border-2 border-cyan-400/65 text-white"
                            }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuUserId(null);
                              setDrawerState({
                                userId: u.id,
                                tab: "profile",
                              });
                            }}
                            className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer ${isLight ? "hover:bg-[#F9F5EB]" : "hover:bg-white/10"}`}
                          >
                            <Contact className="w-3.5 h-3.5 text-sky-600" />
                            <span>View Profile</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuUserId(null);
                              setDrawerState({
                                userId: u.id,
                                tab: "profile",
                              });
                            }}
                            className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer ${isLight ? "hover:bg-[#F9F5EB]" : "hover:bg-white/10"}`}
                          >
                            <Pencil className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Edit User</span>
                          </button>

                          {(u.account_status === "Invited" ||
                            u.is_dormant_30) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuUserId(null);
                                  showToast(
                                    `Sent activity reminder nudge to ${u.name}.`
                                  );
                                }}
                                className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer ${isLight
                                  ? "hover:bg-[#F9F5EB] text-amber-700"
                                  : "hover:bg-white/10 text-amber-300"
                                  }`}
                              >
                                <Mail className="w-3.5 h-3.5" />
                                <span>Send Reminder</span>
                              </button>
                            )}

                          {u.account_status === "Active" && (
                            <>
                              {canResetPasswords && (actorRoleId === 1 || Number(u.role_id) !== 1) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuUserId(null);
                                    setResetPwdModalUser(u);
                                  }}
                                  className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer ${isLight ? "hover:bg-[#F9F5EB]" : "hover:bg-white/10"}`}
                                >
                                  <KeyRound className={`w-3.5 h-3.5 ${isLight ? "text-amber-700" : "text-amber-300"}`} />
                                  <span>Reset Password</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuUserId(null);
                                  showToast(
                                    `Forced logout of all active sessions for ${u.name}.`
                                  );
                                }}
                                className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer ${isLight ? "hover:bg-[#F9F5EB]" : "hover:bg-white/10"}`}
                              >
                                <LogOut className={`w-3.5 h-3.5 ${isLight ? "text-violet-700" : "text-purple-300"}`} />
                                <span>Force Logout</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuUserId(null);
                                  setDeactModalState({
                                    isOpen: true,
                                    users: [u],
                                    actionType: "Suspended",
                                  });
                                }}
                                className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer border-t mt-1 pt-2 ${isLight
                                  ? "hover:bg-amber-50 text-amber-700 border-[#E5DEC9]"
                                  : "hover:bg-amber-500/20 text-amber-300 border-white/10"
                                  }`}
                              >
                                <PauseCircle className="w-3.5 h-3.5" />
                                <span>Suspend Account</span>
                              </button>
                            </>
                          )}

                          {(u.account_status === "Suspended" ||
                            u.account_status === "Deactivated") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuUserId(null);
                                  setReactivateModalUser(u);
                                }}
                                className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer border-t mt-1 pt-2 ${isLight
                                  ? "hover:bg-emerald-50 text-emerald-700 border-[#E5DEC9]"
                                  : "hover:bg-emerald-500/20 text-emerald-300 border-white/10"
                                  }`}
                              >
                                <PlayCircle className="w-3.5 h-3.5" />
                                <span>Reactivate Account</span>
                              </button>
                            )}

                          {(u.account_status === "Active" ||
                            u.account_status === "Suspended") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuUserId(null);
                                  setDeactModalState({
                                    isOpen: true,
                                    users: [u],
                                    actionType: "Deactivated",
                                  });
                                }}
                                className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer ${isLight
                                  ? "hover:bg-rose-50 text-rose-700"
                                  : "hover:bg-rose-500/20 text-rose-300"
                                  }`}
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>Deactivate Account</span>
                              </button>
                            )}

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuUserId(null);
                              setDrawerState({
                                userId: u.id,
                                tab: "history",
                              });
                            }}
                            className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer border-t mt-1 pt-2 ${isLight
                              ? "hover:bg-[#F9F5EB] border-[#E5DEC9] text-sky-700"
                              : "hover:bg-white/10 border-white/10 text-cyan-300"
                              }`}
                          >
                            <ScrollText className="w-3.5 h-3.5" />
                            <span>View Audit Log</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }
              )}
            </div>
          </div>
        </section>

        {/* ===================================================================
            ZONE 8: THE UNIFIED SLIDE-OVER DRAWER
        =================================================================== */}
        <UnifiedUserDrawer
          user={inspectedDrawerUser}
          initialTab={drawerState.tab}
          allUsers={enrichedUsers}
          onClose={() => setDrawerState({ userId: null, tab: "profile" })}
          onSaveProfile={handleSaveProfile}
          onOpenDeactivateModal={(users, actionType) =>
            setDeactModalState({ isOpen: true, users, actionType })
          }
          onOpenReactivateModal={(u) => setReactivateModalUser(u)}
          onUpdateExpiry={handleUpdateExpiry}
          onForceLogout={(u) =>
            showToast(`⚡ Forced logout of all active sessions for ${u.name}!`)
          }
          onResetPassword={(u) => {
            if (!canResetPasswords || (actorRoleId !== 1 && Number(u?.role_id) === 1)) {
              showToast("Only Admin / Master Admin can reset this account's password.");
              return;
            }
            setResetPwdModalUser(u);
          }}
          isLight={isLight}
        />

        <ResetPasswordModal
          user={resetPwdModalUser}
          onClose={() => setResetPwdModalUser(null)}
          onSuccess={(u) =>
            showToast(`Password reset successfully for ${u.email}.`)
          }
          isLight={isLight}
        />

        {/* ===================================================================
            ZONE 9: MODALS
        =================================================================== */}
        <InviteUserModal
          isOpen={inviteModalOpen}
          onClose={() => setInviteModalOpen(false)}
          onInvite={handleInviteNewUser}
          allUsers={enrichedUsers}
          isLight={isLight}
        />

        <ImportCsvModal
          isOpen={importCsvModalOpen}
          onClose={() => setImportCsvModalOpen(false)}
          onImportUsers={handleImportCsvUsers}
          isLight={isLight}
        />

        <MandatoryDeactivationModal
          isOpen={deactModalState.isOpen}
          targetUsers={deactModalState.users}
          actionType={deactModalState.actionType}
          onClose={() =>
            setDeactModalState({
              isOpen: false,
              users: [],
              actionType: "Deactivated",
            })
          }
          onConfirm={handleConfirmDeactivation}
          isLight={isLight}
        />

        <ReactivateConfirmationModal
          isOpen={Boolean(reactivateModalUser)}
          user={reactivateModalUser}
          onClose={() => setReactivateModalUser(null)}
          onConfirm={handleActivateUsers}
          isLight={isLight}
        />
      </div>
    </MainLayout>
  );
}
