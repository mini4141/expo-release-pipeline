import { config } from "./runtime";

export type AppEvent = "app_open" | "drill_logged";

/** One engagement event per channel, written to Supabase over REST (RLS allows anonymous inserts here only). */
export async function reportEvent(
  athleteId: string,
  channel: string,
  updateId: string | null,
  event: AppEvent,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const res = await fetchImpl(`${config.supabaseUrl}/rest/v1/app_events`, {
    method: "POST",
    headers: {
      apikey: config.supabaseAnonKey,
      authorization: `Bearer ${config.supabaseAnonKey}`,
      "content-type": "application/json",
      prefer: "return=minimal",
    },
    body: JSON.stringify({ athlete_id: athleteId, channel, update_id: updateId, event }),
  });
  return res.ok;
}

export async function logDrill(athleteId: string, kind: string, reps: number, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const res = await fetchImpl(`${config.supabaseUrl}/rest/v1/drills`, {
    method: "POST",
    headers: {
      apikey: config.supabaseAnonKey,
      authorization: `Bearer ${config.supabaseAnonKey}`,
      "content-type": "application/json",
      prefer: "return=minimal",
    },
    body: JSON.stringify({ athlete_id: athleteId, kind, reps }),
  });
  return res.ok;
}
