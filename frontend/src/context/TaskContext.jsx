import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";
import { TaskContext } from "./useTasks";

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);
  const [backendError, setBackendError] = useState("");
  const [session, setSession] = useState(null);

  useEffect(() => {
    if (!supabase) return undefined;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const accessToken = session?.access_token || "";
  const user = session?.user || null;

  const refreshData = useCallback(async () => {
    try {
      const [tasksRes, announcementsRes] = await Promise.all([
        api.listTasks(accessToken),
        api.listAnnouncements(accessToken),
      ]);
      setTasks(tasksRes.tasks || []);
      setAnnouncements(announcementsRes.announcements || []);
      setBackendConnected(true);
      setBackendError("");
    } catch (err) {
      setBackendConnected(false);
      setBackendError(
        err.message || "Could not connect to ClassCatch backend server."
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.listTasks(accessToken),
      api.listAnnouncements(accessToken),
    ])
      .then(([tasksRes, announcementsRes]) => {
        if (cancelled) return;
        setTasks(tasksRes.tasks || []);
        setAnnouncements(announcementsRes.announcements || []);
        setBackendConnected(true);
        setBackendError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setBackendConnected(false);
        setBackendError(
          err.message || "Could not connect to ClassCatch backend server."
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const addTask = async (newTask) => {
    const res = await api.createTask(newTask, accessToken);
    if (res.task) {
      setTasks((prev) => [res.task, ...prev]);
    }
    return res.task;
  };

  const addConfirmedTaskFromServer = (task, announcement) => {
    if (task) {
      setTasks((prev) => {
        const exists = prev.some((t) => t.id === task.id);
        return exists ? prev.map((t) => (t.id === task.id ? task : t)) : [task, ...prev];
      });
    }
    if (announcement) {
      setAnnouncements((prev) => [announcement, ...prev]);
    }
  };

  const updateTask = async (id, updates) => {
    const res = await api.updateTask(id, updates, accessToken);
    if (res.task) {
      setTasks((prev) => prev.map((t) => (t.id === id ? res.task : t)));
    }
    return res.task;
  };

  const deleteTask = async (id) => {
    await api.deleteTask(id, accessToken);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const toggleTaskStatus = async (id) => {
    const current = tasks.find((t) => t.id === id);
    if (!current) return;
    const nextStatus = current.status === "completed" ? "pending" : "completed";
    await updateTask(id, { status: nextStatus });
  };

  const approveCalendarEvent = async (id) => {
    const res = await api.approveCalendarEvent(id, accessToken);
    if (res.task) {
      setTasks((prev) => prev.map((t) => (t.id === id ? res.task : t)));
    }
    return res;
  };

  const addAnnouncement = (announcement) => {
    setAnnouncements((prev) => [
      { ...announcement, id: announcement.id || `ann-${Date.now()}`, createdAt: "Just now" },
      ...prev,
    ]);
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  return (
    <TaskContext.Provider
      value={{
        tasks,
        announcements,
        loading,
        backendConnected,
        backendError,
        user,
        accessToken,
        refreshData,
        addTask,
        addConfirmedTaskFromServer,
        updateTask,
        deleteTask,
        toggleTaskStatus,
        approveCalendarEvent,
        addAnnouncement,
        signOut,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}
