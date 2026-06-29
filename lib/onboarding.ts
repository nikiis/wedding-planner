import type { OnboardingStep } from "./types";

const ONBOARDING_STEPS = new Set<OnboardingStep>(["1", "2", "3", "4", "5"]);

export function normalizeOnboardingStep(step: string): OnboardingStep {
  if (step === "6") return "5";
  if (step === "welcome" || step === "review" || step === "complete") return step;
  if (ONBOARDING_STEPS.has(step as OnboardingStep)) return step as OnboardingStep;
  return "welcome";
}

export function isOnboardingStep(step: string): step is OnboardingStep {
  return ONBOARDING_STEPS.has(step as OnboardingStep);
}

export function onboardingStepHref(step: OnboardingStep): string {
  if (step === "review") return "/onboarding/review";
  if (step === "welcome") return "/onboarding/welcome";
  if (isOnboardingStep(step)) return `/onboarding/${step}`;
  return "/onboarding/welcome";
}
