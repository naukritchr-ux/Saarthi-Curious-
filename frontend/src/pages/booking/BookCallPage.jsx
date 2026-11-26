import SaarthiDashboard from "./SaarthiDashboard";
import BookMeetingPage from "./BookMeetingPage";

const getLoggedInUserId = () => {
  const id = localStorage.getItem("user_id") || localStorage.getItem("id");
  return id ? Number(id) : null;
};

const DEFAULT_HOST_ID = Number(import.meta.env?.VITE_BOOKING_HOST_ID) || 57;

export default function BookCallPage({
  mode = "admin",
  hostId = DEFAULT_HOST_ID,
}) {
  const roleId = Number(localStorage.getItem("role_id"));
  const isAdmin = mode === "admin" && [1, 2].includes(roleId);
  const effectiveHostId = isAdmin ? (getLoggedInUserId() || hostId || 57) : (hostId || DEFAULT_HOST_ID);

  if (!isAdmin) {
    return <BookMeetingPage hostId={effectiveHostId} />;
  }

  return (
    <div className="w-full h-screen overflow-hidden">
      <SaarthiDashboard adminId={effectiveHostId} />
    </div>
  );
}