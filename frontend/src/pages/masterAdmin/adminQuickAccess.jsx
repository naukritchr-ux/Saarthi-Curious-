import { useNavigate } from "react-router-dom";
import {
  UserPlus,
  ShieldCheck,
  BellRing,
  ChartColumn,
  BookOpen,
  Flame,
  CalendarDays,
} from "lucide-react";

const QUICK = [
  { label: "User Management", path: "/admin/users", icon: UserPlus, c: "#6d28d9", bg: "#EDE9FE", brd: "#A78BFA" },
  { label: "Role Management", path: "/admin/roles", icon: ShieldCheck, c: "#0369a1", bg: "#E0F2FE", brd: "#38BDF8" },
  { label: "Add Notification Scripts", path: "/communication/notification-scripts", icon: BellRing, c: "#c2410c", bg: "#FFEDD5", brd: "#FB923C" },
  { label: "Add Users", path: "/admin/users", icon: UserPlus, c: "#7e22ce", bg: "#F3E8FF", brd: "#C084FC" },
  { label: "Analytics", path: "/reports", icon: ChartColumn, c: "#0f766e", bg: "#CCFBF1", brd: "#2DD4BF" },
  { label: "Add Programs", path: "/programs/create", icon: BookOpen, c: "#be185d", bg: "#FCE7F3", brd: "#F472B6" },
  { label: "Streak Management", path: "/admin/streak-management", icon: Flame, c: "#b91c1c", bg: "#FEE2E2", brd: "#F87171" },
  { label: "Saarthi Calendar", path: "/admin/reschedule", icon: CalendarDays, c: "#15803d", bg: "#DCFCE7", brd: "#4ADE80" },
];

const AdminQuickAccess = ({ isLight = false }) => {
  const navigate = useNavigate();

  if (isLight) {
    return (
      <div className="flex flex-col flex-1 w-full">
        <div className="grid grid-cols-2 gap-3 flex-1">
          {QUICK.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => navigate(q.path)}
              className="group rounded-2xl p-4 flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-all hover:-translate-y-0.5 shadow-[0_4px_12px_-6px_rgba(15,23,42,0.12)] hover:shadow-md"
              style={{
                minHeight: 88,
                background: q.bg,
                border: `1.5px solid ${q.brd}`,
                borderBottomWidth: 3.5,
                borderBottomColor: q.c,
              }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:-translate-y-0.5 shadow-2xs"
                style={{
                  backgroundColor: q.c,
                  color: "#FFFFFF",
                }}
              >
                <q.icon size={19} />
              </div>
              <span className="text-center text-xs font-extrabold text-[#0F172A] leading-snug">
                {q.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, width: "100%" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, flex: 1 }}>
        {QUICK.map((q) => (
          <button
            key={q.label}
            onClick={() => navigate(q.path)}
            style={{
              padding: "20px 16px",
              borderRadius: 18,
              border: `1.8px solid ${q.c}bb`,
              background: `linear-gradient(140deg, ${q.c}ee, ${q.c}44)`,
              color: "#fff",
              fontSize: 12,
              fontWeight: 700,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              cursor: "pointer",
              transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, border-color 200ms ease",
              boxShadow: `0 6px 16px ${q.c}33, inset 0 2px 4px rgba(255,255,255,0.18), inset 0 -3px 6px rgba(0,0,0,0.35)`,
              minHeight: 88,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-3px)";
              e.currentTarget.style.borderColor = "#ffffffcc";
              e.currentTarget.style.boxShadow = `0 0 24px ${q.c}99, 0 12px 26px ${q.c}66, inset 0 2px 4px rgba(255,255,255,0.3), inset 0 -3px 6px rgba(0,0,0,0.35)`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.borderColor = `${q.c}bb`;
              e.currentTarget.style.boxShadow = `0 6px 16px ${q.c}33, inset 0 2px 4px rgba(255,255,255,0.18), inset 0 -3px 6px rgba(0,0,0,0.35)`;
            }}
          >
            <q.icon size={22} style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.4))" }} />
            <span style={{ textAlign: "center", lineHeight: 1.3 }}>{q.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default AdminQuickAccess;
