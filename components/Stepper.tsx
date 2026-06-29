const STEP_LABELS = ["Couple", "Date", "Budget", "Guests", "Venue"];

interface StepperProps {
  currentStep: number;
  totalSteps?: number;
}

export default function Stepper({ currentStep, totalSteps = 5 }: StepperProps) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between gap-1">
        {Array.from({ length: totalSteps }, (_, i) => {
          const step = i + 1;
          const active = step === currentStep;
          const done = step < currentStep;
          return (
            <div key={step} className="flex flex-1 flex-col items-center gap-1">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                  active
                    ? "bg-rose-600 text-white"
                    : done
                      ? "bg-rose-100 text-rose-700"
                      : "bg-stone-200 text-stone-500"
                }`}
              >
                {step}
              </div>
              <span className="hidden text-xs text-stone-500 lg:block">{STEP_LABELS[i]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
