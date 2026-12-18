import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { extractTaskWithGemini } from "../services/gemini.js";
import { analyzeClassroomConflicts } from "../services/intelligence.js";
import { extractPdfText } from "../services/pdf.js";
import { listTasks, storageBackend } from "../services/store.js";

const AgentState = Annotation.Root({
  studentId: Annotation(),
  mode: Annotation(),
  language: Annotation(),
  fallbackText: Annotation(),
  fileBuffer: Annotation(),
  fileMimeType: Annotation(),
  fileName: Annotation(),

  extractedPdfText: Annotation(),
  extracted: Annotation(),
  plan: Annotation(),
  steps: Annotation({
    reducer: (left, right) => left.concat(Array.isArray(right) ? right : [right]),
    default: () => [],
  }),
  existingTasks: Annotation(),
  conflictAnalysis: Annotation(),
  draftTask: Annotation(),
  questions: Annotation(),
  finalResult: Annotation(),
});

async function extractInputNode(state) {
  let pdfText = "";
  const stepEntries = [];

  if (state.mode === "pdf") {
    if (!state.fileBuffer) {
      throw new Error("Please attach a PDF file or switch to Text mode.");
    }
    const pdfResult = await extractPdfText(state.fileBuffer);
    pdfText = pdfResult.text;
    stepEntries.push({
      tool: "extract_pdf_text",
      input: `${state.fileName || "document.pdf"}`,
      observation: `Extracted ${pdfText.length} characters across ${pdfResult.pages} page(s).`,
    });
  }

  const extracted = await extractTaskWithGemini({
    mode: state.mode,
    language: state.language,
    fallbackText: state.fallbackText,
    extractedPdfText: pdfText,
    fileBuffer: state.fileBuffer,
    fileMimeType: state.fileMimeType,
  });

  stepEntries.push({
    tool: "gemini_multimodal_extract",
    input: `mode=${state.mode}, language=${state.language}`,
    observation: `Extracted "${extracted.title}" (${extracted.subject}) with ${extracted.confidence} confidence. Missing fields: ${
      extracted.missingFields.length > 0 ? extracted.missingFields.join(", ") : "none"
    }.`,
  });

  return {
    extractedPdfText: pdfText,
    extracted,
    steps: stepEntries,
  };
}

async function planAndCheckGapsNode(state) {
  const { extracted } = state;
  const questions = [...(extracted.clarificationQuestions || [])];

  if (!extracted.deadline && !questions.some((q) => /deadline|due/i.test(q))) {
    questions.push(
      "No explicit deadline was found. What is the exact due date and time?"
    );
  }
  if (
    !extracted.submissionMethod &&
    !questions.some((q) => /submit|submission/i.test(q))
  ) {
    questions.push("How should this task be submitted (e.g., LMS portal, email, in-class)?");
  }

  const plan = [
    `Analyze ${state.mode} input in ${state.language} using Gemini multimodal extraction`,
    "Inspect extracted task for missing or uncertain academic details",
    "Query existing student tasks to detect duplicates, deadline changes, or collisions",
    "Prepare approval-gated Google Calendar draft and wait for student confirmation before saving",
  ];

  return {
    plan,
    questions,
  };
}

async function classroomIntelligenceNode(state) {
  const existingTasks = await listTasks(state.studentId);
  const backend = storageBackend();

  const candidate = {
    subject: state.extracted.subject,
    title: state.extracted.title,
    topic: state.extracted.topic,
    deadline: state.extracted.deadline,
    submissionMethod: state.extracted.submissionMethod,
    groupSize: state.extracted.groupSize,
    deliverables: state.extracted.deliverables,
    source: state.mode,
    language: state.extracted.language || state.language,
    confidence: state.extracted.confidence,
    uncertaintyNote: state.extracted.uncertaintyNote,
  };

  const conflictAnalysis = analyzeClassroomConflicts(candidate, existingTasks);

  return {
    existingTasks,
    conflictAnalysis,
    steps: [
      {
        tool: "query_existing_tasks",
        input: `studentId=${state.studentId}, storage=${backend}`,
        observation: `Loaded ${existingTasks.length} existing task(s) from ${backend}.`,
      },
      {
        tool: "classroom_intelligence_compare",
        input: `candidate="${candidate.title}" (${candidate.deadline || "no deadline"})`,
        observation: conflictAnalysis.hasConflicts
          ? conflictAnalysis.conflictNote
          : "No duplicate assignments or deadline conflicts found.",
      },
    ],
  };
}

async function prepareDraftNode(state) {
  const { extracted, conflictAnalysis } = state;

  const draftTask = {
    subject: extracted.subject || "General",
    title: extracted.title,
    topic: extracted.topic || "",
    deadline: extracted.deadline || "",
    submissionMethod: extracted.submissionMethod || "",
    groupSize: extracted.groupSize || "Individual",
    deliverables: extracted.deliverables || "",
    source: state.mode,
    language: extracted.language || state.language,
    status: "pending",
    confidence: extracted.confidence || "medium",
    uncertaintyNote: extracted.uncertaintyNote || "",
    conflictNote: conflictAnalysis?.conflictNote || "",
    calendarApproved: false,
    calendarEventId: null,
  };

  const calendarObservation = draftTask.deadline
    ? `Prepared calendar event draft for "${draftTask.title}" at ${draftTask.deadline}. Waiting for explicit student approval before calling Google Calendar.`
    : "Skipped calendar draft because deadline is missing — will not invent a due date.";

  const finalResult = conflictAnalysis?.hasConflicts
    ? "Draft extracted with Classroom Intelligence conflict alerts. Please review before confirming."
    : "Draft extracted and verified. Review the fields below and click 'Confirm & Save Task' to persist.";

  return {
    draftTask,
    finalResult,
    steps: [
      {
        tool: "prepare_calendar_approval_draft",
        input: `title="${draftTask.title}", deadline="${draftTask.deadline || "missing"}"`,
        observation: calendarObservation,
      },
    ],
  };
}

const workflow = new StateGraph(AgentState)
  .addNode("extract_input", extractInputNode)
  .addNode("plan_and_check_gaps", planAndCheckGapsNode)
  .addNode("classroom_intelligence", classroomIntelligenceNode)
  .addNode("prepare_draft", prepareDraftNode)
  .addEdge(START, "extract_input")
  .addEdge("extract_input", "plan_and_check_gaps")
  .addEdge("plan_and_check_gaps", "classroom_intelligence")
  .addEdge("classroom_intelligence", "prepare_draft")
  .addEdge("prepare_draft", END);

const compiledAgent = workflow.compile();

export async function runClassCatchAgent(input) {
  const result = await compiledAgent.invoke(input);
  return {
    draftTask: result.draftTask,
    trace: {
      understood: result.extracted?.understoodSummary || "",
      plan: result.plan || [],
      steps: result.steps || [],
      questions: result.questions || [],
      finalResult: result.finalResult || "",
    },
  };
}

