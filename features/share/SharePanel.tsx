"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Button from "@/components/ui/Button";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import SignInForm from "@/features/auth/SignInForm";
import { useAuth } from "@/features/auth/AuthProvider";
import { useGuests } from "@/features/guests/queries";
import { useMenu } from "@/features/menu/queries";
import { usePlan } from "@/features/plan/queries";
import {
  downloadPlanSnapshot,
  exportPlanSnapshot,
  importPlanSnapshot,
  parsePlanSnapshot,
} from "@/lib/planSnapshot";
import { openPrintableGuests, openPrintableMenu, openPrintablePlanSummary } from "@/lib/exportPrint";
import {
  disconnectSync,
  enableCloudSync,
  joinCloudPlan,
  listPlanMembers,
  onRemotePlanUpdate,
  pushPlanSnapshot,
  revokeMember,
} from "@/lib/sync/planSync";
import { getSyncMeta } from "@/lib/sync/syncMeta";
import { isSupabaseConfigured } from "@/lib/supabase/client";

interface SharePanelProps {
  planId: string;
}

export default function SharePanel({ planId }: SharePanelProps) {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: plan } = usePlan();
  const { data: guests = [] } = useGuests(planId);
  const { data: menuData } = useMenu(planId);

  const [syncMeta, setSyncMetaState] = useState(getSyncMeta());
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [remoteNotice, setRemoteNotice] = useState<string | null>(null);
  const [members, setMembers] = useState<Array<{ user_id: string; role: string }>>([]);
  const authErrorParam = searchParams.get("auth_error");
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!authErrorParam) return;
    if (authErrorParam === "missing_code") {
      setAuthError("Sign-in link was incomplete. Request a new magic link.");
    } else if (authErrorParam === "configuration") {
      setAuthError("Supabase is not configured correctly.");
    } else if (authErrorParam.includes("PKCE") || authErrorParam.includes("code verifier")) {
      setAuthError(
        "Open the magic link in the same browser where you clicked Send magic link, then try again.",
      );
    } else {
      setAuthError(decodeURIComponent(authErrorParam));
    }
  }, [authErrorParam]);

  const refreshMeta = () => setSyncMetaState(getSyncMeta());

  useEffect(() => {
    const unsubscribe = onRemotePlanUpdate(({ updatedAt }) => {
      setRemoteNotice(`Your partner updated the plan at ${new Date(updatedAt).toLocaleTimeString()}.`);
      queryClient.invalidateQueries();
    });
    return unsubscribe;
  }, [queryClient]);

  useEffect(() => {
    if (!syncMeta?.cloudPlanId || !user) return;
    listPlanMembers(syncMeta.cloudPlanId)
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [syncMeta?.cloudPlanId, user]);

  const handleEnableSync = async () => {
    setError(null);
    setPending("enable");
    try {
      await enableCloudSync(planId);
      refreshMeta();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not enable sync");
    } finally {
      setPending(null);
    }
  };

  const handleJoin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setPending("join");
    try {
      await joinCloudPlan(joinCode);
      refreshMeta();
      setJoinCode("");
      queryClient.invalidateQueries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join plan");
    } finally {
      setPending(null);
    }
  };

  const handleManualSync = async () => {
    setError(null);
    setPending("push");
    try {
      await pushPlanSnapshot(planId);
      refreshMeta();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setPending(null);
    }
  };

  const handleDisconnect = () => {
    disconnectSync();
    refreshMeta();
  };

  const handleDownloadBackup = async () => {
    const snapshot = await exportPlanSnapshot(planId);
    downloadPlanSnapshot(snapshot);
  };

  const handleRestoreBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);

    try {
      const text = await file.text();
      const snapshot = parsePlanSnapshot(text);
      if (!confirm("Replace your local plan with this backup?")) {
        event.target.value = "";
        return;
      }
      await importPlanSnapshot(snapshot, "replace");
      queryClient.invalidateQueries();
      refreshMeta();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid backup file");
    } finally {
      event.target.value = "";
    }
  };

  const handleRevoke = async (userId: string) => {
    if (!syncMeta) return;
    if (!confirm("Remove this collaborator's access?")) return;
    try {
      await revokeMember(syncMeta.cloudPlanId, userId);
      setMembers((current) => current.filter((member) => member.user_id !== userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke access");
    }
  };

  const handlePrintGuests = async () => {
    openPrintableGuests(guests, `${plan?.title ?? "Wedding"} — Guest list`);
  };

  const handlePrintMenu = () => {
    openPrintableMenu(menuData?.items ?? [], menuData?.menu?.notes, `${plan?.title ?? "Wedding"} — Menu`);
  };

  const handlePrintSummary = async () => {
    const snapshot = await exportPlanSnapshot(planId);
    openPrintablePlanSummary(snapshot, `${plan?.title ?? "Wedding"} — Summary`);
  };

  return (
    <div className="space-y-8">
      {authError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {authError}
        </div>
      )}

      {remoteNotice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm text-amber-900">{remoteNotice}</p>
          <Button type="button" variant="secondary" onClick={() => setRemoteNotice(null)}>
            Dismiss
          </Button>
        </div>
      )}

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Sign in</h2>
          <p className="mt-1 text-sm text-stone-500">Required to sync your plan with your partner.</p>
        </div>
        <SignInForm />
      </section>

      {isSupabaseConfigured() && user && (
        <section className="space-y-4 rounded-lg border border-stone-200 p-4">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">Cloud sync</h2>
            <p className="mt-1 text-sm text-stone-500">
              Share a code with your partner so you both edit the same plan.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {syncMeta ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-stone-50 p-4">
                <p className="text-sm text-stone-600">Share code</p>
                <p className="mt-1 font-mono text-2xl font-semibold tracking-wider text-rose-700">
                  {syncMeta.shareCode}
                </p>
                {syncMeta.lastSyncedAt && (
                  <p className="mt-2 text-xs text-stone-500">
                    Last synced {new Date(syncMeta.lastSyncedAt).toLocaleString()}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={handleManualSync} disabled={pending === "push"}>
                  {pending === "push" ? "Syncing…" : "Sync now"}
                </Button>
                <Button type="button" variant="secondary" onClick={handleDisconnect}>
                  Disconnect sync
                </Button>
              </div>

              {members.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-stone-900">Collaborators</h3>
                  <ul className="mt-2 space-y-2">
                    {members.map((member) => (
                      <li
                        key={member.user_id}
                        className="flex items-center justify-between rounded-md border border-stone-200 px-3 py-2 text-sm"
                      >
                        <span>
                          {member.user_id === user.id ? "You" : member.user_id.slice(0, 8) + "…"}
                          <span className="ml-2 text-stone-400">({member.role})</span>
                        </span>
                        {member.role !== "owner" && member.user_id !== user.id && (
                          <Button type="button" variant="ghost" onClick={() => handleRevoke(member.user_id)}>
                            Revoke
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <Button type="button" onClick={handleEnableSync} disabled={pending === "enable"}>
                {pending === "enable" ? "Enabling…" : "Enable sync & get share code"}
              </Button>

              <form onSubmit={handleJoin} className="space-y-3 border-t border-stone-200 pt-4">
                <div>
                  <Label htmlFor="join-code">Join partner&apos;s plan</Label>
                  <Input
                    id="join-code"
                    placeholder="ROSE-4821"
                    value={joinCode}
                    onChange={(event) => setJoinCode(event.target.value)}
                    className="mt-1 font-mono uppercase"
                  />
                </div>
                <Button type="submit" variant="secondary" disabled={pending === "join" || !joinCode.trim()}>
                  {pending === "join" ? "Joining…" : "Join with code"}
                </Button>
              </form>
            </div>
          )}
        </section>
      )}

      <section className="space-y-4 rounded-lg border border-stone-200 p-4">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Backup</h2>
          <p className="mt-1 text-sm text-stone-500">Download or restore a full JSON backup of your plan.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={handleDownloadBackup}>
            Download backup
          </Button>
          <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
            Restore from file
            <input type="file" accept="application/json,.json" className="hidden" onChange={handleRestoreBackup} />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-stone-200 p-4">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Print for vendors</h2>
          <p className="mt-1 text-sm text-stone-500">Open a printable view for caterers or other vendors.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={handlePrintMenu}>
            Print menu
          </Button>
          <Button type="button" variant="secondary" onClick={handlePrintGuests}>
            Print guest list
          </Button>
          <Button type="button" variant="secondary" onClick={handlePrintSummary}>
            Print summary
          </Button>
        </div>
      </section>

      <FieldError message={error ?? undefined} />
    </div>
  );
}
