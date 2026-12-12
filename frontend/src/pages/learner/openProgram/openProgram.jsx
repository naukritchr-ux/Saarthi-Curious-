import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../../utils/axios";
import MainLayout from "../../../layout/mainLayout";
import ThemeToggleButton from "../../../components/ui/ThemeToggleButton";
import { usePageTheme } from "../../../utils/usePageTheme";
import {
  ArrowLeft,
  BookOpen,
  PlayCircle,
  Clock,
  Award,
  CheckCircle,
  Lock,
  Zap,
  ChevronDown,
  ChevronUp,
  Hourglass,
  XCircle,
  Target,
  Layers,
} from "lucide-react";

import { API_BASE_URL } from "./dummyData";

import VideoContent from "./videoContent";
import QuizContent from "./quizContent";
import ReadingContent from "./readingContent";
import SurveyContent from "./surveyContent";
import DocumentContent from "./documentContent";

const getContentKey = (content) => {
  if (!content) return "";
  const type = content.type?.toLowerCase();
  return `${type}-${content.id}`;
};

function transformProgramPayload(backendProgram) {
  const baseCuros = Number(
    backendProgram?.curos ?? backendProgram?.program_curos ?? 0
  );
  const modCuros = Number(backendProgram?.total_module_curos ?? 0);

  const transformedProgram = {
    id: backendProgram.id,
    name: backendProgram.name,
    description: backendProgram.description,
    category: backendProgram.category || "General",
    duration: backendProgram.duration || "Self-paced",
    program_curos: baseCuros + modCuros,
    bonus_curos: baseCuros,
    module_curos: modCuros,
    is_mandatory: backendProgram.type?.toLowerCase() === "mandatory",
    modules: [],
  };

  if (Array.isArray(backendProgram.modules)) {
    backendProgram.modules.forEach((module) => {
      const transformedModule = {
        id: module.id,
        title: module.title,
        description: module.description,
        module_order: module.module_order,
        is_active: module.is_active,
        is_personal: Boolean(module.is_personal),
        difficulty: module.difficulty || null,
        vault_quiz_id: module.vault_quiz_id || null,
        best_score: module.best_score ?? null,
        curos: module.curos || 0,
        content: [],
      };

      if (module.videos && module.videos.length > 0) {
        module.videos.forEach((video) => {
          transformedModule.content.push({
            id: video.id,
            type: "video",
            title: video.title,
            subtitle: video.subtitle,
            description: video.description || video.explanation_text || "",
            explanation_text: video.explanation_text,
            duration: video.duration || "10 min",
            points: 15,
            youtube_url: video.youtube_url,
            thumbnail_url: video.thumbnail_url,
            documents: video.documents || [],
            content_order: video.content_order,
          });
        });
      }

      if (module.quizzes && module.quizzes.length > 0) {
        module.quizzes.forEach((quiz) => {
          const isPers = Boolean(quiz.is_personal || module.is_personal);
          const diff = quiz.difficulty || module.difficulty || null;
          transformedModule.content.push({
            id: quiz.id,
            type: "quiz",
            quiz_type: quiz.type || "standard",
            is_personal: isPers,
            vault_quiz_id: quiz.vault_quiz_id || module.vault_quiz_id || null,
            difficulty: diff,
            best_score: quiz.best_score ?? module.best_score ?? null,
            title: quiz.title,
            description:
              quiz.description ||
              (isPers
                ? `Personalized ${String(diff || "").toUpperCase()} assessment tailored to your performance.`
                : ""),
            duration: quiz.time_limit_mins ? `${quiz.time_limit_mins} min` : "15 min",
            points: isPers ? 25 : 20,
            questions: quiz.questions || [],
            passing_percentage: quiz.passing_percentage,
            content_order: quiz.content_order,
          });
        });
      }

      if (module.written_lessons && module.written_lessons.length > 0) {
        module.written_lessons.forEach((lesson) => {
          transformedModule.content.push({
            id: lesson.id,
            type: "written_lesson",
            title: lesson.title,
            description: lesson.content || "",
            duration: "20 min",
            points: 15,
            pdf_url: lesson.pdf_url,
            content_order: lesson.content_order,
          });
        });
      }

      const surveyList =
        module.survey_forms && module.survey_forms.length > 0
          ? module.survey_forms
          : module.surveys || [];
      surveyList.forEach((survey) => {
        transformedModule.content.push({
          id: survey.id,
          type: "survey",
          title: survey.title,
          description: survey.description || "",
          duration: "10 min",
          points: 10,
          questions: survey.questions || [],
          content_order: survey.content_order,
        });
      });

      transformedModule.content.sort(
        (a, b) => (a.content_order || 0) - (b.content_order || 0)
      );

      transformedProgram.modules.push(transformedModule);
    });
  }

  transformedProgram.modules.sort(
    (a, b) => (a.module_order || 0) - (b.module_order || 0)
  );

  return transformedProgram;
}

const OpenProgram = () => {
  const { programId } = useParams();
  const navigate = useNavigate();
  const { isLight, toggleTheme } = usePageTheme();
  const userId = Number(localStorage.getItem("user_id"));
  const [refreshKey, setRefreshKey] = useState(0);

  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedModule, setSelectedModule] = useState(null);
  const [selectedContent, setSelectedContent] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [expandedModules, setExpandedModules] = useState({});
  const [contentProgress, setContentProgress] = useState({});
  const [programMilestones, setProgramMilestones] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const programCompleted =
    progress?.completed === true && progress?.progress === 100;
  const retentionCompleted =
    programMilestones?.retention_quiz?.is_completed === true;
  const applicationChecksCompleted = (
    programMilestones?.application_checks || []
  ).every((check) => (check.status || "").toLowerCase() === "approved");
  const certificateUnlocked =
    programCompleted && retentionCompleted && applicationChecksCompleted;

  const buildContentProgressMap = (transformedProgram, moduleProgressData) => {
    const map = {};
    if (moduleProgressData?.content_progress) {
      Object.keys(moduleProgressData.content_progress).forEach((cid) => {
        if (moduleProgressData.content_progress[cid]) {
          map[cid] = true;
        }
      });
    }
    // Reflect completed Personal Vault quizzes immediately from best_score
    transformedProgram?.modules?.forEach((m) => {
      if (m.is_personal || String(m.id).startsWith("vault-")) {
        const q = m.content?.[0];
        const passMark = Number(q?.passing_percentage ?? 75);
        const best = m.best_score ?? q?.best_score ?? null;
        if (best !== null && Number(best) >= passMark && q) {
          map[getContentKey(q)] = true;
        }
      }
    });
    return map;
  };

  const resolveNextContentForModule = useCallback(
    async (mod) => {
      if (!mod?.content?.length) return null;
      if (mod.is_personal || String(mod.id).startsWith("vault-")) {
        return mod.content[0];
      }
      try {
        const nextContentResponse = await api.get(
          `/learner/next-content/${userId}/${mod.id}`
        );
        const nextContentData = nextContentResponse.data;
        if (nextContentData?.next_content && !nextContentData.all_completed) {
          const match = mod.content.find(
            (c) =>
              Number(c.id) === Number(nextContentData.next_content.id) &&
              c.type === nextContentData.next_content.type
          );
          if (match) return match;
        }
      } catch (err) {
        console.error("Failed to fetch next incomplete content:", err);
      }
      return mod.content[0];
    },
    [userId]
  );

  const fetchProgressData = useCallback(
    async (transformedProgramForVault = null) => {
      try {
        const [progressResult, moduleProgressResult] = await Promise.allSettled([
          api.get(`/learner/progress/${userId}/${programId}`),
          api.get(`/learner/module-progress/${userId}/${programId}`),
        ]);

        let transformedProgress = {
          completed_modules: [],
          current_module: null,
          progress: 0,
          completed: false,
          status: "In Progress",
        };

        if (progressResult.status === "fulfilled" && progressResult.value?.data) {
          const bp = progressResult.value.data;
          transformedProgress = {
            completed_modules: bp.completed_modules || [],
            current_module: bp.current_module,
            progress: bp.completed_percentage || 0,
            completed: bp.completed || false,
            status: bp.status || "In Progress",
          };
        }

        setProgress(transformedProgress);

        const modProgData =
          moduleProgressResult.status === "fulfilled"
            ? moduleProgressResult.value?.data
            : null;
        setContentProgress(
          buildContentProgressMap(transformedProgramForVault, modProgData)
        );
        setRefreshKey((prev) => prev + 1);

        return transformedProgress;
      } catch (err) {
        console.error("Failed to fetch progress:", err);
        const fallback = {
          completed_modules: [],
          current_module: null,
          progress: 0,
          completed: false,
          status: "In Progress",
        };
        setProgress(fallback);
        setContentProgress({});
        return fallback;
      }
    },
    [userId, programId]
  );

  const fetchProgramMilestones = useCallback(async () => {
    try {
      const milestonesResponse = await api.get(
        `/learner/program-milestones/${userId}/${programId}`
      );
      setProgramMilestones(milestonesResponse.data);
      return milestonesResponse.data;
    } catch (err) {
      console.error("Failed to fetch program milestones:", err);
      setProgramMilestones(null);
      return null;
    }
  }, [userId, programId]);

  const fetchProgramData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Run all 4 primary reads in parallel for snappy load times
      const [programRes, milestonesRes, progressRes, modProgressRes] =
        await Promise.all([
          api.get(`/programs/${programId}`),
          api.get(`/learner/program-milestones/${userId}/${programId}`).catch(() => ({ data: null })),
          api.get(`/learner/progress/${userId}/${programId}`).catch(() => ({ data: null })),
          api.get(`/learner/module-progress/${userId}/${programId}`).catch(() => ({ data: null })),
        ]);

      const transformedProgram = transformProgramPayload(programRes.data);
      setProgram(transformedProgram);
      setProgramMilestones(milestonesRes?.data || null);

      const bp = progressRes?.data || {};
      const latestProgress = {
        completed_modules: bp.completed_modules || [],
        current_module: bp.current_module || null,
        progress: bp.completed_percentage || 0,
        completed: bp.completed || false,
        status: bp.status || "In Progress",
      };
      setProgress(latestProgress);
      setContentProgress(
        buildContentProgressMap(transformedProgram, modProgressRes?.data || null)
      );

      if (transformedProgram.modules?.length > 0) {
        const currentModuleId = latestProgress.current_module;
        let targetModule = transformedProgram.modules.find(
          (m) => !m.is_personal && Number(m.id) === Number(currentModuleId)
        );

        if (!targetModule) {
          const completedModules =
            latestProgress.completed_modules?.map(Number) || [];
          targetModule =
            transformedProgram.modules.find(
              (m) =>
                !m.is_personal && !completedModules.includes(Number(m.id))
            ) || transformedProgram.modules[0];
        }

        setSelectedModule(targetModule);
        setExpandedModules({ [targetModule.id]: true });

        const nextContent = await resolveNextContentForModule(targetModule);
        setSelectedContent(nextContent);
      }
    } catch (err) {
      console.error("Failed to fetch program data:", err);
      setError("Failed to load program. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, [programId, userId, resolveNextContentForModule]);

  useEffect(() => {
    if (programId) {
      fetchProgramData();
    }
  }, [programId, userId, fetchProgramData]);

  const refreshProgress = async () => {
    if (!programId) return;
    try {
      const [programResponse] = await Promise.all([api.get(`/programs/${programId}`)]);
      const transformedProgram = transformProgramPayload(programResponse.data);
      setProgram(transformedProgram);
      await fetchProgressData(transformedProgram);
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      console.error("Failed to refresh program data:", err);
      await fetchProgressData();
    }
  };

  const getModuleStatus = (moduleId) => {
    if (String(moduleId).startsWith("vault-")) {
      const vaultMod = program?.modules?.find(
        (m) => String(m.id) === String(moduleId)
      );
      const passingScore = Number(
        vaultMod?.content?.[0]?.passing_percentage ?? 75
      );
      const bestScore =
        vaultMod?.best_score ?? vaultMod?.content?.[0]?.best_score ?? null;
      if (
        (bestScore !== null && Number(bestScore) >= passingScore) ||
        contentProgress[`quiz-${moduleId}`]
      ) {
        return "completed";
      }
      return "available";
    }

    if (!progress) return "locked";

    const completedModules = progress?.completed_modules || [];
    const currentModule = progress?.current_module;

    const moduleIdNum = Number(moduleId);
    const currentModuleNum = Number(currentModule);
    const completedModulesNum = completedModules.map(Number);

    if (completedModulesNum.includes(moduleIdNum)) {
      return "completed";
    }

    if (currentModuleNum === moduleIdNum) {
      return "active";
    }

    const coreModules = (program?.modules || []).filter(
      (m) => !m.is_personal && !String(m.id).startsWith("vault-")
    );
    const moduleIndex = coreModules.findIndex((m) => Number(m.id) === moduleIdNum);
    const currentModuleIndex = coreModules.findIndex(
      (m) => Number(m.id) === currentModuleNum
    );

    if (moduleIndex !== -1 && currentModuleIndex !== -1) {
      if (moduleIndex < currentModuleIndex) return "available";
      if (moduleIndex > currentModuleIndex) return "locked";
    }

    if (moduleIndex === 0) return "active";
    return "available";
  };

  const handleModuleClick = (module) => {
    if (getModuleStatus(module.id) !== "locked") {
      setSelectedModule(module);
      setExpandedModules((prev) => ({
        ...prev,
        [module.id]: !prev[module.id] || selectedModule?.id !== module.id,
      }));
      if (module.content && module.content.length > 0) {
        setSelectedContent(module.content[0]);
      } else {
        setSelectedContent(null);
      }
    }
  };

  const toggleModuleExpand = (moduleId) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  const handleContentClick = (content) => {
    setSelectedContent(content);
  };

  const getModuleProgress = (module) => {
    if (!module.content || module.content.length === 0) {
      return getModuleStatus(module.id) === "completed" ? 100 : 0;
    }
    const completedCount = module.content.filter(
      (content) => contentProgress[getContentKey(content)]
    ).length;
    return Math.round((completedCount / module.content.length) * 100);
  };

  const getModuleIcon = (module) => {
    const status = getModuleStatus(module.id);
    if (status === "completed") {
      return <CheckCircle className="w-4 h-4 text-emerald-500" />;
    }
    if (status === "locked") {
      return (
        <Lock
          className={`w-4 h-4 ${isLight ? "text-stone-400" : "text-slate-500"}`}
        />
      );
    }
    if (module.is_personal || String(module.id).startsWith("vault-")) {
      return (
        <Target
          className={`w-4 h-4 ${isLight ? "text-amber-700" : "text-[#F6DC93]"}`}
        />
      );
    }
    return (
      <BookOpen
        className={`w-4 h-4 ${isLight ? "text-[#78350F]" : "text-[#E2BA62]"}`}
      />
    );
  };

  const getModuleCardClass = (module) => {
    const status = getModuleStatus(module.id);
    const isSelected = String(selectedModule?.id) === String(module.id);
    const isVault = module.is_personal || String(module.id).startsWith("vault-");

    if (isLight) {
      if (isSelected) {
        return "bg-gradient-to-r from-[#FFF7E6] to-[#F3E4C8] border-2 border-[#78350F] shadow-sm";
      }
      if (status === "completed") {
        return "bg-emerald-50/75 border border-emerald-300 hover:border-emerald-500";
      }
      if (status === "locked") {
        return "bg-stone-100/80 border border-stone-200/80 opacity-60";
      }
      if (isVault) {
        return "bg-amber-50/80 border border-amber-300 hover:border-amber-600";
      }
      return "bg-[#FFFDF9] border border-[#D8C7A8] hover:border-[#8B6D46]";
    }

    if (isSelected) {
      return "bg-gradient-to-r from-[#231C10] to-[#171C30] border-2 border-[#F6DC93] shadow-md";
    }
    if (status === "completed") {
      return "bg-[#112A22]/85 border border-emerald-500/45 hover:border-emerald-400";
    }
    if (status === "locked") {
      return "bg-[#0A0E1A]/60 border border-white/10 opacity-55";
    }
    if (isVault) {
      return "bg-[#211A0E]/85 border border-[#E2BA62]/45 hover:border-[#F6DC93]";
    }
    return "bg-[#111629]/85 border border-white/15 hover:border-[#E2BA62]/55";
  };

  const checkAndTriggerProgramCompletion = async (accessToken) => {
    const latestProgressResponse = await api.get(
      `/learner/progress/${userId}/${programId}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const latestProgress = latestProgressResponse.data;
    if (latestProgress.completed_percentage >= 100 && !latestProgress.completed) {
      await api.post(
        `/programs/${programId}/complete/${userId}`,
        {},
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      await refreshProgress();
      await fetchProgramMilestones();
    }
  };

  const advanceToNextModule = async (currentModuleId) => {
    if (!selectedModule || getModuleStatus(currentModuleId) !== "completed") return;
    const nextModule = program?.modules?.find(
      (m) => getModuleStatus(m.id) !== "locked" && m.id !== currentModuleId
    );
    if (!nextModule) return;
    setSelectedModule(nextModule);
    setExpandedModules((prev) => ({ ...prev, [nextModule.id]: true }));
    const nextItem = await resolveNextContentForModule(nextModule);
    setSelectedContent(nextItem);
  };

  const handleContentComplete = async (
    contentId,
    contentType,
    skipBackendCall = false
  ) => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      const accessToken = localStorage.getItem("token");

      if (contentType === "quiz" || contentType === "survey") {
        if (String(contentId).startsWith("vault-")) {
          setContentProgress((prev) => ({ ...prev, [`quiz-${contentId}`]: true }));
        }
        await new Promise((resolve) => setTimeout(resolve, 600));
        try {
          await refreshProgress();
          await checkAndTriggerProgramCompletion(accessToken);
        } catch (err) {
          console.error(
            `Failed to refresh/check program completion after ${contentType}:`,
            err
          );
        }
        setRefreshKey((prev) => prev + 1);
        await advanceToNextModule(selectedModule?.id);
        return;
      }

      if (!skipBackendCall) {
        let endpoint = "";
        let requestData = {};

        switch (contentType) {
          case "video":
            endpoint = `${API_BASE_URL}/learner/video-progress`;
            requestData = {
              user_id: userId,
              video_id: contentId,
              watch_time_seconds: 0,
              last_position: 0,
              is_completed: true,
            };
            break;
          case "written_lesson":
            endpoint = `${API_BASE_URL}/learner/written-lesson-progress`;
            requestData = {
              user_id: userId,
              lesson_id: contentId,
              scroll_position: 100,
              is_completed: true,
            };
            break;
          case "survey":
            endpoint = `${API_BASE_URL}/learner/survey-progress`;
            requestData = {
              user_id: userId,
              survey_id: contentId,
              is_completed: true,
            };
            break;
          case "assignment":
            endpoint = `${API_BASE_URL}/learner/assignment-submission`;
            requestData = {
              user_id: userId,
              assignment_id: contentId,
              text_answer: "Completed",
              file_url: null,
            };
            break;
          default:
            return;
        }

        await api.post(endpoint, requestData);
        await api.post(`/learner/streak/${userId}`, {});
        await new Promise((resolve) => setTimeout(resolve, 500));
        try {
          await refreshProgress();
          await checkAndTriggerProgramCompletion(accessToken);
        } catch (err) {
          console.error("Failed to refresh/check program completion:", err);
        }
        setRefreshKey((prev) => prev + 1);
      } else {
        try {
          await refreshProgress();
          await checkAndTriggerProgramCompletion(accessToken);
        } catch (err) {
          console.error(
            "Failed to refresh progress after content completion (skipBackendCall):",
            err
          );
        }
        try {
          await api.post(`/learner/streak/${userId}`, {});
        } catch (err) {
          console.error(
            "Failed to update learning streak (skipBackendCall):",
            err
          );
        }
        setRefreshKey((prev) => prev + 1);
        await advanceToNextModule(selectedModule?.id);
      }
    } catch (err) {
      console.error("Failed to mark content as complete:", err);
      const contentKey = `${contentType}-${contentId}`;
      setContentProgress((prev) => {
        const next = { ...prev };
        delete next[contentKey];
        return next;
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmptyModuleComplete = async () => {
    if (isSubmitting || !selectedModule) return;

    try {
      setIsSubmitting(true);
      await api.post("/learner/module/complete", {
        user_id: userId,
        module_id: selectedModule.id,
        program_id: programId,
      });

      await api.post(`/learner/streak/${userId}`, {});
      await new Promise((resolve) => setTimeout(resolve, 500));

      const latestProgress = await fetchProgressData();
      if (latestProgress.progress >= 100 && !latestProgress.completed) {
        try {
          const accessToken = localStorage.getItem("token");
          await api.post(
            `${API_BASE_URL}/programs/${programId}/complete/${userId}`,
            {},
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          await refreshProgress();
          await fetchProgramMilestones();
        } catch (completionError) {
          console.error(
            "Failed to complete program after empty module completion:",
            completionError
          );
        }
      }

      const nextModule = program?.modules?.find(
        (m) => getModuleStatus(m.id) !== "locked" && m.id !== selectedModule.id
      );
      if (nextModule) {
        setSelectedModule(nextModule);
        setExpandedModules((prev) => ({ ...prev, [nextModule.id]: true }));
        const nextItem = await resolveNextContentForModule(nextModule);
        setSelectedContent(nextItem);
      }
    } catch (err) {
      console.error("Failed to mark empty module as complete:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCompletedModulesCount = () => {
    const coreIds = new Set(
      (program?.modules || [])
        .filter((m) => !m.is_personal && !String(m.id).startsWith("vault-"))
        .map((m) => Number(m.id))
    );
    return (progress?.completed_modules || []).filter((id) =>
      coreIds.has(Number(id))
    ).length;
  };

  const getTotalModulesCount = () =>
    (program?.modules || []).filter(
      (m) => !m.is_personal && !String(m.id).startsWith("vault-")
    ).length;

  const getPersonalVaultCount = () =>
    (program?.modules || []).filter(
      (m) => m.is_personal || String(m.id).startsWith("vault-")
    ).length;

  const getProgressPercentage = () => progress?.progress || 0;

  const renderContentByType = (content) => {
    const contentType = content.type?.toLowerCase();
    const contentKey = getContentKey(content);
    const isComplete = Boolean(contentProgress[contentKey]);

    switch (contentType) {
      case "video":
        return (
          <VideoContent
            key={`${content.type}-${content.id}-${refreshKey}`}
            content={content}
            userId={userId}
            handleContentComplete={handleContentComplete}
            isCompleted={isComplete}
            isSubmitting={isSubmitting}
            isLight={isLight}
          />
        );
      case "quiz":
        return (
          <QuizContent
            key={`${content.type}-${content.id}-${refreshKey}`}
            content={content}
            userId={userId}
            handleContentComplete={handleContentComplete}
            isCompleted={isComplete}
            isSubmitting={isSubmitting}
            isLight={isLight}
          />
        );
      case "written_lesson":
        return (
          <ReadingContent
            key={`${content.type}-${content.id}-${refreshKey}`}
            content={content}
            userId={userId}
            handleContentComplete={handleContentComplete}
            isCompleted={isComplete}
            isSubmitting={isSubmitting}
            isLight={isLight}
          />
        );
      case "survey":
        return (
          <SurveyContent
            key={`${content.type}-${content.id}-${refreshKey}`}
            content={content}
            userId={userId}
            handleContentComplete={handleContentComplete}
            isCompleted={isComplete}
            isSubmitting={isSubmitting}
            isLight={isLight}
          />
        );
      case "document":
        return (
          <DocumentContent
            key={`${content.type}-${content.id}-${refreshKey}`}
            content={content}
            userId={userId}
            handleContentComplete={handleContentComplete}
            isCompleted={isComplete}
            isSubmitting={isSubmitting}
            isLight={isLight}
          />
        );
      default:
        return (
          <div
            className={`rounded-xl p-6 border ${
              isLight
                ? "bg-[#FAF5EA] border-[#D8C7A8] text-slate-600"
                : "bg-[#111629] border-white/10 text-slate-300"
            }`}
          >
            <p>Unknown content type: {contentType}</p>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div
          className={`min-h-[calc(100vh-80px)] flex items-center justify-center p-6 ${
            isLight ? "bg-[#F7F3EB]" : "bg-[#070A14]"
          }`}
        >
          <div
            className={`text-center px-10 py-8 rounded-3xl border shadow-sm ${
              isLight
                ? "bg-[#FFFDF9] border-[#8B6D46]/40"
                : "bg-[#0D1322]/90 border-[#E2BA62]/40"
            }`}
          >
            <div
              className={`animate-spin rounded-full h-11 w-11 border-b-2 mx-auto ${
                isLight ? "border-[#78350F]" : "border-[#F6DC93]"
              }`}
            />
            <p
              className={`mt-4 font-semibold text-sm ${
                isLight ? "text-[#3D2812]" : "text-[#F7F2E7]"
              }`}
            >
              Opening course syllabus...
            </p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (error || !program) {
    return (
      <MainLayout>
        <div
          className={`min-h-[calc(100vh-80px)] flex items-center justify-center p-6 ${
            isLight ? "bg-[#F7F3EB]" : "bg-[#070A14]"
          }`}
        >
          <div
            className={`text-center max-w-md w-full rounded-3xl p-8 border shadow-md ${
              isLight
                ? "bg-[#FFFDF9] border-[#8B6D46]/45"
                : "bg-[#0D1322] border-[#E2BA62]/45"
            }`}
          >
            <h2
              className={`font-classical text-2xl font-bold ${
                isLight ? "text-slate-900" : "text-[#FFFDF8]"
              }`}
            >
              {error || "Program not found"}
            </h2>
            <p
              className={`mt-2 text-sm ${
                isLight ? "text-slate-600" : "text-[#C6BFAF]"
              }`}
            >
              The program you&apos;re looking for doesn&apos;t exist or could not be loaded.
            </p>
            <button
              onClick={() => navigate("/learner")}
              className={`mt-6 px-6 py-2.5 rounded-xl font-bold text-sm transition cursor-pointer ${
                isLight
                  ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                  : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
              }`}
            >
              Return to Learning Programs
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const totalPct = getProgressPercentage();
  const isSelectedVault =
    selectedModule?.is_personal || String(selectedModule?.id || "").startsWith("vault-");

  return (
    <MainLayout>
      <div
        className={`min-h-[calc(100vh-72px)] relative ${
          isLight ? "bg-[#F7F3EB] text-slate-900" : "bg-[#070A14] text-[#F7F2E7]"
        }`}
      >
        <style>{`
          .font-classical { font-family: Georgia, "Times New Roman", serif; }
        `}</style>

        <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto">
          {/* Top Navigation & Theme Bar */}
          <div
            className={`rounded-2xl px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 border ${
              isLight
                ? "bg-[#FAF5EA]/95 border-[#8B6D46]/40 shadow-xs"
                : "bg-[#0E1324]/90 border-[#E2BA62]/30"
            }`}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/learner")}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  isLight
                    ? "bg-[#FFFDF9] border-[#8B6D46]/60 text-[#5C3A0E] hover:bg-[#F3E9D4]"
                    : "bg-[#141A2E] border-[#E2BA62]/45 text-[#F6DC93] hover:bg-[#1C233D]"
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Programs</span>
              </button>

              <span
                className={`hidden sm:inline-block text-[11px] font-bold uppercase tracking-[0.2em] ${
                  isLight ? "text-[#8B5E1A]" : "text-[#E2BA62]"
                }`}
              >
                {isLight ? "COURSE SYLLABUS FOLIO" : "ACADEMIC SANCTUARY"}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {getPersonalVaultCount() > 0 && (
                <span
                  className={`px-3 py-1 rounded-xl text-[11px] font-extrabold border inline-flex items-center gap-1.5 ${
                    isLight
                      ? "bg-amber-50 border-amber-300 text-amber-900"
                      : "bg-[#221A0E] border-[#E2BA62]/50 text-[#F6DC93]"
                  }`}
                >
                  <Target className="w-3.5 h-3.5 text-amber-600" />
                  <span>{getPersonalVaultCount()} Personal Assessment</span>
                </span>
              )}

              <ThemeToggleButton isLight={isLight} onToggle={toggleTheme} />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Left Section - Program Info & Syllabus Modules */}
            <div className="w-full lg:w-[340px] xl:w-[390px] flex-shrink-0 space-y-4 lg:sticky lg:top-4">
              {/* Program Header Folio Card */}
              <div
                className={`relative rounded-3xl p-5 overflow-hidden border-[2.5px] shadow-lg ${
                  isLight
                    ? "bg-gradient-to-br from-[#2B1D0E] via-[#4A3118] to-[#78350F] border-[#8B6D46] text-[#FFFDF8]"
                    : "bg-gradient-to-br from-[#161C33] via-[#0E1324] to-[#080B14] border-[#E2BA62]/65 text-[#FFFDF8]"
                }`}
              >
                <span className="pointer-events-none absolute top-2.5 left-2.5 w-3 h-3 border-t-2 border-l-2 border-[#F6DC93]/70 rounded-tl" />
                <span className="pointer-events-none absolute top-2.5 right-2.5 w-3 h-3 border-t-2 border-r-2 border-[#F6DC93]/70 rounded-tr" />

                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="bg-[#F6DC93]/15 border border-[#F6DC93]/40 text-[#F6DC93] px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                        {program.category || "General"}
                      </span>
                      {programCompleted && (
                        <span className="bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Graduated
                        </span>
                      )}
                    </div>
                    <h1 className="font-classical text-xl font-bold leading-snug text-[#FFFDF8]">
                      {program.name}
                    </h1>
                  </div>

                  <div className="bg-black/30 border border-[#F6DC93]/45 backdrop-blur rounded-2xl px-3 py-2 text-center flex-shrink-0">
                    <div className="flex items-center justify-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-[#F6DC93]" />
                      <span className="font-extrabold text-sm text-[#FFFDF8]">
                        {program.program_curos || 0}
                      </span>
                    </div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#F6DC93]/85">
                      Curos
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 pt-3 border-t border-white/15">
                  <div className="flex justify-between text-xs font-semibold text-amber-100/90 mb-1.5">
                    <span>Syllabus Progress</span>
                    <span className="font-mono font-extrabold text-[#F6DC93]">
                      {totalPct}%
                    </span>
                  </div>
                  <div className="bg-black/35 rounded-full h-2 overflow-hidden border border-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        totalPct >= 100
                          ? "bg-gradient-to-r from-emerald-400 to-teal-300"
                          : "bg-gradient-to-r from-[#D4AF37] via-[#F6DC93] to-emerald-400"
                      }`}
                      style={{ width: `${Math.max(totalPct > 0 ? 3 : 0, Math.min(100, totalPct))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-medium text-amber-100/75 mt-1.5">
                    <span>{getCompletedModulesCount()} completed</span>
                    <span>{getTotalModulesCount()} core modules</span>
                  </div>
                </div>
              </div>

              {/* Modules Syllabus List */}
              <div
                className={`rounded-3xl border-[2px] p-4 shadow-sm ${
                  isLight
                    ? "bg-[#FAF5EA] border-[#8B6D46]/45"
                    : "bg-[#0D1322]/95 border-[#E2BA62]/35"
                }`}
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <h2
                    className={`font-classical text-base font-bold flex items-center gap-2 ${
                      isLight ? "text-[#2B1D0E]" : "text-[#FFFDF8]"
                    }`}
                  >
                    <Layers
                      className={`w-4 h-4 ${
                        isLight ? "text-[#78350F]" : "text-[#F6DC93]"
                      }`}
                    />
                    <span>Course Syllabus</span>
                  </h2>
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                      isLight
                        ? "bg-[#FFFDF9] border-[#8B6D46]/40 text-[#5C3A0E]"
                        : "bg-[#141A2E] border-[#E2BA62]/35 text-[#F6DC93]"
                    }`}
                  >
                    {getCompletedModulesCount()}/{getTotalModulesCount()} Core
                  </span>
                </div>

                <div className="space-y-2 max-h-[calc(100vh-360px)] overflow-y-auto pr-1">
                  {program.modules?.map((module, index) => {
                    const status = getModuleStatus(module.id);
                    const cardClass = getModuleCardClass(module);
                    const isExpanded = expandedModules[module.id];
                    const isCompleted = status === "completed";
                    const moduleProgress = getModuleProgress(module);
                    const isVault =
                      module.is_personal || String(module.id).startsWith("vault-");

                    return (
                      <div key={module.id}>
                        <button
                          type="button"
                          onClick={() => handleModuleClick(module)}
                          className={`w-full text-left p-3 rounded-2xl transition-all ${cardClass} ${
                            status === "locked" ? "cursor-not-allowed" : "cursor-pointer"
                          }`}
                          disabled={status === "locked"}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className="flex-shrink-0">
                                {getModuleIcon(module)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                                  {isVault && (
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${
                                        isLight
                                          ? "bg-amber-100 text-amber-900 border-amber-300"
                                          : "bg-[#2C200C] text-[#F6DC93] border-[#E2BA62]/50"
                                      }`}
                                    >
                                      Personal Quiz • {String(module.difficulty || "adaptive").toUpperCase()}
                                    </span>
                                  )}
                                  {isCompleted && module.best_score !== null && module.best_score !== undefined && (
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                        isLight
                                          ? "bg-emerald-100 text-emerald-800"
                                          : "bg-emerald-500/20 text-emerald-300"
                                      }`}
                                    >
                                      {module.best_score}%
                                    </span>
                                  )}
                                </div>
                                <p
                                  className={`font-semibold text-sm truncate ${
                                    isCompleted
                                      ? isLight
                                        ? "text-emerald-800"
                                        : "text-emerald-300"
                                      : status === "locked"
                                        ? isLight
                                          ? "text-stone-400"
                                          : "text-slate-500"
                                        : isLight
                                          ? "text-slate-900"
                                          : "text-[#FFFDF8]"
                                  }`}
                                >
                                  {isVault ? module.title : `${index + 1}. ${module.title}`}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span
                                    className={`text-[10.5px] font-medium ${
                                      isLight ? "text-stone-600" : "text-[#A8A090]"
                                    }`}
                                  >
                                    {module.content?.length || 0}{" "}
                                    {(module.content?.length || 0) === 1 ? "item" : "items"}
                                  </span>
                                  <span className="text-[10px] opacity-40">•</span>
                                  <span
                                    className={`text-[10.5px] font-semibold ${
                                      isLight ? "text-stone-600" : "text-[#C6BFAF]"
                                    }`}
                                  >
                                    {moduleProgress}% complete
                                  </span>
                                  {isCompleted && (
                                    <span
                                      className={`text-[10.5px] font-bold flex items-center gap-0.5 ${
                                        isLight ? "text-emerald-700" : "text-emerald-400"
                                      }`}
                                    >
                                      <CheckCircle className="w-3 h-3" />
                                      Done
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div
                              onClick={(e) => {
                                if (status !== "locked") {
                                  e.stopPropagation();
                                  toggleModuleExpand(module.id);
                                }
                              }}
                              className="flex items-center flex-shrink-0 p-1 rounded-lg hover:bg-black/5"
                            >
                              {isExpanded ? (
                                <ChevronUp
                                  className={`w-4 h-4 ${
                                    isLight ? "text-stone-500" : "text-slate-400"
                                  }`}
                                />
                              ) : (
                                <ChevronDown
                                  className={`w-4 h-4 ${
                                    isLight ? "text-stone-500" : "text-slate-400"
                                  }`}
                                />
                              )}
                            </div>
                          </div>
                        </button>

                        {/* Expanded Content Items */}
                        {isExpanded && module.content && module.content.length > 0 && (
                          <div className="ml-3.5 pl-2.5 mt-1.5 space-y-1.5 border-l-2 border-amber-700/20">
                            {module.content.map((content) => {
                              const isContentSelected =
                                getContentKey(selectedContent) === getContentKey(content);
                              const isContentCompleted =
                                contentProgress[getContentKey(content)];
                              return (
                                <button
                                  type="button"
                                  key={getContentKey(content)}
                                  onClick={() => handleContentClick(content)}
                                  className={`w-full text-left p-2.5 rounded-xl transition-all text-xs cursor-pointer border ${
                                    isContentSelected
                                      ? isLight
                                        ? "bg-[#78350F] border-[#5E280A] text-amber-50 shadow-xs"
                                        : "bg-[#241B0E] border-[#F6DC93] text-[#FFFDF8]"
                                      : isLight
                                        ? "bg-[#FFFDF9] border-[#D8C7A8] hover:border-[#8B6D46] text-slate-800"
                                        : "bg-[#111629] border-white/10 hover:border-[#E2BA62]/50 text-[#DDD5C5]"
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <div className="flex-shrink-0">
                                      {isContentCompleted ? (
                                        <CheckCircle
                                          className={`w-3.5 h-3.5 ${
                                            isContentSelected && isLight
                                              ? "text-emerald-300"
                                              : "text-emerald-500"
                                          }`}
                                        />
                                      ) : (
                                        <div
                                          className={`w-3.5 h-3.5 rounded-full border-2 ${
                                            isContentSelected
                                              ? "border-amber-200"
                                              : isLight
                                                ? "border-stone-400"
                                                : "border-slate-500"
                                          }`}
                                        />
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="font-semibold truncate">
                                        {content.title}
                                      </p>
                                      <span
                                        className={`text-[10px] capitalize ${
                                          isContentSelected
                                            ? isLight
                                              ? "text-amber-200"
                                              : "text-[#F6DC93]"
                                            : isLight
                                              ? "text-stone-500"
                                              : "text-[#A8A090]"
                                        }`}
                                      >
                                        {content.is_personal
                                          ? "Personal Vault Quiz"
                                          : content.type === "written_lesson"
                                            ? "Written Lesson"
                                            : content.type}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Section - Active Lesson / Assessment Stage */}
            <div className="flex-1 w-full min-w-0">
              <div
                className={`rounded-3xl border-[2px] p-5 sm:p-7 shadow-sm ${
                  isLight
                    ? "bg-[#FFFDF9] border-[#8B6D46]/45"
                    : "bg-[#0D1322]/95 border-[#E2BA62]/40"
                }`}
              >
                {selectedModule && selectedContent ? (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border inline-flex items-center gap-1.5 ${
                              isSelectedVault
                                ? isLight
                                  ? "bg-amber-100 text-amber-900 border-amber-300"
                                  : "bg-[#2C200C] text-[#F6DC93] border-[#E2BA62]/50"
                                : isLight
                                  ? "bg-[#EFE5D1] text-[#5C3A0E] border-[#8B6D46]/40"
                                  : "bg-[#161D35] text-[#E2BA62] border-[#E2BA62]/40"
                            }`}
                          >
                            {isSelectedVault ? (
                              <>
                                <Target className="w-3.5 h-3.5" />
                                <span>
                                  Personal Challenge •{" "}
                                  {String(selectedModule.difficulty || "Adaptive").toUpperCase()}
                                </span>
                              </>
                            ) : (
                              <span>Syllabus Module</span>
                            )}
                          </span>

                          {getModuleStatus(selectedModule.id) === "completed" && (
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 border ${
                                isLight
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                              }`}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              Completed
                            </span>
                          )}
                          {(getModuleStatus(selectedModule.id) === "active" ||
                            (isSelectedVault &&
                              getModuleStatus(selectedModule.id) === "available")) && (
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 border ${
                                isLight
                                  ? "bg-sky-50 text-sky-800 border-sky-200"
                                  : "bg-sky-500/15 text-sky-300 border-sky-400/40"
                              }`}
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              {isSelectedVault ? "Assigned Assessment" : "In Progress"}
                            </span>
                          )}
                        </div>

                        <h2
                          className={`font-classical text-2xl sm:text-3xl font-bold tracking-tight ${
                            isLight ? "text-slate-900" : "text-[#FFFDF8]"
                          }`}
                        >
                          {selectedModule.title}
                        </h2>

                        {selectedModule.description && (
                          <p
                            className={`text-sm max-w-3xl ${
                              isLight ? "text-stone-600" : "text-[#C6BFAF]"
                            }`}
                          >
                            {selectedModule.description}
                          </p>
                        )}

                        <div
                          className={`flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold ${
                            isLight ? "text-stone-600" : "text-[#C6BFAF]"
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <Clock
                              className={`w-4 h-4 ${
                                isLight ? "text-[#78350F]" : "text-[#F6DC93]"
                              }`}
                            />
                            {selectedModule.content?.length || 0} content{" "}
                            {(selectedModule.content?.length || 0) === 1 ? "item" : "items"}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Award
                              className={`w-4 h-4 ${
                                isLight ? "text-[#78350F]" : "text-[#F6DC93]"
                              }`}
                            />
                            {getModuleProgress(selectedModule)}% complete
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Content Item Switcher Pills */}
                    <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1">
                      {selectedModule.content.map((content) => {
                        const isItemSelected =
                          getContentKey(selectedContent) === getContentKey(content);
                        return (
                          <button
                            type="button"
                            key={getContentKey(content)}
                            onClick={() => handleContentClick(content)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer border ${
                              isItemSelected
                                ? isLight
                                  ? "bg-[#78350F] border-[#5E280A] text-amber-50 shadow-xs"
                                  : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] border-[#FEF3C7] text-[#100C06]"
                                : isLight
                                  ? "bg-[#FAF5EA] border-[#D8C7A8] text-[#3D2812] hover:border-[#8B6D46]"
                                  : "bg-[#141A2E] border-white/15 text-[#DCD4C4] hover:border-[#E2BA62]/55"
                            }`}
                          >
                            <div className="flex-shrink-0">
                              {contentProgress[getContentKey(content)] ? (
                                <CheckCircle className="w-3.5 h-3.5" />
                              ) : (
                                <div className="w-3.5 h-3.5 rounded-full border-2 border-current" />
                              )}
                            </div>
                            <span className="truncate max-w-[200px]">{content.title}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Item Status Pill */}
                    <div className="flex items-center gap-2.5 mb-4">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border ${
                          isLight
                            ? "bg-[#FAF5EA] border-[#D8C7A8] text-[#5C3A0E]"
                            : "bg-[#141A2E] border-[#E2BA62]/30 text-[#F6DC93]"
                        }`}
                      >
                        {selectedContent.is_personal
                          ? "Personal Vault Assessment"
                          : selectedContent.type === "written_lesson"
                            ? "Written Lesson"
                            : selectedContent.type}
                      </span>
                      {contentProgress[getContentKey(selectedContent)] && (
                        <span
                          className={`text-xs font-bold flex items-center gap-1 ${
                            isLight ? "text-emerald-700" : "text-emerald-400"
                          }`}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Completed
                        </span>
                      )}
                    </div>

                    <div className="w-full block">
                      {renderContentByType(selectedContent)}
                    </div>
                  </>
                ) : selectedModule ? (
                  <>
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${
                              isLight
                                ? "bg-[#EFE5D1] text-[#5C3A0E] border-[#8B6D46]/40"
                                : "bg-[#161D35] text-[#E2BA62] border-[#E2BA62]/40"
                            }`}
                          >
                            Syllabus Module
                          </span>
                          {getModuleStatus(selectedModule.id) === "completed" && (
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border ${
                                isLight
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                              }`}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              Completed
                            </span>
                          )}
                          {getModuleStatus(selectedModule.id) === "active" && (
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border ${
                                isLight
                                  ? "bg-sky-50 text-sky-800 border-sky-200"
                                  : "bg-sky-500/15 text-sky-300 border-sky-400/40"
                              }`}
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              In Progress
                            </span>
                          )}
                        </div>
                        <h2
                          className={`font-classical text-2xl sm:text-3xl font-bold ${
                            isLight ? "text-slate-900" : "text-[#FFFDF8]"
                          }`}
                        >
                          {selectedModule.title}
                        </h2>
                        <div
                          className={`flex items-center gap-4 mt-2 text-xs font-semibold ${
                            isLight ? "text-stone-600" : "text-[#C6BFAF]"
                          }`}
                        >
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            0 content items
                          </span>
                          <span className="flex items-center gap-1">
                            <Award className="w-4 h-4" />
                            {getModuleProgress(selectedModule)}% complete
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`text-center py-12 rounded-2xl border ${
                        isLight
                          ? "bg-[#FAF5EA] border-[#D8C7A8]"
                          : "bg-[#111629] border-white/10"
                      }`}
                    >
                      <BookOpen
                        className={`w-14 h-14 mx-auto mb-3 ${
                          isLight ? "text-amber-800/50" : "text-[#E2BA62]/60"
                        }`}
                      />
                      <h3
                        className={`font-classical text-lg font-bold mb-1 ${
                          isLight ? "text-slate-900" : "text-[#FFFDF8]"
                        }`}
                      >
                        Self-Directed Module Checkpoint
                      </h3>
                      <p
                        className={`text-sm mb-6 max-w-md mx-auto ${
                          isLight ? "text-stone-600" : "text-[#C6BFAF]"
                        }`}
                      >
                        Review this milestone and mark the module as complete to unlock the next section.
                      </p>
                      {getModuleStatus(selectedModule.id) !== "completed" && (
                        <button
                          type="button"
                          onClick={handleEmptyModuleComplete}
                          disabled={isSubmitting}
                          className={`px-6 py-3 rounded-xl font-extrabold text-sm inline-flex items-center gap-2 mx-auto cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed ${
                            isLight
                              ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                              : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
                          }`}
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>{isSubmitting ? "Completing..." : "Complete Module"}</span>
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center py-20">
                    <div className="text-center">
                      <BookOpen
                        className={`w-14 h-14 mx-auto ${
                          isLight ? "text-amber-800/45" : "text-[#E2BA62]/50"
                        }`}
                      />
                      <h3
                        className={`font-classical text-xl font-bold mt-4 ${
                          isLight ? "text-slate-900" : "text-[#FFFDF8]"
                        }`}
                      >
                        Select a Module
                      </h3>
                      <p
                        className={`mt-2 text-sm ${
                          isLight ? "text-stone-600" : "text-[#C6BFAF]"
                        }`}
                      >
                        Choose a module from the syllabus on the left to continue learning.
                      </p>
                    </div>
                  </div>
                )}

                {/* LEARNING MILESTONES SECTION */}
                {programMilestones?.program_completed && (
                  <div
                    className={`mt-10 pt-8 border-t ${
                      isLight ? "border-[#D8C7A8]" : "border-[#E2BA62]/25"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-5">
                      <Zap
                        className={`w-5 h-5 ${
                          isLight ? "text-[#78350F]" : "text-[#F6DC93]"
                        }`}
                      />
                      <h3
                        className={`font-classical text-xl font-bold ${
                          isLight ? "text-slate-900" : "text-[#FFFDF8]"
                        }`}
                      >
                        Learning Milestones
                      </h3>
                    </div>

                    <div className="space-y-4">
                      {/* Retention Quiz Milestone */}
                      {programMilestones.retention_quiz && (
                        <div
                          className={`rounded-2xl p-5 border ${
                            isLight
                              ? "bg-[#FAF5EA] border-[#D8C7A8]"
                              : "bg-[#111629] border-white/15"
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                              <h4
                                className={`text-base font-bold ${
                                  isLight ? "text-slate-900" : "text-[#FFFDF8]"
                                }`}
                              >
                                {programMilestones.retention_quiz.title ||
                                  "Retention Quiz"}
                              </h4>
                              <p
                                className={`text-xs mt-0.5 ${
                                  isLight ? "text-stone-600" : "text-[#A8A090]"
                                }`}
                              >
                                {programMilestones.retention_quiz.required_days} days
                                after program completion
                              </p>
                            </div>
                            <div>
                              {programMilestones.retention_quiz.is_completed ? (
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border ${
                                      isLight
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                                    }`}
                                  >
                                    <CheckCircle className="w-4 h-4" />
                                    Completed
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigate(
                                        `/retention-quiz/${programMilestones.retention_quiz.id}/result?user_id=${userId}`
                                      )
                                    }
                                    className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                                      isLight
                                        ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                                        : "bg-[#F6DC93] hover:bg-[#e5c97a] text-[#100C06]"
                                    }`}
                                  >
                                    View Result
                                  </button>
                                </div>
                              ) : programMilestones.retention_quiz.can_reattempt ? (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigate(
                                        `/retention-quiz/${programMilestones.retention_quiz.id}?user_id=${userId}`
                                      )
                                    }
                                    className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                                      isLight
                                        ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                                        : "bg-[#F6DC93] text-[#100C06]"
                                    }`}
                                  >
                                    Reattempt Quiz
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigate(
                                        `/retention-quiz/${programMilestones.retention_quiz.id}/result?user_id=${userId}`
                                      )
                                    }
                                    className={`inline-flex items-center justify-center rounded-xl border px-4 py-2 text-xs font-bold transition cursor-pointer ${
                                      isLight
                                        ? "border-[#78350F] text-[#78350F] hover:bg-amber-50"
                                        : "border-[#E2BA62] text-[#F6DC93] hover:bg-white/5"
                                    }`}
                                  >
                                    View Result
                                  </button>
                                </div>
                              ) : programMilestones.retention_quiz.is_unlocked ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigate(
                                      `/retention-quiz/${programMilestones.retention_quiz.id}?user_id=${userId}`
                                    )
                                  }
                                  className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                                    isLight
                                      ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                                      : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
                                  }`}
                                >
                                  Start Retention Quiz
                                </button>
                              ) : (
                                <span
                                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border ${
                                    isLight
                                      ? "bg-[#FFFDF9] border-[#D8C7A8] text-stone-600"
                                      : "bg-[#0B0F1C] border-white/15 text-[#A8A090]"
                                  }`}
                                >
                                  <Lock className="w-4 h-4" />
                                  Unlocks in{" "}
                                  {programMilestones.retention_quiz.days_remaining} days
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Application Checks Milestones */}
                      {programMilestones.application_checks &&
                        programMilestones.application_checks.map((check) => {
                          const statusLower = (check.status || "").toLowerCase();
                          return (
                            <div
                              key={check.id}
                              className={`rounded-2xl p-5 border ${
                                isLight
                                  ? "bg-[#FAF5EA] border-[#D8C7A8]"
                                  : "bg-[#111629] border-white/15"
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                  <h4
                                    className={`text-base font-bold ${
                                      isLight ? "text-slate-900" : "text-[#FFFDF8]"
                                    }`}
                                  >
                                    {check.title ||
                                      `Application Check ${check.check_number}`}
                                  </h4>
                                  <p
                                    className={`text-xs mt-0.5 ${
                                      isLight ? "text-stone-600" : "text-[#A8A090]"
                                    }`}
                                  >
                                    {check.required_days} days after program completion
                                  </p>
                                </div>
                                <div>
                                  {statusLower === "completed" ||
                                  statusLower === "approved" ? (
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border ${
                                          isLight
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                                        }`}
                                      >
                                        <CheckCircle className="w-4 h-4" />
                                        {check.status}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          navigate(
                                            `/learner/application-check/${check.id}/result?user_id=${userId}`
                                          )
                                        }
                                        className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                                          isLight
                                            ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                                            : "bg-[#F6DC93] text-[#100C06]"
                                        }`}
                                      >
                                        View Result
                                      </button>
                                    </div>
                                  ) : statusLower === "rejected" ? (
                                    <div className="flex flex-col items-end gap-2">
                                      <span className="inline-flex items-center gap-1.5 text-rose-600 text-xs font-bold bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200">
                                        <XCircle className="w-4 h-4" />
                                        Rejected
                                      </span>
                                      {check.review_comment && (
                                        <div className="max-w-md bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
                                          <p className="text-xs font-bold text-rose-700 mb-1">
                                            Admin Feedback
                                          </p>
                                          <p className="text-sm text-rose-600">
                                            {check.review_comment}
                                          </p>
                                        </div>
                                      )}
                                      <div className="flex gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            navigate(
                                              `/application-check/${check.id}/result?user_id=${userId}`
                                            )
                                          }
                                          className="inline-flex items-center justify-center rounded-xl border border-[#78350F] px-4 py-2 text-xs font-bold text-[#78350F] hover:bg-amber-50 transition"
                                        >
                                          View Result
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            navigate(`/application-check/${check.id}`)
                                          }
                                          className="inline-flex items-center justify-center rounded-xl bg-[#78350F] px-4 py-2 text-xs font-bold text-amber-100 hover:bg-[#5E280A] transition"
                                        >
                                          Reattempt Application Check
                                        </button>
                                      </div>
                                    </div>
                                  ) : statusLower === "pending review" ||
                                    statusLower === "pending" ? (
                                    <span
                                      className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border ${
                                        isLight
                                          ? "bg-amber-50 text-amber-800 border-amber-300"
                                          : "bg-amber-500/15 text-amber-300 border-amber-400/40"
                                      }`}
                                    >
                                      <Hourglass className="w-4 h-4" />
                                      Pending Review
                                    </span>
                                  ) : check.is_unlocked ||
                                    statusLower === "available" ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        navigate(`/application-check/${check.id}`)
                                      }
                                      className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                                        isLight
                                          ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                                          : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
                                      }`}
                                    >
                                      Start {check.title}
                                    </button>
                                  ) : (
                                    <span
                                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border ${
                                        isLight
                                          ? "bg-[#FFFDF9] border-[#D8C7A8] text-stone-600"
                                          : "bg-[#0B0F1C] border-white/15 text-[#A8A090]"
                                      }`}
                                    >
                                      <Lock className="w-4 h-4" />
                                      Unlocks in {check.days_remaining} days
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* Certificate Credential Strip */}
                <div
                  className={`mt-8 border-t pt-6 ${
                    isLight ? "border-[#D8C7A8]" : "border-[#E2BA62]/25"
                  }`}
                >
                  <div
                    className={`rounded-2xl border p-5 ${
                      certificateUnlocked
                        ? isLight
                          ? "border-emerald-300 bg-emerald-50/85"
                          : "border-emerald-500/45 bg-emerald-950/35"
                        : isLight
                          ? "border-[#D8C7A8] bg-[#FAF5EA]"
                          : "border-[#E2BA62]/25 bg-[#111629]"
                    }`}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                            certificateUnlocked
                              ? isLight
                                ? "bg-emerald-100 border-emerald-300 text-emerald-700"
                                : "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                              : isLight
                                ? "bg-[#EFE5D1] border-[#8B6D46]/40 text-[#78350F]"
                                : "bg-[#1A2038] border-[#E2BA62]/40 text-[#F6DC93]"
                          }`}
                        >
                          {certificateUnlocked ? (
                            <Award className="h-5 w-5" />
                          ) : (
                            <Lock className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <h3
                            className={`font-classical text-base font-bold ${
                              isLight ? "text-slate-900" : "text-[#FFFDF8]"
                            }`}
                          >
                            {certificateUnlocked
                              ? "Certificate Unlocked"
                              : "Certificate Locked"}
                          </h3>
                          <p
                            className={`mt-1 text-sm ${
                              isLight ? "text-stone-600" : "text-[#C6BFAF]"
                            }`}
                          >
                            {certificateUnlocked
                              ? "Your program, retention, and application requirements are complete."
                              : "Complete the Program, Retention, and all Application Checks to unlock your certificate."}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!certificateUnlocked}
                        onClick={() => {
                          const certificateId =
                            programMilestones?.certificate?.id ||
                            progress?.certificate_id;
                          if (certificateId) {
                            navigate(`/learner/certificate/${certificateId}`);
                          }
                        }}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                          certificateUnlocked
                            ? isLight
                              ? "bg-[#78350F] text-amber-100 hover:bg-[#5E280A] cursor-pointer"
                              : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06] cursor-pointer"
                            : isLight
                              ? "cursor-not-allowed bg-[#E7DEC9] text-stone-500 border border-[#D4C4A5]"
                              : "cursor-not-allowed bg-[#181F36] text-slate-500 border border-white/10"
                        }`}
                      >
                        <Award className="h-4 w-4" />
                        <span>View Certificate</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default OpenProgram;
