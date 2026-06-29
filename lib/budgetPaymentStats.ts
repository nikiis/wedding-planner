import {
  sumBudgetLineItems,
  sumOutstandingBudgetLineItems,
  sumPaidBudgetLineItems,
} from "./helpers";
import type { Budget, BudgetLineItem } from "./types";

export interface BudgetPaymentStats {
  totalCents: number;
  allocatedCents: number;
  paidCents: number;
  outstandingCents: number;
  unallocatedCents: number;
  currency: string;
  hasBreakdown: boolean;
}

export function getBudgetPaymentStats(
  budget: Budget | null | undefined,
  lineItems: BudgetLineItem[],
): BudgetPaymentStats {
  const currency = budget?.currency ?? "USD";
  const totalCents = budget?.total_cents ?? 0;
  const allocatedCents = sumBudgetLineItems(lineItems);
  const paidCents = sumPaidBudgetLineItems(lineItems);
  const outstandingCents = sumOutstandingBudgetLineItems(lineItems);
  const unallocatedCents = Math.max(0, totalCents - allocatedCents);

  return {
    totalCents,
    allocatedCents,
    paidCents,
    outstandingCents,
    unallocatedCents,
    currency,
    hasBreakdown: allocatedCents > 0,
  };
}
