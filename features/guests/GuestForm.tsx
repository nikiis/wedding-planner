"use client";

import { useForm } from "react-hook-form";
import Button from "@/components/ui/Button";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import { getPartnerLabels } from "@/lib/helpers";
import { useUpsertGuest } from "@/features/guests/queries";
import { usePlan } from "@/features/plan/queries";
import type { Guest, GuestSide, GuestAttendance, RsvpStatus } from "@/lib/types";

interface GuestFormValues {
  name: string;
  email: string;
  telephone: string;
  group_label: string;
  side: GuestSide;
  rsvp_status: RsvpStatus;
  attendance: GuestAttendance;
  has_dietary_requirements: boolean;
  dietary_requirements: string;
  address_house_number: string;
  address_street: string;
  address_line2: string;
  address_city: string;
  address_region: string;
  address_postcode: string;
  address_country: string;
}

interface GuestFormProps {
  planId: string;
  guest?: Guest;
  onSaved?: () => void;
  onCancel?: () => void;
}

export default function GuestForm({ planId, guest, onSaved, onCancel }: GuestFormProps) {
  const { data: plan } = usePlan();
  const upsert = useUpsertGuest();
  const partnerLabels = getPartnerLabels(plan ?? undefined);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<GuestFormValues>({
    defaultValues: {
      name: guest?.name ?? "",
      email: guest?.email ?? "",
      telephone: guest?.telephone ?? "",
      group_label: guest?.group_label ?? "",
      side: guest?.side ?? "unspecified",
      rsvp_status: guest?.rsvp_status ?? "pending",
      attendance: guest?.attendance ?? "full_day",
      has_dietary_requirements: guest?.has_dietary_requirements ?? false,
      dietary_requirements: guest?.dietary_requirements ?? "",
      address_house_number: guest?.address_house_number ?? "",
      address_street: guest?.address_street ?? "",
      address_line2: guest?.address_line2 ?? "",
      address_city: guest?.address_city ?? "",
      address_region: guest?.address_region ?? "",
      address_postcode: guest?.address_postcode ?? "",
      address_country: guest?.address_country ?? "",
    },
  });

  const hasDietaryRequirements = watch("has_dietary_requirements");

  const onSubmit = async (values: GuestFormValues) => {
    await upsert.mutateAsync({
      planId,
      data: {
        id: guest?.id,
        name: values.name,
        email: values.email || undefined,
        telephone: values.telephone || null,
        group_label: values.group_label || undefined,
        side: values.side,
        rsvp_status: values.rsvp_status,
        attendance: values.attendance,
        has_dietary_requirements: values.has_dietary_requirements,
        dietary_requirements: values.has_dietary_requirements
          ? values.dietary_requirements || undefined
          : undefined,
        address_house_number: values.address_house_number || undefined,
        address_street: values.address_street || undefined,
        address_line2: values.address_line2 || undefined,
        address_city: values.address_city || undefined,
        address_region: values.address_region || undefined,
        address_postcode: values.address_postcode || undefined,
        address_country: values.address_country || undefined,
      },
    });
    if (!guest) reset();
    onSaved?.();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Name *</Label>
          <Input id="name" {...register("name", { required: "Name is required" })} />
          <FieldError message={errors.name?.message} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...register("email")} />
        </div>
        <div>
          <Label htmlFor="telephone">Telephone</Label>
          <Input id="telephone" type="tel" {...register("telephone")} />
        </div>
        <div>
          <Label htmlFor="group_label">Group</Label>
          <Input id="group_label" placeholder="Smith family" {...register("group_label")} />
        </div>
        <div>
          <Label htmlFor="side">Side</Label>
          <Select id="side" {...register("side")}>
            <option value="unspecified">Unspecified</option>
            <option value="partner_a">{partnerLabels.partnerA}</option>
            <option value="partner_b">{partnerLabels.partnerB}</option>
            <option value="both">{partnerLabels.partnerA} & {partnerLabels.partnerB}</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="rsvp_status">RSVP</Label>
          <Select id="rsvp_status" {...register("rsvp_status")}>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="declined">Declined</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="attendance">Attendance</Label>
          <Select id="attendance" {...register("attendance")}>
            <option value="full_day">Full day</option>
            <option value="evening_only">Evening only</option>
          </Select>
        </div>
      </div>

      <fieldset className="rounded-lg border border-stone-200 p-4">
        <legend className="px-1 text-sm font-medium text-stone-700">Dietary requirements</legend>
        <div className="mt-2 space-y-3">
          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-stone-300 text-rose-600 focus:ring-rose-500"
              {...register("has_dietary_requirements")}
            />
            Has dietary requirements
          </label>
          {hasDietaryRequirements && (
            <div>
              <Label htmlFor="dietary_requirements">Details</Label>
              <Textarea
                id="dietary_requirements"
                rows={2}
                placeholder="e.g. Vegetarian, nut allergy, gluten-free…"
                {...register("dietary_requirements", {
                  validate: (value, formValues) =>
                    !formValues.has_dietary_requirements ||
                    value.trim().length > 0 ||
                    "Please describe the dietary requirements",
                })}
              />
              <FieldError message={errors.dietary_requirements?.message} />
            </div>
          )}
        </div>
      </fieldset>

      <fieldset className="rounded-lg border border-stone-200 p-4">
        <legend className="px-1 text-sm font-medium text-stone-700">Address (optional)</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="address_house_number">House number</Label>
            <Input id="address_house_number" {...register("address_house_number")} />
          </div>
          <div>
            <Label htmlFor="address_street">Street</Label>
            <Input id="address_street" {...register("address_street")} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="address_line2">Address line 2</Label>
            <Input id="address_line2" {...register("address_line2")} />
          </div>
          <div>
            <Label htmlFor="address_city">City</Label>
            <Input id="address_city" {...register("address_city")} />
          </div>
          <div>
            <Label htmlFor="address_region">Region</Label>
            <Input id="address_region" {...register("address_region")} />
          </div>
          <div>
            <Label htmlFor="address_postcode">Postcode</Label>
            <Input id="address_postcode" {...register("address_postcode")} />
          </div>
          <div>
            <Label htmlFor="address_country">Country</Label>
            <Input id="address_country" {...register("address_country")} />
          </div>
        </div>
      </fieldset>

      <div className="flex gap-2">
        <Button type="submit" disabled={upsert.isPending}>
          {upsert.isPending ? "Saving…" : guest ? "Update guest" : "Add guest"}
        </Button>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
