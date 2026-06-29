import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeSupabaseUrl, validateSupabaseConfig } from "./config";

let client: SupabaseClient | null = null;
let clientKey: string | null = null;
let clientUrl: string | null = null;

/** Client-side key: prefer publishable (`sb_publishable_...`), fall back to legacy anon JWT. */
export function getSupabasePublishableKey(): string | undefined {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return key?.trim().replace(/^["']|["']$/g, "");
}

export function isSupabaseConfigured(): boolean {
  return validateSupabaseConfig().valid;
}

export function getSupabaseConfigIssues(): string[] {
  return validateSupabaseConfig().issues;
}

export function getSupabaseClient(): SupabaseClient | null {
  const validation = validateSupabaseConfig();
  if (!validation.valid || !validation.url) return null;

  const publishableKey = getSupabasePublishableKey();
  if (!publishableKey) return null;

  if (client && clientUrl === validation.url && clientKey === publishableKey) {
    return client;
  }

  client = createBrowserClient(validation.url, publishableKey);
  clientUrl = validation.url;
  clientKey = publishableKey;
  return client;
}

export interface CloudWeddingPlan {
  id: string;
  share_code: string;
  owner_id: string;
  snapshot: Record<string, unknown>;
  version: number;
  updated_at: string;
}

export interface PlanMember {
  plan_id: string;
  user_id: string;
  role: "owner" | "editor";
  joined_at: string;
}
