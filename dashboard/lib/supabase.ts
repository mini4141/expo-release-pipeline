import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const anon = process.env.SUPABASE_ANON_KEY ?? "";

export const anonClient = () => createClient(url, anon, { auth: { persistSession: false } });

/** A client that acts as the signed-in coach, so Row Level Security applies. */
export const coachClient = (token: string) =>
  createClient(url, anon, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
