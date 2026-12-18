const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

async function request(path, options = {}, accessToken = "") {
  const headers = {
    ...(options.headers || {}),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.error || data.message || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  baseUrl: API_BASE_URL,

  getHealth: () => request("/api/health"),

  listTasks: (token) => request("/api/tasks", {}, token),

  createTask: (task, token) =>
    request(
      "/api/tasks",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(task),
      },
      token
    ),

  updateTask: (id, updates, token) =>
    request(
      `/api/tasks/${id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      },
      token
    ),

  deleteTask: (id, token) =>
    request(
      `/api/tasks/${id}`,
      {
        method: "DELETE",
      },
      token
    ),

  listAnnouncements: (token) => request("/api/announcements", {}, token),

  analyzeCapture: (formData, token) =>
    request(
      "/api/capture/analyze",
      {
        method: "POST",
        body: formData,
      },
      token
    ),

  confirmCapture: (payload, token) =>
    request(
      "/api/capture/confirm",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      token
    ),

  getCalendarStatus: (token) => request("/api/calendar/status", {}, token),

  getCalendarAuthUrl: (token) => request("/api/calendar/auth-url", {}, token),

  approveCalendarEvent: (taskId, token) =>
    request(
      `/api/calendar/approve/${taskId}`,
      {
        method: "POST",
      },
      token
    ),

  getReminders: (token) => request("/api/reminders", {}, token),
};

