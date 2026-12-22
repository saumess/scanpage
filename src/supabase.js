import { createClient } from "@supabase/supabase-js";
// This is the public browser key. Database permissions are enforced by Supabase.
const projectUrl = "https://vcnaltvzdkgovhhkbzbq.supabase.co";
const projectKey = "sb_publishable_F0Equ9trUKYHGcK7vpUDXw_zRFFTBFw";
const url =
  import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, "") || projectUrl;
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  (url === projectUrl ? projectKey : "");
export const sb =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: false, detectSessionInUrl: false },
      })
    : null;
export async function check(attempt = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const { data, error, status } = await sb
      .rpc("dinner_counter", { p_event: "sau-2026-12-30", ...attempt })
      .abortSignal(controller.signal);
    if (error)
      throw new Error(
        status === 401 || status === 403 || error.code === "42501"
          ? "denied"
          : "connection",
      );
    if (
      !data ||
      typeof data.open !== "boolean" ||
      !Number.isInteger(data.veg) ||
      !Number.isInteger(data.nonveg)
    )
      throw Error("connection");
    return data;
  } finally {
    clearTimeout(timer);
  }
}
