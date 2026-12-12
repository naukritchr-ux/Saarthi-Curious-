import { useState } from "react";
import api from "../../../utils/axios";
import { FileText, Download, CheckCircle, X } from "lucide-react";

const DocumentContent = ({
  content,
  userId,
  handleContentComplete,
  isCompleted,
  isSubmitting,
  isLight = true,
}) => {
  const [hasMarkedComplete, setHasMarkedComplete] = useState(false);
  const [isDocOpen, setIsDocOpen] = useState(false);

  const hasDocuments = content.documents && content.documents.length > 0;

  const handleManualComplete = async () => {
    if (isSubmitting || hasMarkedComplete || isCompleted) return;

    try {
      setHasMarkedComplete(true);

      // Documents ride on the written-lesson completion endpoint, same as
      // ReadingContent — there's no separate "document" progress table.
      await api.post("/learner/written-lesson-progress", {
        user_id: userId,
        lesson_id: content.id,
        scroll_position: 100,
        is_completed: true,
      });

      await handleContentComplete(content.id, "written_lesson");
      setIsDocOpen(false);
    } catch (error) {
      console.error("Failed to mark document as complete:", error);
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
            <FileText className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3
              className={`font-classical text-lg font-bold ${
                isLight ? "text-slate-900" : "text-[#FFFDF8]"
              }`}
            >
              Reference Document
            </h3>
            <p
              className={`mt-1 text-sm line-clamp-2 ${
                isLight ? "text-stone-600" : "text-[#C6BFAF]"
              }`}
            >
              {hasDocuments
                ? `${content.documents.length} document${content.documents.length > 1 ? "s" : ""} attached`
                : content.description || "No document content available."}
            </p>

            {!isCompleted && (
              <button
                onClick={() => setIsDocOpen(true)}
                className={`mt-4 px-6 py-2.5 rounded-xl font-extrabold text-sm cursor-pointer transition ${
                  isLight
                    ? "bg-[#78350F] hover:bg-[#5E280A] text-amber-100"
                    : "bg-gradient-to-r from-[#D4AF37] to-[#F6DC93] text-[#100C06]"
                }`}
              >
                {hasDocuments ? "View Documents" : "View Document"}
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
                Document Completed
              </div>
            )}
          </div>
        </div>
      </div>

      {isDocOpen && (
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
                  {content.title || "Document"}
                </h2>
                <p
                  className={`text-sm ${
                    isLight ? "text-stone-600" : "text-[#C6BFAF]"
                  }`}
                >
                  Review the document
                  {hasDocuments && content.documents.length > 1 ? "s" : ""} and
                  mark complete when done
                </p>
              </div>
              <button
                onClick={() => setIsDocOpen(false)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
                disabled={isSubmitting}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mt-4">
              {hasDocuments ? (
                <div className="space-y-3">
                  {content.documents.map((doc, index) => (
                    <div
                      key={index}
                      className={`rounded-2xl p-4 border ${
                        isLight
                          ? "bg-[#FAF5EA] border-[#D8C7A8]"
                          : "bg-[#111629] border-white/10"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <FileText
                          className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                            isLight ? "text-[#78350F]" : "text-[#F6DC93]"
                          }`}
                        />
                        <div className="flex-1">
                          <h5 className="font-bold">{doc.title}</h5>
                          <p
                            className={`text-sm mt-1 ${
                              isLight ? "text-stone-600" : "text-[#C6BFAF]"
                            }`}
                          >
                            {doc.description}
                          </p>
                          <a
                            href={doc.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1.5 mt-2 text-sm font-bold ${
                              isLight
                                ? "text-[#78350F] hover:text-[#5E280A]"
                                : "text-[#F6DC93] hover:underline"
                            }`}
                          >
                            <Download className="w-4 h-4" />
                            Download Document
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm opacity-80">
                  {content.description || "No document content available."}
                </p>
              )}
            </div>

            <div
              className={`mt-6 pt-4 border-t sticky bottom-0 ${
                isLight
                  ? "bg-[#FFFDF9] border-[#D8C7A8]"
                  : "bg-[#0D1322] border-white/10"
              }`}
            >
              <button
                onClick={handleManualComplete}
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
                  ? "Completing..."
                  : isSubmitting
                    ? "Saving..."
                    : isCompleted
                      ? "Completed"
                      : "Mark as Complete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DocumentContent;
