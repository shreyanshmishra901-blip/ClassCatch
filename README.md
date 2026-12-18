# ClassCatch – Never Miss a Classroom Task

An AI-powered multimodal academic assistant built for college students. ClassCatch captures spoken classroom announcements, whiteboard photos, PDF assignment sheets, and typed notes in 13+ Indian languages and English, extracts structured tasks via **Google Gemini** and a **LangGraph** agent, checks for duplicates or deadline conflicts (**Classroom Intelligence**), persists tasks in **Supabase PostgreSQL**, and creates **Google Calendar** events only after explicit student approval.

---

## Architecture

- **Frontend (`frontend/`)**: React 19, Vite, React Router, Tailwind CSS v4, Lucide Icons, Supabase Auth client
- **Backend (`backend/`)**: Node.js, Express 5, Multer, Zod, `pdf-parse`, `@google/genai`, `@langchain/langgraph`, `googleapis`, `@supabase/supabase-js`
- **Database (`supabase/schema.sql`)**: Supabase PostgreSQL (`tasks`, `announcements`, `calendar_tokens`)

### Supported Languages
Auto-detect, English, Hindi, Bengali, Odia, Tamil, Telugu, Marathi, Gujarati, Punjabi, Malayalam, Kannada, Urdu, Assamese — managed centrally in [`frontend/src/constants/languages.js`](frontend/src/constants/languages.js) and [`backend/src/validation/schemas.js`](backend/src/validation/schemas.js) so new languages can be added easily.

---

## Local Setup (Windows PowerShell)

### 1. Configure Environment Variables

**Backend (`backend/.env`):** copy `backend/.env.example` to `backend/.env` and fill in your keys:
```env
PORT=5000
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_ANON_KEY=your_supabase_anon_key
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/calendar/callback
```

**Frontend (`frontend/.env`):** copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

> **Note:** Never put `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or `GOOGLE_CLIENT_SECRET` in `frontend/.env`.

### 2. Set Up Supabase Tables
1. Open your Supabase project -> **SQL Editor**.
2. Paste and run the contents of [`supabase/schema.sql`](supabase/schema.sql).

### 3. Run Both Servers
Open two PowerShell terminals inside `C:\Users\SHREYANSH\Class catch`:

**Terminal 1 (Backend):**
```powershell
cd backend
npm install
npm run dev
```

**Terminal 2 (Frontend):**
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

---

## LangGraph Agent Workflow

When you click **Analyze Input with AI Agent** on the Capture page (`POST /api/capture/analyze`), the LangGraph `StateGraph` executes four nodes and streams back a transparent activity trace:
1. **`extract_input`**: Extracts PDF text (if PDF) via `pdf-parse` and runs Gemini multimodal extraction with strict Zod validation (never inventing missing deadlines).
2. **`plan_and_check_gaps`**: Identifies missing/uncertain fields, generates clarification questions, and forms an execution plan.
3. **`classroom_intelligence`**: Queries existing student tasks (`query_existing_tasks` tool) to detect duplicate assignments, changed deadlines, and schedule collisions without silently overwriting anything.
4. **`prepare_draft`**: Prepares an approval-gated calendar draft and returns the editable task for student confirmation (`POST /api/capture/confirm`).

---

## Deployment

- **Frontend (Vercel)**: Connect your GitHub repo, set Root Directory to `frontend`, add `VITE_API_URL` (your Render URL), `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`. [`frontend/vercel.json`](frontend/vercel.json) handles SPA routing.
- **Backend (Render)**: Deploy using [`render.yaml`](render.yaml) (Root Directory `backend`, Start Command `npm start`) and set your secret environment variables in Render Dashboard. Update `GOOGLE_REDIRECT_URI` to `https://<your-render-url>/api/calendar/callback`.

---

## Hackathon Demo Flow
1. **Capture Whiteboard / Voice / PDF**: Upload a classroom whiteboard photo or record a Hindi/English announcement on `/capture`.
2. **Inspect Agent Trace**: Show the Execution Plan, `gemini_multimodal_extract`, `query_existing_tasks`, `classroom_intelligence_compare`, and any missing-deadline clarification questions.
3. **Classroom Intelligence Conflict**: Submit a second notice changing the deadline for the same subject and highlight the non-destructive conflict warning on `/tasks`.
4. **Approval-First Google Calendar**: Open `/calendar`, review the task awaiting approval, and click **Approve & Add** to create the event only after explicit student consent.

