"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, XCircle, ArrowRight, RefreshCw } from "lucide-react";

function GmailIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="52 42 88 66" className={className} xmlns="http://www.w3.org/2000/svg">
      <path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6"/>
      <path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15"/>
      <path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2"/>
      <path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92"/>
      <path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2C60.47 39.35 52 43.58 52 51"/>
    </svg>
  );
}

const NEXT_STEPS = [
  { n: "1", title: "Inbox Scanning", desc: "New emails with attachments are detected automatically" },
  { n: "2", title: "MoM Parsing",    desc: "AI extracts action items from meeting notes" },
  { n: "3", title: "Tasks Created",  desc: "Commitments appear in the task list, ready for review" },
];

function GmailConnectContent() {
  const searchParams = useSearchParams();

  const success = searchParams.get("success") === "true";
  const error   = searchParams.get("error");
  const email   = searchParams.get("email");

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-green-50/10 flex flex-col items-center justify-center p-4">

      {/* Card */}
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl shadow-black/8 border border-gray-100 overflow-hidden">

        {/* Top band */}
        <div className={`h-1.5 w-full ${success ? "bg-gradient-to-r from-green-500 to-emerald-400" : "bg-gradient-to-r from-red-500 to-rose-400"}`} />

        <div className="p-8">
          {success ? (
            <>
              {/* Success icon */}
              <div className="flex justify-center mb-6">
                <div className="relative">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-10 h-10 text-green-600" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-white border-2 border-white rounded-full flex items-center justify-center shadow-sm">
                    <GmailIcon className="w-5 h-5" />
                  </div>
                </div>
              </div>

              <h1 className="text-2xl font-bold text-slate-900 text-center mb-2">Gmail Connected!</h1>
              <p className="text-sm text-gray-500 text-center mb-1">Successfully linked your account</p>

              {/* Email pill */}
              {email && (
                <div className="flex items-center justify-center gap-2 mt-3 mb-6">
                  <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-full">
                    <GmailIcon className="w-3.5 h-3.5" />
                    <span className="text-xs font-semibold text-slate-700">{email}</span>
                  </div>
                </div>
              )}

              {/* What's next */}
              <div className="mb-6 space-y-2.5">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest text-center mb-3">What happens next</p>
                {NEXT_STEPS.map(({ n, title, desc }) => (
                  <div key={n} className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-[11px] font-bold text-green-700">{n}</span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{title}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Link
                href="/admin/settings"
                className="inline-flex items-center justify-center gap-2 w-full py-3.5 bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 text-white font-semibold rounded-xl shadow-lg shadow-green-700/20 transition-all text-sm"
              >
                Return to Settings
                <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          ) : (
            <>
              {/* Error icon */}
              <div className="flex justify-center mb-6">
                <div className="relative">
                  <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
                    <XCircle className="w-10 h-10 text-red-500" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-white border-2 border-white rounded-full flex items-center justify-center shadow-sm">
                    <GmailIcon className="w-5 h-5" />
                  </div>
                </div>
              </div>

              <h1 className="text-2xl font-bold text-slate-900 text-center mb-2">Connection Failed</h1>
              <p className="text-sm text-gray-500 text-center mb-5">We couldn&apos;t link your Gmail account.</p>

              {/* Error detail */}
              {error && (
                <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-xl mb-6">
                  <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-700 leading-relaxed">{decodeURIComponent(error)}</p>
                </div>
              )}

              <div className="space-y-2.5">
                <Link
                  href="/admin/settings"
                  className="inline-flex items-center justify-center gap-2 w-full py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold rounded-xl shadow-lg shadow-blue-600/20 transition-all text-sm"
                >
                  <RefreshCw className="w-4 h-4" />
                  Try Again
                </Link>
                <Link
                  href="/admin/settings"
                  className="inline-flex items-center justify-center gap-2 w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-all text-sm"
                >
                  Back to Settings
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      <p className="mt-6 text-xs text-gray-400">SCPL · Task Management System</p>
    </div>
  );
}

export default function GmailConnectPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-green-50/10 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-6 h-6 text-gray-400 animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Setting things up…</p>
        </div>
      </div>
    }>
      <GmailConnectContent />
    </Suspense>
  );
}
