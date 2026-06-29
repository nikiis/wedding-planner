"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import AppShell from "@/components/AppShell";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import TaskBoard from "@/features/tasks/TaskBoard";
import WeddingCountdownCard from "@/features/dashboard/WeddingCountdownCard";
import GuestRsvpChart from "@/features/dashboard/GuestRsvpChart";
import GuestAttendanceChart from "@/features/dashboard/GuestAttendanceChart";
import BudgetPaymentChart from "@/features/dashboard/BudgetPaymentChart";
import { formatCoupleDisplay, formatVenue, resolveTargetDateRange } from "@/lib/helpers";
import { useBudget, useBudgetLineItems } from "@/features/budget/queries";
import { useWeddingDate } from "@/features/date/queries";
import { useGuests } from "@/features/guests/queries";
import { useBridesmaids } from "@/features/bridesmaids/queries";
import { usePlan } from "@/features/plan/queries";
import { useVenue } from "@/features/venue/queries";
import { onboardingStepHref } from "@/lib/onboarding";
import type { OnboardingStep } from "@/lib/types";

function isOnboardingInProgress(step: OnboardingStep): boolean {
  return step !== "welcome" && step !== "complete";
}

export default function DashboardPage() {
  const router = useRouter();
  const { data: plan, isLoading } = usePlan();
  const planId = plan?.id;

  const { data: date } = useWeddingDate(planId);
  const { data: budget } = useBudget(planId);
  const { data: budgetLineItems = [] } = useBudgetLineItems(planId);
  const { data: guests = [] } = useGuests(planId);
  const { data: bridesmaids = [] } = useBridesmaids(planId);
  const { data: venue } = useVenue(planId);

  useEffect(() => {
    // Only redirect brand-new users who haven't started onboarding.
    // Save & exit keeps the saved step but should stay on the dashboard.
    if (!isLoading && plan?.onboarding_step === "welcome") {
      router.replace("/onboarding/welcome");
    }
  }, [plan, isLoading, router]);

  if (isLoading || !plan) {
    return (
      <AppShell title="Dashboard">
        <p className="text-stone-500">Loading your plan…</p>
      </AppShell>
    );
  }

  const dateLabel = resolveTargetDateRange(date).displayLabel;
  const hasAnyData =
    plan.bride_name ||
    plan.groom_name ||
    date ||
    budget ||
    guests.length > 0 ||
    bridesmaids.length > 0 ||
    venue;

  const onboardingInProgress = isOnboardingInProgress(plan.onboarding_step);
  const continueHref = onboardingStepHref(plan.onboarding_step);

  return (
    <AppShell title="Dashboard" wide>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-stone-900">{formatCoupleDisplay(plan)}</h1>
            <p className="mt-1 text-stone-500">
              {plan.bride_name || plan.groom_name ? plan.title : "Your wedding at a glance"}
            </p>
          </div>
          {onboardingInProgress ? (
            <Link href={continueHref}>
              <Button>Continue setup</Button>
            </Link>
          ) : (
            <Link href="/onboarding/welcome">
              <Button variant="secondary">Restart setup</Button>
            </Link>
          )}
        </div>

        <WeddingCountdownCard date={date} />

        <TaskBoard planId={plan.id} plan={plan} />

        {onboardingInProgress && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            Setup isn&apos;t finished yet.{" "}
            <Link href={continueHref} className="font-medium underline">
              Pick up where you left off
            </Link>
          </div>
        )}

        {!hasAnyData ? (
          <EmptyState
            title="Let's plan your wedding"
            description="Walk through a quick setup to add your date, budget, guests, and venue."
            action={
              <Link href={continueHref}>
                <Button>{onboardingInProgress ? "Continue setup" : "Get started"}</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <SummaryCard
              title="Couple"
              value={formatCoupleDisplay(plan)}
              href="/couple"
              empty={!plan.bride_name && !plan.groom_name}
            />
            <SummaryCard title="Date" value={dateLabel} href="/date" empty={!date} />
            <BudgetPaymentChart budget={budget} lineItems={budgetLineItems} />
            <SummaryCard title="Venue" value={formatVenue(venue)} href="/venue" empty={!venue?.name} />
            <GuestRsvpChart guests={guests} />
            <GuestAttendanceChart guests={guests} />
            <SummaryCard
              title="Bridesmaids"
              value={
                bridesmaids.length === 0
                  ? "No bridesmaids yet"
                  : `${bridesmaids.length} bridesmaid${bridesmaids.length === 1 ? "" : "s"}`
              }
              href="/bridesmaids"
              empty={bridesmaids.length === 0}
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}

function SummaryCard({
  title,
  value,
  href,
  empty,
}: {
  title: string;
  value: string;
  href: string;
  empty?: boolean;
}) {
  return (
    <Link href={href} className="cursor-pointer">
      <Card className="transition-shadow hover:shadow-md">
        <p className="text-sm font-medium text-stone-500">{title}</p>
        <p className={`mt-1 ${empty ? "text-stone-400 italic" : "text-stone-900"}`}>
          {empty ? `Add your ${title.toLowerCase()}` : value}
        </p>
      </Card>
    </Link>
  );
}
