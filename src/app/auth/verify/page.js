"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useAuthStore from "../../../store/useAuthStore";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

function VerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { verifyMagicLink } = useAuthStore();
  const [status, setStatus] = useState("verifying"); // verifying | success | error
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setStatus("error");
      setErrorMsg("No token found in the link. Please request a new one.");
      return;
    }

    verifyMagicLink(token).then((result) => {
      if (result.success) {
        setStatus("success");
        if (result.mustChangePassword) {
          setTimeout(() => router.push("/update-password"), 800);
        } else if (result.role === "super_admin" || result.role === "admin") {
          setTimeout(() => router.push("/admin"), 800);
        } else if (result.role === "group_head") {
          setTimeout(() => router.push("/group-head"), 800);
        } else {
          setTimeout(() => router.push("/team-lead"), 800);
        }
      } else {
        setStatus("error");
        setErrorMsg(result.error || "This link is invalid or has expired.");
      }
    });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 w-full max-w-sm text-center">
        {status === "verifying" && (
          <>
            <Loader2 className="w-10 h-10 text-green-600 animate-spin mx-auto mb-4" />
            <h2 className="text-base font-semibold text-slate-800">Verifying your link...</h2>
            <p className="text-sm text-gray-400 mt-1">Just a moment</p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-4" />
            <h2 className="text-base font-semibold text-slate-800">Verified! Redirecting...</h2>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle className="w-10 h-10 text-red-400 mx-auto mb-4" />
            <h2 className="text-base font-semibold text-slate-800">Link expired</h2>
            <p className="text-sm text-gray-400 mt-1 mb-5">{errorMsg}</p>
            <button
              onClick={() => router.push("/login")}
              className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              Back to login
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyMagicLinkPage() {
  return (
    <Suspense>
      <VerifyContent />
    </Suspense>
  );
}
