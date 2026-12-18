import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import {
  extractedTaskSchema,
  SUPPORTED_LANGUAGES,
} from "../validation/schemas.js";

function buildExtractionPrompt({ mode, language, fallbackText, extractedPdfText }) {
  const nowIso = new Date().toISOString();
  return `You are ClassCatch, an accurate academic assistant for college students.
Current reference date/time (ISO): ${nowIso}
Input mode: ${mode}
Preferred/selected classroom language: ${language}
Supported languages: ${SUPPORTED_LANGUAGES.join(", ")} (plus code-mixed speech such as Hinglish).

Analyze the classroom input (spoken audio, whiteboard/slide image, PDF text, or typed note) and extract a single structured academic task in JSON.

STRICT ACCURACY & SAFETY RULES:
1. NEVER invent or guess an assignment deadline. If no deadline is explicitly mentioned or clearly legible, set "deadline" to "" and add "deadline" to "missingFields".
2. If a deadline IS stated, format "deadline" as "YYYY-MM-DDTHH:mm" (24-hour local format for <input type="datetime-local">). If only a date is given with no time, use "YYYY-MM-DDT23:59" and note in "uncertaintyNote" that the exact submission time was not specified.
3. If handwriting, audio, or instructions are unclear, set "confidence" to "low" or "medium", explain why in "uncertaintyNote", and add specific questions to "clarificationQuestions".
4. Normalize the extracted fields into clear English (keeping important course terms intact) while setting "language" to the actual detected language(s) of the classroom input.
5. Return ONLY valid JSON matching this exact shape:
{
  "subject": "string (course/subject name, or 'General' if not mentioned)",
  "title": "string (concise assignment/exam/task title)",
  "topic": "string (specific chapter/topic or '')",
  "deadline": "string ('YYYY-MM-DDTHH:mm' or '' if missing)",
  "submissionMethod": "string (e.g. 'LMS Portal', 'Email', 'In-class', or '')",
  "groupSize": "string (e.g. 'Individual', 'Team of 2', or 'Not specified')",
  "deliverables": "string (what must be submitted, or '')",
  "language": "string (detected language name)",
  "confidence": "high | medium | low",
  "uncertaintyNote": "string (any ambiguity or '' if clear)",
  "missingFields": ["array of missing field names such as 'deadline', 'submissionMethod'"],
  "clarificationQuestions": ["questions for the student if anything is missing or ambiguous"],
  "understoodSummary": "1-2 sentence plain summary of what was understood from the classroom input"
}

${extractedPdfText ? `Extracted PDF Content:\n"""\n${extractedPdfText.slice(0, 18000)}\n"""\n` : ""}
${fallbackText ? `Student-provided text / context:\n"""\n${fallbackText}\n"""` : ""}`;
}

export async function extractTaskWithGemini({
  mode,
  language = "Auto-detect",
  fallbackText = "",
  extractedPdfText = "",
  fileBuffer = null,
  fileMimeType = "",
}) {
  if (!env.geminiApiKey) {
    throw new Error(
      "GEMINI_API_KEY is missing in backend/.env. Add your Google Gemini API key to analyze multimodal classroom inputs."
    );
  }

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const prompt = buildExtractionPrompt({
    mode,
    language,
    fallbackText,
    extractedPdfText,
  });

  const contents = [];
  if (fileBuffer && (mode === "image" || mode === "voice")) {
    contents.push({
      inlineData: {
        data: fileBuffer.toString("base64"),
        mimeType: fileMimeType || (mode === "image" ? "image/jpeg" : "audio/webm"),
      },
    });
  }
  contents.push({ text: prompt });

  const response = await ai.models.generateContent({
    model: env.geminiModel,
    contents,
    config: {
      responseMimeType: "application/json",
    },
  });

  const rawText = (response?.text || "").trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  let json;
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    json = JSON.parse(cleaned);
  } catch {
    throw new Error("Gemini response was not valid JSON. Please try again.");
  }

  const parsed = extractedTaskSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(
      `Extracted task failed schema validation: ${parsed.error.issues
        .map((i) => i.message)
        .join(", ")}`
    );
  }

  return parsed.data;
}

