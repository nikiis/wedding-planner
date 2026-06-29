"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Button from "@/components/ui/Button";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import { formatCoupleDisplay } from "@/lib/helpers";
import { usePlan, useUpdatePlan } from "@/features/plan/queries";

interface CoupleFormValues {
  bride_name: string;
  groom_name: string;
}

interface CoupleFormProps {
  onSaved?: () => void;
  showSubmit?: boolean;
  formId?: string;
}

export default function CoupleForm({ onSaved, showSubmit = true, formId }: CoupleFormProps) {
  const { data: plan } = usePlan();
  const updatePlan = useUpdatePlan();
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CoupleFormValues>({
    defaultValues: {
      bride_name: plan?.bride_name ?? "",
      groom_name: plan?.groom_name ?? "",
    },
  });

  const brideName = watch("bride_name");
  const groomName = watch("groom_name");

  useEffect(() => {
    if (plan) {
      reset({
        bride_name: plan.bride_name ?? "",
        groom_name: plan.groom_name ?? "",
      });
    }
  }, [plan, reset]);

  const onSubmit = async (values: CoupleFormValues) => {
    const bride = values.bride_name.trim();
    const groom = values.groom_name.trim();
    const title = bride && groom ? `${bride} & ${groom}'s Wedding` : formatCoupleDisplay({ bride_name: bride, groom_name: groom });

    await updatePlan.mutateAsync({
      bride_name: bride,
      groom_name: groom,
      title,
    });
    setSaved(true);
    onSaved?.();
  };

  const previewLabels = {
    partnerA: brideName.trim() || "Partner A",
    partnerB: groomName.trim() || "Partner B",
  };

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {saved && (
        <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Couple details saved.
        </p>
      )}

      <p className="text-sm text-stone-500">
        These names replace &quot;Partner A&quot; and &quot;Partner B&quot; across your guest list and plan.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="bride_name">Bride&apos;s name</Label>
          <Input
            id="bride_name"
            placeholder="Sarah"
            {...register("bride_name", { required: "Bride's name is required" })}
          />
          <FieldError message={errors.bride_name?.message} />
        </div>
        <div>
          <Label htmlFor="groom_name">Groom&apos;s name</Label>
          <Input
            id="groom_name"
            placeholder="James"
            {...register("groom_name", { required: "Groom's name is required" })}
          />
          <FieldError message={errors.groom_name?.message} />
        </div>
      </div>

      <div className="rounded-lg bg-stone-100 px-4 py-3 text-sm text-stone-600">
        Guest list sides will show as{" "}
        <strong>{previewLabels.partnerA}</strong>, <strong>{previewLabels.partnerB}</strong>, or both.
      </div>

      {showSubmit && (
        <Button type="submit" disabled={updatePlan.isPending}>
          {updatePlan.isPending ? "Saving…" : "Save"}
        </Button>
      )}
    </form>
  );
}
