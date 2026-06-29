"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import Stepper from "@/components/Stepper";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import BudgetForm from "@/features/budget/BudgetForm";
import CoupleForm from "@/features/couple/CoupleForm";
import DateForm from "@/features/date/DateForm";
import GuestList from "@/features/guests/GuestList";
import ReviewSummary from "@/features/review/ReviewSummary";
import VenueForm from "@/features/venue/VenueForm";
import { usePlan, useUpdatePlan } from "@/features/plan/queries";
import { isOnboardingStep } from "@/lib/onboarding";
import type { OnboardingStep } from "@/lib/types";

export default function OnboardingPage() {
  const params = useParams();
  const router = useRouter();
  const step = params.step as string;

  const { data: plan, isLoading } = usePlan();
  const updatePlan = useUpdatePlan();
  const planId = plan?.id;

  const saveStep = async (nextStep: OnboardingStep) => {
    await updatePlan.mutateAsync({ onboarding_step: nextStep });
  };

  const goNext = async (next: OnboardingStep) => {
    await saveStep(next);
    router.push(`/onboarding/${next}`);
  };

  const saveAndExit = async () => {
    if (isOnboardingStep(step)) {
      await saveStep(step);
    }
    router.push("/");
  };

  if (isLoading || !planId) {
    return (
      <AppShell title="Setup">
        <p className="text-stone-500">Loading…</p>
      </AppShell>
    );
  }

  if (step === "welcome") {
    return (
      <AppShell title="Welcome">
        <Card className="text-center">
          <h2 className="text-xl font-semibold text-stone-900">Create your wedding plan</h2>
          <p className="mt-2 text-stone-500">
            We&apos;ll start with the couple details, then walk through date, budget, guests, and venue.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button onClick={() => goNext("1")}>Get started</Button>
            <Button
              variant="secondary"
              onClick={async () => {
                await saveStep("complete");
                router.push("/");
              }}
            >
              Skip to dashboard
            </Button>
          </div>
        </Card>
      </AppShell>
    );
  }

  if (step === "review") {
    return (
      <AppShell title="Review">
        <ReviewSummary planId={planId} />
        <div className="mt-6 flex gap-3">
          <Button
            onClick={async () => {
              await saveStep("complete");
              router.push("/");
            }}
          >
            Finish setup
          </Button>
          <Link href="/onboarding/5">
            <Button variant="secondary">Back</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const stepNum = parseInt(step, 10);
  if (isNaN(stepNum) || stepNum < 1 || stepNum > 5) {
    return (
      <AppShell title="Setup">
        <p className="text-stone-500">Unknown step.</p>
        <Link href="/onboarding/welcome" className="mt-4 inline-block text-rose-600 hover:underline">
          Start over
        </Link>
      </AppShell>
    );
  }

  const titles = ["Couple details", "Wedding date", "Budget", "Guest list", "Venue"];
  const prevStep = stepNum === 1 ? "welcome" : String(stepNum - 1);
  const nextStep = (stepNum === 5 ? "review" : String(stepNum + 1)) as OnboardingStep;
  const formId = `onboarding-step-${stepNum}`;

  return (
    <AppShell title={titles[stepNum - 1]}>
      <Stepper currentStep={stepNum} />

      <Card>
        {stepNum === 1 && (
          <CoupleForm formId={formId} showSubmit={false} onSaved={() => goNext(nextStep)} />
        )}
        {stepNum === 2 && (
          <DateForm planId={planId} formId={formId} showSubmit={false} onSaved={() => goNext(nextStep)} />
        )}
        {stepNum === 3 && (
          <BudgetForm planId={planId} formId={formId} showSubmit={false} onSaved={() => goNext(nextStep)} />
        )}
        {stepNum === 4 && <GuestList planId={planId} />}
        {stepNum === 5 && (
          <VenueForm planId={planId} formId={formId} showSubmit={false} onSaved={() => goNext(nextStep)} />
        )}
      </Card>

      <div className="mt-6 flex flex-wrap gap-3">
        {[1, 2, 3, 5].includes(stepNum) ? (
          <Button type="submit" form={formId}>
            Save & continue
          </Button>
        ) : (
          <Button onClick={() => goNext(nextStep)}>Continue</Button>
        )}

        <Link href={`/onboarding/${prevStep}`}>
          <Button variant="secondary">Back</Button>
        </Link>
        <Button variant="ghost" onClick={saveAndExit}>
          Save & exit
        </Button>

        {stepNum === 4 && (
          <Button variant="secondary" onClick={() => goNext(nextStep)}>
            Skip for now
          </Button>
        )}
      </div>
    </AppShell>
  );
}
