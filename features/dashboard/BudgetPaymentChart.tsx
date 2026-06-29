"use client";

import Link from "next/link";
import DonutChart from "@/components/charts/DonutChart";
import Card from "@/components/ui/Card";
import { getBudgetPaymentStats } from "@/lib/budgetPaymentStats";
import { formatCurrency, formatCurrencyCompact } from "@/lib/helpers";
import type { Budget, BudgetLineItem } from "@/lib/types";

interface BudgetPaymentChartProps {
  budget: Budget | null | undefined;
  lineItems: BudgetLineItem[];
}

const PAYMENT_COLORS = {
  paid: "#10b981",
  outstanding: "#f59e0b",
  unallocated: "#d6d3d1",
};

function formatChartAmount(cents: number, currency: string): string {
  return cents >= 100_000 ? formatCurrencyCompact(cents, currency) : formatCurrency(cents, currency);
}

export default function BudgetPaymentChart({ budget, lineItems }: BudgetPaymentChartProps) {
  const stats = getBudgetPaymentStats(budget, lineItems);

  return (
    <Link href="/budget" className="cursor-pointer">
      <Card className="h-full transition-shadow hover:shadow-md">
        <p className="text-sm font-medium text-stone-500">Budget</p>

        {stats.totalCents <= 0 ? (
          <p className="mt-3 text-stone-400 italic">Add your budget</p>
        ) : !stats.hasBreakdown ? (
          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <DonutChart
              segments={[
                {
                  label: "Unallocated",
                  value: stats.totalCents,
                  color: PAYMENT_COLORS.unallocated,
                },
              ]}
              centerLabel={formatCurrencyCompact(stats.totalCents, stats.currency)}
              centerTitle={formatCurrency(stats.totalCents, stats.currency)}
              centerSubLabel="budget"
            />
            <p className="text-sm text-stone-600">Add categories on the budget page to track payments.</p>
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <DonutChart
              segments={[
                { label: "Paid", value: stats.paidCents, color: PAYMENT_COLORS.paid },
                {
                  label: "Outstanding",
                  value: stats.outstandingCents,
                  color: PAYMENT_COLORS.outstanding,
                },
                ...(stats.unallocatedCents > 0
                  ? [
                      {
                        label: "Unallocated",
                        value: stats.unallocatedCents,
                        color: PAYMENT_COLORS.unallocated,
                      },
                    ]
                  : []),
              ]}
              centerLabel={formatCurrencyCompact(stats.outstandingCents, stats.currency)}
              centerTitle={formatCurrency(stats.outstandingCents, stats.currency)}
              centerSubLabel={stats.outstandingCents > 0 ? "outstanding" : "all paid"}
            />

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-emerald-500" />
                <span className="text-stone-700">
                  Paid{" "}
                  <span className="font-medium text-stone-900" title={formatCurrency(stats.paidCents, stats.currency)}>
                    {formatChartAmount(stats.paidCents, stats.currency)}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-amber-500" />
                <span className="text-stone-700">
                  Outstanding{" "}
                  <span
                    className="font-medium text-stone-900"
                    title={formatCurrency(stats.outstandingCents, stats.currency)}
                  >
                    {formatChartAmount(stats.outstandingCents, stats.currency)}
                  </span>
                </span>
              </div>
              {stats.unallocatedCents > 0 && (
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-stone-300" />
                  <span className="text-stone-700">
                    Unallocated{" "}
                    <span
                      className="font-medium text-stone-900"
                      title={formatCurrency(stats.unallocatedCents, stats.currency)}
                    >
                      {formatChartAmount(stats.unallocatedCents, stats.currency)}
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </Card>
    </Link>
  );
}
