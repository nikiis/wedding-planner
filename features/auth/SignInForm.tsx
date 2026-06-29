"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import { useAuth } from "@/features/auth/AuthProvider";
import { getSupabaseConfigIssues, isSupabaseConfigured } from "@/lib/supabase/client";
import { validateSupabaseConfig } from "@/lib/supabase/config";

export default function SignInForm() {
  const { signInWithEmail, user, signOut } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const config = validateSupabaseConfig();

  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <p className="font-medium">Supabase configuration needs fixing</p>
        {config.issues.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5">
            {config.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        ) : (
          <p>Add keys to <code className="text-xs">.env.local</code> and restart the dev server.</p>
        )}
        <div className="border-t border-amber-200 pt-3 text-amber-900">
          <p className="font-medium">Correct format</p>
          <pre className="mt-2 overflow-x-auto rounded bg-white/70 p-2 text-xs">
{`NEXT_PUBLIC_SUPABASE_URL=https://YOUR-REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`}
          </pre>
          <p className="mt-2 text-xs">
            Find these in Supabase → <strong>Project Settings → Data API</strong> (URL) and{" "}
            <strong>API Keys</strong> (publishable key). Do not include <code>/rest/v1</code> in the URL.
          </p>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="rounded-lg border border-stone-200 bg-stone-50 p-4">
        <p className="text-sm text-stone-700">
          Signed in as <span className="font-medium">{user.email}</span>
        </p>
        <Button type="button" variant="secondary" className="mt-3" onClick={() => signOut()}>
          Sign out
        </Button>
      </div>
    );
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setPending(true);

    const result = await signInWithEmail(email);
    setPending(false);

    if (result.error) {
      if (result.error.includes("PGRST125") || result.error.includes("Invalid path")) {
        setError(
          "Invalid Supabase URL. Use https://YOUR-REF.supabase.co with no /rest/v1 suffix (Settings → Data API). Restart the dev server after changing .env.local.",
        );
      } else {
        setError(result.error);
      }
      return;
    }

    setSent(true);
  };

  if (sent) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-4">
        <p className="text-sm text-green-800">
          Check your email for a sign-in link. Open it in the <strong>same browser</strong> where you
          clicked &quot;Send magic link&quot; (e.g. if you use Chrome, open the email link in Chrome).
        </p>
        <Button type="button" variant="ghost" className="mt-3" onClick={() => setSent(false)}>
          Use a different email
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <Label htmlFor="sign-in-email">Email</Label>
        <Input
          id="sign-in-email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          className="mt-1"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Sending link…" : "Send magic link"}
      </Button>
      <FieldError message={error ?? undefined} />
    </form>
  );
}
