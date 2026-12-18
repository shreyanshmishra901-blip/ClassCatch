import { Router } from "express";
import { listTasks } from "../services/store.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const tasks = await listTasks(req.studentId);
    const now = Date.now();
    const pendingWithDeadline = tasks
      .filter((t) => t.status === "pending" && t.deadline)
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

    const overdue = [];
    const dueWithin24Hours = [];
    const dueWithin3Days = [];
    const later = [];

    for (const task of pendingWithDeadline) {
      const dueMs = new Date(task.deadline).getTime();
      if (Number.isNaN(dueMs)) continue;
      const diffHours = (dueMs - now) / (1000 * 60 * 60);

      if (diffHours < 0) overdue.push(task);
      else if (diffHours <= 24) dueWithin24Hours.push(task);
      else if (diffHours <= 72) dueWithin3Days.push(task);
      else later.push(task);
    }

    res.json({
      overdue,
      dueWithin24Hours,
      dueWithin3Days,
      later,
      totalActiveReminders: pendingWithDeadline.length,
    });
  } catch (err) {
    next(err);
  }
});

export default router;

