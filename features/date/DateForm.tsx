"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Button from "@/components/ui/Button";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Select from "@/components/ui/Select";
import { isValidDateRange } from "@/lib/helpers";
import { useUpdateWeddingDate, useWeddingDate } from "@/features/date/queries";
import type { DateType, Season, WeddingDate } from "@/lib/types";

interface DateFormValues {
  date_type: DateType;
  exact_date: string;
  range_start: string;
  range_end: string;
  season: Season;
  year: string;
}

interface DateFormProps {
  planId: string;
  onSaved?: () => void;
  showSubmit?: boolean;
  formId?: string;
}

function toDatetimeLocal(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocal(value: string): string {
  return new Date(value).toISOString();
}

export default function DateForm({ planId, onSaved, showSubmit = true, formId }: DateFormProps) {
  const { data: existing, isSuccess } = useWeddingDate(planId);
  const updateDate = useUpdateWeddingDate();
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<DateFormValues>({
    shouldUnregister: true,
    defaultValues: {
      date_type: "exact",
      exact_date: "",
      range_start: "",
      range_end: "",
      season: "summer",
      year: String(new Date().getFullYear() + 1),
    },
  });

  const dateType = watch("date_type") ?? "exact";

  useEffect(() => {
    if (!isSuccess) return;

    if (existing) {
      reset({
        date_type: existing.date_type ?? "exact",
        exact_date: existing.exact_date ?? "",
        range_start: toDatetimeLocal(existing.range_start),
        range_end: toDatetimeLocal(existing.range_end),
        season: existing.season ?? "summer",
        year: existing.year ? String(existing.year) : String(new Date().getFullYear() + 1),
      });
      return;
    }

    reset({
      date_type: "exact",
      exact_date: "",
      range_start: "",
      range_end: "",
      season: "summer",
      year: String(new Date().getFullYear() + 1),
    });
  }, [existing, isSuccess, reset]);

  const switchDateType = (type: DateType) => {
    setValue("date_type", type);
    clearErrors();
    setFormError(null);
    setSaved(false);
  };

  const onSubmit = async (values: DateFormValues) => {
    setFormError(null);
    const activeType = values.date_type;

    const payload: Omit<WeddingDate, "id" | "plan_id"> = {
      date_type: activeType,
      exact_date: activeType === "exact" ? values.exact_date : existing?.exact_date,
      range_start:
        activeType === "range" && values.range_start
          ? fromDatetimeLocal(values.range_start)
          : existing?.range_start,
      range_end:
        activeType === "range" && values.range_end ? fromDatetimeLocal(values.range_end) : existing?.range_end,
      season: activeType === "season" ? values.season : existing?.season,
      year: activeType === "season" ? parseInt(values.year, 10) : existing?.year,
    };

    await updateDate.mutateAsync({ planId, data: payload });
    setSaved(true);
    onSaved?.();
  };

  const onInvalid = () => {
    setFormError("Please fill in all required fields for the selected date type.");
    setSaved(false);
  };

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
      <input type="hidden" {...register("date_type")} />
      {formError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
      )}
      {saved && (
        <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Wedding date saved.
        </p>
      )}
      <div className="flex gap-2 rounded-lg bg-stone-100 p-1">
        {(["exact", "range", "season"] as DateType[]).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => switchDateType(type)}
            className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-sm font-medium capitalize ${
              dateType === type ? "bg-white text-rose-700 shadow-sm" : "text-stone-600"
            }`}
          >
            {type === "range" ? "Approximate" : type}
          </button>
        ))}
      </div>

      {dateType === "exact" && (
        <div>
          <Label htmlFor="exact_date">Wedding date</Label>
          <Input id="exact_date" type="date" {...register("exact_date", { required: "Date is required" })} />
          <FieldError message={errors.exact_date?.message} />
        </div>
      )}

      {dateType === "range" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="range_start">From</Label>
            <Input
              id="range_start"
              type="datetime-local"
              {...register("range_start", {
                required: "Start is required",
                validate: (v, form) =>
                  !form.range_end || isValidDateRange(v, form.range_end) || "End must be after start",
              })}
            />
            <FieldError message={errors.range_start?.message} />
          </div>
          <div>
            <Label htmlFor="range_end">To</Label>
            <Input
              id="range_end"
              type="datetime-local"
              {...register("range_end", {
                required: "End is required",
                validate: (v, form) =>
                  !form.range_start || isValidDateRange(form.range_start, v) || "End must be after start",
              })}
            />
            <FieldError message={errors.range_end?.message} />
          </div>
        </div>
      )}

      {dateType === "season" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="season">Season</Label>
            <Select id="season" {...register("season")}>
              <option value="spring">Spring</option>
              <option value="summer">Summer</option>
              <option value="fall">Fall</option>
              <option value="winter">Winter</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="year">Year</Label>
            <Input
              id="year"
              type="number"
              min={new Date().getFullYear()}
              {...register("year", { required: "Year is required" })}
            />
            <FieldError message={errors.year?.message} />
          </div>
        </div>
      )}

      {showSubmit && (
        <Button type="submit" disabled={updateDate.isPending}>
          {updateDate.isPending ? "Saving…" : "Save"}
        </Button>
      )}
    </form>
  );
}
