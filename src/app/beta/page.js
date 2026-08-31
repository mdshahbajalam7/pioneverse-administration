"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import StrudTrackLogo from "../../components/StrudTrackLogo";
import {
  Sparkles,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  User,
  Calendar,
  Tag,
  Zap,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  X,
  BarChart3,
  Circle,
  FileUp,
  MessageSquare,
  Clock,
  TrendingUp,
  ArrowUpRight,
  Building2,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://strudcomserver.vercel.app/api";

const PRIORITY_CONFIG = {
  critical: { label: "Critical", color: "text-red-700", bg: "bg-red-50", border: "border-red-200" },
  high: { label: "High", color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200" },
  medium: { label: "Medium", color: "text-yellow-700", bg: "bg-yellow-50", border: "border-yellow-200" },
  low: { label: "Low", color: "text-green-700", bg: "bg-green-50", border: "border-green-200" },
};

const TASK_TYPE_LABELS = {
  development: "Dev",
  design: "Design",
  testing: "QA",
  deployment: "Deploy",
  research: "Research",
  meeting: "Meeting",
  other: "Other",
};

function fileTitle(file) {
  return file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ").trim() || file.name;
}

export default function BetaPage() {

  const [selectedFile, setSelectedFile] = useState(null);
  const [textContent, setTextContent] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [taskFeedback, setTaskFeedback] = useState({});
  const [momFeedback, setMomFeedback] = useState(null);
  const [momFeedbackComment, setMomFeedbackComment] = useState("");
  const [momFeedbackSubmitting, setMomFeedbackSubmitting] = useState(false);
  const [fileContentPreview, setFileContentPreview] = useState(null); // { type: 'text'|'pdf'|'image'|'other', content: string|url }

  const fileInputRef = useRef(null);

  function reset() {
    setSelectedFile(null);
    setTextContent("");
    setMeetingTitle("");
    setResult(null);
    setError(null);
    setTaskFeedback({});
    setMomFeedback(null);
    setMomFeedbackComment("");
    setFileContentPreview(null);
  }

  function readFileForPreview(file) {
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    if (file.type === "application/pdf" || ext === "pdf") {
      setFileContentPreview({ type: "pdf", content: URL.createObjectURL(file) });
    } else if (file.type.startsWith("image/")) {
      setFileContentPreview({ type: "image", content: URL.createObjectURL(file) });
    } else if (["txt", "csv"].includes(ext) || file.type.startsWith("text/")) {
      const reader = new FileReader();
      reader.onload = (e) => setFileContentPreview({ type: "text", content: e.target.result });
      reader.readAsText(file);
    } else {
      // docx, xlsx — can't preview inline, show file info
      setFileContentPreview({ type: "other", content: null });
    }
  }

  function onDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) { setSelectedFile(f); setError(null); readFileForPreview(f); }
  }

  function onFileChange(e) {
    const f = e.target.files[0];
    if (f) { setSelectedFile(f); setError(null); readFileForPreview(f); }
  }

  async function handleSubmit() {
    if (!selectedFile && !textContent.trim()) {
      return setError("Please provide meeting notes, a file, or both.");
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const fd = new FormData();
      // Title: user-supplied > filename > fallback
      if (meetingTitle.trim()) {
        fd.append("title", meetingTitle.trim());
      } else if (selectedFile) {
        fd.append("title", fileTitle(selectedFile));
      }
      // Append text content if provided
      if (textContent.trim()) {
        fd.append("content", textContent.trim());
      }
      // Append file if provided
      if (selectedFile) {
        fd.append("document", selectedFile);
      }
      const res = await fetch(`${API_BASE}/mom`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Server error");
      setResult({ mom: data.data, tasks: data.data.extractedTasks || [] });
    } catch (err) {
      setError(err.message || "Failed to connect. Make sure strudcom_server is running.");
    } finally {
      setLoading(false);
    }
  }

  async function submitTaskFeedback(taskId, status) {
    setTaskFeedback(prev => ({ ...prev, [taskId]: { ...prev[taskId], status, submitting: true } }));
    try {
      await fetch(`${API_BASE}/tasks/${taskId}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewedBy: "beta-user" }),
      });
      setTaskFeedback(prev => ({ ...prev, [taskId]: { ...prev[taskId], submitting: false, done: true, status } }));
    } catch {
      setTaskFeedback(prev => ({ ...prev, [taskId]: { ...prev[taskId], submitting: false } }));
    }
  }

  async function submitMomFeedback(quality) {
    setMomFeedbackSubmitting(true);
    try {
      await fetch(`${API_BASE}/mom/${result.mom._id}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality, comment: momFeedbackComment.trim(), reviewedBy: "beta-user" }),
      });
      setMomFeedback(quality);
    } finally {
      setMomFeedbackSubmitting(false);
    }
  }

  const approvedCount = result
    ? result.tasks.filter(t => taskFeedback[t._id]?.done && taskFeedback[t._id]?.status === "approved").length : 0;
  const rejectedCount = result
    ? result.tasks.filter(t => taskFeedback[t._id]?.done && taskFeedback[t._id]?.status === "rejected").length : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50/20 to-blue-50/20">

      {/* ── Navbar ─────────────────────────────────────────── */}
      <header className="top-0 left-0 right-0 z-50 px-4 pt-4">
        <div className="max-w-[1600px] mx-auto">
          <div className="bg-white/70 backdrop-blur-xl border border-white/20 shadow-lg shadow-black/5 rounded-2xl px-5 sm:px-8">
            <div className="flex items-center justify-between h-18 py-3">

              {/* Left — logo */}
              <Link href="/" className="flex items-center flex-shrink-0">
                <StrudTrackLogo variant="dark" size="lg" />
              </Link>

              {/* Centre — title + tagline */}
              <div className="hidden sm:flex flex-col items-center text-center absolute left-1/2 -translate-x-1/2">
                <p className="text-[11px] font-semibold text-green-700 tracking-widest uppercase leading-none mb-1">
                  Beta Testing
                </p>
                <h1 className="text-sm font-bold text-slate-900 leading-snug">
                  AI-powered Task Commitment Tracking System
                </h1>
              </div>



            </div>

            {/* Mobile — centre block (below logo row) */}
            <div className="sm:hidden border-t border-slate-100 py-2.5 text-center">
              <p className="text-[10px] font-semibold text-green-700 tracking-widest uppercase">Beta Testing</p>
              <p className="text-xs font-bold text-slate-900 mt-0.5">AI-powered Task Commitment Tracking System</p>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-28 pb-16 px-4">
        <div className="max-w-[1600px] mx-auto">

          {!result ? (
            /* ── Upload Screen ───────────────────────────────── */
            <div className="flex flex-col items-center">

              {/* Hero */}
              <div className="text-center mb-10 max-w-2xl">
                <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-4 leading-tight tracking-tight">
                  Upload your MOM,<br />
                  <span className="bg-gradient-to-r from-green-600 to-blue-700 bg-clip-text text-transparent">
                    extract every action item
                  </span>
                </h1>
                <p className="text-gray-500 text-base max-w-md mx-auto leading-relaxed">
                  Drop your minutes of meeting document. The AI reads the entire file and surfaces every task, owner, priority, and deadline.
                </p>
              </div>

              {/* Upload card */}
              <div className="w-full max-w-lg">
                <div className="bg-white border border-gray-200/60 shadow-sm rounded-2xl overflow-hidden">

                  {/* Optional meeting title */}
                  {/* <div className="mx-5 mt-5">
                    <label className="text-xs font-medium text-gray-500 mb-1.5 block">
                      Meeting title <span className="text-gray-400">(optional — AI will detect if blank)</span>
                    </label>
                    <input
                      type="text"
                      value={meetingTitle}
                      onChange={e => setMeetingTitle(e.target.value)}
                      placeholder="e.g. Q1 Planning Meeting"
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 placeholder:text-gray-400 transition-all"
                    />
                  </div> */}

                  {/* ── Meeting notes textarea ───────────────────── */}
                  <div className="mx-5 mt-4">
                    <label className="text-xs font-medium text-gray-500 mb-1.5 block">
                      <MessageSquare className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />
                      Meeting notes <span className="text-gray-400">(optional if file is uploaded)</span>
                    </label>
                    <textarea
                      value={textContent}
                      onChange={e => { setTextContent(e.target.value); setError(null); }}
                      placeholder="Paste your minutes of meeting here…&#10;&#10;Include attendees, agenda, discussion points, action items, owners and deadlines."
                      rows={6}
                      className="w-full px-3.5 py-3 text-sm border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 placeholder:text-gray-400 transition-all leading-relaxed"
                    />
                    <p className="text-[11px] text-gray-400 mt-1 text-right">{textContent.length} chars</p>
                  </div>

                  {/* ── Divider with OR ───────────────────────────── */}
                  <div className="mx-5 mt-1 flex items-center gap-3">
                    <div className="flex-1 h-px bg-gray-200" />
                    <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">and / or</span>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>

                  {/* ── Drop zone ────────────────────────────────── */}
                  <div
                    onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={onDrop}
                    onClick={() => !selectedFile && fileInputRef.current?.click()}
                    className={`m-5 mt-3 border-2 border-dashed rounded-xl transition-all cursor-pointer ${dragOver
                      ? "border-green-500 bg-green-50/60"
                      : selectedFile
                        ? "border-green-300 bg-green-50/40 cursor-default"
                        : "border-slate-200 hover:border-green-400 hover:bg-green-50/20"
                      }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.webp"
                      onChange={onFileChange}
                      className="hidden"
                    />

                    {selectedFile ? (
                      (() => {
                        const isImg = selectedFile.type.startsWith("image/");
                        const previewUrl = isImg ? URL.createObjectURL(selectedFile) : null;
                        return (
                          <div className="p-4">
                            <div className="flex items-center gap-4">
                              {isImg ? (
                                <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 flex-shrink-0 bg-slate-100">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={previewUrl} alt="preview" className="w-full h-full object-cover" />
                                </div>
                              ) : (
                                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                  <FileText className="w-6 h-6 text-green-600" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-slate-900 truncate">{selectedFile.name}</p>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {(selectedFile.size / 1024).toFixed(1)} KB
                                  {isImg && <span className="ml-1.5 text-green-700 font-medium">· Vision AI</span>}
                                  {!isImg && <span className="ml-1.5">· Ready to extract</span>}
                                </p>
                              </div>
                              <button
                                onClick={e => { e.stopPropagation(); setSelectedFile(null); setError(null); }}
                                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all flex-shrink-0"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="flex flex-col items-center py-8 px-6 text-center">
                        <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center mb-3 border border-green-100">
                          <FileUp className="w-6 h-6 text-green-600" />
                        </div>
                        <p className="text-sm font-semibold text-slate-800 mb-1">Drop your MOM file here</p>
                        <p className="text-xs text-gray-400 mb-4">or click to browse</p>
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {["PDF", "DOCX", "XLSX", "TXT", "CSV"].map(ext => (
                            <span key={ext} className="px-2.5 py-1 bg-slate-100 text-slate-500 text-[11px] font-medium rounded-md">
                              {ext}
                            </span>
                          ))}
                          {["PNG", "JPG", "WEBP"].map(ext => (
                            <span key={ext} className="px-2.5 py-1 bg-blue-50 text-blue-600 border border-blue-100 text-[11px] font-medium rounded-md">
                              {ext}
                            </span>
                          ))}
                        </div>
                        <p className="text-[11px] text-gray-400 mt-2.5">Max 10 MB</p>
                      </div>
                    )}
                  </div>

                  {/* Error */}
                  {error && (
                    <div className="mx-5 mb-0 flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-xl">
                      <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  )}

                  {/* Extract button */}
                  <div className="px-5 pb-5 pt-4">
                    <button
                      onClick={handleSubmit}
                      disabled={loading || (!selectedFile && !textContent.trim())}
                      className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 text-white font-semibold rounded-xl shadow-lg shadow-green-900/20 hover:shadow-green-900/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                      {loading ? (
                        <><Loader2 className="w-4 h-4 animate-spin" />Analysing…</>
                      ) : (
                        <><Zap className="w-4 h-4" />Extract Action Items</>
                      )}
                    </button>
                  </div>
                </div>

                {/* Info pills */}
                <div className="flex items-center justify-center gap-4 mt-5 flex-wrap">
                  {[
                    { icon: Sparkles, text: "AI-powered extraction" },
                    { icon: Clock, text: "Results in seconds" },
                    { icon: FileText, text: "File or plain text" },
                  ].map(({ icon: Icon, text }) => (
                    <span key={text} className="flex items-center gap-1.5 text-xs text-gray-400">
                      <Icon className="w-3.5 h-3.5" /> {text}
                    </span>
                  ))}
                </div>
              </div>
            </div>

          ) : (
            /* ── Results Screen — split layout ─────────────────── */
            <div className="max-w-[1600px] mx-auto">

              {/* Result header */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-xs font-semibold text-green-700">Extraction complete</span>
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900 leading-tight">{result.mom.title}</h2>
                  {result.mom.projectName && (
                    <div className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 bg-green-50 border border-green-200 rounded-full">
                      <Building2 className="w-3.5 h-3.5 text-green-700" />
                      <span className="text-xs font-semibold text-green-800">{result.mom.projectName}</span>
                    </div>
                  )}
                  <div className="gap-3 mt-3 text-sm text-gray-500">
                    {result.mom.meetingDate && (
                      <p className="flex items-center gap-1.5 mb-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(result.mom.meetingDate).toLocaleDateString("en-US", { dateStyle: "long" })}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 mb-1">
                      {result.mom.fileName && (
                        <p className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5" />
                          {result.mom.fileName}
                        </p>
                      )}
                      {result.mom.metadata?.processingTimeMs && (
                        <span className="flex items-center gap-1.5 text-green-700">
                          <Zap className="w-3.5 h-3.5" />
                          {(result.mom.metadata.processingTimeMs / 1000).toFixed(1)}s
                        </span>
                      )}
                    </div>
                    {result.mom.participants?.length > 0 && (
                      <p className="flex items-center gap-1.5 mb-1">
                        <User className="w-3.5 h-3.5" />
                        {result.mom.participants.join(", ")}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  onClick={reset}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm flex-shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  Upload Another
                </button>
              </div>

              {/* ── Two-column split ──────────────────────────────── */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* ── LEFT: Uploaded file preview ───────────────── */}
                <div className="lg:sticky lg:top-28 lg:self-start space-y-4">
                  <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Uploaded Content
                  </h3>

                  {/* File preview card */}
                  {selectedFile && (
                    <div className="bg-white border border-gray-200/60 rounded-2xl shadow-sm overflow-hidden">
                      {/* File info header */}
                      <div className="flex items-center gap-3 p-4 border-b border-gray-100">
                        <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center flex-shrink-0">
                          <FileText className="w-5 h-5 text-green-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{selectedFile.name}</p>
                          <p className="text-xs text-gray-400">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                        </div>
                      </div>

                      {/* File content preview */}
                      {fileContentPreview?.type === "pdf" && (
                        <div className="h-[500px]">
                          <iframe
                            src={fileContentPreview.content}
                            className="w-full h-full border-0"
                            title="PDF Preview"
                          />
                        </div>
                      )}
                      {fileContentPreview?.type === "image" && (
                        <div className="p-4">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={fileContentPreview.content}
                            alt="Uploaded file preview"
                            className="w-full rounded-xl object-contain max-h-[500px]"
                          />
                        </div>
                      )}
                      {fileContentPreview?.type === "text" && (
                        <div className="p-4 max-h-[500px] overflow-y-auto">
                          <pre className="text-xs text-slate-700 whitespace-pre-wrap font-mono leading-relaxed bg-slate-50 rounded-xl p-4 border border-slate-100">
                            {fileContentPreview.content}
                          </pre>
                        </div>
                      )}
                      {fileContentPreview?.type === "other" && (
                        <div className="p-6 text-center">
                          <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                            <FileText className="w-7 h-7 text-slate-400" />
                          </div>
                          <p className="text-sm text-slate-500">Preview not available for this file type</p>
                          <p className="text-xs text-gray-400 mt-1">The file has been processed by AI</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Meeting notes text preview */}
                  {textContent.trim() && (
                    <div className="bg-white border border-gray-200/60 rounded-2xl shadow-sm overflow-hidden">
                      <div className="flex items-center gap-3 p-4 border-b border-gray-100">
                        <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center flex-shrink-0">
                          <MessageSquare className="w-5 h-5 text-purple-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900">Meeting Notes</p>
                          <p className="text-xs text-gray-400">{textContent.length} characters</p>
                        </div>
                      </div>
                      <div className="p-4 max-h-[400px] overflow-y-auto">
                        <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{textContent}</p>
                      </div>
                    </div>
                  )}

                  {/* If neither file nor text */}
                  {!selectedFile && !textContent.trim() && (
                    <div className="bg-white border border-gray-200/60 rounded-2xl shadow-sm p-8 text-center">
                      <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm text-slate-500">No source content available</p>
                    </div>
                  )}
                </div>

                {/* ── RIGHT: AI Response ────────────────────────── */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                    Extracted Action Items
                    {result.tasks.length > 0 && (
                      <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-100">
                        {result.tasks.length} tasks
                      </span>
                    )}
                  </h3>

                  {/* Task cards */}
                  {result.tasks.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-2xl border border-gray-200/50">
                      <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-slate-600 font-semibold">No tasks found</p>
                      <p className="text-sm text-gray-400 mt-1">The document may not contain actionable items.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {result.tasks.map(task => {
                        const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
                        const fb = taskFeedback[task._id] || {};

                        return (
                          <div
                            key={task._id}
                            className={`bg-white border rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden ${fb.done
                              ? fb.status === "approved" ? "border-green-200" : "border-red-200"
                              : "border-gray-200/60 hover:border-gray-300"
                              }`}
                          >
                            <div className="p-5">
                              {/* badges row */}
                              <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border ${priority.color} ${priority.bg} ${priority.border}`}>
                                    <Circle className="w-1.5 h-1.5 fill-current" />
                                    {priority.label}
                                  </span>
                                  {task.taskType && (
                                    <span className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 rounded-full">
                                      {TASK_TYPE_LABELS[task.taskType] || task.taskType}
                                    </span>
                                  )}
                                </div>
                                {fb.done && (
                                  <span className={`flex-shrink-0 flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${fb.status === "approved" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"
                                    }`}>
                                    {fb.status === "approved"
                                      ? <CheckCircle2 className="w-3 h-3" />
                                      : <XCircle className="w-3 h-3" />}
                                    {fb.status === "approved" ? "Approved" : "Rejected"}
                                  </span>
                                )}
                              </div>

                              {/* title & description */}
                              <h3 className="font-semibold text-slate-900 text-sm leading-snug mb-1.5">{task.title}</h3>
                              {task.description && (
                                <p className="text-xs text-gray-500 leading-relaxed mb-3 line-clamp-2">{task.description}</p>
                              )}

                              {/* meta pills */}
                              <div className="flex flex-wrap gap-2 mb-3">
                                {task.assignedUsers?.length > 0 && (
                                  <span className="flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                                    <User className="w-3 h-3" /> {task.assignedUsers.map((u) => u.name || u.email).join(", ")}
                                  </span>
                                )}
                                {task.dueDate && (
                                  <span className="flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                                    <Calendar className="w-3 h-3" />
                                    {new Date(task.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                                  </span>
                                )}
                                {task.projectName && (
                                  <span className="flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                                    <Tag className="w-3 h-3" /> {task.projectName}
                                  </span>
                                )}
                              </div>

                              {/* tags */}
                              {task.tags?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mb-3">
                                  {task.tags.slice(0, 4).map(tag => (
                                    <span key={tag} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-medium rounded-full border border-blue-100">
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {/* approve / reject */}
                              {!fb.done && (
                                <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                                  <button
                                    onClick={() => submitTaskFeedback(task._id, "approved")}
                                    disabled={fb.submitting}
                                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-green-50 hover:bg-green-100 border border-green-200 text-green-700 text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
                                  >
                                    {fb.submitting && fb.status === "approved"
                                      ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      : <ThumbsUp className="w-3.5 h-3.5" />}
                                    Correct
                                  </button>
                                  <button
                                    onClick={() => submitTaskFeedback(task._id, "rejected")}
                                    disabled={fb.submitting}
                                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
                                  >
                                    {fb.submitting && fb.status === "rejected"
                                      ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      : <ThumbsDown className="w-3.5 h-3.5" />}
                                    Incorrect
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* AI Feedback card — dark slate */}
                  <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 shadow-xl">
                    {/* glow orbs */}
                    <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl -mr-24 -mt-24 pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-40 h-40 bg-blue-400/10 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none" />

                    <div className="relative z-10">
                      <div className="flex items-start justify-between gap-4 mb-5">
                        <div className="flex items-center gap-3">
                          <div>
                            <h3 className="font-bold text-white">How was the AI extraction?</h3>
                            <p className="text-sm text-gray-400">Your feedback helps improve the model</p>
                          </div>
                        </div>
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/10 text-gray-300 text-xs font-medium rounded-full border border-white/10">
                          <MessageSquare className="w-3 h-3" /> AI Feedback
                        </span>
                      </div>

                      {momFeedback ? (
                        <div className="flex items-center gap-3 p-4 bg-white/10 border border-white/10 rounded-xl">
                          <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                            <CheckCircle2 className="w-4 h-4 text-green-400" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white">Thanks for your feedback!</p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Marked as <span className="text-gray-300 font-medium">{momFeedback === "good" ? "Looks good" : "Needs work"}</span>
                              {momFeedbackComment.trim() && ` · "${momFeedbackComment.trim()}"`}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Comment input */}
                          <div>
                            <label className="text-xs font-medium text-gray-400 mb-1.5 block">
                              Comment <span className="text-gray-600">(optional)</span>
                            </label>
                            <textarea
                              value={momFeedbackComment}
                              onChange={e => setMomFeedbackComment(e.target.value)}
                              placeholder="What did the AI get right or miss? Any specific feedback…"
                              rows={2}
                              className="w-full px-4 py-3 text-sm bg-white/10 border border-white/10 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 placeholder:text-gray-600 text-white transition-all"
                            />
                          </div>

                          {/* Quality buttons */}
                          <div className="flex gap-3">
                            <button
                              onClick={() => submitMomFeedback("good")}
                              disabled={momFeedbackSubmitting}
                              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white hover:bg-gray-100 text-slate-900 text-sm font-semibold rounded-xl transition-all shadow-lg disabled:opacity-50"
                            >
                              {momFeedbackSubmitting
                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                : <ThumbsUp className="w-4 h-4" />}
                              Looks good
                            </button>
                            <button
                              onClick={() => submitMomFeedback("poor")}
                              disabled={momFeedbackSubmitting}
                              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50"
                            >
                              {momFeedbackSubmitting
                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                : <ThumbsDown className="w-4 h-4" />}
                              Needs work
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
      </main>
      <footer className="w-full bg-white border-t border-gray-100 flex items-center justify-center py-4">
        <span className="text-sm text-gray-500">Developed by <a href="https://pioneverse.com" target="_blank" rel="noopener noreferrer">Pioneverse Technologies</a></span>
      </footer>
    </div>
  );
}
