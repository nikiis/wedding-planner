"use client";

import Link from "next/link";
import Card from "@/components/ui/Card";
import { formatBudgetSummary, formatCoupleDisplay, formatVenue, resolveTargetDateRange } from "@/lib/helpers";
import { useBudget, useBudgetLineItems } from "@/features/budget/queries";
import { useWeddingDate } from "@/features/date/queries";
import { useGuests } from "@/features/guests/queries";
import { usePlan } from "@/features/plan/queries";
import { useVenue } from "@/features/venue/queries";

interface ReviewSummaryProps {
  planId: string;
  editable?: boolean;
}

export default function ReviewSummary({ planId, editable = false }: ReviewSummaryProps) {
  const { data: plan } = usePlan();
  const { data: date } = useWeddingDate(planId);
  const { data: budget } = useBudget(planId);
  const { data: budgetLineItems = [] } = useBudgetLineItems(planId);
  const { data: guests = [] } = useGuests(planId);
  const { data: venue } = useVenue(planId);

  const dateLabel = resolveTargetDateRange(date).displayLabel;
  const coupleLabel = formatCoupleDisplay(plan ?? undefined);

  const sections = [
    {
      title: "Couple",
      value: plan?.bride_name && plan?.groom_name ? coupleLabel : "Not set",
      href: editable ? "/couple" : `/onboarding/1`,
    },
    { title: "Date", value: dateLabel, href: editable ? "/date" : `/onboarding/2` },
    { title: "Budget", value: formatBudgetSummary(budget, budgetLineItems), href: editable ? "/budget" : `/onboarding/3` },
    {
      title: "Guests",
      value: guests.length === 0 ? "No guests" : `${guests.length} guest${guests.length === 1 ? "" : "s"}`,
      href: editable ? "/guests" : `/onboarding/4`,
    },
    { title: "Venue", value: formatVenue(venue), href: editable ? "/venue" : `/onboarding/5` },
  ];

  return (
    <div className="space-y-3">
      {sections.map((section) => (
        <Card key={section.title} className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-stone-500">{section.title}</p>
            <p className="mt-1 text-stone-900">{section.value}</p>
          </div>
          {editable && (
            <Link href={section.href} className="shrink-0 cursor-pointer text-sm text-rose-600 hover:underline">
              Edit
            </Link>
          )}
        </Card>
      ))}
    </div>
  );
}
