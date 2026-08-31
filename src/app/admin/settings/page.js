"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Save,
  CheckCircle2,
  Clock,
  RefreshCw,
  Trash2,
  Sliders,
  AlertCircle,
  Mail,
  X,
} from "lucide-react";
import { gmailService } from "../../../services/gmailService";
import { outlookService } from "../../../services/outlookService";
import { configService } from "../../../services/configService";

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

function Toggle({ enabled, onChange, disabled }) {
  return (
    <button
      onClick={() => !disabled && onChange(!enabled)}
      disabled={disabled}
      className={`relative w-11 h-6 rounded-full transition-all disabled:opacity-40 disabled:cursor-not-allowed ${enabled ? "bg-green-500" : "bg-gray-200"}`}
    >
      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${enabled ? "right-1" : "left-1"}`} />
    </button>
  );
}

function SkeletonLine({ w = "w-full", h = "h-4" }) {
  return <div className={`${w} ${h} bg-gray-100 rounded-lg animate-pulse`} />;
}

export default function SettingsPage() {
  // Notification settings
  const [twoDay, setTwoDay] = useState(true);
  const [sameDay, setSameDay] = useState(true);
  const [overdueAlert, setOverdueAlert] = useState(true);
  const [overdueEmail, setOverdueEmail] = useState(true);
  const [overdueHour, setOverdueHour] = useState("09:00");

  // AI confidence threshold
  const [confidenceThreshold, setConfidenceThreshold] = useState(70);

  // Config load/save state
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [configLoadError, setConfigLoadError] = useState(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);
  const [configSaveError, setConfigSaveError] = useState(null);

  // Gmail state
  const [gmailStatus,      setGmailStatus]      = useState(null);
  const [isSyncing,        setIsSyncing]        = useState(false);
  const [loadingGmail,     setLoadingGmail]     = useState(true);
  const [syncMessage,      setSyncMessage]      = useState(null);
  const [confirmDisconnect,setConfirmDisconnect]= useState(false);

  // Outlook / Microsoft 365 state
  const [outlookStatus,         setOutlookStatus]         = useState(null);
  const [isOutlookSyncing,      setIsOutlookSyncing]      = useState(false);
  const [loadingOutlook,        setLoadingOutlook]        = useState(true);
  const [outlookSyncMessage,    setOutlookSyncMessage]    = useState(null);
  const [confirmOutlookDisconnect, setConfirmOutlookDisconnect] = useState(false);

  useEffect(() => {
    fetchGmailStatus();
    fetchOutlookStatus();
    fetchConfig();
  }, []);

  async function fetchConfig() {
    setLoadingConfig(true);
    setConfigLoadError(null);
    try {
      const resp = await configService.getConfig();
      if (resp.success) {
        const d = resp.data;
        setConfidenceThreshold(d.confidenceThreshold ?? 70);
        setTwoDay(d.notifications?.twoDayReminder ?? true);
        setSameDay(d.notifications?.sameDayReminder ?? true);
        setOverdueAlert(d.notifications?.overdueReminder ?? true);
        setOverdueEmail(d.notifications?.overdueEmailDigest ?? true);
        setOverdueHour(d.notifications?.overdueDigestTime ?? "09:00");
      }
    } catch (e) {
      setConfigLoadError(e.response?.data?.message || "Failed to load settings");
    } finally {
      setLoadingConfig(false);
    }
  }

  async function handleSaveConfig() {
    try {
      setSavingConfig(true);
      setConfigSaveError(null);
      await configService.updateConfig({
        confidenceThreshold,
        notifications: {
          twoDayReminder: twoDay,
          sameDayReminder: sameDay,
          overdueReminder: overdueAlert,
          overdueEmailDigest: overdueEmail,
          overdueDigestTime: overdueHour,
        },
      });
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 2000);
    } catch (e) {
      setConfigSaveError(e.response?.data?.message || "Failed to save settings");
    } finally {
      setSavingConfig(false);
    }
  }

  async function fetchGmailStatus() {
    try {
      const resp = await gmailService.getStatus();
      if (resp.success) setGmailStatus(resp);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingGmail(false);
    }
  }

  async function handleConnectGmail() {
    try {
      const resp = await gmailService.getAuthUrl();
      if (resp.success && resp.url) window.location.href = resp.url;
    } catch (e) {
      alert("Failed to get authorization url");
    }
  }

  async function handleDisconnectGmail() {
    try {
      await gmailService.disconnect();
      setConfirmDisconnect(false);
      fetchGmailStatus();
    } catch (e) {
      setSyncMessage({ ok: false, text: "Failed to disconnect" });
      setConfirmDisconnect(false);
    }
  }

  async function handleSyncGmail() {
    try {
      setIsSyncing(true);
      setSyncMessage(null);
      const resp = await gmailService.sync();
      setSyncMessage({ ok: true, text: resp.message || "Sync started successfully" });
      fetchGmailStatus();
    } catch (e) {
      setSyncMessage({ ok: false, text: e.response?.data?.message || "Failed to start sync" });
    } finally {
      setIsSyncing(false);
    }
  }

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

  const thresholdColor =
    confidenceThreshold >= 80 ? "text-green-700 bg-green-100" :
    confidenceThreshold >= 60 ? "text-yellow-700 bg-yellow-100" :
    "text-red-700 bg-red-100";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Notification timing, email sync, and AI confidence rules</p>
        </div>
        <button
          onClick={handleSaveConfig}
          disabled={loadingConfig || savingConfig}
          className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl shadow transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
            configSaved
              ? "bg-green-500 text-white"
              : "bg-gradient-to-r from-green-800 to-green-700 hover:from-green-700 hover:to-green-600 text-white"
          }`}
        >
          {savingConfig
            ? <RefreshCw className="w-4 h-4 animate-spin" />
            : configSaved
            ? <CheckCircle2 className="w-4 h-4" />
            : <Save className="w-4 h-4" />}
          {savingConfig ? "Saving..." : configSaved ? "Saved!" : "Save Settings"}
        </button>
      </div>

      {/* Save error */}
      {configSaveError && (
        <div className="flex items-center gap-2 p-3.5 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {configSaveError}
        </div>
      )}

      {/* Load error with retry */}
      {configLoadError && (
        <div className="flex items-center justify-between p-3.5 bg-red-50 border border-red-100 rounded-xl">
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> {configLoadError}
          </div>
          <button
            onClick={fetchConfig}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 rounded-lg transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* ── AI Confidence Threshold ── */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-purple-100 rounded-xl flex items-center justify-center">
            <Sliders className="w-[18px] h-[18px] text-purple-700" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">AI Confidence Threshold</h2>
            <p className="text-xs text-gray-400 mt-0.5">Tasks below this confidence stay in Pending Review</p>
          </div>
        </div>

        {loadingConfig ? (
          <div className="space-y-3">
            <SkeletonLine w="w-2/3" />
            <SkeletonLine w="w-full" h="h-3" />
            <div className="grid grid-cols-2 gap-3">
              <SkeletonLine h="h-14" />
              <SkeletonLine h="h-14" />
            </div>
          </div>
        ) : (
          <>
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-700">Minimum confidence to auto-approve</span>
                <span className={`text-sm font-bold px-2.5 py-0.5 rounded-full ${thresholdColor}`}>
                  {confidenceThreshold}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={confidenceThreshold}
                onChange={e => setConfidenceThreshold(Number(e.target.value))}
                className="w-full accent-purple-700"
              />
              <div className="flex justify-between mt-1">
                <span className="text-[10px] text-gray-400">0% (review all)</span>
                <span className="text-[10px] text-gray-400">100% (review all)</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 bg-yellow-50 border border-yellow-100 rounded-xl">
                <p className="text-xs font-semibold text-yellow-800 mb-0.5">Below {confidenceThreshold}%</p>
                <p className="text-xs text-yellow-700">Task stays in <span className="font-semibold">Pending Review</span> — admin must approve manually</p>
              </div>
              <div className="p-3.5 bg-green-50 border border-green-100 rounded-xl">
                <p className="text-xs font-semibold text-green-800 mb-0.5">At or above {confidenceThreshold}%</p>
                <p className="text-xs text-green-700">Task is <span className="font-semibold">Auto-Approved</span> and assigned to the team member</p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── Notification Timing ── */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-green-100 rounded-xl flex items-center justify-center">
            <Bell className="w-[18px] h-[18px] text-green-700" />
          </div>
          <h2 className="text-sm font-bold text-slate-900">Notification Timing</h2>
        </div>

        {loadingConfig ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div className="space-y-1.5">
                  <SkeletonLine w="w-40" h="h-3.5" />
                  <SkeletonLine w="w-56" h="h-3" />
                </div>
                <div className="w-11 h-6 bg-gray-100 rounded-full animate-pulse" />
              </div>
            ))}
            <SkeletonLine w="w-32" h="h-9" />
          </div>
        ) : (
          <>
            <div className="space-y-1">
              {[
                { label: "2-day deadline reminder", sub: "Alert sent 2 days before due date", enabled: twoDay, onChange: setTwoDay },
                { label: "Same-day deadline alert", sub: "Alert sent on the day of the deadline", enabled: sameDay, onChange: setSameDay },
                { label: "Overdue alerts", sub: "Alert sent when deadline is missed", enabled: overdueAlert, onChange: setOverdueAlert },
              ].map(n => (
                <div key={n.label} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{n.label}</p>
                    <p className="text-xs text-gray-400">{n.sub}</p>
                  </div>
                  <Toggle enabled={n.enabled} onChange={n.onChange} />
                </div>
              ))}

              {/* Overdue task email digest — separate email channel (one mail per person) */}
              <div className="flex items-center justify-between py-3 border-t border-gray-100">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800">Overdue task email digest</p>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 border border-indigo-100 rounded-full text-[10px] font-semibold text-indigo-600">
                      <Mail className="w-3 h-3" /> Email
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">One email per person listing their overdue tasks. Group heads also receive their team list. Tasks already emailed are not repeated.</p>
                </div>
                <Toggle enabled={overdueEmail} onChange={setOverdueEmail} />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">
                <Clock className="w-3.5 h-3.5 inline mr-1" />
                Daily overdue digest time
              </label>
              <input
                type="time"
                value={overdueHour}
                onChange={e => setOverdueHour(e.target.value)}
                className="px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500"
              />
              <p className="text-[11px] text-gray-400 mt-1.5">Time (IST) the daily reminders and the overdue email digest are sent.</p>
            </div>
          </>
        )}
      </div>

      {/* ── Email Integrations header ── */}
      <div>
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Email Integrations</h2>
        <div className="space-y-4">

      {/* ── Gmail Integration ── */}
      {/* <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
        
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3">
          <div className="w-9 h-9 bg-red-50 border border-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <GmailIcon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-bold text-slate-900">Email Sync Integration</h2>
            <p className="text-xs text-gray-400 mt-0.5">Auto-extract MoM tasks from Gmail attachments</p>
          </div>
          {!loadingGmail && gmailStatus?.connected && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-green-50 border border-green-100 rounded-full flex-shrink-0">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[11px] font-semibold text-green-700">Connected</span>
            </div>
          )}
        </div>

        <div className="p-6">
          {loadingGmail ? (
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
          ) : gmailStatus?.connected ? (
            <div className="space-y-4">
            
              <div className="flex flex-wrap items-center gap-3 p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <div className="w-10 h-10 bg-white shadow-sm border border-slate-200 rounded-xl flex items-center justify-center flex-shrink-0">
                  <GmailIcon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-800 truncate">{gmailStatus.data.gmailAddress}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {gmailStatus.data.lastSyncAt
                      ? `Last synced · ${new Date(gmailStatus.data.lastSyncAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`
                      : `Status: ${gmailStatus.data.syncStatus ?? "idle"}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={handleSyncGmail}
                    disabled={isSyncing || gmailStatus.data.syncStatus === "syncing"}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing || gmailStatus.data.syncStatus === "syncing" ? "animate-spin" : ""}`} />
                    {isSyncing ? "Syncing…" : "Sync Now"}
                  </button>
                  <button
                    onClick={() => setConfirmDisconnect(true)}
                    className="flex items-center gap-1.5 px-3 py-2 border border-red-200 text-red-600 hover:bg-red-50 bg-white rounded-lg text-xs font-semibold transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Disconnect
                  </button>
                </div>
              </div>

            
              {syncMessage && (
                <div className={`flex items-center gap-2 p-3 rounded-xl text-xs border ${
                  syncMessage.ok
                    ? "bg-green-50 border-green-100 text-green-700"
                    : "bg-red-50 border-red-100 text-red-600"
                }`}>
                  {syncMessage.ok
                    ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
                  <span className="flex-1">{syncMessage.text}</span>
                  <button onClick={() => setSyncMessage(null)} className="hover:opacity-60 transition-opacity">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl">
                  <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider mb-1">Emails Processed</p>
                  <p className="text-2xl font-bold text-slate-800">{gmailStatus.data.totalEmailsProcessed ?? 0}</p>
                </div>
                <div className="p-4 bg-green-50 border border-green-100 rounded-xl">
                  <p className="text-[10px] font-bold text-green-600 uppercase tracking-wider mb-1">Tasks Extracted</p>
                  <p className="text-2xl font-bold text-slate-800">{gmailStatus.data.totalCommitmentsExtracted ?? 0}</p>
                </div>
              </div>

       
              {confirmDisconnect && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-red-700">Disconnect Gmail?</p>
                      <p className="text-xs text-red-600 mt-0.5">Auto-sync will stop. You can reconnect at any time.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleDisconnectGmail}
                      className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-all"
                    >
                      Yes, Disconnect
                    </button>
                    <button
                      onClick={() => setConfirmDisconnect(false)}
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
              <div className="w-16 h-16 bg-red-50 border border-red-100 rounded-2xl flex items-center justify-center">
                <GmailIcon className="w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">No Gmail account connected</p>
                <p className="text-xs text-gray-500 mt-1.5 max-w-xs leading-relaxed">
                  Link a Gmail account to automatically scan incoming emails for MoM attachments and extract action items as tasks.
                </p>
              </div>
              <div className="flex items-center gap-0 w-full max-w-xs">
                {[
                  { n: "1", label: "Connect Gmail" },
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
                onClick={handleConnectGmail}
                className="flex items-center gap-2.5 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold rounded-xl shadow-lg shadow-blue-600/20 transition-all text-sm"
              >
                <GmailIcon className="w-4 h-4" />
                Connect Google Workspace
              </button>
            </div>
          )}
        </div>
      </div> */}

      {/* ── Microsoft 365 Integration ── */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
        {/* Card header */}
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
              {/* Account row */}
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

              {/* Sync feedback */}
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

              {/* Stats */}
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

              {/* Inline disconnect confirm */}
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
            /* Not connected */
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

    </div>
  );
}
