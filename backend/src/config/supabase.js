import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

const supabaseKey = env.supabaseServiceRoleKey || env.supabaseAnonKey;
const forceLocal = process.env.FORCE_LOCAL_STORE === "true";

export const isSupabaseConfigured = Boolean(
  !forceLocal && env.supabaseUrl && supabaseKey
);

export const supabase = isSupabaseConfigured
  ? createClient(env.supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

