import { z } from "zod";

export const SUPPORTED_LANGUAGES = [
  "Auto-detect",
  "English",
  "Hindi",
  "Bengali",
  "Odia",
  "Tamil",
  "Telugu",
  "Marathi",
  "Gujarati",
  "Punjabi",
  "Malayalam",
  "Kannada",
  "Urdu",
  "Assamese",
];

export const extractedTaskSchema = z.object({
  subject: z.string().default("General"),
  title: z.string().min(1),
  topic: z.string().default(""),
  deadline: z.string().default(""),
  submissionMethod: z.string().default(""),
  groupSize: z.string().default("Individual"),
  deliverables: z.string().default(""),
  language: z.string().default("English"),
  confidence: z.enum(["high", "medium", "low"]).default("medium"),
  uncertaintyNote: z.string().default(""),
  missingFields: z.array(z.string()).default([]),
  clarificationQuestions: z.array(z.string()).default([]),
  understoodSummary: z.string().default(""),
});

export const createTaskSchema = z.object({
  subject: z.string().trim().min(1, "Subject is required"),
  title: z.string().trim().min(1, "Task title is required"),
  topic: z.string().trim().optional().default(""),
  deadline: z.string().trim().optional().default(""),
  submissionMethod: z.string().trim().optional().default(""),
  groupSize: z.string().trim().optional().default("Individual"),
  deliverables: z.string().trim().optional().default(""),
  source: z.enum(["voice", "image", "pdf", "text"]).optional().default("text"),
  language: z.string().trim().optional().default("English"),
  status: z.enum(["pending", "completed"]).optional().default("pending"),
  confidence: z.enum(["high", "medium", "low"]).optional().default("medium"),
  uncertaintyNote: z.string().trim().optional().default(""),
  conflictNote: z.string().trim().optional().default(""),
  calendarApproved: z.boolean().optional().default(false),
  calendarEventId: z.string().nullable().optional().default(null),
  calendarEventLink: z.string().nullable().optional().default(null),
});

export const updateTaskSchema = createTaskSchema.partial();

export const confirmCaptureSchema = z.object({
  task: createTaskSchema,
  announcementSummary: z.string().trim().optional().default(""),
  sourceType: z.enum(["voice", "image", "pdf", "text"]).optional().default("text"),
  language: z.string().trim().optional().default("English"),
});

