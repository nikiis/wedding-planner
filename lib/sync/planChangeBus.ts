type PlanChangeListener = (planId: string) => void;

const listeners = new Set<PlanChangeListener>();

export function onPlanChange(listener: PlanChangeListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitPlanChange(planId: string): void {
  for (const listener of listeners) {
    listener(planId);
  }
}
