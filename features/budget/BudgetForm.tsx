"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import Button from "@/components/ui/Button";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Select from "@/components/ui/Select";
import { DEFAULT_BUDGET_LABELS } from "@/lib/budgetDefaults";
import { centsToDollars, dollarsToCents, formatCurrency, generateId } from "@/lib/helpers";
import { useBudget, useBudgetLineItems, useSaveBudget } from "@/features/budget/queries";

interface BudgetFormValues {
  amount: string;
  currency: string;
}

interface LineItemDraft {
  key: string;
  id?: string;
  label: string;
  amount: string;
  paid: boolean;
}

interface BudgetFormProps {
  planId: string;
  onSaved?: () => void;
  showSubmit?: boolean;
  formId?: string;
}

const CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AUD"];

function createDraftFromDefaults(): LineItemDraft[] {
  return DEFAULT_BUDGET_LABELS.map((label) => ({
    key: generateId(),
    label,
    amount: "",
    paid: false,
  }));
}

function parseLineItemAmount(value: string): number {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export default function BudgetForm({ planId, onSaved, showSubmit = true, formId }: BudgetFormProps) {
  const { data: existing, isSuccess: budgetLoaded } = useBudget(planId);
  const { data: existingLineItems = [], isSuccess: lineItemsLoaded } = useBudgetLineItems(planId);
  const saveBudget = useSaveBudget();
  const [lineItems, setLineItems] = useState<LineItemDraft[]>(createDraftFromDefaults);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<BudgetFormValues>({
    defaultValues: { amount: "", currency: "USD" },
  });

  const currency = watch("currency") || "USD";

  useEffect(() => {
    if (!budgetLoaded) return;

    reset({
      amount: existing?.total_cents ? String(centsToDollars(existing.total_cents)) : "",
      currency: existing?.currency ?? "USD",
    });
  }, [budgetLoaded, existing, reset]);

  useEffect(() => {
    if (!lineItemsLoaded) return;

    if (existingLineItems.length > 0) {
      setLineItems(
        existingLineItems.map((item) => ({
          key: item.id,
          id: item.id,
          label: item.label,
          amount: item.amount_cents > 0 ? String(centsToDollars(item.amount_cents)) : "",
          paid: item.paid ?? false,
        })),
      );
      return;
    }

    setLineItems(createDraftFromDefaults());
  }, [existingLineItems, lineItemsLoaded]);

  const allocatedCents = useMemo(
    () => lineItems.reduce((total, item) => total + dollarsToCents(parseLineItemAmount(item.amount)), 0),
    [lineItems],
  );

  const paidCents = useMemo(
    () =>
      lineItems.reduce(
        (total, item) =>
          item.paid ? total + dollarsToCents(parseLineItemAmount(item.amount)) : total,
        0,
      ),
    [lineItems],
  );

  const outstandingCents = allocatedCents - paidCents;

  const totalCents = dollarsToCents(parseFloat(watch("amount") || "0") || 0);
  const unallocatedCents = totalCents - allocatedCents;
  const isOverBudget = totalCents > 0 && unallocatedCents < 0;

  const updateLineItem = (key: string, field: "label" | "amount", value: string) => {
    setLineItems((items) => items.map((item) => (item.key === key ? { ...item, [field]: value } : item)));
    setSaved(false);
  };

  const toggleLineItemPaid = (key: string) => {
    setLineItems((items) =>
      items.map((item) => (item.key === key ? { ...item, paid: !item.paid } : item)),
    );
    setSaved(false);
  };

  const addLineItem = () => {
    setLineItems((items) => [...items, { key: generateId(), label: "", amount: "", paid: false }]);
    setSaved(false);
  };

  const removeLineItem = (key: string) => {
    setLineItems((items) => (items.length === 1 ? items : items.filter((item) => item.key !== key)));
    setSaved(false);
  };

  const onSubmit = async (values: BudgetFormValues) => {
    const amount = parseFloat(values.amount) || 0;

    await saveBudget.mutateAsync({
      planId,
      total_cents: dollarsToCents(amount),
      currency: values.currency,
      lineItems: lineItems
        .filter((item) => item.label.trim())
        .map((item, index) => ({
          id: item.id,
          label: item.label,
          amount_cents: dollarsToCents(parseLineItemAmount(item.amount)),
          sort_order: index,
          paid: item.paid,
        })),
    });

    setSaved(true);
    onSaved?.();
  };

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {saved && (
        <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Budget saved.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <div>
          <Label htmlFor="amount">Total budget</Label>
          <Input
            id="amount"
            type="number"
            min={0}
            step="0.01"
            placeholder="45000"
            {...register("amount", {
              required: "Budget is required",
              min: { value: 0, message: "Budget cannot be negative" },
            })}
          />
          <FieldError message={errors.amount?.message} />
        </div>
        <div className="sm:w-32">
          <Label htmlFor="currency">Currency</Label>
          <Select id="currency" {...register("currency")}>
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-medium text-stone-900">Breakdown</h2>
            <p className="text-sm text-stone-500">Allocate your total across each category.</p>
          </div>
          <Button type="button" variant="secondary" onClick={addLineItem}>
            Add category
          </Button>
        </div>

        <div className="overflow-hidden rounded-lg border border-stone-200">
          <div className="grid grid-cols-[1fr_140px_72px_72px] gap-3 border-b border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
            <span>Category</span>
            <span>Amount</span>
            <span className="text-center">Paid</span>
            <span className="text-right">Remove</span>
          </div>

          <div className="divide-y divide-stone-200">
            {lineItems.map((item) => (
              <div key={item.key} className="grid grid-cols-[1fr_140px_72px_72px] gap-3 px-3 py-3">
                <Input
                  value={item.label}
                  placeholder="Venue"
                  onChange={(event) => updateLineItem(item.key, "label", event.target.value)}
                />
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0"
                  value={item.amount}
                  onChange={(event) => updateLineItem(item.key, "amount", event.target.value)}
                />
                <div className="flex items-center justify-center">
                  <label className="sr-only" htmlFor={`paid-${item.key}`}>
                    {item.label || "Category"} paid
                  </label>
                  <input
                    id={`paid-${item.key}`}
                    type="checkbox"
                    checked={item.paid}
                    onChange={() => toggleLineItemPaid(item.key)}
                    className="h-4 w-4 rounded border-stone-300 text-rose-600 focus:ring-rose-500"
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="button" variant="ghost" onClick={() => removeLineItem(item.key)}>
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-stone-200 bg-stone-50 px-4 py-4">
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="font-medium text-stone-900">Total budget</dt>
            <dd className="font-semibold text-stone-900">
              {totalCents > 0 ? formatCurrency(totalCents, currency) : "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-stone-600">Allocated</dt>
            <dd className="font-medium text-stone-900">{formatCurrency(allocatedCents, currency)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-stone-600">Unallocated</dt>
            <dd className={`font-medium ${isOverBudget ? "text-red-700" : "text-stone-900"}`}>
              {totalCents > 0 ? formatCurrency(unallocatedCents, currency) : "—"}
            </dd>
          </div>

          <div className="border-t border-stone-200 pt-2">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Payments</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <dt className="text-stone-600">Paid</dt>
                <dd className="font-medium text-emerald-700">{formatCurrency(paidCents, currency)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="font-medium text-stone-900">Outstanding</dt>
                <dd className={`font-semibold ${outstandingCents > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                  {formatCurrency(outstandingCents, currency)}
                </dd>
              </div>
            </div>
          </div>
        </dl>

        {isOverBudget && (
          <p className="mt-3 text-sm text-red-700">
            Allocations are {formatCurrency(Math.abs(unallocatedCents), currency)} over your total budget.
          </p>
        )}

        {totalCents > 0 && !isOverBudget && allocatedCents === totalCents && outstandingCents === 0 && allocatedCents > 0 && (
          <p className="mt-3 text-sm text-emerald-700">All allocated costs are paid.</p>
        )}

        {totalCents > 0 && !isOverBudget && allocatedCents === totalCents && outstandingCents > 0 && (
          <p className="mt-3 text-sm text-amber-800">
            {formatCurrency(outstandingCents, currency)} still to pay across your categories.
          </p>
        )}

        {totalCents > 0 && !isOverBudget && allocatedCents === totalCents && outstandingCents === 0 && allocatedCents === 0 && (
          <p className="mt-3 text-sm text-emerald-700">Your breakdown matches your total budget.</p>
        )}
      </div>

      {showSubmit && (
        <Button type="submit" disabled={saveBudget.isPending}>
          {saveBudget.isPending ? "Saving…" : "Save"}
        </Button>
      )}
    </form>
  );
}
