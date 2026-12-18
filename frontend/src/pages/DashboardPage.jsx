import { useState } from "react";
import { Link } from "react-router-dom";
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    ListTodo,
    Megaphone,
    Plus,
} from "lucide-react";
import TaskCard from "../components/TaskCard";
import TaskEditModal from "../components/TaskEditModal";
import { useTasks } from "../context/useTasks";

export default function DashboardPage() {
    const { tasks, announcements, toggleTaskStatus, updateTask, deleteTask } = useTasks();
    const [editingTask, setEditingTask] = useState(null);

    const pendingTasks = tasks.filter((t) => t.status === "pending");
    const completedTasks = tasks.filter((t) => t.status === "completed");
    const reviewCount = tasks.filter(
        (t) => t.conflictNote || t.uncertaintyNote || !t.deadline
    ).length;

    const upcomingTasks = [...pendingTasks].sort((a, b) => {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
    });

    const stats = [
        {
            label: "Pending Tasks",
            value: pendingTasks.length,
            icon: ListTodo,
            color: "bg-indigo-50 text-indigo-600",
        },
        {
            label: "Completed Tasks",
            value: completedTasks.length,
            icon: CheckCircle2,
            color: "bg-emerald-50 text-emerald-600",
        },
        {
            label: "Upcoming Deadlines",
            value: pendingTasks.filter((t) => Boolean(t.deadline)).length,
            icon: Clock,
            color: "bg-sky-50 text-sky-600",
        },
        {
            label: "Needs Review",
            value: reviewCount,
            icon: AlertTriangle,
            color: "bg-amber-50 text-amber-600",
        },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                        Student Dashboard
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Track upcoming deadlines, pending coursework, and recent classroom notices.
                    </p>
                </div>

                <Link
                    to="/capture"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4" />
                    Capture Classroom Input
                </Link>
            </div>

            {/* Overview Stats */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map(({ label, value, icon: Icon, color }) => (
                    <div
                        key={label}
                        className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                        <div>
                            <p className="text-xs font-medium text-slate-500">{label}</p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
                        </div>
                        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                            <Icon className="h-5 w-5" />
                        </div>
                    </div>
                ))}
            </div>

            {/* Main Grid: Upcoming Deadlines + Recent Announcements */}
            <div className="grid gap-6 lg:grid-cols-3">
                <section className="space-y-4 lg:col-span-2">
                    <div className="flex items-center justify-between">
                        <h3 className="text-base font-semibold text-slate-900">
                            Upcoming Deadlines &amp; Pending Tasks
                        </h3>
                        <Link to="/tasks" className="text-xs font-medium text-indigo-600 hover:underline">
                            View all tasks
                        </Link>
                    </div>

                    {upcomingTasks.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                            No pending tasks right now! Click <strong>Capture Classroom Input</strong> to add
                            one.
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {upcomingTasks.map((task) => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    onToggle={toggleTaskStatus}
                                    onEdit={setEditingTask}
                                    onDelete={deleteTask}
                                />
                            ))}
                        </div>
                    )}
                </section>

                <aside className="space-y-6">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                            <Megaphone className="h-4 w-4 text-indigo-600" />
                            <h3 className="text-sm font-semibold text-slate-900">
                                Recent Classroom Announcements
                            </h3>
                        </div>
                        <div className="mt-3 space-y-3">
                            {announcements.map((item) => (
                                <div
                                    key={item.id}
                                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                                >
                                    <div className="flex items-center justify-between text-slate-500">
                                        <span className="font-semibold uppercase text-indigo-600">
                                            {item.sourceType} • {item.language}
                                        </span>
                                        <span>{item.createdAt}</span>
                                    </div>
                                    <p className="mt-1.5 text-slate-700">{item.summary}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                        <h3 className="text-sm font-semibold text-slate-900">
                            Recently Completed ({completedTasks.length})
                        </h3>
                        {completedTasks.length === 0 ? (
                            <p className="mt-2 text-xs text-slate-500">No completed tasks yet.</p>
                        ) : (
                            <ul className="mt-3 space-y-2">
                                {completedTasks.map((task) => (
                                    <li
                                        key={task.id}
                                        className="flex items-center justify-between rounded-xl bg-emerald-50/70 px-3 py-2 text-xs"
                                    >
                                        <span className="font-medium text-slate-800 line-through">
                                            {task.title}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => toggleTaskStatus(task.id)}
                                            className="text-indigo-600 hover:underline"
                                        >
                                            Undo
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </aside>
            </div>

            {editingTask && (
                <TaskEditModal
                    task={editingTask}
                    onClose={() => setEditingTask(null)}
                    onSave={updateTask}
                />
            )}
        </div>
    );
}