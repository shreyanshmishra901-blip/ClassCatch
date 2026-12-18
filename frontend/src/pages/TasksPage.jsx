import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Plus, Search } from "lucide-react";
import TaskCard from "../components/TaskCard";
import TaskEditModal from "../components/TaskEditModal";
import { useTasks } from "../context/useTasks";

const FILTERS = [
    { id: "all", label: "All Tasks" },
    { id: "pending", label: "Pending" },
    { id: "completed", label: "Completed" },
    { id: "review", label: "Needs Review" },
];

export default function TasksPage() {
    const { tasks, toggleTaskStatus, updateTask, deleteTask } = useTasks();
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [editingTask, setEditingTask] = useState(null);

    const conflictTasks = tasks.filter((t) => t.conflictNote);

    const filteredTasks = useMemo(() => {
        const q = search.trim().toLowerCase();
        return tasks.filter((task) => {
            if (filter === "pending" && task.status !== "pending") return false;
            if (filter === "completed" && task.status !== "completed") return false;
            if (
                filter === "review" &&
                !task.conflictNote &&
                !task.uncertaintyNote &&
                task.deadline
            ) {
                return false;
            }

            if (!q) return true;
            return [task.subject, task.title, task.topic, task.deliverables]
                .filter(Boolean)
                .some((field) => field.toLowerCase().includes(q));
        });
    }, [tasks, filter, search]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                        Academic Task Manager
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Review, edit, confirm, and resolve classroom tasks across all sources.
                    </p>
                </div>

                <Link
                    to="/capture"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4" />
                    New Capture
                </Link>
            </div>

            {conflictTasks.length > 0 && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                    <div>
                        <p className="font-semibold">
                            Classroom Intelligence Alert ({conflictTasks.length} conflict
                            {conflictTasks.length > 1 ? "s" : ""} detected)
                        </p>
                        <p className="mt-0.5 text-xs text-rose-800">
                            ClassCatch never silently overwrites conflicting deadlines. Review highlighted
                            tasks below and click the pencil icon to confirm the right date.
                        </p>
                    </div>
                </div>
            )}

            {/* Filter Tabs + Search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                    {FILTERS.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => setFilter(item.id)}
                            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${filter === item.id
                                    ? "bg-indigo-600 text-white"
                                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by subject, title, topic..."
                        className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                </div>
            </div>

            {/* Task List */}
            {filteredTasks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    No tasks match your current filter or search.
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {filteredTasks.map((task) => (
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