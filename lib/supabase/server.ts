import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublishableKey } from "./client";
import { validateSupabaseConfig } from "./config";

export async function createSupabaseServerClient() {
  const validation = validateSupabaseConfig();
  const key = getSupabasePublishableKey();

  if (!validation.valid || !validation.url || !key) {
    throw new Error("Supabase is not configured");
  }

  const cookieStore = await cookies();

  return createServerClient(validation.url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // setAll can fail when called from a Server Component — route handlers are fine
        }
      },
    },
  });
}

/** Route handler helper — sets session cookies on the redirect response. */
export function createSupabaseRouteClient(request: NextRequest, response: NextResponse) {
  const validation = validateSupabaseConfig();
  const key = getSupabasePublishableKey();

  if (!validation.valid || !validation.url || !key) {
    throw new Error("Supabase is not configured");
  }

  return createServerClient(validation.url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });
}
