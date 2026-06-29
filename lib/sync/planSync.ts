import { importPlanSnapshot, exportPlanSnapshot, type PlanSnapshotV1 } from "../planSnapshot";
import { emitPlanChange, onPlanChange } from "./planChangeBus";
import { clearSyncMeta, getSyncMeta, setSyncMeta, updateSyncMeta } from "./syncMeta";
import { getSupabaseClient, isSupabaseConfigured, type CloudWeddingPlan } from "../supabase/client";

const PUSH_DEBOUNCE_MS = 1500;

let pushTimer: ReturnType<typeof setTimeout> | null = null;
let applyingRemote = false;
let activePlanId: string | null = null;
let realtimeChannel: ReturnType<NonNullable<ReturnType<typeof getSupabaseClient>>["channel"]> | null = null;

type RemoteUpdateListener = (info: { version: number; updatedAt: string }) => void;
const remoteListeners = new Set<RemoteUpdateListener>();

export function onRemotePlanUpdate(listener: RemoteUpdateListener): () => void {
  remoteListeners.add(listener);
  return () => remoteListeners.delete(listener);
}

function notifyRemoteListeners(info: { version: number; updatedAt: string }): void {
  for (const listener of remoteListeners) {
    listener(info);
  }
}

function generateShareCode(): string {
  const prefixes = ["ROSE", "PEARL", "LACE", "IVORY", "BLOOM", "GOLD"];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${suffix}`;
}

function snapshotFromCloudRow(row: CloudWeddingPlan): PlanSnapshotV1 {
  return row.snapshot as unknown as PlanSnapshotV1;
}

export async function enableCloudSync(planId: string): Promise<{ shareCode: string; cloudPlanId: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase is not configured. Add keys to .env.local");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in required to enable sync");

  const snapshot = await exportPlanSnapshot(planId);
  const shareCode = generateShareCode();

  const { data: created, error: createError } = await supabase
    .from("wedding_plans")
    .insert({
      share_code: shareCode,
      owner_id: user.id,
      snapshot: snapshot as unknown as Record<string, unknown>,
      version: 1,
    })
    .select()
    .single();

  if (createError || !created) {
    throw new Error(createError?.message ?? "Failed to create cloud plan");
  }

  const { error: memberError } = await supabase.from("plan_members").insert({
    plan_id: created.id,
    user_id: user.id,
    role: "owner",
  });

  if (memberError) {
    throw new Error(memberError.message);
  }

  setSyncMeta({
    cloudPlanId: created.id,
    shareCode,
    lastSyncedAt: new Date().toISOString(),
    lastRemoteVersion: 1,
    lastPushedVersion: 1,
  });

  activePlanId = planId;
  subscribeToCloudPlan(created.id, planId);

  return { shareCode, cloudPlanId: created.id };
}

export async function joinCloudPlan(shareCode: string): Promise<{ cloudPlanId: string; localPlanId: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase is not configured");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in required to join a plan");

  const { data: cloudPlanId, error: joinError } = await supabase.rpc("join_plan_by_code", {
    p_share_code: shareCode.trim(),
  });

  if (joinError || !cloudPlanId) {
    throw new Error(joinError?.message ?? "Invalid share code");
  }

  const { data: row, error: fetchError } = await supabase
    .from("wedding_plans")
    .select("*")
    .eq("id", cloudPlanId)
    .single();

  if (fetchError || !row) {
    throw new Error(fetchError?.message ?? "Could not load shared plan");
  }

  const cloudRow = row as CloudWeddingPlan;
  const snapshot = snapshotFromCloudRow(cloudRow);

  applyingRemote = true;
  try {
    const localPlanId = await importPlanSnapshot(snapshot, "replace");
    activePlanId = localPlanId;

    setSyncMeta({
      cloudPlanId: cloudRow.id,
      shareCode: cloudRow.share_code,
      lastSyncedAt: new Date().toISOString(),
      lastRemoteVersion: cloudRow.version,
      lastPushedVersion: cloudRow.version,
    });

    subscribeToCloudPlan(cloudRow.id, localPlanId);
    emitPlanChange(localPlanId);

    return { cloudPlanId: cloudRow.id, localPlanId };
  } finally {
    applyingRemote = false;
  }
}

export async function pushPlanSnapshot(planId: string): Promise<void> {
  if (applyingRemote) return;

  const supabase = getSupabaseClient();
  const meta = getSyncMeta();
  if (!supabase || !meta) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: current, error: fetchError } = await supabase
    .from("wedding_plans")
    .select("*")
    .eq("id", meta.cloudPlanId)
    .single();

  if (fetchError || !current) return;

  const cloudRow = current as CloudWeddingPlan;
  const nextVersion = cloudRow.version + 1;
  const snapshot = await exportPlanSnapshot(planId);

  const { error: updateError } = await supabase
    .from("wedding_plans")
    .update({
      snapshot: snapshot as unknown as Record<string, unknown>,
      version: nextVersion,
      updated_at: new Date().toISOString(),
    })
    .eq("id", meta.cloudPlanId);

  if (updateError) {
    console.error("Sync push failed:", updateError.message);
    return;
  }

  updateSyncMeta({
    lastSyncedAt: new Date().toISOString(),
    lastRemoteVersion: nextVersion,
    lastPushedVersion: nextVersion,
  });
}

function schedulePush(planId: string): void {
  if (!getSyncMeta() || !isSupabaseConfigured() || applyingRemote) return;

  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushPlanSnapshot(planId).catch(console.error);
  }, PUSH_DEBOUNCE_MS);
}

async function applyRemoteSnapshot(cloudRow: CloudWeddingPlan, localPlanId: string): Promise<void> {
  const meta = getSyncMeta();
  if (!meta || cloudRow.version <= meta.lastRemoteVersion) return;

  applyingRemote = true;
  try {
    const snapshot = snapshotFromCloudRow(cloudRow);
    await importPlanSnapshot(snapshot, "replace");
    updateSyncMeta({
      lastSyncedAt: new Date().toISOString(),
      lastRemoteVersion: cloudRow.version,
    });
    emitPlanChange(localPlanId);
    notifyRemoteListeners({ version: cloudRow.version, updatedAt: cloudRow.updated_at });
  } finally {
    applyingRemote = false;
  }
}

export function subscribeToCloudPlan(cloudPlanId: string, localPlanId: string): void {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  activePlanId = localPlanId;

  if (realtimeChannel) {
    supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }

  realtimeChannel = supabase
    .channel(`wedding-plan-${cloudPlanId}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "wedding_plans",
        filter: `id=eq.${cloudPlanId}`,
      },
      (payload) => {
        const row = payload.new as CloudWeddingPlan;
        applyRemoteSnapshot(row, localPlanId).catch(console.error);
      },
    )
    .subscribe();
}

export function initPlanSync(planId: string): () => void {
  const meta = getSyncMeta();
  if (meta && isSupabaseConfigured()) {
    subscribeToCloudPlan(meta.cloudPlanId, planId);
  }

  const unsubscribeChange = onPlanChange((changedPlanId) => {
    if (changedPlanId === planId) {
      schedulePush(planId);
    }
  });

  return () => {
    unsubscribeChange();
    if (pushTimer) clearTimeout(pushTimer);
  };
}

export async function revokeMember(cloudPlanId: string, userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase is not configured");

  const { error } = await supabase
    .from("plan_members")
    .delete()
    .eq("plan_id", cloudPlanId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}

export async function listPlanMembers(cloudPlanId: string) {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("plan_members")
    .select("plan_id, user_id, role, joined_at")
    .eq("plan_id", cloudPlanId);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export function disconnectSync(): void {
  const supabase = getSupabaseClient();
  if (realtimeChannel && supabase) {
    supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
  clearSyncMeta();
  activePlanId = null;
}

export function getActiveSyncedPlanId(): string | null {
  return activePlanId;
}

// Re-export for repositories — they call emitPlanChange via planChangeBus directly
