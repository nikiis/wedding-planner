"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import { useGuests } from "@/features/guests/queries";
import {
  useAddBridesmaid,
  useBridesmaids,
  useRemoveBridesmaid,
  useUpdateBridesmaid,
} from "@/features/bridesmaids/queries";
import { formatRsvpStatus } from "@/lib/helpers";
import GuestSearchSelect from "@/features/guests/GuestSearchSelect";

interface BridesmaidListProps {
  planId: string;
}

export default function BridesmaidList({ planId }: BridesmaidListProps) {
  const { data: guests = [], isLoading: guestsLoading } = useGuests(planId);
  const { data: bridesmaids = [], isLoading: bridesmaidsLoading } = useBridesmaids(planId);
  const addBridesmaid = useAddBridesmaid();
  const updateBridesmaid = useUpdateBridesmaid();
  const removeBridesmaid = useRemoveBridesmaid();

  const [selectedGuestId, setSelectedGuestId] = useState("");
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const assignedGuestIds = useMemo(() => new Set(bridesmaids.map((item) => item.guest_id)), [bridesmaids]);

  const availableGuests = useMemo(
    () => guests.filter((guest) => !assignedGuestIds.has(guest.id)),
    [assignedGuestIds, guests],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return bridesmaids;

    return bridesmaids.filter((item) => {
      const guest = item.guest;
      return (
        guest.name.toLowerCase().includes(query) ||
        item.role?.toLowerCase().includes(query) ||
        guest.email?.toLowerCase().includes(query) ||
        guest.group_label?.toLowerCase().includes(query)
      );
    });
  }, [bridesmaids, search]);

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!selectedGuestId) {
      setFormError("Choose a guest to add.");
      return;
    }

    try {
      await addBridesmaid.mutateAsync({
        planId,
        guest_id: selectedGuestId,
        role: role.trim() || undefined,
      });
      setSelectedGuestId("");
      setRole("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not add bridesmaid.");
    }
  };

  const handleRemove = async (name: string, id: string) => {
    if (!confirm(`Remove ${name} from the bridesmaid list?`)) return;
    await removeBridesmaid.mutateAsync({ planId, id });
  };

  if (guestsLoading || bridesmaidsLoading) {
    return <p className="text-stone-500">Loading bridesmaids…</p>;
  }

  if (guests.length === 0) {
    return (
      <EmptyState
        title="Add guests first"
        description="Bridesmaids are picked from your guest list. Add guests there, then come back to build your bridesmaid party."
        action={
          <Link href="/guests">
            <Button>Go to guest list</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="rounded-lg border border-stone-200 bg-stone-50 p-4">
        <h3 className="font-medium text-stone-900">Add from guest list</h3>
        <p className="mt-1 text-sm text-stone-500">Choose someone already on your guest list.</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_180px_auto]">
          <div>
            <GuestSearchSelect
              id="bridesmaid-guest"
              label="Guest"
              guests={availableGuests}
              value={selectedGuestId}
              onChange={setSelectedGuestId}
              placeholder="Search guests…"
              disabled={availableGuests.length === 0}
            />
            {availableGuests.length === 0 && (
              <p className="mt-2 text-sm text-stone-500">Everyone on your guest list is already here.</p>
            )}
          </div>
          <div>
            <Label htmlFor="bridesmaid-role">Role (optional)</Label>
            <Input
              id="bridesmaid-role"
              placeholder="Maid of honour"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              className="mt-1"
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={addBridesmaid.isPending || availableGuests.length === 0}>
              Add bridesmaid
            </Button>
          </div>
        </div>
        <FieldError message={formError ?? undefined} />
      </form>

      <div>
        <Label htmlFor="bridesmaid-search">Search</Label>
        <Input
          id="bridesmaid-search"
          placeholder="Name, role, email, group…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="mt-1"
        />
      </div>

      {bridesmaids.length === 0 ? (
        <EmptyState
          title="No bridesmaids yet"
          description="Pick your first bridesmaid from the guest list above."
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matches" description="Try a different search." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">RSVP</th>
                <th className="px-4 py-3 font-medium">Notes</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium text-stone-900">{item.guest.name}</td>
                  <td className="px-4 py-3">
                    <Input
                      key={`${item.id}-role-${item.role ?? ""}`}
                      defaultValue={item.role ?? ""}
                      placeholder="Bridesmaid"
                      onBlur={(event) => {
                        const value = event.target.value.trim();
                        if (value !== (item.role ?? "")) {
                          updateBridesmaid.mutate({ planId, id: item.id, data: { role: value } });
                        }
                      }}
                    />
                  </td>
                  <td className="px-4 py-3 text-stone-600">
                    <div>{item.guest.email || "—"}</div>
                    <div className="text-stone-400">{item.guest.telephone || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-stone-600">{formatRsvpStatus(item.guest.rsvp_status)}</td>
                  <td className="px-4 py-3">
                    <Input
                      key={`${item.id}-notes-${item.notes ?? ""}`}
                      defaultValue={item.notes ?? ""}
                      placeholder="Notes"
                      onBlur={(event) => {
                        const value = event.target.value.trim();
                        if (value !== (item.notes ?? "")) {
                          updateBridesmaid.mutate({ planId, id: item.id, data: { notes: value } });
                        }
                      }}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button type="button" variant="ghost" onClick={() => handleRemove(item.guest.name, item.id)}>
                      Remove
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-sm text-stone-500">
        {bridesmaids.length} bridesmaid{bridesmaids.length === 1 ? "" : "s"}
        {availableGuests.length > 0 && ` · ${availableGuests.length} guest${availableGuests.length === 1 ? "" : "s"} available to add`}
      </p>
    </div>
  );
}
