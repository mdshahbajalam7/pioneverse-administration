"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  RefreshCw,
  Trash2,
  AlertCircle,
  X,
} from "lucide-react";
import { outlookService } from "../../../services/outlookService";

function MicrosoftIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 21 21" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

function SkeletonLine({ w = "w-full", h = "h-4" }) {
  return <div className={`${w} ${h} bg-gray-100 rounded-lg animate-pulse`} />;
}

export default function GroupHeadSettingsPage() {
  const [outlookStatus, setOutlookStatus] = useState(null);
  const [isOutlookSyncing, setIsOutlookSyncing] = useState(false);
  const [loadingOutlook, setLoadingOutlook] = useState(true);
  const [outlookSyncMessage, setOutlookSyncMessage] = useState(null);
  const [confirmOutlookDisconnect, setConfirmOutlookDisconnect] = useState(false);

  useEffect(() => {
    fetchOutlookStatus();
  }, []);

  async function fetchOutlookStatus() {
    try {
      const resp = await outlookService.getStatus();
      if (resp.success) setOutlookStatus(resp);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingOutlook(false);
    }
  }

  async function handleConnectOutlook() {
    try {
      const resp = await outlookService.getAuthUrl();
      if (resp.success && resp.url) window.location.href = resp.url;
    } catch (e) {
      alert("Failed to get Microsoft authorization URL");
    }
  }

  async function handleDisconnectOutlook() {
    try {
      await outlookService.disconnect();
      setConfirmOutlookDisconnect(false);
      fetchOutlookStatus();
    } catch (e) {
      setOutlookSyncMessage({ ok: false, text: "Failed to disconnect" });
      setConfirmOutlookDisconnect(false);
    }
  }

  async function handleSyncOutlook() {
    try {
      setIsOutlookSyncing(true);
      setOutlookSyncMessage(null);
      const resp = await outlookService.sync();
      setOutlookSyncMessage({ ok: true, text: resp.message || "Sync started successfully" });
      fetchOutlookStatus();
    } catch (e) {
      setOutlookSyncMessage({ ok: false, text: e.response?.data?.message || "Failed to start sync" });
    } finally {
      setIsOutlookSyncing(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Email sync configuration</p>
      </div>

      <div>
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Email Integrations</h2>

        {/* Microsoft 365 Integration */}
        <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <MicrosoftIcon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-bold text-slate-900">Microsoft 365 Email Sync</h2>
              <p className="text-xs text-gray-400 mt-0.5">Auto-extract MoM tasks from Outlook attachments</p>
            </div>
            {!loadingOutlook && outlookStatus?.connected && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-green-50 border border-green-100 rounded-full flex-shrink-0">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[11px] font-semibold text-green-700">Connected</span>
              </div>
            )}
          </div>

          <div className="p-6">
            {loadingOutlook ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-2xl animate-pulse flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <SkeletonLine w="w-2/3" />
                    <SkeletonLine w="w-1/2" h="h-3" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <SkeletonLine h="h-16" />
                  <SkeletonLine h="h-16" />
                </div>
              </div>
            ) : outlookStatus?.connected ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3 p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <div className="w-10 h-10 bg-white shadow-sm border border-slate-200 rounded-xl flex items-center justify-center flex-shrink-0">
                    <MicrosoftIcon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">{outlookStatus.data.outlookAddress}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {outlookStatus.data.lastSyncAt
                        ? `Last synced · ${new Date(outlookStatus.data.lastSyncAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`
                        : `Status: ${outlookStatus.data.syncStatus ?? "idle"}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={handleSyncOutlook}
                      disabled={isOutlookSyncing || outlookStatus.data.syncStatus === "syncing"}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isOutlookSyncing || outlookStatus.data.syncStatus === "syncing" ? "animate-spin" : ""}`} />
                      {isOutlookSyncing ? "Syncing…" : "Sync Now"}
                    </button>
                    <button
                      onClick={() => setConfirmOutlookDisconnect(true)}
                      className="flex items-center gap-1.5 px-3 py-2 border border-red-200 text-red-600 hover:bg-red-50 bg-white rounded-lg text-xs font-semibold transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Disconnect
                    </button>
                  </div>
                </div>

                {outlookSyncMessage && (
                  <div className={`flex items-center gap-2 p-3 rounded-xl text-xs border ${
                    outlookSyncMessage.ok
                      ? "bg-green-50 border-green-100 text-green-700"
                      : "bg-red-50 border-red-100 text-red-600"
                  }`}>
                    {outlookSyncMessage.ok
                      ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
                    <span className="flex-1">{outlookSyncMessage.text}</span>
                    <button onClick={() => setOutlookSyncMessage(null)} className="hover:opacity-60 transition-opacity">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl">
                    <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider mb-1">Emails Processed</p>
                    <p className="text-2xl font-bold text-slate-800">{outlookStatus.data.totalEmailsProcessed ?? 0}</p>
                  </div>
                  <div className="p-4 bg-green-50 border border-green-100 rounded-xl">
                    <p className="text-[10px] font-bold text-green-600 uppercase tracking-wider mb-1">Tasks Extracted</p>
                    <p className="text-2xl font-bold text-slate-800">{outlookStatus.data.totalCommitmentsExtracted ?? 0}</p>
                  </div>
                </div>

                {confirmOutlookDisconnect && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-red-700">Disconnect Microsoft 365?</p>
                        <p className="text-xs text-red-600 mt-0.5">Auto-sync will stop. You can reconnect at any time.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleDisconnectOutlook}
                        className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-all"
                      >
                        Yes, Disconnect
                      </button>
                      <button
                        onClick={() => setConfirmOutlookDisconnect(false)}
                        className="px-4 py-2 text-xs font-medium text-gray-600 hover:bg-red-100 rounded-lg transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center text-center py-4 space-y-5">
                <div className="w-16 h-16 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center">
                  <MicrosoftIcon className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">No Microsoft 365 account connected</p>
                  <p className="text-xs text-gray-500 mt-1.5 max-w-xs leading-relaxed">
                    Link a Microsoft 365 account to automatically scan Outlook emails for MoM attachments and extract action items as tasks.
                  </p>
                </div>
                <div className="flex items-center gap-0 w-full max-w-xs">
                  {[
                    { n: "1", label: "Connect Outlook" },
                    { n: "2", label: "Scan Emails" },
                    { n: "3", label: "Extract Tasks" },
                  ].map(({ n, label }, i) => (
                    <div key={n} className="flex items-center flex-1">
                      <div className="flex flex-col items-center gap-1.5 flex-1">
                        <div className="w-7 h-7 bg-slate-100 border border-slate-200 rounded-full flex items-center justify-center">
                          <span className="text-[11px] font-bold text-slate-500">{n}</span>
                        </div>
                        <p className="text-[10px] font-semibold text-slate-500 whitespace-nowrap">{label}</p>
                      </div>
                      {i < 2 && <div className="h-px w-6 bg-slate-200 mb-4 flex-shrink-0" />}
                    </div>
                  ))}
                </div>
                <button
                  onClick={handleConnectOutlook}
                  className="flex items-center gap-2.5 px-6 py-3 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-600 hover:to-blue-500 text-white font-semibold rounded-xl shadow-lg shadow-blue-700/20 transition-all text-sm"
                >
                  <MicrosoftIcon className="w-4 h-4" />
                  Connect Microsoft 365
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
