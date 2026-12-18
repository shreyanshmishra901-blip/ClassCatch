import { Router } from "express";
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from "../services/store.js";
import { createTaskSchema, updateTaskSchema } from "../validation/schemas.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const tasks = await listTasks(req.studentId);
    res.json({ tasks });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = createTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid task payload",
        details: parsed.error.flatten(),
      });
    }
    const { task, storage } = await createTask(parsed.data, req.studentId);
    res.status(201).json({ task, storage });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid task update payload",
        details: parsed.error.flatten(),
      });
    }
    const task = await updateTask(req.params.id, parsed.data, req.studentId);
    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.json({ task });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await deleteTask(req.params.id, req.studentId);
    if (!deleted) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;

