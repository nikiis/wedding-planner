"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Button from "@/components/ui/Button";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import { useUpdateVenue, useVenue } from "@/features/venue/queries";

interface VenueFormValues {
  name: string;
  address: string;
  postcode: string;
}

interface VenueFormProps {
  planId: string;
  onSaved?: () => void;
  showSubmit?: boolean;
  formId?: string;
}

export default function VenueForm({ planId, onSaved, showSubmit = true, formId }: VenueFormProps) {
  const { data: existing, isSuccess } = useVenue(planId);
  const updateVenue = useUpdateVenue();
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<VenueFormValues>({
    defaultValues: { name: "", address: "", postcode: "" },
  });

  useEffect(() => {
    if (!isSuccess || initialized) return;

    reset({
      name: existing?.name ?? "",
      address: existing?.address ?? "",
      postcode: existing?.postcode ?? "",
    });
    setInitialized(true);
  }, [existing, initialized, isSuccess, reset]);

  const onSubmit = async (values: VenueFormValues) => {
    setFormError(null);
    setSaved(false);

    try {
      await updateVenue.mutateAsync({
        planId,
        data: {
          name: values.name,
          address: values.address,
          postcode: values.postcode,
        },
      });
      setSaved(true);
      onSaved?.();
    } catch (error) {
      console.error(error);
      setFormError("Could not save venue details. Please try again.");
    }
  };

  const onInvalid = () => {
    setSaved(false);
    setFormError("Please fill in the venue name, address, and postcode.");
  };

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-4">
      {formError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
      )}
      {saved && (
        <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Venue details saved.
        </p>
      )}
      <div>
        <Label htmlFor="name">Venue name</Label>
        <Input id="name" placeholder="The Old Barn" {...register("name", { required: "Venue name is required" })} />
        <FieldError message={errors.name?.message} />
      </div>
      <div>
        <Label htmlFor="address">Address</Label>
        <Input
          id="address"
          placeholder="123 Country Lane, Somerset"
          {...register("address", { required: "Address is required" })}
        />
        <FieldError message={errors.address?.message} />
      </div>
      <div>
        <Label htmlFor="postcode">Postcode</Label>
        <Input id="postcode" placeholder="BA1 2AB" {...register("postcode", { required: "Postcode is required" })} />
        <FieldError message={errors.postcode?.message} />
      </div>
      {showSubmit && (
        <Button type="submit" disabled={updateVenue.isPending || !isSuccess}>
          {updateVenue.isPending ? "Saving…" : "Save"}
        </Button>
      )}
    </form>
  );
}
