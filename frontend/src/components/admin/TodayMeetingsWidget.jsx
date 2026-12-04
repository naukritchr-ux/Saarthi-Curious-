import { useEffect, useState } from "react";
import { Calendar, Video, Clock } from "lucide-react";
import { getMonthCalendar } from "../../services/bookingApi";
import { getMonthEvents } from "../../services/calendarEventsApi";

const MONTH_KEY = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const TODAY_ISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const fmt = (hhmm) => {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const s = h >= 12 ? "PM" : "AM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${String(m).padStart(2, "0")} ${s}`;
};

export default function TodayMeetingsWidget({ adminId = 57, isLight = false }) {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const effectiveAdminId = Number(localStorage.getItem("user_id")) || adminId;
    const monthKey = MONTH_KEY();
    const today = TODAY_ISO();

    Promise.all([
      getMonthCalendar(monthKey, effectiveAdminId).catch(() => []),
      getMonthEvents(monthKey, effectiveAdminId).catch(() => []),
    ])
      .then(([rows, customEvents]) => {
        if (cancelled) return;

        const dbMeetings = (rows || [])
          .filter((s) => s.date === today && s.booking)
          .map((s) => ({
            slotId: s.id,
            start: s.start,
            end: s.end,
            status: s.booking.booking_status,
            userName: s.booking.user_name,
            userEmail: s.booking.user_email,
            meetingLink: s.booking.meeting_link,
          }));

        const customMeetings = (customEvents || [])
          .filter((e) => e.date === today)
          .map((e) => ({
            slotId: `event-${e.id}`,
            start: e.start_time || "10:00",
            end: e.end_time || (e.all_day ? "23:59" : "10:30"),
            status: "confirmed",
            userName: e.title,
            userEmail: e.event_type
              ? `${e.event_type.charAt(0).toUpperCase() + e.event_type.slice(1)} Event`
              : "Calendar Event",
            meetingLink: e.meeting_link || null,
          }));

        const seen = new Set();
        const merged = [];
        for (const m of [...dbMeetings, ...customMeetings]) {
          const key = `${m.start}-${m.userName}`;
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(m);
          }
        }
        merged.sort((a, b) => a.start.localeCompare(b.start));
        setMeetings(merged);
      })
      .catch((e) => console.error("[TodayMeetings]", e))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [adminId]);

  return (
    <div
      className={
        isLight
          ? "rounded-[22px] p-5 h-full bg-gradient-to-br from-[#E6F7FA] via-[#EFF9FB] to-[#DCF0F5] border-2 border-[#67E8F9] border-t-[4px] border-t-[#0891B2] shadow-[0_8px_24px_-12px_rgba(8,145,178,0.22)]"
          : "rounded-[22px] p-5 h-full admin-panel-border"
      }
      style={
        isLight
          ? undefined
          : {
              background: "rgba(15,15,24,0.78)",
            }
      }
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div
            style={
              isLight
                ? {
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    display: "grid",
                    placeItems: "center",
                    background: "#E0F2FE",
                    border: "1px solid #BAE6FD",
                  }
                : {
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    display: "grid",
                    placeItems: "center",
                    background: "linear-gradient(140deg, #3ea1e6, #1f6fa8)",
                    boxShadow: "0 0 18px rgba(62,161,230,0.45), inset 0 0 12px rgba(255,255,255,0.15)",
                  }
            }
          >
            <Calendar size={16} color={isLight ? "#0369A1" : "#0a1420"} />
          </div>
          <div>
            <h3 className={`text-sm font-bold ${isLight ? "text-[#0F172A]" : "text-white"}`}>
              Today's Meetings
            </h3>
            <p className={`text-[10px] mt-0.5 ${isLight ? "text-[#64748B]" : "text-purple-200/60"}`}>
              {loading ? "Loading…" : `${meetings.length} scheduled`}
            </p>
          </div>
        </div>
      </div>

      {!loading && meetings.length === 0 && (
        <p className={`text-xs py-4 text-center ${isLight ? "text-[#64748B]" : "text-purple-200/60"}`}>
          No calls scheduled for today.
        </p>
      )}

      <div className="space-y-2">
        {meetings.map((m) => (
          <div
            key={m.slotId}
            className={`flex items-center gap-3 p-2.5 rounded-xl ${
              isLight ? "bg-white/90 border border-[#A5F3FC] shadow-2xs" : ""
            }`}
            style={
              isLight
                ? undefined
                : {
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.06)",
                  }
            }
          >
            <div className="flex flex-col items-center" style={{ minWidth: 44 }}>
              <span className={`text-xs font-bold ${isLight ? "text-[#0F172A]" : "text-white"}`}>
                {fmt(m.start)}
              </span>
              <span className={`text-[9px] mt-0.5 ${isLight ? "text-[#64748B]" : "text-purple-200/50"}`}>
                to {fmt(m.end)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs font-semibold truncate ${isLight ? "text-[#0F172A]" : "text-white"}`}>
                {m.userName}
              </p>
              <p className={`text-[10px] truncate ${isLight ? "text-[#64748B]" : "text-purple-200/60"}`}>
                {m.userEmail}
              </p>
            </div>
            {m.status === "pending" && (
              <span
                className="text-[10px] px-2 py-1 rounded-full font-semibold"
                style={
                  isLight
                    ? {
                        background: "#EFF6FF",
                        color: "#1D4ED8",
                        border: "1px solid #BFDBFE",
                      }
                    : {
                        background: "rgba(56,152,219,0.15)",
                        color: "#9bd2f7",
                        border: "1px solid rgba(56,152,219,0.4)",
                      }
                }
              >
                Pending
              </span>
            )}
            {m.status === "confirmed" && m.meetingLink && m.meetingLink.startsWith("http") && (
              <a
                href={m.meetingLink}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg font-semibold"
                style={
                  isLight
                    ? {
                        background: "#E0F2FE",
                        color: "#0369A1",
                        border: "1px solid #BAE6FD",
                      }
                    : {
                        background: "rgba(62,161,230,0.15)",
                        color: "#cfe8fb",
                        border: "1px solid rgba(62,161,230,0.4)",
                      }
                }
              >
                <Video size={11} /> Meet
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
