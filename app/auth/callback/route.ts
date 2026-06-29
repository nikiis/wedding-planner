import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseRouteClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/share";

  if (!code) {
    return NextResponse.redirect(`${origin}/share?auth_error=missing_code`);
  }

  const redirectUrl = `${origin}${next}`;
  const response = NextResponse.redirect(redirectUrl);

  try {
    const supabase = createSupabaseRouteClient(request, response);
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      const message = encodeURIComponent(error.message);
      return NextResponse.redirect(`${origin}/share?auth_error=${message}`);
    }

    return response;
  } catch {
    return NextResponse.redirect(`${origin}/share?auth_error=configuration`);
  }
}
