import { Router } from "express";
import { env } from "../config/env.js";
import {
  completeGoogleOAuth,
  createGoogleCalendarEvent,
  getCalendarConnectionStatus,
  getGoogleAuthUrl,
} from "../services/googleCalendar.js";
import { getTaskById, updateTask } from "../services/store.js";

const router = Router();

router.get("/status", async (req, res, next) => {
  try {
    const status = await getCalendarConnectionStatus(req.studentId);
    res.json(status);
  } catch (err) {
    next(err);
  }
});

router.get("/auth-url", (req, res) => {
  try {
    const url = getGoogleAuthUrl(req.studentId);
    res.json({ url });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/callback", async (req, res) => {
  const code = req.query.code;
  const studentId = req.query.state || "default-student";

  if (!code || typeof code !== "string") {
    return res.redirect(`${env.frontendUrl}/calendar?error=missing_oauth_code`);
  }

  try {
    await completeGoogleOAuth(code, String(studentId));
    res.redirect(`${env.frontendUrl}/calendar?connected=true`);
  } catch (err) {
    res.redirect(
      `${env.frontendUrl}/calendar?error=${encodeURIComponent(err.message)}`
    );
  }
});

router.post("/approve/:taskId", async (req, res, next) => {
  try {
    const task = await getTaskById(req.params.taskId, req.studentId);
    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }
    if (!task.deadline) {
      return res.status(400).json({
        error: "Cannot schedule a calendar event without a confirmed deadline.",
      });
    }

    const googleResult = await createGoogleCalendarEvent(req.studentId, task);

    const updated = await updateTask(
      task.id,
      {
        calendarApproved: true,
        calendarEventId: googleResult.eventId || `approved-${task.id}`,
        calendarEventLink: googleResult.eventLink || null,
      },
      req.studentId
    );

    res.json({
      task: updated,
      syncedToGoogle: googleResult.syncedToGoogle,
      eventLink: googleResult.eventLink,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
