import { isSupabaseConfigured, supabase } from "../config/supabase.js";

/**
 * Resolves the authenticated Supabase user ID when a valid Bearer token is provided,
 * and falls back to 'default-student' for local single-student workspace usage.
 */
export async function resolveStudentContext(req, _res, next) {
  req.studentId = "default-student";

  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ") || !isSupabaseConfigured || !supabase) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) return next();

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (!error && data?.user?.id) {
      req.studentId = data.user.id;
      req.studentEmail = data.user.email || "";
    }
  } catch {
    // Invalid/expired token falls back safely without crashing non-auth demo usage
  }

  return next();
}

