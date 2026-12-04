import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { validateSupabaseEnv, type SupabaseConfigIssue } from "@/lib/supabaseConfig";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

let cachedClient: SupabaseClient | null = null;

export function getSupabaseConfigIssue(): SupabaseConfigIssue {
  return validateSupabaseEnv(SUPABASE_URL, SUPABASE_ANON_KEY).issue;
}

export function isSupabaseConfigured(): boolean {
  return validateSupabaseEnv(SUPABASE_URL, SUPABASE_ANON_KEY).valid;
}

export function getSupabaseClient(): SupabaseClient | null {
  const validation = validateSupabaseEnv(SUPABASE_URL, SUPABASE_ANON_KEY);
  if (!validation.valid || !validation.normalizedUrl) return null;
  if (!cachedClient) {
    try {
      cachedClient = createClient(validation.normalizedUrl, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      });
    } catch {
      return null;
    }
  }
  return cachedClient;
}

export async function getAuthenticatedUser(): Promise<User | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getUser();
  return data.user ?? null;
}

/** Resolves a readable display name across email signup and OAuth providers (e.g. Google). */
export function getUserDisplayName(user: User): string {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const raw =
    (typeof meta?.display_name === "string" && meta.display_name) ||
    (typeof meta?.full_name === "string" && meta.full_name) ||
    (typeof meta?.name === "string" && meta.name) ||
    user.email ||
    "สมาชิก";
  return raw.trim() || "สมาชิก";
}

export interface SupabaseAuthProbe {
  reachable: boolean;
  googleEnabled: boolean | null;
  host: string;
  reason?: string;
}

/**
 * Checks whether the configured Supabase project domain resolves and Google OAuth is enabled
 * before redirecting the user off-site.
 */
export async function probeSupabaseAuthSettings(): Promise<SupabaseAuthProbe> {
  const validation = validateSupabaseEnv(SUPABASE_URL, SUPABASE_ANON_KEY);
  if (!validation.valid || !validation.normalizedUrl) {
    return {
      reachable: false,
      googleEnabled: null,
      host: "",
      reason: "ยังไม่ได้ตั้งค่า NEXT_PUBLIC_SUPABASE_URL หรือ ANON_KEY",
    };
  }

  let host = validation.normalizedUrl;
  try {
    host = new URL(validation.normalizedUrl).host;
  } catch {
    // keep string
  }

  try {
    const res = await fetch(`${validation.normalizedUrl}/auth/v1/settings`, {
      method: "GET",
      headers: { apikey: SUPABASE_ANON_KEY },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) {
      return {
        reachable: false,
        googleEnabled: null,
        host,
        reason: `Supabase Auth ตอบสถานะ HTTP ${res.status} (โปรเจกต์อาจถูก Pause หรือคีย์ไม่ถูกต้อง)`,
      };
    }
    const json = (await res.json()) as { external?: { google?: boolean } };
    const googleEnabled =
      typeof json?.external?.google === "boolean" ? json.external.google : null;
    return {
      reachable: true,
      googleEnabled,
      host,
      reason:
        googleEnabled === false
          ? "ยังไม่ได้เปิดใช้งาน Google Provider ใน Supabase Dashboard (Authentication -> Sign In / Providers -> Google)"
          : undefined,
    };
  } catch {
    return {
      reachable: false,
      googleEnabled: null,
      host,
      reason: `เชื่อมต่อโดเมน Supabase (${host}) ไม่ได้ — โปรเจกต์นี้อาจถูก Pause/ลบใน Supabase Dashboard หรือ DNS/อินเทอร์เน็ตบล็อกโดเมน`,
    };
  }
}
