import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Layers,
  Loader2,
  Search,
  X,
} from "lucide-react";
import api from "../../utils/axios";

const formatDate = (val) => {
  if (!val) return "—";
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function DashboardProgramsModal({
  isOpen,
  onClose,
  isLight = false,
}) {
  const navigate = useNavigate();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("published");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get("/programs/")
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.programs)
          ? res.data.programs
          : [];
        setPrograms(list);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err?.response?.data?.detail ||
            "Unable to load programs from backend right now."
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const publishedCount = useMemo(
    () => programs.filter((p) => (p.status || "") === "Published").length,
    [programs]
  );

  const baseList = useMemo(() => {
    if (statusFilter === "published") {
      return programs.filter((p) => (p.status || "") === "Published");
    }
    return programs;
  }, [programs, statusFilter]);

  const filteredPrograms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter((p) => {
      const hay = [p.name, p.category, p.type, p.language, p.status, p.tags]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [baseList, search]);

  if (!isOpen) return null;

  const handleGoToPrograms = () => {
    onClose?.();
    navigate("/programs");
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-5xl max-h-[88vh] rounded-2xl flex flex-col overflow-hidden border shadow-2xl ${
          isLight
            ? "bg-[#FFFDF9] border-[#CBD5E1] text-[#0F172A]"
            : "bg-[#11111D] border-blue-500/35 text-white"
        }`}
      >
        {/* Top Header */}
        <div
          className={`px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b ${
            isLight
              ? "bg-gradient-to-r from-[#E0F2FE] via-[#F8FAFC] to-[#EEF2FF] border-[#E2E8F0]"
              : "bg-gradient-to-r from-[#0F1D3A] via-[#131325] to-[#1A1633] border-white/10"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isLight
                  ? "bg-[#0C4A6E] text-white"
                  : "bg-blue-500/20 text-sky-300 border border-sky-400/40"
              }`}
            >
              <BookOpen size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-black tracking-tight">
                  Total Programs
                </h2>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    isLight
                      ? "bg-white border-[#CBD5E1] text-[#1E293B]"
                      : "bg-white/10 border-white/15 text-sky-200"
                  }`}
                >
                  {filteredPrograms.length}
                  {search.trim() ? ` of ${baseList.length}` : ""}
                </span>
              </div>
              <p
                className={`text-xs mt-0.5 ${
                  isLight ? "text-[#475569]" : "text-purple-200/70"
                }`}
              >
                Live training programs and modules published across Saarthi Curious
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleGoToPrograms}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition shadow-sm ${
                isLight
                  ? "bg-[#0369A1] hover:bg-[#0C4A6E] text-white"
                  : "bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white"
              }`}
            >
              <BookOpen size={14} />
              <span>Programs</span>
              <ArrowUpRight size={14} />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close programs table"
              className={`p-2 rounded-xl border cursor-pointer transition ${
                isLight
                  ? "bg-white hover:bg-slate-100 border-[#CBD5E1] text-[#334155]"
                  : "bg-white/5 hover:bg-white/10 border-white/10 text-purple-200"
              }`}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Sub-toolbar: Status Filter Tabs + Search */}
        <div
          className={`px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-b ${
            isLight
              ? "bg-[#F8FAFC] border-[#E2E8F0]"
              : "bg-[#151526] border-white/10"
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter("published")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                statusFilter === "published"
                  ? isLight
                    ? "bg-[#0369A1] text-white border-[#0369A1]"
                    : "bg-sky-600 text-white border-sky-400"
                  : isLight
                  ? "bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-100"
                  : "bg-white/5 text-purple-200/80 border-white/10 hover:bg-white/10"
              }`}
            >
              Published ({publishedCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                statusFilter === "all"
                  ? isLight
                    ? "bg-[#312E81] text-white border-[#312E81]"
                    : "bg-indigo-600 text-white border-indigo-400"
                  : isLight
                  ? "bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-100"
                  : "bg-white/5 text-purple-200/80 border-white/10 hover:bg-white/10"
              }`}
            >
              All Programs ({programs.length})
            </button>
          </div>

          <div className="relative flex-1 min-w-[220px] max-w-xs">
            <Search
              size={14}
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${
                isLight ? "text-[#64748B]" : "text-purple-300/60"
              }`}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search program, category, type..."
              className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-medium border outline-none transition ${
                isLight
                  ? "bg-white border-[#CBD5E1] text-[#0F172A] focus:border-[#0369A1]"
                  : "bg-[#0D0D18] border-white/15 text-white placeholder-purple-300/40 focus:border-sky-400"
              }`}
            />
          </div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <Loader2
                size={28}
                className={`animate-spin ${
                  isLight ? "text-[#0369A1]" : "text-sky-400"
                }`}
              />
              <p
                className={`text-xs font-medium ${
                  isLight ? "text-[#475569]" : "text-purple-200/70"
                }`}
              >
                Loading live programs...
              </p>
            </div>
          ) : error ? (
            <div className="py-16 px-6 text-center">
              <p className="text-sm font-semibold text-rose-500">{error}</p>
            </div>
          ) : filteredPrograms.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <p
                className={`text-sm font-semibold ${
                  isLight ? "text-[#475569]" : "text-purple-200/70"
                }`}
              >
                No matching programs found.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead
                className={`sticky top-0 z-10 text-[11px] font-extrabold uppercase tracking-wider border-b ${
                  isLight
                    ? "bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]"
                    : "bg-[#17172A] text-purple-200/75 border-white/10"
                }`}
              >
                <tr>
                  <th className="py-3 px-4">Program</th>
                  <th className="py-3 px-4">Category / Type</th>
                  <th className="py-3 px-4 text-center">Modules</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4 text-right">Curos</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Updated</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y text-xs ${
                  isLight ? "divide-[#E2E8F0]" : "divide-white/10"
                }`}
              >
                {filteredPrograms.map((p) => {
                  const isPublished = (p.status || "") === "Published";
                  const moduleCount = Array.isArray(p.modules)
                    ? p.modules.length
                    : Number(p.modules_count || 0);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        onClose?.();
                        navigate(`/programs/${p.id}`);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isLight
                          ? "hover:bg-[#F8FAFC]"
                          : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <td className="py-3 px-4 max-w-[260px]">
                        <p className="font-bold truncate">{p.name}</p>
                        <p
                          className={`text-[11px] truncate ${
                            isLight
                              ? "text-[#64748B]"
                              : "text-purple-200/60"
                          }`}
                        >
                          {p.description || p.language || "—"}
                        </p>
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap ${
                          isLight ? "text-[#334155]" : "text-purple-100/80"
                        }`}
                      >
                        {p.category || p.type || "General"}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <Layers size={12} className="opacity-70" />
                          {moduleCount}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap ${
                          isLight ? "text-[#475569]" : "text-purple-200/70"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} className="opacity-70" />
                          {p.duration || "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                        {p.curos ?? 0}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            isPublished
                              ? isLight
                                ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                                : "bg-emerald-500/15 text-emerald-300 border-emerald-400/35"
                              : isLight
                              ? "bg-amber-50 text-amber-700 border-amber-300"
                              : "bg-amber-500/15 text-amber-300 border-amber-400/35"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isPublished ? "bg-emerald-500" : "bg-amber-500"
                            }`}
                          />
                          {p.status || "Draft"}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap text-[11px] ${
                          isLight ? "text-[#64748B]" : "text-purple-200/60"
                        }`}
                      >
                        {formatDate(p.updated_at || p.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

