import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Loader2,
  MapPin,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import api from "../../utils/axios";

const getInitials = (name) => {
  if (!name) return "?";
  const parts = String(name).trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
};

const formatLastLogin = (val) => {
  if (!val) return "Never";
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return "Never";
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const ROLE_STYLES_LIGHT = {
  1: "bg-amber-100 text-amber-800 border-amber-300",
  2: "bg-indigo-100 text-indigo-800 border-indigo-300",
  3: "bg-sky-100 text-sky-800 border-sky-300",
  4: "bg-emerald-100 text-emerald-800 border-emerald-300",
  5: "bg-teal-100 text-teal-800 border-teal-300",
  6: "bg-violet-100 text-violet-800 border-violet-300",
  7: "bg-slate-100 text-slate-800 border-slate-300",
};

const ROLE_STYLES_DARK = {
  1: "bg-amber-500/15 text-amber-300 border-amber-400/35",
  2: "bg-indigo-500/15 text-indigo-300 border-indigo-400/35",
  3: "bg-sky-500/15 text-sky-300 border-sky-400/35",
  4: "bg-emerald-500/15 text-emerald-300 border-emerald-400/35",
  5: "bg-teal-500/15 text-teal-300 border-teal-400/35",
  6: "bg-violet-500/15 text-violet-300 border-violet-400/35",
  7: "bg-slate-500/20 text-slate-200 border-slate-400/35",
};

export default function DashboardUsersModal({
  isOpen,
  mode = "total",
  onClose,
  onModeChange,
  isLight = false,
}) {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get("/users")
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.users)
          ? res.data.users
          : [];
        setUsers(list);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err?.response?.data?.detail ||
            "Unable to load users from backend right now."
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

  const baseList = useMemo(() => {
    if (mode === "active") {
      return users.filter(
        (u) =>
          u?.is_active !== false &&
          Number(u?.role_id) !== 1 &&
          Number(u?.role_id) !== 2
      );
    }
    if (mode === "learners") {
      return users.filter(
        (u) => Number(u?.role_id) !== 1 && Number(u?.role_id) !== 2
      );
    }
    return users;
  }, [users, mode]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter((u) => {
      const hay = [
        u.full_name,
        u.name,
        u.email,
        u.role,
        u.location,
        u.city,
        u.manager,
        u.team_leader_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [baseList, search]);

  if (!isOpen) return null;

  const isActiveView = mode === "active";
  const isLearnersView = mode === "learners";
  const roleMap = isLight ? ROLE_STYLES_LIGHT : ROLE_STYLES_DARK;

  const handleGoToUserManagement = () => {
    onClose?.();
    navigate("/admin/users");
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
            : "bg-[#11111D] border-purple-500/35 text-white"
        }`}
      >
        {/* Top Header */}
        <div
          className={`px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b ${
            isLight
              ? "bg-gradient-to-r from-[#EEF2FF] via-[#F8FAFC] to-[#ECFDF5] border-[#E2E8F0]"
              : "bg-gradient-to-r from-[#1A1633] via-[#131325] to-[#10262A] border-white/10"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isActiveView
                  ? isLight
                    ? "bg-[#065F46] text-white"
                    : "bg-teal-500/20 text-teal-300 border border-teal-400/40"
                  : isLight
                  ? "bg-[#312E81] text-white"
                  : "bg-purple-500/20 text-purple-300 border border-purple-400/40"
              }`}
            >
              {isActiveView ? <UserCheck size={20} /> : <Users size={20} />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-black tracking-tight">
                  {isActiveView
                    ? "Active Learners"
                    : isLearnersView
                    ? "All Learners"
                    : "Total Users"}
                </h2>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    isLight
                      ? "bg-white border-[#CBD5E1] text-[#1E293B]"
                      : "bg-white/10 border-white/15 text-purple-200"
                  }`}
                >
                  {filteredUsers.length}
                  {search.trim() ? ` of ${baseList.length}` : ""}
                </span>
              </div>
              <p
                className={`text-xs mt-0.5 ${
                  isLight ? "text-[#475569]" : "text-purple-200/70"
                }`}
              >
                {isActiveView
                  ? "Active learners enrolled across your organization"
                  : isLearnersView
                  ? "All learners (pure Learners & Learner-enabled roles)"
                  : "Complete directory of all registered accounts across roles"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleGoToUserManagement}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition shadow-sm ${
                isLight
                  ? "bg-[#312E81] hover:bg-[#1E1B4B] text-white"
                  : "bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white"
              }`}
            >
              <Users size={14} />
              <span>User Management</span>
              <ArrowUpRight size={14} />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close users table"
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

        {/* Sub-toolbar: Filter Tabs + Search */}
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
              onClick={() => onModeChange?.("total")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                !isActiveView
                  ? isLight
                    ? "bg-[#312E81] text-white border-[#312E81]"
                    : "bg-purple-600 text-white border-purple-400"
                  : isLight
                  ? "bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-100"
                  : "bg-white/5 text-purple-200/80 border-white/10 hover:bg-white/10"
              }`}
            >
              Total Users ({users.length})
            </button>
            <button
              type="button"
              onClick={() => onModeChange?.("active")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                isActiveView
                  ? isLight
                    ? "bg-[#065F46] text-white border-[#065F46]"
                    : "bg-teal-600 text-white border-teal-400"
                  : isLight
                  ? "bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-100"
                  : "bg-white/5 text-purple-200/80 border-white/10 hover:bg-white/10"
              }`}
            >
              Active Learners (
              {
                users.filter(
                  (u) =>
                    u?.is_active !== false &&
                    Number(u?.role_id) !== 1 &&
                    Number(u?.role_id) !== 2
                ).length
              }
              )
            </button>
            <button
              type="button"
              onClick={() => onModeChange?.("learners")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                mode === "learners"
                  ? isLight
                    ? "bg-[#047857] text-white border-[#047857]"
                    : "bg-emerald-600 text-white border-emerald-400"
                  : isLight
                  ? "bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-100"
                  : "bg-white/5 text-purple-200/80 border-white/10 hover:bg-white/10"
              }`}
            >
              All Learners (
              {
                users.filter(
                  (u) => Number(u?.role_id) !== 1 && Number(u?.role_id) !== 2
                ).length
              }
              )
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
              placeholder="Search name, email, role, location..."
              className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-medium border outline-none transition ${
                isLight
                  ? "bg-white border-[#CBD5E1] text-[#0F172A] focus:border-[#4F46E5]"
                  : "bg-[#0D0D18] border-white/15 text-white placeholder-purple-300/40 focus:border-purple-400"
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
                  isLight ? "text-[#4F46E5]" : "text-purple-400"
                }`}
              />
              <p
                className={`text-xs font-medium ${
                  isLight ? "text-[#475569]" : "text-purple-200/70"
                }`}
              >
                Loading live user records...
              </p>
            </div>
          ) : error ? (
            <div className="py-16 px-6 text-center">
              <p className="text-sm font-semibold text-rose-500">{error}</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <p
                className={`text-sm font-semibold ${
                  isLight ? "text-[#475569]" : "text-purple-200/70"
                }`}
              >
                No matching users found.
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
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Reporting To</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Curos</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Last Login</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y text-xs ${
                  isLight ? "divide-[#E2E8F0]" : "divide-white/10"
                }`}
              >
                {filteredUsers.map((u) => {
                  const isActive = u.is_active !== false;
                  const roleCls =
                    roleMap[Number(u.role_id)] ||
                    (isLight
                      ? "bg-slate-100 text-slate-700 border-slate-300"
                      : "bg-white/10 text-purple-200 border-white/15");
                  return (
                    <tr
                      key={u.user_id ?? u.id ?? u.email}
                      className={
                        isLight
                          ? "hover:bg-[#F8FAFC] transition-colors"
                          : "hover:bg-white/[0.04] transition-colors"
                      }
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5 min-w-[190px]">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                              isLight
                                ? "bg-[#E0E7FF] text-[#312E81]"
                                : "bg-purple-500/25 text-purple-200 border border-purple-400/30"
                            }`}
                          >
                            {getInitials(u.full_name || u.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold truncate">
                              {u.full_name || u.name || "Unnamed User"}
                            </p>
                            <p
                              className={`text-[11px] truncate ${
                                isLight
                                  ? "text-[#64748B]"
                                  : "text-purple-200/60"
                              }`}
                            >
                              {u.email || "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {(() => {
                          const rid = Number(u.role_id);
                          const isPure =
                            rid === 5 ||
                            String(u.role || "").trim().toLowerCase() === "franchise employee" ||
                            String(u.role || "").trim().toLowerCase() === "learner";
                          const isLearnerCapable = rid !== 1 && rid !== 2;
                          const learnerCls = isLight
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                            : "bg-emerald-500/15 text-emerald-300 border-emerald-400/35";
                          if (isPure) {
                            return (
                              <span
                                className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${learnerCls}`}
                              >
                                Learner
                              </span>
                            );
                          }
                          return (
                            <div className="flex flex-col items-start gap-1">
                              <span
                                className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${roleCls}`}
                              >
                                {u.role || `Role ${u.role_id}`}
                              </span>
                              {isLearnerCapable && (
                                <span
                                  className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${learnerCls}`}
                                >
                                  Learner
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap ${
                          isLight ? "text-[#334155]" : "text-purple-100/80"
                        }`}
                      >
                        {u.manager || u.team_leader_name || "Self-managed"}
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap ${
                          isLight ? "text-[#475569]" : "text-purple-200/70"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} className="shrink-0 opacity-70" />
                          {u.location || u.city || "N/A"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                        {u.curos ?? 0}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                            isActive
                              ? isLight
                                ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                                : "bg-emerald-500/15 text-emerald-300 border-emerald-400/35"
                              : isLight
                              ? "bg-rose-50 text-rose-700 border-rose-300"
                              : "bg-rose-500/15 text-rose-300 border-rose-400/35"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap text-[11px] ${
                          isLight ? "text-[#64748B]" : "text-purple-200/60"
                        }`}
                      >
                        {formatLastLogin(u.last_login)}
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

