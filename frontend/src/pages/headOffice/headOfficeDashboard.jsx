import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../../layout/mainLayout";
import StatCard from "../../components/ui/statCard";
import DashboardCard from "../../components/ui/dashboardCard";
import EmployeeProgressChart from "../../components/charts/employeeProgressChart";
import api from "../../utils/axios";

import {
  GraduationCap,
  PlayCircle,
  ClipboardCheck,
  Award,
  Loader2,
  BookOpen,
  Trophy,
  BarChart3,
} from "lucide-react";

const HeadOfficeDashboard = () => {
  const navigate = useNavigate();
  const userId = Number(localStorage.getItem("user_id") || 0);
  const roleId = Number(localStorage.getItem("role_id") || 7);
  const userName = localStorage.getItem("user_name") || "Staff Member";

  const [stats, setStats] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [badges, setBadges] = useState([]);
  const [upcomingQuizzes, setUpcomingQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    if (!userId) {
      setError("User session missing. Please log in again.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const [dashRes, quizzesRes] = await Promise.allSettled([
        api.get(`/dashboard/learner/${userId}`, { params: { role_id: roleId } }),
        api.get(`/learner/available-quizzes/${userId}`),
      ]);

      if (dashRes.status === "fulfilled" && dashRes.value?.data) {
        const data = dashRes.value.data;
        setStats(data.stats || {});
        setPrograms(Array.isArray(data.programs) ? data.programs : []);
        setBadges(Array.isArray(data.badges) ? data.badges : []);
      } else {
        throw new Error(
          dashRes.reason?.response?.data?.detail ||
            "Failed to load Head Office dashboard data"
        );
      }

      if (quizzesRes.status === "fulfilled" && Array.isArray(quizzesRes.value?.data)) {
        setUpcomingQuizzes(quizzesRes.value.data);
      }
    } catch (err) {
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [userId, roleId]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadDashboard();
    }, 0);
    return () => clearTimeout(t);
  }, [loadDashboard]);

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="w-10 h-10 animate-spin text-[#693C83] mx-auto" />
            <p className="mt-4 text-[#4F4679]">Loading Head Office dashboard...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (error) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center bg-white border border-[#D9CFE8] rounded-2xl p-8 max-w-md">
            <p className="text-red-600 font-medium mb-4">{error}</p>
            <button
              type="button"
              onClick={loadDashboard}
              className="px-5 py-2.5 bg-[#693C83] hover:bg-[#5B3471] text-white rounded-xl font-medium"
            >
              Retry
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const totalPrograms = Number(stats?.total_programs || programs.length || 0);
  const completedPrograms = Number(stats?.completed_programs || 0);
  const completionPct =
    totalPrograms > 0 ? Math.round((completedPrograms / totalPrograms) * 100) : 0;

  const currentProgram =
    programs.find((p) => p.completion_status === "in_progress") ||
    programs.find((p) => p.completion_status === "not_started") ||
    programs[0] ||
    null;

  const recommendedPrograms = programs.slice(0, 6);
  const nextAssessment = upcomingQuizzes.find((q) => q.is_available) || upcomingQuizzes[0] || null;

  return (
    <MainLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#1E1B4B]">
          Head Office Dashboard
        </h1>
        <button
          type="button"
          onClick={() => navigate("/learner")}
          className="bg-[#693C83] hover:bg-[#5B3471] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition"
        >
          Open Full Learning Hub
        </button>
      </div>

      <div className="bg-gradient-to-r from-[#5B3F92] via-[#4F6AA3] to-[#16B87F] rounded-2xl p-6 mt-6 mb-6 text-white">
        <h2 className="text-2xl font-bold">Welcome Back, {userName}</h2>
        <p className="mt-2 text-white/90">
          Continue your learning journey and complete your assigned training modules.
        </p>
      </div>

      {/* Live Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Learning Progress"
          value={`${completionPct}%`}
          change={`${completedPrograms}/${totalPrograms}`}
          subtitle="Programs Completed"
          icon={<GraduationCap size={26} className="text-white" />}
          iconBg="bg-[#693C83]"
        />

        <StatCard
          title="Videos Watched"
          value={String(stats?.videos_watched ?? 0)}
          change={`${stats?.current_streak ?? 0}d streak`}
          subtitle="Completed"
          icon={<PlayCircle size={26} className="text-white" />}
          iconBg="bg-[#3B82F6]"
        />

        <StatCard
          title="Quizzes"
          value={String(stats?.quizzes_passed ?? 0)}
          change={`${stats?.total_curos ?? 0} Curos`}
          subtitle="Passed"
          icon={<ClipboardCheck size={26} className="text-white" />}
          iconBg="bg-[#10B981]"
        />

        <StatCard
          title="Badges"
          value={String(stats?.badges_earned ?? badges.length ?? 0)}
          change={`Rank #${stats?.leaderboard_rank ?? "-"}`}
          subtitle="Earned"
          icon={<Award size={26} className="text-white" />}
          iconBg="bg-[#F59E0B]"
        />
      </div>

      {/* Continue Learning */}
      <div className="mt-8">
        <DashboardCard title="Continue Learning">
          {currentProgram ? (
            <div className="bg-gradient-to-r from-[#EAF3FF] to-[#D9E8FF] rounded-2xl p-6">
              <div className="flex justify-between items-center gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#3B82F6]">
                    CURRENT COURSE
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#1E1B4B] mt-2">
                    {currentProgram.name}
                  </h2>
                  <p className="text-[#4F4679] mt-2">
                    {currentProgram.modules?.length || 0} Modules •{" "}
                    {currentProgram.duration || "Self-paced"}
                  </p>
                </div>
                <BookOpen className="w-12 h-12 text-[#3B82F6] shrink-0" />
              </div>

              <div className="mt-6">
                <div className="w-full bg-white h-3 rounded-full overflow-hidden">
                  <div
                    className="h-3 rounded-full bg-gradient-to-r from-[#3B82F6] to-[#10B981] transition-all duration-500"
                    style={{ width: `${Number(currentProgram.progress || 0)}%` }}
                  />
                </div>
                <p className="mt-2 text-sm text-[#4F4679]">
                  {Number(currentProgram.progress || 0)}% Completed
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/program/${currentProgram.id}`)}
                className="mt-5 bg-[#16B87F] hover:bg-[#109E6C] text-white px-5 py-2.5 rounded-xl font-semibold transition cursor-pointer"
              >
                {Number(currentProgram.progress || 0) > 0
                  ? "Continue Learning"
                  : "Start Program"}
              </button>
            </div>
          ) : (
            <p className="text-[#4F4679] py-4">
              No published programs assigned yet.
            </p>
          )}
        </DashboardCard>
      </div>

      {/* Available Courses */}
      <div className="mt-6">
        <DashboardCard title="Available Training Programs">
          {recommendedPrograms.length === 0 ? (
            <p className="text-[#4F4679] py-4">No published courses available.</p>
          ) : (
            <div className="flex gap-6 overflow-x-auto pb-4">
              {recommendedPrograms.map((course) => (
                <div
                  key={course.id}
                  className="bg-[#F9F7FC] min-w-[320px] max-w-[320px] min-h-[360px] border border-[#D9CFE8] rounded-[28px] p-6 flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="flex justify-between items-start gap-2">
                    <p className="text-xs tracking-[3px] uppercase text-[#693C83] font-semibold">
                      {course.category || "PROGRAM"}
                    </p>
                    <span className="bg-[#FBE7D2] text-[#C96A00] px-3 py-1 rounded-full text-xs font-medium shrink-0">
                      {course.type || "Optional"}
                    </span>
                  </div>

                  <h2 className="text-2xl font-bold text-[#1E1B4B] mt-6 leading-tight">
                    {course.name}
                  </h2>

                  <p className="text-[#5B5B7A] mt-4 text-sm line-clamp-3">
                    {course.description ||
                      "Strengthen workplace skills and improve overall professional performance."}
                  </p>

                  <div className="flex gap-2 mt-6 flex-wrap text-xs">
                    <span className="bg-white px-3 py-1.5 rounded-full shadow-sm text-[#1E1B4B]">
                      {course.modules?.length || 0} Modules
                    </span>
                    <span className="bg-white px-3 py-1.5 rounded-full shadow-sm text-[#1E1B4B]">
                      {Number(course.progress || 0)}% Done
                    </span>
                  </div>

                  <div className="mt-auto pt-6">
                    <button
                      type="button"
                      onClick={() => navigate(`/program/${course.id}`)}
                      className="bg-[#693C83] hover:bg-[#5B3471] text-white px-5 py-2.5 rounded-xl font-semibold transition-all cursor-pointer"
                    >
                      {Number(course.progress || 0) > 0
                        ? "Continue Learning"
                        : "Start Learning"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>
      </div>

      {/* Analytics */}
      <div className="mt-6">
        <DashboardCard title="Learning Analytics">
          <div className="h-[380px] bg-[#ECE5F2] rounded-xl p-4">
            <EmployeeProgressChart />
          </div>
        </DashboardCard>
      </div>

      {/* Upcoming Assessment */}
      <div className="mt-6">
        <DashboardCard title="Upcoming Assessment">
          {nextAssessment ? (
            <div className="bg-gradient-to-r from-[#FFF7D6] to-[#FFE9B3] rounded-xl p-6">
              <h3 className="text-2xl font-bold text-[#1E1B4B]">
                {nextAssessment.program_name}{" "}
                {nextAssessment.type === "retention_quiz"
                  ? "Retention Quiz"
                  : `Application Check ${nextAssessment.check_number || ""}`}
              </h3>
              <p className="mt-2 text-[#4F4679]">
                {nextAssessment.is_available
                  ? "Ready to attempt"
                  : "Unlocks after program completion"}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (nextAssessment.type === "retention_quiz") {
                    navigate(`/retention-quiz/${nextAssessment.id}`);
                  } else if (nextAssessment.type === "application_check") {
                    navigate(`/application-check/${nextAssessment.id}`);
                  } else {
                    navigate("/all-assignments");
                  }
                }}
                className="mt-4 bg-[#F59E0B] hover:bg-[#D97706] text-white px-5 py-2 rounded-xl font-semibold transition cursor-pointer"
              >
                Start Assessment
              </button>
            </div>
          ) : (
            <div className="bg-gradient-to-r from-[#FFF7D6] to-[#FFE9B3] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-[#1E1B4B]">
                  All Caught Up
                </h3>
                <p className="mt-1 text-[#4F4679]">
                  No pending retention quizzes or application checks right now.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/all-assignments")}
                className="bg-[#F59E0B] hover:bg-[#D97706] text-white px-5 py-2 rounded-xl font-semibold transition cursor-pointer"
              >
                View All Assignments
              </button>
            </div>
          )}
        </DashboardCard>
      </div>

      {/* Quick Access */}
      <div className="mt-6">
        <DashboardCard title="Quick Access">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => navigate("/learner")}
              className="bg-blue-50 hover:bg-blue-100 p-6 rounded-xl text-center transition cursor-pointer flex flex-col items-center"
            >
              <BookOpen className="w-7 h-7 text-blue-600" />
              <p className="mt-3 font-medium text-[#1E1B4B]">Courses</p>
            </button>

            <button
              type="button"
              onClick={() => navigate("/all-assignments")}
              className="bg-green-50 hover:bg-green-100 p-6 rounded-xl text-center transition cursor-pointer flex flex-col items-center"
            >
              <ClipboardCheck className="w-7 h-7 text-green-600" />
              <p className="mt-3 font-medium text-[#1E1B4B]">Quizzes</p>
            </button>

            <button
              type="button"
              onClick={() => navigate("/rewards")}
              className="bg-yellow-50 hover:bg-yellow-100 p-6 rounded-xl text-center transition cursor-pointer flex flex-col items-center"
            >
              <Trophy className="w-7 h-7 text-amber-600" />
              <p className="mt-3 font-medium text-[#1E1B4B]">Badges & Rewards</p>
            </button>

            <button
              type="button"
              onClick={() => navigate("/reports")}
              className="bg-purple-50 hover:bg-purple-100 p-6 rounded-xl text-center transition cursor-pointer flex flex-col items-center"
            >
              <BarChart3 className="w-7 h-7 text-[#693C83]" />
              <p className="mt-3 font-medium text-[#1E1B4B]">Progress & Reports</p>
            </button>
          </div>
        </DashboardCard>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <DashboardCard title="Recent Achievements">
          {badges.length === 0 ? (
            <p className="text-[#4F4679] py-2">
              Complete modules and quizzes to unlock badges.
            </p>
          ) : (
            <div className="space-y-3">
              {badges.slice(0, 4).map((b) => (
                <div
                  key={b.id || b.name}
                  className="bg-yellow-50 p-4 rounded-xl flex items-center justify-between"
                >
                  <span className="font-medium text-[#1E1B4B]">
                    {b.icon || "🏅"} {b.name}
                  </span>
                  {b.earned_date && (
                    <span className="text-xs text-[#4F4679]">{b.earned_date}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </DashboardCard>

        <DashboardCard title="Program Progress Summary">
          {programs.length === 0 ? (
            <p className="text-[#4F4679] py-2">No enrolled programs yet.</p>
          ) : (
            <div className="space-y-3">
              {programs.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  onClick={() => navigate(`/program/${p.id}`)}
                  className="bg-[#F8F5FC] hover:bg-[#ECE5F2] p-4 rounded-xl flex items-center justify-between cursor-pointer transition"
                >
                  <span className="font-medium text-[#1E1B4B]">{p.name}</span>
                  <span className="text-xs font-semibold text-[#693C83]">
                    {Number(p.progress || 0)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>
      </div>
    </MainLayout>
  );
};

export default HeadOfficeDashboard;
