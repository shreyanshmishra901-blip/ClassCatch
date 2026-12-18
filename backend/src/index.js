import cors from "cors";
import express from "express";
import multer from "multer";
import { env } from "./config/env.js";
import { isSupabaseConfigured } from "./config/supabase.js";
import { resolveStudentContext } from "./middleware/auth.js";
import announcementsRouter from "./routes/announcements.js";
import calendarRouter from "./routes/calendar.js";
import captureRouter from "./routes/capture.js";
import remindersRouter from "./routes/reminders.js";
import tasksRouter from "./routes/tasks.js";
import { isGoogleCalendarConfigured } from "./services/googleCalendar.js";
import { storageBackend } from "./services/store.js";

const app = express();

app.use(
  cors({
    origin: [env.frontendUrl, "http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(resolveStudentContext);

app.get("/", (_req, res) => {
  res.json({
    name: "ClassCatch API",
    status: "running",
    storage: storageBackend(),
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    storage: storageBackend(),
    integrations: {
      geminiConfigured: Boolean(env.geminiApiKey),
      supabaseConfigured: isSupabaseConfigured,
      googleCalendarConfigured: isGoogleCalendarConfigured(),
    },
  });
});

app.use("/api/tasks", tasksRouter);
app.use("/api/announcements", announcementsRouter);
app.use("/api/capture", captureRouter);
app.use("/api/calendar", calendarRouter);
app.use("/api/reminders", remindersRouter);

// Graceful error handler
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.message || "Internal server error",
  });
});

export { app };

if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`ClassCatch backend running on http://localhost:${env.port}`);
    console.log(`Storage mode: ${storageBackend()}`);
  });
}

