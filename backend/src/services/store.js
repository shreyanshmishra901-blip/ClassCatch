import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isSupabaseConfigured, supabase } from "../config/supabase.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_PATH = path.resolve(__dirname, "../../data/local-db.json");

function toAppTask(row) {
  return {
    id: row.id,
    userId: row.user_id,
    subject: row.subject,
    title: row.title,
    topic: row.topic || "",
    deadline: row.deadline || "",
    submissionMethod: row.submission_method || "",
    groupSize: row.group_size || "Individual",
    deliverables: row.deliverables || "",
    source: row.source || "text",
    language: row.language || "English",
    status: row.status || "pending",
    confidence: row.confidence || "medium",
    uncertaintyNote: row.uncertainty_note || "",
    conflictNote: row.conflict_note || "",
    calendarApproved: Boolean(row.calendar_approved),
    calendarEventId: row.calendar_event_id || null,
    calendarEventLink: row.calendar_event_link || null,
    createdAt: row.created_at,
  };
}

function toDbTask(task, studentId) {
  const payload = {};
  if (studentId !== undefined) payload.user_id = studentId;
  if (task.subject !== undefined) payload.subject = task.subject;
  if (task.title !== undefined) payload.title = task.title;
  if (task.topic !== undefined) payload.topic = task.topic;
  if (task.deadline !== undefined) payload.deadline = task.deadline;
  if (task.submissionMethod !== undefined) payload.submission_method = task.submissionMethod;
  if (task.groupSize !== undefined) payload.group_size = task.groupSize;
  if (task.deliverables !== undefined) payload.deliverables = task.deliverables;
  if (task.source !== undefined) payload.source = task.source;
  if (task.language !== undefined) payload.language = task.language;
  if (task.status !== undefined) payload.status = task.status;
  if (task.confidence !== undefined) payload.confidence = task.confidence;
  if (task.uncertaintyNote !== undefined) payload.uncertainty_note = task.uncertaintyNote;
  if (task.conflictNote !== undefined) payload.conflict_note = task.conflictNote;
  if (task.calendarApproved !== undefined) payload.calendar_approved = task.calendarApproved;
  if (task.calendarEventId !== undefined) payload.calendar_event_id = task.calendarEventId;
  if (task.calendarEventLink !== undefined) payload.calendar_event_link = task.calendarEventLink;
  payload.updated_at = new Date().toISOString();
  return payload;
}

function toAppAnnouncement(row) {
  return {
    id: row.id,
    sourceType: row.source_type,
    language: row.language || "English",
    summary: row.summary,
    rawExcerpt: row.raw_excerpt || "",
    createdAt: row.created_at
      ? new Date(row.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
      : "Just now",
  };
}

async function readLocalDb() {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf8");
    return JSON.parse(raw);
  } catch {
    return { tasks: [], announcements: [], calendarTokens: {} };
  }
}

async function writeLocalDb(db) {
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

export const storageBackend = () =>
  isSupabaseConfigured ? "supabase" : "local-json-fallback";

export async function listTasks(studentId = "default-student") {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("user_id", studentId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(`Supabase listTasks error: ${error.message}`);
    return (data || []).map(toAppTask);
  }

  const db = await readLocalDb();
  return db.tasks.filter((t) => (t.userId || "default-student") === studentId);
}

export async function getTaskById(id, studentId = "default-student") {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .eq("user_id", studentId)
      .maybeSingle();
    if (error) throw new Error(`Supabase getTaskById error: ${error.message}`);
    return data ? toAppTask(data) : null;
  }

  const db = await readLocalDb();
  return (
    db.tasks.find((t) => t.id === id && (t.userId || "default-student") === studentId) ||
    null
  );
}

export async function createTask(taskData, studentId = "default-student") {
  if (isSupabaseConfigured && supabase) {
    const dbPayload = toDbTask(taskData, studentId);
    const { data, error } = await supabase
      .from("tasks")
      .insert(dbPayload)
      .select()
      .single();
    if (error) throw new Error(`Supabase createTask error: ${error.message}`);
    return { task: toAppTask(data), storage: "supabase" };
  }

  const db = await readLocalDb();
  const created = {
    id: randomUUID(),
    userId: studentId,
    subject: taskData.subject || "General",
    title: taskData.title,
    topic: taskData.topic || "",
    deadline: taskData.deadline || "",
    submissionMethod: taskData.submissionMethod || "",
    groupSize: taskData.groupSize || "Individual",
    deliverables: taskData.deliverables || "",
    source: taskData.source || "text",
    language: taskData.language || "English",
    status: taskData.status || "pending",
    confidence: taskData.confidence || "medium",
    uncertaintyNote: taskData.uncertaintyNote || "",
    conflictNote: taskData.conflictNote || "",
    calendarApproved: Boolean(taskData.calendarApproved),
    calendarEventId: taskData.calendarEventId || null,
    calendarEventLink: taskData.calendarEventLink || null,
    createdAt: new Date().toISOString(),
  };
  db.tasks.unshift(created);
  await writeLocalDb(db);
  return { task: created, storage: "local-json-fallback" };
}

export async function updateTask(id, updates, studentId = "default-student") {
  if (isSupabaseConfigured && supabase) {
    const dbPayload = toDbTask(updates);
    const { data, error } = await supabase
      .from("tasks")
      .update(dbPayload)
      .eq("id", id)
      .eq("user_id", studentId)
      .select()
      .maybeSingle();
    if (error) throw new Error(`Supabase updateTask error: ${error.message}`);
    return data ? toAppTask(data) : null;
  }

  const db = await readLocalDb();
  const idx = db.tasks.findIndex(
    (t) => t.id === id && (t.userId || "default-student") === studentId
  );
  if (idx === -1) return null;
  db.tasks[idx] = { ...db.tasks[idx], ...updates };
  await writeLocalDb(db);
  return db.tasks[idx];
}

export async function deleteTask(id, studentId = "default-student") {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("user_id", studentId);
    if (error) throw new Error(`Supabase deleteTask error: ${error.message}`);
    return true;
  }

  const db = await readLocalDb();
  const before = db.tasks.length;
  db.tasks = db.tasks.filter(
    (t) => !(t.id === id && (t.userId || "default-student") === studentId)
  );
  await writeLocalDb(db);
  return db.tasks.length < before;
}

export async function listAnnouncements(studentId = "default-student") {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .eq("user_id", studentId)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw new Error(`Supabase listAnnouncements error: ${error.message}`);
    return (data || []).map(toAppAnnouncement);
  }

  const db = await readLocalDb();
  return db.announcements
    .filter((a) => (a.userId || "default-student") === studentId)
    .slice(0, 20)
    .map((a) => ({
      ...a,
      createdAt: a.createdAt
        ? new Date(a.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
        : "Just now",
    }));
}

export async function createAnnouncement(
  { sourceType, language, summary, rawExcerpt = "" },
  studentId = "default-student"
) {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("announcements")
      .insert({
        user_id: studentId,
        source_type: sourceType,
        language,
        summary,
        raw_excerpt: rawExcerpt,
      })
      .select()
      .single();
    if (error) throw new Error(`Supabase createAnnouncement error: ${error.message}`);
    return toAppAnnouncement(data);
  }

  const db = await readLocalDb();
  const created = {
    id: randomUUID(),
    userId: studentId,
    sourceType,
    language,
    summary,
    rawExcerpt,
    createdAt: new Date().toISOString(),
  };
  db.announcements.unshift(created);
  await writeLocalDb(db);
  return {
    ...created,
    createdAt: new Date(created.createdAt).toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  };
}

export async function getCalendarTokenRecord(studentId = "default-student") {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("calendar_tokens")
      .select("*")
      .eq("user_id", studentId)
      .maybeSingle();
    if (error) throw new Error(`Supabase getCalendarTokenRecord error: ${error.message}`);
    return data || null;
  }

  const db = await readLocalDb();
  return db.calendarTokens?.[studentId] || null;
}

export async function saveCalendarTokenRecord(
  studentId = "default-student",
  { email = null, tokens }
) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("calendar_tokens").upsert({
      user_id: studentId,
      email,
      tokens,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(`Supabase saveCalendarTokenRecord error: ${error.message}`);
    return;
  }

  const db = await readLocalDb();
  db.calendarTokens = db.calendarTokens || {};
  db.calendarTokens[studentId] = { user_id: studentId, email, tokens };
  await writeLocalDb(db);
}

