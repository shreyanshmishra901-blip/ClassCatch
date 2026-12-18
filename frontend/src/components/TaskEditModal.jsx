import { useState } from "react";
import { X } from "lucide-react";

export default function TaskEditModal({ task, onClose, onSave }) {
    const [form, setForm] = useState({
        subject: task.subject || "",
        title: task.title || "",
        topic: task.topic || "",
        deadline: task.deadline || "",
        submissionMethod: task.submissionMethod || "",
        groupSize: task.groupSize || "",
        deliverables: task.deliverables || "",
        clearWarnings: false,
    });

    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const updates = {
            subject: form.subject.trim(),
            title: form.title.trim(),
            topic: form.topic.trim(),
            deadline: form.deadline,
            submissionMethod: form.submissionMethod.trim(),
            groupSize: form.groupSize.trim(),
            deliverables: form.deliverables.trim(),
        };
        if (form.clearWarnings) {
            updates.uncertaintyNote = "";
            updates.conflictNote = "";
            updates.confidence = "high";
        }
        onSave(task.id, updates);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-lg font-semibold text-slate-900">Review & Edit Task</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-medium text-slate-700">Subject</label>
                            <input
                                type="text"
                                required
                                value={form.subject}
                                onChange={handleChange("subject")}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700">Group Size</label>
                            <input
                                type="text"
                                value={form.groupSize}
                                onChange={handleChange("groupSize")}
                                placeholder="e.g. Individual or Team of 3"
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700">Task Title</label>
                        <input
                            type="text"
                            required
                            value={form.title}
                            onChange={handleChange("title")}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700">Topic</label>
                        <input
                            type="text"
                            value={form.topic}
                            onChange={handleChange("topic")}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-medium text-slate-700">Deadline</label>
                            <input
                                type="datetime-local"
                                value={form.deadline}
                                onChange={handleChange("deadline")}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700">
                                Submission Method
                            </label>
                            <input
                                type="text"
                                value={form.submissionMethod}
                                onChange={handleChange("submissionMethod")}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700">Deliverables</label>
                        <textarea
                            rows={2}
                            value={form.deliverables}
                            onChange={handleChange("deliverables")}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>

                    {(task.uncertaintyNote || task.conflictNote) && (
                        <label className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                            <input
                                type="checkbox"
                                checked={form.clearWarnings}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, clearWarnings: e.target.checked }))
                                }
                                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                            />
                            Mark review/conflict warnings as resolved
                        </label>
                    )}

                    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}