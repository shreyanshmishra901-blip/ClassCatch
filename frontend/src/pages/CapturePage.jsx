import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Check,
  FileText,
  Image as ImageIcon,
  Languages,
  Loader2,
  Mic,
  Sparkles,
  Square,
  Type,
  Upload,
} from "lucide-react";
import AgentTracePanel from "../components/AgentTracePanel";
import { SUPPORTED_LANGUAGES } from "../constants/languages";
import { useTasks } from "../context/useTasks";
import { api } from "../lib/api";

const INPUT_MODES = [
  { id: "voice", label: "Voice", icon: Mic },
  { id: "image", label: "Whiteboard / Photo", icon: ImageIcon },
  { id: "pdf", label: "PDF Notice", icon: FileText },
  { id: "text", label: "Text", icon: Type },
];

export default function CapturePage() {
  const navigate = useNavigate();
  const { addConfirmedTaskFromServer, accessToken } = useTasks();

  const [mode, setMode] = useState("voice");
  const [language, setLanguage] = useState("auto");
  const [textInput, setTextInput] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [micError, setMicError] = useState("");
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // AI analysis + agent trace state
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [draftTask, setDraftTask] = useState(null);
  const [trace, setTrace] = useState(null);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [imagePreviewUrl, audioUrl]);

  const selectedLanguageObj =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setSelectedFile(null);
    setMicError("");
    setErrorMsg("");
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl("");
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setSelectedFile(file);
    if (mode === "image" && file.type.startsWith("image/")) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(URL.createObjectURL(file));
    }
    if (mode === "voice" && file.type.startsWith("audio/")) {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(URL.createObjectURL(file));
    }
  };

  const startRecording = async () => {
    setMicError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const recordedFile = new File([blob], `classroom-voice-${Date.now()}.webm`, {
          type: "audio/webm",
        });
        setSelectedFile(recordedFile);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError(
        "Microphone access was blocked or unavailable. You can upload an audio file or type a text fallback below."
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedFile && !textInput.trim()) return;

    setAnalyzing(true);
    setErrorMsg("");
    setDraftTask(null);
    setTrace(null);

    try {
      const formData = new FormData();
      formData.append("mode", mode);
      formData.append("language", selectedLanguageObj.name);
      formData.append("text", textInput.trim());
      if (selectedFile) {
        formData.append("file", selectedFile);
      }

      const result = await api.analyzeCapture(formData, accessToken);
      setTrace(result.trace || null);
      setDraftTask(result.draftTask || null);
    } catch (err) {
      setErrorMsg(err.message || "Failed to analyze classroom input.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmSave = async (e) => {
    e.preventDefault();
    if (!draftTask) return;

    setSaving(true);
    setErrorMsg("");
    try {
      const result = await api.confirmCapture(
        {
          task: draftTask,
          announcementSummary: `${draftTask.subject || "Classroom"}: ${draftTask.title}`,
          sourceType: mode,
          language: draftTask.language || selectedLanguageObj.name,
        },
        accessToken
      );

      addConfirmedTaskFromServer(result.task, result.announcement);
      if (result.trace) {
        setTrace(result.trace);
      }
      navigate("/tasks");
    } catch (err) {
      setErrorMsg(err.message || "Could not save task.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Capture Classroom Information
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Record a spoken announcement, snap a whiteboard photo, upload a PDF, or type notes.
        </p>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: Input Form */}
        <form
          onSubmit={handleAnalyze}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-3"
        >
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {INPUT_MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleModeChange(id)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                  mode === id
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          {/* Language Selector */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <Languages className="h-4 w-4 text-indigo-600" />
              Classroom Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </div>

          {/* Mode-specific Controls */}
          {mode === "voice" && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center gap-3">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    <Mic className="h-4 w-4" />
                    Start Recording
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    <Square className="h-4 w-4" />
                    Stop Recording
                  </button>
                )}

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-4 w-4" />
                  Upload Audio File
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              {isRecording && (
                <p className="text-xs font-medium text-rose-600">
                  Recording microphone audio...
                </p>
              )}
              {micError && <p className="text-xs text-amber-700">{micError}</p>}
              {selectedFile && mode === "voice" && (
                <p className="text-xs font-medium text-emerald-700">
                  Audio ready: {selectedFile.name}
                </p>
              )}
              {audioUrl && <audio controls src={audioUrl} className="w-full" />}
            </div>
          )}

          {(mode === "image" || mode === "pdf") && (
            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <Upload className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2 text-xs text-slate-600">
                {mode === "image"
                  ? "Upload a whiteboard photo or classroom slide (JPG, PNG, WEBP)"
                  : "Upload an assignment sheet or notice (PDF)"}
              </p>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-medium text-indigo-700 shadow-xs ring-1 ring-slate-200 hover:bg-slate-50">
                Choose File
                <input
                  type="file"
                  accept={mode === "image" ? "image/*" : "application/pdf"}
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {selectedFile && (
                <p className="mt-3 text-xs font-medium text-emerald-700">
                  Selected: {selectedFile.name}
                </p>
              )}
              {imagePreviewUrl && (
                <img
                  src={imagePreviewUrl}
                  alt="Whiteboard preview"
                  className="mx-auto mt-4 max-h-56 rounded-xl border border-slate-200 object-contain"
                />
              )}
            </div>
          )}

          {/* Text / Fallback Note */}
          <div>
            <label className="block text-xs font-medium text-slate-700">
              {mode === "text"
                ? "Classroom Announcement or Task Notes"
                : "Optional Context or Text Fallback"}
            </label>
            <textarea
              rows={4}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Paste or type what the professor said (in any supported language)..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={analyzing || (!selectedFile && !textInput.trim())}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running ClassCatch Agent...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analyze Input with AI Agent
              </>
            )}
          </button>
        </form>

        {/* Right: Agent Trace & Review */}
        <div className="space-y-5 lg:col-span-2">
          <AgentTracePanel trace={trace} />

          {draftTask && (
            <form
              onSubmit={handleConfirmSave}
              className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Review &amp; Confirm Extracted Task
                </h3>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-700">
                  {draftTask.confidence || "medium"} confidence
                </span>
              </div>

              {draftTask.uncertaintyNote && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                  {draftTask.uncertaintyNote}
                </div>
              )}

              {draftTask.conflictNote && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-900">
                  <strong>Conflict:</strong> {draftTask.conflictNote}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Computer Networks"
                  value={draftTask.subject || ""}
                  onChange={(e) => setDraftTask({ ...draftTask, subject: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Task Title</label>
                <input
                  type="text"
                  required
                  value={draftTask.title || ""}
                  onChange={(e) => setDraftTask({ ...draftTask, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Topic</label>
                <input
                  type="text"
                  value={draftTask.topic || ""}
                  onChange={(e) => setDraftTask({ ...draftTask, topic: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Deadline (leave blank if unknown)
                </label>
                <input
                  type="datetime-local"
                  value={draftTask.deadline || ""}
                  onChange={(e) => setDraftTask({ ...draftTask, deadline: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Submission Method
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. LMS Portal"
                    value={draftTask.submissionMethod || ""}
                    onChange={(e) =>
                      setDraftTask({ ...draftTask, submissionMethod: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">Group Size</label>
                  <input
                    type="text"
                    placeholder="e.g. Individual"
                    value={draftTask.groupSize || ""}
                    onChange={(e) =>
                      setDraftTask({ ...draftTask, groupSize: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Deliverables
                </label>
                <textarea
                  rows={2}
                  value={draftTask.deliverables || ""}
                  onChange={(e) =>
                    setDraftTask({ ...draftTask, deliverables: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:bg-slate-400"
              >
                <Check className="h-4 w-4" />
                {saving ? "Saving to Database..." : "Confirm & Save Task"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
