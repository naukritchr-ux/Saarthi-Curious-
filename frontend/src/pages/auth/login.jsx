import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Loader2,
  AlertCircle,
  KeyRound,
  ArrowLeft,
} from "lucide-react";
import { API_BASE } from "../../config/api";
import emblemLogoImg from "../../assets/Saarthi Curious Educational Emblem.png";

const API_BASE_URL =
  API_BASE ||
  import.meta.env?.VITE_API_URL ||
  (import.meta.env?.DEV
    ? "http://127.0.0.1:8000"
    : "https://saarthi-curious-00e8.onrender.com");

const EMBLEM_LOGO_SRC = emblemLogoImg || "/Saarthi Curious Educational Emblem.png";

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState("login"); // 'login' | 'login-otp' | 'forgot' | 'forgot-otp'
  const [loginOtp, setLoginOtp] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [newResetPassword, setNewResetPassword] = useState("");
  const [confirmResetPassword, setConfirmResetPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const roleDashboardMap = {
    1: "/master-admin",
    2: "/admin",
    3: "/team-leader",
    4: "/franchiseePartner",
    5: "/learner",
    6: "/team-leader",
    7: "/head-office",
  };

  const completeLoginSession = (data) => {
    const userObj = data?.user || data || {};
    const token = data?.access_token || data?.token || userObj?.access_token;
    if (token) {
      localStorage.setItem("access_token", token);
      localStorage.setItem("token", token);
    }
    localStorage.setItem("user", JSON.stringify(userObj));
    if (userObj.role_id) localStorage.setItem("role_id", String(userObj.role_id));
    if (userObj.user_id || userObj.id) {
      localStorage.setItem("user_id", String(userObj.user_id || userObj.id));
    }
    if (userObj.full_name || userObj.name) {
      localStorage.setItem("user_name", userObj.full_name || userObj.name);
      localStorage.setItem("full_name", userObj.full_name || userObj.name);
    }
    if (userObj.email) localStorage.setItem("email", userObj.email);

    const redirectPath = roleDashboardMap[userObj.role_id] || "/dashboard";
    navigate(redirectPath);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");

    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/login`, {
        email: email.trim(),
        password,
      });

      const data = res.data || {};
      if (data.otp_required) {
        setMode("login-otp");
        setLoginOtp("");
        setInfoMsg(`A 6-digit security code has been sent to ${email.trim()}.`);
        return;
      }

      completeLoginSession(data);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          "Invalid email or password. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");

    if (loginOtp.length !== 6) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/verify-login-otp`, {
        email: email.trim(),
        otp: loginOtp,
      });
      completeLoginSession(res.data);
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Invalid or expired OTP code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetOtp = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    if (!email.trim()) {
      setError("Please enter your Admin or Master Admin email address.");
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}/send-otp`, { email: email.trim() });
      setResetOtp("");
      setNewResetPassword("");
      setConfirmResetPassword("");
      setMode("forgot-otp");
      setInfoMsg(`A 6-digit password reset OTP has been sent to ${email.trim()}.`);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          "Password reset is restricted to Admin and Master Admin accounts."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPasswordReset = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    if (resetOtp.length !== 6) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }
    if (newResetPassword.trim().length < 4) {
      setError("New password must be at least 4 characters.");
      return;
    }
    if (newResetPassword !== confirmResetPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}/reset-password`, {
        email: email.trim(),
        otp: resetOtp,
        new_password: newResetPassword.trim(),
      });
      setMode("login");
      setPassword("");
      setResetOtp("");
      setNewResetPassword("");
      setConfirmResetPassword("");
      setInfoMsg("Password reset successful! Sign in with your new password.");
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Invalid or expired OTP code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendLoginOtp = async () => {
    setError("");
    setInfoMsg("");
    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}/resend-login-otp`, {
        email: email.trim(),
      });
      setLoginOtp("");
      setInfoMsg("A fresh 6-digit OTP code has been sent.");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF6F0] text-[#2C1E14] font-sans flex items-center justify-center p-4 sm:p-6 selection:bg-[#E7D5BE] selection:text-[#2C1E14]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&display=swap');
        .font-saarthi-serif {
          font-family: "Playfair Display", Georgia, Cambria, serif;
        }
      `}</style>

      {/* Main Centered Split Card */}
      <main className="w-full max-w-5xl rounded-3xl bg-white border-2 border-[#C8AD8D] shadow-[0_18px_50px_rgba(116,84,52,0.12)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* ===================================================================
            LEFT PANEL: WARM LIGHT BROWN BRAND SHOWCASE + EMBLEM PNG
        =================================================================== */}
        <section className="lg:col-span-6 bg-[#F6EFE6] border-b lg:border-b-0 lg:border-r border-[#E8DBC9] p-7 sm:p-10 flex flex-col justify-between gap-8">
          {/* Top Brand Tag Row */}
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#DFCBB2] text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7D522B]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#A47148]" />
              <span>Saarthi Curious LMS</span>
            </span>

            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8E755D]">
              Enterprise RBAC
            </span>
          </div>

          {/* Centered Emblem PNG + Tagline */}
          <div className="flex flex-col items-center text-center space-y-5 my-auto py-2">
            <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-3xl bg-[#FCF8F3] border border-[#E7D8C5] shadow-[0_10px_28px_rgba(122,86,50,0.08)] flex items-center justify-center p-4">
              <img
                src={EMBLEM_LOGO_SRC}
                alt="Saarthi Curious"
                onError={(e) => {
                  if (!e.currentTarget.dataset.fb) {
                    e.currentTarget.dataset.fb = "1";
                    e.currentTarget.src =
                      "/Saarthi Curious Educational Emblem.png";
                  }
                }}
                className="w-full h-full object-contain mix-blend-multiply select-none"
              />
            </div>

            <div className="space-y-2 max-w-sm">
              <h2 className="font-saarthi-serif text-2xl sm:text-[26px] font-extrabold text-[#3B2616] tracking-tight">
                Building Through Learning
              </h2>
              <p className="text-xs sm:text-[13px] text-[#6E5947] leading-relaxed font-medium">
                The definitive Learning Management System for leadership
                mastery, structured role progression, and certified achievement.
              </p>
            </div>
          </div>

          {/* Subtle Bottom Divider Accent */}
          <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-[#947C65]">
            <span className="h-px w-8 bg-[#DBC8B0]" />
            <span>Authorized Learning Portal</span>
            <span className="h-px w-8 bg-[#DBC8B0]" />
          </div>
        </section>

        {/* ===================================================================
            RIGHT PANEL: CLEAN WHITE SIGN-IN FORM
        =================================================================== */}
        <section className="lg:col-span-6 bg-white p-7 sm:p-10 flex items-center justify-center">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFEFC] border border-[#D9C3A8] shadow-[0_8px_24px_rgba(116,84,52,0.06)] p-6 sm:p-8 space-y-6">
            {/* Header */}
            <div className="space-y-2">
              {mode !== "login" && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setLoginOtp("");
                    setResetOtp("");
                    setError("");
                    setInfoMsg("");
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8C5E35] hover:text-[#6B4423] hover:underline cursor-pointer mb-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </button>
              )}

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7F0E6] border border-[#E3D2BC] text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8C5E35]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#A47148]" />
                <span>
                  {mode === "login-otp"
                    ? "Two-Factor Verification"
                    : mode === "forgot" || mode === "forgot-otp"
                      ? "Admin & Master Admin Recovery"
                      : "Authorized Access"}
                </span>
              </span>

              <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#2B1D12] tracking-tight">
                {mode === "login-otp"
                  ? "Verify Security Code"
                  : mode === "forgot" || mode === "forgot-otp"
                    ? "Reset Admin Password"
                    : "Access Your Account"}
              </h1>
              <p className="text-xs sm:text-[13px] text-[#786350] font-medium">
                {mode === "login-otp"
                  ? `Enter the 6-digit OTP sent to ${email.trim()}`
                  : mode === "forgot"
                    ? "Self-service OTP reset is available for Admin & Master Admin accounts."
                    : mode === "forgot-otp"
                      ? `Enter the 6-digit reset OTP sent to ${email.trim()} and choose a new password.`
                      : "Sign in with your authorized credentials to enter the learning portal."}
              </p>
            </div>

            {/* Error / Info Alerts */}
            {error && (
              <div className="rounded-xl bg-[#FDF2F2] border border-[#F3C6C6] px-3.5 py-2.5 text-xs font-semibold text-[#9B2C2C] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl bg-[#FAF3E8] border border-[#E2CCA9] px-3.5 py-2.5 text-xs font-semibold text-[#7A512B]">
                {infoMsg}
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
              {/* Email Address */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5C4633] block"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A08469] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-xl bg-[#FCF9F5] border border-[#DFCEBA] focus:border-[#8C5E35] focus:bg-white focus:ring-2 focus:ring-[#8C5E35]/15 pl-10 pr-4 py-3 text-sm font-medium text-[#2C1E14] placeholder:text-[#AE9882] outline-none transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5C4633]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setInfoMsg("");
                      setMode("forgot");
                    }}
                    className="text-[11.5px] font-bold text-[#8C5E35] hover:text-[#6B4423] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A08469] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl bg-[#FCF9F5] border border-[#DFCEBA] focus:border-[#8C5E35] focus:bg-white focus:ring-2 focus:ring-[#8C5E35]/15 pl-10 pr-11 py-3 text-sm font-medium text-[#2C1E14] placeholder:text-[#AE9882] outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#947960] hover:text-[#5C4633] cursor-pointer transition"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 rounded-xl bg-[#8C5E35] hover:bg-[#754C29] active:bg-[#613E20] text-white text-xs font-extrabold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(140,94,53,0.24)] cursor-pointer transition disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
            ) : mode === "login-otp" ? (
              <form onSubmit={handleVerifyLoginOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-otp-field"
                    className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5C4633] block"
                  >
                    6-Digit Security Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#A08469] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-otp-field"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={loginOtp}
                      onChange={(e) =>
                        setLoginOtp(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="••••••"
                      className="w-full rounded-xl bg-[#FCF9F5] border border-[#DFCEBA] focus:border-[#8C5E35] focus:bg-white focus:ring-2 focus:ring-[#8C5E35]/15 pl-10 pr-4 py-3 text-lg font-mono tracking-[0.35em] text-center font-bold text-[#2C1E14] placeholder:text-[#AE9882] outline-none transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3.5 rounded-xl bg-[#8C5E35] hover:bg-[#754C29] active:bg-[#613E20] text-white text-xs font-extrabold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(140,94,53,0.24)] cursor-pointer transition disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying OTP...</span>
                    </>
                  ) : (
                    <>
                      <span>Verify &amp; Enter Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResendLoginOtp}
                  className="w-full py-2.5 rounded-xl bg-[#F7F0E6] hover:bg-[#EFE4D4] border border-[#DFCEBA] text-[#7A512B] text-xs font-bold cursor-pointer transition disabled:opacity-60"
                >
                  Resend OTP Code
                </button>
              </form>
            ) : null}

            {mode === "forgot" && (
              <form onSubmit={handleSendResetOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-email"
                    className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5C4633] block"
                  >
                    Admin / Master Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#A08469] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@company.com"
                      className="w-full rounded-xl bg-[#FCF9F5] border border-[#DFCEBA] focus:border-[#8C5E35] focus:bg-white focus:ring-2 focus:ring-[#8C5E35]/15 pl-10 pr-4 py-3 text-sm font-medium text-[#2C1E14] placeholder:text-[#AE9882] outline-none transition"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3.5 rounded-xl bg-[#8C5E35] hover:bg-[#754C29] text-white text-xs font-extrabold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-60"
                >
                  {loading ? "Sending OTP..." : "Send Reset OTP"}
                </button>
              </form>
            )}

            {mode === "forgot-otp" && (
              <form onSubmit={handleConfirmPasswordReset} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5C4633] block">
                    6-Digit Reset OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••••"
                    className="w-full rounded-xl bg-[#FCF9F5] border border-[#DFCEBA] focus:border-[#8C5E35] px-4 py-2.5 text-center font-mono text-base tracking-[0.35em] font-bold text-[#2C1E14] outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5C4633] block">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={newResetPassword}
                    onChange={(e) => setNewResetPassword(e.target.value)}
                    placeholder="Minimum 4 characters"
                    className="w-full rounded-xl bg-[#FCF9F5] border border-[#DFCEBA] focus:border-[#8C5E35] px-4 py-2.5 text-sm font-medium text-[#2C1E14] outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5C4633] block">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={confirmResetPassword}
                    onChange={(e) => setConfirmResetPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full rounded-xl bg-[#FCF9F5] border border-[#DFCEBA] focus:border-[#8C5E35] px-4 py-2.5 text-sm font-medium text-[#2C1E14] outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3.5 rounded-xl bg-[#8C5E35] hover:bg-[#754C29] text-white text-xs font-extrabold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-60"
                >
                  {loading ? "Resetting Password..." : "Update Password"}
                </button>
              </form>
            )}

            {/* Footer Security Note */}
            <div className="pt-4 border-t border-[#F0E7DA] flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[#87705A]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A47148]" />
              <span>Privacy Policy &amp; Security Standards</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
