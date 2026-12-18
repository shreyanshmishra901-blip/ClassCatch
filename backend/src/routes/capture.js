import { Router } from "express";
import multer from "multer";
import { runClassCatchAgent } from "../agent/classCatchAgent.js";
import { createAnnouncement, createTask, storageBackend } from "../services/store.js";
import { confirmCaptureSchema } from "../validation/schemas.js";

const ALLOWED_MIME_PREFIXES = ["image/", "audio/"];
const ALLOWED_EXACT_MIMES = ["application/pdf"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok =
      ALLOWED_EXACT_MIMES.includes(file.mimetype) ||
      ALLOWED_MIME_PREFIXES.some((prefix) => file.mimetype.startsWith(prefix));
    if (!ok) {
      return cb(
        new Error(
          `Unsupported file format (${file.mimetype}). Please upload an image, audio file, or PDF.`
        )
      );
    }
    cb(null, true);
  },
});

const router = Router();

router.post("/analyze", upload.single("file"), async (req, res, next) => {
  try {
    const mode = req.body.mode || "text";
    const language = req.body.language || "Auto-detect";
    const fallbackText = (req.body.text || "").trim();

    if (!["voice", "image", "pdf", "text"].includes(mode)) {
      return res.status(400).json({ error: `Unsupported capture mode: ${mode}` });
    }

    if (!req.file && !fallbackText) {
      return res.status(400).json({
        error: "Please attach a file/recording or enter classroom text before analyzing.",
      });
    }

    const result = await runClassCatchAgent({
      studentId: req.studentId,
      mode,
      language,
      fallbackText,
      fileBuffer: req.file?.buffer || null,
      fileMimeType: req.file?.mimetype || "",
      fileName: req.file?.originalname || "",
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/confirm", async (req, res, next) => {
  try {
    const parsed = confirmCaptureSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid task confirmation payload",
        details: parsed.error.flatten(),
      });
    }

    const { task: taskData, announcementSummary, sourceType, language } = parsed.data;
    const { task, storage } = await createTask(taskData, req.studentId);

    const announcement = await createAnnouncement(
      {
        sourceType,
        language,
        summary: announcementSummary || `${task.subject}: ${task.title}`,
      },
      req.studentId
    );

    res.status(201).json({
      task,
      announcement,
      trace: {
        understood: `Confirmed task "${task.title}" (${task.subject}).`,
        plan: [
          "Validate student-reviewed task fields with Zod",
          `Persist task and announcement to ${storage}`,
        ],
        steps: [
          {
            tool: "save_task_to_database",
            input: `subject="${task.subject}", title="${task.title}", storage=${storage}`,
            observation: `Task saved with id=${task.id} in ${storageBackend()}.`,
          },
        ],
        questions: [],
        finalResult: "Task saved and added to your ClassCatch dashboard.",
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;

