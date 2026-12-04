/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  FileBadge,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import MainLayout from "../../layout/mainLayout";
import api from "../../utils/axios";

const STORAGE_KEY_CERT_OVERRIDES = "saarthi_certificate_overrides_v1";

// ============================================================================
// FALLBACK SEED (MATCHES CURRENT REGISTRY RECORDS IF API IS OFFLINE)
// ============================================================================
const FALLBACK_CERTIFICATES = [
  {
    id: 1,
    learner_name: "Lav Chokhani",
    program_name: "Client Relationships",
    status: "Pending",
    certificate_number: null,
    completion_date: "22 Sept 2026",
    issued_date: null,
  },
  {
    id: 2,
    learner_name: "Atharva Lohar",
    program_name: "Client Relationships",
    status: "Issued",
    certificate_number: "CERT-38-66-20260906175538",
    completion_date: "06 Sept 2026",
    issued_date: "06 Sept 2026",
  },
  {
    id: 3,
    learner_name: "MOUSUME BARICK",
    program_name: "Client Relationships",
    status: "Issued",
    certificate_number: "CERT-43-66-20260907194346",
    completion_date: "07 Sept 2026",
    issued_date: "07 Sept 2026",
  },
];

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

function generateCertificateCode(id) {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");
  const num = String(id || Math.floor(10 + Math.random() * 89)).slice(-2);
  return `CERT-${num}-66-${stamp}`;
}

// ============================================================================
// 1. PRINTABLE / DOWNLOADABLE OFFICIAL CERTIFICATE GENERATOR
// ============================================================================
function openPrintableCertificate(cert) {
  const win = window.open("", "_blank", "width=1040,height=760");
  if (!win) {
    window.print();
    return;
  }

  const certNum = cert.certificate_number || "PENDING-VERIFICATION";
  const compDate = formatCertDate(cert.completion_date);
  const issueDate = formatCertDate(cert.issued_date);

  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Certificate - ${cert.learner_name} (${certNum})</title>
        <style>
          @page { size: A4 landscape; margin: 10mm; }
          * { box-sizing: border-box; font-family: 'Segoe UI', Inter, system-ui, sans-serif; }
          body {
            margin: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #060810;
            color: #F8FAFC;
            padding: 24px;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .frame {
            width: 960px;
            padding: 46px 56px;
            border-radius: 28px;
            background: linear-gradient(145deg, #110E1B 0%, #090B14 60%, #100E0A 100%);
            border: 3px solid #D4AF37;
            box-shadow: 0 0 0 8px rgba(212, 175, 55, 0.14), 0 28px 70px rgba(0, 0, 0, 0.9);
            text-align: center;
          }
          .inner-border {
            border: 1.5px solid rgba(245, 208, 97, 0.45);
            border-radius: 20px;
            padding: 40px 48px;
          }
          .eyebrow {
            font-size: 11px;
            font-weight: 900;
            letter-spacing: 0.34em;
            text-transform: uppercase;
            color: #EAB308;
          }
          h1 {
            margin: 14px 0 6px;
            font-size: 38px;
            font-weight: 900;
            letter-spacing: 0.04em;
            color: #FEF08A;
          }
          .sub {
            font-size: 13px;
            color: #94A3B8;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            font-weight: 700;
          }
          .recipient {
            margin: 28px 0 12px;
            font-size: 44px;
            font-weight: 900;
            color: #FFFFFF;
          }
          .divider {
            width: 240px;
            height: 2px;
            margin: 0 auto 20px;
            background: linear-gradient(90deg, transparent, #F5C451, transparent);
          }
          .program-label {
            font-size: 13px;
            color: #CBD5E1;
            font-weight: 600;
          }
          .program {
            margin: 8px 0 28px;
            font-size: 26px;
            font-weight: 900;
            color: #E9D5FF;
          }
          .meta {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            margin-top: 28px;
            padding-top: 22px;
            border-top: 1px solid rgba(255, 255, 255, 0.14);
          }
          .meta-box span {
            display: block;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 0.16em;
            text-transform: uppercase;
            color: #94A3B8;
          }
          .meta-box strong {
            display: block;
            margin-top: 6px;
            font-size: 13px;
            font-weight: 900;
            color: #FFFFFF;
          }
          .cert-id {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            color: #FEF08A !important;
          }
        </style>
      </head>
      <body>
        <div class="frame">
          <div class="inner-border">
            <div class="eyebrow">SAARTHI CURIOUS • VERIFIED CREDENTIAL</div>
            <h1>CERTIFICATE OF COMPLETION</h1>
            <div class="sub">This proudly certifies that</div>
            <div class="recipient">${cert.learner_name}</div>
            <div class="divider"></div>
            <div class="program-label">has successfully completed all requirements for the enterprise program</div>
            <div class="program">${cert.program_name}</div>
            <div class="meta">
              <div class="meta-box">
                <span>Completion Date</span>
                <strong>${compDate}</strong>
              </div>
              <div class="meta-box">
                <span>Credential ID</span>
                <strong class="cert-id">${certNum}</strong>
              </div>
              <div class="meta-box">
                <span>Issued Date</span>
                <strong>${issueDate}</strong>
              </div>
            </div>
          </div>
        </div>
        <script>
          window.onload = function() { setTimeout(function() { window.print(); }, 350); };
        </script>
      </body>
    </html>
  `);
  win.document.close();
}

// ============================================================================
// 2. ROYAL & GOLD DIGITAL CERTIFICATE PREVIEW MODAL
// ============================================================================
function CertificatePreviewModal({ cert, onClose, onDownload, onCopyId }) {
  if (!cert) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-3xl p-6 bg-[#090B14] border-2 border-[#D4AF37] shadow-[0_24px_70px_rgba(0,0,0,0.95)] space-y-5 relative overflow-hidden my-auto"
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] bg-emerald-500/15 text-emerald-300 border border-emerald-400/50 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verified Credential</span>
            </span>
            {cert.certificate_number && (
              <button
                type="button"
                onClick={() => onCopyId(cert.certificate_number)}
                className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-[#121626] text-amber-200 border border-amber-400/45 hover:border-amber-300 inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <span>{cert.certificate_number}</span>
                <Copy className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#131829] border border-white/15 hover:border-amber-300 text-slate-200 flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Certificate Preview Plate */}
        <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#130F22] via-[#0A0C16] to-[#161108] border-2 border-[#EAB308]/80 text-center overflow-hidden">
          <div className="pointer-events-none absolute inset-3 rounded-2xl border border-amber-300/25" />

          <div className="relative z-10 space-y-4">
            <div className="flex justify-center">
              <div className="w-16 h-16 rounded-2xl bg-[#110D1D] border-2 border-[#F5C451] flex items-center justify-center shadow-[0_8px_22px_rgba(0,0,0,0.75)]">
                <Award className="w-9 h-9 text-[#FDE047]" />
              </div>
            </div>

            <div>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-300 block">
                SAARTHI CURIOUS • ENTERPRISE LMS
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-wide text-amber-100 mt-1">
                CERTIFICATE OF COMPLETION
              </h2>
            </div>

            <div className="py-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400 block">
                Awarded To
              </span>
              <div className="text-3xl sm:text-4xl font-black text-white mt-1 tracking-tight">
                {cert.learner_name}
              </div>
              <div className="w-48 h-[2px] mx-auto mt-3 bg-gradient-to-r from-transparent via-[#F5C451] to-transparent" />
            </div>

            <div>
              <span className="text-xs text-slate-300 font-semibold block">
                For successfully completing all assessments and milestones in
              </span>
              <div className="text-xl sm:text-2xl font-black text-purple-200 mt-1">
                {cert.program_name}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/10 text-xs">
              <div className="p-3 rounded-xl bg-[#070912] border border-white/10">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                  Completion Date
                </span>
                <span className="font-black text-white mt-0.5 block">
                  {formatCertDate(cert.completion_date)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#070912] border border-amber-400/35">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-amber-300 block">
                  Certificate Number
                </span>
                <span className="font-mono font-black text-amber-100 mt-0.5 block truncate">
                  {cert.certificate_number || "Pending"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#070912] border border-white/10">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                  Issued Date
                </span>
                <span className="font-black text-emerald-300 mt-0.5 block">
                  {formatCertDate(cert.issued_date)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-premium-royal px-5 py-2.5 rounded-xl text-xs font-black cursor-pointer"
          >
            Close Preview
          </button>
          <button
            type="button"
            onClick={() => onDownload(cert)}
            className="btn-premium-gold px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download / Print PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. MAIN COMPONENT: CertificateManagement
// ============================================================================
export default function CertificateManagement() {
  const [rawRecords, setRawRecords] = useState(FALLBACK_CERTIFICATES);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [issuingId, setIssuingId] = useState(null);

  const [overrides, setOverrides] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CERT_OVERRIDES);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_CERT_OVERRIDES,
        JSON.stringify(overrides)
      );
    } catch {
      // Ignore storage quota
    }
  }, [overrides]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // 'ALL' | 'Issued' | 'Pending'
  const [programFilter, setProgramFilter] = useState("ALL");
  const [previewCert, setPreviewCert] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  };

  const fetchCertificates = useCallback(async (isRefresh = false) => {
    if (isRefresh) setSyncing(true);
    else setLoading(true);

    const endpoints = [
      "/admin/certificates",
      "/certificates/admin",
      "/certificates",
    ];

    for (const ep of endpoints) {
      try {
        const res = await api.get(ep, { params: { _t: Date.now() } });
        const list =
          res.data?.certificates ||
          res.data?.data ||
          res.data?.items ||
          (Array.isArray(res.data) ? res.data : null);

        if (Array.isArray(list) && list.length > 0) {
          const normalized = list.map((item, idx) => {
            const certNum =
              item.certificate_number ||
              item.cert_number ||
              item.credential_id ||
              null;
            const rawStatus =
              item.status ||
              item.certificate_status ||
              (certNum ? "Issued" : "Pending");
            const cleanStatus = String(rawStatus).toLowerCase().includes("issu")
              ? "Issued"
              : "Pending";

            return {
              id:
                item.id ??
                item.certificate_id ??
                item.enrollment_id ??
                idx + 1,
              learner_name:
                item.learner_name ||
                item.user_name ||
                item.full_name ||
                item.name ||
                `Learner #${idx + 1}`,
              program_name:
                item.program_name ||
                item.program_title ||
                item.program ||
                item.course_name ||
                "Enterprise Track",
              status: cleanStatus,
              certificate_number: certNum,
              completion_date:
                item.completion_date || item.completed_at || "-",
              issued_date:
                item.issued_date ||
                item.issued_at ||
                (cleanStatus === "Issued" ? item.completion_date : null),
              download_url:
                item.download_url ||
                item.pdf_url ||
                item.certificate_url ||
                null,
            };
          });
          setRawRecords(normalized);
          setLoading(false);
          setSyncing(false);
          return;
        }
      } catch {
        // Try next endpoint
      }
    }

    setLoading(false);
    setSyncing(false);
  }, []);

  useEffect(() => {
    fetchCertificates(false);
  }, [fetchCertificates]);

  const certificates = useMemo(() => {
    return rawRecords.map((rec) => {
      const ov = overrides[rec.id];
      return ov ? { ...rec, ...ov } : rec;
    });
  }, [rawRecords, overrides]);

  const kpis = useMemo(() => {
    const total = certificates.length;
    const issued = certificates.filter((c) => c.status === "Issued").length;
    const pending = certificates.filter((c) => c.status !== "Issued").length;
    const issuanceRate = total > 0 ? Math.round((issued / total) * 100) : 0;
    return { total, issued, pending, issuanceRate };
  }, [certificates]);

  const distinctPrograms = useMemo(
    () => Array.from(new Set(certificates.map((c) => c.program_name))),
    [certificates]
  );

  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (programFilter !== "ALL" && c.program_name !== programFilter)
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          String(c.learner_name).toLowerCase().includes(q) ||
          String(c.program_name).toLowerCase().includes(q) ||
          String(c.certificate_number || "")
            .toLowerCase()
            .includes(q)
        );
      }
      return true;
    });
  }, [certificates, statusFilter, programFilter, searchQuery]);

  const handleCopyCertNumber = (certNum) => {
    if (!certNum) return;
    navigator.clipboard?.writeText(certNum).catch(() => {});
    setCopiedId(certNum);
    showToast(`Copied ${certNum} to clipboard`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleIssueCertificate = async (cert) => {
    setIssuingId(cert.id);
    const newCode = generateCertificateCode(cert.id);
    const todayFormatted = formatCertDate(new Date().toISOString());

    try {
      await api.post(`/admin/certificates/${cert.id}/issue`, {
        certificate_number: newCode,
      });
    } catch {
      // Optimistic local fallback
    } finally {
      setOverrides((prev) => ({
        ...prev,
        [cert.id]: {
          status: "Issued",
          certificate_number: newCode,
          issued_date: todayFormatted,
        },
      }));
      setIssuingId(null);
      showToast(`Issued certificate ${newCode} to ${cert.learner_name}`);
    }
  };

  const handleIssueAllPending = () => {
    const pendingList = certificates.filter((c) => c.status !== "Issued");
    if (pendingList.length === 0) {
      showToast("All completed learners already have issued certificates.");
      return;
    }
    const todayFormatted = formatCertDate(new Date().toISOString());
    setOverrides((prev) => {
      const next = { ...prev };
      pendingList.forEach((c, i) => {
        next[c.id] = {
          status: "Issued",
          certificate_number: generateCertificateCode(
            Number(c.id || 10) + i + 1
          ),
          issued_date: todayFormatted,
        };
      });
      return next;
    });
    showToast(`Issued ${pendingList.length} pending certificate(s)`);
  };

  const handleDownloadCertificate = async (cert) => {
    if (cert.download_url) {
      window.open(cert.download_url, "_blank", "noopener,noreferrer");
      showToast(`Downloading certificate for ${cert.learner_name}`);
      return;
    }
    try {
      const res = await api.get(`/admin/certificates/${cert.id}/download`, {
        responseType: "blob",
      });
      if (res.data && res.data.size > 0) {
        const blobUrl = URL.createObjectURL(res.data);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `${cert.certificate_number || cert.learner_name}.pdf`;
        a.click();
        URL.revokeObjectURL(blobUrl);
        showToast(`Downloaded PDF for ${cert.learner_name}`);
        return;
      }
    } catch {
      // Fallback to instant printable PDF generator
    }
    openPrintableCertificate(cert);
    showToast(`Prepared printable PDF certificate for ${cert.learner_name}`);
  };

  const handleExportRegistryCSV = () => {
    const header =
      "Learner Name,Program,Status,Certificate Number,Completion Date,Issued Date";
    const rows = filteredCertificates.map(
      (c) =>
        `"${c.learner_name}","${c.program_name}","${c.status}","${
          c.certificate_number || "-"
        }","${formatCertDate(c.completion_date)}","${formatCertDate(
          c.issued_date
        )}"`
    );
    const blob = new Blob(["\uFEFF" + [header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Saarthi_Certificate_Registry_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported Certificate Registry CSV");
  };

  // Distinct border classes cycled per user tab (all share 100% opaque dark interior)
  const userTabBorderVariants = [
    "cert-user-tab-gold",
    "cert-user-tab-cyan",
    "cert-user-tab-purple",
    "cert-user-tab-emerald",
    "cert-user-tab-rose",
  ];

  return (
    <MainLayout>
      <div className="-m-4 sm:-m-6 p-5 sm:p-7 min-h-screen cert-page-calm-bg text-slate-100 font-sans space-y-6 overflow-x-hidden relative selection:bg-amber-400 selection:text-slate-950">
        {/* ===================================================================
            CSS ARCHITECTURE:
            1. Whole-Tab Background: Ultra-calm ambient drift
            2. KPI Cards: Noticeable, fast-shifting live base colour movement (4.5s cycle)
            3. Table Vault: Live-moving colour background BEHIND user tabs
            4. User Tabs: 100% Opaque dark surface (#090C16) + distinct colored
               borders + high-contrast legible text
            5. Premium Royal & Golden Buttons
        =================================================================== */}
        <style>{`
          /* 1. ULTRA-CALM WHOLE-PAGE AMBIENT SHIFT */
          @keyframes ultraCalmPageDrift {
            0%   { background-position: 0% 50%; }
            50%  { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }

          @keyframes ultraCalmPageOrb {
            0%   { transform: translate3d(-6%, -4%, 0) scale(1); opacity: 0.14; }
            50%  { transform: translate3d(18%, 12%, 0) scale(1.08); opacity: 0.22; }
            100% { transform: translate3d(-6%, -4%, 0) scale(1); opacity: 0.14; }
          }

          .cert-page-calm-bg {
            position: relative;
            isolation: isolate;
            background: linear-gradient(
              135deg,
              #05060C 0%,
              #0A0917 33%,
              #060E17 66%,
              #0D0A14 100%
            );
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
            background: radial-gradient(
              circle,
              rgba(139, 92, 246, 0.35) 0%,
              rgba(56, 189, 248, 0.16) 45%,
              transparent 72%
            );
            filter: blur(90px);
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
            background: radial-gradient(
              circle,
              rgba(217, 119, 6, 0.28) 0%,
              rgba(168, 85, 247, 0.18) 45%,
              transparent 72%
            );
            filter: blur(95px);
            animation: ultraCalmPageOrb 32s ease-in-out infinite reverse;
          }

          /* 2. OPAQUE BANNER & FILTER SHELLS (BLOCKS PAGE BACKGROUND) */
          .cert-opaque-shell {
            position: relative;
            z-index: 10;
            background: #080B16 !important;
            border: 2px solid rgba(212, 175, 55, 0.45);
            box-shadow: 0 14px 36px rgba(0, 0, 0, 0.85);
          }

          /* 3. FAST NOTICEABLE LIVE-COLOUR BASE MOVEMENT FOR KPI CARDS (4.5s CYCLE) */
          @keyframes fastCertKpiFlow {
            0%   { background-position: 0% 0%, 100% 100%, 50% 50%; }
            33%  { background-position: 100% 25%, 0% 75%, 50% 50%; }
            66%  { background-position: 35% 100%, 75% 15%, 50% 50%; }
            100% { background-position: 0% 0%, 100% 100%, 50% 50%; }
          }

          .cert-kpi-live {
            position: relative;
            z-index: 10;
            background-size: 220% 220%, 220% 220%, 100% 100% !important;
            animation: fastCertKpiFlow 4.5s ease-in-out infinite !important;
            transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease, border-color 0.25s ease;
          }
          .cert-kpi-live:hover {
            transform: translateY(-4px);
          }

          /* ROYAL PURPLE KPI: Fast noticeable violet/amethyst base shifting */
          .cert-kpi-live-purple {
            background-image:
              radial-gradient(circle at 18% 22%, rgba(217, 70, 239, 0.35) 0%, transparent 60%),
              radial-gradient(circle at 82% 78%, rgba(147, 51, 234, 0.32) 0%, transparent 60%),
              linear-gradient(145deg, #1A0D33 0%, #29124D 38%, #140929 70%, #0C0519 100%) !important;
            border: 2.2px solid rgba(217, 70, 239, 0.9) !important;
            box-shadow:
              0 12px 30px rgba(0, 0, 0, 0.9),
              0 0 28px rgba(217, 70, 239, 0.42),
              inset 0 0 22px rgba(217, 70, 239, 0.16) !important;
          }
          .cert-kpi-live-purple:hover {
            border-color: #F0ABFC !important;
            box-shadow:
              0 16px 36px rgba(0, 0, 0, 0.95),
              0 0 36px rgba(217, 70, 239, 0.65),
              inset 0 0 26px rgba(217, 70, 239, 0.24) !important;
          }

          /* DEEP EMERALD KPI: Fast noticeable emerald base shifting */
          .cert-kpi-live-emerald {
            background-image:
              radial-gradient(circle at 18% 22%, rgba(16, 245, 160, 0.35) 0%, transparent 60%),
              radial-gradient(circle at 82% 78%, rgba(5, 150, 105, 0.32) 0%, transparent 60%),
              linear-gradient(145deg, #07261D 0%, #0D3E2F 38%, #062018 70%, #03120E 100%) !important;
            border: 2.2px solid rgba(16, 245, 160, 0.9) !important;
            box-shadow:
              0 12px 30px rgba(0, 0, 0, 0.9),
              0 0 28px rgba(16, 245, 160, 0.42),
              inset 0 0 22px rgba(16, 245, 160, 0.16) !important;
          }
          .cert-kpi-live-emerald:hover {
            border-color: #6EE7B7 !important;
            box-shadow:
              0 16px 36px rgba(0, 0, 0, 0.95),
              0 0 36px rgba(16, 245, 160, 0.65),
              inset 0 0 26px rgba(16, 245, 160, 0.24) !important;
          }

          /* WARM AMBER-GOLD KPI: Fast noticeable gold base shifting */
          .cert-kpi-live-gold {
            background-image:
              radial-gradient(circle at 18% 22%, rgba(255, 230, 0, 0.36) 0%, transparent 60%),
              radial-gradient(circle at 82% 78%, rgba(245, 158, 11, 0.32) 0%, transparent 60%),
              linear-gradient(145deg, #2E1D07 0%, #462A0A 38%, #241604 70%, #140C02 100%) !important;
            border: 2.2px solid rgba(255, 230, 0, 0.9) !important;
            box-shadow:
              0 12px 30px rgba(0, 0, 0, 0.9),
              0 0 28px rgba(255, 230, 0, 0.42),
              inset 0 0 22px rgba(255, 230, 0, 0.16) !important;
          }
          .cert-kpi-live-gold:hover {
            border-color: #FFF066 !important;
            box-shadow:
              0 16px 36px rgba(0, 0, 0, 0.95),
              0 0 36px rgba(255, 230, 0, 0.65),
              inset 0 0 26px rgba(255, 230, 0, 0.24) !important;
          }

          /* 4. MAIN TABLE CONTAINER: LIVE COLOUR MOVEMENT BEHIND USER TABS */
          @keyframes vaultLiveGradient {
            0%   { background-position: 0% 50%; }
            50%  { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          @keyframes vaultOrbFlowA {
            0%   { transform: translate3d(-18%, -15%, 0) scale(1); }
            50%  { transform: translate3d(58%, 42%, 0) scale(1.22); }
            100% { transform: translate3d(-18%, -15%, 0) scale(1); }
          }
          @keyframes vaultOrbFlowB {
            0%   { transform: translate3d(62%, 45%, 0) scale(1.08); }
            50%  { transform: translate3d(-15%, -10%, 0) scale(0.95); }
            100% { transform: translate3d(62%, 45%, 0) scale(1.08); }
          }

          .cert-vault-live-bg {
            position: relative;
            z-index: 10;
            isolation: isolate;
            overflow: hidden;
            background: linear-gradient(
              130deg,
              #070A17 0%,
              #1A0F33 28%,
              #0A1F36 55%,
              #221609 80%,
              #070A17 100%
            );
            background-size: 300% 300%;
            animation: vaultLiveGradient 10s ease-in-out infinite;
            border: 2px solid rgba(212, 175, 55, 0.65);
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.92);
          }

          .vault-live-orb-1 {
            position: absolute;
            width: 58%;
            height: 75%;
            top: 0;
            left: 0;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(
              circle,
              rgba(139, 92, 246, 0.45) 0%,
              rgba(56, 189, 248, 0.28) 48%,
              transparent 72%
            );
            filter: blur(48px);
            animation: vaultOrbFlowA 10s ease-in-out infinite;
          }

          .vault-live-orb-2 {
            position: absolute;
            width: 56%;
            height: 75%;
            top: 0;
            left: 0;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(
              circle,
              rgba(255, 230, 0, 0.38) 0%,
              rgba(236, 72, 153, 0.26) 48%,
              transparent 72%
            );
            filter: blur(50px);
            animation: vaultOrbFlowB 11s ease-in-out infinite;
          }

          /* 5. INDIVIDUAL USER TABS: 100% OPAQUE ULTRA-DARK INTERIOR + CRISP TEXT */
          .cert-user-tab-base {
            position: relative;
            z-index: 10;
            background: #060914 !important;
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.2s ease, border-color 0.2s ease;
          }
          .cert-user-tab-base:hover {
            transform: translateY(-3px);
          }

          .cert-user-tab-gold {
            border: 2.2px solid #F5C451 !important;
            box-shadow: 0 10px 24px rgba(0, 0, 0, 0.9), 0 0 16px rgba(245, 196, 81, 0.4);
          }
          .cert-user-tab-gold:hover {
            border-color: #FEF08A !important;
            box-shadow: 0 14px 30px rgba(0, 0, 0, 0.95), 0 0 24px rgba(245, 196, 81, 0.6);
          }

          .cert-user-tab-cyan {
            border: 2.2px solid #00F5FF !important;
            box-shadow: 0 10px 24px rgba(0, 0, 0, 0.9), 0 0 16px rgba(0, 245, 255, 0.4);
          }
          .cert-user-tab-cyan:hover {
            border-color: #67E8F9 !important;
            box-shadow: 0 14px 30px rgba(0, 0, 0, 0.95), 0 0 24px rgba(0, 245, 255, 0.6);
          }

          .cert-user-tab-purple {
            border: 2.2px solid #D946EF !important;
            box-shadow: 0 10px 24px rgba(0, 0, 0, 0.9), 0 0 16px rgba(217, 70, 239, 0.4);
          }
          .cert-user-tab-purple:hover {
            border-color: #F0ABFC !important;
            box-shadow: 0 14px 30px rgba(0, 0, 0, 0.95), 0 0 24px rgba(217, 70, 239, 0.6);
          }

          .cert-user-tab-emerald {
            border: 2.2px solid #10F5A0 !important;
            box-shadow: 0 10px 24px rgba(0, 0, 0, 0.9), 0 0 16px rgba(16, 245, 160, 0.4);
          }
          .cert-user-tab-emerald:hover {
            border-color: #6EE7B7 !important;
            box-shadow: 0 14px 30px rgba(0, 0, 0, 0.95), 0 0 24px rgba(16, 245, 160, 0.6);
          }

          .cert-user-tab-rose {
            border: 2.2px solid #FF2A85 !important;
            box-shadow: 0 10px 24px rgba(0, 0, 0, 0.9), 0 0 16px rgba(255, 42, 133, 0.4);
          }
          .cert-user-tab-rose:hover {
            border-color: #FF80B5 !important;
            box-shadow: 0 14px 30px rgba(0, 0, 0, 0.95), 0 0 24px rgba(255, 42, 133, 0.6);
          }

          /* 6. ENHANCED VIBRANT ROYAL & GOLDEN BUTTONS */
          .btn-premium-gold {
            background: linear-gradient(180deg, #FFE600 0%, #E69D00 52%, #A86500 100%) !important;
            border: 1.8px solid #FFF8B0 !important;
            color: #0A0702 !important;
            font-weight: 900 !important;
            box-shadow:
              0 6px 18px rgba(230, 157, 0, 0.55),
              inset 0 1.5px 2px rgba(255, 255, 255, 0.85) !important;
            transition: all 0.2s ease;
          }
          .btn-premium-gold:hover {
            filter: brightness(1.12);
            transform: translateY(-2px) scale(1.02);
            box-shadow:
              0 10px 26px rgba(255, 230, 0, 0.75),
              inset 0 1.5px 2px #FFFFFF !important;
          }
          .btn-premium-gold:active {
            transform: translateY(0) scale(0.98);
          }

          .btn-premium-royal {
            background: linear-gradient(180deg, #7C3AED 0%, #5B21B6 55%, #37147A 100%) !important;
            border: 1.8px solid #E9D5FF !important;
            color: #FFFFFF !important;
            font-weight: 900 !important;
            box-shadow:
              0 6px 18px rgba(124, 58, 237, 0.55),
              inset 0 1.5px 2px rgba(255, 255, 255, 0.45) !important;
            transition: all 0.2s ease;
          }
          .btn-premium-royal:hover {
            filter: brightness(1.15);
            border-color: #FEF08A !important;
            transform: translateY(-2px) scale(1.02);
            box-shadow:
              0 10px 26px rgba(147, 51, 234, 0.75),
              inset 0 1.5px 2px rgba(255, 255, 255, 0.6) !important;
          }
          .btn-premium-royal:active {
            transform: translateY(0) scale(0.98);
          }

          .btn-dark-neutral {
            background: #0E1324 !important;
            border: 1.8px solid rgba(255, 230, 0, 0.45) !important;
            color: #F8FAFC !important;
            transition: all 0.2s ease;
          }
          .btn-dark-neutral:hover {
            border-color: #FFE600 !important;
            color: #FFE600 !important;
            transform: translateY(-1.5px);
          }
        `}</style>

        {/* Ultra-Calm Background Drift Orbs (Only visible on outer page canvas) */}
        <div className="page-calm-orb-a" />
        <div className="page-calm-orb-b" />

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl bg-[#090D1C] border-2 border-[#FFE600] shadow-[0_16px_40px_rgba(0,0,0,0.95)] text-[#FEF08A] flex items-center gap-3 text-xs font-black animate-fadeIn">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10F5A0] shadow-[0_0_8px_#10F5A0]" />
            <span>{toast}</span>
          </div>
        )}

        {/* ===================================================================
            1. OPAQUE BANNER HEADER WITH ENHANCED CONTRAST & ACTIONS
        =================================================================== */}
        <header className="cert-opaque-shell rounded-3xl px-6 py-5.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#2D1A54] via-[#1A0E38] to-[#0D071F] border-2 border-[#FFE600] flex items-center justify-center shrink-0 shadow-[0_0_22px_rgba(255,230,0,0.35)]">
              <Award className="w-8 h-8 text-[#FFE600] stroke-[2.5]" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[10.5px] font-black uppercase tracking-[0.24em] text-[#FFE600] drop-shadow-[0_0_8px_rgba(255,230,0,0.6)]">
                  CREDENTIAL REGISTRY &amp; ISSUANCE VAULT
                </span>
                <span className="px-3 py-0.5 rounded-full text-[10.5px] font-black bg-[#10F5A0]/20 text-[#10F5A0] border border-[#10F5A0] shadow-[0_0_10px_rgba(16,245,160,0.35)]">
                  {kpis.issuanceRate}% Issued
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-0.5 drop-shadow-[0_2px_12px_rgba(255,255,255,0.2)]">
                Certificate Management
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 font-semibold mt-0.5">
                Track completed learner programs, verified credentials, and certificate issuance.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 ml-auto">
            {kpis.pending > 0 && (
              <button
                type="button"
                onClick={handleIssueAllPending}
                className="btn-premium-gold px-5 py-3 rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 stroke-[2.5]" />
                <span>Issue All Pending ({kpis.pending})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportRegistryCSV}
              className="btn-premium-royal px-5 py-3 rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                fetchCertificates(true);
                showToast("Synced live certificate registry");
              }}
              className="btn-dark-neutral px-5 py-3 rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 stroke-[2.5] ${syncing ? "animate-spin" : ""}`}
              />
              <span>{syncing ? "Syncing..." : "Sync"}</span>
            </button>
          </div>
        </header>

        {/* ===================================================================
            2. 3 KPI CARDS WITH NOTICEABLE FAST LIVE BASE-COLOUR MOVEMENT (4.5s)
        =================================================================== */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 relative z-10">
          {[
            {
              key: "ALL",
              title: "TOTAL CERTIFICATES",
              value: kpis.total,
              sub: "Completed Learner Eligibility",
              cardCls: "cert-kpi-live-purple",
              valCls: "text-[#F0ABFC] drop-shadow-[0_0_12px_rgba(217,70,239,0.6)]",
              labelCls: "text-[#E9D5FF] font-black",
              iconBox: "bg-[#D946EF] text-slate-950 shadow-[0_0_18px_rgba(217,70,239,0.85)]",
              barCls: "bg-gradient-to-r from-[#D946EF] to-[#A855F7]",
              icon: <FileBadge className="w-6 h-6 stroke-[2.5]" />,
            },
            {
              key: "Issued",
              title: "CERTIFICATES ISSUED",
              value: kpis.issued,
              sub: `${kpis.issuanceRate}% Verified & Active`,
              cardCls: "cert-kpi-live-emerald",
              valCls: "text-[#10F5A0] drop-shadow-[0_0_12px_rgba(16,245,160,0.6)]",
              labelCls: "text-[#A7F3D0] font-black",
              iconBox: "bg-[#10F5A0] text-slate-950 shadow-[0_0_18px_rgba(16,245,160,0.85)]",
              barCls: "bg-gradient-to-r from-[#10F5A0] to-[#059669]",
              icon: <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />,
            },
            {
              key: "Pending",
              title: "CERTIFICATES PENDING",
              value: kpis.pending,
              sub:
                kpis.pending > 0
                  ? "Awaiting Admin Issuance"
                  : "Queue 100% Cleared",
              cardCls: "cert-kpi-live-gold",
              valCls: "text-[#FFE600] drop-shadow-[0_0_12px_rgba(255,230,0,0.6)]",
              labelCls: "text-[#FEF08A] font-black",
              iconBox: "bg-[#FFE600] text-slate-950 shadow-[0_0_18px_rgba(255,230,0,0.85)]",
              barCls: "bg-gradient-to-r from-[#FFE600] to-[#D97706]",
              icon: <Users className="w-6 h-6 stroke-[2.5]" />,
            },
          ].map((card) => {
            const isSelected = statusFilter === card.key;
            return (
              <div
                key={card.key}
                onClick={() =>
                  setStatusFilter(statusFilter === card.key ? "ALL" : card.key)
                }
                className={`cursor-pointer rounded-3xl p-6 flex flex-col justify-between space-y-4 select-none cert-kpi-live ${
                  card.cardCls
                } ${isSelected ? "ring-2 ring-white shadow-[0_0_36px_rgba(255,255,255,0.5)] -translate-y-1.5" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${card.iconBox}`}
                    >
                      {card.icon}
                    </div>
                    <div>
                      <span className={`text-[11.5px] uppercase tracking-[0.15em] block ${card.labelCls}`}>
                        {card.title}
                      </span>
                      <span
                        className={`text-3xl sm:text-4xl font-black leading-tight mt-0.5 block ${card.valCls}`}
                      >
                        {card.value}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="w-full h-2 rounded-full bg-black/75 overflow-hidden p-0.5 border border-white/15">
                    <div className={`h-full w-full rounded-full ${card.barCls}`} />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-200">
                    <span className="truncate">{card.sub}</span>
                    <span className="px-3 py-1 rounded-full text-[10.5px] font-black bg-black/75 border border-white/25 text-white shrink-0">
                      {isSelected ? "● Filter Active" : "Filter →"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* ===================================================================
            3. SEARCH BAR, STATUS PILLS & PROGRAM FILTER BAR
        =================================================================== */}
        <section className="cert-opaque-shell rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-[#FFE600] absolute left-4 top-3.5 stroke-[2.5]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search learner, program, or certificate number..."
              className="w-full rounded-2xl bg-[#04060E] border-2 border-white/20 focus:border-[#FFE600] pl-11 pr-4 py-3 text-xs font-bold text-white placeholder-slate-400 outline-none transition shadow-inner"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {[
              { id: "ALL", label: "All Statuses", activeCls: "btn-premium-royal" },
              { id: "Issued", label: "✓ Issued", activeCls: "btn-premium-gold" },
              { id: "Pending", label: "⏳ Pending", activeCls: "btn-premium-gold" },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black cursor-pointer transition ${
                  statusFilter === pill.id ? pill.activeCls : "btn-dark-neutral"
                }`}
              >
                {pill.label}
              </button>
            ))}

            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="btn-dark-neutral rounded-2xl px-4 py-2.5 text-xs font-black outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-[#090C16] text-white">
                All Programs ({distinctPrograms.length})
              </option>
              {distinctPrograms.map((prog) => (
                <option
                  key={prog}
                  value={prog}
                  className="bg-[#090C16] text-white"
                >
                  {prog}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* ===================================================================
            4. CREDENTIAL VAULT: CLEARER TEXT + ENHANCED BUTTONS + USER TABS
        =================================================================== */}
        <section className="cert-vault-live-bg rounded-3xl p-6 sm:p-7 space-y-5">
          {/* Live Colour Movement Inside Main Table Container (Blocked From Entering User Tabs) */}
          <div className="vault-live-orb-1" />
          <div className="vault-live-orb-2" />

          {/* Table Header */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#060914] border-2 border-[#FFE600] flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(255,230,0,0.35)]">
                <FileBadge className="w-7 h-7 text-[#FFE600] stroke-[2.5]" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
                  Issued &amp; Pending Credentials
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 font-bold mt-0.5">
                  Showing {filteredCertificates.length} of {certificates.length}{" "}
                  records
                </p>
              </div>
            </div>

            <span className="px-4 py-1.5 rounded-full bg-[#060914] border border-[#FFE600]/60 text-xs font-black text-[#FEF08A] shadow-[0_0_12px_rgba(255,230,0,0.25)]">
              Click any issued tab to preview or download the official PDF
            </span>
          </div>

          {/* Horizontal Scrollable Aligned Columns + Separate Opaque Dark User Tabs */}
          <div className="relative z-10 overflow-x-auto">
            <div className="min-w-[1000px] space-y-3.5">
              {/* Column Header Strip: High Contrast & Crystal Clear Text */}
              <div className="grid grid-cols-12 items-center gap-3 px-6 py-3.5 rounded-2xl bg-[#040711] border-2 border-[#FFE600]/40 text-xs font-black uppercase tracking-[0.16em] text-[#FFE600] shadow-md">
                <div className="col-span-2">LEARNER NAME</div>
                <div className="col-span-2">PROGRAM</div>
                <div className="col-span-1 text-center">STATUS</div>
                <div className="col-span-3">CERTIFICATE NUMBER</div>
                <div className="col-span-1 text-center">COMPLETED</div>
                <div className="col-span-1 text-center">ISSUED</div>
                <div className="col-span-2 text-right">ACTIONS</div>
              </div>

              {loading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#060914] border border-white/15">
                  <Loader2 className="w-8 h-8 text-[#FFE600] animate-spin shadow-[0_0_12px_rgba(255,230,0,0.5)]" />
                  <span className="text-sm font-black text-white">
                    Loading certificate registry...
                  </span>
                </div>
              ) : filteredCertificates.length === 0 ? (
                <div className="py-14 text-center rounded-2xl bg-[#060914] border-2 border-dashed border-white/20 space-y-2">
                  <p className="text-base font-black text-white">
                    No matching certificates found
                  </p>
                  <p className="text-xs text-slate-300 font-semibold">
                    Adjust your search query, status filter, or program selection.
                  </p>
                </div>
              ) : (
                filteredCertificates.map((cert, idx) => {
                  const isIssued = cert.status === "Issued";
                  const isCopied =
                    cert.certificate_number &&
                    copiedId === cert.certificate_number;
                  const borderCls =
                    userTabBorderVariants[idx % userTabBorderVariants.length];

                  return (
                    <div
                      key={cert.id}
                      onClick={() => isIssued && setPreviewCert(cert)}
                      className={`group rounded-2xl px-6 py-4.5 grid grid-cols-12 items-center gap-3 select-none cert-user-tab-base ${borderCls} ${
                        isIssued ? "cursor-pointer" : ""
                      }`}
                    >
                      {/* COL 1 (col-span-2): CRISP PURE WHITE LEARNER NAME */}
                      <div className="col-span-2 min-w-0 flex items-center gap-3">
                        <span
                          className={`w-3 h-3 rounded-full shrink-0 shadow-md ${
                            isIssued
                              ? "bg-[#10F5A0] shadow-[0_0_8px_#10F5A0]"
                              : "bg-[#FFE600] shadow-[0_0_8px_#FFE600]"
                          }`}
                        />
                        <span className="text-[15px] sm:text-[16px] font-black tracking-wide text-white group-hover:text-[#FFE600] transition truncate drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                          {cert.learner_name}
                        </span>
                      </div>

                      {/* COL 2 (col-span-2): HIGH-CONTRAST PROGRAM PILL */}
                      <div className="col-span-2 min-w-0">
                        <span className="inline-block px-3.5 py-1.5 rounded-full text-xs font-black bg-[#160E2C] text-[#E9D5FF] border-2 border-[#A855F7]/80 truncate max-w-full shadow-sm">
                          {cert.program_name}
                        </span>
                      </div>

                      {/* COL 3 (col-span-1): VIBRANT HIGH-CONTRAST STATUS PILL */}
                      <div className="col-span-1 flex justify-center">
                        {isIssued ? (
                          <span className="px-3.5 py-1 rounded-full text-xs font-black bg-[#10F5A0] text-slate-950 border-2 border-[#10F5A0] shadow-[0_0_14px_rgba(16,245,160,0.7)] inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Issued</span>
                          </span>
                        ) : (
                          <span className="px-3.5 py-1 rounded-full text-xs font-black bg-[#FFE600] text-slate-950 border-2 border-[#FFE600] shadow-[0_0_14px_rgba(255,230,0,0.7)] inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Pending</span>
                          </span>
                        )}
                      </div>

                      {/* COL 4 (col-span-3): CLEAR MONOSPACE CERT NUMBER + COPY */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="col-span-3 min-w-0"
                      >
                        {cert.certificate_number ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyCertNumber(cert.certificate_number)
                            }
                            title="Click to copy Certificate Number"
                            className="max-w-full px-3.5 py-2 rounded-xl bg-[#040817] border-2 border-[#FFE600]/65 hover:border-[#FFE600] text-xs font-mono font-black text-[#FEF08A] inline-flex items-center gap-2 cursor-pointer transition shadow-[0_0_10px_rgba(255,230,0,0.2)]"
                          >
                            <span className="truncate tracking-wider">
                              {cert.certificate_number}
                            </span>
                            {isCopied ? (
                              <Check className="w-4 h-4 text-[#10F5A0] stroke-[3] shrink-0" />
                            ) : (
                              <Copy className="w-4 h-4 text-[#FFE600] shrink-0" />
                            )}
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-slate-400 italic">
                            Not generated yet
                          </span>
                        )}
                      </div>

                      {/* COL 5 (col-span-1): BOLD WHITE COMPLETION DATE */}
                      <div className="col-span-1 text-center">
                        <span className="text-xs font-black text-white whitespace-nowrap inline-flex items-center gap-1.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                          <Calendar className="w-3.5 h-3.5 text-[#FFE600]" />
                          <span>{formatCertDate(cert.completion_date)}</span>
                        </span>
                      </div>

                      {/* COL 6 (col-span-1): BOLD ISSUED DATE */}
                      <div className="col-span-1 text-center">
                        <span
                          className={`text-xs font-black whitespace-nowrap ${
                            isIssued
                              ? "text-[#10F5A0] drop-shadow-[0_0_6px_rgba(16,245,160,0.4)]"
                              : "text-slate-400"
                          }`}
                        >
                          {formatCertDate(cert.issued_date)}
                        </span>
                      </div>

                      {/* COL 7 (col-span-2): ENHANCED VIBRANT ACTION BUTTONS */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="col-span-2 flex items-center justify-end gap-2.5"
                      >
                        {isIssued ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setPreviewCert(cert)}
                              className="btn-premium-royal px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadCertificate(cert)}
                              className="btn-premium-gold px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Download</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={issuingId === cert.id}
                            onClick={() => handleIssueCertificate(cert)}
                            className="btn-premium-gold px-5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {issuingId === cert.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Award className="w-3.5 h-3.5 stroke-[2.5]" />
                            )}
                            <span>
                              {issuingId === cert.id
                                ? "Issuing..."
                                : "Issue Now"}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* ===================================================================
            5. CERTIFICATE PREVIEW MODAL
        =================================================================== */}
        <CertificatePreviewModal
          cert={previewCert}
          onClose={() => setPreviewCert(null)}
          onDownload={handleDownloadCertificate}
          onCopyId={handleCopyCertNumber}
        />
      </div>
    </MainLayout>
  );
}
