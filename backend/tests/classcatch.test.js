import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeClassroomConflicts } from "../src/services/intelligence.js";
import { extractPdfText } from "../src/services/pdf.js";
import {
  createTaskSchema,
  extractedTaskSchema,
  SUPPORTED_LANGUAGES,
} from "../src/validation/schemas.js";

describe("ClassCatch validation & multilingual support", () => {
  it("supports all 13+ required Indian languages and English", () => {
    const required = [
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
    for (const lang of required) {
      assert.ok(SUPPORTED_LANGUAGES.includes(lang), `Missing language: ${lang}`);
    }
  });

  it("validates extracted tasks without inventing missing deadlines", () => {
    const parsed = extractedTaskSchema.parse({
      subject: "Operating Systems",
      title: "Deadlock Lab Sheet",
      deadline: "",
      confidence: "low",
      missingFields: ["deadline"],
      clarificationQuestions: ["What is the submission deadline?"],
    });
    assert.equal(parsed.deadline, "");
    assert.equal(parsed.confidence, "low");
    assert.deepEqual(parsed.missingFields, ["deadline"]);
  });

  it("rejects task creation without subject or title", () => {
    const bad = createTaskSchema.safeParse({ subject: "", title: "" });
    assert.equal(bad.success, false);
  });
});

describe("Classroom Intelligence conflict detection", () => {
  const existingTasks = [
    {
      id: "t1",
      subject: "DBMS",
      title: "ER Diagram & Normalization Assignment",
      deadline: "2026-12-21T23:59",
      source: "pdf",
      status: "pending",
    },
    {
      id: "t2",
      subject: "Networks",
      title: "TCP Socket Programming",
      deadline: "2026-12-25T17:00",
      source: "voice",
      status: "pending",
    },
  ];

  it("detects changed deadline for matching assignment", () => {
    const result = analyzeClassroomConflicts(
      {
        subject: "DBMS",
        title: "ER Diagram Normalization Assignment",
        deadline: "2026-12-22T23:59",
      },
      existingTasks
    );
    assert.equal(result.hasConflicts, true);
    assert.match(result.conflictNote, /Deadline change detected/i);
  });

  it("detects duplicate task when deadlines match", () => {
    const result = analyzeClassroomConflicts(
      {
        subject: "DBMS",
        title: "ER Diagram & Normalization Assignment",
        deadline: "2026-12-21T23:59",
      },
      existingTasks
    );
    assert.equal(result.hasConflicts, true);
    assert.match(result.conflictNote, /Possible duplicate/i);
  });

  it("detects deadline collision within 3 hours across subjects", () => {
    const result = analyzeClassroomConflicts(
      {
        subject: "Algorithms",
        title: "Dynamic Programming Quiz",
        deadline: "2026-12-25T18:00",
      },
      existingTasks
    );
    assert.equal(result.hasConflicts, true);
    assert.match(result.conflictNote, /Deadline conflict/i);
  });
});

describe("PDF & Task Store operations", () => {
  it("gracefully rejects empty PDF buffer", async () => {
    await assert.rejects(() => extractPdfText(Buffer.alloc(0)), /empty/i);
  });

  it("creates, lists, updates, and deletes a task in store", async () => {
    process.env.FORCE_LOCAL_STORE = "true";
    const { createTask, deleteTask, listTasks, updateTask } = await import(
      "../src/services/store.js"
    );
    const testStudent = `test-student-${Date.now()}`;
    const { task } = await createTask(
      {
        subject: "Compiler Design",
        title: "Lexical Analyzer Mini Project",
        deadline: "2026-12-28T17:00",
        source: "text",
        language: "Hindi",
        calendarApproved: false,
      },
      testStudent
    );
    assert.ok(task.id);
    assert.equal(task.calendarApproved, false);

    const listed = await listTasks(testStudent);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].title, "Lexical Analyzer Mini Project");

    const updated = await updateTask(
      task.id,
      { status: "completed", calendarApproved: true },
      testStudent
    );
    assert.equal(updated.status, "completed");
    assert.equal(updated.calendarApproved, true);

    const deleted = await deleteTask(task.id, testStudent);
    assert.equal(deleted, true);
  });
});

