import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { supabase } from "../lib/supabase";
import {
  Bell,
  ShieldCheck,
  Check,
  X,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env?.VITE_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1")
    ? "http://127.0.0.1:8000"
    : "https://saarthi-curious-00e8.onrender.com");

function getAuthHeaders() {
  const token =
    localStorage.getItem("access_token") || localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function AgentCommandDrawer() {
  const [inboxOpen, setInboxOpen] = useState(false);
  const [inboxTab, setInboxTab] = useState("approvals"); // 'approvals' | 'alerts'
  const [actions, setActions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [busy, setBusy] = useState(false);

  const fetchInbox = useCallback(async () => {
    try {
      const headers = getAuthHeaders();
      const [actRes, notRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/agent/actions`, {
          params: { status: "pending" },
          headers,
        }),
        axios.get(`${API_BASE_URL}/api/agent/notifications`, { headers }),
      ]);
      setActions(actRes.data?.actions || []);
      setNotifications(notRes.data?.notifications || []);
    } catch {
      // Silent retry next cycle
    }
  }, []);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      fetchInbox();
    }, 0);

    let channel = null;
    if (supabase?.channel) {
      channel = supabase
        .channel("saarthi-agent-inbox")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "agent_action_queue" },
          () => fetchInbox()
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "agent_notifications" },
          () => fetchInbox()
        )
        .subscribe();
    }

    const timer = setInterval(fetchInbox, channel ? 30000 : 15000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [fetchInbox]);

  const handleDecision = async (actionId, decision) => {
    setBusy(true);
    try {
      await axios.post(
        `${API_BASE_URL}/api/agent/actions/${actionId}/decision`,
        { decision },
        { headers: getAuthHeaders() }
      );
      await fetchInbox();
    } finally {
      setBusy(false);
    }
  };

  const unreadCount =
    actions.length + notifications.filter((n) => !n.is_read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setInboxTab(actions.length > 0 ? "approvals" : "alerts");
          setInboxOpen((v) => !v);
        }}
        className="relative px-3 py-2 rounded-xl bg-[#100D1E] border border-amber-400/50 hover:border-amber-300 text-amber-200 inline-flex items-center gap-2 text-xs font-black cursor-pointer transition"
      >
        <Bell className="w-4 h-4 text-amber-300" />
        <span className="hidden sm:inline">Agent Inbox</span>
        {unreadCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black font-mono">
            {unreadCount}
          </span>
        )}
      </button>

      {inboxOpen && (
        <div className="absolute right-0 top-12 w-[380px] max-w-[92vw] max-h-[75vh] rounded-2xl bg-[#090814] border-2 border-amber-400/60 shadow-2xl flex flex-col text-white z-50 overflow-hidden">
          <div className="p-4 border-b border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span className="text-sm font-black">Agent Inbox</span>
              </div>
              <button
                type="button"
                onClick={() => setInboxOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 bg-[#05040B] p-1 rounded-xl border border-white/10 text-xs font-extrabold">
              {[
                { id: "approvals", label: `Approvals (${actions.length})` },
                { id: "alerts", label: `Alerts (${notifications.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInboxTab(t.id)}
                  className={`py-1.5 rounded-lg cursor-pointer transition ${
                    inboxTab === t.id
                      ? "bg-amber-400 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {inboxTab === "approvals" ? (
              actions.length === 0 ? (
                <div className="p-5 rounded-2xl bg-[#0F0E1D] border border-white/10 text-center space-y-1.5">
                  <ShieldCheck className="w-7 h-7 text-emerald-400 mx-auto" />
                  <p className="text-xs font-black">No Pending Approvals</p>
                  <p className="text-[11px] text-slate-400">
                    Queued actions requiring confirmation appear here.
                  </p>
                </div>
              ) : (
                actions.map((act) => (
                  <div
                    key={act.id}
                    className="p-3.5 rounded-2xl bg-[#110F22] border border-amber-400/50 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-400/20 text-amber-200 border border-amber-300/50">
                        {act.action_type.replace("_", " ")}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        via {act.engine_source}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white leading-relaxed">
                      {act.summary}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDecision(act.id, "approve")}
                        className="flex-1 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDecision(act.id, "reject")}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-200 text-xs font-bold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-2xl bg-[#10101F] border border-white/15 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-black">
                      <span className="text-amber-200 flex items-center gap-1.5">
                        {n.severity === "action_required" ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        {n.title}
                      </span>
                      <Clock className="w-3 h-3 text-slate-500" />
                    </div>
                    <p className="text-[11.5px] text-slate-300 leading-relaxed">
                      {n.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
