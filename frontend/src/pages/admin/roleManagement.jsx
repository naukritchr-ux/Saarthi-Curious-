import "./AttritionKpiCards.css";
/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/axios";
import MainLayout from "../../layout/mainLayout";
import { usePageTheme } from "../../utils/usePageTheme";
import {
  Shield,
  Users,
  Award,
  Flame,
  X,
  MoreHorizontal,
  Download,
  RefreshCw,
  CheckSquare,
  Square,
  Sliders,
  Sun,
  Moon,
  Layers,
  Globe,
  Store,
  UsersRound,
  User,
  LayoutDashboard,
  BookOpen,
  UserCog,
  BarChart3,
  Settings2,
  Plus,
  Search,
  Copy,
  Trash2,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Wrench,
} from "lucide-react";

const DATA_SCOPE_OPTIONS = [
  { value: "Organization", badge: "Global HQ", icon: Globe },
  { value: "Assigned Franchise", badge: "Franchise", icon: Store },
  { value: "Assigned Team", badge: "Team Only", icon: UsersRound },
  { value: "Own Profile Only", badge: "Self Only", icon: User },
];

const ROLE_META_BY_ID = {
  1: {
    code: "MA",
    dataScope: "Organization",
    description:
      "Full organization access across all modules, users, and system settings.",
  },
  2: {
    code: "AD",
    dataScope: "Organization",
    description:
      "Operational administrator with program publishing, user lifecycle, and report export rights.",
  },
  3: {
    code: "TL",
    dataScope: "Assigned Team",
    description:
      "Supervises assigned team cohorts, assigns learning tracks, and monitors team telemetry.",
  },
  4: {
    code: "FP",
    dataScope: "Assigned Franchise",
    description:
      "Regional franchise owner overseeing branch learners, onboarding progress, and branch reports.",
  },
  5: {
    code: "FE",
    dataScope: "Own Profile Only",
    description:
      "Standard franchise learner access to assigned courses, quizzes, and personal dashboard.",
  },
  6: {
    code: "FD",
    dataScope: "Assigned Franchise",
    description:
      "Growth specialist managing franchise expansion tracks and regional onboarding analytics.",
  },
  7: {
    code: "HO",
    dataScope: "Assigned Team",
    description:
      "Corporate HQ staff with access to internal training programs and department reports.",
  },
};

function deriveRoleCode(name, fallbackId) {
  const words = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1 && words[0].length >= 2) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `R${fallbackId}`;
}

function mapBackendRoleToUi(r) {
  const roleId = Number(r.id);
  const roleName = r.role_name || r.name || `Role ${roleId}`;
  const meta = ROLE_META_BY_ID[roleId] || {};
  const isSystem = roleId === 1 || roleId === 2;
  const hasDashboard = Boolean(r.dashboard);
  const hasPrograms = Boolean(r.programs);
  const hasReports = Boolean(r.reports);
  const hasAnalytics = Boolean(r.analytics);
  const hasSettings = Boolean(r.settings);

  return {
    id: roleId,
    name: roleName,
    code: meta.code || deriveRoleCode(roleName, roleId),
    isSystem,
    description:
      meta.description ||
      `Configured database access profile for ${roleName} role.`,
    dataScope:
      meta.dataScope ||
      (hasSettings ? "Organization" : hasAnalytics ? "Assigned Franchise" : "Own Profile Only"),
    assignedUsers: Array.isArray(r.users)
      ? r.users.map((u) => ({
          id: u.id ?? u.user_id,
          name: u.name || u.full_name || u.email || `User #${u.id}`,
          email: u.email || "",
          is_active: u.is_active !== false,
        }))
      : [],
    permissions: {
      dashboard: {
        view_dashboard: hasDashboard,
        view_analytics: hasAnalytics,
      },
      programs: {
        view: hasPrograms,
        assign: isSystem || roleId === 3 || roleId === 4 || roleId === 6 ? hasPrograms : false,
        create: isSystem ? hasPrograms : false,
        edit: isSystem ? hasPrograms : false,
        publish: isSystem ? hasPrograms : false,
      },
      users: {
        view: isSystem || roleId === 3 || roleId === 4 || roleId === 6,
        invite: isSystem || roleId === 4,
        edit: isSystem,
        suspend: isSystem,
      },
      reports: {
        view: hasReports,
        export_csv: hasReports && (isSystem || roleId === 4),
      },
      settings: {
        view: hasSettings,
        manage_system: roleId === 1 && hasSettings,
      },
    },
  };
}

// ============================================================================
// HELPER: DETECT SECURITY & SCOPE FLAGS
// ============================================================================
function evaluateRoleSecurityFlags(role) {
  const flags = [];
  const p = role.permissions || {};

  if (
    !role.isSystem &&
    (p.users?.edit || p.users?.suspend) &&
    role.dataScope !== "Organization"
  ) {
    flags.push({
      id: "scope_user_edit_mismatch",
      title: `${role.name} has User Editing on restricted "${role.dataScope}" Scope`,
      detail:
        "Non-admin roles scoped to a single franchise or team should not hold global Edit/Suspend User rights.",
    });
  }

  if (!role.isSystem && p.settings?.manage_system) {
    flags.push({
      id: "non_admin_system_settings",
      title: `${role.name} holds Manage System Settings privilege`,
      detail: "System settings should remain locked to System Admin roles.",
    });
  }

  return flags;
}

// ============================================================================
// 1. DUAL-THEME ROLE EDITOR MODAL (LIGHT STUDIO + PRESERVED DARK NEON)
// ============================================================================
function RoleEditorDrawer({
  role,
  assignedUsers = [],
  onClose,
  onSaveRole,
  onDeleteRole,
  onNavigateToUsersTab,
  isLight,
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dataScope, setDataScope] = useState("Assigned Team");
  const [permissions, setPermissions] = useState(null);
  const [confirmSaveModal, setConfirmSaveModal] = useState(null);

  useEffect(() => {
    if (!role) return;
    setName(role.name || "");
    setDescription(role.description || "");
    setDataScope(role.dataScope || "Assigned Team");
    setPermissions(JSON.parse(JSON.stringify(role.permissions)));
    setConfirmSaveModal(null);
  }, [role]);

  const liveFlags = useMemo(() => {
    if (!role || !permissions) return [];
    return evaluateRoleSecurityFlags({
      ...role,
      name,
      dataScope,
      permissions,
    });
  }, [role, name, dataScope, permissions]);

  if (!role || !permissions) return null;

  const canDelete = !role.isSystem && assignedUsers.length === 0;

  const handleTogglePerm = (moduleKey, permKey) => {
    setPermissions((prev) => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        [permKey]: !prev[moduleKey]?.[permKey],
      },
    }));
  };

  const handleResolveFlag = () => {
    setPermissions((prev) => ({
      ...prev,
      users: {
        ...prev.users,
        edit: false,
        suspend: false,
      },
      settings: {
        ...prev.settings,
        manage_system: false,
      },
    }));
  };

  const computeChangedModules = () => {
    const changed = [];
    const labels = {
      dashboard: "Dashboard",
      programs: "Programs",
      users: "Users",
      reports: "Reports",
      settings: "Settings",
    };
    Object.keys(labels).forEach((modKey) => {
      const before = JSON.stringify(role.permissions?.[modKey] || {});
      const after = JSON.stringify(permissions?.[modKey] || {});
      if (before !== after) changed.push(labels[modKey]);
    });
    if (role.dataScope !== dataScope) changed.push(`Scope (${dataScope})`);
    return changed;
  };

  const handleTriggerSave = (e) => {
    e.preventDefault();
    const changedModules = computeChangedModules();
    if (assignedUsers.length > 0 && changedModules.length > 0) {
      setConfirmSaveModal({
        affectedCount: assignedUsers.length,
        modules: changedModules.join(", "),
      });
    } else {
      onSaveRole(role.id, {
        name: name.trim() || role.name,
        description: description.trim() || role.description,
        dataScope,
        permissions,
      });
    }
  };

  const MODULE_GROUPS = [
    {
      key: "dashboard",
      title: "Dashboard & Telemetry",
      icon: LayoutDashboard,
      darkAccent: "modal-tab-border-cyan",
      lightPod: "bg-[#F4F9FE] border-[#CFE5FA]",
      lightIcon: "bg-[#E0F2FE] text-[#0369A1]",
      lightActiveBtn: "bg-[#0284C7] text-white border-[#0284C7]",
      items: [
        { key: "view_dashboard", label: "View Dashboard" },
        { key: "view_analytics", label: "View Analytics" },
      ],
    },
    {
      key: "programs",
      title: "Learning Programs",
      icon: BookOpen,
      darkAccent: "modal-tab-border-purple",
      lightPod: "bg-[#F7F5FF] border-[#DDD6FE]",
      lightIcon: "bg-[#EDE9FE] text-[#6D28D9]",
      lightActiveBtn: "bg-[#4F46E5] text-white border-[#4F46E5]",
      items: [
        { key: "view", label: "View" },
        { key: "assign", label: "Assign" },
        { key: "create", label: "Create" },
        { key: "edit", label: "Edit" },
        { key: "publish", label: "Publish" },
      ],
    },
    {
      key: "users",
      title: "Users & Lifecycle",
      icon: UserCog,
      darkAccent: "modal-tab-border-amber",
      lightPod: "bg-[#FEFBF3] border-[#F3DFB1]",
      lightIcon: "bg-[#FEF3C7] text-[#B45309]",
      lightActiveBtn: "bg-[#D97706] text-white border-[#D97706]",
      items: [
        { key: "view", label: "View Directory" },
        { key: "invite", label: "Invite Users" },
        { key: "edit", label: "Edit Users" },
        { key: "suspend", label: "Suspend / Deactivate" },
      ],
    },
    {
      key: "reports",
      title: "Reports & Exports",
      icon: BarChart3,
      darkAccent: "modal-tab-border-emerald",
      lightPod: "bg-[#F2FBF6] border-[#C8EDDA]",
      lightIcon: "bg-[#D1FAE5] text-[#047857]",
      lightActiveBtn: "bg-[#059669] text-white border-[#059669]",
      items: [
        { key: "view", label: "View Reports" },
        { key: "export_csv", label: "Export CSV" },
      ],
    },
    {
      key: "settings",
      title: "System Settings",
      icon: Settings2,
      darkAccent: "modal-tab-border-rose",
      lightPod: "bg-[#FFF5F7] border-[#F6CDD6]",
      lightIcon: "bg-[#FFE4E6] text-[#BE123C]",
      lightActiveBtn: "bg-[#E11D48] text-white border-[#E11D48]",
      items: [
        { key: "view", label: "View Settings" },
        { key: "manage_system", label: "Manage System" },
      ],
    },
  ];

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto ${
        isLight
          ? "bg-slate-900/45 backdrop-blur-xs"
          : "bg-black/80 backdrop-blur-md"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl max-h-[88vh] my-auto rounded-3xl p-6 sm:p-7 overflow-y-auto flex flex-col justify-between space-y-6 ${
          isLight
            ? "bg-white border border-[#DCE3EE] text-[#0F172A] shadow-[0_24px_70px_rgba(15,23,42,0.18)]"
            : "bg-[#090E1E] border-2 border-cyan-400/75 text-slate-100 shadow-[0_0_90px_rgba(34,211,238,0.22),0_28px_75px_rgba(0,0,0,0.95)]"
        }`}
      >
        <form onSubmit={handleTriggerSave} className="space-y-6">
          {/* Header */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${
              isLight ? "border-[#E2E8F0]" : "border-white/15"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl font-extrabold text-xs flex items-center justify-center shrink-0 ${
                  isLight
                    ? "bg-[#EEF2FF] border border-[#C7D2FE] text-[#3730A3]"
                    : "polished-btn-purple"
                }`}
              >
                {role.code || role.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-black">
                    Editing Role: {role.name}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      isLight
                        ? role.isSystem
                          ? "bg-[#EFF8FF] text-[#0369A1] border border-[#BAE6FD]"
                          : "bg-[#F3F0FF] text-[#5B21B6] border border-[#DDD6FE]"
                        : role.isSystem
                        ? "polished-btn-cyan"
                        : "polished-btn-purple"
                    }`}
                  >
                    {role.isSystem ? "System Locked" : "Custom Role"}
                  </span>
                </div>
                <p
                  className={`text-xs mt-0.5 ${
                    isLight ? "text-[#64748B]" : "opacity-75"
                  }`}
                >
                  Configure module permissions, data visibility scope, and inspect assigned members.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canDelete}
                onClick={() => canDelete && onDeleteRole(role)}
                title={
                  role.isSystem
                    ? "System roles cannot be deleted"
                    : assignedUsers.length > 0
                    ? `Cannot delete while ${assignedUsers.length} user(s) are assigned`
                    : "Delete Role"
                }
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                  canDelete
                    ? isLight
                      ? "bg-[#FFF1F2] hover:bg-[#FFE4E6] text-[#BE123C] border border-[#FECDD3] cursor-pointer"
                      : "polished-btn-rose cursor-pointer"
                    : isLight
                    ? "bg-[#F8FAFC] border border-[#E2E8F0] text-[#94A3B8] cursor-not-allowed"
                    : "bg-white/5 border border-white/10 text-slate-500 cursor-not-allowed opacity-60"
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Role</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition ${
                  isLight
                    ? "bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155]"
                    : "polished-btn-slate"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Section 1: Assigned Users (Shown First) */}
          <div
            className={`space-y-3 pb-4 border-b text-xs ${
              isLight ? "border-[#E2E8F0]" : "border-white/15"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span
                  className={`text-[11px] font-black uppercase tracking-wider block ${
                    isLight ? "text-[#6D28D9]" : "text-purple-300"
                  }`}
                >
                  Section 1: Assigned Users ({assignedUsers.length})
                </span>
                <p
                  className={`text-[11px] ${
                    isLight ? "text-[#64748B]" : "opacity-75"
                  }`}
                >
                  Users inherit permissions from this role automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateToUsersTab(role)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition ${
                  isLight
                    ? "bg-[#F8FAFC] hover:bg-[#EEF2FF] border border-[#CBD5E1] text-[#3730A3]"
                    : "polished-btn-cyan"
                }`}
              >
                <span>Manage Users in Directory</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {assignedUsers.length === 0 ? (
              <div
                className={`p-4 rounded-2xl border text-xs text-center ${
                  isLight
                    ? "bg-[#F8FAFC] border-dashed border-[#CBD5E1] text-[#64748B]"
                    : "bg-black/30 border-white/10 opacity-75"
                }`}
              >
                No users are currently assigned to {role.name}.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                {assignedUsers.map((u) => (
                  <div
                    key={u.id}
                    className={`p-3 rounded-2xl flex items-center gap-3 transition duration-200 ${
                      isLight
                        ? "bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-[1.5px] border-[#F59E0B] hover:border-[#B45309] text-[#1C1917] shadow-[0_3px_10px_rgba(217,119,6,0.09)] hover:shadow-[0_8px_20px_rgba(217,119,6,0.18)] hover:-translate-y-0.5"
                        : "modal-tab-border-amber"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl font-black text-[11px] flex items-center justify-center shrink-0 ${
                        isLight
                          ? "bg-white border border-[#DFD3BC] text-[#1C1917]"
                          : "polished-btn-amber"
                      }`}
                    >
                      {u.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-black text-sm truncate">{u.name}</div>
                      <div
                        className={`text-[11px] truncate ${
                          isLight ? "text-[#6B6356]" : "opacity-80"
                        }`}
                      >
                        {u.email}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 2: Basic Details + Security Flag Alert */}
          <div className="space-y-4 text-xs">
            <span
              className={`text-[11px] font-black uppercase tracking-wider block ${
                isLight ? "text-[#4F46E5]" : "text-amber-300"
              }`}
            >
              Section 2: Role Identity &amp; Data Scope
            </span>

            {liveFlags.length > 0 && (
              <div
                className={`p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${
                  isLight
                    ? "bg-[#FFF5F7] border border-[#F8B4C2]"
                    : "modal-tab-border-rose"
                }`}
              >
                <div className="space-y-1 max-w-lg">
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${
                      isLight ? "text-[#BE123C]" : "text-rose-300"
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>SECURITY &amp; SCOPE FLAG DETECTED</span>
                  </span>
                  {liveFlags.map((fl) => (
                    <div key={fl.id}>
                      <p
                        className={`text-xs font-black ${
                          isLight ? "text-[#881337]" : "text-white"
                        }`}
                      >
                        {fl.title}
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          isLight ? "text-[#9F1239]" : "opacity-85"
                        }`}
                      >
                        {fl.detail}
                      </p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleResolveFlag}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition ${
                    isLight
                      ? "bg-[#E11D48] hover:bg-[#BE123C] text-white"
                      : "polished-btn-amber"
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Fix Scope Mismatch</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  className={`font-extrabold uppercase tracking-wider block mb-1.5 ${
                    isLight ? "text-[#334155]" : "opacity-80"
                  }`}
                >
                  Role Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={role.isSystem}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 font-bold outline-none transition ${
                    isLight
                      ? role.isSystem
                        ? "bg-[#F1F5F9] border-[#CBD5E1] text-[#64748B] cursor-not-allowed"
                        : "bg-white border-[#CBD5E1] focus:border-[#4F46E5] text-[#0F172A]"
                      : `bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300 ${
                          role.isSystem ? "opacity-70 cursor-not-allowed" : ""
                        }`
                  }`}
                />
              </div>

              <div>
                <label
                  className={`font-extrabold uppercase tracking-wider block mb-1.5 ${
                    isLight ? "text-[#334155]" : "opacity-80"
                  }`}
                >
                  Data Visibility Scope
                </label>
                <select
                  value={dataScope}
                  onChange={(e) => setDataScope(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 font-bold outline-none cursor-pointer ${
                    isLight
                      ? "bg-white border-[#CBD5E1] focus:border-[#4F46E5] text-[#0F172A]"
                      : "bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300"
                  }`}
                >
                  <option
                    value="Organization"
                    className={isLight ? "bg-white text-[#0F172A]" : "bg-[#0B1120] text-white"}
                  >
                    Organization (Global HQ)
                  </option>
                  <option
                    value="Assigned Franchise"
                    className={isLight ? "bg-white text-[#0F172A]" : "bg-[#0B1120] text-white"}
                  >
                    Assigned Franchise
                  </option>
                  <option
                    value="Assigned Team"
                    className={isLight ? "bg-white text-[#0F172A]" : "bg-[#0B1120] text-white"}
                  >
                    Assigned Team (Team Only)
                  </option>
                  <option
                    value="Own Profile Only"
                    className={isLight ? "bg-white text-[#0F172A]" : "bg-[#0B1120] text-white"}
                  >
                    Own Profile Only (Self Only)
                  </option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  className={`font-extrabold uppercase tracking-wider block mb-1.5 ${
                    isLight ? "text-[#334155]" : "opacity-80"
                  }`}
                >
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 font-semibold outline-none resize-none ${
                    isLight
                      ? "bg-white border-[#CBD5E1] focus:border-[#4F46E5] text-[#0F172A]"
                      : "bg-[#0B1120] border-cyan-400/50 text-white focus:border-amber-300"
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Granular Permissions */}
          <div className="space-y-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span
                className={`text-[11px] font-black uppercase tracking-wider ${
                  isLight ? "text-[#0369A1]" : "text-cyan-300"
                }`}
              >
                Section 3: Granular Permissions (Grouped by LMS Module)
              </span>
              <span
                className={`text-[10.5px] font-semibold ${
                  isLight ? "text-[#64748B]" : "opacity-75"
                }`}
              >
                Click any permission pill to toggle
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {MODULE_GROUPS.map((group, gIdx) => {
                const GroupIcon = group.icon;
                const activeCnt = Object.values(
                  permissions[group.key] || {}
                ).filter(Boolean).length;

                return (
                  <div
                    key={group.key}
                    className={`p-4 rounded-2xl space-y-2.5 ${
                      gIdx === MODULE_GROUPS.length - 1 ? "md:col-span-2" : ""
                    } ${isLight ? `border ${group.lightPod}` : group.darkAccent}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {isLight && (
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center ${group.lightIcon}`}
                          >
                            <GroupIcon className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <span className="font-black text-sm">{group.title}</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase font-mono ${
                          isLight ? "text-[#475569]" : "opacity-75"
                        }`}
                      >
                        {activeCnt} / {group.items.length} Active
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {group.items.map((item) => {
                        const isChecked = Boolean(
                          permissions[group.key]?.[item.key]
                        );
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handleTogglePerm(group.key, item.key)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition border ${
                              isLight
                                ? isChecked
                                  ? `${group.lightActiveBtn} shadow-xs`
                                  : "bg-white border-[#CBD5E1] text-[#475569] hover:border-[#94A3B8]"
                                : isChecked
                                ? "polished-btn-emerald border-transparent"
                                : "bg-[#11182E] border-white/15 text-slate-300 hover:border-white/35"
                            }`}
                          >
                            {isChecked ? (
                              <CheckSquare className="w-3.5 h-3.5" />
                            ) : (
                              <Square className="w-3.5 h-3.5 opacity-60" />
                            )}
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {confirmSaveModal && (
              <div
                className={`p-4 rounded-2xl space-y-3 ${
                  isLight
                    ? "bg-[#FFFBEB] border border-[#F6D68B]"
                    : "modal-tab-border-rose"
                }`}
              >
                <p
                  className={`text-xs font-bold leading-relaxed ${
                    isLight ? "text-[#78350F]" : "text-white"
                  }`}
                >
                  <strong>
                    This change affects {confirmSaveModal.affectedCount} users.
                  </strong>{" "}
                  They will immediately gain/lose access to{" "}
                  <strong
                    className={isLight ? "text-[#B45309]" : "text-amber-300"}
                  >
                    [{confirmSaveModal.modules}]
                  </strong>
                  . Confirm?
                </p>
                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfirmSaveModal(null)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                      isLight
                        ? "bg-white border border-[#CBD5E1] text-[#334155]"
                        : "polished-btn-slate"
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveRole(role.id, {
                        name: name.trim() || role.name,
                        description: description.trim() || role.description,
                        dataScope,
                        permissions,
                      });
                      setConfirmSaveModal(null);
                    }}
                    className={`px-4 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                      isLight
                        ? "bg-[#059669] hover:bg-[#047857] text-white"
                        : "polished-btn-emerald"
                    }`}
                  >
                    Confirm &amp; Apply
                  </button>
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              {isLight && (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className={`px-6 py-2.5 rounded-xl text-xs font-black cursor-pointer transition ${
                  isLight
                    ? "bg-[#1E1B4B] hover:bg-[#312E81] text-white shadow-sm"
                    : "polished-btn-amber"
                }`}
              >
                Save Role Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 2. DUAL-THEME CREATE NEW ROLE MODAL (LIGHT STUDIO + PRESERVED DARK NEON)
// ============================================================================
function CreateRoleModal({
  isOpen,
  onClose,
  onCreateRole,
  existingRoles,
  isLight,
}) {
  const defaultScratchPerms = {
    dashboard: { view_dashboard: true, view_analytics: false },
    programs: {
      view: true,
      assign: false,
      create: false,
      edit: false,
      publish: false,
    },
    users: { view: false, invite: false, edit: false, suspend: false },
    reports: { view: false, export_csv: false },
    settings: { view: false, manage_system: false },
  };

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dataScope, setDataScope] = useState("Assigned Franchise");
  const [templateId, setTemplateId] = useState("scratch");
  const [permissions, setPermissions] = useState(defaultScratchPerms);

  if (!isOpen) return null;

  const handleTemplateChange = (tpl) => {
    setTemplateId(tpl);
    if (tpl === "scratch") {
      setPermissions(defaultScratchPerms);
      return;
    }
    const found = existingRoles.find((r) => r.id === tpl);
    if (found) {
      setDataScope(found.dataScope);
      setPermissions(JSON.parse(JSON.stringify(found.permissions)));
    }
  };

  const handleToggleModuleQuick = (modKey) => {
    setPermissions((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      if (modKey === "dashboard") {
        next.dashboard.view_dashboard = !next.dashboard.view_dashboard;
      } else {
        next[modKey].view = !next[modKey].view;
      }
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const words = name.trim().split(/\s+/);
    const code =
      words.length >= 2
        ? (words[0][0] + words[1][0]).toUpperCase()
        : name.trim().slice(0, 2).toUpperCase();

    onCreateRole({
      id: `${name.trim().toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`,
      name: name.trim(),
      code,
      isSystem: false,
      description:
        description.trim() ||
        `Custom ${name.trim()} role scoped to ${dataScope}.`,
      dataScope,
      permissions,
    });
    setName("");
    setDescription("");
    setTemplateId("scratch");
    setPermissions(defaultScratchPerms);
    onClose();
  };

  const fieldCls = isLight
    ? "w-full rounded-xl bg-white border border-[#CBD5E1] focus:border-[#4F46E5] px-3.5 py-2.5 font-semibold text-[#0F172A] placeholder-[#94A3B8] outline-none"
    : "w-full rounded-xl bg-[#090D1A] border border-white/20 px-3.5 py-2.5 font-bold text-white outline-none focus:border-cyan-400";

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto ${
        isLight
          ? "bg-slate-900/45 backdrop-blur-xs"
          : "bg-black/80 backdrop-blur-md"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl rounded-3xl p-6 space-y-5 my-auto ${
          isLight
            ? "bg-white border border-[#DCE3EE] text-[#0F172A] shadow-[0_24px_65px_rgba(15,23,42,0.18)]"
            : "bg-[#0B1020] border-2 border-cyan-400/65 text-slate-100 shadow-2xl"
        }`}
      >
        <div
          className={`flex items-center justify-between border-b pb-3.5 ${
            isLight ? "border-[#E2E8F0]" : "border-white/15"
          }`}
        >
          <div>
            <span
              className={`text-[10px] font-black uppercase tracking-widest block ${
                isLight ? "text-[#4F46E5]" : "text-amber-300"
              }`}
            >
              RBAC POLICY ENGINE
            </span>
            <h3 className="text-xl font-black mt-0.5">Create New Role</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition ${
              isLight
                ? "bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155]"
                : "polished-btn-slate"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                className={`font-extrabold uppercase block mb-1.5 ${
                  isLight ? "text-[#334155]" : ""
                }`}
              >
                Role Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Regional Auditor"
                className={fieldCls}
              />
            </div>

            <div>
              <label
                className={`font-extrabold uppercase block mb-1.5 ${
                  isLight ? "text-[#334155]" : ""
                }`}
              >
                Data Scope
              </label>
              <select
                value={dataScope}
                onChange={(e) => setDataScope(e.target.value)}
                className={`${fieldCls} cursor-pointer`}
              >
                <option value="Organization">Organization (Global HQ)</option>
                <option value="Assigned Franchise">Assigned Franchise</option>
                <option value="Assigned Team">Assigned Team</option>
                <option value="Own Profile Only">Own Profile Only</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                className={`font-extrabold uppercase block mb-1.5 ${
                  isLight ? "text-[#334155]" : ""
                }`}
              >
                Clone Permissions From (Optional)
              </label>
              <select
                value={templateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className={`${fieldCls} cursor-pointer`}
              >
                <option value="scratch">Start from scratch</option>
                {existingRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    Clone from {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                className={`font-extrabold uppercase block mb-1.5 ${
                  isLight ? "text-[#334155]" : ""
                }`}
              >
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what members in this role are allowed to do..."
                className={`${fieldCls} resize-none`}
              />
            </div>
          </div>

          <div
            className={`p-3.5 rounded-2xl border space-y-2.5 ${
              isLight
                ? "bg-[#F8FAFC] border-[#E2E8F0]"
                : "bg-black/35 border-white/10"
            }`}
          >
            <span
              className={`text-[10px] font-black uppercase tracking-wider block ${
                isLight ? "text-[#64748B]" : "text-slate-400"
              }`}
            >
              Initial Module Access (Click to Toggle):
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                {
                  key: "dashboard",
                  label: "Dashboard",
                  on: permissions.dashboard?.view_dashboard,
                },
                {
                  key: "programs",
                  label: "Programs",
                  on: permissions.programs?.view,
                },
                { key: "users", label: "Users", on: permissions.users?.view },
                {
                  key: "reports",
                  label: "Reports",
                  on: permissions.reports?.view,
                },
                {
                  key: "settings",
                  label: "Settings",
                  on: permissions.settings?.view,
                },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => handleToggleModuleQuick(m.key)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 border cursor-pointer transition ${
                    isLight
                      ? m.on
                        ? "bg-[#ECFDF5] text-[#047857] border-[#86EFAC]"
                        : "bg-white text-[#64748B] border-[#CBD5E1] hover:border-[#94A3B8]"
                      : m.on
                      ? "polished-btn-emerald border-transparent"
                      : "polished-btn-slate opacity-70 border-transparent"
                  }`}
                >
                  {m.on ? (
                    <CheckSquare className="w-3.5 h-3.5" />
                  ) : (
                    <Square className="w-3.5 h-3.5 opacity-60" />
                  )}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div
            className={`flex items-center justify-end gap-2.5 pt-3 border-t ${
              isLight ? "border-[#E2E8F0]" : "border-white/15"
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2.5 rounded-xl font-extrabold cursor-pointer ${
                isLight
                  ? "bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155]"
                  : "polished-btn-slate"
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2.5 rounded-xl font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                isLight
                  ? "bg-[#1E1B4B] hover:bg-[#312E81] text-white shadow-sm"
                  : "polished-btn-amber"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Role</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 3. MAIN COMPONENT: RoleManagement.jsx (LIGHT THEME ADDED + DARK PRESERVED)
// ============================================================================
export default function RoleManagement() {
  const navigate = useNavigate();
  const { isLight, toggleTheme: handleToggleTheme } = usePageTheme();

  const [roles, setRoles] = useState([]);

  const fetchRoles = useCallback(async () => {
    try {
      const res = await api.get("/roles", { params: { _t: Date.now() } });
      const list = Array.isArray(res.data) ? res.data : [];
      setRoles(list.map(mapBackendRoleToUi));
    } catch (err) {
      console.error("Failed to fetch roles from backend database:", err);
      setRoles([]);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  // Filter & UI State
  const [kpiFilter, setKpiFilter] = useState("ALL"); // 'ALL' | 'SYSTEM' | 'CUSTOM' | 'FLAGS'
  const [selectedKpiCard, setSelectedKpiCard] = useState(null);
  const kpiGridRef = useRef(null);
  const [scopeFilter, setScopeFilter] = useState("All Scopes");

  useEffect(() => {
    if (!selectedKpiCard) return;
    const handleOutsideClick = (e) => {
      if (kpiGridRef.current && !kpiGridRef.current.contains(e.target)) {
        setSelectedKpiCard(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [selectedKpiCard]);
  const [searchRole, setSearchRole] = useState("");
  const [editingRoleId, setEditingRoleId] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [openMenuRoleId, setOpenMenuRoleId] = useState(null);
  const [headerOverflowOpen, setHeaderOverflowOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3600);
  };

  // Enrich Roles with Assigned User Counts, Module Counts & Security Flags
  const enrichedRoles = useMemo(() => {
    return roles.map((r) => {
      const assignedUsers = Array.isArray(r.assignedUsers) ? r.assignedUsers : [];
      const securityFlags = evaluateRoleSecurityFlags(r);
      const scopeMeta =
        DATA_SCOPE_OPTIONS.find((s) => s.value === r.dataScope) ||
        DATA_SCOPE_OPTIONS[2];

      const hasDashboard = Boolean(
        r.permissions?.dashboard?.view_dashboard ||
          r.permissions?.dashboard?.view_analytics
      );
      const hasPrograms = Boolean(r.permissions?.programs?.view);
      const hasUsers = Boolean(r.permissions?.users?.view);
      const hasReports = Boolean(
        r.permissions?.reports?.view || r.permissions?.reports?.export_csv
      );
      const hasSettings = Boolean(
        r.permissions?.settings?.view || r.permissions?.settings?.manage_system
      );

      const activeModulesCount = [
        hasDashboard,
        hasPrograms,
        hasUsers,
        hasReports,
        hasSettings,
      ].filter(Boolean).length;

      const totalGranularChecked = [
        ...Object.values(r.permissions?.dashboard || {}),
        ...Object.values(r.permissions?.programs || {}),
        ...Object.values(r.permissions?.users || {}),
        ...Object.values(r.permissions?.reports || {}),
        ...Object.values(r.permissions?.settings || {}),
      ].filter(Boolean).length;

      return {
        ...r,
        assignedUsers,
        userCount: assignedUsers.length,
        securityFlags,
        hasSecurityFlag: securityFlags.length > 0,
        scopeBadge: scopeMeta.badge,
        scopeIcon: scopeMeta.icon,
        hasDashboard,
        hasPrograms,
        hasUsers,
        hasReports,
        hasSettings,
        activeModulesCount,
        totalGranularChecked,
      };
    });
  }, [roles]);

  // 4 KPI Card Counts
  const roleKpis = useMemo(() => {
    const total = enrichedRoles.length;
    const system = enrichedRoles.filter((r) => r.isSystem).length;
    const custom = enrichedRoles.filter((r) => !r.isSystem).length;
    const securityFlags = enrichedRoles.filter((r) => r.hasSecurityFlag).length;
    return { total, system, custom, securityFlags };
  }, [enrichedRoles]);

  const filteredRoles = useMemo(() => {
    return enrichedRoles.filter((r) => {
      if (kpiFilter === "SYSTEM" && !r.isSystem) return false;
      if (kpiFilter === "CUSTOM" && r.isSystem) return false;
      if (kpiFilter === "FLAGS" && !r.hasSecurityFlag) return false;
      if (scopeFilter !== "All Scopes" && r.scopeBadge !== scopeFilter) {
        return false;
      }
      if (searchRole.trim()) {
        const q = searchRole.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.scopeBadge.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enrichedRoles, kpiFilter, scopeFilter, searchRole]);

  const activeEditingRole = useMemo(
    () => enrichedRoles.find((r) => r.id === editingRoleId) || null,
    [enrichedRoles, editingRoleId]
  );

  const handleNavigateToUsersByRole = (role) => {
    const slug = encodeURIComponent(role.name.toLowerCase().replace(/\s+/g, "-"));
    showToast(`Redirecting to User Directory filtered by "${role.name}"...`);
    try {
      navigate(`/admin/users?role=${slug}`);
    } catch {
      window.location.assign(`/admin/users?role=${slug}`);
    }
  };

  const handleSaveEditedRole = async (roleId, updatedData) => {
    const existing = roles.find((r) => r.id === roleId);
    try {
      if (existing && updatedData.name && updatedData.name !== existing.name) {
        await api.put(`/roles/${roleId}`, { role_name: updatedData.name });
      }

      const desiredPerms = {
        dashboard: Boolean(updatedData.permissions?.dashboard?.view_dashboard),
        programs: Boolean(updatedData.permissions?.programs?.view),
        reports: Boolean(updatedData.permissions?.reports?.view),
        analytics: Boolean(updatedData.permissions?.dashboard?.view_analytics),
        settings: Boolean(
          updatedData.permissions?.settings?.view ||
            updatedData.permissions?.settings?.manage_system
        ),
      };

      const oldPerms = {
        dashboard: Boolean(existing?.permissions?.dashboard?.view_dashboard),
        programs: Boolean(existing?.permissions?.programs?.view),
        reports: Boolean(existing?.permissions?.reports?.view),
        analytics: Boolean(existing?.permissions?.dashboard?.view_analytics),
        settings: Boolean(
          existing?.permissions?.settings?.view ||
            existing?.permissions?.settings?.manage_system
        ),
      };

      const updates = Object.entries(desiredPerms).filter(
        ([k, val]) => oldPerms[k] !== val
      );
      await Promise.all(
        updates.map(([permission, value]) =>
          api.put(`/roles/${roleId}/permissions`, { permission, value })
        )
      );

      await fetchRoles();
      setEditingRoleId(null);
      showToast(`Saved permission changes for "${updatedData.name}" to database!`);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to save role permissions.";
      showToast(`⚠️ ${msg}`);
    }
  };

  const handleDuplicateRole = async (sourceRole) => {
    try {
      await api.post("/roles", {
        role_name: `${sourceRole.name} (Copy)`,
        dashboard: Boolean(sourceRole.permissions?.dashboard?.view_dashboard),
        programs: Boolean(sourceRole.permissions?.programs?.view),
        reports: Boolean(sourceRole.permissions?.reports?.view),
        analytics: Boolean(sourceRole.permissions?.dashboard?.view_analytics),
        settings: Boolean(
          sourceRole.permissions?.settings?.view ||
            sourceRole.permissions?.settings?.manage_system
        ),
      });
      await fetchRoles();
      showToast(`Duplicated "${sourceRole.name}" in database!`);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to duplicate role.";
      showToast(`⚠️ ${msg}`);
    }
  };

  const handleDeleteRole = async (targetRole) => {
    if (targetRole.isSystem || targetRole.userCount > 0) return;
    try {
      await api.delete(`/roles/${targetRole.id}`);
      await fetchRoles();
      setEditingRoleId(null);
      showToast(`Deleted custom role "${targetRole.name}" from database.`);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to delete role.";
      showToast(`⚠️ ${msg}`);
    }
  };

  const handleExportRbacCSV = () => {
    const headers = [
      "Role Name,Type,Users Assigned,Data Scope,Dashboard,Programs,Users Module,Reports & Analytics,Settings,Security Flag,Description",
    ];
    const rows = enrichedRoles.map(
      (r) =>
        `"${r.name}","${r.isSystem ? "System" : "Custom"}",${r.userCount},"${
          r.scopeBadge
        }","${r.hasDashboard ? "Enabled" : "Disabled"}","${
          r.hasPrograms ? "Enabled" : "Disabled"
        }","${r.hasUsers ? "Enabled" : "Disabled"}","${
          r.hasReports ? "Enabled" : "Disabled"
        }","${r.hasSettings ? "Enabled" : "Disabled"}","${
          r.hasSecurityFlag ? r.securityFlags[0]?.title : "Clean"
        }","${r.description}"`
    );
    const blob = new Blob(["\uFEFF" + [...headers, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Saarthi_Roles_And_Permissions_Matrix_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported Roles & Permissions Matrix CSV!");
  };

  // Preserved Dark-Mode User Tab Variants
  const userTabDimVariants = [
    "perm-user-tab-cyan",
    "perm-user-tab-amber",
    "perm-user-tab-purple",
    "perm-user-tab-emerald",
    "perm-user-tab-rose",
  ];

  return (
    <MainLayout dark={!isLight} mainClassName={isLight ? "!bg-[#F7EFE0]" : ""}>
      <div
        onClick={() => {
          setOpenMenuRoleId(null);
          setHeaderOverflowOpen(false);
        }}
        className={`-m-4 sm:-m-6 p-5 sm:p-7 min-h-screen font-sans space-y-6 overflow-x-hidden relative transition-colors duration-200 ${
          isLight
            ? "bg-[#F7EFE0] text-[#0F172A] selection:bg-amber-200 selection:text-amber-950"
            : "rbac-full-tab-live-canvas text-slate-100 selection:bg-amber-400 selection:text-slate-950"
        }`}
      >
        <style>{`
          /* ===============================================================
             PRESERVED DARK MODE STYLES (UNCHANGED)
          =============================================================== */
          @keyframes fullTabGradientFlow {
            0%   { background-position: 0% 50%; }
            50%  { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          @keyframes fullTabOrbRoamA {
            0%   { transform: translate3d(-12%, -10%, 0) scale(1);    filter: blur(60px) hue-rotate(0deg); }
            33%  { transform: translate3d(55%, 20%, 0)   scale(1.28); filter: blur(60px) hue-rotate(60deg); }
            66%  { transform: translate3d(18%, 60%, 0)   scale(0.95); filter: blur(60px) hue-rotate(120deg); }
            100% { transform: translate3d(-12%, -10%, 0) scale(1);    filter: blur(60px) hue-rotate(0deg); }
          }
          @keyframes fullTabOrbRoamB {
            0%   { transform: translate3d(75%, -8%, 0)  scale(1.12); filter: blur(60px) hue-rotate(0deg); }
            33%  { transform: translate3d(10%, 48%, 0)  scale(0.92); filter: blur(60px) hue-rotate(-70deg); }
            66%  { transform: translate3d(68%, 72%, 0)  scale(1.24); filter: blur(60px) hue-rotate(-140deg); }
            100% { transform: translate3d(75%, -8%, 0)  scale(1.12); filter: blur(60px) hue-rotate(0deg); }
          }
          @keyframes fullTabOrbRoamC {
            0%   { transform: translate3d(30%, 75%, 0) scale(1.05); filter: blur(65px) hue-rotate(0deg); }
            50%  { transform: translate3d(-8%, 22%, 0) scale(1.3);  filter: blur(65px) hue-rotate(90deg); }
            100% { transform: translate3d(30%, 75%, 0) scale(1.05); filter: blur(65px) hue-rotate(0deg); }
          }
          .rbac-full-tab-live-canvas {
            position: relative;
            isolation: isolate;
            background: linear-gradient(130deg, #090718 0%, #1B0D36 22%, #081E36 46%, #260E2E 72%, #092226 100%);
            background-size: 320% 320%;
            animation: fullTabGradientFlow 10s ease-in-out infinite;
          }
          .overall-live-orb-1 {
            position: fixed;
            width: 560px;
            height: 560px;
            top: 2%;
            left: 2%;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, rgba(236, 72, 153, 0.46) 0%, rgba(168, 85, 247, 0.34) 48%, transparent 74%);
            animation: fullTabOrbRoamA 9s ease-in-out infinite;
            will-change: transform, filter;
          }
          .overall-live-orb-2 {
            position: fixed;
            width: 600px;
            height: 600px;
            top: 6%;
            right: 2%;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, rgba(34, 211, 238, 0.44) 0%, rgba(99, 102, 241, 0.32) 48%, transparent 74%);
            animation: fullTabOrbRoamB 10.5s ease-in-out infinite;
            will-change: transform, filter;
          }
          .overall-live-orb-3 {
            position: fixed;
            width: 540px;
            height: 540px;
            bottom: 2%;
            left: 26%;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, rgba(245, 158, 11, 0.4) 0%, rgba(16, 185, 129, 0.3) 48%, transparent 74%);
            animation: fullTabOrbRoamC 8.5s ease-in-out infinite;
            will-change: transform, filter;
          }
          .rbac-main-glass-section {
            position: relative;
            z-index: 10;
            background: rgba(8, 11, 24, 0.52);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border: 1.5px solid rgba(216, 180, 254, 0.45);
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.82), inset 0 1px 2px rgba(255, 255, 255, 0.25);
          }
          @keyframes slowAccentShadeDrift {
            0%   { background-position: 0% 0%, 100% 100%, 50% 50%; }
            33%  { background-position: 100% 25%, 0% 75%, 50% 50%; }
            66%  { background-position: 35% 100%, 75% 15%, 50% 50%; }
            100% { background-position: 0% 0%, 100% 100%, 50% 50%; }
          }
          .perm-user-tab-cyan,
          .perm-user-tab-amber,
          .perm-user-tab-purple,
          .perm-user-tab-emerald,
          .perm-user-tab-rose {
            position: relative;
            background-size: 230% 230%, 230% 230%, 100% 100% !important;
            animation: slowAccentShadeDrift 16s ease-in-out infinite !important;
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.28s ease, border-color 0.28s ease !important;
          }
          .perm-user-tab-cyan {
            background-image:
              radial-gradient(circle at 18% 22%, rgba(34, 211, 238, 0.24) 0%, transparent 55%),
              radial-gradient(circle at 84% 80%, rgba(14, 165, 233, 0.2) 0%, transparent 58%),
              linear-gradient(155deg, #0D1F33 0%, #091524 55%, #070E1A 100%) !important;
            border: 1.8px solid rgba(56, 189, 248, 0.82) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.8), 0 0 22px -4px rgba(34, 211, 238, 0.28), inset 0 0 24px rgba(34, 211, 238, 0.1), inset 0 1px 1.5px rgba(255, 255, 255, 0.28) !important;
          }
          .perm-user-tab-cyan:hover { transform: translateY(-4px); border-color: #7DD3FC !important; box-shadow: 0 14px 32px -6px rgba(0, 0, 0, 0.85), 0 0 28px 0px rgba(34, 211, 238, 0.42), inset 0 0 28px rgba(34, 211, 238, 0.16) !important; }
          .perm-user-tab-amber {
            background-image:
              radial-gradient(circle at 18% 22%, rgba(245, 158, 11, 0.24) 0%, transparent 55%),
              radial-gradient(circle at 84% 80%, rgba(217, 119, 6, 0.2) 0%, transparent 58%),
              linear-gradient(155deg, #271C12 0%, #19120C 55%, #110C09 100%) !important;
            border: 1.8px solid rgba(251, 191, 36, 0.82) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.8), 0 0 22px -4px rgba(245, 158, 11, 0.28), inset 0 0 24px rgba(245, 158, 11, 0.1), inset 0 1px 1.5px rgba(255, 255, 255, 0.28) !important;
          }
          .perm-user-tab-amber:hover { transform: translateY(-4px); border-color: #FDE047 !important; box-shadow: 0 14px 32px -6px rgba(0, 0, 0, 0.85), 0 0 28px 0px rgba(245, 158, 11, 0.42), inset 0 0 28px rgba(245, 158, 11, 0.16) !important; }
          .perm-user-tab-purple {
            background-image:
              radial-gradient(circle at 18% 22%, rgba(168, 85, 247, 0.26) 0%, transparent 55%),
              radial-gradient(circle at 84% 80%, rgba(139, 92, 246, 0.22) 0%, transparent 58%),
              linear-gradient(155deg, #211638 0%, #150E26 55%, #0D0919 100%) !important;
            border: 1.8px solid rgba(192, 132, 252, 0.84) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.8), 0 0 22px -4px rgba(168, 85, 247, 0.3), inset 0 0 24px rgba(168, 85, 247, 0.12), inset 0 1px 1.5px rgba(255, 255, 255, 0.28) !important;
          }
          .perm-user-tab-purple:hover { transform: translateY(-4px); border-color: #E9D5FF !important; box-shadow: 0 14px 32px -6px rgba(0, 0, 0, 0.85), 0 0 28px 0px rgba(168, 85, 247, 0.44), inset 0 0 28px rgba(168, 85, 247, 0.18) !important; }
          .perm-user-tab-emerald {
            background-image:
              radial-gradient(circle at 18% 22%, rgba(16, 185, 129, 0.24) 0%, transparent 55%),
              radial-gradient(circle at 84% 80%, rgba(5, 150, 105, 0.2) 0%, transparent 58%),
              linear-gradient(155deg, #0D2622 0%, #091917 55%, #06100F 100%) !important;
            border: 1.8px solid rgba(52, 211, 153, 0.82) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.8), 0 0 22px -4px rgba(16, 185, 129, 0.28), inset 0 0 24px rgba(16, 185, 129, 0.1), inset 0 1px 1.5px rgba(255, 255, 255, 0.28) !important;
          }
          .perm-user-tab-emerald:hover { transform: translateY(-4px); border-color: #6EE7B7 !important; box-shadow: 0 14px 32px -6px rgba(0, 0, 0, 0.85), 0 0 28px 0px rgba(16, 185, 129, 0.42), inset 0 0 28px rgba(16, 185, 129, 0.16) !important; }
          .perm-user-tab-rose {
            background-image:
              radial-gradient(circle at 18% 22%, rgba(244, 63, 94, 0.24) 0%, transparent 55%),
              radial-gradient(circle at 84% 80%, rgba(225, 29, 72, 0.2) 0%, transparent 58%),
              linear-gradient(155deg, #2A1321 0%, #1B0C16 55%, #11080E 100%) !important;
            border: 1.8px solid rgba(251, 113, 133, 0.82) !important;
            box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.8), 0 0 22px -4px rgba(244, 63, 94, 0.28), inset 0 0 24px rgba(244, 63, 94, 0.1), inset 0 1px 1.5px rgba(255, 255, 255, 0.28) !important;
          }
          .perm-user-tab-rose:hover { transform: translateY(-4px); border-color: #FDA4AF !important; box-shadow: 0 14px 32px -6px rgba(0, 0, 0, 0.85), 0 0 28px 0px rgba(244, 63, 94, 0.42), inset 0 0 28px rgba(244, 63, 94, 0.16) !important; }

          .polished-btn-purple {
            background: linear-gradient(180deg, #5B35B5 0%, #43248F 100%) !important;
            border: 1.5px solid rgba(216, 180, 254, 0.72) !important;
            color: #F5F3FF !important;
            box-shadow: 0 4px 12px rgba(76, 29, 149, 0.38), inset 0 1px 0.5px rgba(255, 255, 255, 0.22) !important;
            transition: all 0.2s ease !important;
          }
          .polished-btn-purple:hover { background: linear-gradient(180deg, #6D42D1 0%, #4E2BA3 100%) !important; border-color: #E9D5FF !important; transform: translateY(-1.5px); }
          .polished-btn-cyan {
            background: linear-gradient(180deg, #0E7490 0%, #095269 100%) !important;
            border: 1.5px solid rgba(103, 232, 249, 0.72) !important;
            color: #ECFEFF !important;
            box-shadow: 0 4px 12px rgba(8, 145, 178, 0.36), inset 0 1px 0.5px rgba(255, 255, 255, 0.22) !important;
            transition: all 0.2s ease !important;
          }
          .polished-btn-cyan:hover { background: linear-gradient(180deg, #0891B2 0%, #0E6480 100%) !important; border-color: #A5F3FC !important; transform: translateY(-1.5px); }
          .polished-btn-amber {
            background: linear-gradient(180deg, #B45309 0%, #853A07 100%) !important;
            border: 1.5px solid rgba(253, 224, 71, 0.78) !important;
            color: #FEF9C3 !important;
            box-shadow: 0 4px 12px rgba(180, 83, 9, 0.38), inset 0 1px 0.5px rgba(255, 255, 255, 0.24) !important;
            transition: all 0.2s ease !important;
          }
          .polished-btn-amber:hover { background: linear-gradient(180deg, #D97706 0%, #9A4408 100%) !important; border-color: #FEF08A !important; color: #FFFFFF !important; transform: translateY(-1.5px); }
          .polished-btn-emerald {
            background: linear-gradient(180deg, #0F765E 0%, #095241 100%) !important;
            border: 1.5px solid rgba(110, 231, 183, 0.72) !important;
            color: #ECFDF5 !important;
            box-shadow: 0 4px 12px rgba(5, 150, 105, 0.36), inset 0 1px 0.5px rgba(255, 255, 255, 0.22) !important;
            transition: all 0.2s ease !important;
          }
          .polished-btn-emerald:hover { background: linear-gradient(180deg, #059669 0%, #0B634F 100%) !important; border-color: #A7F3D0 !important; transform: translateY(-1.5px); }
          .polished-btn-rose {
            background: linear-gradient(180deg, #BE123C 0%, #881337 100%) !important;
            border: 1.5px solid rgba(253, 164, 175, 0.75) !important;
            color: #FFF1F2 !important;
            box-shadow: 0 4px 12px rgba(190, 18, 60, 0.38), inset 0 1px 0.5px rgba(255, 255, 255, 0.22) !important;
            transition: all 0.2s ease !important;
          }
          .polished-btn-rose:hover { background: linear-gradient(180deg, #E11D48 0%, #9F1239 100%) !important; border-color: #FECDD3 !important; transform: translateY(-1.5px); }
          .polished-btn-slate {
            background: linear-gradient(180deg, #273249 0%, #182032 100%) !important;
            border: 1.5px solid rgba(148, 163, 184, 0.65) !important;
            color: #F8FAFC !important;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5), inset 0 1px 0.5px rgba(255, 255, 255, 0.2) !important;
            transition: all 0.2s ease !important;
          }
          .polished-btn-slate:hover { background: linear-gradient(180deg, #33415C 0%, #1F293F 100%) !important; border-color: #CBD5E1 !important; color: #FEF08A !important; transform: translateY(-1.5px); }

          .modal-tab-border-cyan    { background: #0B1120 !important; border: 1.8px solid rgba(34, 211, 238, 0.82) !important; }
          .modal-tab-border-amber   { background: #0B1120 !important; border: 1.8px solid rgba(251, 191, 36, 0.82) !important; }
          .modal-tab-border-purple  { background: #0B1120 !important; border: 1.8px solid rgba(192, 132, 252, 0.82) !important; }
          .modal-tab-border-emerald { background: #0B1120 !important; border: 1.8px solid rgba(52, 211, 153, 0.82) !important; }
          .modal-tab-border-rose    { background: #0B1120 !important; border: 1.8px solid rgba(251, 113, 133, 0.82) !important; }

          /* Light Theme Surface & Matching Color-Cycle Cards */
          .rbac-light-shell {
            background: #FFFFFF;
            border: 1.5px solid #DECFA8;
            box-shadow: 0 10px 28px rgba(120, 82, 24, 0.08);
          }
          .light-role-tab {
            transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.24s ease, border-color 0.24s ease;
          }
          .light-role-tab:hover {
            transform: translateY(-4px);
          }
          .light-role-tab-cyan {
            background: linear-gradient(155deg, #F0F9FF 0%, #E0F2FE 55%, #EFF6FF 100%);
            border: 1.8px solid #38BDF8;
            box-shadow: 0 8px 22px rgba(2, 132, 199, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9);
          }
          .light-role-tab-cyan:hover { border-color: #0284C7; box-shadow: 0 14px 28px rgba(2, 132, 199, 0.2); }
          .light-role-tab-amber {
            background: linear-gradient(155deg, #FFFBEB 0%, #FEF3C7 55%, #FFF7ED 100%);
            border: 1.8px solid #F59E0B;
            box-shadow: 0 8px 22px rgba(217, 119, 6, 0.13), inset 0 1px 0 rgba(255, 255, 255, 0.9);
          }
          .light-role-tab-amber:hover { border-color: #B45309; box-shadow: 0 14px 28px rgba(217, 119, 6, 0.22); }
          .light-role-tab-purple {
            background: linear-gradient(155deg, #F5F3FF 0%, #EDE9FE 55%, #FAF5FF 100%);
            border: 1.8px solid #A78BFA;
            box-shadow: 0 8px 22px rgba(109, 40, 217, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9);
          }
          .light-role-tab-purple:hover { border-color: #7C3AED; box-shadow: 0 14px 28px rgba(109, 40, 217, 0.2); }
          .light-role-tab-emerald {
            background: linear-gradient(155deg, #ECFDF5 0%, #D1FAE5 55%, #F0FDF4 100%);
            border: 1.8px solid #34D399;
            box-shadow: 0 8px 22px rgba(5, 150, 105, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9);
          }
          .light-role-tab-emerald:hover { border-color: #059669; box-shadow: 0 14px 28px rgba(5, 150, 105, 0.2); }
          .light-role-tab-rose {
            background: linear-gradient(155deg, #FFF1F2 0%, #FFE4E6 55%, #FFF5F5 100%);
            border: 1.8px solid #FB7185;
            box-shadow: 0 8px 22px rgba(225, 29, 72, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9);
          }
          .light-role-tab-rose:hover { border-color: #E11D48; box-shadow: 0 14px 28px rgba(225, 29, 72, 0.2); }
        `}</style>

        {/* Dark-Mode Only Live Background Orbs */}
        {!isLight && (
          <>
            <div className="overall-live-orb-1" />
            <div className="overall-live-orb-2" />
            <div className="overall-live-orb-3" />
          </>
        )}

        {/* Dual-Theme Toast Notification */}
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl flex items-center gap-3 text-xs font-extrabold shadow-xl ${
              isLight
                ? "bg-[#1E1B4B] text-white border border-[#4338CA]"
                : "bg-[#0D1126] border-2 border-purple-400/75 text-amber-300 shadow-[0_0_28px_rgba(168,85,247,0.45)]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* ===================================================================
            1. TOP PAGE HEADER BAR (IDENTICAL LAYOUT IN LIGHT & DARK)
        =================================================================== */}
        <header
          className={`relative rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 overflow-visible transition-colors duration-200 ${
            isLight
              ? "rbac-light-shell"
              : "rbac-main-glass-section"
          }`}
        >
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                isLight
                  ? "bg-gradient-to-br from-[#6D28D9] to-[#4338CA] border border-[#C4B5FD] text-white shadow-sm"
                  : "polished-btn-purple"
              }`}
            >
              <Shield className="w-6 h-6" />
            </div>

            <div>
              <h1
                className={`text-2xl sm:text-3xl font-black tracking-tight ${
                  isLight ? "text-[#1C1917]" : "text-white"
                }`}
              >
                Roles &amp; Permissions
              </h1>
              <p
                className={`text-xs sm:text-sm mt-0.5 font-semibold ${
                  isLight ? "text-[#57534E]" : "opacity-80"
                }`}
              >
                Define module permissions, action privileges, and data visibility scopes across the organization.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 ml-auto">
            {/* 1-Click Direct Theme Switcher */}
            <button
              type="button"
              onClick={handleToggleTheme}
              title={isLight ? "Switch to Dark Vault" : "Switch to Light Theme"}
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                isLight
                  ? "bg-[#FCF8EE] hover:bg-white border border-[#DECFA8] text-[#1C1917] shadow-2xs"
                  : "polished-btn-slate"
              }`}
            >
              {isLight ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#4F46E5]" />
                  <span>Dark Mode</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                  <span>Light Theme</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportRbacCSV}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition ${
                isLight
                  ? "bg-gradient-to-b from-[#0284C7] to-[#0369A1] hover:brightness-110 border border-[#7DD3FC] text-white shadow-sm"
                  : "polished-btn-cyan"
              }`}
            >
              <Download className="w-4 h-4" />
              <span>Export Matrix CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className={`px-5 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition ${
                isLight
                  ? "bg-gradient-to-b from-[#D97706] to-[#B45309] hover:brightness-110 border border-[#FDE68A] text-white shadow-sm"
                  : "polished-btn-amber"
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Create New Role</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setHeaderOverflowOpen((prev) => !prev);
                }}
                className={`px-3 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1 cursor-pointer transition ${
                  isLight
                    ? "bg-[#FCF8EE] hover:bg-white border border-[#DECFA8] text-[#44403C]"
                    : "polished-btn-slate"
                }`}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {headerOverflowOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute right-0 mt-2 w-56 rounded-2xl shadow-2xl py-1.5 z-50 text-xs ${
                    isLight
                      ? "bg-white border border-[#DECFA8] text-[#1C1917]"
                      : "bg-[#0B1120] border-2 border-cyan-400/60 text-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={async () => {
                      setHeaderOverflowOpen(false);
                      await fetchRoles();
                      showToast("Synced roles & permissions from backend database!");
                    }}
                    className={`w-full px-4 py-2.5 flex items-center gap-2.5 font-bold cursor-pointer text-left ${
                      isLight
                        ? "hover:bg-[#FCF8EE] text-[#1C1917]"
                        : "hover:bg-white/10"
                    }`}
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${
                        isLight ? "text-[#0284C7]" : "text-cyan-300"
                      }`}
                    />
                    <span>Refresh from Database</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setHeaderOverflowOpen(false);
                      handleToggleTheme();
                    }}
                    className={`w-full px-4 py-2.5 flex items-center gap-2.5 font-bold cursor-pointer border-t mt-1 pt-2 text-left ${
                      isLight
                        ? "hover:bg-[#FCF8EE] border-[#EFE6D2] text-[#1C1917]"
                        : "hover:bg-white/10 border-white/10"
                    }`}
                  >
                    {isLight ? (
                      <Moon className="w-4 h-4 text-[#4F46E5]" />
                    ) : (
                      <Sun className="w-4 h-4 text-amber-300" />
                    )}
                    <span>
                      Switch to {isLight ? "Dark Mode" : "Light Theme"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ===================================================================
            2. ENHANCED 4 KPI CARDS (NO DEFAULT SELECTION + OUTSIDE CLICK RESET)
        =================================================================== */}
        <section
          ref={kpiGridRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10"
        >
          {[
            {
              id: "ALL",
              darkTag: "01 • TOTAL ROLES",
              value: roleKpis.total,
              unit: roleKpis.total === 1 ? "Role" : "Roles",
              subtitle: "All defined system & custom roles",
              darkCardCls: "kpi-vivid-cyan",
              darkTagCls: "text-cyan-100",
              darkIconBox:
                "bg-cyan-500/35 border border-cyan-200/70 text-white shadow-[0_6px_16px_rgba(0,0,0,0.4)]",
              lightCardCls:
                "bg-gradient-to-br from-[#E6FCF5] via-[#C3FAE8] to-[#96F2D7] border-2 border-[#12B886] hover:border-[#0F766E] shadow-[0_10px_24px_rgba(13,148,136,0.14),inset_0_1.5px_0_rgba(255,255,255,0.88)] hover:-translate-y-1",
              lightGloss: "bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.65),transparent_58%)]",
              lightTagCls: "text-[#0F766E]",
              lightIconBox:
                "bg-gradient-to-br from-[#0D9488] to-[#0F766E] border border-[#5EEAD4] text-white shadow-[0_6px_14px_rgba(13,148,136,0.3)]",
              lightNumCls: "text-[#042F2E]",
              lightUnitCls: "text-[#0F766E]",
              lightSubCls: "text-[#115E59]/90",
              lightActiveRing:
                "!border-[#0F766E] ring-4 ring-[#14B8A6]/25 shadow-[0_14px_30px_rgba(13,148,136,0.24)] -translate-y-0.5",
              delayA: "0s",
              delayB: "-2.4s",
              darkIcon: <Users className="w-5 h-5 stroke-[2.2]" />,
              lightIcon: <Users className="w-5 h-5 stroke-[2.2]" />,
            },
            {
              id: "SYSTEM",
              darkTag: "02 • SYSTEM ROLES",
              value: roleKpis.system,
              unit: "Core Locked",
              subtitle: "Locked core (Master Admin & Admin)",
              darkCardCls: "kpi-vivid-purple",
              darkTagCls: "text-purple-100",
              darkIconBox:
                "bg-purple-500/35 border border-purple-200/70 text-white shadow-[0_6px_16px_rgba(0,0,0,0.4)]",
              lightCardCls:
                "bg-gradient-to-br from-[#EEF2FF] via-[#DCE4FE] to-[#C3D0FD] border-2 border-[#6366F1] hover:border-[#3730A3] shadow-[0_10px_24px_rgba(79,70,229,0.14),inset_0_1.5px_0_rgba(255,255,255,0.88)] hover:-translate-y-1",
              lightGloss: "bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.65),transparent_58%)]",
              lightTagCls: "text-[#3730A3]",
              lightIconBox:
                "bg-gradient-to-br from-[#4F46E5] to-[#3730A3] border border-[#A5B4FC] text-white shadow-[0_6px_14px_rgba(79,70,229,0.3)]",
              lightNumCls: "text-[#1E1B4B]",
              lightUnitCls: "text-[#4338CA]",
              lightSubCls: "text-[#312E81]/90",
              lightActiveRing:
                "!border-[#3730A3] ring-4 ring-[#6366F1]/25 shadow-[0_14px_30px_rgba(79,70,229,0.24)] -translate-y-0.5",
              delayA: "-2.6s",
              delayB: "-5.1s",
              darkIcon: <Shield className="w-5 h-5 stroke-[2.2]" />,
              lightIcon: <Shield className="w-5 h-5 stroke-[2.2]" />,
            },
            {
              id: "CUSTOM",
              darkTag: "03 • CUSTOM ROLES",
              value: roleKpis.custom,
              unit: "Custom",
              subtitle: "Franchise & custom staff roles",
              darkCardCls: "kpi-vivid-amber",
              darkTagCls: "text-amber-100",
              darkIconBox:
                "bg-amber-500/35 border border-amber-200/70 text-amber-50 shadow-[0_6px_16px_rgba(0,0,0,0.4)]",
              lightCardCls:
                "bg-gradient-to-br from-[#FFF0E8] via-[#FFD8C4] to-[#FFBFA0] border-2 border-[#F97316] hover:border-[#C2410C] shadow-[0_10px_24px_rgba(234,88,12,0.15),inset_0_1.5px_0_rgba(255,255,255,0.88)] hover:-translate-y-1",
              lightGloss: "bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.65),transparent_58%)]",
              lightTagCls: "text-[#9A3412]",
              lightIconBox:
                "bg-gradient-to-br from-[#EA580C] to-[#C2410C] border border-[#FDBA74] text-white shadow-[0_6px_14px_rgba(234,88,12,0.3)]",
              lightNumCls: "text-[#431407]",
              lightUnitCls: "text-[#C2410C]",
              lightSubCls: "text-[#7C2D12]/90",
              lightActiveRing:
                "!border-[#C2410C] ring-4 ring-[#F97316]/25 shadow-[0_14px_30px_rgba(234,88,12,0.24)] -translate-y-0.5",
              delayA: "-5.2s",
              delayB: "-7.8s",
              darkIcon: <Award className="w-5 h-5 stroke-[2.2]" />,
              lightIcon: <Award className="w-5 h-5 stroke-[2.2]" />,
            },
            {
              id: "FLAGS",
              darkTag: "04 • SECURITY FLAGS",
              value: roleKpis.securityFlags,
              unit: roleKpis.securityFlags === 1 ? "Alert" : "Alerts",
              subtitle:
                roleKpis.securityFlags > 0
                  ? "Elevated scope permissions"
                  : "All role scopes verified clean",
              darkCardCls: "kpi-vivid-crimson",
              darkTagCls: "text-rose-100",
              darkIconBox:
                "bg-rose-500/35 border border-rose-200/70 text-rose-50 shadow-[0_6px_16px_rgba(0,0,0,0.4)]",
              lightCardCls:
                roleKpis.securityFlags > 0
                  ? "bg-gradient-to-br from-[#FFF0F6] via-[#FCCEE2] to-[#F9A8CB] border-2 border-[#EC4899] hover:border-[#9D174D] shadow-[0_10px_24px_rgba(219,39,119,0.14),inset_0_1.5px_0_rgba(255,255,255,0.88)] hover:-translate-y-1"
                  : "bg-gradient-to-br from-[#EFF8FF] via-[#D6EBFE] to-[#B6DCFD] border-2 border-[#0EA5E9] hover:border-[#0369A1] shadow-[0_10px_24px_rgba(2,132,199,0.14),inset_0_1.5px_0_rgba(255,255,255,0.88)] hover:-translate-y-1",
              lightGloss: "bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.65),transparent_58%)]",
              lightTagCls:
                roleKpis.securityFlags > 0 ? "text-[#9D174D]" : "text-[#0369A1]",
              lightIconBox:
                roleKpis.securityFlags > 0
                  ? "bg-gradient-to-br from-[#DB2777] to-[#9D174D] border border-[#F9A8D4] text-white shadow-[0_6px_14px_rgba(219,39,119,0.3)]"
                  : "bg-gradient-to-br from-[#0284C7] to-[#0369A1] border border-[#7DD3FC] text-white shadow-[0_6px_14px_rgba(2,132,199,0.3)]",
              lightNumCls:
                roleKpis.securityFlags > 0 ? "text-[#500724]" : "text-[#082F49]",
              lightUnitCls:
                roleKpis.securityFlags > 0 ? "text-[#BE185D]" : "text-[#0369A1]",
              lightSubCls:
                roleKpis.securityFlags > 0 ? "text-[#831843]/90" : "text-[#0C4A6E]/90",
              lightActiveRing:
                roleKpis.securityFlags > 0
                  ? "!border-[#9D174D] ring-4 ring-[#EC4899]/25 shadow-[0_14px_30px_rgba(219,39,119,0.24)] -translate-y-0.5"
                  : "!border-[#0369A1] ring-4 ring-[#0EA5E9]/25 shadow-[0_14px_30px_rgba(2,132,199,0.24)] -translate-y-0.5",
              delayA: "-7.8s",
              delayB: "-3.5s",
              darkIcon: <Flame className="w-5 h-5 stroke-[2.2]" />,
              lightIcon: <Flame className="w-5 h-5 stroke-[2.2]" />,
            },
          ].map((card) => {
            const isSelected = selectedKpiCard === card.id;
            return (
              <div
                key={card.id}
                onClick={() => {
                  if (isSelected) {
                    setSelectedKpiCard(null);
                    setKpiFilter("ALL");
                  } else {
                    setSelectedKpiCard(card.id);
                    setKpiFilter(card.id);
                  }
                }}
                className={`relative overflow-hidden cursor-pointer group rounded-[1.25rem] px-5 py-4 flex flex-col justify-between space-y-3 select-none transition-all duration-200 ${
                  isLight
                    ? `${card.lightCardCls} ${isSelected ? card.lightActiveRing : ""}`
                    : `kpi-vivid-card ${card.darkCardCls} ${
                        isSelected
                          ? "ring-2 ring-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.45)] -translate-y-0.5"
                          : ""
                      }`
                }`}
              >
                {/* Specular gloss highlight in Light Mode / Waves in Dark Mode */}
                {isLight ? (
                  <div className={`pointer-events-none absolute inset-0 ${card.lightGloss}`} />
                ) : (
                  <>
                    <div
                      className="kpi-flow-wave-a"
                      style={{ animationDelay: card.delayA }}
                    />
                    <div
                      className="kpi-flow-wave-b"
                      style={{ animationDelay: card.delayB }}
                    />
                  </>
                )}

                {/* Top Row: Tag, Large Number & Icon Capsule */}
                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`text-[11px] font-black uppercase tracking-[0.14em] block ${
                        isLight
                          ? card.lightTagCls
                          : `drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)] ${card.darkTagCls}`
                      }`}
                    >
                      {card.darkTag}
                    </span>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span
                        className={`text-4xl sm:text-[42px] font-black font-mono leading-none ${
                          isLight
                            ? card.lightNumCls
                            : "text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
                        }`}
                      >
                        {card.value}
                      </span>
                      <span
                        className={`text-[13px] font-extrabold ${
                          isLight ? card.lightUnitCls : "text-white/90"
                        }`}
                      >
                        {card.unit}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                      isLight ? card.lightIconBox : card.darkIconBox
                    }`}
                  >
                    {isLight ? card.lightIcon : card.darkIcon}
                  </div>
                </div>

                {/* Bottom Row: Same compact proportions as User Management KPI cards */}
                <div className="relative z-10 flex items-center justify-between gap-2 pt-0.5">
                  <span
                    className={`text-[12.5px] font-semibold leading-snug truncate ${
                      isLight
                        ? card.lightSubCls
                        : "text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
                    }`}
                  >
                    {card.subtitle}
                  </span>
                  {isSelected && (
                    <span
                      className={`text-[10.5px] font-black whitespace-nowrap shrink-0 ${
                        isLight ? card.lightTagCls : "text-amber-300"
                      }`}
                    >
                      • Selected
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* ===================================================================
            3. ROLE ACCESS PROFILE CARDS SECTION
        =================================================================== */}
        <section
          className={`rounded-3xl p-5 sm:p-6 space-y-5 relative overflow-visible z-10 transition-colors duration-200 ${
            isLight
              ? "rbac-light-shell"
              : "rbac-main-glass-section"
          }`}
        >
          {/* Section Header & Scope Filter Bar */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 border-b pb-4 relative z-10 ${
              isLight ? "border-[#EAE0C8]" : "border-white/15"
            }`}
          >
            <div>
              <span
                className={`text-[10px] font-black uppercase tracking-wider block ${
                  isLight ? "text-[#B45309]" : "text-amber-300"
                }`}
              >
                ORGANIZATION RBAC RULEBOOK &amp; PERMISSION BENCHMARKING
              </span>
              <h2 className={`text-xl font-black ${isLight ? "text-[#1C1917]" : "text-white"}`}>
                Role Access Cards ({filteredRoles.length})
              </h2>
              <p
                className={`text-xs ${
                  isLight ? "text-[#57534E] font-medium" : "opacity-80"
                }`}
              >
                Click any role card to inspect assigned users or edit granular module permissions
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { label: "All Scopes", icon: Layers },
                { label: "Global HQ", icon: Globe },
                { label: "Franchise", icon: Store },
                { label: "Team Only", icon: UsersRound },
                { label: "Self Only", icon: User },
              ].map((item) => {
                const ScopeIcon = item.icon;
                const isActive = scopeFilter === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setScopeFilter(item.label)}
                    className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                      isLight
                        ? isActive
                          ? "bg-gradient-to-b from-[#D97706] to-[#B45309] text-white border border-[#92400E] shadow-xs"
                          : "bg-[#FCF8EE] hover:bg-white text-[#44403C] border border-[#DECFA8]"
                        : isActive
                        ? "polished-btn-amber"
                        : "polished-btn-slate"
                    }`}
                  >
                    <ScopeIcon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div className="relative">
                <Search
                  className={`w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                    isLight ? "text-[#92400E]" : "text-slate-400"
                  }`}
                />
                <input
                  type="text"
                  value={searchRole}
                  onChange={(e) => setSearchRole(e.target.value)}
                  placeholder="Search role or scope..."
                  className={`rounded-2xl border pl-9 pr-4 py-2 text-xs font-bold outline-none transition ${
                    isLight
                      ? "bg-[#FCF8EE] border-[#DECFA8] focus:border-[#B45309] focus:bg-white text-[#1C1917] placeholder-[#78716C]"
                      : "bg-[#090D1A]/90 border-slate-300/40 text-white placeholder-slate-400 focus:border-amber-300"
                  }`}
                />
              </div>
            </div>
          </div>

          {/* 3-COLUMN ROLE CARDS GRID */}
          {filteredRoles.length === 0 ? (
            <div
              className={`rounded-2xl border border-dashed p-10 text-center space-y-2 ${
                isLight
                  ? "bg-[#FCF8EE] border-[#DECFA8] text-[#57534E]"
                  : "bg-black/25 border-white/15 text-slate-300"
              }`}
            >
              <p className="text-sm font-bold">
                No roles match your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setKpiFilter("ALL");
                  setSelectedKpiCard(null);
                  setScopeFilter("All Scopes");
                  setSearchRole("");
                }}
                className={`text-xs font-extrabold underline cursor-pointer ${
                  isLight ? "text-[#B45309]" : "text-amber-300"
                }`}
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 relative z-10">
              {filteredRoles.map((r, idx) => {
                const accentIdx = idx % 5;
                const darkTabCls = userTabDimVariants[accentIdx];
                const darkAccentBtns = [
                  "polished-btn-cyan",
                  "polished-btn-amber",
                  "polished-btn-purple",
                  "polished-btn-emerald",
                  "polished-btn-rose",
                ];
                const darkAccentBtn = darkAccentBtns[accentIdx];
                const darkStatusBtn = r.hasSecurityFlag
                  ? "polished-btn-rose"
                  : r.isSystem
                  ? "polished-btn-cyan"
                  : "polished-btn-emerald";

                const lightTabClasses = [
                  "light-role-tab light-role-tab-cyan",
                  "light-role-tab light-role-tab-amber",
                  "light-role-tab light-role-tab-purple",
                  "light-role-tab light-role-tab-emerald",
                  "light-role-tab light-role-tab-rose",
                ];
                const lightAccentBadges = [
                  "bg-gradient-to-b from-[#0284C7] to-[#0369A1] text-white border border-[#0369A1] shadow-xs",
                  "bg-gradient-to-b from-[#D97706] to-[#B45309] text-white border border-[#92400E] shadow-xs",
                  "bg-gradient-to-b from-[#7C3AED] to-[#5B21B6] text-white border border-[#4C1D95] shadow-xs",
                  "bg-gradient-to-b from-[#059669] to-[#047857] text-white border border-[#065F46] shadow-xs",
                  "bg-gradient-to-b from-[#E11D48] to-[#BE123C] text-white border border-[#9F1239] shadow-xs",
                ];
                const lightStatusPills = r.hasSecurityFlag
                  ? "bg-gradient-to-b from-[#E11D48] to-[#BE123C] text-white border border-[#9F1239] shadow-xs"
                  : r.isSystem
                  ? "bg-gradient-to-b from-[#0284C7] to-[#0369A1] text-white border border-[#075985] shadow-xs"
                  : "bg-gradient-to-b from-[#059669] to-[#047857] text-white border border-[#065F46] shadow-xs";

                const lightTabCls = lightTabClasses[accentIdx];
                const lightAccentBtn = lightAccentBadges[accentIdx];

                /* UNIFIED ROLE CARD LAYOUT (IDENTICAL IN LIGHT & DARK THEMES) */
                return (
                  <div
                    key={r.id}
                    onClick={() => setEditingRoleId(r.id)}
                    style={
                      isLight
                        ? undefined
                        : { animationDelay: `${(idx % 5) * -2.2}s` }
                    }
                    className={`cursor-pointer group relative overflow-visible rounded-3xl p-5 flex flex-col justify-between space-y-4 ${
                      isLight ? lightTabCls : darkTabCls
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 relative z-10">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl font-black text-xs flex items-center justify-center shrink-0 ${
                            isLight ? lightAccentBtn : darkAccentBtn
                          }`}
                        >
                          {r.code || r.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3
                            className={`text-sm font-black transition truncate ${
                              isLight
                                ? "text-[#0F172A] group-hover:text-[#4338CA]"
                                : "text-white group-hover:text-amber-200"
                            }`}
                          >
                            {r.name}
                          </h3>
                          <span
                            className={`text-[11px] font-medium block truncate ${
                              isLight ? "text-[#475569]" : "text-slate-300"
                            }`}
                          >
                            {r.description}
                          </span>
                        </div>
                      </div>

                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-1 shrink-0 relative"
                      >
                        <button
                          type="button"
                          onClick={() => handleNavigateToUsersByRole(r)}
                          title={`View ${r.userCount} users in Tab 1`}
                          className={`px-3 py-1 rounded-full text-[10.5px] font-black shrink-0 cursor-pointer transition ${
                            isLight
                              ? "bg-white/95 hover:bg-white border border-slate-300 text-slate-800 shadow-2xs"
                              : "polished-btn-slate"
                          }`}
                        >
                          {r.userCount} Users
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuRoleId(
                              openMenuRoleId === r.id ? null : r.id
                            );
                          }}
                          className={`w-7 h-7 rounded-xl inline-flex items-center justify-center cursor-pointer transition ${
                            isLight
                              ? "bg-white/95 hover:bg-white border border-slate-300 text-slate-700 shadow-2xs"
                              : "polished-btn-slate"
                          }`}
                        >
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>

                        {openMenuRoleId === r.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className={`absolute right-0 top-9 w-44 rounded-2xl shadow-2xl py-1.5 z-50 text-left text-xs ${
                              isLight
                                ? "bg-white border border-[#DECFA8] text-[#0F172A]"
                                : "bg-[#0B1120] border-2 border-cyan-400/65 text-white"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuRoleId(null);
                                setEditingRoleId(r.id);
                              }}
                              className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer ${
                                isLight ? "hover:bg-[#FCF8EE]" : "hover:bg-white/10"
                              }`}
                            >
                              <Sliders className={`w-3.5 h-3.5 ${isLight ? "text-[#B45309]" : "text-amber-300"}`} />
                              <span>Edit Role</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuRoleId(null);
                                handleDuplicateRole(r);
                              }}
                              className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold cursor-pointer ${
                                isLight ? "hover:bg-[#FCF8EE]" : "hover:bg-white/10"
                              }`}
                            >
                              <Copy className={`w-3.5 h-3.5 ${isLight ? "text-[#0284C7]" : "text-cyan-300"}`} />
                              <span>Duplicate</span>
                            </button>
                            <button
                              type="button"
                              disabled={r.isSystem || r.userCount > 0}
                              onClick={() => {
                                setOpenMenuRoleId(null);
                                handleDeleteRole(r);
                              }}
                              className={`w-full px-3.5 py-2 flex items-center gap-2 font-bold border-t mt-1 pt-2 ${
                                isLight ? "border-[#EFE6D2]" : "border-white/10"
                              } ${
                                r.isSystem || r.userCount > 0
                                  ? "text-slate-400 cursor-not-allowed opacity-60"
                                  : isLight
                                  ? "hover:bg-rose-50 text-rose-700 cursor-pointer"
                                  : "hover:bg-rose-500/20 text-rose-300 cursor-pointer"
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>
                                {r.isSystem
                                  ? "System Locked"
                                  : r.userCount > 0
                                  ? `In Use (${r.userCount})`
                                  : "Delete Role"}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 3 Inner Metric Pods */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs relative z-10">
                      <div
                        className={`p-2.5 rounded-2xl border ${
                          isLight
                            ? "bg-white/90 border-sky-300/80 shadow-2xs"
                            : "bg-[#070B16]/90 border-cyan-400/50"
                        }`}
                      >
                        <span
                          className={`text-[10px] font-bold block ${
                            isLight ? "text-slate-500" : "opacity-75"
                          }`}
                        >
                          Scope
                        </span>
                        <span
                          className={`font-black truncate block ${
                            isLight ? "text-[#0369A1]" : "text-cyan-300"
                          }`}
                        >
                          {r.scopeBadge}
                        </span>
                      </div>
                      <div
                        className={`p-2.5 rounded-2xl border ${
                          isLight
                            ? "bg-white/90 border-purple-300/80 shadow-2xs"
                            : "bg-[#070B16]/90 border-purple-400/50"
                        }`}
                      >
                        <span
                          className={`text-[10px] font-bold block ${
                            isLight ? "text-slate-500" : "opacity-75"
                          }`}
                        >
                          Modules
                        </span>
                        <span
                          className={`font-black ${
                            isLight ? "text-[#6D28D9]" : "text-purple-300"
                          }`}
                        >
                          {r.activeModulesCount}/5
                        </span>
                      </div>
                      <div
                        className={`p-2.5 rounded-2xl border ${
                          isLight
                            ? "bg-white/90 border-amber-300/80 shadow-2xs"
                            : "bg-[#070B16]/90 border-amber-400/50"
                        }`}
                      >
                        <span
                          className={`text-[10px] font-bold block ${
                            isLight ? "text-slate-500" : "opacity-75"
                          }`}
                        >
                          Perms
                        </span>
                        <span
                          className={`font-black ${
                            isLight ? "text-[#B45309]" : "text-amber-300"
                          }`}
                        >
                          {r.totalGranularChecked}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Row */}
                    <div
                      className={`pt-2 border-t flex items-center justify-between gap-2 relative z-10 ${
                        isLight ? "border-black/10" : "border-white/15"
                      }`}
                    >
                      <span
                        className={`px-3.5 py-1 rounded-full text-[10.5px] font-black ${
                          isLight ? lightStatusPills : darkStatusBtn
                        }`}
                      >
                        {r.hasSecurityFlag
                          ? "! Flag: User Edit Scope"
                          : r.isSystem
                          ? "System Role (Locked)"
                          : `Verified (${r.scopeBadge})`}
                      </span>
                      <span
                        className={`px-4 py-1 rounded-full text-[10.5px] font-black ${
                          isLight ? lightAccentBtn : darkAccentBtn
                        }`}
                      >
                        Inspect →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ===================================================================
            5. ROLE EDITOR & CREATE NEW ROLE MODALS
        =================================================================== */}
        <RoleEditorDrawer
          role={activeEditingRole}
          assignedUsers={activeEditingRole?.assignedUsers || []}
          onClose={() => setEditingRoleId(null)}
          onSaveRole={handleSaveEditedRole}
          onDeleteRole={handleDeleteRole}
          onNavigateToUsersTab={handleNavigateToUsersByRole}
          isLight={isLight}
        />

        <CreateRoleModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onCreateRole={async (newRole) => {
            try {
              await api.post("/roles", {
                role_name: newRole.name,
                dashboard: Boolean(newRole.permissions?.dashboard?.view_dashboard),
                programs: Boolean(newRole.permissions?.programs?.view),
                reports: Boolean(newRole.permissions?.reports?.view),
                analytics: Boolean(newRole.permissions?.dashboard?.view_analytics),
                settings: Boolean(
                  newRole.permissions?.settings?.view ||
                    newRole.permissions?.settings?.manage_system
                ),
              });
              await fetchRoles();
              showToast(`Created new role "${newRole.name}" in database!`);
            } catch (err) {
              const msg = err?.response?.data?.detail || "Failed to create role in database.";
              showToast(`⚠️ ${msg}`);
            }
          }}
          existingRoles={enrichedRoles}
          isLight={isLight}
        />
      </div>
    </MainLayout>
  );
}
