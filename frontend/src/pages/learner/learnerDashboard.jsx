import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../../layout/mainLayout";
import api from "../../utils/axios";
import ThemeToggleButton from "../../components/ui/ThemeToggleButton";
import { usePageTheme } from "../../utils/usePageTheme";
import darkStudyBgAsset from "../../assets/Dark Academic Study Background.png";
import {
  BookOpen,
  Search,
  Loader2,
  Layers,
  Clock,
  Tag,
  FolderOpen,
  Filter,
  ArrowRight,
  Zap,
  Flame,
  Coins,
  ClipboardCheck,
} from "lucide-react";

const STUDY_BG_ASSETS = import.meta.glob("/src/**/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
});

function resolveDarkStudyBackground() {
  if (typeof darkStudyBgAsset !== "undefined" && darkStudyBgAsset) return darkStudyBgAsset;
  const darkMatch = Object.entries(STUDY_BG_ASSETS).find(([path]) =>
    /dark.*study|midnight.*study|elegant.*study|academic.*study|library|sanctuary/i.test(
      path
    )
  );
  return darkMatch ? darkMatch[1] : "/Dark Academic Study Background.png";
}

const DEFAULT_DARK_STUDY_BG = resolveDarkStudyBackground();

function resolveSunlitStudyBackground() {
  const sunlitMatch = Object.entries(STUDY_BG_ASSETS).find(([path]) =>
    /sunlit.*study|sunlit.*academic|morning.*study/i.test(path)
  );
  return sunlitMatch ? sunlitMatch[1] : null;
}

const DEFAULT_SUNLIT_STUDY_BG = resolveSunlitStudyBackground();

const SUPABASE_THUMBNAIL_BASE =
  "https://uwncapxjclbvokpwtkdo.supabase.co/storage/v1/object/public/learning-assets/program-thumbnails/";

function resolveThumbnailUrl(p) {
  const raw = p?.thumbnail || p?.thumbnail_url || p?.cover_image || p?.image_url || "";
  if (typeof raw !== "string" || !raw.trim()) return "";
  const trimmed = raw.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
    return trimmed;
  }
  return `${SUPABASE_THUMBNAIL_BASE}${trimmed}`;
}

function normalizeLearnerProgram(p, idx) {
  const rawTags = Array.isArray(p.tags)
    ? p.tags
    : typeof p.tags === "string"
    ? p.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const modulesList = Array.isArray(p.modules) ? p.modules : [];
  const completionStatus = p.completion_status || "not_started";
  const rawType = String(p.type || p.program_type || "Mandatory").trim();
  const formattedType = rawType
    ? rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase()
    : "Mandatory";

  return {
    id: p.id ?? p.program_id ?? idx + 1,
    title: p.title || p.name || p.program_name || `Program #${idx + 1}`,
    type: formattedType,
    duration:
      p.duration ||
      (p.duration_minutes ? `${p.duration_minutes} Mins` : "Self-paced"),
    category: p.category || p.category_name || "General",
    completion_status: completionStatus,
    progress: Number(p.progress || 0),
    modules_count: Number(p.modules_count ?? modulesList.length ?? 0),
    modules: modulesList,
    total_curos: Number(p.total_curos ?? p.curos ?? 0),
    tags: rawTags,
    thumbnail: resolveThumbnailUrl(p),
    description: p.description || "",
  };
}

function getStatusMeta(status) {
  if (status === "completed") {
    return {
      label: "Completed",
      dotCls: "bg-[#34D399]",
      lightBadge: "bg-emerald-50/95 text-emerald-900 border-emerald-300",
      darkBadge: "bg-[#124D3C]/95 text-[#A7F3D0] border-[#34D399]/70 shadow-lg",
      ctaLabel: "Review Course",
    };
  }
  if (status === "in_progress") {
    return {
      label: "In Progress",
      dotCls: "bg-[#38BDF8]",
      lightBadge: "bg-sky-50/95 text-sky-900 border-sky-300",
      darkBadge: "bg-[#0F3554]/95 text-[#BAE6FD] border-[#38BDF8]/70 shadow-lg",
      ctaLabel: "Continue Learning",
    };
  }
  return {
    label: "Not Started",
    dotCls: "bg-[#FBBF24]",
    lightBadge: "bg-amber-50/95 text-amber-900 border-amber-300",
    darkBadge: "bg-[#4A2E11]/95 text-[#FDE68A] border-[#F59E0B]/70 shadow-lg",
    ctaLabel: "Start Learning",
  };
}

export default function LearnerDashboard({ backgroundSrc = DEFAULT_DARK_STUDY_BG }) {
  const { isLight, toggleTheme } = usePageTheme();
  const navigate = useNavigate();

  const userId = Number(localStorage.getItem("user_id"));
  const roleId = Number(localStorage.getItem("role_id") || "5");
  const learnerName = localStorage.getItem("user_name") || localStorage.getItem("full_name") || "Learner";

  const [stats, setStats] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [pendingAssessmentsCount, setPendingAssessmentsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [failedImages, setFailedImages] = useState({});

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedProgress, setSelectedProgress] = useState("ALL"); // 'ALL' | 'in_progress' | 'completed' | 'not_started'

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  useEffect(() => {
    let active = true;

    const fetchLearnerPrograms = async () => {
      try {
        setLoading(true);
        setError(null);

        const [dashRes, quizzesRes] = await Promise.all([
          api.get(`/dashboard/learner/${userId}`, {
            params: { role_id: roleId, _t: Date.now() },
          }),
          api
            .get(`/learner/available-quizzes/${userId}`, { params: { _t: Date.now() } })
            .catch(() => ({ data: [] })),
        ]);

        if (!active) return;

        const data = dashRes.data || {};
        const list = Array.isArray(data.programs) ? data.programs : [];
        setStats(data.stats || null);
        setPrograms(list.map(normalizeLearnerProgram));

        const quizzes = Array.isArray(quizzesRes.data) ? quizzesRes.data : [];
        setPendingAssessmentsCount(
          quizzes.filter(
            (q) =>
              q?.type !== "application_check" &&
              q?.type !== "retention_quiz" &&
              q?.is_available !== false
          ).length
        );
      } catch (err) {
        if (!active) return;
        console.error("Failed to fetch learner programs:", err);
        setError(err?.response?.data?.detail || "Failed to load your learning programs.");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchLearnerPrograms();
    return () => {
      active = false;
    };
  }, [userId, roleId]);

  const allTags = useMemo(() => {
    const set = new Set();
    programs.forEach((p) => (p.tags || []).forEach((t) => set.add(t)));
    return Array.from(set);
  }, [programs]);

  const allCategories = useMemo(() => {
    return Array.from(new Set(programs.map((p) => p.category).filter(Boolean)));
  }, [programs]);

  const filteredPrograms = useMemo(() => {
    return programs.filter((p) => {
      if (selectedProgress !== "ALL" && p.completion_status !== selectedProgress) return false;
      if (selectedCategory !== "ALL" && p.category !== selectedCategory) return false;
      if (selectedTag !== "ALL" && !(p.tags || []).includes(selectedTag)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = p.title.toLowerCase().includes(q);
        const inType = String(p.type || "").toLowerCase().includes(q);
        const inCategory = String(p.category || "").toLowerCase().includes(q);
        const inTags = (p.tags || []).some((t) => t.toLowerCase().includes(q));
        return inTitle || inType || inCategory || inTags;
      }
      return true;
    });
  }, [programs, searchQuery, selectedTag, selectedCategory, selectedProgress]);

  return (
    <MainLayout dark={!isLight} mainClassName={isLight ? "!bg-[#F7F3EB]" : ""}>
      <div
        style={{ colorScheme: isLight ? "light" : "dark" }}
        className={`-m-4 sm:-m-6 min-h-[calc(100vh-4rem)] relative overflow-hidden font-sans ${
          isLight
            ? "bg-[#F7F3EB] text-slate-900 selection:bg-amber-200 selection:text-slate-950"
            : "text-[#F7F2E7] selection:bg-[#D4AF37] selection:text-[#0A0D16]"
        }`}
      >
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&display=swap');

          .font-classical {
            font-family: "Playfair Display", Georgia, Cambria, "Times New Roman", serif;
          }

          .dark-study-bg-img {
            position: absolute;
            inset: 0;
            z-index: 0;
            background-position: right bottom;
            background-size: cover;
            background-repeat: no-repeat;
            background-color: #0B0F1A;
            filter: brightness(1.14) contrast(1.06) saturate(1.08);
          }

          .dark-study-scrim {
            position: absolute;
            inset: 0;
            z-index: 1;
            pointer-events: none;
            background:
              radial-gradient(ellipse 46% 42% at 86% 62%, rgba(251, 191, 36, 0.12) 0%, transparent 65%),
              linear-gradient(
                116deg,
                rgba(7, 10, 19, 0.52) 0%,
                rgba(8, 12, 22, 0.36) 44%,
                rgba(8, 11, 20, 0.14) 76%,
                rgba(8, 11, 20, 0.08) 100%
              ),
              linear-gradient(
                180deg,
                rgba(7, 10, 19, 0.42) 0%,
                rgba(7, 10, 19, 0.12) 40%,
                rgba(7, 10, 19, 0.24) 100%
              );
          }

          @keyframes darkLampHalo {
            0%, 100% { opacity: 0.26; transform: scale(1); }
            50%      { opacity: 0.44; transform: scale(1.07); }
          }
          .dark-lamp-aura {
            position: absolute;
            top: 8%;
            right: 2%;
            width: 420px;
            height: 420px;
            border-radius: 9999px;
            z-index: 1;
            pointer-events: none;
            background: radial-gradient(
              circle,
              rgba(251, 191, 36, 0.24) 0%,
              rgba(217, 119, 6, 0.09) 46%,
              transparent 72%
            );
            filter: blur(52px);
            animation: darkLampHalo 10s ease-in-out infinite;
          }

          .dark-sanctuary-header {
            background: linear-gradient(
              135deg,
              rgba(11, 15, 27, 0.84) 0%,
              rgba(16, 21, 36, 0.8) 56%,
              rgba(26, 20, 15, 0.82) 100%
            );
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1.5px solid rgba(226, 186, 98, 0.5);
            box-shadow:
              0 18px 44px rgba(0, 0, 0, 0.62),
              inset 0 1px 0 rgba(254, 243, 199, 0.28);
          }

          .dark-filter-dock {
            background: rgba(10, 14, 25, 0.82);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1.5px solid rgba(226, 186, 98, 0.36);
            box-shadow:
              0 14px 34px rgba(0, 0, 0, 0.55),
              inset 0 1px 0 rgba(255, 255, 255, 0.1);
          }

          .dark-program-card {
            position: relative;
            background: linear-gradient(
              165deg,
              rgba(16, 21, 36, 0.92) 0%,
              rgba(10, 14, 25, 0.96) 56%,
              rgba(20, 15, 11, 0.95) 100%
            );
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1.5px solid rgba(226, 186, 98, 0.62);
            box-shadow:
              0 22px 54px rgba(0, 0, 0, 0.82),
              0 0 28px -10px rgba(212, 175, 55, 0.28),
              inset 0 1px 0 rgba(254, 243, 199, 0.28);
            transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.26s ease, box-shadow 0.26s ease;
          }
          .dark-program-card:hover {
            transform: translateY(-5px);
            border-color: #F8DF98;
            box-shadow:
              0 28px 66px rgba(0, 0, 0, 0.9),
              0 0 36px -6px rgba(234, 189, 86, 0.42),
              inset 0 1px 0 rgba(255, 251, 235, 0.45);
          }

          .btn-sanctuary-gold {
            background: linear-gradient(180deg, #F6DC93 0%, #D4A138 56%, #AA781C 100%);
            border: 1px solid #FEF3C7;
            color: #100C06;
            box-shadow:
              0 6px 20px rgba(212, 161, 56, 0.35),
              inset 0 1px 1px rgba(255, 255, 255, 0.78);
            transition: transform 0.18s ease, filter 0.18s ease, box-shadow 0.18s ease;
          }
          .btn-sanctuary-gold:hover {
            filter: brightness(1.06);
            transform: translateY(-1px);
            box-shadow:
              0 10px 26px rgba(246, 220, 147, 0.46),
              inset 0 1px 1px #FFFFFF;
          }
        `}</style>

        {/* BACKGROUND LAYERS */}
        {!isLight ? (
          <>
            <div
              className="dark-study-bg-img"
              style={{
                backgroundImage: `url("${backgroundSrc}"), url("/Dark Academic Study Background.png"), url("/Elegant Academic Study Background.png")`,
              }}
            />
            <div className="dark-study-scrim" />
            <div className="dark-lamp-aura" />
          </>
        ) : DEFAULT_SUNLIT_STUDY_BG ? (
          <>
            <div
              className="pointer-events-none absolute inset-0 z-0 bg-cover bg-right-bottom opacity-60"
              style={{
                backgroundImage: `url("${DEFAULT_SUNLIT_STUDY_BG}")`,
                filter: "saturate(0.9)",
              }}
            />
            <div
              className="pointer-events-none absolute inset-0 z-[1]"
              style={{
                background:
                  "linear-gradient(118deg, rgba(247,243,235,0.74) 0%, rgba(247,243,235,0.60) 52%, rgba(247,243,235,0.44) 100%)",
              }}
            />
          </>
        ) : null}

        {/* FOREGROUND CONTENT */}
        <div className="relative z-10 p-5 sm:p-7 space-y-6">
          {/* 1. SUNLIT OXFORD HEADER / DARK SANCTUARY HEADER (NO KPI CARDS BELOW) */}
          <header
            className={`rounded-3xl px-6 sm:px-7 py-5 flex flex-wrap items-center justify-between gap-4 relative overflow-hidden ${
              isLight
                ? "bg-gradient-to-br from-[#FAF5EA] via-[#EFE5D1] to-[#E3D3B6] border-[3px] border-[#6B4E2B] shadow-[0_16px_32px_-8px_rgba(61,40,18,0.28)]"
                : "dark-sanctuary-header"
            }`}
          >
            {!isLight && (
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#F6DC93]/85 to-transparent" />
            )}

            <div className="flex items-center gap-4">
              <div
                className={`w-13 h-13 rounded-2xl border flex items-center justify-center shrink-0 ${
                  isLight
                    ? "bg-[#1E293B] border-[#0F172A] text-[#F6DC93] shadow-sm"
                    : "bg-gradient-to-br from-[#2B2012] via-[#171B30] to-[#0D101D] border-[#E2BA62]/80 shadow-[0_8px_22px_rgba(0,0,0,0.68)]"
                }`}
              >
                <BookOpen className="w-6 h-6 text-[#F6DC93]" />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`text-[10.5px] font-extrabold uppercase tracking-[0.26em] ${
                      isLight ? "text-[#8B5E1A]" : "text-[#ECC978]"
                    }`}
                  >
                    {isLight ? "SUNLIT OXFORD LIBRARY ATELIER" : "ACADEMIC STUDY SANCTUARY"}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1.5 ${
                      isLight
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-[#133B2F]/85 text-[#86EFAC] border-[#34D399]/45"
                    }`}
                  >
                    <Zap className={`w-3 h-3 ${isLight ? "text-amber-600" : "text-[#F6DC93]"}`} />
                    <span>{getGreeting()}, {learnerName}</span>
                  </span>
                </div>

                <h1
                  className={`font-classical text-2xl sm:text-[32px] font-bold tracking-tight leading-tight mt-0.5 ${
                    isLight ? "text-slate-900" : "text-[#FFFDF8]"
                  }`}
                >
                  Learning Programs
                </h1>

                <p className={`text-xs sm:text-sm font-medium mt-0.5 ${isLight ? "text-slate-600" : "text-[#CFC8B9]"}`}>
                  Explore published syllabus tracks, continue active lessons, and earn Curos &amp; mastery.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 ml-auto">
              <div
                className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 ${
                  isLight
                    ? "bg-[#FFFDF8] border-[#8B6D46] text-[#5C3A0E]"
                    : "bg-[#0D1322]/90 border-[#E2BA62]/45 text-[#FDE68A]"
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>{stats?.current_streak || 0}d Streak</span>
              </div>

              <div
                className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 ${
                  isLight
                    ? "bg-[#FFFDF8] border-[#8B6D46] text-[#5C3A0E]"
                    : "bg-[#0D1322]/90 border-[#E2BA62]/45 text-[#F6DC93]"
                }`}
              >
                <Coins className="w-3.5 h-3.5 text-amber-500" />
                <span>{stats?.total_curos || 0} Curos</span>
              </div>

              {pendingAssessmentsCount > 0 && (
                <button
                  type="button"
                  onClick={() => navigate("/all-assignments")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                    isLight
                      ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100 shadow-xs"
                      : "btn-sanctuary-gold"
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Assessments ({pendingAssessmentsCount})</span>
                </button>
              )}

              <ThemeToggleButton isLight={isLight} onToggle={toggleTheme} />
            </div>
          </header>

          {/* 2. SEARCH & FILTER DOCK (SAME AS PROGRAMS TAB) */}
          <section
            className={`rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 ${
              isLight
                ? "bg-gradient-to-r from-[#E2E6ED] via-[#D6DCE6] to-[#CAD2DE] border-[3px] border-[#374151] shadow-[0_12px_26px_-8px_rgba(31,41,55,0.26)]"
                : "dark-filter-dock"
            }`}
          >
            <div className="relative flex-1 min-w-[230px]">
              <Search className={`w-4 h-4 absolute left-4 top-3 ${isLight ? "text-[#374151]" : "text-[#ECC978]"}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search programs by title, type, or syllabus tag..."
                className={`w-full rounded-xl border-2 pl-11 pr-4 py-2.5 text-xs font-medium outline-none transition ${
                  isLight
                    ? "bg-[#FFFDF9] border-[#4B5563] focus:border-[#111827] text-[#111827] placeholder:text-[#6B7280] shadow-2xs"
                    : "bg-[#070A14]/88 border-[#E2BA62]/35 focus:border-[#F6DC93] text-[#FFFDF8] placeholder-[#9499AA]"
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Tags Select */}
              <div className="relative flex items-center">
                <Tag className={`w-3.5 h-3.5 absolute left-3 pointer-events-none ${isLight ? "text-[#374151]" : "text-[#ECC978]"}`} />
                <select
                  value={selectedTag}
                  onChange={(e) => setSelectedTag(e.target.value)}
                  className={`rounded-xl border-2 pl-8 pr-7 py-2.5 text-xs font-bold outline-none cursor-pointer transition ${
                    isLight
                      ? "bg-[#FFFDF9] border-[#4B5563] hover:border-[#111827] text-[#111827] shadow-2xs"
                      : "bg-[#070A14]/88 border-white/15 hover:border-[#E2BA62]/65 focus:border-[#F6DC93] text-[#F7F2E7]"
                  }`}
                >
                  <option value="ALL" className={isLight ? "bg-white text-slate-900" : "bg-[#0B0F1C]"}>
                    All Tags
                  </option>
                  {allTags.map((t) => (
                    <option key={t} value={t} className={isLight ? "bg-white text-slate-900" : "bg-[#0B0F1C]"}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Categories Select */}
              <div className="relative flex items-center">
                <FolderOpen className={`w-3.5 h-3.5 absolute left-3 pointer-events-none ${isLight ? "text-[#374151]" : "text-[#ECC978]"}`} />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className={`rounded-xl border-2 pl-8 pr-7 py-2.5 text-xs font-bold outline-none cursor-pointer transition ${
                    isLight
                      ? "bg-[#FFFDF9] border-[#4B5563] hover:border-[#111827] text-[#111827] shadow-2xs"
                      : "bg-[#070A14]/88 border-white/15 hover:border-[#E2BA62]/65 focus:border-[#F6DC93] text-[#F7F2E7]"
                  }`}
                >
                  <option value="ALL" className={isLight ? "bg-white text-slate-900" : "bg-[#0B0F1C]"}>
                    All Categories
                  </option>
                  {allCategories.map((c) => (
                    <option key={c} value={c} className={isLight ? "bg-white text-slate-900" : "bg-[#0B0F1C]"}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Progress Select */}
              <div className="relative flex items-center">
                <Filter className={`w-3.5 h-3.5 absolute left-3 pointer-events-none ${isLight ? "text-[#374151]" : "text-[#ECC978]"}`} />
                <select
                  value={selectedProgress}
                  onChange={(e) => setSelectedProgress(e.target.value)}
                  className={`rounded-xl border-2 pl-8 pr-7 py-2.5 text-xs font-bold outline-none cursor-pointer transition ${
                    isLight
                      ? "bg-[#FFFDF9] border-[#4B5563] hover:border-[#111827] text-[#111827] shadow-2xs"
                      : "bg-[#070A14]/88 border-white/15 hover:border-[#E2BA62]/65 focus:border-[#F6DC93] text-[#F7F2E7]"
                  }`}
                >
                  <option value="ALL" className={isLight ? "bg-white text-slate-900" : "bg-[#0B0F1C]"}>
                    All Statuses
                  </option>
                  <option value="in_progress" className={isLight ? "bg-white text-slate-900" : "bg-[#0B0F1C]"}>
                    In Progress
                  </option>
                  <option value="completed" className={isLight ? "bg-white text-slate-900" : "bg-[#0B0F1C]"}>
                    Completed
                  </option>
                  <option value="not_started" className={isLight ? "bg-white text-slate-900" : "bg-[#0B0F1C]"}>
                    Not Started
                  </option>
                </select>
              </div>
            </div>
          </section>

          {/* 3. PROGRAM FOLIO CARDS */}
          {loading ? (
            <div
              className={`py-20 flex flex-col items-center justify-center gap-3 rounded-3xl border ${
                isLight
                  ? "bg-white border-[#E3DAC6]"
                  : "bg-[#0B0F1C]/88 backdrop-blur-xl border-[#E2BA62]/40"
              }`}
            >
              <Loader2 className={`w-8 h-8 animate-spin ${isLight ? "text-amber-700" : "text-[#F6DC93]"}`} />
              <span className={`text-xs font-semibold tracking-wide ${isLight ? "text-slate-600" : "text-[#DDD5C5]"}`}>
                Loading your learning curriculum...
              </span>
            </div>
          ) : error ? (
            <div
              className={`py-16 px-6 text-center rounded-3xl border space-y-3 max-w-xl mx-auto ${
                isLight
                  ? "bg-white border-rose-200 shadow-sm"
                  : "bg-[#0B0F1C]/90 backdrop-blur-xl border-rose-400/45"
              }`}
            >
              <p className={`text-sm font-bold ${isLight ? "text-rose-700" : "text-rose-300"}`}>{error}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                  isLight ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100" : "btn-sanctuary-gold"
                }`}
              >
                Retry
              </button>
            </div>
          ) : filteredPrograms.length === 0 ? (
            <div
              className={`py-16 px-6 text-center rounded-3xl border space-y-3 max-w-xl mx-auto ${
                isLight
                  ? "bg-white border-[#E3DAC6] shadow-sm"
                  : "bg-[#0B0F1C]/90 backdrop-blur-xl border-[#E2BA62]/45"
              }`}
            >
              <BookOpen className={`w-9 h-9 mx-auto opacity-85 ${isLight ? "text-amber-800" : "text-[#ECC978]"}`} />
              <h3 className={`font-classical text-xl font-bold ${isLight ? "text-slate-900" : "text-[#FFFDF8]"}`}>
                No Programs Match Your Selection
              </h3>
              <p className={`text-xs ${isLight ? "text-slate-600" : "text-[#C6BFAF]"}`}>
                {programs.length === 0
                  ? "No published programs are assigned yet. Check back soon!"
                  : "Adjust your search or filters to view available courses."}
              </p>
              {programs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedTag("ALL");
                    setSelectedCategory("ALL");
                    setSelectedProgress("ALL");
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer mt-2 transition ${
                    isLight ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100" : "btn-sanctuary-gold"
                  }`}
                >
                  Reset All Filters
                </button>
              )}
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-12">
              {filteredPrograms.map((prog) => {
                const statusMeta = getStatusMeta(prog.completion_status);
                const imgBroken = Boolean(failedImages[prog.id]);

                return (
                  <article
                    key={prog.id}
                    onClick={() =>
                      navigate(`/program/${prog.id}`, {
                        state: { program: prog },
                      })
                    }
                    className={`${
                      isLight
                        ? "relative bg-gradient-to-b from-[#FFFDF8] via-[#F2E9D8] to-[#E3D3B7] border-[3px] border-[#5C4120] hover:border-[#3D2812] shadow-[0_18px_36px_-10px_rgba(40,26,10,0.34)] hover:-translate-y-1 transition"
                        : "dark-program-card"
                    } group rounded-3xl overflow-hidden flex flex-col justify-between cursor-pointer`}
                  >
                    {/* Classical Gold Corner Bookplate Accents */}
                    <span
                      className={`pointer-events-none absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 rounded-tl-md z-20 ${
                        isLight ? "border-amber-700/45" : "border-[#F6DC93]/75"
                      }`}
                    />
                    <span
                      className={`pointer-events-none absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 rounded-tr-md z-20 ${
                        isLight ? "border-amber-700/45" : "border-[#F6DC93]/75"
                      }`}
                    />

                    {/* Cover Thumbnail */}
                    <div
                      className={`relative aspect-[16/9] w-full overflow-hidden flex items-center justify-center ${
                        isLight ? "bg-[#EFEADF]" : "bg-[#0E1324]"
                      }`}
                    >
                      {prog.thumbnail && !imgBroken ? (
                        <>
                          <img
                            src={prog.thumbnail}
                            alt=""
                            aria-hidden="true"
                            className={`absolute inset-0 w-full h-full object-cover blur-xl scale-110 pointer-events-none ${
                              isLight ? "opacity-25" : "opacity-45"
                            }`}
                          />
                          <img
                            src={prog.thumbnail}
                            alt={prog.title}
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [prog.id]: true }))
                            }
                            className="relative z-[1] w-full h-full object-contain object-center transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </>
                      ) : (
                        <div
                          className={`w-full h-full flex items-center justify-center ${
                            isLight
                              ? "bg-gradient-to-br from-[#F3ECE0] via-[#EAE0CE] to-[#F7F3EB]"
                              : "bg-gradient-to-br from-[#1C223B] via-[#131729] to-[#261A10]"
                          }`}
                        >
                          <BookOpen className={`w-12 h-12 ${isLight ? "text-amber-800/50" : "text-[#ECC978]/65"}`} />
                        </div>
                      )}

                      {!isLight && (
                        <>
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 z-[2] bg-gradient-to-t from-[#0B0F1A] to-transparent" />
                          <div className="pointer-events-none absolute inset-0 z-[2] shadow-[inset_0_0_20px_rgba(11,15,26,0.35)]" />
                        </>
                      )}

                      {/* Learner Completion Status Seal Badge */}
                      <div className="absolute top-4 left-4 z-10">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.14em] inline-flex items-center gap-1.5 shadow-sm border ${
                            isLight ? statusMeta.lightBadge : statusMeta.darkBadge
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotCls}`} />
                          <span>{statusMeta.label}</span>
                        </span>
                      </div>

                      {/* Curos Reward Pill Top-Right */}
                      <div className="absolute top-4 right-4 z-10">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black inline-flex items-center gap-1 border shadow-xs ${
                            isLight
                              ? "bg-[#FFFDF8]/95 border-[#8B6D46] text-[#78350F]"
                              : "bg-[#090C15]/88 border-[#F6DC93]/55 text-[#FDE68A]"
                          }`}
                        >
                          <Zap className="w-3 h-3 text-amber-500" />
                          <span>{prog.total_curos} Curos</span>
                        </span>
                      </div>
                    </div>

                    {/* Folio Card Content */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div>
                          <h2
                            className={`font-classical text-[21px] font-bold transition tracking-tight ${
                              isLight
                                ? "text-slate-900 group-hover:text-[#78350F]"
                                : "text-[#FFFDF8] group-hover:text-[#F6DC93]"
                            }`}
                          >
                            {prog.title}
                          </h2>
                          <div className={`flex flex-wrap items-center gap-3 mt-1.5 text-xs font-medium ${isLight ? "text-slate-600" : "text-[#CCC5B4]"}`}>
                            <span className="inline-flex items-center gap-1.5">
                              <BookOpen className={`w-3.5 h-3.5 ${isLight ? "text-amber-700" : "text-[#E2BA62]"}`} />
                              <span>{prog.type}</span>
                            </span>
                            <span className={isLight ? "text-amber-700/60" : "text-[#E2BA62]/60"}>•</span>
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className={`w-3.5 h-3.5 ${isLight ? "text-amber-700" : "text-[#E2BA62]"}`} />
                              <span>{prog.duration}</span>
                            </span>
                          </div>
                        </div>

                        {/* Syllabus Tags */}
                        {prog.tags && prog.tags.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {prog.tags.slice(0, 4).map((t) => (
                              <span
                                key={t}
                                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border ${
                                  isLight
                                    ? "bg-[#E9DBBF] text-[#3D2812] border-[#8B6D46]"
                                    : "bg-[#181E34] text-[#EAE3D2] border-[#E2BA62]/35"
                                }`}
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Progress Bar */}
                        <div className="space-y-1.5 pt-1">
                          <div className={`flex items-center justify-between text-[11px] font-bold ${isLight ? "text-[#5C4120]" : "text-[#DCD4C4]"}`}>
                            <span>Course Progress</span>
                            <span className="font-mono font-extrabold">{prog.progress}%</span>
                          </div>
                          <div
                            className={`w-full h-1.5 rounded-full overflow-hidden ${
                              isLight ? "bg-[#D9C7A6]" : "bg-black/45 border border-white/10"
                            }`}
                          >
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                prog.completion_status === "completed"
                                  ? "bg-gradient-to-r from-emerald-600 to-teal-400"
                                  : isLight
                                  ? "bg-gradient-to-r from-[#78350F] via-[#B45309] to-[#D97706]"
                                  : "bg-gradient-to-r from-[#D4AF37] via-[#F6DC93] to-[#10B981]"
                              }`}
                              style={{ width: `${Math.max(prog.progress > 0 ? 4 : 0, Math.min(100, prog.progress))}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Footer Strip */}
                      <div className={`pt-3.5 border-t flex items-center justify-between gap-3 ${isLight ? "border-[#8B6D46]/50" : "border-[#E2BA62]/25"}`}>
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-9 h-9 rounded-xl border-2 flex items-center justify-center ${
                              isLight
                                ? "bg-[#E9DBBF] border-[#8B6D46] text-[#3D2812]"
                                : "bg-[#141A2E] border-[#E2BA62]/45"
                            }`}
                          >
                            <Layers className={`w-4 h-4 ${isLight ? "text-amber-800" : "text-[#F6DC93]"}`} />
                          </div>
                          <div>
                            <span className={`text-[9.5px] font-bold uppercase tracking-[0.16em] block leading-none ${isLight ? "text-slate-500" : "text-[#A8A090]"}`}>
                              Modules
                            </span>
                            <span className={`text-sm font-extrabold mt-0.5 block ${isLight ? "text-slate-900" : "text-[#FFFDF8]"}`}>
                              {prog.modules_count}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/program/${prog.id}`, { state: { program: prog } });
                          }}
                          className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                            isLight
                              ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                              : "btn-sanctuary-gold"
                          }`}
                        >
                          <span>{statusMeta.ctaLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
