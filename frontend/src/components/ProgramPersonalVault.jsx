import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import api from "../utils/axios";

const DIFF_CLS = {
  hard: "bg-rose-100 text-rose-800 border-rose-300",
  medium: "bg-amber-100 text-amber-800 border-amber-300",
  easy: "bg-emerald-100 text-emerald-800 border-emerald-300",
};

const STATUS_CLS = {
  draft: "bg-amber-50 text-amber-800 border-amber-300",
  assigned: "bg-sky-50 text-sky-800 border-sky-300",
  completed: "bg-emerald-50 text-emerald-800 border-emerald-300",
};

export default function ProgramPersonalVault({
  programId,
  moduleId = null,
  sectionId = "module-personal-vault",
  refreshToken = 0,
  isLight = true,
  onShowToast,
}) {
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    draft: 0,
    assigned: 0,
    completed: 0,
  });
  const [filter, setFilter] = useState("all"); // 'all' | 'draft' | 'assigned' | 'completed'
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const numericProgramId =
    programId !== undefined && programId !== null && /^\d+$/.test(String(programId))
      ? Number(programId)
      : null;
  const numericModuleId =
    moduleId !== undefined && moduleId !== null && /^\d+$/.test(String(moduleId))
      ? Number(moduleId)
      : null;

  const fetchVault = useCallback(async () => {
    if (!numericProgramId) return;
    setLoading(true);
    try {
      const res = await api.get("/api/video-ai/vault", {
        params: {
          program_id: numericProgramId,
          module_id: numericModuleId || undefined,
        },
      });
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setCounts(
        res.data?.counts || { total: 0, draft: 0, assigned: 0, completed: 0 }
      );
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [numericProgramId, numericModuleId]);

  useEffect(() => {
    const id = setTimeout(() => {
      fetchVault();
    }, 0);
    return () => clearTimeout(id);
  }, [fetchVault, refreshToken]);

  const visibleItems = items.filter((item) =>
    filter === "all" ? true : item.status === filter
  );

  const handleQuickAssign = async (item) => {
    setBusyId(item.id);
    try {
      await api.post(`/api/video-ai/vault/${item.id}/assign`);
      onShowToast?.(`Assigned "${item.title}" to ${item.learner_name}!`);
      await fetchVault();
    } catch (err) {
      onShowToast?.(
        err?.response?.data?.detail || "Failed to assign personal assessment."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item) => {
    setBusyId(item.id);
    try {
      await api.delete(`/api/video-ai/vault/${item.id}`);
      onShowToast?.(`Removed "${item.title}".`);
      if (editingItem?.id === item.id) setEditingItem(null);
      await fetchVault();
    } catch (err) {
      onShowToast?.(
        err?.response?.data?.detail || "Failed to delete vault assessment."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEditor = async (alsoAssign = false) => {
    if (!editingItem) return;
    setBusyId(editingItem.id);
    try {
      const payload = {
        title: editingItem.title,
        difficulty: editingItem.difficulty,
        passing_score: Number(editingItem.passing_score) || 70,
        time_limit_mins: Number(editingItem.time_limit_mins) || 15,
        questions: editingItem.questions,
      };
      if (alsoAssign) {
        await api.post(`/api/video-ai/vault/${editingItem.id}/assign`, payload);
        onShowToast?.(
          `Verified & assigned "${editingItem.title}" to ${editingItem.learner_name}!`
        );
      } else {
        await api.put(`/api/video-ai/vault/${editingItem.id}`, payload);
        onShowToast?.(`Saved edits for "${editingItem.title}".`);
      }
      setEditingItem(null);
      await fetchVault();
    } catch (err) {
      onShowToast?.(
        err?.response?.data?.detail || "Failed to save vault changes."
      );
    } finally {
      setBusyId(null);
    }
  };

  const updateQuestion = (qIdx, patch) => {
    setEditingItem((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) =>
        i === qIdx ? { ...q, ...patch } : q
      ),
    }));
  };

  const updateOption = (qIdx, optIdx, val) => {
    setEditingItem((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qIdx) return q;
        const opts = [...(q.options || [])];
        opts[optIdx] = val;
        return { ...q, options: opts };
      }),
    }));
  };

  return (
    <section
      id={sectionId}
      className={`mt-5 scroll-mt-6 rounded-3xl border-2 p-5 sm:p-6 space-y-5 ${
        isLight
          ? "border-[#C8A670] bg-[#FFFDF8] shadow-[0_10px_28px_rgba(102,74,34,0.10)]"
          : "border-amber-400/45 bg-[#0B1024]"
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300 bg-[#FDF3DC] text-[#8A4F08]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-[10px] font-black uppercase tracking-[0.18em] text-[#8A4F08]">
              Drafts &amp; Assigned Tests
            </span>
            <h2
              className={`text-lg font-extrabold ${
                isLight ? "text-stone-900" : "text-white"
              }`}
            >
              Personal Assessment Vault ({counts.total})
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: `All (${counts.total})` },
            { id: "draft", label: `Drafts (${counts.draft})` },
            { id: "assigned", label: `Assigned (${counts.assigned})` },
            { id: "completed", label: `Completed (${counts.completed})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                filter === tab.id
                  ? "border-[#78350F] bg-[#78350F] text-amber-100"
                  : isLight
                  ? "border-stone-200 bg-white text-stone-700 hover:border-amber-400"
                  : "border-white/15 bg-white/5 text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={fetchVault}
            title="Refresh vault"
            className="rounded-xl border border-stone-200 bg-white p-2 text-stone-600 hover:bg-stone-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {loading && items.length === 0 ? (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading Personal Assessment Vault...</span>
        </div>
      ) : visibleItems.length === 0 ? (
        <div
          className={`rounded-2xl border border-dashed p-6 text-center ${
            isLight
              ? "border-[#D8C7A8] bg-[#FAF5EA]/60"
              : "border-white/15 bg-white/5"
          }`}
        >
          <p
            className={`text-sm font-bold ${
              isLight ? "text-stone-700" : "text-slate-200"
            }`}
          >
            No {filter === "all" ? "" : `${filter} `}personal assessments in this vault yet
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Click the Saarthi AI avatar directly above to generate personalized draft assessments for this module.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const diffCls = DIFF_CLS[item.difficulty] || DIFF_CLS.medium;
            const statusCls = STATUS_CLS[item.status] || STATUS_CLS.assigned;
            const isBusy = busyId === item.id;

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => setEditingItem(JSON.parse(JSON.stringify(item)))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setEditingItem(JSON.parse(JSON.stringify(item)));
                  }
                }}
                className={`flex flex-col justify-between gap-3 rounded-2xl border-[2.5px] p-4 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-amber-500/40 ${
                  isLight
                    ? "border-[#9C6F34] bg-[#FDF8EC] hover:border-[#6B3A06] hover:bg-[#FFFBF2] shadow-[0_6px_18px_-6px_rgba(120,53,15,0.16)] hover:shadow-[0_14px_28px_-8px_rgba(120,53,15,0.28)]"
                    : "border-amber-400/60 bg-[#141D38] hover:border-amber-300 hover:bg-[#192445] shadow-md hover:shadow-xl"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${statusCls}`}
                    >
                      {item.status === "draft"
                        ? "Draft • Needs Review"
                        : item.status === "completed"
                        ? `Completed (${item.best_score ?? 0}%)`
                        : "Assigned"}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${diffCls}`}
                    >
                      {item.difficulty}
                    </span>
                  </div>

                  <h3
                    className={`text-sm font-extrabold leading-snug line-clamp-2 ${
                      isLight ? "text-stone-900" : "text-white"
                    }`}
                  >
                    {item.title}
                  </h3>

                  <div className="text-xs text-stone-600 space-y-0.5">
                    <p className="font-bold text-stone-800">{item.learner_name}</p>
                    <p className="truncate text-[11px] text-stone-500">
                      {item.learner_email}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {item.question_count} Questions • Pass: {item.passing_score}%
                      {item.module_title ? ` • ${item.module_title.slice(0, 32)}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-amber-900/15 pt-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingItem(JSON.parse(JSON.stringify(item)));
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-50 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>

                  {item.status === "draft" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickAssign(item);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                    >
                      <UserCheck className="h-3 w-3" />
                      <span>Verify &amp; Assign</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(item);
                    }}
                    title="Delete"
                    className="ml-auto rounded-xl border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit / Verify Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-[#DFCEAE] bg-white p-5 sm:p-6 shadow-2xl space-y-4">
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              aria-label="Close Vault Editor"
              className="absolute right-4 top-4 rounded-xl border border-stone-200 bg-stone-50 p-2 text-stone-600 hover:bg-stone-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pr-10">
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#8A4F08]">
                {editingItem.learner_name} • {editingItem.status.toUpperCase()}
              </span>
              <h3 className="text-lg font-extrabold text-stone-900">
                Review &amp; Edit Personal Assessment
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
              <input
                type="text"
                value={editingItem.title}
                onChange={(e) =>
                  setEditingItem((p) => ({ ...p, title: e.target.value }))
                }
                className="sm:col-span-2 rounded-xl border border-stone-300 px-3 py-2 text-xs font-bold text-stone-900 outline-none"
              />
              <select
                value={editingItem.difficulty}
                onChange={(e) =>
                  setEditingItem((p) => ({ ...p, difficulty: e.target.value }))
                }
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-bold text-stone-900 outline-none"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
              <input
                type="number"
                min="10"
                max="100"
                value={editingItem.passing_score}
                onChange={(e) =>
                  setEditingItem((p) => ({
                    ...p,
                    passing_score: Number(e.target.value) || 70,
                  }))
                }
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-bold text-stone-900 outline-none"
              />
            </div>

            <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
              {(editingItem.questions || []).map((q, qIdx) => (
                <div
                  key={q.id || qIdx}
                  className="rounded-xl border border-stone-200 bg-stone-50/40 p-3.5 space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <label className="mb-1 block text-[10px] font-extrabold uppercase text-stone-500">
                        Question #{qIdx + 1}
                        {q.timestamp_ref ? ` • Video [${q.timestamp_ref}]` : ""}
                      </label>
                      <input
                        type="text"
                        value={q.question || ""}
                        onChange={(e) =>
                          updateQuestion(qIdx, { question: e.target.value })
                        }
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        editingItem.questions.length > 1 &&
                        setEditingItem((p) => ({
                          ...p,
                          questions: p.questions.filter((_, i) => i !== qIdx),
                        }))
                      }
                      className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(q.options || []).map((opt, optIdx) => {
                      const isCorrect =
                        Number(q.correctIndex ?? q.correct_index ?? 0) === optIdx;
                      return (
                        <div
                          key={optIdx}
                          className={`flex items-center gap-2 rounded-lg border p-1.5 ${
                            isCorrect
                              ? "border-emerald-400 bg-emerald-50"
                              : "border-stone-200 bg-white"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestion(qIdx, { correctIndex: optIdx })
                            }
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold cursor-pointer ${
                              isCorrect
                                ? "bg-emerald-700 text-white"
                                : "border border-stone-300 bg-stone-50 text-stone-700"
                            }`}
                          >
                            {isCorrect ? (
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            ) : (
                              String.fromCharCode(65 + optIdx)
                            )}
                          </button>
                          <input
                            type="text"
                            value={typeof opt === "string" ? opt : opt?.text || ""}
                            onChange={(e) =>
                              updateOption(qIdx, optIdx, e.target.value)
                            }
                            className="flex-1 bg-transparent text-xs font-medium text-stone-900 outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={q.explanation || ""}
                    onChange={(e) =>
                      updateQuestion(qIdx, { explanation: e.target.value })
                    }
                    placeholder="Explanation..."
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-[11px] text-stone-700 outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3">
              <button
                type="button"
                onClick={() =>
                  setEditingItem((p) => ({
                    ...p,
                    questions: [
                      ...(p.questions || []),
                      {
                        id: `pvq-new-${Date.now()}`,
                        question: "",
                        options: ["", "", "", ""],
                        correctIndex: 0,
                        explanation: "",
                        timestamp_ref: "00:00",
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Question</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === editingItem.id}
                  onClick={() => handleSaveEditor(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-4 py-2 text-xs font-extrabold text-amber-900 hover:bg-amber-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Changes</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === editingItem.id}
                  onClick={() => handleSaveEditor(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-extrabold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {editingItem.status === "draft"
                      ? "Verify & Assign"
                      : "Save & Keep Assigned"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

