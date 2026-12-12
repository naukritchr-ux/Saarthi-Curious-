import { useState, useEffect } from "react";
import api from "../../../utils/axios";
import {
  ClipboardCheck,
  CheckCircle,
  X,
  XCircle,
  Trophy,
  Lightbulb,
  Clock,
  HelpCircle,
  Star,
  Target,
} from "lucide-react";

const QuizContent = ({
  content,
  userId,
  handleContentComplete,
  isCompleted,
  isSubmitting,
  isLight = true,
}) => {
  const [quizAnswers, setQuizAnswers] = useState({});
  const [validationShown, setValidationShown] = useState(false);
  const [hasMarkedComplete, setHasMarkedComplete] = useState(false);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [quizResult, setQuizResult] = useState(null);
  const [isResultOpen, setIsResultOpen] = useState(false);
  const [isLoadingResult, setIsLoadingResult] = useState(false);

  const isPersonalVault = Boolean(
    content?.is_personal ||
      content?.vault_quiz_id ||
      String(content?.id || "").startsWith("vault-")
  );
  const vaultQuizId =
    content?.vault_quiz_id ||
    (String(content?.id || "").startsWith("vault-")
      ? String(content.id).replace(/^vault-/, "")
      : null);

  useEffect(() => {
    if (isCompleted && hasMarkedComplete) {
      setHasMarkedComplete(false);
    }
  }, [isCompleted, hasMarkedComplete]);

  const handleViewResult = async () => {
    if (isPersonalVault) {
      if (quizResult) {
        setIsResultOpen(true);
        return;
      }
      if (content?.best_score !== null && content?.best_score !== undefined) {
        const passMark = Number(content?.passing_percentage || 75);
        setQuizResult({
          score: content.best_score,
          percentage: content.best_score,
          total_questions: content.questions?.length || 0,
          passed: Number(content.best_score) >= passMark,
          question_results: [],
        });
        setIsResultOpen(true);
      }
      return;
    }

    try {
      setIsLoadingResult(true);
      const response = await api.get(
        `/learner/quiz-attempt/${userId}/${content.id}/latest`
      );
      setQuizResult(response.data);
      setIsResultOpen(true);
    } catch (error) {
      console.error("Failed to load quiz result:", error);
      alert("Unable to load quiz result.");
    } finally {
      setIsLoadingResult(false);
    }
  };

  useEffect(() => {
    const loadLatestQuizAttempt = async () => {
      if (!userId || !content?.id) return;

      if (isPersonalVault) {
        if (content?.best_score !== null && content?.best_score !== undefined) {
          const passMark = Number(content?.passing_percentage || 75);
          setQuizResult({
            score: content.best_score,
            percentage: content.best_score,
            total_questions: content.questions?.length || 0,
            passed: Number(content.best_score) >= passMark,
            question_results: [],
          });
        } else {
          setQuizResult(null);
        }
        return;
      }

      try {
        const response = await api.get(
          `/learner/quiz-attempt/${userId}/${content.id}/latest`
        );
        if (response.data) {
          setQuizResult(response.data);
          if (response.data.passed && !isCompleted) {
            await handleContentComplete(content.id, "quiz");
          }
        }
      } catch (error) {
        if (error.response?.status !== 404) {
          console.error("Failed to load latest quiz attempt:", error);
        }
      }
    };

    loadLatestQuizAttempt();
  }, [userId, content?.id, isPersonalVault]);

  const handleQuizSubmit = async () => {
    if (isSubmitting || hasMarkedComplete || isCompleted) return;

    const mandatoryQuestions =
      content.questions?.filter((q) => q.is_required !== false) || [];
    const answeredMandatory = mandatoryQuestions.filter(
      (q) => quizAnswers[q.id] !== undefined
    );

    if (answeredMandatory.length < mandatoryQuestions.length) {
      if (!validationShown) {
        setValidationShown(true);
        alert("Please answer all mandatory questions before submitting.");
      }
      return;
    }

    try {
      setHasMarkedComplete(true);

      if (isPersonalVault && vaultQuizId) {
        const answersMap = {};
        Object.entries(quizAnswers).forEach(([qId, val]) => {
          answersMap[String(qId)] = Number(val);
        });
        const response = await api.post(`/api/vault/quizzes/${vaultQuizId}/submit`, {
          answers: answersMap,
        });
        const d = response.data || {};
        const normalizedResult = {
          score: d.score,
          percentage: d.score,
          total_questions: d.total ?? content.questions?.length ?? 0,
          passed: Boolean(d.passed),
          question_results: (d.breakdown || []).map((b) => {
            const qObj = content.questions?.find(
              (qq) => String(qq.id) === String(b.id)
            );
            const opts = qObj?.options || [];
            const getOptLabel = (idx) => {
              if (idx === null || idx === undefined || opts[idx] === undefined) {
                return "Not answered";
              }
              const raw = opts[idx];
              return typeof raw === "string" ? raw : raw?.text || String(raw);
            };
            return {
              question_id: b.id,
              question: b.question,
              selected_answer: getOptLabel(b.selectedIndex),
              correct_answer: getOptLabel(b.correctIndex),
              is_correct: Boolean(b.is_correct),
              explanation: b.explanation || "",
            };
          }),
        };
        setQuizResult(normalizedResult);
        setIsResultOpen(true);
        if (normalizedResult.passed) {
          await handleContentComplete(content.id, "quiz");
        }
        setIsQuizOpen(false);
        setHasMarkedComplete(false);
        return;
      }

      const answersArray = Object.entries(quizAnswers).map(
        ([questionId, answer]) => ({
          question_id: parseInt(questionId, 10),
          selected_option: answer,
        })
      );

      const response = await api.post("/learner/quiz-attempt", {
        user_id: userId,
        quiz_id: content.id,
        answers: answersArray,
        attempt_number: 1,
      });

      setQuizResult(response.data);
      setIsResultOpen(true);

      if (response.data.passed) {
        await handleContentComplete(content.id, "quiz");
      }

      setIsQuizOpen(false);
      setHasMarkedComplete(false);
    } catch (error) {
      console.error("Failed to submit quiz:", error);
      setHasMarkedComplete(false);
      alert(
        error.response?.data?.detail ||
          "Failed to submit quiz. Please try again."
      );
    }
  };

  const correctCountDisplay =
    quizResult?.question_results?.length > 0
      ? `${quizResult.question_results.filter((q) => q.is_correct).length}/${
          quizResult.total_questions
        }`
      : `${quizResult?.percentage ?? 0}%`;

  return (
    <>
      {/* Quiz Card */}
      <div
        className={`rounded-2xl p-6 border-[2px] transition-all ${
          isLight
            ? "bg-gradient-to-br from-[#FAF5EA] via-[#F6EFE0] to-[#EFE4CD] border-[#8B6D46]/45 shadow-xs"
            : "bg-gradient-to-br from-[#161C33] via-[#111629] to-[#0B0F1C] border-[#E2BA62]/45"
        }`}
      >
        <div className="flex items-start gap-4">
          <div
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
              isLight
                ? "bg-[#78350F] border-[#5E280A] text-[#F6DC93]"
                : "bg-[#221A0E] border-[#E2BA62]/55 text-[#F6DC93]"
            }`}
          >
            {isPersonalVault ? (
              <Target className="w-5 h-5" />
            ) : (
              <ClipboardCheck className="w-5 h-5" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                className={`font-classical text-lg font-bold ${
                  isLight ? "text-slate-900" : "text-[#FFFDF8]"
                }`}
              >
                {isPersonalVault ? content.title || "Personal Vault Assessment" : "Knowledge Check Quiz"}
              </h3>
              {isPersonalVault && content?.difficulty && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                    isLight
                      ? "bg-amber-100 text-amber-900 border-amber-300"
                      : "bg-[#2C200C] text-[#F6DC93] border-[#E2BA62]/50"
                  }`}
                >
                  {String(content.difficulty).toUpperCase()} TIER
                </span>
              )}
              {quizResult?.percentage !== undefined && quizResult?.percentage !== null && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border ${
                    quizResult.passed
                      ? isLight
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                      : isLight
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-rose-500/15 text-rose-300 border-rose-500/40"
                  }`}
                >
                  Score: {quizResult.percentage}%
                </span>
              )}
            </div>

            <p
              className={`mt-1.5 text-sm leading-relaxed ${
                isLight ? "text-stone-600" : "text-[#C6BFAF]"
              }`}
            >
              {content.description ||
                "Test your knowledge with this assessment. Answer all questions to proceed."}
            </p>

            {/* Telemetry Meta Pills */}
            <div className="flex flex-wrap items-center gap-2.5 mt-3.5 text-xs font-bold">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                  isLight
                    ? "bg-[#FFFDF9] border-[#D8C7A8] text-[#5C3A0E]"
                    : "bg-[#0D1221] border-white/15 text-[#DDD5C5]"
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                {content.duration || "10 min"}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                  isLight
                    ? "bg-[#FFFDF9] border-[#D8C7A8] text-[#5C3A0E]"
                    : "bg-[#0D1221] border-white/15 text-[#DDD5C5]"
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                {content.questions?.length || 5} questions
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                  isLight
                    ? "bg-[#FFFDF9] border-[#D8C7A8] text-[#5C3A0E]"
                    : "bg-[#0D1221] border-white/15 text-[#DDD5C5]"
                }`}
              >
                <Star className="w-3.5 h-3.5 text-amber-500" />
                {content.points || 20} points
              </span>
              {content.passing_percentage && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                    isLight
                      ? "bg-[#FFFDF9] border-[#D8C7A8] text-[#5C3A0E]"
                      : "bg-[#0D1221] border-white/15 text-[#DDD5C5]"
                  }`}
                >
                  <Target className="w-3.5 h-3.5 text-emerald-600" />
                  Pass: {content.passing_percentage}%
                </span>
              )}
            </div>

            {!isCompleted && !quizResult && (
              <button
                type="button"
                onClick={() => {
                  setQuizAnswers({});
                  setValidationShown(false);
                  setHasMarkedComplete(false);
                  setIsQuizOpen(true);
                }}
                className={`mt-5 px-6 py-2.5 rounded-xl font-extrabold text-sm transition cursor-pointer shadow-xs ${
                  isLight
                    ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                    : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
                }`}
              >
                Start Quiz
              </button>
            )}

            {!isCompleted && quizResult && !quizResult.passed && (
              <div className="mt-5">
                <div className="flex items-center gap-2 text-rose-600 text-sm font-bold">
                  <XCircle className="w-4 h-4" />
                  <span>Quiz Attempted — Not Passed ({quizResult.percentage}%)</span>
                </div>

                <div className="flex flex-wrap gap-3 mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setQuizAnswers({});
                      setValidationShown(false);
                      setIsQuizOpen(true);
                    }}
                    className={`px-5 py-2 rounded-xl text-sm font-extrabold transition cursor-pointer ${
                      isLight
                        ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                        : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
                    }`}
                  >
                    Retake Quiz
                  </button>

                  <button
                    type="button"
                    onClick={handleViewResult}
                    disabled={isLoadingResult}
                    className={`px-5 py-2 rounded-xl text-sm font-bold border transition cursor-pointer ${
                      isLight
                        ? "bg-[#FFFDF9] border-[#8B6D46]/50 text-[#5C3A0E] hover:bg-[#F3E9D4]"
                        : "bg-[#141A2E] border-white/15 text-[#F7F2E7] hover:border-[#E2BA62]"
                    }`}
                  >
                    {isLoadingResult ? "Loading..." : "View Result"}
                  </button>
                </div>
              </div>
            )}

            {isCompleted && (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 text-sm font-bold px-3.5 py-2 rounded-xl border ${
                    isLight
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                  }`}
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Quiz Completed</span>
                </span>

                <button
                  type="button"
                  onClick={handleViewResult}
                  disabled={isLoadingResult}
                  className={`px-5 py-2 rounded-xl text-sm font-extrabold transition cursor-pointer ${
                    isLight
                      ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                      : "bg-[#F6DC93] hover:bg-[#e7c976] text-[#100C06]"
                  }`}
                >
                  {isLoadingResult ? "Loading Result..." : "View Result"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quiz Questions Modal */}
      {isQuizOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div
            className={`rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 border-2 shadow-2xl ${
              isLight
                ? "bg-[#FFFDF9] border-[#8B6D46] text-slate-900"
                : "bg-[#0D1322] border-[#E2BA62]/55 text-[#FFFDF8]"
            }`}
          >
            <div
              className={`flex justify-between items-start mb-5 sticky top-0 pb-4 border-b z-10 ${
                isLight
                  ? "bg-[#FFFDF9] border-[#D8C7A8]"
                  : "bg-[#0D1322] border-white/10"
              }`}
            >
              <div>
                <h2 className="font-classical text-xl font-bold">
                  {content.title || "Quiz"}
                </h2>
                <p
                  className={`text-sm mt-0.5 ${
                    isLight ? "text-stone-600" : "text-[#C6BFAF]"
                  }`}
                >
                  Answer all questions carefully before submitting
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsQuizOpen(false)}
                className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
                disabled={isSubmitting}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5">
              {content.questions?.map((question, index) => (
                <div
                  key={question.id}
                  className={`rounded-2xl p-4 sm:p-5 border ${
                    isLight
                      ? "bg-[#FAF5EA] border-[#D8C7A8]"
                      : "bg-[#111629] border-white/10"
                  }`}
                >
                  <p className="font-bold text-sm sm:text-base mb-3">
                    {index + 1}. {question.question}{" "}
                    {question.is_required !== false && (
                      <span className="text-rose-500 ml-1">*</span>
                    )}
                  </p>
                  <div className="space-y-2">
                    {question.options?.map((option, optIndex) => {
                      const optText =
                        typeof option === "string"
                          ? option
                          : option?.text ?? String(option ?? "");
                      const optValue = isPersonalVault ? optIndex : optText;
                      const isChecked = quizAnswers[question.id] === optValue;
                      return (
                        <label
                          key={optIndex}
                          className={`flex items-center gap-3 text-sm cursor-pointer p-3 rounded-xl border transition ${
                            isChecked
                              ? isLight
                                ? "bg-amber-50 border-[#78350F] text-[#3D2812] font-semibold"
                                : "bg-[#241B0E] border-[#F6DC93] text-[#FFFDF8] font-semibold"
                              : isLight
                                ? "bg-[#FFFDF9] border-[#E3DAC6] hover:border-[#8B6D46] text-slate-800"
                                : "bg-[#0B0F1C] border-white/10 hover:border-[#E2BA62]/45 text-[#DDD5C5]"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${question.id}`}
                            value={optValue}
                            checked={isChecked}
                            onChange={() => {
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [question.id]: optValue,
                              }));
                              if (validationShown) setValidationShown(false);
                            }}
                            disabled={isCompleted || isSubmitting}
                            className="w-4 h-4 accent-[#78350F]"
                          />
                          <span>{optText}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div
              className={`mt-6 pt-4 border-t sticky bottom-0 ${
                isLight
                  ? "bg-[#FFFDF9] border-[#D8C7A8]"
                  : "bg-[#0D1322] border-white/10"
              }`}
            >
              <button
                type="button"
                onClick={handleQuizSubmit}
                disabled={hasMarkedComplete || isSubmitting || isCompleted}
                className={`w-full px-4 py-3 rounded-xl transition text-sm font-extrabold cursor-pointer ${
                  isLight
                    ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                    : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
                } ${
                  hasMarkedComplete || isSubmitting || isCompleted
                    ? "opacity-50 cursor-not-allowed"
                    : ""
                }`}
              >
                {hasMarkedComplete
                  ? "Submitting..."
                  : isSubmitting
                    ? "Saving..."
                    : isCompleted
                      ? "Completed"
                      : "Submit Quiz"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Result Modal */}
      {isResultOpen && quizResult && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div
            className={`rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 border-2 shadow-2xl ${
              isLight
                ? "bg-[#FFFDF9] border-[#8B6D46] text-slate-900"
                : "bg-[#0D1322] border-[#E2BA62]/55 text-[#FFFDF8]"
            }`}
          >
            <div
              className={`text-center border-b pb-6 ${
                isLight ? "border-[#D8C7A8]" : "border-white/10"
              }`}
            >
              <div className="flex justify-center mb-3">
                {quizResult.passed ? (
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                    <Trophy className="w-8 h-8 text-emerald-600" />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-full bg-rose-100 flex items-center justify-center">
                    <XCircle className="w-8 h-8 text-rose-600" />
                  </div>
                )}
              </div>

              <h2 className="font-classical text-2xl font-bold">Quiz Result</h2>
              <p
                className={`mt-1 text-sm ${
                  isLight ? "text-stone-600" : "text-[#C6BFAF]"
                }`}
              >
                {quizResult.passed
                  ? "Congratulations! You passed this assessment."
                  : "You did not pass this time. Review your feedback below and retry."}
              </p>
            </div>

            {/* Score Summary */}
            <div className="grid grid-cols-3 gap-4 mt-6">
              <div
                className={`rounded-2xl p-4 text-center border ${
                  isLight
                    ? "bg-[#FAF5EA] border-[#D8C7A8]"
                    : "bg-[#111629] border-white/10"
                }`}
              >
                <p
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isLight ? "text-stone-500" : "text-[#A8A090]"
                  }`}
                >
                  Score
                </p>
                <p
                  className={`text-2xl font-extrabold mt-1 ${
                    isLight ? "text-[#78350F]" : "text-[#F6DC93]"
                  }`}
                >
                  {correctCountDisplay}
                </p>
              </div>

              <div
                className={`rounded-2xl p-4 text-center border ${
                  isLight
                    ? "bg-[#FAF5EA] border-[#D8C7A8]"
                    : "bg-[#111629] border-white/10"
                }`}
              >
                <p
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isLight ? "text-stone-500" : "text-[#A8A090]"
                  }`}
                >
                  Percentage
                </p>
                <p
                  className={`text-2xl font-extrabold mt-1 ${
                    isLight ? "text-[#78350F]" : "text-[#F6DC93]"
                  }`}
                >
                  {quizResult.percentage}%
                </p>
              </div>

              <div
                className={`rounded-2xl p-4 text-center border ${
                  isLight
                    ? "bg-[#FAF5EA] border-[#D8C7A8]"
                    : "bg-[#111629] border-white/10"
                }`}
              >
                <p
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isLight ? "text-stone-500" : "text-[#A8A090]"
                  }`}
                >
                  Outcome
                </p>
                <p
                  className={`text-2xl font-extrabold mt-1 ${
                    quizResult.passed ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {quizResult.passed ? "Passed" : "Failed"}
                </p>
              </div>
            </div>

            {quizResult.question_results?.length > 0 && (
              <div className="mt-7">
                <h3 className="font-classical text-lg font-bold mb-4">
                  Question Review
                </h3>
                <div className="space-y-4">
                  {quizResult.question_results.map((result, index) => (
                    <div
                      key={result.question_id}
                      className={`rounded-2xl border p-5 ${
                        result.is_correct
                          ? isLight
                            ? "border-emerald-200 bg-emerald-50/75"
                            : "border-emerald-500/40 bg-emerald-950/30"
                          : isLight
                            ? "border-rose-200 bg-rose-50/75"
                            : "border-rose-500/40 bg-rose-950/30"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {result.is_correct ? (
                          <CheckCircle className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-600 mt-1 flex-shrink-0" />
                        )}

                        <div className="flex-1">
                          <p className="font-bold">
                            {index + 1}. {result.question}
                          </p>
                          <div className="mt-2.5 text-sm">
                            <span className="opacity-70">Your answer: </span>
                            <span
                              className={`font-semibold ${
                                result.is_correct ? "text-emerald-700" : "text-rose-700"
                              }`}
                            >
                              {result.selected_answer || "Not answered"}
                            </span>
                          </div>
                          {!result.is_correct && (
                            <div className="mt-1.5 text-sm">
                              <span className="opacity-70">Correct answer: </span>
                              <span className="font-semibold text-emerald-700">
                                {result.correct_answer}
                              </span>
                            </div>
                          )}
                          {result.explanation && (
                            <div
                              className={`mt-3 rounded-xl p-3 border ${
                                isLight
                                  ? "bg-[#FFFDF9] border-[#D8C7A8]"
                                  : "bg-[#0B0F1C] border-white/10"
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <Lightbulb
                                  className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                                    isLight ? "text-[#78350F]" : "text-[#F6DC93]"
                                  }`}
                                />
                                <div>
                                  <p
                                    className={`text-xs font-extrabold uppercase tracking-wider ${
                                      isLight ? "text-[#78350F]" : "text-[#F6DC93]"
                                    }`}
                                  >
                                    Explanation
                                  </p>
                                  <p className="text-sm mt-0.5 opacity-85">
                                    {result.explanation}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div
              className={`mt-6 pt-4 border-t ${
                isLight ? "border-[#D8C7A8]" : "border-white/10"
              }`}
            >
              <button
                type="button"
                onClick={() => setIsResultOpen(false)}
                className={`w-full px-4 py-3 rounded-xl font-extrabold text-sm cursor-pointer transition ${
                  isLight
                    ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                    : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
                }`}
              >
                Close Result
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default QuizContent;
