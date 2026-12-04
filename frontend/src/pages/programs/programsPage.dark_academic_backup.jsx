/* eslint-disable react-hooks/set-state-in-effect */
import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../../layout/mainLayout";
import api from "../../utils/axios";
import darkStudyBgAsset from "../../assets/Dark Academic Study Background.png";
import {
  Plus,
  BookOpen,
  Search,
  Eye,
  Pencil,
  Trash2,
  MoreVertical,
  Loader2,
  Layers,
  CheckCircle2,
  FileEdit,
  LayoutGrid,
  Clock,
  Tag,
  FolderOpen,
  Filter,
  ArrowRight,
  Sparkles,
  X,
} from "lucide-react";

// Auto-discovers your uploaded finalized dark study image in src/ or falls back to public/
const STUDY_BG_ASSETS = import.meta.glob("/src/**/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
});

function resolveDarkStudyBackground() {
  if (typeof darkStudyBgAsset !== "undefined" && darkStudyBgAsset) return darkStudyBgAsset;
  const match = Object.entries(STUDY_BG_ASSETS).find(([path]) =>
    /dark.*study|midnight.*study|elegant.*study|academic.*study|library|sanctuary/i.test(
      path
    )
  );
  return match ? match[1] : "/Dark Academic Study Background.png";
}

const DEFAULT_STUDY_BG = resolveDarkStudyBackground();

const FALLBACK_PROGRAMS = [
  {
    id: 1,
    title: "Client Relationships",
    type: "Mandatory",
    duration: "30 Mins",
    category: "Client Success",
    status: "Published",
    modules_count: 3,
    tags: ["client relationships", "building client trust", "client management"],
    thumbnail:
      "https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=900&q=80",
    description:
      "Master consultative communication, long-term stakeholder trust, and executive client management.",
  },
];

function normalizeProgram(p, idx) {
  const rawStatus = String(
    p.status || (p.is_published === false ? "Draft" : "Published")
  );
  const status = rawStatus.toLowerCase().includes("draft")
    ? "Draft"
    : "Published";

  const rawTags = Array.isArray(p.tags)
    ? p.tags
    : typeof p.tags === "string"
    ? p.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  return {
    id: p.id ?? p.program_id ?? idx + 1,
    title: p.title || p.name || p.program_name || `Program #${idx + 1}`,
    type: p.type || p.program_type || "Mandatory",
    duration:
      p.duration ||
      (p.duration_minutes ? `${p.duration_minutes} Mins` : "30 Mins"),
    category: p.category || p.category_name || "General",
    status,
    modules_count: Number(
      p.modules_count ??
        p.module_count ??
        (Array.isArray(p.modules) ? p.modules.length : 0)
    ),
    tags: rawTags,
    thumbnail:
      p.thumbnail || p.thumbnail_url || p.cover_image || p.image_url || "",
    description: p.description || "",
  };
}

export default function ProgramsManagement({
  backgroundSrc = DEFAULT_STUDY_BG,
}) {
  const navigate = useNavigate();

  const [bgSrc, setBgSrc] = useState(backgroundSrc);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const [openMenuId, setOpenMenuId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  useEffect(() => {
    let active = true;

    const fetchPrograms = async () => {
      setLoading(true);
      const endpoints = ["/programs", "/admin/programs", "/courses"];

      for (const ep of endpoints) {
        try {
          const res = await api.get(ep, { params: { _t: Date.now() } });
          const list =
            res.data?.programs ||
            res.data?.data ||
            res.data?.items ||
            (Array.isArray(res.data) ? res.data : null);

          if (Array.isArray(list)) {
            if (active) {
              setPrograms(list.map(normalizeProgram));
              setLoading(false);
            }
            return;
          }
        } catch {
          // Try next endpoint
        }
      }

      if (active) {
        setPrograms(FALLBACK_PROGRAMS);
        setLoading(false);
      }
    };

    fetchPrograms();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = programs.length;
    const published = programs.filter((p) => p.status === "Published").length;
    const drafts = programs.filter((p) => p.status === "Draft").length;
    const totalModules = programs.reduce(
      (sum, p) => sum + Number(p.modules_count || 0),
      0
    );
    return { total, published, drafts, totalModules };
  }, [programs]);

  const allTags = useMemo(() => {
    const set = new Set();
    programs.forEach((p) => (p.tags || []).forEach((t) => set.add(t)));
    return Array.from(set);
  }, [programs]);

  const allCategories = useMemo(
    () => Array.from(new Set(programs.map((p) => p.category).filter(Boolean))),
    [programs]
  );

  const filteredPrograms = useMemo(() => {
    return programs.filter((p) => {
      if (selectedStatus !== "ALL" && p.status !== selectedStatus) return false;
      if (selectedCategory !== "ALL" && p.category !== selectedCategory)
        return false;
      if (selectedTag !== "ALL" && !(p.tags || []).includes(selectedTag))
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          String(p.type || "").toLowerCase().includes(q) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [programs, searchQuery, selectedTag, selectedCategory, selectedStatus]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/programs/${deleteTarget.id}`);
    } catch {
      // Optimistically remove from view
    } finally {
      setPrograms((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <MainLayout>
      {/* overflow-x-clip preserves position:sticky while blocking horizontal scroll */}
      <div className="-m-4 sm:-m-6 min-h-[calc(100vh-4rem)] relative overflow-x-clip text-[#FAF5EA] font-sans selection:bg-[#F5C451] selection:text-[#0B0E17]">
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&display=swap');

          .font-classical {
            font-family: "Playfair Display", Georgia, Cambria, "Times New Roman", serif;
          }

          /* 1. PERFECTED VIEWPORT-LOCKED STUDY BACKGROUND LAYER */
          .study-sticky-backdrop {
            position: sticky;
            top: 0;
            height: calc(100vh - 4rem);
            width: 100%;
            z-index: 0;
            overflow: hidden;
            pointer-events: none;
            background-color: #080B14;
          }

          .study-bg-photo {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: 78% 88%;
            filter: brightness(1.12) contrast(1.06) saturate(1.08);
          }

          /* Balanced directional scrim: preserves glowing banker lamp, shelves,
             embossed books, notebook & antique globe while keeping left/top legible */
          .study-directional-scrim {
            position: absolute;
            inset: 0;
            background:
              radial-gradient(ellipse 42% 40% at 86% 58%, rgba(251, 191, 36, 0.1) 0%, transparent 66%),
              linear-gradient(
                114deg,
                rgba(6, 9, 18, 0.56) 0%,
                rgba(7, 11, 21, 0.36) 44%,
                rgba(8, 11, 20, 0.12) 74%,
                rgba(8, 11, 20, 0.05) 100%
              ),
              linear-gradient(
                180deg,
                rgba(6, 9, 18, 0.44) 0%,
                rgba(6, 9, 18, 0.1) 36%,
                rgba(6, 9, 18, 0.22) 100%
              );
          }

          @keyframes warmLampPulse {
            0%, 100% { opacity: 0.24; transform: scale(1); }
            50%      { opacity: 0.42; transform: scale(1.06); }
          }
          .study-lamp-bloom {
            position: absolute;
            top: 6%;
            right: 2%;
            width: 400px;
            height: 400px;
            border-radius: 9999px;
            background: radial-gradient(
              circle,
              rgba(251, 191, 36, 0.24) 0%,
              rgba(217, 119, 6, 0.08) 46%,
              transparent 72%
            );
            filter: blur(50px);
            animation: warmLampPulse 10s ease-in-out infinite;
          }

          /* Pull foreground cleanly over the sticky backdrop */
          .study-foreground-stage {
            position: relative;
            z-index: 10;
            margin-top: calc(-1 * (100vh - 4rem));
          }

          /* 2. HIGHLIGHTED HEADER & FILTER SHELLS */
          .sanctuary-header-shell {
            background: linear-gradient(
              135deg,
              rgba(13, 18, 34, 0.88) 0%,
              rgba(19, 25, 44, 0.84) 56%,
              rgba(31, 23, 15, 0.86) 100%
            );
            backdrop-filter: blur(18px);
            -webkit-backdrop-filter: blur(18px);
            border: 2px solid rgba(245, 196, 81, 0.68);
            box-shadow:
              0 18px 44px rgba(0, 0, 0, 0.72),
              0 0 28px -10px rgba(245, 196, 81, 0.35),
              inset 0 1px 0 rgba(254, 243, 199, 0.38);
          }

          .sanctuary-filter-shell {
            background: rgba(11, 16, 29, 0.86);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1.5px solid rgba(245, 196, 81, 0.5);
            box-shadow:
              0 14px 34px rgba(0, 0, 0, 0.65),
              inset 0 1px 0 rgba(254, 243, 199, 0.16);
          }

          /* 3. HIGHLIGHTED LUMINOUS CLASSICAL KPI CARDS */
          @keyframes kpiGlowDrift {
            0%, 100% { transform: translate3d(-12%, -8%, 0) scale(0.96); opacity: 0.44; }
            50%      { transform: translate3d(24%, 10%, 0) scale(1.1);   opacity: 0.78; }
          }

          .highlighted-kpi-card {
            position: relative;
            isolation: isolate;
            overflow: hidden;
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.24s ease, box-shadow 0.24s ease;
          }
          .highlighted-kpi-card:hover {
            transform: translateY(-4px);
          }

          .kpi-radiant-wave {
            position: absolute;
            width: 78%;
            height: 125%;
            top: -24%;
            left: -14%;
            border-radius: 9999px;
            pointer-events: none;
            z-index: 0;
            filter: blur(34px);
            animation: kpiGlowDrift 9.5s ease-in-out infinite;
          }

          /* KPI 1: Illuminated Oxford Navy + 24K Antique Gold */
          .hkpi-navy {
            background: linear-gradient(145deg, rgba(31, 44, 86, 0.92) 0%, rgba(14, 20, 42, 0.94) 100%);
            border: 2px solid #F5C451;
            box-shadow:
              0 16px 36px rgba(0, 0, 0, 0.72),
              0 0 26px -6px rgba(245, 196, 81, 0.42),
              inset 0 1px 0 rgba(254, 249, 195, 0.4);
          }
          .hkpi-navy:hover {
            border-color: #FEF08A;
            box-shadow: 0 20px 42px rgba(0, 0, 0, 0.8), 0 0 34px -4px rgba(250, 204, 21, 0.55);
          }
          .hkpi-navy .kpi-radiant-wave {
            background: radial-gradient(circle, rgba(250, 204, 21, 0.4) 0%, rgba(99, 102, 241, 0.2) 52%, transparent 72%);
          }

          /* KPI 2: Illuminated Botanical Emerald */
          .hkpi-emerald {
            background: linear-gradient(145deg, rgba(16, 74, 58, 0.92) 0%, rgba(8, 36, 29, 0.94) 100%);
            border: 2px solid #34D399;
            box-shadow:
              0 16px 36px rgba(0, 0, 0, 0.72),
              0 0 26px -6px rgba(52, 211, 153, 0.42),
              inset 0 1px 0 rgba(167, 243, 208, 0.4);
          }
          .hkpi-emerald:hover {
            border-color: #A7F3D0;
            box-shadow: 0 20px 42px rgba(0, 0, 0, 0.8), 0 0 34px -4px rgba(52, 211, 153, 0.56);
          }
          .hkpi-emerald .kpi-radiant-wave {
            background: radial-gradient(circle, rgba(52, 211, 153, 0.42) 0%, rgba(16, 185, 129, 0.2) 52%, transparent 72%);
          }

          /* KPI 3: Illuminated Warm Banker-Lamp Amber */
          .hkpi-amber {
            background: linear-gradient(145deg, rgba(84, 52, 16, 0.92) 0%, rgba(36, 22, 8, 0.94) 100%);
            border: 2px solid #FBBF24;
            box-shadow:
              0 16px 36px rgba(0, 0, 0, 0.72),
              0 0 26px -6px rgba(251, 191, 36, 0.42),
              inset 0 1px 0 rgba(254, 240, 138, 0.4);
          }
          .hkpi-amber:hover {
            border-color: #FDE68A;
            box-shadow: 0 20px 42px rgba(0, 0, 0, 0.8), 0 0 34px -4px rgba(251, 191, 36, 0.56);
          }
          .hkpi-amber .kpi-radiant-wave {
            background: radial-gradient(circle, rgba(253, 224, 71, 0.4) 0%, rgba(217, 119, 6, 0.22) 52%, transparent 72%);
          }

          /* KPI 4: Illuminated Leather Burgundy & Rose-Brass */
          .hkpi-burgundy {
            background: linear-gradient(145deg, rgba(78, 26, 54, 0.92) 0%, rgba(34, 12, 26, 0.94) 100%);
            border: 2px solid #F2A985;
            box-shadow:
              0 16px 36px rgba(0, 0, 0, 0.72),
              0 0 26px -6px rgba(242, 169, 133, 0.38),
              inset 0 1px 0 rgba(254, 226, 208, 0.36);
          }
          .hkpi-burgundy:hover {
            border-color: #FDE4CF;
            box-shadow: 0 20px 42px rgba(0, 0, 0, 0.8), 0 0 34px -4px rgba(242, 169, 133, 0.54);
          }
          .hkpi-burgundy .kpi-radiant-wave {
            background: radial-gradient(circle, rgba(244, 114, 182, 0.34) 0%, rgba(242, 169, 133, 0.2) 52%, transparent 72%);
          }

          /* 4. HIGHLIGHTED PROGRAM FOLIO SUB-TAB CARDS (MAXIMUM PROMINENCE) */
          .highlighted-program-card {
            position: relative;
            background: linear-gradient(
              168deg,
              rgba(16, 22, 39, 0.95) 0%,
              rgba(10, 14, 26, 0.97) 58%,
              rgba(18, 15, 22, 0.97) 100%
            );
            backdrop-filter: blur(22px);
            -webkit-backdrop-filter: blur(22px);
            border: 2px solid rgba(245, 196, 81, 0.82);
            box-shadow:
              0 24px 58px rgba(0, 0, 0, 0.88),
              0 0 30px -6px rgba(245, 196, 81, 0.36),
              inset 0 1px 0 rgba(255, 251, 235, 0.4);
            transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.26s ease, box-shadow 0.26s ease;
          }
          .highlighted-program-card:hover {
            transform: translateY(-6px);
            border-color: #FEF08A;
            box-shadow:
              0 30px 68px rgba(0, 0, 0, 0.94),
              0 0 42px -4px rgba(250, 204, 21, 0.54),
              inset 0 1px 0 #FFFFFF;
          }

          /* Gleaming Brushed-Brass Primary Button with Hover Sheen */
          .btn-sanctuary-gold {
            position: relative;
            overflow: hidden;
            background: linear-gradient(180deg, #FDE68A 0%, #E5B342 52%, #B6801C 100%);
            border: 1.5px solid #FFFBEB;
            color: #100B04;
            box-shadow:
              0 6px 20px rgba(234, 179, 8, 0.42),
              inset 0 1px 1px rgba(255, 255, 255, 0.85);
            transition: transform 0.18s ease, filter 0.18s ease, box-shadow 0.18s ease;
          }
          .btn-sanctuary-gold::after {
            content: "";
            position: absolute;
            top: -20%;
            bottom: -20%;
            left: -70%;
            width: 45%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.65), transparent);
            transform: skewX(-24deg);
            transition: left 0.52s cubic-bezier(0.22, 1, 0.36, 1);
            pointer-events: none;
          }
          .btn-sanctuary-gold:hover {
            filter: brightness(1.06);
            transform: translateY(-1px);
            box-shadow:
              0 10px 26px rgba(250, 204, 21, 0.56),
              inset 0 1px 1px #FFFFFF;
          }
          .btn-sanctuary-gold:hover::after {
            left: 130%;
          }
        `}</style>

        {/* ===================================================================
            PERFECTLY POSITIONED STICKY STUDY SANCTUARY BACKDROP
        =================================================================== */}
        <div className="study-sticky-backdrop" aria-hidden="true">
          <img
            src={bgSrc}
            alt=""
            onError={() => {
              if (bgSrc !== "/Dark Academic Study Background.png") {
                setBgSrc("/Dark Academic Study Background.png");
              }
            }}
            className="study-bg-photo"
          />
          <div className="study-directional-scrim" />
          <div className="study-lamp-bloom" />
        </div>

        {/* ===================================================================
            FOREGROUND STAGE
        =================================================================== */}
        <div className="study-foreground-stage p-5 sm:p-7 space-y-6">
          {/* 1. HEADER */}
          <header className="sanctuary-header-shell rounded-3xl px-6 sm:px-7 py-5 flex flex-wrap items-center justify-between gap-4 relative overflow-hidden">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#FEF08A] to-transparent" />

            <div className="flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#33240F] via-[#1B223D] to-[#0D101D] border-2 border-[#F5C451] shadow-[0_8px_22px_rgba(0,0,0,0.7),0_0_16px_rgba(245,196,81,0.3)] flex items-center justify-center shrink-0">
                <BookOpen className="w-6 h-6 text-[#FEF08A]" />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[10.5px] font-black uppercase tracking-[0.26em] text-[#FDE68A]">
                    ACADEMIC STUDY SANCTUARY
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#114233]/90 text-[#86EFAC] border border-[#34D399]/60 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-[#FEF08A]" />
                    <span>Dark Study Mode</span>
                  </span>
                </div>

                <h1 className="font-classical text-2xl sm:text-[32px] font-bold tracking-tight text-white leading-tight mt-0.5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
                  Programs Management
                </h1>

                <p className="text-xs sm:text-sm text-[#DBD3C3] font-medium mt-0.5">
                  Explore courses, curate syllabus tracks, and craft
                  enterprise-grade learning journeys.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate("/programs/create")}
              className="btn-sanctuary-gold px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer ml-auto"
            >
              <Plus className="w-4 h-4 stroke-[2.8]" />
              <span>Create Program</span>
            </button>
          </header>

          {/* 2. 4 HIGHLIGHTED LUMINOUS KPI CARDS */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                key: "ALL",
                label: "Total Programs",
                value: stats.total,
                sub: "All Platform Curricula",
                cls: "hkpi-navy",
                iconCls:
                  "bg-gradient-to-br from-[#FDE68A] to-[#D4A138] text-[#100C06] shadow-[0_6px_16px_rgba(245,196,81,0.4)]",
                barCls: "from-[#D4AF37] via-[#FEF08A] to-[#FFFFFF]",
                icon: <LayoutGrid className="w-5 h-5" />,
                filterable: true,
              },
              {
                key: "Published",
                label: "Published",
                value: stats.published,
                sub: `${stats.published} Live & Enrolled`,
                cls: "hkpi-emerald",
                iconCls:
                  "bg-gradient-to-br from-[#6EE7B7] to-[#10B981] text-[#051B14] shadow-[0_6px_16px_rgba(52,211,153,0.4)]",
                barCls: "from-[#10B981] via-[#6EE7B7] to-[#ECFDF5]",
                icon: <CheckCircle2 className="w-5 h-5" />,
                filterable: true,
              },
              {
                key: "Draft",
                label: "Drafts",
                value: stats.drafts,
                sub:
                  stats.drafts === 0
                    ? "Queue 100% Cleared"
                    : "In Editorial Review",
                cls: "hkpi-amber",
                iconCls:
                  "bg-gradient-to-br from-[#FEF08A] to-[#F59E0B] text-[#180E04] shadow-[0_6px_16px_rgba(251,191,36,0.4)]",
                barCls: "from-[#D97706] via-[#FDE047] to-[#FFFBEB]",
                icon: <FileEdit className="w-5 h-5" />,
                filterable: true,
              },
              {
                key: "MODULES",
                label: "Total Modules",
                value: stats.totalModules,
                sub: "Across All Programs",
                cls: "hkpi-burgundy",
                iconCls:
                  "bg-gradient-to-br from-[#FDE4CF] to-[#E59872] text-[#220B14] shadow-[0_6px_16px_rgba(242,169,133,0.38)]",
                barCls: "from-[#C05C7E] via-[#F2A985] to-[#FFF5EE]",
                icon: <Layers className="w-5 h-5" />,
                filterable: false,
              },
            ].map((card, idx) => {
              const isSelected =
                card.filterable && selectedStatus === card.key;

              return (
                <div
                  key={card.key}
                  onClick={() => {
                    if (!card.filterable) return;
                    setSelectedStatus(
                      selectedStatus === card.key ? "ALL" : card.key
                    );
                  }}
                  className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 select-none highlighted-kpi-card ${
                    card.cls
                  } ${card.filterable ? "cursor-pointer" : ""} ${
                    isSelected ? "ring-2 ring-white" : ""
                  }`}
                >
                  <div
                    className="kpi-radiant-wave"
                    style={{ animationDelay: `${idx * -2.3}s` }}
                  />

                  <div className="flex items-start justify-between gap-3 relative z-10">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#F5EFE2] block">
                        {card.label}
                      </span>
                      <span className="font-classical text-4xl font-extrabold text-white leading-none mt-2 block drop-shadow-[0_3px_10px_rgba(0,0,0,0.75)]">
                        {card.value}
                      </span>
                    </div>

                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconCls}`}
                    >
                      {card.icon}
                    </div>
                  </div>

                  <div className="space-y-2.5 relative z-10">
                    <div className="w-full h-1 rounded-full bg-black/55 overflow-hidden">
                      <div
                        className={`h-full w-full rounded-full bg-gradient-to-r ${card.barCls}`}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#EFE9DC] font-semibold truncate">
                        {card.sub}
                      </span>
                      {card.filterable && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                            isSelected
                              ? "bg-[#FEF08A] text-[#100C06]"
                              : "bg-black/60 border border-white/30 text-white"
                          }`}
                        >
                          {isSelected ? "• Active" : "Filter →"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          {/* 3. SEARCH & FILTER DOCK */}
          <section className="sanctuary-filter-shell rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[230px]">
              <Search className="w-4 h-4 text-[#FDE68A] absolute left-4 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search programs by title, type, or syllabus tag..."
                className="w-full rounded-xl bg-[#070B16]/92 border border-[#F5C451]/45 focus:border-[#FEF08A] pl-11 pr-4 py-2.5 text-xs font-semibold text-white placeholder-[#9DA3B5] outline-none transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex items-center">
                <Tag className="w-3.5 h-3.5 text-[#FDE68A] absolute left-3 pointer-events-none" />
                <select
                  value={selectedTag}
                  onChange={(e) => setSelectedTag(e.target.value)}
                  className="rounded-xl bg-[#070B16]/92 border border-[#F5C451]/35 hover:border-[#FEF08A] focus:border-[#FEF08A] pl-8 pr-7 py-2.5 text-xs font-bold text-[#FAF5EA] outline-none cursor-pointer transition"
                >
                  <option value="ALL" className="bg-[#0B0F1C]">
                    All Tags
                  </option>
                  {allTags.map((t) => (
                    <option key={t} value={t} className="bg-[#0B0F1C]">
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative flex items-center">
                <FolderOpen className="w-3.5 h-3.5 text-[#FDE68A] absolute left-3 pointer-events-none" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="rounded-xl bg-[#070B16]/92 border border-[#F5C451]/35 hover:border-[#FEF08A] focus:border-[#FEF08A] pl-8 pr-7 py-2.5 text-xs font-bold text-[#FAF5EA] outline-none cursor-pointer transition"
                >
                  <option value="ALL" className="bg-[#0B0F1C]">
                    All Categories
                  </option>
                  {allCategories.map((c) => (
                    <option key={c} value={c} className="bg-[#0B0F1C]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative flex items-center">
                <Filter className="w-3.5 h-3.5 text-[#FDE68A] absolute left-3 pointer-events-none" />
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="rounded-xl bg-[#070B16]/92 border border-[#F5C451]/35 hover:border-[#FEF08A] focus:border-[#FEF08A] pl-8 pr-7 py-2.5 text-xs font-bold text-[#FAF5EA] outline-none cursor-pointer transition"
                >
                  <option value="ALL" className="bg-[#0B0F1C]">
                    All Statuses
                  </option>
                  <option value="Published" className="bg-[#0B0F1C]">
                    Published
                  </option>
                  <option value="Draft" className="bg-[#0B0F1C]">
                    Draft
                  </option>
                </select>
              </div>
            </div>
          </section>

          {/* 4. HIGHLIGHTED PROGRAM FOLIO CARDS */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 rounded-3xl bg-[#0B0F1C]/90 backdrop-blur-xl border-2 border-[#F5C451]/50">
              <Loader2 className="w-8 h-8 text-[#FEF08A] animate-spin" />
              <span className="text-xs font-bold text-[#E5DEC9] tracking-wide">
                Curating your academic program library...
              </span>
            </div>
          ) : filteredPrograms.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-3xl bg-[#0B0F1C]/92 backdrop-blur-xl border-2 border-[#F5C451]/55 space-y-3 max-w-xl">
              <BookOpen className="w-9 h-9 text-[#FDE68A] mx-auto" />
              <h3 className="font-classical text-xl font-bold text-white">
                No Programs Match Your Selection
              </h3>
              <p className="text-xs text-[#CFC8B9]">
                Adjust your filters or create a new enterprise curriculum track.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedTag("ALL");
                  setSelectedCategory("ALL");
                  setSelectedStatus("ALL");
                }}
                className="btn-sanctuary-gold px-4 py-2 rounded-xl text-xs font-black cursor-pointer mt-2"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-16">
              {filteredPrograms.map((prog) => {
                const isPublished = prog.status === "Published";
                const isMenuOpen = openMenuId === prog.id;

                return (
                  <article
                    key={prog.id}
                    onClick={() =>
                      navigate(`/programs/${prog.id}`, { state: { program: prog } })
                    }
                    className="highlighted-program-card group rounded-3xl overflow-hidden flex flex-col justify-between cursor-pointer"
                  >
                    {/* Crisp Antique-Gold Corner Bookplate Accents */}
                    <span className="pointer-events-none absolute top-2.5 left-2.5 w-4 h-4 border-t-2 border-l-2 border-[#FEF08A] rounded-tl-md z-20" />
                    <span className="pointer-events-none absolute top-2.5 right-2.5 w-4 h-4 border-t-2 border-r-2 border-[#FEF08A] rounded-tr-md z-20" />

                    {/* Cover Thumbnail */}
                    <div className="relative h-46 w-full overflow-hidden bg-[#131829]">
                      {prog.thumbnail ? (
                        <img
                          src={prog.thumbnail}
                          alt={prog.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1C223B] via-[#131729] to-[#261A10]">
                          <BookOpen className="w-12 h-12 text-[#FDE68A]/70" />
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F1B] via-[#0B0F1B]/25 to-black/20" />

                      {/* Status Seal Badge */}
                      <div className="absolute top-4 left-4 z-10">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.14em] inline-flex items-center gap-1.5 shadow-lg ${
                            isPublished
                              ? "bg-[#10B981] text-[#041A13] border border-[#A7F3D0]"
                              : "bg-[#F59E0B] text-[#1C0F02] border border-[#FEF08A]"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isPublished ? "bg-[#041A13]" : "bg-[#1C0F02]"
                            }`}
                          />
                          <span>{prog.status}</span>
                        </span>
                      </div>

                      {/* Three-Dot Context Menu */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-4 right-4 z-20"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId(isMenuOpen ? null : prog.id)
                          }
                          aria-label="Program options"
                          className="w-8 h-8 rounded-full bg-[#090C15]/90 hover:bg-[#1B233C] border border-[#F5C451]/75 text-white flex items-center justify-center cursor-pointer transition"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 top-10 w-40 rounded-2xl bg-[#0B0F1D] border-2 border-[#F5C451]/75 shadow-[0_16px_42px_rgba(0,0,0,0.94)] p-1.5 space-y-1 z-30">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                navigate(`/programs/${prog.id}`, {
                                  state: { program: prog },
                                });
                              }}
                              className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#FEF08A]" />
                              <span>View Program</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                navigate(`/programs/${prog.id}/edit`);
                              }}
                              className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#6EE7B7]" />
                              <span>Edit Syllabus</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDeleteTarget(prog);
                              }}
                              className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-rose-300 hover:bg-rose-500/15 flex items-center gap-2 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Gilded Hairline Divider */}
                    <div className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#F5C451]/75 to-transparent" />

                    {/* Highlighted Folio Body */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div>
                          <h2 className="font-classical text-[22px] font-bold text-white group-hover:text-[#FEF08A] transition tracking-tight">
                            {prog.title}
                          </h2>
                          <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs font-semibold text-[#D6CFBE]">
                            <span className="inline-flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-[#F5C451]" />
                              <span>{prog.type}</span>
                            </span>
                            <span className="text-[#F5C451]/70">•</span>
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#F5C451]" />
                              <span>{prog.duration}</span>
                            </span>
                          </div>
                        </div>

                        {prog.tags && prog.tags.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {prog.tags.slice(0, 4).map((t) => (
                              <span
                                key={t}
                                className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-[#19203A] text-[#F5EFE2] border border-[#F5C451]/45"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Footer Strip */}
                      <div className="pt-3.5 border-t border-[#F5C451]/30 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-[#181F38] border border-[#F5C451]/60 flex items-center justify-center">
                            <Layers className="w-4 h-4 text-[#FEF08A]" />
                          </div>
                          <div>
                            <span className="text-[9.5px] font-black uppercase tracking-[0.16em] text-[#B8B0A0] block leading-none">
                              Modules
                            </span>
                            <span className="text-sm font-black text-white mt-0.5 block">
                              {prog.modules_count}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/programs/${prog.id}`, {
                              state: { program: prog },
                            });
                          }}
                          className="btn-sanctuary-gold px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>View Program</span>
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

        {/* Delete Confirmation Modal */}
        {deleteTarget && (
          <div
            onClick={() => !deleting && setDeleteTarget(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl p-6 bg-[#0C101E] border-2 border-[#F5C451]/75 shadow-[0_24px_65px_rgba(0,0,0,0.92)] space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-300 block">
                    Confirm Removal
                  </span>
                  <h3 className="font-classical text-xl font-bold text-white mt-0.5">
                    Delete &ldquo;{deleteTarget.title}&rdquo;?
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[#D6CFBE] leading-relaxed">
                This removes the program syllabus and its{" "}
                {deleteTarget.modules_count} module(s) from the active catalog.
                This action cannot be undone.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 border border-white/20 text-xs font-bold text-white hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-extrabold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {deleting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>{deleting ? "Deleting..." : "Delete Program"}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}