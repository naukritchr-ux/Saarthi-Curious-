/* eslint-disable react-hooks/set-state-in-effect */
import React, { useEffect, useState, useMemo } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import MainLayout from "../../layout/mainLayout";
import api from "../../utils/axios";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Layers,
  Pencil,
  Plus,
  PlayCircle,
  FileText,
  HelpCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Award,
  Users,
  Settings,
  Sparkles,
  Loader2,
  Trash2,
  Save,
} from "lucide-react";

const FALLBACK_PROGRAM_DETAIL = {
  id: 1,
  title: "Client Relationships",
  type: "Mandatory",
  duration: "30 Mins",
  category: "Client Success",
  status: "Published",
  curos_reward: 85,
  enrolled_count: 15,
  completion_rate: 67,
  tags: ["client relationships", "building client trust", "client management"],
  description:
    "Master consultative communication, executive trust-building, and structured client lifecycle management across enterprise accounts.",
  outcomes: [
    "Establish rapid executive credibility during client discovery calls",
    "Resolve friction proactively using structured retention frameworks",
    "Deliver measurable quarterly value reviews and account expansions",
  ],
  modules: [
    {
      id: 101,
      title: "Module 1: Foundations of Executive Client Trust",
      duration: "10 Mins",
      summary: "Core communication habits and consultative listening models.",
      lessons: [
        { id: 1001, title: "Understanding Stakeholder Priorities", type: "video", duration: "6 Mins", status: "Active" },
        { id: 1002, title: "Discovery Call Blueprint (PDF)", type: "document", duration: "4 Mins", status: "Active" },
      ],
    },
    {
      id: 102,
      title: "Module 2: Managing Friction & Retention Signals",
      duration: "12 Mins",
      summary: "Early risk detection and de-escalation frameworks.",
      lessons: [
        { id: 1003, title: "Handling Escalations with Poise", type: "video", duration: "7 Mins", status: "Active" },
        { id: 1004, title: "Retention Knowledge Check", type: "quiz", duration: "5 Mins", status: "Active" },
      ],
    },
    {
      id: 103,
      title: "Module 3: Practical Application & Value Reviews",
      duration: "8 Mins",
      summary: "Applied scenario evaluation for final program certification.",
      lessons: [
        { id: 1005, title: "Executive Account Review Case Study", type: "application", duration: "8 Mins", status: "Active" },
      ],
    },
  ],
};

function getLessonIcon(type) {
  const t = String(type || "").toLowerCase();
  if (t.includes("video")) return <PlayCircle className="w-4 h-4 text-[#F5C451]" />;
  if (t.includes("quiz")) return <HelpCircle className="w-4 h-4 text-[#6EE7B7]" />;
  if (t.includes("app")) return <Award className="w-4 h-4 text-[#F2A985]" />;
  return <FileText className="w-4 h-4 text-[#BAE6FD]" />;
}

export default function ProgramDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [program, setProgram] = useState(
    location.state?.program
      ? { ...FALLBACK_PROGRAM_DETAIL, ...location.state.program }
      : FALLBACK_PROGRAM_DETAIL
  );
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("curriculum"); // 'curriculum' | 'overview' | 'settings'
  const [expandedModules, setExpandedModules] = useState({ 101: true });
  const [toast, setToast] = useState(null);

  // Editable settings state
  const [editTitle, setEditTitle] = useState("");
  const [editStatus, setEditStatus] = useState("Published");
  const [editType, setEditType] = useState("Mandatory");
  const [editDuration, setEditDuration] = useState("30 Mins");
  const [saving, setSaving] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    let active = true;
    const fetchDetail = async () => {
      setLoading(true);
      const endpoints = [`/programs/${id}`, `/admin/programs/${id}`];

      for (const ep of endpoints) {
        try {
          const res = await api.get(ep, { params: { _t: Date.now() } });
          const data = res.data?.program || res.data?.data || res.data;
          if (data && (data.title || data.name)) {
            if (active) {
              const normalized = {
                ...FALLBACK_PROGRAM_DETAIL,
                ...data,
                title: data.title || data.name,
                status: String(data.status || "Published")
                  .toLowerCase()
                  .includes("draft")
                  ? "Draft"
                  : "Published",
                modules:
                  Array.isArray(data.modules) && data.modules.length > 0
                    ? data.modules
                    : FALLBACK_PROGRAM_DETAIL.modules,
              };
              setProgram(normalized);
              setEditTitle(normalized.title);
              setEditStatus(normalized.status);
              setEditType(normalized.type || "Mandatory");
              setEditDuration(normalized.duration || "30 Mins");
              if (normalized.modules[0]?.id) {
                setExpandedModules({ [normalized.modules[0].id]: true });
              }
              setLoading(false);
            }
            return;
          }
        } catch {
          // Try next endpoint
        }
      }

      if (active) {
        setEditTitle(program.title);
        setEditStatus(program.status || "Published");
        setEditType(program.type || "Mandatory");
        setEditDuration(program.duration || "30 Mins");
        setLoading(false);
      }
    };

    fetchDetail();
    return () => {
      active = false;
    };
  }, [id]);

  const totalLessons = useMemo(() => {
    return (program.modules || []).reduce(
      (sum, m) => sum + (Array.isArray(m.lessons) ? m.lessons.length : 0),
      0
    );
  }, [program.modules]);

  const toggleModule = (modId) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const handleAddQuickModule = () => {
    const nextIdx = (program.modules?.length || 0) + 1;
    const newMod = {
      id: Date.now(),
      title: `Module ${nextIdx}: New Syllabus Chapter`,
      duration: "10 Mins",
      summary: "Configure video lessons, readings, and assessments for this module.",
      lessons: [
        {
          id: Date.now() + 1,
          title: "Introductory Video Lesson",
          type: "video",
          duration: "10 Mins",
          status: "Draft",
        },
      ],
    };
    setProgram((prev) => ({
      ...prev,
      modules: [...(prev.modules || []), newMod],
    }));
    setExpandedModules((prev) => ({ ...prev, [newMod.id]: true }));
    showToast(`Added ${newMod.title}`);
  };

  const handleRemoveModule = (modId) => {
    setProgram((prev) => ({
      ...prev,
      modules: (prev.modules || []).filter((m) => m.id !== modId),
    }));
    showToast("Removed module from syllabus");
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    const patch = {
      title: editTitle.trim() || program.title,
      status: editStatus,
      type: editType,
      duration: editDuration,
    };

    try {
      await api.patch(`/programs/${id}`, patch);
    } catch {
      // Optimistically persist locally
    } finally {
      setProgram((prev) => ({ ...prev, ...patch }));
      setSaving(false);
      showToast("Saved program configuration");
    }
  };

  const isPublished = program.status === "Published";

  return (
    <MainLayout>
      {/* CLEAN OBSIDIAN DARK WORKSPACE (NO PHOTO BACKGROUND INSIDE PROGRAM SUB-TAB) */}
      <div className="-m-4 sm:-m-6 p-5 sm:p-7 min-h-[calc(100vh-4rem)] program-inner-canvas text-[#FAF5EA] font-sans space-y-6 selection:bg-[#F5C451] selection:text-[#0B0E17]">
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&display=swap');

          .font-classical {
            font-family: "Playfair Display", Georgia, Cambria, "Times New Roman", serif;
          }

          /* Clean, distraction-free dark academia canvas (No background image) */
          .program-inner-canvas {
            background-color: #060912;
            background-image:
              radial-gradient(ellipse 55% 28% at 50% 0%, rgba(245, 196, 81, 0.08) 0%, transparent 72%),
              linear-gradient(180deg, #090D1A 0%, #060811 100%);
          }

          /* Themed Inner Panels */
          .inner-folio-panel {
            background: linear-gradient(160deg, #101628 0%, #0A0E1B 60%, #080B14 100%);
            border: 1.5px solid rgba(245, 196, 81, 0.45);
            box-shadow:
              0 18px 44px rgba(0, 0, 0, 0.72),
              inset 0 1px 0 rgba(254, 243, 199, 0.2);
          }

          /* Themed Sub-Tab Bar */
          .inner-tabs-dock {
            background: #0B101E;
            border: 1.5px solid rgba(245, 196, 81, 0.35);
            box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.65);
          }
          .inner-tab-active {
            background: linear-gradient(180deg, #FDE68A 0%, #E5B342 55%, #B6801C 100%);
            color: #100B04;
            border: 1px solid #FFFBEB;
            box-shadow: 0 4px 14px rgba(234, 179, 8, 0.38);
          }
          .inner-tab-idle {
            color: #CFC8B8;
            border: 1px solid transparent;
            transition: color 0.18s ease, background-color 0.18s ease;
          }
          .inner-tab-idle:hover {
            color: #FEF08A;
            background: rgba(245, 196, 81, 0.1);
          }

          /* Themed Buttons (Matching ProgramsManagement) */
          .btn-inner-gold {
            background: linear-gradient(180deg, #FDE68A 0%, #E5B342 52%, #B6801C 100%);
            border: 1.5px solid #FFFBEB;
            color: #100B04;
            box-shadow: 0 6px 18px rgba(234, 179, 8, 0.36);
            transition: transform 0.16s ease, filter 0.16s ease;
          }
          .btn-inner-gold:hover {
            filter: brightness(1.06);
            transform: translateY(-1px);
          }

          .btn-inner-emerald {
            background: linear-gradient(180deg, #34D399 0%, #10B981 100%);
            border: 1.5px solid #A7F3D0;
            color: #041A13;
            box-shadow: 0 6px 18px rgba(16, 185, 129, 0.32);
            transition: transform 0.16s ease, filter 0.16s ease;
          }
          .btn-inner-emerald:hover {
            filter: brightness(1.06);
            transform: translateY(-1px);
          }

          .btn-inner-outline {
            background: #101628;
            border: 1.5px solid rgba(245, 196, 81, 0.48);
            color: #FAF5EA;
            transition: border-color 0.16s ease, color 0.16s ease, background-color 0.16s ease;
          }
          .btn-inner-outline:hover {
            border-color: #FEF08A;
            color: #FEF08A;
            background: #17203B;
          }

          /* Module Accordion Cards */
          .inner-module-card {
            background: linear-gradient(155deg, #0E1426 0%, #090D18 100%);
            border: 1.5px solid rgba(245, 196, 81, 0.42);
            transition: border-color 0.2s ease, box-shadow 0.2s ease;
          }
          .inner-module-card:hover {
            border-color: rgba(254, 240, 138, 0.78);
            box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
          }
        `}</style>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl bg-[#0C1120] border-2 border-[#F5C451] shadow-[0_14px_34px_rgba(0,0,0,0.9)] text-[#FEF08A] text-xs font-extrabold flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
            <span>{toast}</span>
          </div>
        )}

        {/* Top Breadcrumb & Primary Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate("/programs")}
            className="btn-inner-outline px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#F5C451]" />
            <span>Back to Programs</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => showToast("Opened learner preview mode")}
              className="btn-inner-emerald px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Learner View</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className="btn-inner-gold px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Program</span>
            </button>
          </div>
        </div>

        {/* Program Hero Summary Header */}
        <header className="inner-folio-panel rounded-3xl p-6 sm:p-7 space-y-5 relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#FEF08A]/80 to-transparent" />

          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.14em] inline-flex items-center gap-1.5 ${
                    isPublished
                      ? "bg-[#10B981] text-[#041A13]"
                      : "bg-[#F59E0B] text-[#1C0F02]"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  <span>{program.status}</span>
                </span>
                <span className="px-3 py-1 rounded-full text-[10.5px] font-bold bg-[#18203A] text-[#FDE68A] border border-[#F5C451]/40">
                  {program.category || "Enterprise Track"}
                </span>
                <span className="px-3 py-1 rounded-full text-[10.5px] font-bold bg-white/5 text-[#D8D0C0] border border-white/15">
                  {program.type}
                </span>
              </div>

              <h1 className="font-classical text-3xl sm:text-4xl font-bold text-white tracking-tight">
                {loading ? "Loading Program..." : program.title}
              </h1>

              <p className="text-xs sm:text-sm text-[#CFC8B9] leading-relaxed font-medium">
                {program.description}
              </p>
            </div>

            {/* Compact Inner Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
              {[
                { label: "Modules", val: program.modules?.length || 0, icon: <Layers className="w-4 h-4 text-[#FDE68A]" /> },
                { label: "Duration", val: program.duration, icon: <Clock className="w-4 h-4 text-[#6EE7B7]" /> },
                { label: "Reward", val: `${program.curos_reward || 85} Curos`, icon: <Award className="w-4 h-4 text-[#FBBF24]" /> },
                { label: "Learners", val: program.enrolled_count || 15, icon: <Users className="w-4 h-4 text-[#F2A985]" /> },
              ].map((m) => (
                <div
                  key={m.label}
                  className="px-4 py-3 rounded-2xl bg-[#070B16] border border-[#F5C451]/35 min-w-[110px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9.5px] font-black uppercase tracking-wider text-[#A8A090]">
                      {m.label}
                    </span>
                    {m.icon}
                  </div>
                  <span className="text-sm font-black text-white mt-1.5 block">
                    {m.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </header>

        {/* THEMED SUB-TABS NAVIGATION BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inner-tabs-dock inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl">
            {[
              { id: "curriculum", label: "Curriculum & Modules", icon: <Layers className="w-3.5 h-3.5" /> },
              { id: "overview", label: "Overview & Outcomes", icon: <BookOpen className="w-3.5 h-3.5" /> },
              { id: "settings", label: "Program Settings", icon: <Settings className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer ${
                  activeTab === tab.id ? "inner-tab-active" : "inner-tab-idle"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {activeTab === "curriculum" && (
            <button
              type="button"
              onClick={handleAddQuickModule}
              className="btn-inner-gold px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.6]" />
              <span>Add Module</span>
            </button>
          )}
        </div>

        {/* ===================================================================
            TAB 1: CURRICULUM & MODULES
        =================================================================== */}
        {activeTab === "curriculum" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-[#CFC8B9] px-1">
              <span>
                {(program.modules || []).length} Modules • {totalLessons} Total
                Lessons
              </span>
              <span className="text-[#FDE68A] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Click any module to expand lessons</span>
              </span>
            </div>

            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 inner-folio-panel rounded-3xl">
                <Loader2 className="w-7 h-7 text-[#FDE68A] animate-spin" />
                <span className="text-xs font-bold text-[#CFC8B9]">
                  Loading curriculum modules...
                </span>
              </div>
            ) : (
              <div className="space-y-3.5">
                {(program.modules || []).map((mod, idx) => {
                  const isOpen = Boolean(expandedModules[mod.id]);
                  const lessons = mod.lessons || [];

                  return (
                    <div
                      key={mod.id}
                      className="inner-module-card rounded-2xl overflow-hidden"
                    >
                      {/* Module Header Row */}
                      <div
                        onClick={() => toggleModule(mod.id)}
                        className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-[#1A213C] border border-[#F5C451]/65 text-[#FEF08A] font-classical font-bold text-sm flex items-center justify-center shrink-0">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-classical text-lg font-bold text-white truncate">
                              {mod.title}
                            </h3>
                            <p className="text-xs text-[#BEB7A8] font-medium truncate">
                              {mod.summary || `${lessons.length} lessons`}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 ml-auto">
                          <span className="px-2.5 py-1 rounded-lg bg-[#070B16] border border-[#F5C451]/30 text-[11px] font-bold text-[#FDE68A]">
                            {mod.duration || "10 Mins"}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-[#070B16] border border-white/15 text-[11px] font-bold text-slate-200">
                            {lessons.length} Lessons
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveModule(mod.id);
                            }}
                            title="Delete module"
                            className="w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300 flex items-center justify-center cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/15 flex items-center justify-center text-[#FDE68A]">
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Expanded Lessons */}
                      {isOpen && (
                        <div className="px-5 pb-5 pt-2 border-t border-[#F5C451]/20 space-y-2.5 bg-[#070A14]/70">
                          {lessons.map((lesson, lIdx) => (
                            <div
                              key={lesson.id || lIdx}
                              className="px-4 py-3 rounded-xl bg-[#0D1324] border border-white/10 hover:border-[#F5C451]/55 flex flex-wrap items-center justify-between gap-3 transition"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-[#161E36] border border-[#F5C451]/35 flex items-center justify-center shrink-0">
                                  {getLessonIcon(lesson.type)}
                                </div>
                                <div className="min-w-0">
                                  <span className="text-sm font-bold text-white block truncate">
                                    {lesson.title}
                                  </span>
                                  <span className="text-[11px] font-semibold text-[#A8A090] capitalize">
                                    {lesson.type} • {lesson.duration}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    showToast(`Previewing "${lesson.title}"`)
                                  }
                                  className="btn-inner-outline px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    showToast(`Editing "${lesson.title}"`)
                                  }
                                  className="btn-inner-gold px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer"
                                >
                                  Edit
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ===================================================================
            TAB 2: OVERVIEW & LEARNING OUTCOMES
        =================================================================== */}
        {activeTab === "overview" && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 inner-folio-panel rounded-3xl p-6 space-y-5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[#FDE68A] block">
                  CURRICULUM BRIEF
                </span>
                <h2 className="font-classical text-2xl font-bold text-white mt-1">
                  Learning Objectives &amp; Syllabus Outcomes
                </h2>
              </div>

              <p className="text-sm text-[#D6CFBE] leading-relaxed">
                {program.description}
              </p>

              <div className="space-y-2.5 pt-2">
                {(program.outcomes || FALLBACK_PROGRAM_DETAIL.outcomes).map(
                  (item, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl bg-[#070B16] border border-[#F5C451]/30 flex items-start gap-3"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#34D399] mt-0.5 shrink-0" />
                      <span className="text-xs sm:text-sm font-medium text-[#FAF5EA]">
                        {item}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="lg:col-span-4 inner-folio-panel rounded-3xl p-6 space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[#FDE68A] block">
                  TAGS &amp; METADATA
                </span>

                <div className="flex flex-wrap gap-2">
                  {(program.tags || []).map((t) => (
                    <span
                      key={t}
                      className="px-3 py-1 rounded-lg text-xs font-bold bg-[#19203A] text-[#F5EFE2] border border-[#F5C451]/45"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="p-4 rounded-2xl bg-[#070B16] border border-[#34D399]/40 space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#6EE7B7] block">
                    Graduation Reward
                  </span>
                  <span className="font-classical text-2xl font-bold text-white block">
                    +{program.curos_reward || 85} Curos
                  </span>
                  <span className="text-[11px] text-[#BEB7A8] block">
                    Auto-credited upon passing all module assessments.
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("curriculum")}
                className="btn-inner-gold w-full py-2.5 rounded-xl text-xs font-black cursor-pointer"
              >
                Return to Curriculum
              </button>
            </div>
          </section>
        )}

        {/* ===================================================================
            TAB 3: PROGRAM SETTINGS & PUBLISH CONTROLS
        =================================================================== */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="inner-folio-panel rounded-3xl p-6 max-w-2xl space-y-5"
          >
            <div>
              <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[#FDE68A] block">
                EDITORIAL CONTROLS
              </span>
              <h2 className="font-classical text-2xl font-bold text-white mt-1">
                Program Configuration
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-black uppercase tracking-wider text-[#E5DEC9] block mb-1.5">
                  Program Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl bg-[#070B16] border border-[#F5C451]/45 focus:border-[#FEF08A] px-4 py-2.5 text-sm font-bold text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="text-[11px] font-black uppercase tracking-wider text-[#E5DEC9] block mb-1.5">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full rounded-xl bg-[#070B16] border border-[#F5C451]/45 focus:border-[#FEF08A] px-3.5 py-2.5 text-xs font-bold text-white outline-none cursor-pointer"
                  >
                    <option value="Published">Published</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase tracking-wider text-[#E5DEC9] block mb-1.5">
                    Program Type
                  </label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value)}
                    className="w-full rounded-xl bg-[#070B16] border border-[#F5C451]/45 focus:border-[#FEF08A] px-3.5 py-2.5 text-xs font-bold text-white outline-none cursor-pointer"
                  >
                    <option value="Mandatory">Mandatory</option>
                    <option value="Elective">Elective</option>
                    <option value="Certification">Certification</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase tracking-wider text-[#E5DEC9] block mb-1.5">
                    Estimated Duration
                  </label>
                  <input
                    type="text"
                    value={editDuration}
                    onChange={(e) => setEditDuration(e.target.value)}
                    className="w-full rounded-xl bg-[#070B16] border border-[#F5C451]/45 focus:border-[#FEF08A] px-3.5 py-2.5 text-xs font-bold text-white outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab("curriculum")}
                className="btn-inner-outline px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-inner-gold px-5 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </MainLayout>
  );
}