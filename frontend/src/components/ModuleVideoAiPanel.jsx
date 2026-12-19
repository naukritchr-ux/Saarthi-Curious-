import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  Loader2,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import api from "../utils/axios";

const DIFF_STYLES = {
  hard: "bg-rose-100 text-rose-800 border-rose-300",
  medium: "bg-amber-100 text-amber-800 border-amber-300",
  easy: "bg-emerald-100 text-emerald-800 border-emerald-300",
};

export default function ModuleVideoAiPanel({
  videoId,
  moduleId,
  programId,
  videoUrl,
  lessonTitle = "",
  isLight = true,
  variant = "panel", // 'trigger' (AI avatar row below M1 quiz) | 'panel' (inline card)
  onAssessmentAssigned,
  onViewVault,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Audience state
  const [candidates, setCandidates] = useState([]);
  const [candidateCounts, setCandidateCounts] = useState({
    all: 0,
    completed_program: 0,
    completed_module: 0,
  });
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [audienceMode, setAudienceMode] = useState("selected"); // 'all' | 'completed_program' | 'completed_module' | 'selected'
  const [userSearch, setUserSearch] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  // Generation config
  const [difficulty, setDifficulty] = useState("auto");
  const [numQuestions, setNumQuestions] = useState(10);
  const [customFocus, setCustomFocus] = useState("");

  // Compact generated result summary (NO huge inline editor inside the modal!)
  const [generatedSummary, setGeneratedSummary] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const numericVideoId =
    videoId !== undefined && videoId !== null && String(videoId).trim() !== ""
      ? Number(videoId)
      : null;
  const numericModuleId =
    moduleId !== undefined && moduleId !== null && /^\d+$/.test(String(moduleId))
      ? Number(moduleId)
      : null;
  const numericProgramId =
    programId !== undefined && programId !== null && /^\d+$/.test(String(programId))
      ? Number(programId)
      : null;

  useEffect(() => {
    if (variant === "trigger" && !modalOpen) return;
    let mounted = true;
    const fetchCandidates = async () => {
      try {
        const res = await api.get("/api/video-ai/candidates", {
          params: {
            program_id: numericProgramId || undefined,
            module_id: numericModuleId || undefined,
          },
        });
        if (!mounted) return;
        setCandidates(Array.isArray(res.data?.candidates) ? res.data.candidates : []);
        setCandidateCounts(
          res.data?.counts || { all: 0, completed_program: 0, completed_module: 0 }
        );
      } catch {
        if (mounted) setCandidates([]);
      } finally {
        if (mounted) setLoadingCandidates(false);
      }
    };
    fetchCandidates();
    return () => {
      mounted = false;
    };
  }, [variant, modalOpen, numericProgramId, numericModuleId]);

  const filteredCandidates = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return candidates.filter((c) => {
      if (audienceMode === "completed_program" && !c.completed_program) return false;
      if (audienceMode === "completed_module" && !c.completed_module) return false;
      if (!q) return true;
      return (
        String(c.full_name || "").toLowerCase().includes(q) ||
        String(c.email || "").toLowerCase().includes(q)
      );
    });
  }, [candidates, audienceMode, userSearch]);

  const resolvedTargetIds = useMemo(() => {
    if (audienceMode === "all") return candidates.map((c) => c.user_id);
    if (audienceMode === "completed_program") {
      return candidates.filter((c) => c.completed_program).map((c) => c.user_id);
    }
    if (audienceMode === "completed_module") {
      return candidates.filter((c) => c.completed_module).map((c) => c.user_id);
    }
    return selectedUserIds;
  }, [audienceMode, candidates, selectedUserIds]);

  const toggleUserSelection = (uid) => {
    setAudienceMode("selected");
    setSelectedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  // Silently ensure video knowledge is extracted before generating questions
  const ensureVideoKnowledgeSilent = async () => {
    const existing = await api.get(`/api/video-ai/knowledge/${numericVideoId}`);
    if (existing.data?.indexed && existing.data?.knowledge) {
      return existing.data.knowledge;
    }
    const res = await api.post("/api/video-ai/extract", {
      video_id: numericVideoId,
      module_id: numericModuleId,
      program_id: numericProgramId,
      video_url: videoUrl || null,
      lesson_title: lessonTitle || "",
      force_refresh: false,
    });
    return res.data?.knowledge || null;
  };

  const handleGenerateDrafts = async () => {
    setErrorMsg("");
    setGeneratedSummary(null);

    if (!numericVideoId) {
      setErrorMsg("This module does not have a saved video yet.");
      return;
    }
    if (resolvedTargetIds.length === 0) {
      setErrorMsg("Select at least one learner or audience group first.");
      return;
    }

    setGenerating(true);
    try {
      const kb = await ensureVideoKnowledgeSilent();
      if (!kb) {
        setErrorMsg("Unable to read the posted module video.");
        return;
      }

      const res = await api.post("/api/video-ai/generate-personal-test", {
        video_id: numericVideoId,
        target_user_ids: resolvedTargetIds,
        difficulty,
        num_questions: Number(numQuestions) || 10,
        custom_focus: customFocus.trim() || null,
        save_mode: "draft",
      });

      const created = (res.data?.results || []).map((r) => ({
        user_id: r.user_id,
        learner_name: r.learner_name,
        difficulty: r.assessment.difficulty,
        question_count: r.assessment.questions?.length || 0,
      }));

      setGeneratedSummary({
        count: created.length,
        learners: created,
      });
      onAssessmentAssigned?.({ action: "draft_saved", count: created.length });
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.detail || "Failed to generate personal assessment."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleViewGenerated = () => {
    setModalOpen(false);
    setGeneratedSummary(null);
    onViewVault?.();
  };

  const studioBody = (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 border-b border-stone-200 pb-3.5">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-amber-300 bg-[#FFF8EB] p-1 shadow-sm">
          <img
            src="/saarthi-robot.png"
            alt="Saarthi AI"
            className="h-full w-full object-contain"
          />
        </div>
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#8A4F08] block">
            Saarthi AI Personal Assessment
          </span>
          <h3 className="text-base font-extrabold text-stone-900">
            Generate Personal Assessment
          </h3>
          <p className="text-[11px] text-stone-600">
            Questions come strictly from this module&apos;s posted video • Saved as Drafts in this module&apos;s Vault below
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Compact Confirmation + "View" Button after Generating (NO giant editor here!) */}
      {generatedSummary ? (
        <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/80 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-black text-emerald-950">
                Generated {generatedSummary.count} Draft Assessment
                {generatedSummary.count > 1 ? "s" : ""} Successfully
              </h4>
              <p className="text-xs text-emerald-900/80">
                Saved inside this module&apos;s <strong>Personal Assessment Vault</strong> below the AI bar. Review, edit, and verify before assigning to learners.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {generatedSummary.learners.map((l) => (
              <span
                key={l.user_id}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  DIFF_STYLES[l.difficulty] || DIFF_STYLES.medium
                }`}
              >
                {l.learner_name} • {String(l.difficulty).toUpperCase()} • {l.question_count} Qs
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleViewGenerated}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-800 cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              <span>View in Module Vault</span>
            </button>
            <button
              type="button"
              onClick={() => setGeneratedSummary(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-stone-800 hover:bg-stone-50 cursor-pointer"
            >
              <span>Generate More</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#B6E0CC] bg-[#F6FBF8] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0F694F]" />
              <h4 className="text-sm font-black text-stone-900">
                Who should receive this personal assessment?
              </h4>
            </div>
            <span className="rounded-full border border-emerald-300 bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              {resolvedTargetIds.length} Learner(s) Selected
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: `All Users (${candidateCounts.all})` },
              {
                id: "completed_program",
                label: `Completed Program (${candidateCounts.completed_program})`,
              },
              {
                id: "completed_module",
                label: `Completed Module (${candidateCounts.completed_module})`,
              },
              {
                id: "selected",
                label: `Pick Specific Users (${selectedUserIds.length})`,
              },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setAudienceMode(mode.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  audienceMode === mode.id
                    ? "border-[#0F694F] bg-[#0F694F] text-white"
                    : "border-[#C5DFD0] bg-white text-stone-700 hover:border-[#0F694F]"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search learners by name or email..."
              className="w-full rounded-xl border border-[#C5DFD0] bg-white py-2 pl-9 pr-3 text-xs text-stone-900 outline-none focus:border-[#0F694F]"
            />
          </div>

          <div className="max-h-52 overflow-y-auto rounded-xl border border-[#CDE5D7] bg-white divide-y divide-stone-100">
            {loadingCandidates ? (
              <div className="flex items-center justify-center gap-2 p-4 text-xs text-stone-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading learners...</span>
              </div>
            ) : filteredCandidates.length === 0 ? (
              <p className="p-4 text-center text-xs text-stone-500">
                No learners match this filter.
              </p>
            ) : (
              filteredCandidates.map((c) => {
                const checked = resolvedTargetIds.includes(c.user_id);
                const diffCls = DIFF_STYLES[c.recommended_difficulty] || DIFF_STYLES.medium;
                return (
                  <label
                    key={c.user_id}
                    onClick={() => toggleUserSelection(c.user_id)}
                    className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-xs transition ${
                      checked ? "bg-emerald-50/70" : "hover:bg-stone-50"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? "border-[#0F694F] bg-[#0F694F] text-white"
                            : "border-stone-300 bg-white"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-stone-900">{c.full_name}</p>
                        <p className="truncate text-[10px] text-stone-500">
                          {c.email} • Modules: {c.completed_modules}/{c.total_modules || "?"}
                          {c.avg_quiz_score !== null ? ` • Avg Score: ${c.avg_quiz_score}%` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {c.completed_program && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Program Done
                        </span>
                      )}
                      {!c.completed_program && c.completed_module && (
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                          Module Done
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${diffCls}`}
                      >
                        {c.recommended_difficulty}
                      </span>
                    </div>
                  </label>
                );
              })
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-xl border border-[#C5DFD0] bg-white px-3 py-2 text-xs font-bold text-stone-900 outline-none"
            >
              <option value="auto">Difficulty: Auto (Per User Progress/Score)</option>
              <option value="easy">Override: Easy (Foundational)</option>
              <option value="medium">Override: Medium (Application)</option>
              <option value="hard">Override: Hard (Scenario Mastery)</option>
            </select>

            <input
              type="number"
              min="3"
              max="15"
              value={numQuestions}
              onChange={(e) => setNumQuestions(e.target.value)}
              className="rounded-xl border border-[#C5DFD0] bg-white px-3 py-2 text-xs font-bold text-stone-900 outline-none"
              placeholder="Questions (default 10)"
            />

            <button
              type="button"
              disabled={generating || resolvedTargetIds.length === 0 || !numericVideoId}
              onClick={handleGenerateDrafts}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F694F] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0A4F3B] disabled:opacity-50 cursor-pointer"
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>
                {generating ? "Generating Draft..." : `Generate ${numQuestions}-Q Draft`}
              </span>
            </button>
          </div>

          <input
            type="text"
            value={customFocus}
            onChange={(e) => setCustomFocus(e.target.value)}
            placeholder="Optional focus instruction (e.g., emphasize roleplay steps from the video)..."
            className="w-full rounded-xl border border-[#C5DFD0] bg-white px-3.5 py-2 text-xs text-stone-900 outline-none placeholder:text-stone-400"
          />
        </div>
      )}
    </div>
  );

  if (variant === "trigger") {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setGeneratedSummary(null);
            setErrorMsg("");
            setLoadingCandidates(true);
            setModalOpen(true);
          }}
          className={`mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer group ${
            isLight
              ? "border-[#DFC078] bg-gradient-to-r from-[#FFFDF7] via-[#FDF5E2] to-[#FAF0D4] hover:border-[#8A4F08] shadow-sm"
              : "border-amber-400/45 bg-gradient-to-r from-[#0F162D] to-[#1A1A2E] hover:border-amber-300"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-amber-300 bg-white p-1 shadow-sm transition-transform group-hover:scale-105">
              <img
                src="/saarthi-robot.png"
                alt="Saarthi AI Avatar"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p
                className={`text-sm font-extrabold ${
                  isLight ? "text-[#2C1F12]" : "text-white"
                }`}
              >
                Generate Personal Assessment
              </p>
              <p
                className={`text-xs truncate ${
                  isLight ? "text-[#7A5928]" : "text-amber-200/80"
                }`}
              >
                Select learners to generate a 10-question draft in this module&apos;s Vault below
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-xl bg-[#78350F] px-3 py-1.5 text-xs font-extrabold text-amber-100 group-hover:bg-[#5E280A]">
            Open AI
          </span>
        </button>

        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#DFCEAE] bg-white p-5 sm:p-6 shadow-2xl">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close Personal Assessment modal"
                className="absolute right-4 top-4 rounded-xl border border-stone-200 bg-stone-50 p-2 text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="pr-8">{studioBody}</div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div
      className={`rounded-2xl border p-5 transition ${
        isLight
          ? "border-[#DFCEAE] bg-[#FFFDF8] text-[#22160B] shadow-sm"
          : "border-amber-400/40 bg-[#0B1024] text-white"
      }`}
    >
      {studioBody}
    </div>
  );
}
