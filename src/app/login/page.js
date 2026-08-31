"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useAuthStore from "../../store/useAuthStore";
import StrudTrackLogo from "../../components/StrudTrackLogo";
import {
  UserCheck,
  Layers,
  KeyRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ChevronLeft,
  ClipboardList,
  TrendingUp,
  Bell,
  CheckCircle2,
  Send,
} from "lucide-react";

const ROLES = [
  // {
  //   id: "team-lead",
  //   label: "Team Lead",
  //   sublabel: "Manager",
  //   description: "Review commitments, mark deliveries, track your team's progress.",
  //   icon: UserCheck,
  //   color: "from-green-500 to-green-600",
  //   border: "border-green-200",
  //   bg: "bg-green-50",
  //   ring: "ring-green-500",
  //   btnClass:
  //     "from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 shadow-green-700/20",
  //   href: "/team-lead",
  //   authType: "standard",
  //   accent: "text-green-600",
  //   badgeBg: "bg-green-100 text-green-700",
  // },
  // {
  //   id: "engineer",
  //   label: "Engineer",
  //   sublabel: "Individual Contributor",
  //   description: "View assigned tasks, track your commitments and deliveries.",
  //   icon: UserCheck,
  //   color: "from-teal-500 to-teal-600",
  //   border: "border-teal-200",
  //   bg: "bg-teal-50",
  //   ring: "ring-teal-500",
  //   btnClass:
  //     "from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 shadow-teal-700/20",
  //   href: "/engineer",
  //   authType: "standard",
  //   accent: "text-teal-600",
  //   badgeBg: "bg-teal-100 text-teal-700",
  // },
  // {
  //   id: "group-head",
  //   label: "Group Head",
  //   sublabel: "Product Manager",
  //   description: "Oversee all team leads, acknowledge deliveries, handle escalations.",
  //   icon: Layers,
  //   color: "from-emerald-600 to-emerald-800",
  //   border: "border-emerald-200",
  //   bg: "bg-emerald-50",
  //   ring: "ring-emerald-500",
  //   btnClass:
  //     "from-emerald-700 to-emerald-600 hover:from-emerald-600 hover:to-emerald-500 shadow-emerald-800/20",
  //   href: "/group-head",
  //   authType: "standard",
  //   accent: "text-emerald-700",
  //   badgeBg: "bg-emerald-100 text-emerald-700",
  // },
  {
    id: "admin",
    label: "Admin",
    sublabel: "DIN",
    description: "Full org-wide control — users, reports, compliance and settings.",
    icon: KeyRound,
    color: "from-green-800 to-green-950",
    border: "border-green-300",
    bg: "bg-green-100",
    ring: "ring-green-700",
    btnClass:
      "from-green-800 to-green-700 hover:from-green-700 hover:to-green-600 shadow-green-900/30",
    href: "/admin",
    authType: "standard",
    accent: "text-green-800",
    badgeBg: "bg-green-200 text-green-900",
  },
];

const FEATURES = [
  { icon: ClipboardList, text: "Track commitments across your entire org" },
  { icon: TrendingUp, text: "Real-time delivery analytics and reports" },
  { icon: Bell, text: "Instant escalation alerts for delayed tasks" },
  { icon: CheckCircle2, text: "Acknowledge and close deliveries fast" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, requestMagicLink, isLoading, error, clearError } = useAuthStore();

  const [selectedRole, setSelectedRole] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState("role");

  const role = ROLES.find((r) => r.id === selectedRole);

  async function handleLogin(e) {
    if (e) e.preventDefault();
    clearError();
    const result = await login(email, password);
    if (result.success) {
      if (result.mustChangePassword) {
        router.push("/update-password");
        return;
      }
      if (result.role === "super_admin" || result.role === "admin") {
        router.push("/admin");
      } else if (result.role === "group_head") {
        router.push("/group-head");
      } else if (result.role === "engineer") {
        router.push("/engineer");
      } else {
        router.push("/team-lead");
      }
    }
  }

  async function handleMagicLink(e) {
    if (e) e.preventDefault();
    clearError();
    const result = await requestMagicLink(email);
    if (result.success) {
      alert(result.message || "Magic link sent!");
    }
  }

  function handleRoleSelect(id) {
    clearError();
    setSelectedRole(id);
    setStep("credentials");
  }

  function handleBack() {
    setStep("role");
    setSelectedRole(null);
  }

  return (
    <div className="min-h-screen flex">
      {/* ── Left Panel ── */}
      <div className="hidden lg:flex lg:w-[42%] bg-gradient-to-br from-green-900 via-green-800 to-emerald-900 flex-col relative overflow-hidden">
        {/* Background texture */}
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        {/* Blurred glow circles */}
        <div className="absolute top-[-80px] left-[-80px] w-72 h-72 bg-green-400/20 rounded-full blur-3xl" />
        <div className="absolute bottom-[-60px] right-[-60px] w-60 h-60 bg-emerald-300/20 rounded-full blur-3xl" />

        <div className="relative z-10 flex flex-col h-full p-10">
          {/* Logo */}
          <div>
            Parking AI
            {/* <StrudTrackLogo variant="light" size="lg" /> */}
          </div>

          {/* Centre copy */}
          

          {/* Footer */}
          <p className="text-green-200/40 text-xs">
            Developed by{" "}
            <a
              href="https://pioneverse.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-green-200/70 transition-colors"
            >
              Pioneverse Technologies
            </a>
          </p>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Mobile logo */}
        <header className="lg:hidden px-6 pt-6 pb-2">
          {/* <StrudTrackLogo variant="dark" size="md" /> */}
        </header>

        <div className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-md">

            {/* Step header */}
            <div className="mb-8">
              {step === "credentials" && (
                <button
                  onClick={handleBack}
                  className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-slate-700 transition-colors mb-5 font-medium"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  All roles
                </button>
              )}
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {step === "role" ? "Welcome back" : `Sign in as ${role?.label}`}
              </h1>
              <p className="text-sm text-gray-400 mt-1">
                {step === "role"
                  ? "Select your role to continue"
                  : `${role?.sublabel} · StrudTrack`}
              </p>
            </div>

            {step === "role" ? (
              /* ── Role Selector ── */
              <div className="space-y-3">
                {ROLES.map((r) => {
                  const Icon = r.icon;
                  return (
                    <button
                      key={r.id}
                      onClick={() => handleRoleSelect(r.id)}
                      className="w-full group flex items-center gap-4 px-5 py-4 rounded-2xl border border-gray-200 hover:border-gray-300 bg-white hover:bg-slate-50/80 shadow-sm hover:shadow-md transition-all text-left"
                    >
                      <div
                        className={`w-12 h-12 flex-shrink-0 rounded-xl bg-gradient-to-br ${r.color} flex items-center justify-center shadow-md`}
                      >
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-sm font-bold text-slate-900">{r.label}</span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${r.badgeBg}`}>
                            {r.sublabel}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 truncate">{r.description}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                    </button>
                  );
                })}
              </div>
            ) : (
              /* ── Credentials Form ── */
              <div className="space-y-5">
                {/* Role chip */}
                <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border ${role?.border} ${role?.bg}`}>
                  <div className={`w-5 h-5 rounded-md bg-gradient-to-br ${role?.color} flex items-center justify-center`}>
                    {role && <role.icon className="w-3 h-3 text-white" />}
                  </div>
                  <span className={`text-xs font-semibold ${role?.accent}`}>{role?.label}</span>
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                    {error}
                  </div>
                )}

                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">
                    Work email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-350 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                      placeholder="you@strudcom.com"
                      className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-500 placeholder:text-gray-350 placeholder:text-gray-400 transition-all"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-11 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-500 placeholder:text-gray-400 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Sign in button */}
                <button
                  onClick={handleLogin}
                  disabled={isLoading}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r ${role?.btnClass} text-white text-sm font-semibold rounded-xl shadow-lg transition-all disabled:opacity-60`}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Signing in...
                    </span>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-gray-100" />
                  <span className="text-xs text-gray-400 font-medium">or</span>
                  <div className="flex-1 h-px bg-gray-100" />
                </div>

                {/* Magic link */}
                <button
                  type="button"
                  onClick={handleMagicLink}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 border border-gray-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl shadow-sm transition-all disabled:opacity-60"
                >
                  <Send className="w-4 h-4 text-gray-400" />
                  Send magic link
                </button>
              </div>
            )}

            {/* <p className="text-center text-xs text-gray-400 mt-8">
              Protected by StrudTrack Security &middot;{" "}
              <a href="#" className="underline hover:text-slate-600 transition-colors">
                Privacy Policy
              </a>
            </p> */}
          </div>
        </div>

        {/* Mobile footer */}
        <footer className="lg:hidden text-center py-4 text-xs text-gray-400">
          Developed by{" "}
          <a
            href="https://pioneverse.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Pioneverse Technologies
          </a>
        </footer>
      </div>
    </div>
  );
}
