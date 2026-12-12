import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import MainLayout from "../../../layout/mainLayout";
import api from "../../../utils/axios";
import ThemeToggleButton from "../../../components/ui/ThemeToggleButton";
import { usePageTheme } from "../../../utils/usePageTheme";
import {
  ArrowLeft,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileBadge,
  Loader2,
  RefreshCw,
} from "lucide-react";

function formatLearnerName(name) {
  if (!name) return "";
  return String(name)
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatCertDate(val) {
  if (!val || val === "-") return "-";
  if (/^\d{2}\s[A-Za-z]{3,4}\s\d{4}$/.test(String(val).trim())) {
    return String(val).trim();
  }
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const CertificatePage = () => {
  const navigate = useNavigate();
  const { certificateId } = useParams();
  const { isLight, toggleTheme } = usePageTheme();

  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [viewingId, setViewingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const openCertificate = useCallback(async (certificateIdToOpen) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/certificates/${certificateIdToOpen}/download`,
        { params: { _t: Date.now() } }
      );
      const downloadUrl = response.data?.download_url;

      if (!downloadUrl) {
        throw new Error("Certificate URL not available.");
      }

      if (downloadUrl.startsWith("http://") || downloadUrl.startsWith("https://")) {
        window.location.assign(downloadUrl);
        return;
      }

      const pdfRes = await api.get(downloadUrl, {
        responseType: "blob",
        params: { _t: Date.now() },
      });
      const blobUrl = window.URL.createObjectURL(
        new Blob([pdfRes.data], { type: "application/pdf" })
      );
      window.location.assign(blobUrl);
    } catch (err) {
      console.error("View certificate error:", err);
      setError("Unable to open certificate.");
      setLoading(false);
    }
  }, []);

  const fetchCertificates = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setSyncing(true);
      else setLoading(true);
      setError("");

      let storedUser = null;
      try {
        storedUser = JSON.parse(localStorage.getItem("user") || "null");
      } catch {
        storedUser = null;
      }
      const userId = storedUser?.user_id || localStorage.getItem("user_id");

      if (!userId) {
        setError("User information not found.");
        return;
      }

      const response = await api.get(`/certificates/user/${userId}`, {
        params: { _t: Date.now() },
      });
      const rawList = Array.isArray(response.data?.certificates)
        ? response.data.certificates
        : [];

      // Only retain certificates belonging to this logged-in user
      const ownCerts = rawList
        .filter((item) => !item.user_id || Number(item.user_id) === Number(userId))
        .map((item, idx) => ({
          id: item.id ?? item.certificate_id ?? idx + 1,
          certificate_id: item.certificate_id ?? item.id,
          learner_name:
            item.learner_name ||
            item.recipient_name ||
            storedUser?.full_name ||
            localStorage.getItem("user_name") ||
            "Learner",
          program_name: item.program_name || "Enterprise Program",
          status: item.status || "Issued",
          certificate_number: item.certificate_number || null,
          completion_date: item.completion_date || "-",
          issued_date: item.issued_date || item.issued_at || null,
          download_url: item.download_url || `/certificates/${item.id}/file`,
        }));

      setCertificates(ownCerts);
    } catch (err) {
      console.error("Error loading certificates:", err);
      setError("Unable to load certificates.");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (certificateId) {
        openCertificate(certificateId);
      } else {
        fetchCertificates(false);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [certificateId, openCertificate, fetchCertificates]);

  const handleCopyCertNumber = (code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedId(code);
    showToast(`Copied ${code}`);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleView = async (cert) => {
    setViewingId(cert.id);
    try {
      const response = await api.get(`/certificates/${cert.certificate_id || cert.id}/download`, {
        params: { _t: Date.now() },
      });
      const downloadUrl = response.data?.download_url;

      if (!downloadUrl) {
        throw new Error("Certificate URL not available.");
      }

      if (downloadUrl.startsWith("http://") || downloadUrl.startsWith("https://")) {
        window.open(downloadUrl, "_blank", "noopener,noreferrer");
        return;
      }

      const pdfRes = await api.get(downloadUrl, {
        responseType: "blob",
        params: { _t: Date.now() },
      });
      const blobUrl = window.URL.createObjectURL(
        new Blob([pdfRes.data], { type: "application/pdf" })
      );
      window.open(blobUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      console.error("View certificate error:", err);
      navigate(`/learner/certificate/${cert.certificate_id || cert.id}`);
    } finally {
      setViewingId(null);
    }
  };

  const handleDownload = async (cert) => {
    const certId = cert.certificate_id || cert.id;
    const certNum = cert.certificate_number || certId;
    setDownloadingId(cert.id);
    try {
      const response = await api.get(`/certificates/${certId}/download`, {
        params: { _t: Date.now() },
      });
      const downloadUrl = response.data?.download_url;

      if (downloadUrl) {
        let pdfBlob;
        if (downloadUrl.startsWith("http://") || downloadUrl.startsWith("https://")) {
          const pdfResponse = await fetch(downloadUrl);
          if (!pdfResponse.ok) {
            throw new Error("Failed to download certificate PDF");
          }
          pdfBlob = await pdfResponse.blob();
        } else {
          const pdfResponse = await api.get(downloadUrl, {
            responseType: "blob",
            params: { _t: Date.now() },
          });
          pdfBlob = new Blob([pdfResponse.data], { type: "application/pdf" });
        }

        const blobUrl = window.URL.createObjectURL(pdfBlob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = `certificate-${certNum}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(blobUrl);
      } else {
        showToast("Download URL not available.");
      }
    } catch (err) {
      console.error("Download error:", err);
      showToast("Unable to download certificate.");
    } finally {
      setDownloadingId(null);
    }
  };

  const userTabBorderVariants = [
    "cert-row-border-gold",
    "cert-row-border-cyan",
    "cert-row-border-purple",
    "cert-row-border-emerald",
    "cert-row-border-rose",
  ];
  const lightRowAccents = [
    "cert-light-tab-amber border-l-4 border-l-[#B45309] border-[#C9AE74] hover:border-[#92400E]",
    "cert-light-tab-sky border-l-4 border-l-[#0369A1] border-[#96C2DF] hover:border-[#0284C7]",
    "cert-light-tab-violet border-l-4 border-l-[#4338CA] border-[#ABA9DE] hover:border-[#4F46E5]",
    "cert-light-tab-emerald border-l-4 border-l-[#047857] border-[#8ECBB0] hover:border-[#059669]",
    "cert-light-tab-rose border-l-4 border-l-[#BE123C] border-[#DF9CAD] hover:border-[#E11D48]",
  ];

  return (
    <MainLayout dark={!isLight} mainClassName={isLight ? "!bg-[#F7EFE0]" : ""}>
      <div
        style={{ colorScheme: isLight ? "light" : "dark" }}
        className={`-m-4 sm:-m-6 p-5 sm:p-7 min-h-screen font-sans space-y-6 overflow-x-hidden relative transition-colors duration-200 ${
          isLight
            ? "bg-[#F7EFE0] text-[#1C1917] selection:bg-amber-200 selection:text-amber-950"
            : "cert-page-calm-bg text-slate-100 selection:bg-amber-400 selection:text-slate-950"
        }`}
      >
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&display=swap');

          .font-cert-serif {
            font-family: "Playfair Display", Georgia, Cambria, "Times New Roman", serif;
          }

          .cert-hero-light-enhanced {
            position: relative;
            z-index: 10;
            overflow: hidden;
            background-color: #FCF7EA;
            background-image:
              radial-gradient(ellipse 60% 90% at 88% 20%, rgba(245, 158, 11, 0.16) 0%, transparent 66%),
              radial-gradient(ellipse 50% 80% at 10% 10%, rgba(255, 255, 255, 0.94) 0%, transparent 70%),
              linear-gradient(122deg, #FFFDF8 0%, #FAF0D8 52%, #F3E4C2 100%);
            border: 3.5px solid #7C4E12 !important;
            box-shadow:
              0 10px 26px rgba(120, 82, 24, 0.13),
              inset 0 1px 0 rgba(255, 255, 255, 0.85);
          }

          .cert-light-cream-tab {
            position: relative;
            z-index: 10;
            overflow: hidden;
            background-color: #EFE0BA;
            background-image:
              repeating-linear-gradient(135deg, rgba(154, 104, 24, 0.065) 0px, rgba(154, 104, 24, 0.065) 1px, transparent 1px, transparent 5px),
              repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.34) 0px, rgba(255, 255, 255, 0.34) 1px, transparent 1px, transparent 6px),
              linear-gradient(135deg, #F6E8C6 0%, #EAD3A1 54%, #F2DFAF 100%);
            border-width: 1.5px;
            border-style: solid;
            box-shadow:
              inset 0 1px 0 rgba(255, 250, 235, 0.84),
              inset 0 -1px 0 rgba(138, 92, 20, 0.18),
              0 4px 12px rgba(108, 72, 18, 0.10);
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.2s ease, border-color 0.2s ease, background 0.2s ease;
          }
          .cert-light-cream-tab:hover {
            transform: translateY(-2px);
            box-shadow:
              inset 0 1px 0 rgba(255, 252, 242, 0.94),
              0 10px 24px rgba(108, 72, 18, 0.16);
          }

          .cert-light-tab-amber {
            background-color: #EFE0BA;
            background-image:
              repeating-linear-gradient(135deg, rgba(154, 104, 24, 0.065) 0px, rgba(154, 104, 24, 0.065) 1px, transparent 1px, transparent 5px),
              repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.34) 0px, rgba(255, 255, 255, 0.34) 1px, transparent 1px, transparent 6px),
              linear-gradient(135deg, #F6E8C6 0%, #EAD3A1 54%, #F2DFAF 100%);
          }
          .cert-light-tab-sky {
            background-color: #DCEEFB;
            background-image:
              repeating-linear-gradient(135deg, rgba(3, 105, 161, 0.06) 0px, rgba(3, 105, 161, 0.06) 1px, transparent 1px, transparent 5px),
              repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.38) 0px, rgba(255, 255, 255, 0.38) 1px, transparent 1px, transparent 6px),
              linear-gradient(135deg, #EAF5FE 0%, #D3E8FA 54%, #E1F0FC 100%);
          }
          .cert-light-tab-violet {
            background-color: #E5E0FA;
            background-image:
              repeating-linear-gradient(135deg, rgba(67, 56, 202, 0.06) 0px, rgba(67, 56, 202, 0.06) 1px, transparent 1px, transparent 5px),
              repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.38) 0px, rgba(255, 255, 255, 0.38) 1px, transparent 1px, transparent 6px),
              linear-gradient(135deg, #F0ECFE 0%, #DCD6FA 54%, #E7E3FC 100%);
          }
          .cert-light-tab-emerald {
            background-color: #D9F2E6;
            background-image:
              repeating-linear-gradient(135deg, rgba(4, 120, 87, 0.06) 0px, rgba(4, 120, 87, 0.06) 1px, transparent 1px, transparent 5px),
              repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.38) 0px, rgba(255, 255, 255, 0.38) 1px, transparent 1px, transparent 6px),
              linear-gradient(135deg, #E8F8F0 0%, #CEEBD9 54%, #DEF4E9 100%);
          }
          .cert-light-tab-rose {
            background-color: #F8DDE4;
            background-image:
              repeating-linear-gradient(135deg, rgba(190, 18, 60, 0.055) 0px, rgba(190, 18, 60, 0.055) 1px, transparent 1px, transparent 5px),
              repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.38) 0px, rgba(255, 255, 255, 0.38) 1px, transparent 1px, transparent 6px),
              linear-gradient(135deg, #FDEBF0 0%, #F4CED9 54%, #F9DCE4 100%);
          }

          @keyframes ultraCalmPageDrift {
            0%   { background-position: 0% 50%; }
            50%  { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          @keyframes ultraCalmPageOrb {
            0%   { transform: translate3d(-6%, -4%, 0) scale(1); opacity: 0.14; }
            50%  { transform: translate3d(16%, 10%, 0) scale(1.08); opacity: 0.22; }
            100% { transform: translate3d(-6%, -4%, 0) scale(1); opacity: 0.14; }
          }

          .cert-page-calm-bg {
            position: relative;
            isolation: isolate;
            background: linear-gradient(135deg, #05060C 0%, #0A0917 34%, #060E17 67%, #0D0A14 100%);
            background-size: 260% 260%;
            animation: ultraCalmPageDrift 26s ease-in-out infinite;
          }

          .page-calm-orb-a {
            position: fixed;
            width: 580px;
            height: 580px;
            top: -8%;
            left: 5%;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, rgba(139, 92, 246, 0.34) 0%, rgba(56, 189, 248, 0.14) 45%, transparent 72%);
            filter: blur(92px);
            animation: ultraCalmPageOrb 28s ease-in-out infinite;
          }

          .page-calm-orb-b {
            position: fixed;
            width: 540px;
            height: 540px;
            bottom: -10%;
            right: 4%;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, rgba(217, 119, 6, 0.26) 0%, rgba(168, 85, 247, 0.16) 45%, transparent 72%);
            filter: blur(96px);
            animation: ultraCalmPageOrb 32s ease-in-out infinite reverse;
          }

          .cert-banner-shell {
            position: relative;
            z-index: 10;
            background: linear-gradient(135deg, #0D1020 0%, #090C18 60%, #110F1A 100%) !important;
            border: 3px solid #FACC15 !important;
            box-shadow: 0 16px 38px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(254, 249, 195, 0.28);
          }

          @property --vault-core { syntax: "<color>"; inherits: true; initial-value: rgba(168, 85, 247, 0.72); }
          @property --vault-mid  { syntax: "<color>"; inherits: true; initial-value: rgba(109, 40, 217, 0.34); }
          @property --vault-bg   { syntax: "<color>"; inherits: true; initial-value: #120B26; }

          @keyframes vaultSeamlessColorMorph {
            0%, 100% { --vault-core: rgba(168, 85, 247, 0.72); --vault-mid: rgba(109, 40, 217, 0.34); --vault-bg: #120B26; }
            25%      { --vault-core: rgba(34, 211, 238, 0.68); --vault-mid: rgba(2, 132, 199, 0.32); --vault-bg: #071A2B; }
            50%      { --vault-core: rgba(245, 180, 48, 0.66); --vault-mid: rgba(180, 83, 9, 0.32); --vault-bg: #1F1607; }
            75%      { --vault-core: rgba(16, 185, 129, 0.68); --vault-mid: rgba(5, 150, 105, 0.32); --vault-bg: #071E19; }
          }

          @keyframes vaultOrganicDriftA {
            0%   { transform: translate3d(-14%, -16%, 0) scale(0.96); opacity: 0.48; }
            33%  { transform: translate3d(44%, 14%, 0) scale(1.16);   opacity: 0.78; }
            66%  { transform: translate3d(12%, 46%, 0) scale(1.04);   opacity: 0.62; }
            100% { transform: translate3d(-14%, -16%, 0) scale(0.96); opacity: 0.48; }
          }

          @keyframes vaultOrganicDriftB {
            0%   { transform: translate3d(52%, 42%, 0) scale(1.1);    opacity: 0.44; }
            33%  { transform: translate3d(4%, 26%, 0) scale(0.96);    opacity: 0.72; }
            66%  { transform: translate3d(48%, -12%, 0) scale(1.14);  opacity: 0.58; }
            100% { transform: translate3d(52%, 42%, 0) scale(1.1);    opacity: 0.44; }
          }

          .cert-vault-sequential-bg {
            position: relative;
            z-index: 10;
            isolation: isolate;
            overflow: hidden;
            background-color: var(--vault-bg);
            animation: vaultSeamlessColorMorph 36s ease-in-out infinite;
            border: 2px solid rgba(250, 204, 21, 0.86) !important;
            box-shadow: 0 22px 54px rgba(0, 0, 0, 0.9), inset 0 0 36px rgba(255, 255, 255, 0.06);
          }

          .vault-organic-orb-1,
          .vault-organic-orb-2 {
            position: absolute;
            border-radius: 9999px;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(circle, var(--vault-core) 0%, var(--vault-mid) 46%, transparent 74%);
            filter: blur(52px);
            will-change: transform, opacity;
          }
          .vault-organic-orb-1 { width: 62%; height: 115%; top: -12%; left: -8%; animation: vaultOrganicDriftA 14s ease-in-out infinite; }
          .vault-organic-orb-2 { width: 58%; height: 110%; top: -8%; left: -4%; animation: vaultOrganicDriftB 19s ease-in-out infinite; }

          .cert-user-row-opaque {
            position: relative;
            z-index: 10;
            background: #0A0E19 !important;
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.2s ease;
          }
          .cert-user-row-opaque:hover { transform: translateY(-2px); }

          .cert-row-border-gold    { border: 2px solid #FACC15 !important; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78); }
          .cert-row-border-cyan    { border: 2px solid #38BDF8 !important; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78); }
          .cert-row-border-purple  { border: 2px solid #C084FC !important; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78); }
          .cert-row-border-emerald { border: 2px solid #34D399 !important; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78); }
          .cert-row-border-rose    { border: 2px solid #FB7185 !important; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78); }

          .btn-crisp-gold {
            background: linear-gradient(180deg, #FDE047 0%, #EAB308 100%) !important;
            border: 1.5px solid #FEF9C3 !important;
            color: #090704 !important;
            box-shadow: 0 3px 10px rgba(0, 0, 0, 0.65) !important;
          }
          .btn-crisp-royal {
            background: linear-gradient(180deg, #7C3AED 0%, #5B21B6 100%) !important;
            border: 1.5px solid #DDD6FE !important;
            color: #FFFFFF !important;
            box-shadow: 0 3px 10px rgba(0, 0, 0, 0.65) !important;
          }
          .btn-crisp-dark {
            background: #141A2B !important;
            border: 1.5px solid rgba(203, 213, 225, 0.48) !important;
            color: #F8FAFC !important;
            box-shadow: 0 3px 8px rgba(0, 0, 0, 0.55) !important;
          }
        `}</style>

        {!isLight && (
          <>
            <div className="page-calm-orb-a" />
            <div className="page-calm-orb-b" />
          </>
        )}

        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl flex items-center gap-3 text-xs font-extrabold ${
              isLight
                ? "bg-[#1C1917] border border-[#B45309] shadow-xl text-amber-50"
                : "bg-[#0D1020] border-2 border-[#FACC15] shadow-[0_14px_34px_rgba(0,0,0,0.92)] text-amber-100"
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* 1. BANNER HEADER (MATCHES ADMIN CERTIFICATES TAB) */}
        <header
          style={isLight ? { border: "3.5px solid #7C4E12" } : { border: "3px solid #FACC15" }}
          className={`rounded-3xl overflow-hidden ${
            isLight
              ? "cert-hero-light-enhanced"
              : "cert-banner-shell px-6 py-5 flex flex-wrap items-center justify-between gap-4"
          }`}
        >
          <div
            className={
              isLight
                ? "relative z-10 px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4"
                : "contents"
            }
          >
            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  isLight
                    ? "bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#B45309] border border-[#B45309] text-[#FFFDF8] shadow-xs"
                    : "bg-[#1A132F] border-2 border-[#FACC15]"
                }`}
              >
                <Award className={`w-7 h-7 ${isLight ? "text-[#FFFDF8]" : "text-[#FDE047]"}`} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-black uppercase tracking-[0.22em] ${
                      isLight
                        ? "px-2.5 py-0.5 rounded-full bg-white/95 border border-[#C6A260] text-[#854D0E]"
                        : "text-amber-300"
                    }`}
                  >
                    MY CREDENTIAL {isLight ? "LEDGER" : "VAULT"}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                      isLight
                        ? "bg-[#ECFDF5] text-[#047857] border border-[#6EE7B7]"
                        : "bg-emerald-400 text-slate-950"
                    }`}
                  >
                    {certificates.length} {certificates.length === 1 ? "Certificate" : "Certificates"}
                  </span>
                </div>
                <h1
                  className={`text-2xl sm:text-3xl font-black tracking-tight mt-1 ${
                    isLight
                      ? "font-cert-serif text-[#1E1409] sm:text-[34px] leading-tight"
                      : "text-white"
                  }`}
                >
                  My Certificates
                </h1>
                <p
                  className={`text-xs sm:text-sm font-medium mt-0.5 max-w-xl ${
                    isLight ? "text-[#4D3B27] font-semibold" : "text-slate-300 font-semibold"
                  }`}
                >
                  View and download your verified program completion credentials.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 ml-auto relative z-10">
              <ThemeToggleButton
                isLight={isLight}
                onToggle={toggleTheme}
                lightLabel="Parchment Light"
                darkLabel="Dark Vault"
              />

              <button
                type="button"
                onClick={() => {
                  fetchCertificates(true);
                  showToast("Synced your certificates");
                }}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
                  isLight
                    ? "bg-white/95 hover:bg-[#FAF1DA] border border-[#C8B185] text-[#1C1917] shadow-xs"
                    : "btn-crisp-dark"
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                <span>{syncing ? "Syncing..." : "Sync"}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate("/learner")}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
                  isLight
                    ? "bg-[#1E1B4B] hover:bg-[#312E81] text-white shadow-[0_4px_12px_rgba(30,27,75,0.22)]"
                    : "btn-crisp-royal"
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Learn</span>
              </button>
            </div>
          </div>
        </header>

        {/* 2. CREDENTIAL REGISTRY SECTION (SHOWS ONLY THIS USER'S CARD(S) IF EARNED, EMPTY STATE IF NONE) */}
        <section
          className={`rounded-3xl p-6 sm:p-7 space-y-5 ${
            isLight
              ? "bg-white border-2 border-[#D6C5A1] shadow-[0_8px_28px_rgba(120,82,24,0.08)] relative z-10"
              : "cert-vault-sequential-bg"
          }`}
        >
          {!isLight && (
            <>
              <div className="vault-organic-orb-1" />
              <div className="vault-organic-orb-2" />
            </>
          )}

          <div
            className={`relative z-10 flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${
              isLight ? "border-[#E8DFCB]" : "border-white/20"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  isLight
                    ? "bg-[#FEF3C7] border border-[#F59E0B] text-[#B45309]"
                    : "bg-[#0A0E19] border-2 border-[#FACC15]"
                }`}
              >
                <FileBadge className={`w-6 h-6 ${isLight ? "text-[#B45309]" : "text-[#FDE047]"}`} />
              </div>
              <div>
                <h2 className={`text-xl font-black tracking-tight ${isLight ? "text-[#1C1917]" : "text-white"}`}>
                  My Earned Credentials
                </h2>
                <p className={`text-xs font-bold ${isLight ? "text-[#57534E]" : "text-slate-200"}`}>
                  Showing {certificates.length}{" "}
                  {certificates.length === 1 ? "certificate" : "certificates"}
                </p>
              </div>
            </div>

            <span
              className={`px-4 py-1.5 rounded-full text-[11px] font-extrabold ${
                isLight
                  ? "bg-[#FAF6EB] border border-[#E5D4A3] text-[#78350F]"
                  : "bg-[#0A0E19] border-2 border-[#FACC15]/75 text-amber-200"
              }`}
            >
              Personal Verified Credentials
            </span>
          </div>

          {error && (
            <div
              className="relative z-10 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800"
              role="alert"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div
              className={`relative z-10 py-14 flex flex-col items-center justify-center gap-3 rounded-2xl border ${
                isLight ? "bg-[#FAF8F3] border-[#E5DEC9]" : "bg-[#0A0E19] border-2 border-slate-600"
              }`}
            >
              <Loader2 className={`w-7 h-7 animate-spin ${isLight ? "text-[#B45309]" : "text-amber-300"}`} />
              <span className={`text-xs font-bold ${isLight ? "text-[#57534E]" : "text-slate-200"}`}>
                Loading your certificates...
              </span>
            </div>
          ) : !error && certificates.length === 0 ? (
            <div
              className={`relative z-10 py-14 px-6 text-center rounded-2xl border space-y-2.5 ${
                isLight ? "bg-[#FAF8F3] border-[#E5DEC9]" : "bg-[#0A0E19] border-2 border-slate-600"
              }`}
            >
              <div
                className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center ${
                  isLight ? "bg-[#FEF3C7] border border-[#F59E0B] text-[#B45309]" : "bg-[#1A132F] border border-[#FACC15]/70 text-[#FDE047]"
                }`}
              >
                <Award className="w-7 h-7" />
              </div>
              <p className={`text-base font-black ${isLight ? "text-[#1C1917]" : "text-white"}`}>
                No certificates yet
              </p>
              <p className={`text-xs font-semibold max-w-md mx-auto ${isLight ? "text-[#78716C]" : "text-slate-400"}`}>
                Complete a program to earn your official certificate.
              </p>
            </div>
          ) : (
            <div className="relative z-10 overflow-x-auto">
              <div className="min-w-[960px] space-y-3.5">
                <div
                  className={`grid grid-cols-12 items-center gap-3 px-5 py-3.5 rounded-2xl text-[11px] font-black uppercase tracking-[0.14em] ${
                    isLight
                      ? "bg-[#F8FAFC] border border-[#E2E8F0] text-[#334155]"
                      : "bg-[#070A13]/75 backdrop-blur-sm border border-white/25 text-amber-200"
                  }`}
                >
                  <div className="col-span-2 text-left">LEARNER NAME</div>
                  <div className="col-span-2 text-center">PROGRAM</div>
                  <div className="col-span-1 text-center">STATUS</div>
                  <div className="col-span-3 text-center">CERTIFICATE NUMBER</div>
                  <div className="col-span-1 text-center">COMPLETED</div>
                  <div className="col-span-1 text-center">ISSUED</div>
                  <div className="col-span-2 text-center">ACTIONS</div>
                </div>

                {certificates.map((cert, idx) => {
                  const isCopied =
                    cert.certificate_number && copiedId === cert.certificate_number;
                  const borderCls =
                    userTabBorderVariants[idx % userTabBorderVariants.length];
                  const lightRowCls =
                    lightRowAccents[idx % lightRowAccents.length];

                  return (
                    <div
                      key={cert.id}
                      className={`group rounded-2xl px-5 py-4 grid grid-cols-12 items-center gap-3 select-none transition ${
                        isLight
                          ? `cert-light-cream-tab ${lightRowCls}`
                          : `cert-user-row-opaque ${borderCls}`
                      }`}
                    >
                      <div className="col-span-2 min-w-0 flex items-center">
                        <span
                          className={`text-[14px] font-black tracking-wide transition truncate ${
                            isLight
                              ? "text-[#1C1917] group-hover:text-[#B45309]"
                              : "text-white group-hover:text-amber-200 text-[15px]"
                          }`}
                        >
                          {formatLearnerName(cert.learner_name)}
                        </span>
                      </div>

                      <div className="col-span-2 min-w-0 flex justify-center">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold border truncate max-w-full ${
                            isLight
                              ? "bg-[#F3F0FF] text-[#4338CA] border-[#DDD6FE]"
                              : "font-extrabold bg-[#191433] text-purple-100 border-purple-400/75"
                          }`}
                        >
                          {cert.program_name}
                        </span>
                      </div>

                      <div className="col-span-1 flex justify-center">
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-black inline-flex items-center gap-1 ${
                            isLight
                              ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
                              : "bg-[#34D399] text-slate-950"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{cert.status}</span>
                        </span>
                      </div>

                      <div className="col-span-3 min-w-0 flex justify-center">
                        {cert.certificate_number ? (
                          <button
                            type="button"
                            onClick={() => handleCopyCertNumber(cert.certificate_number)}
                            title="Click to copy Certificate Number"
                            className={`max-w-full px-3.5 py-1.5 rounded-xl border-[1.5px] text-[12.5px] font-mono font-extrabold tracking-normal antialiased inline-flex items-center gap-2 cursor-pointer transition ${
                              isLight
                                ? "bg-white border-[#9E7834] hover:border-[#78350F] text-[#111827] shadow-xs"
                                : "bg-[#0B0F1C] border-amber-300/80 hover:border-amber-200 text-[#FEF3C7]"
                            }`}
                          >
                            <span className="truncate">{cert.certificate_number}</span>
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <Copy className={`w-3.5 h-3.5 shrink-0 ${isLight ? "text-[#92400E]" : "text-amber-300"}`} />
                            )}
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-[#78716C] italic">
                            Not generated yet
                          </span>
                        )}
                      </div>

                      <div className="col-span-1 flex items-center justify-center">
                        <span
                          className={`text-xs font-extrabold whitespace-nowrap inline-flex items-center gap-1 ${
                            isLight ? "text-[#334155]" : "text-white"
                          }`}
                        >
                          <Calendar className={`w-3.5 h-3.5 ${isLight ? "text-[#B45309]" : "text-amber-300"}`} />
                          <span>{formatCertDate(cert.completion_date)}</span>
                        </span>
                      </div>

                      <div className="col-span-1 flex items-center justify-center">
                        <span
                          className={`text-xs font-extrabold whitespace-nowrap ${
                            isLight ? "text-[#047857]" : "text-emerald-300"
                          }`}
                        >
                          {formatCertDate(cert.issued_date)}
                        </span>
                      </div>

                      <div className="col-span-2 flex items-center justify-center gap-2">
                        <button
                          type="button"
                          disabled={viewingId === cert.id}
                          onClick={() => handleView(cert)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                            isLight
                              ? "bg-[#1E1B4B] hover:bg-[#312E81] text-white"
                              : "btn-crisp-royal"
                          }`}
                          title="View certificate PDF"
                        >
                          {viewingId === cert.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                          <span>{viewingId === cert.id ? "Opening..." : "View"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={downloadingId === cert.id}
                          onClick={() => handleDownload(cert)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                            isLight
                              ? "bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F59E0B] text-[#78350F]"
                              : "btn-crisp-gold"
                          }`}
                          title="Download certificate PDF"
                        >
                          {downloadingId === cert.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>{downloadingId === cert.id ? "Downloading..." : "Download"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </MainLayout>
  );
};

export default CertificatePage;
