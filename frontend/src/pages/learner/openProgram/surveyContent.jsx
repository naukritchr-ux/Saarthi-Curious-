import { useState, useEffect } from "react";
import api from "../../../utils/axios";
import { ClipboardCheck, CheckCircle, X } from "lucide-react";

const SurveyContent = ({
  content,
  userId,
  handleContentComplete,
  isCompleted,
  isSubmitting,
  isLight = true,
}) => {
  const [surveyAnswers, setSurveyAnswers] = useState({});
  const [validationShown, setValidationShown] = useState(false);
  const [hasMarkedComplete, setHasMarkedComplete] = useState(false);
  const [isSurveyOpen, setIsSurveyOpen] = useState(false);

  // Reset hasMarkedComplete when isCompleted changes to true
  useEffect(() => {
    if (isCompleted && hasMarkedComplete) {
      setHasMarkedComplete(false);
    }
  }, [isCompleted, hasMarkedComplete]);

  const handleAnswerChange = (questionId, value) => {
    setSurveyAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
    if (validationShown) setValidationShown(false);
  };

  const handleSurveySubmit = async () => {
    if (isSubmitting || hasMarkedComplete || isCompleted) return;

    const mandatoryQuestions =
      content.questions?.filter((q) => q.is_required !== false) || [];
    const answeredMandatory = mandatoryQuestions.filter(
      (q) => surveyAnswers[q.id] !== undefined && surveyAnswers[q.id] !== "",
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

      const answers = Object.entries(surveyAnswers).map(
        ([questionId, answer]) => ({
          question_id: Number(questionId),
          answer: answer,
        })
      );

      // Save survey responses - this now also marks the survey as complete
      await api.post(`/programs/surveys/${content.id}/submit`, {
        user_id: userId,
        answers,
      });

      // Refresh progress after survey completion
      await handleContentComplete(content.id, "survey");

      setIsSurveyOpen(false);

    } catch (error) {
      console.error("Failed to submit survey:", error);
      setHasMarkedComplete(false);
    }
  };

  return (
    <>
      <div
        className={`rounded-2xl p-6 border-[2px] ${
          isLight
            ? "bg-gradient-to-br from-[#FAF5EA] to-[#EFE4CD] border-[#8B6D46]/45"
            : "bg-gradient-to-br from-[#161C33] to-[#0B0F1C] border-[#E2BA62]/45"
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
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3
              className={`font-classical text-lg font-bold ${
                isLight ? "text-slate-900" : "text-[#FFFDF8]"
              }`}
            >
              Course Survey
            </h3>
            <p
              className={`mt-1 text-sm ${
                isLight ? "text-stone-600" : "text-[#C6BFAF]"
              }`}
            >
              {content.description ||
                "Please complete this survey to help us improve."}
            </p>
            <div
              className={`flex items-center gap-4 mt-2.5 text-xs font-bold ${
                isLight ? "text-[#5C3A0E]" : "text-[#DDD5C5]"
              }`}
            >
              <span>{content.questions?.length || 5} questions</span>
              <span>•</span>
              <span>{content.points || 10} points</span>
            </div>

            {!isCompleted && (
              <button
                onClick={() => setIsSurveyOpen(true)}
                className={`mt-4 px-6 py-2.5 rounded-xl font-extrabold text-sm cursor-pointer transition ${
                  isLight
                    ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                    : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
                }`}
              >
                Start Survey
              </button>
            )}

            {isCompleted && (
              <div
                className={`mt-4 inline-flex items-center gap-2 text-sm font-bold px-3.5 py-2 rounded-xl border ${
                  isLight
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                Survey Completed
              </div>
            )}
          </div>
        </div>
      </div>

      {isSurveyOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div
            className={`rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 border-2 ${
              isLight
                ? "bg-[#FFFDF9] border-[#8B6D46] text-slate-900"
                : "bg-[#0D1322] border-[#E2BA62]/55 text-[#FFFDF8]"
            }`}
          >
            <div
              className={`flex justify-between items-start mb-4 sticky top-0 pb-4 border-b ${
                isLight
                  ? "bg-[#FFFDF9] border-[#D8C7A8]"
                  : "bg-[#0D1322] border-white/10"
              }`}
            >
              <div>
                <h2 className="font-classical text-xl font-bold">
                  {content.title || "Survey"}
                </h2>
                <p
                  className={`text-sm ${
                    isLight ? "text-stone-600" : "text-[#C6BFAF]"
                  }`}
                >
                  Answer all questions to complete the survey
                </p>
              </div>
              <button
                onClick={() => setIsSurveyOpen(false)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
                disabled={isSubmitting}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-5 mt-4">
              {content.questions?.map((question, index) => (
                <div
                  key={question.id}
                  className={`rounded-2xl p-4 border ${
                    isLight
                      ? "bg-[#FAF5EA] border-[#D8C7A8]"
                      : "bg-[#111629] border-white/10"
                  }`}
                >
                  <p className="font-bold mb-3">
                    {index + 1}. {question.question}{" "}
                    {question.is_required !== false && (
                      <span className="text-rose-500 ml-1">*</span>
                    )}
                  </p>

                  {question.options && question.options.length > 0 ? (
                    <div className="space-y-2">
                      {question.options.map((option, optIndex) => (
                        <label
                          key={optIndex}
                          className={`flex items-center gap-3 text-sm cursor-pointer p-2.5 rounded-xl border ${
                            isLight
                              ? "bg-[#FFFDF9] border-[#E3DAC6] hover:border-[#8B6D46]"
                              : "bg-[#0B0F1C] border-white/10 hover:border-[#E2BA62]/45"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`survey-question-${question.id}`}
                            value={option.option_text}
                            checked={surveyAnswers[question.id] === option.option_text}
                            onChange={() =>
                              handleAnswerChange(question.id, option.option_text)
                            }
                            disabled={isCompleted || isSubmitting}
                            className="w-4 h-4 accent-[#78350F]"
                          />
                          {option.option_text}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      value={surveyAnswers[question.id] || ""}
                      onChange={(e) =>
                        handleAnswerChange(question.id, e.target.value)
                      }
                      disabled={isCompleted || isSubmitting}
                      placeholder="Type your answer..."
                      className={`w-full p-3 border rounded-xl text-sm focus:outline-none ${
                        isLight
                          ? "bg-[#FFFDF9] border-[#D8C7A8] text-slate-900"
                          : "bg-[#0B0F1C] border-white/15 text-[#FFFDF8]"
                      }`}
                      rows={2}
                    />
                  )}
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
                onClick={handleSurveySubmit}
                disabled={hasMarkedComplete || isSubmitting || isCompleted}
                className={`w-full px-4 py-3 rounded-xl transition-colors text-sm font-extrabold cursor-pointer ${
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
                      : "Submit Survey"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SurveyContent;
