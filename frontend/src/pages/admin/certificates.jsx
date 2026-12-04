/* eslint-disable react-hooks/set-state-in-effect */
import "./AttritionKpiCards.css";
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
  Layers,
  ShieldCheck,
} from "lucide-react";
import MainLayout from "../../layout/mainLayout";
import api from "../../utils/axios";
import ThemeToggleButton from "../../components/ui/ThemeToggleButton";
import { usePageTheme } from "../../utils/usePageTheme";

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

// Fallback printable certificate generator matching official Certificate Of Appreciation template
function openPrintableCertificate(cert) {
  const win = window.open("", "_blank", "width=1080,height=800");
  if (!win) {
    window.print();
    return;
  }

  const certNum = cert.certificate_number || "PENDING-VERIFICATION";
  const issueDate = formatCertDate(cert.issued_date || cert.completion_date);

  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>Certificate - ${cert.learner_name}</title>
        <style>
          @page { size: 1000px 750px; margin: 0; }
          * { box-sizing: border-box; }
          html, body {
            margin: 0;
            padding: 0;
            background: #ffffff;
            font-family: "Times New Roman", serif;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
          }
          .certificate {
            position: relative;
            width: 1000px;
            height: 750px;
            overflow: hidden;
            background: white;
          }
          .certificate-bg {
            position: absolute;
            left: 0;
            top: 0;
            width: 1000px;
            height: 750px;
            object-fit: fill;
            z-index: 1;
          }
          .sample-text-cover {
            position: absolute;
            left: 245px;
            top: 300px;
            width: 570px;
            height: 185px;
            background: white;
            z-index: 5;
          }
          .old-program-period-cover {
            position: absolute;
            left: 245px;
            top: 430px;
            width: 570px;
            height: 70px;
            background: white;
            z-index: 5;
          }
          .old-date-cover {
            position: absolute;
            left: 610px;
            top: 645px;
            width: 330px;
            height: 48px;
            background: white;
            clip-path: polygon(0 0, 100% 0, 88% 100%, 0 100%);
            z-index: 5;
          }
          .certificate-number-cover {
            position: absolute;
            left: 780px;
            top: 720px;
            width: 205px;
            height: 18px;
            background: white;
            z-index: 5;
          }
          .content {
            position: absolute;
            left: 245px;
            top: 300px;
            width: 570px;
            text-align: center;
            z-index: 10;
            color: #111111;
          }
          .awarded { font-size: 20px; font-style: italic; margin-bottom: 8px; }
          .recipient { font-size: 31px; font-weight: bold; font-style: italic; line-height: 1.15; margin-bottom: 8px; }
          .program { font-size: 21px; font-weight: bold; font-style: italic; line-height: 1.2; margin-bottom: 7px; }
          .completion { font-size: 18px; font-style: italic; line-height: 1.25; }
          .date {
            position: absolute;
            left: 635px;
            top: 645px;
            font-size: 17px;
            font-style: italic;
            white-space: nowrap;
            z-index: 20;
            color: #111111;
          }
          .certificate-number {
            position: absolute;
            right: 20px;
            bottom: 7px;
            font-family: Arial, sans-serif;
            font-size: 8px;
            color: #555;
            white-space: nowrap;
            z-index: 20;
          }
          @media print {
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          }
        </style>
      </head>
      <body>
        <div class="certificate">
          <img src="/certificate_template.jpg" class="certificate-bg" alt="Certificate Template" />
          <div class="sample-text-cover"></div>
          <div class="old-program-period-cover"></div>
          <div class="old-date-cover"></div>
          <div class="certificate-number-cover"></div>
          <div class="content">
            <div class="awarded">awarded to</div>
            <div class="recipient">${cert.learner_name}</div>
            <div class="program">${cert.program_name}</div>
            <div class="completion">For the successful completion of the program</div>
          </div>
          <div class="date">Date: ${issueDate}</div>
          <div class="certificate-number">Certificate No: ${certNum}</div>
        </div>
        <script>
          window.onload = function() { setTimeout(function() { window.print(); }, 350); };
        </script>
      </body>
    </html>
  `);
  win.document.close();
}

export default function CertificateManagement() {
  const { isLight, toggleTheme } = usePageTheme();
  const [rawRecords, setRawRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [issuingId, setIssuingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [viewingId, setViewingId] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // 'ALL' | 'Issued' | 'Pending'
  const [programFilter, setProgramFilter] = useState("ALL");
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  };

  // ============================================================================
  // BACKEND INTEGRATION: CONNECTED TO /certificates/admin + MULTI-ENDPOINT FALLBACK
  // ============================================================================
  const fetchCertificates = useCallback(async (isRefresh = false) => {
    if (isRefresh) setSyncing(true);
    else setLoading(true);

    // 1. Primary: Direct admin certificate registry endpoint
    try {
      const res = await api.get("/certificates/admin", {
        params: { _t: Date.now() },
      });
      const list = res.data?.certificates;
      if (Array.isArray(list)) {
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
            id: item.id ?? item.certificate_id ?? idx + 1,
            certificate_id: item.certificate_id ?? (typeof item.id === "number" ? item.id : null),
            user_id: item.user_id,
            program_id: item.program_id,
            progress_id: item.progress_id,
            learner_name:
              item.learner_name ||
              item.recipient_name ||
              item.user_name ||
              item.full_name ||
              `Learner #${idx + 1}`,
            program_name:
              item.program_name ||
              item.program_title ||
              item.program ||
              item.course_name ||
              "Enterprise Program",
            status: cleanStatus,
            certificate_number: certNum,
            completion_date: item.completion_date || item.completed_at || "-",
            issued_date:
              item.issued_date ||
              item.issued_at ||
              (cleanStatus === "Issued" ? item.completion_date : null),
            download_url:
              item.download_url ||
              (item.certificate_id ? `/certificates/${item.certificate_id}/file` : null),
          };
        });
        setRawRecords(normalized);
        setLoading(false);
        setSyncing(false);
        return;
      }
    } catch (e) {
      console.warn("Primary /certificates/admin fetch failed, attempting multi-source aggregate:", e);
    }

    // 2. Secondary: Multi-source aggregate query across /users, /programs, /learner/progress, /certificates/user
    try {
      const [usersRes, progsRes] = await Promise.all([
        api.get("/users"),
        api.get("/programs"),
      ]);

      const LEARNER_ROLE_IDS = [3, 4, 5, 6, 7];
      const users = (usersRes.data || []).filter((u) =>
        LEARNER_ROLE_IDS.includes(Number(u.role_id))
      );
      const programs = progsRes.data || [];
      const programNames = new Map(
        programs.map((p) => [String(p.id), p.name])
      );

      const aggregated = await Promise.all(
        users.map(async (user) => {
          try {
            const [progRes, certsRes] = await Promise.all([
              api.get(`/learner/progress/${user.user_id}`).catch(() => ({ data: [] })),
              api.get(`/certificates/user/${user.user_id}`).catch(() => ({ data: { certificates: [] } })),
            ]);

            const progress = Array.isArray(progRes.data) ? progRes.data : [];
            const userCerts = certsRes.data?.certificates || [];
            const rows = [];

            userCerts.forEach((c) => {
              rows.push({
                id: `cert-${c.id}`,
                certificate_id: c.id,
                user_id: user.user_id,
                program_id: c.program_id,
                progress_id: null,
                learner_name: c.recipient_name || user.full_name,
                program_name: c.program_name || "Enterprise Program",
                status: "Issued",
                certificate_number: c.certificate_number,
                completion_date: c.completion_date,
                issued_date: c.issued_at,
                download_url: `/certificates/${c.id}/file`,
              });
            });

            progress
              .filter(
                (item) =>
                  item.status === "Completed" ||
                  item.completed ||
                  (item.completed_percentage ?? 0) >= 100
              )
              .forEach((item) => {
                const hasCert = userCerts.some(
                  (c) => String(c.program_id) === String(item.program_id)
                );
                if (!hasCert) {
                  rows.push({
                    id: `prog-${item.id || `${user.user_id}-${item.program_id}`}`,
                    progress_id: item.id,
                    certificate_id: null,
                    user_id: user.user_id,
                    program_id: item.program_id,
                    learner_name: user.full_name || `Learner #${user.user_id}`,
                    program_name:
                      programNames.get(String(item.program_id)) ||
                      `Program ${item.program_id}`,
                    status: "Pending",
                    certificate_number: null,
                    completion_date: item.completed_at || "-",
                    issued_date: null,
                    download_url: null,
                  });
                }
              });

            return rows;
          } catch {
            return [];
          }
        })
      );

      const flat = aggregated.flat();
      if (flat.length > 0) {
        setRawRecords(flat);
        setLoading(false);
        setSyncing(false);
        return;
      }
    } catch (e) {
      console.warn("Multi-source aggregate fallback failed:", e);
    }

    setLoading(false);
    setSyncing(false);
  }, []);

  useEffect(() => {
    fetchCertificates(false);
  }, [fetchCertificates]);

  const certificates = rawRecords;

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
    navigator.clipboard?.writeText(certNum).catch(() => { });
    setCopiedId(certNum);
    showToast(`Copied ${certNum} to clipboard`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // ============================================================================
  // ISSUE CERTIFICATE: CONNECTED TO BACKEND /certificates/admin/issue
  // ============================================================================
  const handleIssueCertificate = async (cert) => {
    setIssuingId(cert.id);
    const newCode = generateCertificateCode(cert.id);

    try {
      await api.post("/certificates/admin/issue", {
        user_id: cert.user_id,
        program_id: cert.program_id,
        progress_id: cert.progress_id,
        certificate_number: newCode,
      });
      showToast(`Issued certificate to ${cert.learner_name}`);
      await fetchCertificates(true);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to issue certificate on backend database.";
      showToast(`⚠️ ${msg}`);
    } finally {
      setIssuingId(null);
    }
  };

  const handleIssueAllPending = async () => {
    const pendingList = certificates.filter((c) => c.status !== "Issued");
    if (pendingList.length === 0) {
      showToast("All completed learners already have issued certificates.");
      return;
    }
    showToast(`Issuing ${pendingList.length} pending certificate(s)...`);

    try {
      await Promise.all(
        pendingList.map((c) =>
          api.post("/certificates/admin/issue", {
            user_id: c.user_id,
            program_id: c.program_id,
            progress_id: c.progress_id,
          })
        )
      );
      await fetchCertificates(true);
      showToast(`Successfully issued ${pendingList.length} certificate(s)`);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to issue pending certificates on backend.";
      showToast(`⚠️ ${msg}`);
    }
  };

  // ============================================================================
  // VIEW ORIGINAL CERTIFICATE (OPENS OFFICIAL BACKEND PDF / FILE IN NEW TAB)
  // ============================================================================
  const handleViewCertificate = async (cert) => {
    const certId =
      cert.certificate_id ||
      (typeof cert.id === "number"
        ? cert.id
        : String(cert.id).replace(/\D+/g, ""));
    setViewingId(cert.id);
    showToast(`Opening original certificate for ${cert.learner_name}...`);

    try {
      // 1. Fetch official PDF file binary directly from backend
      if (certId) {
        const res = await api.get(`/certificates/${certId}/file`, {
          responseType: "blob",
          params: { _t: Date.now() },
        });
        if (res.data && res.data.size > 0) {
          const blob = new Blob([res.data], { type: "application/pdf" });
          const blobUrl = URL.createObjectURL(blob);
          window.open(blobUrl, "_blank");
          setViewingId(null);
          return;
        }
      }
    } catch (err) {
      console.warn("Direct PDF file fetch failed, checking download URL route:", err);
    }

    try {
      // 2. Fetch via download endpoint redirect/signed URL
      if (certId) {
        const downloadRes = await api.get(`/certificates/${certId}/download`, {
          params: { _t: Date.now() },
        });
        const dlUrl = downloadRes.data?.download_url;
        if (dlUrl) {
          if (dlUrl.startsWith("http")) {
            window.open(dlUrl, "_blank");
            setViewingId(null);
            return;
          }
          const fullRes = await api.get(dlUrl, {
            responseType: "blob",
            params: { _t: Date.now() },
          });
          if (fullRes.data && fullRes.data.size > 0) {
            const blob = new Blob([fullRes.data], { type: "application/pdf" });
            const blobUrl = URL.createObjectURL(blob);
            window.open(blobUrl, "_blank");
            setViewingId(null);
            return;
          }
        }
      }
    } catch (err) {
      console.warn("Download endpoint route failed, using official print template fallback:", err);
    }

    // 3. Fallback: Open official Certificate Of Appreciation printable template
    openPrintableCertificate(cert);
    setViewingId(null);
  };

  // ============================================================================
  // DOWNLOAD ORIGINAL CERTIFICATE (DOWNLOADS OFFICIAL BACKEND PDF BINARY)
  // ============================================================================
  const handleDownloadCertificate = async (cert) => {
    const certId =
      cert.certificate_id ||
      (typeof cert.id === "number"
        ? cert.id
        : String(cert.id).replace(/\D+/g, ""));
    setDownloadingId(cert.id);
    showToast(`Downloading original certificate for ${cert.learner_name}...`);

    try {
      // 1. Try downloading direct binary from /certificates/{id}/file
      if (certId) {
        const res = await api.get(`/certificates/${certId}/file`, {
          responseType: "blob",
          params: { _t: Date.now() },
        });
        if (res.data && res.data.size > 0) {
          const blob = new Blob([res.data], { type: "application/pdf" });
          const blobUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = blobUrl;
          link.download = `certificate-${cert.certificate_number || certId}.pdf`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(blobUrl);
          showToast(`Downloaded original certificate for ${cert.learner_name}`);
          setDownloadingId(null);
          return;
        }
      }
    } catch (err) {
      console.warn("Direct PDF file download failed, attempting via download route:", err);
    }

    try {
      // 2. Try download metadata route
      if (certId) {
        const downloadRes = await api.get(`/certificates/${certId}/download`);
        const dlUrl = downloadRes.data?.download_url;
        if (dlUrl) {
          if (dlUrl.startsWith("http")) {
            const link = document.createElement("a");
            link.href = dlUrl;
            link.download = `certificate-${cert.certificate_number || certId}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setDownloadingId(null);
            return;
          }
          const res = await api.get(dlUrl, { responseType: "blob" });
          if (res.data && res.data.size > 0) {
            const blob = new Blob([res.data], { type: "application/pdf" });
            const blobUrl = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = blobUrl;
            link.download = `certificate-${cert.certificate_number || certId}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(blobUrl);
            showToast(`Downloaded original certificate for ${cert.learner_name}`);
            setDownloadingId(null);
            return;
          }
        }
      }
    } catch (err) {
      console.warn("Download endpoint route failed:", err);
    }

    // 3. Fallback: Printable template
    openPrintableCertificate(cert);
    showToast(`Prepared printable certificate for ${cert.learner_name}`);
    setDownloadingId(null);
  };

  const handleExportRegistryCSV = () => {
    const header =
      "Learner Name,Program,Status,Certificate Number,Completion Date,Issued Date";
    const rows = filteredCertificates.map(
      (c) =>
        `"${c.learner_name}","${c.program_name}","${c.status}","${c.certificate_number || "-"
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

  // Distinct bright crisp border per opaque user tab (Dark Vault vs Light Parchment Ledger)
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
        className={`-m-4 sm:-m-6 p-5 sm:p-7 min-h-screen font-sans space-y-6 overflow-x-hidden relative transition-colors duration-200 ${isLight
            ? "bg-[#F7EFE0] text-[#1C1917] selection:bg-amber-200 selection:text-amber-950"
            : "cert-page-calm-bg text-slate-100 selection:bg-amber-400 selection:text-slate-950"
          }`}
      >
        {/* ===================================================================
            FINALIZED CERTIFICATE MANAGEMENT CSS ARCHITECTURE:
            1. Outer Page Background: Ultra-calm ambient drift (blocked from
               entering banner, KPI cards, search bar, and user tabs)
            2. Rich Base-Colour KPI Cards (Purple, Emerald, Gold) with gentle
               fading & drifting colour movement for realness
            3. Main Table Container: HIGH-VISIBILITY SEQUENTIAL 16-SECOND
               ONE-COLOUR-AT-A-TIME MOVEMENT (Violet -> Cyan -> Gold -> Emerald)
            4. High-Contrast Crisp Borders on All Tabs + Opaque Dark User Tabs
            5. Razor-Sharp, Zero-Blur Royal & Golden Buttons
        =================================================================== */}
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&display=swap');

          .font-cert-serif {
            font-family: "Playfair Display", Georgia, Cambria, "Times New Roman", serif;
          }

          /* LIGHT MODE: DENSE 4-SIDED ANTIQUE BRONZE HERO BORDER & DARK CREAM TEXTURED TABS */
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
              repeating-linear-gradient(
                135deg,
                rgba(154, 104, 24, 0.065) 0px,
                rgba(154, 104, 24, 0.065) 1px,
                transparent 1px,
                transparent 5px
              ),
              repeating-linear-gradient(
                45deg,
                rgba(255, 255, 255, 0.34) 0px,
                rgba(255, 255, 255, 0.34) 1px,
                transparent 1px,
                transparent 6px
              ),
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

          /* 1. ULTRA-CALM WHOLE-PAGE AMBIENT DRIFT */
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
            background: linear-gradient(
              135deg,
              #05060C 0%,
              #0A0917 34%,
              #060E17 67%,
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
              rgba(139, 92, 246, 0.34) 0%,
              rgba(56, 189, 248, 0.14) 45%,
              transparent 72%
            );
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
            background: radial-gradient(
              circle,
              rgba(217, 119, 6, 0.26) 0%,
              rgba(168, 85, 247, 0.16) 45%,
              transparent 72%
            );
            filter: blur(96px);
            animation: ultraCalmPageOrb 32s ease-in-out infinite reverse;
          }

          /* 2. HIGH-CONTRAST OPAQUE HEADER & FILTER SHELLS */
          .cert-banner-shell {
            position: relative;
            z-index: 10;
            background: linear-gradient(135deg, #0D1020 0%, #090C18 60%, #110F1A 100%) !important;
            border: 3px solid #FACC15 !important;
            box-shadow:
              0 16px 38px rgba(0, 0, 0, 0.85),
              inset 0 1px 0 rgba(254, 249, 195, 0.28);
          }

          .cert-filter-shell {
            position: relative;
            z-index: 10;
            background: #0B0F1E !important;
            border: 2px solid rgba(165, 180, 252, 0.65) !important;
            box-shadow:
              0 14px 34px rgba(0, 0, 0, 0.8),
              inset 0 1px 0 rgba(255, 255, 255, 0.18);
          }

          /* ===================================================================
             1. STREAK MANAGEMENT NEON GLOW BORDER ANIMATIONS
             (Luminous pulsating neon borders & soft ambient inner/outer light)
          =================================================================== */
          @keyframes tabGlowPurple {
            0%, 100% {
              border-color: #C04BFF;
              box-shadow: 0 0 12px rgba(192, 75, 255, 0.44), inset 0 0 14px rgba(192, 75, 255, 0.18);
            }
            50% {
              border-color: #F0C2FF;
              box-shadow: 0 0 24px rgba(192, 75, 255, 0.85), inset 0 0 22px rgba(192, 75, 255, 0.3);
            }
          }

          @keyframes tabGlowGreen {
            0%, 100% {
              border-color: #00FF9D;
              box-shadow: 0 0 12px rgba(0, 255, 157, 0.4), inset 0 0 14px rgba(0, 255, 157, 0.16);
            }
            50% {
              border-color: #B8FFE3;
              box-shadow: 0 0 24px rgba(0, 255, 157, 0.8), inset 0 0 22px rgba(0, 255, 157, 0.28);
            }
          }

          @keyframes tabGlowGold {
            0%, 100% {
              border-color: #FFE600;
              box-shadow: 0 0 12px rgba(255, 230, 0, 0.4), inset 0 0 14px rgba(255, 230, 0, 0.16);
            }
            50% {
              border-color: #FFF8B0;
              box-shadow: 0 0 24px rgba(255, 230, 0, 0.8), inset 0 0 22px rgba(255, 230, 0, 0.28);
            }
          }

          @keyframes tabGlowCyan {
            0%, 100% {
              border-color: #00F5FF;
              box-shadow: 0 0 12px rgba(0, 245, 255, 0.42), inset 0 0 14px rgba(0, 245, 255, 0.16);
            }
            50% {
              border-color: #B8FFFF;
              box-shadow: 0 0 24px rgba(0, 245, 255, 0.82), inset 0 0 22px rgba(0, 245, 255, 0.28);
            }
          }

          /* ===================================================================
             2. NEON USER TABS (TRANSLUCENT GLASS + LIVE PULSING BORDERS)
          =================================================================== */
          .neon-user-tab-purple,
          .neon-user-tab-green,
          .neon-user-tab-gold,
          .neon-user-tab-cyan {
            position: relative;
            border-width: 2px;
            border-style: solid;
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
              background 0.2s ease, filter 0.2s ease, box-shadow 0.2s ease;
          }

          .neon-user-tab-purple {
            background: linear-gradient(115deg, rgba(176, 38, 255, 0.16) 0%, rgba(9, 4, 22, 0.65) 58%, rgba(124, 58, 237, 0.16) 100%);
            animation: tabGlowPurple 3.4s ease-in-out infinite;
          }
          .neon-user-tab-purple:hover {
            transform: translateY(-2px);
            filter: brightness(1.12);
          }

          .neon-user-tab-green {
            background: linear-gradient(115deg, rgba(0, 255, 157, 0.14) 0%, rgba(3, 14, 14, 0.65) 58%, rgba(0, 212, 170, 0.14) 100%);
            animation: tabGlowGreen 3.4s ease-in-out infinite;
          }
          .neon-user-tab-green:hover {
            transform: translateY(-2px);
            filter: brightness(1.12);
          }

          .neon-user-tab-gold {
            background: linear-gradient(115deg, rgba(255, 230, 0, 0.13) 0%, rgba(16, 12, 3, 0.65) 58%, rgba(255, 136, 0, 0.14) 100%);
            animation: tabGlowGold 3.4s ease-in-out infinite;
          }
          .neon-user-tab-gold:hover {
            transform: translateY(-2px);
            filter: brightness(1.12);
          }

          .neon-user-tab-cyan {
            background: linear-gradient(115deg, rgba(0, 245, 255, 0.14) 0%, rgba(3, 10, 24, 0.65) 58%, rgba(0, 153, 255, 0.14) 100%);
            animation: tabGlowCyan 3.4s ease-in-out infinite;
          }
          .neon-user-tab-cyan:hover {
            transform: translateY(-2px);
            filter: brightness(1.12);
          }

          /* ===================================================================
             3. SIGNATURE TOP-RIM SPECULAR FLARE (MATCHES USER ATTACHMENT)
          =================================================================== */
          .card-top-glint-wrap {
            position: absolute;
            top: -2px;
            left: 50%;
            transform: translateX(-50%);
            width: 44%;
            height: 3px;
            pointer-events: none;
            z-index: 10;
          }
          .card-top-glint-line {
            position: absolute;
            inset: 0;
            background: linear-gradient(
              90deg,
              transparent 0%,
              rgba(255, 255, 255, 0.35) 20%,
              #FFFFFF 50%,
              rgba(255, 255, 255, 0.35) 80%,
              transparent 100%
            );
            box-shadow: 0 0 8px #FFFFFF, 0 0 16px rgba(255, 255, 255, 0.7);
          }
          .card-top-glint-bloom {
            position: absolute;
            top: -8px;
            left: 15%;
            right: 15%;
            height: 18px;
            border-radius: 9999px;
            background: radial-gradient(
              ellipse at center,
              rgba(255, 255, 255, 0.85) 0%,
              rgba(251, 191, 36, 0.4) 40%,
              transparent 75%
            );
            filter: blur(4px);
          }

          /* ===================================================================
             4. HIGH-VOLTAGE LASER-EDGE NEON BUTTONS & GLOWING TEXT
          =================================================================== */
          .neon-text-purple {
            text-shadow: 0 0 10px rgba(192, 75, 255, 0.8), 0 0 20px rgba(192, 75, 255, 0.4);
          }
          .neon-text-green {
            text-shadow: 0 0 10px rgba(0, 255, 157, 0.8), 0 0 20px rgba(0, 255, 157, 0.4);
          }
          .neon-text-gold {
            text-shadow: 0 0 10px rgba(255, 230, 0, 0.8), 0 0 20px rgba(255, 230, 0, 0.4);
          }
          .neon-text-white {
            text-shadow: 0 0 10px rgba(255, 255, 255, 0.75), 0 0 18px rgba(255, 255, 255, 0.35);
          }
          .neon-text-cyan {
            text-shadow: 0 0 10px rgba(0, 245, 255, 0.8), 0 0 20px rgba(0, 245, 255, 0.4);
          }

          .neon-btn-purple {
            background: rgba(192, 75, 255, 0.16);
            border: 1.6px solid #C04BFF;
            color: #F0C2FF;
            box-shadow: 0 0 14px rgba(192, 75, 255, 0.4), inset 0 0 10px rgba(192, 75, 255, 0.15);
            transition: all 0.2s ease;
          }
          .neon-btn-purple:hover {
            background: rgba(192, 75, 255, 0.32);
            color: #FFFFFF;
            box-shadow: 0 0 22px rgba(192, 75, 255, 0.8), inset 0 0 14px rgba(192, 75, 255, 0.3);
            transform: translateY(-1px);
          }

          .neon-btn-emerald {
            background: rgba(0, 255, 157, 0.14);
            border: 1.6px solid #00FF9D;
            color: #B8FFE3;
            box-shadow: 0 0 14px rgba(0, 255, 157, 0.4), inset 0 0 10px rgba(0, 255, 157, 0.15);
            transition: all 0.2s ease;
          }
          .neon-btn-emerald:hover {
            background: rgba(0, 255, 157, 0.3);
            color: #FFFFFF;
            box-shadow: 0 0 22px rgba(0, 255, 157, 0.8), inset 0 0 14px rgba(0, 255, 157, 0.3);
            transform: translateY(-1px);
          }

          .neon-btn-gold {
            background: rgba(255, 230, 0, 0.14);
            border: 1.6px solid #FFE600;
            color: #FFF8B0;
            box-shadow: 0 0 14px rgba(255, 230, 0, 0.4), inset 0 0 10px rgba(255, 230, 0, 0.15);
            transition: all 0.2s ease;
          }
          .neon-btn-gold:hover {
            background: rgba(255, 230, 0, 0.3);
            color: #FFFFFF;
            box-shadow: 0 0 22px rgba(255, 230, 0, 0.8), inset 0 0 14px rgba(255, 230, 0, 0.3);
            transform: translateY(-1px);
          }

          .neon-btn-cyan {
            background: rgba(0, 245, 255, 0.14);
            border: 1.6px solid #00F5FF;
            color: #C4FFFF;
            box-shadow: 0 0 14px rgba(0, 245, 255, 0.4), inset 0 0 10px rgba(0, 245, 255, 0.15);
            transition: all 0.2s ease;
          }
          .neon-btn-cyan:hover {
            background: rgba(0, 245, 255, 0.3);
            color: #FFFFFF;
            box-shadow: 0 0 22px rgba(0, 245, 255, 0.8), inset 0 0 14px rgba(0, 245, 255, 0.3);
            transform: translateY(-1px);
          }

          .neon-btn-slate {
            background: rgba(30, 41, 59, 0.6);
            border: 1.5px solid rgba(148, 163, 184, 0.45);
            color: #CBD5E1;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
            transition: all 0.2s ease;
          }
          .neon-btn-slate:hover {
            background: rgba(51, 65, 85, 0.8);
            border-color: #E2E8F0;
            color: #FFFFFF;
            transform: translateY(-1px);
          }

          /* 4. MAIN TABLE CONTAINER: ORGANIC ROAMING MOTION + SEAMLESS 36s
                ONE-COLOUR-AT-A-TIME MORPH (ZERO FLASHES, ZERO SNAPS) */
          @property --vault-core {
            syntax: "<color>";
            inherits: true;
            initial-value: rgba(168, 85, 247, 0.72);
          }

          @property --vault-mid {
            syntax: "<color>";
            inherits: true;
            initial-value: rgba(109, 40, 217, 0.34);
          }

          @property --vault-bg {
            syntax: "<color>";
            inherits: true;
            initial-value: #120B26;
          }

          /* Slow, unnoticeable 36s single-colour progression */
          @keyframes vaultSeamlessColorMorph {
            0%, 100% {
              --vault-core: rgba(168, 85, 247, 0.72);
              --vault-mid:  rgba(109, 40, 217, 0.34);
              --vault-bg:   #120B26;
            }
            25% {
              --vault-core: rgba(34, 211, 238, 0.68);
              --vault-mid:  rgba(2, 132, 199, 0.32);
              --vault-bg:   #071A2B;
            }
            50% {
              --vault-core: rgba(245, 180, 48, 0.66);
              --vault-mid:  rgba(180, 83, 9, 0.32);
              --vault-bg:   #1F1607;
            }
            75% {
              --vault-core: rgba(16, 185, 129, 0.68);
              --vault-mid:  rgba(5, 150, 105, 0.32);
              --vault-bg:   #071E19;
            }
          }

          /* Continuous KPI-style organic floating & gentle fading (never drops to 0) */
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
            box-shadow:
              0 22px 54px rgba(0, 0, 0, 0.9),
              inset 0 0 36px rgba(255, 255, 255, 0.06);
          }

          .vault-organic-orb-1,
          .vault-organic-orb-2 {
            position: absolute;
            border-radius: 9999px;
            pointer-events: none;
            z-index: 0;
            background: radial-gradient(
              circle,
              var(--vault-core) 0%,
              var(--vault-mid) 46%,
              transparent 74%
            );
            filter: blur(52px);
            will-change: transform, opacity;
          }

          .vault-organic-orb-1 {
            width: 62%;
            height: 115%;
            top: -12%;
            left: -8%;
            animation: vaultOrganicDriftA 14s ease-in-out infinite;
          }

          .vault-organic-orb-2 {
            width: 58%;
            height: 110%;
            top: -8%;
            left: -4%;
            animation: vaultOrganicDriftB 19s ease-in-out infinite;
          }

          /* 5. OPAQUE DARK USER TABS WITH BRIGHT, HIGH-CONTRAST DISTINCT BORDERS
                (Sequential Table Movement Stays Strictly Outside the User Tabs!) */
          .cert-user-row-opaque {
            position: relative;
            z-index: 10;
            background: #0A0E19 !important;
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.2s ease, box-shadow 0.2s ease;
          }
          .cert-user-row-opaque:hover {
            transform: translateY(-2px);
          }

          .cert-row-border-gold {
            border: 2px solid #FACC15 !important;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78);
          }
          .cert-row-border-gold:hover {
            border-color: #FEF08A !important;
            box-shadow: 0 12px 26px rgba(0, 0, 0, 0.88), 0 0 14px -2px rgba(250, 204, 21, 0.45);
          }

          .cert-row-border-cyan {
            border: 2px solid #38BDF8 !important;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78);
          }
          .cert-row-border-cyan:hover {
            border-color: #BAE6FD !important;
            box-shadow: 0 12px 26px rgba(0, 0, 0, 0.88), 0 0 14px -2px rgba(56, 189, 248, 0.45);
          }

          .cert-row-border-purple {
            border: 2px solid #C084FC !important;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78);
          }
          .cert-row-border-purple:hover {
            border-color: #E9D5FF !important;
            box-shadow: 0 12px 26px rgba(0, 0, 0, 0.88), 0 0 14px -2px rgba(192, 132, 252, 0.45);
          }

          .cert-row-border-emerald {
            border: 2px solid #34D399 !important;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78);
          }
          .cert-row-border-emerald:hover {
            border-color: #A7F3D0 !important;
            box-shadow: 0 12px 26px rgba(0, 0, 0, 0.88), 0 0 14px -2px rgba(52, 211, 153, 0.45);
          }

          .cert-row-border-rose {
            border: 2px solid #FB7185 !important;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.78);
          }
          .cert-row-border-rose:hover {
            border-color: #FECDD3 !important;
            box-shadow: 0 12px 26px rgba(0, 0, 0, 0.88), 0 0 14px -2px rgba(251, 113, 133, 0.45);
          }

          /* 6. RAZOR-SHARP PREMIUM ROYAL & GOLDEN BUTTONS (ZERO BLUR / CRISP TEXT) */
          .btn-crisp-gold {
            background: linear-gradient(180deg, #FDE047 0%, #EAB308 100%) !important;
            border: 1.5px solid #FEF9C3 !important;
            color: #090704 !important;
            box-shadow: 0 3px 10px rgba(0, 0, 0, 0.65) !important;
            -webkit-font-smoothing: antialiased;
            transition: transform 0.16s ease, filter 0.16s ease, border-color 0.16s ease;
          }
          .btn-crisp-gold:hover:not(:disabled) {
            filter: brightness(1.06);
            border-color: #FFFFFF !important;
            transform: translateY(-1px);
          }
          .btn-crisp-gold:disabled {
            opacity: 0.65;
            cursor: not-allowed;
          }

          .btn-crisp-royal {
            background: linear-gradient(180deg, #7C3AED 0%, #5B21B6 100%) !important;
            border: 1.5px solid #DDD6FE !important;
            color: #FFFFFF !important;
            box-shadow: 0 3px 10px rgba(0, 0, 0, 0.65) !important;
            -webkit-font-smoothing: antialiased;
            transition: transform 0.16s ease, filter 0.16s ease, border-color 0.16s ease;
          }
          .btn-crisp-royal:hover:not(:disabled) {
            filter: brightness(1.1);
            border-color: #FDE047 !important;
            transform: translateY(-1px);
          }
          .btn-crisp-royal:disabled {
            opacity: 0.65;
            cursor: not-allowed;
          }

          .btn-crisp-dark {
            background: #141A2B !important;
            border: 1.5px solid rgba(203, 213, 225, 0.48) !important;
            color: #F8FAFC !important;
            box-shadow: 0 3px 8px rgba(0, 0, 0, 0.55) !important;
            -webkit-font-smoothing: antialiased;
            transition: transform 0.16s ease, border-color 0.16s ease, color 0.16s ease;
          }
          .btn-crisp-dark:hover {
            border-color: #FACC15 !important;
            color: #FEF08A !important;
            transform: translateY(-1px);
          }
        `}</style>

        {/* Ultra-Calm Outer Page Drift Orbs (Dark Mode Only) */}
        {!isLight && (
          <>
            <div className="page-calm-orb-a" />
            <div className="page-calm-orb-b" />
          </>
        )}

        {/* Crisp Toast Notification */}
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl flex items-center gap-3 text-xs font-extrabold ${isLight
                ? "bg-[#1C1917] border border-[#B45309] shadow-xl text-amber-50"
                : "bg-[#0D1020] border-2 border-[#FACC15] shadow-[0_14px_34px_rgba(0,0,0,0.92)] text-amber-100"
              }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* ===================================================================
            1. BANNER HEADER (ENHANCED ARCHIVAL CREDENTIAL HERO vs DARK VAULT)
        =================================================================== */}
        <header
          style={
            isLight
              ? { border: "3.5px solid #7C4E12" }
              : { border: "3px solid #FACC15" }
          }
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
                    CREDENTIAL REGISTRY &amp; ISSUANCE {isLight ? "LEDGER" : "VAULT"}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                      isLight
                        ? "bg-[#ECFDF5] text-[#047857] border border-[#6EE7B7]"
                        : "bg-emerald-400 text-slate-950"
                    }`}
                  >
                    {kpis.issuanceRate}% Issued
                  </span>
                  {isLight && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-white/95 text-[#1E1B4B] border border-[#CBD5E1]">
                      {kpis.total} {kpis.total === 1 ? "Record" : "Records"}
                    </span>
                  )}
                </div>
                <h1
                  className={`text-2xl sm:text-3xl font-black tracking-tight mt-1 ${
                    isLight
                      ? "font-cert-serif text-[#1E1409] sm:text-[34px] leading-tight"
                      : "text-white"
                  }`}
                >
                  Certificate Management
                </h1>
                <p
                  className={`text-xs sm:text-sm font-medium mt-0.5 max-w-xl ${
                    isLight ? "text-[#4D3B27] font-semibold" : "text-slate-300 font-semibold"
                  }`}
                >
                  Track completed learner programs, verified credentials, and
                  certificate issuance.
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

              {kpis.pending > 0 && (
                <button
                  type="button"
                  onClick={handleIssueAllPending}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
                    isLight
                      ? "bg-gradient-to-b from-[#D97706] to-[#B45309] hover:from-[#B45309] hover:to-[#92400E] border border-[#78350F] text-white shadow-[0_4px_12px_rgba(146,64,14,0.28)]"
                      : "btn-crisp-gold"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Issue All Pending ({kpis.pending})</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleExportRegistryCSV}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
                  isLight
                    ? "bg-[#1E1B4B] hover:bg-[#312E81] text-white shadow-[0_4px_12px_rgba(30,27,75,0.22)]"
                    : "btn-crisp-royal"
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  fetchCertificates(true);
                  showToast("Synced live certificate registry");
                }}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
                  isLight
                    ? "bg-white/95 hover:bg-[#FAF1DA] border border-[#C8B185] text-[#1C1917] shadow-xs"
                    : "btn-crisp-dark"
                }`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`}
                />
                <span>{syncing ? "Syncing..." : "Sync"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* ===================================================================
            2. 3 KPI CARDS (ARCHIVAL MINERAL FOLIOS IN LIGHT / ANODIZED IN DARK)
        =================================================================== */}
        {isLight ? (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-10">
            {[
              {
                key: "ALL",
                filterKey: "ALL",
                title: "Total Certificates",
                value: `${kpis.total} ${kpis.total === 1 ? "Credential" : "Credentials"}`,
                sub: `Across ${distinctPrograms.length || 1} Programs`,
                bg: "bg-gradient-to-br from-[#D6DBFE] via-[#BEC5FC] to-[#A4AEFA] border-2 border-[#5B5CE6] hover:border-[#3730A3]",
                iconBox: "bg-[#E0E7FF]/90 text-[#312E81] border-[#6366F1]",
                titleCls: "text-[#2E296E]",
                subCls: "text-[#2E296E]",
                numCls: "text-[#141142]",
                pillCls: "bg-white/90 text-[#312E81] border-[#6366F1]",
                Icon: Layers,
              },
              {
                key: "Issued",
                filterKey: "Issued",
                title: "Certificates Issued",
                value: `${kpis.issued} Issued`,
                sub: `${kpis.issuanceRate}% Verified & Active`,
                bg: "bg-gradient-to-br from-[#BFEAD5] via-[#9ADFC0] to-[#74D0A8] border-2 border-[#059669] hover:border-[#047857]",
                iconBox: "bg-[#D1FAE5]/90 text-[#065F46] border-[#10B981]",
                titleCls: "text-[#064E3B]",
                subCls: "text-[#064E3B]",
                numCls: "text-[#032E22]",
                pillCls: "bg-white/90 text-[#065F46] border-[#10B981]",
                Icon: ShieldCheck,
              },
              {
                key: "Pending",
                filterKey: "Pending",
                title: "Certificates Pending",
                value: `${kpis.pending} Pending`,
                sub:
                  kpis.pending > 0
                    ? `${kpis.pending} Awaiting Admin Issuance`
                    : "Issuance Queue 100% Cleared",
                bg: "bg-gradient-to-br from-[#FACAD2] via-[#F5AEC0] to-[#EC8EA3] border-2 border-[#E11D48] hover:border-[#9F1239]",
                iconBox: "bg-[#FFE4E6]/90 text-[#9F1239] border-[#F43F5E]",
                titleCls: "text-[#881337]",
                subCls: "text-[#881337]",
                numCls: "text-[#5C0823]",
                pillCls: "bg-white/90 text-[#9F1239] border-[#F43F5E]",
                Icon: Clock,
              },
            ].map((card) => {
              const isSelected =
                statusFilter === card.filterKey && card.filterKey !== "ALL";
              const Icon = card.Icon;
              return (
                <div
                  key={card.key}
                  onClick={() =>
                    setStatusFilter(
                      card.filterKey === "ALL" || statusFilter === card.filterKey
                        ? "ALL"
                        : card.filterKey
                    )
                  }
                  className={`cursor-pointer rounded-2xl p-5 flex flex-col justify-between gap-4 transition shadow-[0_6px_18px_rgba(15,23,42,0.08)] ${card.bg} ${
                    isSelected ? "ring-2 ring-[#78350F] ring-offset-2" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className={`text-[10.5px] font-black uppercase tracking-[0.14em] block ${card.titleCls}`}
                      >
                        {card.title}
                      </span>
                      <span
                        className={`text-2xl sm:text-[26px] font-black mt-1 block leading-tight ${card.numCls}`}
                      >
                        {card.value}
                      </span>
                    </div>
                    <div
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs ${card.iconBox}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs pt-0.5">
                    <span className={`font-bold truncate ${card.subCls}`}>
                      {card.sub}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full border text-[10.5px] font-black shrink-0 ${card.pillCls}`}
                    >
                      {card.filterKey === "ALL"
                        ? "All →"
                        : isSelected
                        ? "Active ✓"
                        : "Filter →"}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-10">
            {[
              {
                key: "ALL",
                filterKey: "ALL",
                metal: "violet",
                title: "TOTAL CERTIFICATES",
                value: `${kpis.total} ${kpis.total === 1 ? "Credential" : "Credentials"}`,
                sub: `Across ${distinctPrograms.length || 1} Programs`,
                percent: 100,
                icon: (
                  <svg viewBox="0 0 36 36" fill="none">
                    <defs>
                      <linearGradient id="certKpi_uBack" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#e9d5ff" />
                        <stop offset="100%" stopColor="#9333ea" />
                      </linearGradient>
                      <linearGradient id="certKpi_uFront" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="55%" stopColor="#d8b4fe" />
                        <stop offset="100%" stopColor="#7e22ce" />
                      </linearGradient>
                    </defs>
                    <circle cx="10.5" cy="14.5" r="3.6" fill="url(#certKpi_uBack)" />
                    <path d="M4.5 25.5c0-3.1 2.7-5.5 6-5.5s6 2.4 6 5.5v1H4.5v-1z" fill="url(#certKpi_uBack)" opacity="0.9" />
                    <circle cx="25.5" cy="14.5" r="3.6" fill="url(#certKpi_uBack)" />
                    <path d="M19.5 25.5c0-3.1 2.7-5.5 6-5.5s6 2.4 6 5.5v1h-12v-1z" fill="url(#certKpi_uBack)" opacity="0.9" />
                    <circle cx="18" cy="12.5" r="4.6" fill="url(#certKpi_uFront)" />
                    <path d="M10 27c0-4.1 3.6-7.2 8-7.2s8 3.1 8 7.2v1.2H10V27z" fill="url(#certKpi_uFront)" />
                  </svg>
                ),
              },
              {
                key: "Issued",
                filterKey: "Issued",
                metal: "cyan",
                title: "CERTIFICATES ISSUED",
                value: `${kpis.issued} Issued`,
                sub: `${kpis.issuanceRate}% Verified & Active`,
                percent: kpis.issuanceRate,
                icon: (
                  <svg viewBox="0 0 36 36" fill="none">
                    <defs>
                      <linearGradient id="certKpi_iceCrystal" x1="8" y1="6" x2="28" y2="30" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="45%" stopColor="#67e8f9" />
                        <stop offset="100%" stopColor="#0284c7" />
                      </linearGradient>
                    </defs>
                    <g stroke="url(#certKpi_iceCrystal)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="5.5" x2="18" y2="30.5" />
                      <line x1="7.2" y1="11.8" x2="28.8" y2="24.2" />
                      <line x1="28.8" y1="11.8" x2="7.2" y2="24.2" />
                      <path d="M15 8.5L18 11l3-2.5M15 27.5L18 25l3 2.5" />
                      <path d="M8.8 15.8l3.8-.6-1.3-3.6M27.2 20.2l-3.8.6 1.3 3.6" />
                      <path d="M24.7 11.6l-1.3 3.6 3.8.6M11.3 24.4l1.3-3.6-3.8-.6" />
                    </g>
                  </svg>
                ),
              },
              {
                key: "Pending",
                filterKey: "Pending",
                metal: "crimson",
                title: "CERTIFICATES PENDING",
                value: `${kpis.pending} Pending`,
                sub:
                  kpis.pending > 0
                    ? `${kpis.pending} Awaiting Admin Issuance`
                    : "Issuance Queue 100% Cleared",
                percent:
                  kpis.total > 0
                    ? Math.round((kpis.pending / kpis.total) * 100)
                    : 0,
                icon: (
                  <svg viewBox="0 0 36 36" fill="none">
                    <defs>
                      <linearGradient id="certKpi_fireOuter" x1="18" y1="4" x2="18" y2="32" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#fb923c" />
                        <stop offset="55%" stopColor="#ef4444" />
                        <stop offset="100%" stopColor="#991b1b" />
                      </linearGradient>
                      <linearGradient id="certKpi_fireInner" x1="18" y1="12" x2="18" y2="31" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#fef08a" />
                        <stop offset="65%" stopColor="#facc15" />
                        <stop offset="100%" stopColor="#ea580c" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M18.8 4.5c.4 4.3-2.6 6.9-4.1 9.8-1.6 3.1-.8 5.8 1.2 6.8-.9-2.2.1-4.5 2.2-5.9-.2 2.7 1.7 4.4 2.9 6.6 1.5 2.8.4 6.8-3.1 8.4 5.9.5 10.6-4.1 10.6-10.1 0-5.4-3.7-9.6-5.7-11.8-.5 1.7-1.6 2.7-2.6 3-.2-2.6-.4-4.9-1.4-6.8z"
                      fill="url(#certKpi_fireOuter)"
                    />
                    <path
                      d="M14.2 11.2c-3.9 3.2-6.7 7.4-6.7 11.7 0 5.5 4.5 9.6 10.5 9.6 6 0 10.5-4.1 10.5-9.6 0-4.7-3.1-8.9-6.6-12.1.3 2.6-.9 4.5-2.4 5.4.4-3.4-1.5-6.7-3.7-9-.1 2.1-.7 3.2-1.6 4z"
                      fill="url(#certKpi_fireOuter)"
                    />
                    <path
                      d="M18.1 15.8c-2.3 2.3-4.6 5.1-4.6 8.4 0 3.4 2.5 5.8 5.2 5.8 3.1 0 5.3-2.4 5.3-5.6 0-2.8-1.9-5.2-3.6-7.2-.2 1.5-1.1 2.5-2.1 2.9.4-1.5.3-3-.2-4.3z"
                      fill="url(#certKpi_fireInner)"
                    />
                  </svg>
                ),
              },
            ].map((card, idx) => {
              const isSelected =
                statusFilter === card.filterKey && card.filterKey !== "ALL";
              return (
                <div
                  key={card.key}
                  onClick={() =>
                    setStatusFilter(
                      card.filterKey === "ALL" || statusFilter === card.filterKey
                        ? "ALL"
                        : card.filterKey
                    )
                  }
                  style={{ "--phase": `${idx * -1.15}s` }}
                  className={`metal-kpi-card metal-${card.metal} ${
                    isSelected ? "is-selected" : ""
                  }`}
                >
                  <div className="metal-brushed-surface" aria-hidden="true" />
                  <div className="metal-studio-bevel" aria-hidden="true" />
                  <div className="metal-live-luster" aria-hidden="true" />
                  <div className="metal-live-underglow" aria-hidden="true" />
                  <div className="metal-chamfer-rim" aria-hidden="true" />

                  <div className="metal-kpi-inner justify-between gap-3">
                    <div className="metal-top-section">
                      <div className="metal-icon-squircle">{card.icon}</div>
                      <div className="metal-title-stack">
                        <span className="metal-kpi-title">{card.title}</span>
                        <span className="metal-kpi-number">{card.value}</span>
                      </div>
                    </div>

                    <div className="metal-bottom-section">
                      <span className="metal-kpi-sub">{card.sub}</span>
                      <button
                        type="button"
                        className="metal-filter-pill"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStatusFilter(
                            card.filterKey === "ALL" ||
                              statusFilter === card.filterKey
                              ? "ALL"
                              : card.filterKey
                          );
                        }}
                      >
                        {card.filterKey === "ALL"
                          ? "All"
                          : isSelected
                          ? "Active"
                          : "Filter"}{" "}
                        <span className="metal-filter-arrow">→</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* ===================================================================
            3. SEARCH & FILTER BAR
        =================================================================== */}
        <section
          className={`rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 ${isLight
              ? "bg-white border border-[#E5DEC9] shadow-[0_1px_4px_rgba(15,23,42,0.04)]"
              : "cert-filter-shell"
            }`}
        >
          <div className="relative flex-1 min-w-[240px]">
            <Search
              className={`w-4 h-4 absolute left-4 top-3 ${isLight ? "text-[#92400E]" : "text-amber-300"
                }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search learner, program, or certificate number..."
              className={`w-full rounded-2xl border pl-11 pr-4 py-2.5 text-xs font-bold outline-none transition ${isLight
                  ? "bg-[#FAF8F3] border-[#DCD2BA] focus:border-[#B45309] focus:bg-white text-[#1C1917] placeholder-[#78716C]"
                  : "bg-[#05070F] border-2 border-slate-600/80 focus:border-amber-300 text-white placeholder-slate-400"
                }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "ALL", label: "All Statuses", activeCls: "btn-crisp-royal", lightActive: "bg-[#1E1B4B] text-white border-[#1E1B4B]" },
              { id: "Issued", label: "✓ Issued", activeCls: "btn-crisp-gold", lightActive: "bg-[#047857] text-white border-[#047857]" },
              { id: "Pending", label: "⏳ Pending", activeCls: "btn-crisp-gold", lightActive: "bg-[#B45309] text-white border-[#B45309]" },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`px-4 py-2 rounded-2xl text-xs font-black cursor-pointer transition ${isLight
                    ? statusFilter === pill.id
                      ? `border ${pill.lightActive}`
                      : "bg-[#FAF8F3] hover:bg-[#F3EFE4] text-[#44403C] border border-[#E5DEC9]"
                    : statusFilter === pill.id
                      ? pill.activeCls
                      : "btn-crisp-dark"
                  }`}
              >
                {pill.label}
              </button>
            ))}

            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className={`rounded-2xl px-4 py-2.5 text-xs font-black outline-none cursor-pointer ${isLight
                  ? "bg-white border border-[#DCD2BA] text-[#1C1917] focus:border-[#B45309]"
                  : "btn-crisp-dark"
                }`}
            >
              <option value="ALL" className={isLight ? "bg-white text-[#1C1917]" : "bg-[#090C16] text-white"}>
                All Programs ({distinctPrograms.length})
              </option>
              {distinctPrograms.map((prog) => (
                <option
                  key={prog}
                  value={prog}
                  className={isLight ? "bg-white text-[#1C1917]" : "bg-[#090C16] text-white"}
                >
                  {prog}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* ===================================================================
            4. CREDENTIAL REGISTRY LIST (PURE WHITE MAIN TABLE + DARK CREAM TABS)
        =================================================================== */}
        <section
          className={`rounded-3xl p-6 sm:p-7 space-y-5 ${isLight
              ? "bg-white border-2 border-[#D6C5A1] shadow-[0_8px_28px_rgba(120,82,24,0.08)] relative z-10"
              : "cert-vault-sequential-bg"
            }`}
        >
          {/* Dark Mode Only Continuous Orbs */}
          {!isLight && (
            <>
              <div className="vault-organic-orb-1" />
              <div className="vault-organic-orb-2" />
            </>
          )}

          {/* Table Header */}
          <div
            className={`relative z-10 flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${isLight ? "border-[#E8DFCB]" : "border-white/20"
              }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${isLight
                    ? "bg-[#FEF3C7] border border-[#F59E0B] text-[#B45309]"
                    : "bg-[#0A0E19] border-2 border-[#FACC15]"
                  }`}
              >
                <FileBadge className={`w-6 h-6 ${isLight ? "text-[#B45309]" : "text-[#FDE047]"}`} />
              </div>
              <div>
                <h2 className={`text-xl font-black tracking-tight ${isLight ? "text-[#1C1917]" : "text-white"}`}>
                  Issued &amp; Pending Credentials
                </h2>
                <p className={`text-xs font-bold ${isLight ? "text-[#57534E]" : "text-slate-200"}`}>
                  Showing {filteredCertificates.length} of {certificates.length}{" "}
                  records
                </p>
              </div>
            </div>

            <span
              className={`px-4 py-1.5 rounded-full text-[11px] font-extrabold ${isLight
                  ? "bg-[#FAF6EB] border border-[#E5D4A3] text-[#78350F]"
                  : "bg-[#0A0E19] border-2 border-[#FACC15]/75 text-amber-200"
                }`}
            >
              Verified learner certificates and issuance registry
            </span>
          </div>

          {/* Horizontal Scrollable Aligned Columns */}
          <div className="relative z-10 overflow-x-auto">
            <div className="min-w-[960px] space-y-3.5">
              {/* Crisp Column Header Bar */}
              <div
                className={`grid grid-cols-12 items-center gap-3 px-5 py-3.5 rounded-2xl text-[11px] font-black uppercase tracking-[0.14em] ${isLight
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

              {loading ? (
                <div
                  className={`py-12 flex flex-col items-center justify-center gap-3 rounded-2xl border ${isLight
                      ? "bg-[#FAF8F3] border-[#E5DEC9]"
                      : "bg-[#0A0E19] border-2 border-slate-600"
                    }`}
                >
                  <Loader2 className={`w-7 h-7 animate-spin ${isLight ? "text-[#B45309]" : "text-amber-300"}`} />
                  <span className={`text-xs font-bold ${isLight ? "text-[#57534E]" : "text-slate-200"}`}>
                    Loading certificate registry...
                  </span>
                </div>
              ) : filteredCertificates.length === 0 ? (
                <div
                  className={`py-12 text-center rounded-2xl border space-y-2 ${isLight
                      ? "bg-[#FAF8F3] border-[#E5DEC9]"
                      : "bg-[#0A0E19] border-2 border-slate-600"
                    }`}
                >
                  <p className={`text-sm font-black ${isLight ? "text-[#1C1917]" : "text-white"}`}>
                    No matching certificates found
                  </p>
                  <p className={`text-xs font-semibold ${isLight ? "text-[#78716C]" : "text-slate-400"}`}>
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
                  const lightRowCls =
                    lightRowAccents[idx % lightRowAccents.length];

                  return (
                    <div
                      key={cert.id}
                      className={`group rounded-2xl px-5 py-4 grid grid-cols-12 items-center gap-3 select-none transition ${isLight
                          ? `cert-light-cream-tab ${lightRowCls}`
                          : `cert-user-row-opaque ${borderCls}`
                        }`}
                    >
                      {/* COL 1 */}
                      <div className="col-span-2 min-w-0 flex items-center">
                        <span
                          className={`text-[14px] font-black tracking-wide transition truncate ${isLight
                              ? "text-[#1C1917] group-hover:text-[#B45309]"
                              : "text-white group-hover:text-amber-200 text-[15px]"
                            }`}
                        >
                          {formatLearnerName(cert.learner_name)}
                        </span>
                      </div>

                      {/* COL 2 */}
                      <div className="col-span-2 min-w-0 flex justify-center">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold border truncate max-w-full ${isLight
                              ? "bg-[#F3F0FF] text-[#4338CA] border-[#DDD6FE]"
                              : "font-extrabold bg-[#191433] text-purple-100 border-purple-400/75"
                            }`}
                        >
                          {cert.program_name}
                        </span>
                      </div>

                      {/* COL 3 */}
                      <div className="col-span-1 flex justify-center">
                        {isIssued ? (
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-black inline-flex items-center gap-1 ${isLight
                                ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
                                : "bg-[#34D399] text-slate-950"
                              }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Issued</span>
                          </span>
                        ) : (
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-black inline-flex items-center gap-1 ${isLight
                                ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                                : "bg-[#FACC15] text-slate-950"
                              }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending</span>
                          </span>
                        )}
                      </div>

                      {/* COL 4 */}
                      <div className="col-span-3 min-w-0 flex justify-center">
                        {cert.certificate_number ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyCertNumber(cert.certificate_number)
                            }
                            title="Click to copy Certificate Number"
                            className={`max-w-full px-3.5 py-1.5 rounded-xl border-[1.5px] text-[12.5px] font-mono font-extrabold tracking-normal antialiased inline-flex items-center gap-2 cursor-pointer transition ${isLight
                                ? "bg-white border-[#9E7834] hover:border-[#78350F] text-[#111827] shadow-xs"
                                : "bg-[#0B0F1C] border-amber-300/80 hover:border-amber-200 text-[#FEF3C7]"
                              }`}
                          >
                            <span className="truncate">
                              {cert.certificate_number}
                            </span>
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

                      {/* COL 5 */}
                      <div className="col-span-1 flex items-center justify-center">
                        <span
                          className={`text-xs font-extrabold whitespace-nowrap inline-flex items-center gap-1 ${isLight ? "text-[#334155]" : "text-white"
                            }`}
                        >
                          <Calendar className={`w-3.5 h-3.5 ${isLight ? "text-[#B45309]" : "text-amber-300"}`} />
                          <span>{formatCertDate(cert.completion_date)}</span>
                        </span>
                      </div>

                      {/* COL 6 */}
                      <div className="col-span-1 flex items-center justify-center">
                        <span
                          className={`text-xs font-extrabold whitespace-nowrap ${isIssued
                              ? isLight
                                ? "text-[#047857]"
                                : "text-emerald-300"
                              : "text-slate-400"
                            }`}
                        >
                          {formatCertDate(cert.issued_date)}
                        </span>
                      </div>

                      {/* COL 7 */}
                      <div className="col-span-2 flex items-center justify-center gap-2">
                        {isIssued ? (
                          <>
                            <button
                              type="button"
                              disabled={viewingId === cert.id}
                              onClick={() => handleViewCertificate(cert)}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${isLight
                                  ? "bg-[#1E1B4B] hover:bg-[#312E81] text-white"
                                  : "btn-crisp-royal"
                                }`}
                              title="View original certificate PDF"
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
                              onClick={() => handleDownloadCertificate(cert)}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${isLight
                                  ? "bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F59E0B] text-[#78350F]"
                                  : "btn-crisp-gold"
                                }`}
                              title="Download original certificate PDF"
                            >
                              {downloadingId === cert.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              <span>{downloadingId === cert.id ? "Downloading..." : "Download"}</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={issuingId === cert.id}
                            onClick={() => handleIssueCertificate(cert)}
                            className={`px-4 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${isLight
                                ? "bg-[#B45309] hover:bg-[#92400E] text-white"
                                : "btn-crisp-gold"
                              }`}
                          >
                            {issuingId === cert.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Award className="w-3.5 h-3.5" />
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
      </div>
    </MainLayout>
  );
}
