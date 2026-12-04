/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { appendActorParams } from "../../utils/auditHelper";
import api from "../../utils/axios";
import {
  Users,
  Compass,
  Handshake,
  Briefcase,
  Rocket,
  Building2,
  Network,
  UserCheck,
  UserX,
  UserPlus,
  Search,
  MapPin,
  SlidersHorizontal,
  Eye,
  Pencil,
  Power,
  Trash2,
  Send,
  Sparkles,
  RefreshCw,
  Mail,
  Coins,
  X,
  LayoutGrid,
  List,
  Calendar,
  ArrowUpRight,
} from "lucide-react";
import MainLayout from "../../layout/mainLayout";

// Existing panels & modals preserved
import CreateUserPanel from "./userManagement/components/CreateUserPanel";
import UserDetailModal from "./userManagement/components/UserDetailModal";
import UserEditModal from "./userManagement/components/UserEditModal";

// Existing utilities & services preserved
import { getRoleName, roleFilters } from "./userManagement/utils/userUtils";
import {
  fetchUsers,
  fetchReportingManagers,
  fetchTeamLeaders,
} from "./userManagement/services/userServices";

const ROBOT_AVATAR_URL = "/saarthi-robot.png";

// Refined mineral palette per role (used consistently across badges & avatars)
const ROLE_THEME = {
  "Master Admin": {
    pill: "bg-[#F3F0FF] text-[#4C1D95] border-[#DDD6FE]",
    avatar: "bg-[#EDE9FE] text-[#5B21B6] border-[#C4B5FD]",
  },
  Admin: {
    pill: "bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]",
    avatar: "bg-[#E0E7FF] text-[#3730A3] border-[#A5B4FC]",
  },
  "Team Leader": {
    pill: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
    avatar: "bg-[#DBEAFE] text-[#1E40AF] border-[#93C5FD]",
  },
  "Franchise Partner": {
    pill: "bg-[#FEF9EC] text-[#92400E] border-[#F6DFB0]",
    avatar: "bg-[#FDECC8] text-[#92400E] border-[#F3CE84]",
  },
  "Franchise Employee": {
    pill: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
    avatar: "bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]",
  },
  "Franchise Developer": {
    pill: "bg-[#ECFEFF] text-[#155E75] border-[#A5F3FC]",
    avatar: "bg-[#CFFAFE] text-[#155E75] border-[#67E8F9]",
  },
  "Head Office Staff": {
    pill: "bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3]",
    avatar: "bg-[#FFE4E6] text-[#9F1239] border-[#FDA4AF]",
  },
};

const getRoleStyle = (role) =>
  ROLE_THEME[role] || {
    pill: "bg-slate-100 text-slate-700 border-slate-200",
    avatar: "bg-slate-100 text-slate-700 border-slate-200",
  };

const formatShortDate = (raw) => {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const UserManagementPage = () => {
  // Current user session details
  const currentRoleId = parseInt(localStorage.getItem("role_id") || "1", 10);
  const currentUserId = parseInt(localStorage.getItem("user_id") || "0", 10);
  const currentUserName = localStorage.getItem("user_name") || "";

  const canAddUser = [1, 2, 6].includes(currentRoleId);
  const canEditUser = [1, 2].includes(currentRoleId);

  const pageDetails = useMemo(() => {
    if (currentRoleId === 3 || currentRoleId === 6) {
      return {
        eyebrow: "Team Operations",
        title: "Team Directory",
        description:
          "Monitor your assigned franchise partners and employees, review reporting lines, and track account health.",
      };
    }
    if (currentRoleId === 4) {
      return {
        eyebrow: "Branch Roster",
        title: "Franchise Directory",
        description:
          "View your branch employees, active access seats, and individual Curo progress.",
      };
    }
    return {
      eyebrow: "People & Access",
      title: "User Management",
      description:
        "Oversee workforce roles, reporting hierarchies, regional branches, and account lifecycles from one clean directory.",
    };
  }, [currentRoleId]);

  // Directory & Filter State
  const [query, setQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("All");
  const [activity, setActivity] = useState("All");
  const [location, setLocation] = useState("All");
  const [selectedUser, setSelectedUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedTeamLeaderFilter, setSelectedTeamLeaderFilter] =
    useState("All");
  const [showCreatePanel, setShowCreatePanel] = useState(false);
  const [viewMode, setViewMode] = useState("table"); // 'table' | 'grid'

  // Create Form State
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [reportingManager, setReportingManager] = useState("");
  const [reportingManagerId, setReportingManagerId] = useState("");
  const [teamLeaderId, setTeamLeaderId] = useState("");
  const [roleId, setRoleId] = useState(currentRoleId === 6 ? 4 : 5);
  const [dateOfJoining, setDateOfJoining] = useState("");

  // Edit Modal State
  const [editingUser, setEditingUser] = useState(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // AI Co-Pilot State (Only live-animated element on this page)
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReply, setAiReply] = useState(null);
  const [aiEngine, setAiEngine] = useState("ready");
  const [robotImgFailed, setRobotImgFailed] = useState(false);

  // Queries
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-users"],
    queryFn: fetchUsers,
  });

  const { data: reportingManagersData } = useQuery({
    queryKey: ["reporting-managers"],
    queryFn: fetchReportingManagers,
  });

  const { data: teamLeadersData } = useQuery({
    queryKey: ["team-leaders"],
    queryFn: fetchTeamLeaders,
  });

  const { data: rolesData } = useQuery({
    queryKey: ["roles"],
    queryFn: async () => {
      const response = await api.get("/roles");
      return response.data;
    },
  });

  // Franchise Partners under this Franchise Developer
  const franchisePartners = useMemo(() => {
    if (!data || currentRoleId !== 6) return [];
    return data
      .filter((u) => u.role_id === 4 && u.is_active)
      .map((u) => ({
        user_id: u.user_id,
        full_name: u.full_name,
        email: u.email,
      }));
  }, [data, currentRoleId]);

  // Reporting Managers filtered by selected role
  const filteredReportingManagers = useMemo(() => {
    if (!data) return [];
    if (currentRoleId === 6) {
      if (roleId === 5) return franchisePartners;
      return [];
    }
    if (roleId > 7) return [];
    switch (roleId) {
      case 5:
        return data.filter((u) => u.role_id === 4 && u.is_active);
      case 4:
        return data.filter((u) => [3, 6].includes(u.role_id) && u.is_active);
      case 6:
      case 7:
      case 3:
        return data.filter((u) => u.role_id === 2 && u.is_active);
      case 2:
        return data.filter((u) => u.role_id === 1 && u.is_active);
      default:
        return [];
    }
  }, [data, roleId, currentRoleId, franchisePartners]);

  useEffect(() => {
    if (filteredReportingManagers.length > 0) {
      if (roleId === 2) {
        const masterAdmin = filteredReportingManagers[0];
        setReportingManagerId(String(masterAdmin.user_id));
        setReportingManager(masterAdmin.full_name);
      } else {
        setReportingManagerId("");
        setReportingManager("");
      }
    }
  }, [roleId, filteredReportingManagers]);

  // Format & sort users by role hierarchy
  useEffect(() => {
    if (!data) return;
    const formatted = data.map((user) => ({
      id: user.user_id,
      name: user.full_name || user.name || "User",
      email: user.email,
      location: user.city || user.location || "N/A",
      Reporting_Manager:
        user.reporting_manager || user.Reporting_Manager || "-",
      Team_Leader_id: user.Team_Leader_id,
      role: user.role || getRoleName(user.role_id),
      last_login: user.last_login,
      activity: user.is_active ? "Active" : "Inactive",
      is_active: user.is_active,
      role_id: user.role_id,
      date_of_joining: user.date_of_joining,
      franchise_partner:
        user.franchise_partner ||
        (user.role_id === 5 ? user.reporting_manager : null),
      phone: user.phone || "N/A",
      manager: user.manager || user.reporting_manager || "Self-managed",
      children: user.children || [],
      curos: user.curos || 0,
    }));

    const roleOrder = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7 };
    formatted.sort(
      (a, b) => (roleOrder[a.role_id] || 99) - (roleOrder[b.role_id] || 99)
    );
    setUsers(formatted);
  }, [data]);

  // Scope users by current viewer's role
  const roleScopedUsers = useMemo(() => {
    if (currentRoleId === 3 || currentRoleId === 6) {
      return users.filter((u) => u.role_id === 4 || u.role_id === 5);
    }
    if (currentRoleId === 4) {
      return users.filter((u) => u.role_id === 5);
    }
    return users;
  }, [users, currentRoleId]);

  const activeCount = useMemo(
    () => roleScopedUsers.filter((u) => u.is_active).length,
    [roleScopedUsers]
  );
  const inactiveCount = roleScopedUsers.length - activeCount;
  const activeRatioPct = roleScopedUsers.length
    ? Math.round((activeCount / roleScopedUsers.length) * 100)
    : 0;

  const availableRoleFilters = useMemo(() => {
    if ([1, 2].includes(currentRoleId)) return roleFilters;
    if (currentRoleId === 3 || currentRoleId === 6) {
      return ["All", "Franchise Partner", "Franchise Employee"];
    }
    if (currentRoleId === 4) return ["All", "Franchise Employee"];
    return ["All"];
  }, [currentRoleId]);

  // Live role counts for the underline tab bar
  const roleTabCounts = useMemo(() => {
    const counts = { All: roleScopedUsers.length };
    roleScopedUsers.forEach((u) => {
      counts[u.role] = (counts[u.role] || 0) + 1;
    });
    return counts;
  }, [roleScopedUsers]);

  const filteredUsers = useMemo(() => {
    const term = query.trim().toLowerCase();
    return roleScopedUsers.filter((user) => {
      const matchesQuery =
        !term ||
        [user.name, user.email, user.Reporting_Manager, user.location].some(
          (val) => val && String(val).toLowerCase().includes(term)
        );
      const matchesRole = selectedRole === "All" || user.role === selectedRole;
      const matchesActivity = activity === "All" || user.activity === activity;
      const matchesLocation = location === "All" || user.location === location;
      const matchesTeamLeader =
        selectedTeamLeaderFilter === "All" ||
        user.Team_Leader_id === parseInt(selectedTeamLeaderFilter, 10);

      return (
        matchesQuery &&
        matchesRole &&
        matchesActivity &&
        matchesLocation &&
        matchesTeamLeader
      );
    });
  }, [
    roleScopedUsers,
    query,
    selectedRole,
    activity,
    location,
    selectedTeamLeaderFilter,
  ]);

  // KPI Cards — Thoughtful Mineral Base Tints + 100% Unique Icons + Workforce Share
  const statCards = useMemo(() => {
    const totalBase = Math.max(1, roleScopedUsers.length);

    if ([1, 2].includes(currentRoleId)) {
      const tl = users.filter((u) => u.role_id === 3).length;
      const fp = users.filter((u) => u.role_id === 4).length;
      const fe = users.filter((u) => u.role_id === 5).length;
      const fd = users.filter((u) => u.role_id === 6).length;
      const ho = users.filter((u) => u.role_id === 7).length;

      return [
        {
          label: "Total Workforce",
          roleTarget: "All",
          value: users.length,
          sharePct: 100,
          sub: `${activeCount} active seats`,
          baseCls: "bg-white border-[#DDE3EC] hover:border-[#94A3B8]",
          iconCls: "bg-[#F1F5F9] text-[#1E293B]",
          barCls: "bg-[#334155]",
          numCls: "text-[#0F172A]",
          icon: Users,
        },
        {
          label: "Team Leaders",
          roleTarget: "Team Leader",
          value: tl,
          sharePct: Math.round((tl / totalBase) * 100),
          sub: "Hub & squad leads",
          baseCls: "bg-[#F5F7FF] border-[#DCE4FF] hover:border-[#93B4FD]",
          iconCls: "bg-[#E4ECFF] text-[#2563EB]",
          barCls: "bg-[#3B82F6]",
          numCls: "text-[#1E3A8A]",
          icon: Compass,
        },
        {
          label: "Franchise Partners",
          roleTarget: "Franchise Partner",
          value: fp,
          sharePct: Math.round((fp / totalBase) * 100),
          sub: "Regional owners",
          baseCls: "bg-[#FDF9F0] border-[#F0E1BE] hover:border-[#DFB86B]",
          iconCls: "bg-[#F9EBC8] text-[#B45309]",
          barCls: "bg-[#D97706]",
          numCls: "text-[#78350F]",
          icon: Handshake,
        },
        {
          label: "Franchise Employees",
          roleTarget: "Franchise Employee",
          value: fe,
          sharePct: Math.round((fe / totalBase) * 100),
          sub: "Field learners",
          baseCls: "bg-[#F2FBF6] border-[#CBEAD9] hover:border-[#6EE7B7]",
          iconCls: "bg-[#D9F4E5] text-[#047857]",
          barCls: "bg-[#10B981]",
          numCls: "text-[#064E3B]",
          icon: Briefcase,
        },
        {
          label: "Franchise Developers",
          roleTarget: "Franchise Developer",
          value: fd,
          sharePct: Math.round((fd / totalBase) * 100),
          sub: "Expansion leads",
          baseCls: "bg-[#F1FBFD] border-[#CBEBF1] hover:border-[#67D8E8]",
          iconCls: "bg-[#D7F3F8] text-[#0E7490]",
          barCls: "bg-[#06B6D4]",
          numCls: "text-[#164E63]",
          icon: Rocket,
        },
        {
          label: "Head Office Staff",
          roleTarget: "Head Office Staff",
          value: ho,
          sharePct: Math.round((ho / totalBase) * 100),
          sub: "Central operations",
          baseCls: "bg-[#FDF4F6] border-[#F4D6DD] hover:border-[#F09EB0]",
          iconCls: "bg-[#FBE2E8] text-[#BE123C]",
          barCls: "bg-[#E11D48]",
          numCls: "text-[#881337]",
          icon: Building2,
        },
      ];
    }

    if (currentRoleId === 3 || currentRoleId === 6) {
      const fps = users.filter((u) => u.role_id === 4).length;
      const fes = users.filter((u) => u.role_id === 5).length;
      const tot = fps + fes;
      return [
        {
          label: "Total Team Members",
          roleTarget: "All",
          value: tot,
          sharePct: 100,
          sub: "Full assigned tree",
          baseCls: "bg-white border-[#DDE3EC] hover:border-[#94A3B8]",
          iconCls: "bg-[#F1F5F9] text-[#1E293B]",
          barCls: "bg-[#334155]",
          numCls: "text-[#0F172A]",
          icon: Network,
        },
        {
          label: "Franchise Partners",
          roleTarget: "Franchise Partner",
          value: fps,
          sharePct: Math.round((fps / Math.max(1, tot)) * 100),
          sub: "Direct partners",
          baseCls: "bg-[#FDF9F0] border-[#F0E1BE] hover:border-[#DFB86B]",
          iconCls: "bg-[#F9EBC8] text-[#B45309]",
          barCls: "bg-[#D97706]",
          numCls: "text-[#78350F]",
          icon: Handshake,
        },
        {
          label: "Franchise Employees",
          roleTarget: "Franchise Employee",
          value: fes,
          sharePct: Math.round((fes / Math.max(1, tot)) * 100),
          sub: "Active trainees",
          baseCls: "bg-[#F2FBF6] border-[#CBEAD9] hover:border-[#6EE7B7]",
          iconCls: "bg-[#D9F4E5] text-[#047857]",
          barCls: "bg-[#10B981]",
          numCls: "text-[#064E3B]",
          icon: Briefcase,
        },
      ];
    }

    const employees = users.filter((u) => u.role_id === 5);
    const act = employees.filter((u) => u.is_active).length;
    const inact = employees.length - act;
    return [
      {
        label: "Total Employees",
        roleTarget: "All",
        activityTarget: "All",
        value: employees.length,
        sharePct: 100,
        sub: "Branch headcount",
        baseCls: "bg-white border-[#DDE3EC] hover:border-[#94A3B8]",
        iconCls: "bg-[#F1F5F9] text-[#1E293B]",
        barCls: "bg-[#334155]",
        numCls: "text-[#0F172A]",
        icon: Users,
      },
      {
        label: "Active Employees",
        roleTarget: "All",
        activityTarget: "Active",
        value: act,
        sharePct: Math.round((act / Math.max(1, employees.length)) * 100),
        sub: "Enabled seats",
        baseCls: "bg-[#F2FBF6] border-[#CBEAD9] hover:border-[#6EE7B7]",
        iconCls: "bg-[#D9F4E5] text-[#047857]",
        barCls: "bg-[#10B981]",
        numCls: "text-[#064E3B]",
        icon: UserCheck,
      },
      {
        label: "Inactive Employees",
        roleTarget: "All",
        activityTarget: "Inactive",
        value: inact,
        sharePct: Math.round((inact / Math.max(1, employees.length)) * 100),
        sub: "Paused accounts",
        baseCls: "bg-[#FDF4F6] border-[#F4D6DD] hover:border-[#F09EB0]",
        iconCls: "bg-[#FBE2E8] text-[#BE123C]",
        barCls: "bg-[#E11D48]",
        numCls: "text-[#881337]",
        icon: UserX,
      },
    ];
  }, [users, roleScopedUsers.length, activeCount, currentRoleId]);

  const locations = useMemo(
    () => [
      "All",
      ...new Set(roleScopedUsers.map((u) => u.location).filter(Boolean)),
    ],
    [roleScopedUsers]
  );

  // Handlers
  const handleAddUser = () => setShowCreatePanel((cur) => !cur);

  const handleSaveUser = async () => {
    try {
      setEmailError("");
      if (!fullName.trim()) {
        alert("Full name is required");
        return;
      }
      if (!email.trim()) {
        setEmailError("Email is required");
        return;
      }
      if (!password) {
        alert("Password is required");
        return;
      }

      const payload = {
        full_name: fullName.trim(),
        email: email.trim(),
        city: city || null,
        role_id: roleId,
        password,
        date_of_joining: dateOfJoining || null,
        reporting_manager: reportingManager || null,
        Team_Leader_id: teamLeaderId ? parseInt(teamLeaderId, 10) : null,
      };

      if (currentRoleId === 6) {
        payload.Team_Leader_id = currentUserId;
        if (roleId === 4) {
          payload.reporting_manager = currentUserName;
        } else if (roleId === 5 && !reportingManager) {
          alert("Please select a Franchise Partner as the Reporting Manager");
          return;
        }
      }

      await api.post(appendActorParams("/users"), payload);
      alert("User Created Successfully");
      setShowCreatePanel(false);
      setFullName("");
      setEmail("");
      setPassword("");
      setCity("");
      setReportingManager("");
      setReportingManagerId("");
      setTeamLeaderId("");
      setRoleId(currentRoleId === 6 ? 4 : 5);
      setDateOfJoining("");
      refetch();
    } catch (error) {
      const detail = error.response?.data?.detail;
      if (detail === "Email already exists") {
        setEmailError("Email already exists");
        return;
      }
      alert(detail || "Failed to create user");
    }
  };

  const handleAction = async (type, user) => {
    if (type === "markInactive") {
      try {
        const endpoint = user.is_active
          ? `/users/${user.id}/deactivate`
          : `/users/${user.id}/activate`;
        await api.put(appendActorParams(endpoint));
        refetch();
      } catch (err) {
        alert(err.response?.data?.detail || "Failed to update user status");
      }
      return;
    }

    if (type === "delete") {
      if (
        !window.confirm(
          `Are you sure you want to delete ${user.name}? This action cannot be undone.`
        )
      ) {
        return;
      }
      try {
        await api.delete(appendActorParams(`/users/${user.id}`));
        refetch();
      } catch (err) {
        alert(err.response?.data?.detail || "Failed to delete user");
      }
      return;
    }

    if (type === "info") setSelectedUser(user);
    if (type === "edit" && canEditUser) openEditPanel(user);
  };

  const openEditPanel = (user) => {
    setEditingUser({
      id: user.id,
      full_name: user.name || "",
      email: user.email || "",
      city: user.location || "",
      reporting_manager: user.Reporting_Manager || "",
      Team_Leader_id: user.Team_Leader_id || "",
      role_id: user.role_id || 5,
      date_of_joining: user.date_of_joining
        ? String(user.date_of_joining).slice(0, 10)
        : "",
      password: "",
    });
  };

  const handleEditFieldChange = (field, value) => {
    setEditingUser((cur) => ({ ...cur, [field]: value }));
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;
    setIsSavingEdit(true);
    try {
      const payload = {
        full_name: editingUser.full_name,
        email: editingUser.email,
        city: editingUser.city,
        reporting_manager: editingUser.reporting_manager,
        Team_Leader_id: editingUser.Team_Leader_id
          ? parseInt(editingUser.Team_Leader_id, 10)
          : null,
        role_id: editingUser.role_id,
        date_of_joining: editingUser.date_of_joining,
      };
      if (editingUser.password) {
        payload.password = editingUser.password;
      }
      await api.put(appendActorParams(`/users/${editingUser.id}`), payload);
      alert("User Updated Successfully");
      setEditingUser(null);
      refetch();
    } catch (error) {
      alert(error?.response?.data?.detail || "Failed to update user");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const resetAllFilters = () => {
    setQuery("");
    setSelectedRole("All");
    setActivity("All");
    setLocation("All");
    setSelectedTeamLeaderFilter("All");
  };

  // AI Co-Pilot Command Handler (Hybrid AI + Deterministic Directory Failover)
  const handleAskAi = async (customPrompt) => {
    const text = (customPrompt || aiPrompt).trim();
    if (!text) return;
    setAiPrompt("");
    setAiLoading(true);
    const low = text.toLowerCase();

    // Smart local directory steering
    if (
      low.includes("inactive") ||
      low.includes("dormant") ||
      low.includes("paused")
    ) {
      setActivity("Inactive");
    } else if (low.includes("active only") || low.includes("show active")) {
      setActivity("Active");
    } else if (low.includes("reset") || low.includes("all users")) {
      resetAllFilters();
    }

    const matchedRole = availableRoleFilters.find(
      (r) => r !== "All" && low.includes(r.toLowerCase())
    );
    if (matchedRole) setSelectedRole(matchedRole);

    try {
      const res = await api.post("/api/agent/command", {
        prompt: text,
        actor_id: String(currentUserId || "admin-1"),
        actor_role: getRoleName(currentRoleId),
      });
      setAiEngine(res.data?.engine || "saarthi_ai");
      setAiReply(res.data?.answer || "Directory filters updated.");
    } catch {
      setAiEngine("deterministic_backup");
      const topCity = Object.entries(
        roleScopedUsers.reduce((acc, u) => {
          if (u.location && u.location !== "N/A") {
            acc[u.location] = (acc[u.location] || 0) + 1;
          }
          return acc;
        }, {})
      ).sort((a, b) => b[1] - a[1])[0];

      setAiReply(
        `${roleScopedUsers.length} users in view: ${activeCount} active (${activeRatioPct}%), ${inactiveCount} inactive.${
          topCity ? ` Largest hub: ${topCity[0]} (${topCity[1]}).` : ""
        }${matchedRole ? ` Filtered to ${matchedRole}.` : ""}`
      );
    } finally {
      setAiLoading(false);
    }
  };

  const hasActiveFilter =
    query.trim() !== "" ||
    selectedRole !== "All" ||
    activity !== "All" ||
    location !== "All" ||
    selectedTeamLeaderFilter !== "All";

  const showFilters = [1, 2].includes(currentRoleId);
  const showRoleFilters = [1, 2, 3, 6].includes(currentRoleId);

  return (
    <MainLayout>
      <div className="-m-4 sm:-m-6 p-5 sm:p-7 min-h-screen bg-[#F4F6FA] text-[#0F172A] font-sans space-y-6">
        {/* Live movement is strictly isolated to the AI Co-Pilot core */}
        <style>{`
          @keyframes aiCoreFloat {
            0%, 100% { transform: translateY(0px); }
            50%      { transform: translateY(-4px); }
          }
          @keyframes aiAuraShift {
            0%   { background-position: 0% 50%; }
            50%  { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          .ai-core-float {
            animation: aiCoreFloat 3.6s ease-in-out infinite;
          }
          .ai-live-ring {
            background: linear-gradient(120deg, #6366F1, #06B6D4, #10B981, #8B5CF6);
            background-size: 260% 260%;
            animation: aiAuraShift 6s ease-in-out infinite;
          }
        `}</style>

        {/* ===================================================================
            1. EDITORIAL ARCHITECTURAL HEADER (CRISP WHITE + WORKFORCE RATIO)
        =================================================================== */}
        <header className="relative overflow-hidden rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.05),0_8px_24px_rgba(15,23,42,0.04)]">
          {/* Thin architectural left indigo-to-teal spine */}
          <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-[#312E81] via-[#4F46E5] to-[#0D9488]" />

          <div className="pl-6 pr-5 py-5 sm:pl-8 sm:pr-7 sm:py-6 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4F46E5]">
                <span>{pageDetails.eyebrow}</span>
                <span className="text-slate-300">•</span>
                <span className="text-slate-500 font-semibold normal-case tracking-normal">
                  {roleScopedUsers.length} Profiles Indexed
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
                {pageDetails.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#475569] max-w-2xl leading-relaxed">
                {pageDetails.description}
              </p>
            </div>

            {/* Right: Workforce Health Meter + Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2.5 min-w-[215px]">
                <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                  <span className="text-[#334155]">Active Seat Ratio</span>
                  <span className="font-mono text-[#047857]">
                    {activeRatioPct}% ({activeCount}/{roleScopedUsers.length})
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden flex">
                  <div
                    className="h-full bg-[#10B981]"
                    style={{ width: `${activeRatioPct}%` }}
                  />
                  <div
                    className="h-full bg-[#FDA4AF]"
                    style={{ width: `${100 - activeRatioPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => refetch()}
                  title="Sync directory"
                  className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] text-[#334155] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#475569]" />
                  <span>Sync</span>
                </button>

                {canAddUser && (
                  <button
                    type="button"
                    onClick={handleAddUser}
                    className="px-4 py-2.5 rounded-xl bg-[#1E1B4B] hover:bg-[#312E81] text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{showCreatePanel ? "Close Form" : "Add User"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Create User Panel (Preserved Component with Top-Level Props Wired) */}
        {showCreatePanel && canAddUser && (
          <div className="rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-sm">
            <CreateUserPanel
              onClose={() => setShowCreatePanel(false)}
              onSave={handleSaveUser}
              formState={{
                fullName,
                setFullName,
                email,
                setEmail,
                emailError,
                setEmailError,
                password,
                setPassword,
                city,
                setCity,
                reportingManager,
                reportingManagerId,
                setReportingManagerId,
                setReportingManager,
                teamLeaderId,
                setTeamLeaderId,
                roleId,
                setRoleId,
                dateOfJoining,
                setDateOfJoining,
              }}
              reportingManagers={filteredReportingManagers}
              teamLeaders={teamLeadersData}
              roles={rolesData}
              currentUserRole={currentRoleId}
              currentUserId={currentUserId}
              franchisePartners={franchisePartners}
            />
          </div>
        )}

        {/* Loading & Error Notices */}
        {isLoading && (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-5 py-3.5 text-xs font-semibold text-[#475569]">
            Loading workforce directory...
          </div>
        )}
        {isError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-xs font-semibold text-rose-700">
            Unable to load the user dataset. Click Sync to retry.
          </div>
        )}

        {/* ===================================================================
            2. ASYMMETRIC BENTO: MINERAL KPI MATRIX (8 COLS) + LIVE AI CARD (4 COLS)
        =================================================================== */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* LEFT 8 COLS: ROLE & WORKFORCE METRIC CARDS */}
          <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {statCards.map((card) => {
              const IconComp = card.icon;
              const isSelected =
                (card.roleTarget &&
                  card.roleTarget !== "All" &&
                  selectedRole === card.roleTarget) ||
                (card.activityTarget &&
                  card.activityTarget !== "All" &&
                  activity === card.activityTarget);

              return (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => {
                    if (card.activityTarget) {
                      setActivity(
                        activity === card.activityTarget
                          ? "All"
                          : card.activityTarget
                      );
                    } else if (card.roleTarget) {
                      setSelectedRole(
                        selectedRole === card.roleTarget
                          ? "All"
                          : card.roleTarget
                      );
                    }
                  }}
                  className={`text-left rounded-2xl border p-4 flex flex-col justify-between gap-3 transition shadow-[0_1px_2px_rgba(15,23,42,0.04)] cursor-pointer ${
                    card.baseCls
                  } ${isSelected ? "ring-2 ring-[#4F46E5] ring-offset-1" : ""}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconCls}`}
                    >
                      <IconComp className="w-[18px] h-[18px] stroke-[2.1]" />
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-white/80 border border-black/5 text-[10.5px] font-bold font-mono text-[#475569]">
                      {card.sharePct}%
                    </span>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-2xl font-extrabold font-mono leading-none ${card.numCls}`}
                      >
                        {card.value}
                      </span>
                      <span className="text-[11px] font-medium text-[#64748B] truncate">
                        {card.sub}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#334155] mt-1 block truncate">
                      {card.label}
                    </span>
                  </div>

                  <div className="w-full h-1 rounded-full bg-black/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${card.barCls}`}
                      style={{ width: `${Math.max(6, card.sharePct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT 4 COLS: LIVE AI WORKFORCE CO-PILOT (ONLY LIVE ELEMENT ON PAGE) */}
          <div className="xl:col-span-4 rounded-2xl bg-white border border-[#DCE4F2] p-5 shadow-[0_4px_20px_rgba(30,27,75,0.06)] flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3.5">
              {/* Live Animated AI Ring + Floating Model Core */}
              <div className="ai-live-ring p-[2.5px] rounded-2xl shrink-0">
                <div className="w-12 h-12 rounded-[13.5px] bg-[#F8FAFF] flex items-center justify-center overflow-hidden">
                  {!robotImgFailed ? (
                    <img
                      src={ROBOT_AVATAR_URL}
                      alt="Saarthi AI Model"
                      onError={() => setRobotImgFailed(true)}
                      className="w-10 h-10 object-contain ai-core-float"
                    />
                  ) : (
                    <Sparkles className="w-5 h-5 text-[#4F46E5] ai-core-float" />
                  )}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#0F172A]">
                    Saarthi AI Co-Pilot
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE]">
                    {aiEngine === "deterministic_backup" ? "Backup" : "Live AI"}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5 leading-snug">
                  Filter cohorts, inspect inactive seats, or trigger directory
                  checks with plain commands.
                </p>
              </div>
            </div>

            {/* AI Response Readout */}
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-xs text-[#334155] leading-relaxed min-h-[58px] flex items-center">
              {aiLoading ? (
                <span className="text-[#4F46E5] font-semibold">
                  Analyzing workforce roster...
                </span>
              ) : (
                <span>
                  {aiReply ||
                    `Ready: ${activeCount} active and ${inactiveCount} inactive accounts across ${Math.max(
                      0,
                      locations.length - 1
                    )} location(s).`}
                </span>
              )}
            </div>

            {/* Quick Smart Prompts + Input */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Show inactive",
                  "Franchise Partner",
                  "Workforce summary",
                  "Reset",
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleAskAi(chip)}
                    className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[11px] font-semibold text-[#334155] cursor-pointer transition"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskAi();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ask AI about users or roles..."
                  className="flex-1 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#4F46E5] focus:bg-white px-3 py-2 text-xs text-[#0F172A] placeholder-[#94A3B8] outline-none transition"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* ===================================================================
            3. STRUCTURED DIRECTORY WORKSPACE (UNDERLINE TABS + TABLE / GRID)
        =================================================================== */}
        <section className="rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          {/* Top Bar: Underline Role Tabs + View Switcher */}
          <div className="px-5 pt-4 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {showRoleFilters ? (
              <div className="flex items-center gap-1 overflow-x-auto pb-0">
                {availableRoleFilters.map((role) => {
                  const isActive = selectedRole === role;
                  const count = roleTabCounts[role] || 0;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRole(role)}
                      className={`relative px-3.5 pb-3 pt-1.5 text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition border-b-2 ${
                        isActive
                          ? "border-[#4F46E5] text-[#1E1B4B]"
                          : "border-transparent text-[#64748B] hover:text-[#0F172A]"
                      }`}
                    >
                      <span>{role}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          isActive
                            ? "bg-[#EEF2FF] text-[#4338CA]"
                            : "bg-[#F1F5F9] text-[#64748B]"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="pb-3 text-sm font-extrabold text-[#0F172A]">
                Directory Roster ({filteredUsers.length})
              </div>
            )}

            <div className="flex items-center gap-2 pb-3 shrink-0">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FFF1F2] hover:bg-[#FFE4E6] border border-[#FECDD3] text-[#BE123C] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                >
                  <X className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}

              {/* Desktop Table / Card Grid Toggle */}
              <div className="hidden lg:inline-flex items-center p-0.5 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  title="Table view"
                  className={`p-1.5 rounded-md cursor-pointer transition ${
                    viewMode === "table"
                      ? "bg-white text-[#0F172A] shadow-xs"
                      : "text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  title="Card grid view"
                  className={`p-1.5 rounded-md cursor-pointer transition ${
                    viewMode === "grid"
                      ? "bg-white text-[#0F172A] shadow-xs"
                      : "text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Utility Filter Rail */}
          {showFilters && (
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="lg:col-span-5 relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name, email, city, or manager..."
                  className="w-full rounded-xl bg-white border border-[#CBD5E1] focus:border-[#4F46E5] pl-9 pr-3.5 py-2 text-xs font-medium text-[#0F172A] placeholder-[#94A3B8] outline-none"
                />
              </div>

              <div className="lg:col-span-2 relative">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#CBD5E1] focus:border-[#4F46E5] pl-8 pr-3 py-2 text-xs font-semibold text-[#334155] outline-none cursor-pointer"
                >
                  <option value="All">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="lg:col-span-2 relative">
                <MapPin className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#CBD5E1] focus:border-[#4F46E5] pl-8 pr-3 py-2 text-xs font-semibold text-[#334155] outline-none cursor-pointer"
                >
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc === "All" ? "All Cities" : loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <select
                  value={selectedTeamLeaderFilter}
                  onChange={(e) => setSelectedTeamLeaderFilter(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#CBD5E1] focus:border-[#4F46E5] px-3 py-2 text-xs font-semibold text-[#334155] outline-none cursor-pointer"
                >
                  <option value="All">All Team Leaders</option>
                  {(teamLeadersData || []).map((tl) => (
                    <option
                      key={tl.user_id || tl.id}
                      value={tl.user_id || tl.id}
                    >
                      {tl.full_name || tl.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* TABLE VIEW (DESKTOP) */}
          {filteredUsers.length > 0 && viewMode === "table" && (
            <div className="hidden lg:block overflow-auto max-h-[calc(100vh-240px)]">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <tr className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    <th className="py-3 px-5">Member</th>
                    <th className="py-3 px-4">Role &amp; Reporting Line</th>
                    <th className="py-3 px-4">Branch &amp; Joined</th>
                    <th className="py-3 px-4">Curos</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-xs">
                  {filteredUsers.map((user) => {
                    const rs = getRoleStyle(user.role);
                    return (
                      <tr
                        key={user.id}
                        className="group hover:bg-[#F8FAFC] transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-full border font-extrabold text-xs flex items-center justify-center shrink-0 ${rs.avatar}`}
                            >
                              {user.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => handleAction("info", user)}
                                className="font-bold text-[#0F172A] hover:text-[#4F46E5] inline-flex items-center gap-1 cursor-pointer transition"
                              >
                                <span className="truncate">{user.name}</span>
                                <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </button>
                              <div className="text-[11px] text-[#64748B] flex items-center gap-1 truncate">
                                <Mail className="w-3 h-3 text-[#94A3B8] shrink-0" />
                                <span>{user.email}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${rs.pill}`}
                            >
                              {user.role}
                            </span>
                            <div className="text-[11px] text-[#64748B]">
                              Reports to:{" "}
                              <span className="font-semibold text-[#334155]">
                                {user.Reporting_Manager}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#334155]">
                            {user.location}
                          </div>
                          <div className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3 text-[#94A3B8]" />
                            <span>{formatShortDate(user.date_of_joining)}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF9EC] border border-[#F6DFB0] text-[#92400E] font-mono font-bold text-[11px]">
                            <Coins className="w-3 h-3 text-[#D97706]" />
                            {user.curos}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              user.is_active
                                ? "bg-[#ECFDF5] text-[#065F46]"
                                : "bg-[#FFF1F2] text-[#9F1239]"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                user.is_active ? "bg-[#10B981]" : "bg-[#E11D48]"
                              }`}
                            />
                            {user.activity}
                          </span>
                        </td>

                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              title="View full profile"
                              onClick={() => handleAction("info", user)}
                              className="p-2 rounded-lg text-[#475569] hover:text-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer transition"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {canEditUser && (
                              <>
                                <button
                                  type="button"
                                  title="Edit user"
                                  onClick={() => handleAction("edit", user)}
                                  className="p-2 rounded-lg text-[#475569] hover:text-[#B45309] hover:bg-[#FEF9EC] cursor-pointer transition"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  title={
                                    user.is_active ? "Deactivate" : "Activate"
                                  }
                                  onClick={() =>
                                    handleAction("markInactive", user)
                                  }
                                  className="p-2 rounded-lg text-[#475569] hover:text-[#047857] hover:bg-[#ECFDF5] cursor-pointer transition"
                                >
                                  <Power className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete user"
                                  onClick={() => handleAction("delete", user)}
                                  className="p-2 rounded-lg text-[#475569] hover:text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer transition"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* CARD GRID VIEW (ALWAYS ON MOBILE + OPTIONAL ON DESKTOP) */}
          {filteredUsers.length > 0 && (
            <div
              className={`p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 ${
                viewMode === "table" ? "lg:hidden" : ""
              }`}
            >
              {filteredUsers.map((user) => {
                const rs = getRoleStyle(user.role);
                return (
                  <div
                    key={user.id}
                    className="rounded-2xl bg-[#FAFBFD] hover:bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] p-4 flex flex-col justify-between gap-3.5 transition"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-full border font-extrabold text-xs flex items-center justify-center shrink-0 ${rs.avatar}`}
                        >
                          {user.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#0F172A] truncate">
                            {user.name}
                          </h3>
                          <p className="text-[11px] text-[#64748B] truncate">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          user.is_active
                            ? "bg-[#ECFDF5] text-[#065F46]"
                            : "bg-[#FFF1F2] text-[#9F1239]"
                        }`}
                      >
                        {user.activity}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`px-2.5 py-0.5 rounded-md font-bold border ${rs.pill}`}
                      >
                        {user.role}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#E2E8F0] text-[#475569] font-medium">
                        {user.location}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FEF9EC] border border-[#F6DFB0] text-[#92400E] font-mono font-bold">
                        {user.curos} Curos
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
                      <span className="text-[11px] text-[#64748B] truncate">
                        Manager:{" "}
                        <strong className="text-[#334155]">
                          {user.Reporting_Manager}
                        </strong>
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleAction("info", user)}
                          className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#EFF6FF] border border-[#E2E8F0] text-[#1D4ED8] text-[11px] font-bold cursor-pointer"
                        >
                          Inspect
                        </button>
                        {canEditUser && (
                          <button
                            type="button"
                            onClick={() => handleAction("edit", user)}
                            className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#FEF9EC] border border-[#E2E8F0] text-[#B45309] text-[11px] font-bold cursor-pointer"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Empty State */}
          {!isLoading && filteredUsers.length === 0 && (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#334155]">
                No matching users found
              </p>
              <p className="text-xs text-[#64748B]">
                Try clearing one of your active role, city, or status filters.
              </p>
            </div>
          )}

          {/* Subtle Footer Counter */}
          <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span>
              Showing{" "}
              <strong className="text-[#0F172A]">{filteredUsers.length}</strong>{" "}
              of {roleScopedUsers.length} visible accounts
            </span>
            <span>Sorted by organizational hierarchy</span>
          </div>
        </section>

        {/* Detail Modal (Existing Component Preserved) */}
        {selectedUser && (
          <UserDetailModal
            user={selectedUser}
            onClose={() => setSelectedUser(null)}
            onSelectUser={setSelectedUser}
          />
        )}

        {/* Edit Modal (Existing Component Preserved) */}
        {editingUser && canEditUser && (
          <UserEditModal
            user={editingUser}
            onClose={() => setEditingUser(null)}
            onSave={handleUpdateUser}
            onChange={handleEditFieldChange}
            isSaving={isSavingEdit}
            reportingManagers={reportingManagersData}
            teamLeaders={teamLeadersData}
            roles={rolesData}
          />
        )}
      </div>
    </MainLayout>
  );
};

export default UserManagementPage;
