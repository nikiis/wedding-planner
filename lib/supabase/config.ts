export interface SupabaseConfigValidation {
  valid: boolean;
  url: string | null;
  issues: string[];
  hints: string[];
}

/** Normalize and validate Supabase project URL from env. */
export function normalizeSupabaseUrl(raw: string | undefined): string | null {
  if (!raw) return null;

  let url = raw.trim().replace(/^["']|["']$/g, "");
  if (!url) return null;

  // Strip accidental REST path suffixes
  url = url.replace(/\/rest\/v1\/?$/i, "");
  url = url.replace(/\/+$/, "");

  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    // User pasted only the project ref
    if (/^[a-z0-9-]+$/i.test(url)) {
      return `https://${url}.supabase.co`;
    }
    return null;
  }

  try {
    const parsed = new URL(url);
    if (parsed.hostname.startsWith("db.")) {
      return null;
    }
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return null;
  }
}

export function validateSupabaseConfig(): SupabaseConfigValidation {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const issues: string[] = [];
  const hints: string[] = [];

  if (!rawUrl?.trim()) {
    issues.push("NEXT_PUBLIC_SUPABASE_URL is missing.");
  } else if (rawUrl.includes("/rest/v1")) {
    issues.push("URL should not include /rest/v1 — use the project root only.");
    hints.push("Correct: https://abcdefgh.supabase.co");
  } else if (rawUrl.includes("db.") && rawUrl.includes("supabase")) {
    issues.push("That looks like the database host, not the API URL.");
    hints.push("Use Project URL from Settings → Data API, not the database connection string.");
  } else if (rawUrl.includes("supabase.com/dashboard")) {
    issues.push("That is a dashboard link, not your project API URL.");
  }

  const url = normalizeSupabaseUrl(rawUrl);
  if (rawUrl?.trim() && !url) {
    issues.push("NEXT_PUBLIC_SUPABASE_URL is not a valid Supabase project URL.");
  }

  if (url && !url.endsWith(".supabase.co") && !url.includes("127.0.0.1") && !url.includes("localhost")) {
    issues.push("Project URL should end with .supabase.co (hosted projects).");
  }

  if (!publishableKey?.trim()) {
    issues.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing.");
  } else {
    const key = publishableKey.trim();
    if (key.startsWith("sb_secret_")) {
      issues.push("You are using a secret key in the browser — use the publishable key instead.");
      hints.push("Secret keys must never go in NEXT_PUBLIC_* env vars.");
    } else if (!key.startsWith("sb_publishable_") && !key.startsWith("eyJ")) {
      issues.push("Publishable key should start with sb_publishable_ (or eyJ… for legacy anon JWT).");
    }
  }

  if (issues.length === 0) {
    hints.push("Project URL: Settings → Data API → Project URL");
    hints.push("Publishable key: Settings → API Keys → Publishable key");
  }

  return {
    valid: issues.length === 0 && Boolean(url && publishableKey?.trim()),
    url,
    issues,
    hints,
  };
}
