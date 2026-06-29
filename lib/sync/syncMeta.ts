const SYNC_META_KEY = "wedding-planner-sync";

export interface SyncMeta {
  cloudPlanId: string;
  shareCode: string;
  lastSyncedAt: string | null;
  lastRemoteVersion: number;
  lastPushedVersion: number;
}

export function getSyncMeta(): SyncMeta | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(SYNC_META_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SyncMeta;
  } catch {
    return null;
  }
}

export function setSyncMeta(meta: SyncMeta): void {
  localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
}

export function clearSyncMeta(): void {
  localStorage.removeItem(SYNC_META_KEY);
}

export function updateSyncMeta(partial: Partial<SyncMeta>): SyncMeta | null {
  const existing = getSyncMeta();
  if (!existing) return null;
  const next = { ...existing, ...partial };
  setSyncMeta(next);
  return next;
}
