import { google } from "googleapis";
import { env } from "../config/env.js";
import {
  getCalendarTokenRecord,
  saveCalendarTokenRecord,
} from "./store.js";

export function isGoogleCalendarConfigured() {
  return Boolean(env.googleClientId && env.googleClientSecret);
}

function createOAuthClient() {
  return new google.auth.OAuth2(
    env.googleClientId,
    env.googleClientSecret,
    env.googleRedirectUri
  );
}

export function getGoogleAuthUrl(studentId = "default-student") {
  if (!isGoogleCalendarConfigured()) {
    throw new Error(
      "Google Calendar OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env."
    );
  }

  const oauth2Client = createOAuthClient();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
    state: studentId,
  });
}

export async function completeGoogleOAuth(code, studentId = "default-student") {
  if (!isGoogleCalendarConfigured()) {
    throw new Error("Google Calendar OAuth is not configured.");
  }

  const oauth2Client = createOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  let email = null;
  try {
    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const profile = await oauth2.userinfo.get();
    email = profile?.data?.email || null;
  } catch {
    // Email lookup is optional
  }

  await saveCalendarTokenRecord(studentId, { email, tokens });
  return { email };
}

export async function getCalendarConnectionStatus(studentId = "default-student") {
  const configured = isGoogleCalendarConfigured();
  if (!configured) {
    return { configured: false, connected: false, email: null };
  }

  const record = await getCalendarTokenRecord(studentId);
  return {
    configured: true,
    connected: Boolean(record?.tokens),
    email: record?.email || null,
  };
}

export async function createGoogleCalendarEvent(studentId, task) {
  if (!isGoogleCalendarConfigured()) {
    return { syncedToGoogle: false, eventId: null, eventLink: null };
  }

  const record = await getCalendarTokenRecord(studentId);
  if (!record?.tokens) {
    return { syncedToGoogle: false, eventId: null, eventLink: null };
  }

  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials(record.tokens);

  const dueDate = new Date(task.deadline);
  if (Number.isNaN(dueDate.getTime())) {
    throw new Error("Task deadline is not a valid date/time.");
  }

  // Schedule a 30-minute reminder window leading up to the deadline
  const start = new Date(dueDate.getTime() - 30 * 60 * 1000);
  const calendar = google.calendar({ version: "v3", auth: oauth2Client });

  const descriptionParts = [
    `Subject: ${task.subject}`,
    task.topic ? `Topic: ${task.topic}` : null,
    task.submissionMethod ? `Submission: ${task.submissionMethod}` : null,
    task.groupSize ? `Group Size: ${task.groupSize}` : null,
    task.deliverables ? `Deliverables: ${task.deliverables}` : null,
    `Captured via ClassCatch (${task.source})`,
  ].filter(Boolean);

  const response = await calendar.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: `[${task.subject}] ${task.title}`,
      description: descriptionParts.join("\n"),
      start: { dateTime: start.toISOString() },
      end: { dateTime: dueDate.toISOString() },
      reminders: {
        useDefault: false,
        overrides: [
          { method: "email", minutes: 24 * 60 },
          { method: "popup", minutes: 60 },
        ],
      },
    },
  });

  return {
    syncedToGoogle: true,
    eventId: response?.data?.id || null,
    eventLink: response?.data?.htmlLink || null,
  };
}

