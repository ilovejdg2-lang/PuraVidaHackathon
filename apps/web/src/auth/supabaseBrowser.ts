"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Single browser client — avoids Multiple GoTrueClient warnings. */
export const supabaseBrowser: SupabaseClient | null =
  url && key ? createClient(url, key) : null;
