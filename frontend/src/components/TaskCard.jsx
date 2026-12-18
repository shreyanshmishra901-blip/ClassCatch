import {
    AlertTriangle,
    CalendarCheck,
    CheckCircle2,
    Circle,
    Clock,
    FileText,
    Image as ImageIcon,
    Mic,
    Pencil,
    Trash2,
    Type,
    Users,
} from "lucide-react";

const SOURCE_META = {
    voice: { label: "Voice", icon: Mic },
    image: { label: "Whiteboard / Image", icon: ImageIcon },
    pdf: { label: "PDF Document", icon: FileText },
    text: { label: "Text Note", icon: Type },
};

const CONFIDENCE_STYLES = {
    high: "bg-emerald-50 text-emerald-700 border-emerald-200",
    medium: "bg-amber-50 text-amber-700 border-amber-200",
    low: "bg-rose-50 text-rose-700 border-rose-200",
};

function formatDeadline(deadline) {
    if (!deadline) return "Deadline missing — please verify";
    const parsed = new Date(deadline);
    if (Number.isNaN(parsed.getTime())) return deadline;
    return parsed.toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

export default function TaskCard({ task, onToggle, onEdit, onDelete }) {
    const sourceInfo = SOURCE_META[task.source] || SOURCE_META.text;
    const SourceIcon = sourceInfo.icon;
    const isCompleted = task.status === "completed";
    const confidenceStyle =
        CONFIDENCE_STYLES[task.confidence] || CONFIDENCE_STYLES.medium;

    return (
        <article
            className={`rounded-2xl border bg-white p-5 shadow-xs transition ${isCompleted ? "border-slate-200 opacity-75" : "border-slate-200 hover:border-indigo-200"
                }`}
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">
                        {task.subject || "General Subject"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                        <SourceIcon className="h-3.5 w-3.5" />
                        {sourceInfo.label}
                    </span>
                    {task.language && (
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600">
                            {task.language}
                        </span>
                    )}
                    <span className={`rounded-lg border px-2.5 py-0.5 capitalize ${confidenceStyle}`}>
                        {task.confidence || "medium"} confidence
                    </span>
                </div>

                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => onToggle(task.id)}
                        title={isCompleted ? "Mark as pending" : "Mark as completed"}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                        {isCompleted ? (
                            <>
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                Completed
                            </>
                        ) : (
                            <>
                                <Circle className="h-4 w-4 text-slate-400" />
                                Complete
                            </>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => onEdit(task)}
                        aria-label="Edit task"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
                    >
                        <Pencil className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(task.id)}
                        aria-label="Delete task"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            </div>

            <h3
                className={`mt-3 text-base font-semibold text-slate-900 ${isCompleted ? "line-through text-slate-500" : ""
                    }`}
            >
                {task.title}
            </h3>
            {task.topic && <p className="mt-1 text-sm text-slate-600">Topic: {task.topic}</p>}

            <div className="mt-4 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0 text-indigo-500" />
                    <span className={!task.deadline ? "font-medium text-amber-700" : ""}>
                        Due: {formatDeadline(task.deadline)}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 shrink-0 text-indigo-500" />
                    <span>Group: {task.groupSize || "Not specified"}</span>
                </div>
                <div className="sm:col-span-2">
                    <span className="font-medium text-slate-700">Submission:</span>{" "}
                    {task.submissionMethod || "Not specified"}
                </div>
                <div className="sm:col-span-2">
                    <span className="font-medium text-slate-700">Deliverables:</span>{" "}
                    {task.deliverables || "Not specified"}
                </div>
            </div>

            {task.uncertaintyNote && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                        <strong>Needs Review:</strong> {task.uncertaintyNote}
                    </span>
                </div>
            )}

            {task.conflictNote && (
                <div className="mt-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>
                        <strong>Classroom Conflict Detected:</strong> {task.conflictNote}
                    </span>
                </div>
            )}

            {task.calendarApproved && (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    <CalendarCheck className="h-3.5 w-3.5" />
                    Approved for Google Calendar
                </div>
            )}
        </article>
    );
}