"use client";

import Modal, { ModalActions } from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import {
  formatGuestAddress,
  formatGuestAttendance,
  formatGuestSide,
  formatRsvpStatus,
  getPartnerLabels,
  guestNeedsAddressWarning,
} from "@/lib/helpers";
import type { Guest } from "@/lib/types";
import { usePlan } from "@/features/plan/queries";
import GuestMissingAddressFlag from "./GuestMissingAddressFlag";

interface GuestDetailModalProps {
  guest: Guest | null;
  onClose: () => void;
  onEdit: (guest: Guest) => void;
}

function DetailItem({ label, value }: { label: string; value?: string | null }) {
  const display = value?.trim();
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className="mt-1 text-sm text-stone-900">{display || "—"}</dd>
    </div>
  );
}

export default function GuestDetailModal({ guest, onClose, onEdit }: GuestDetailModalProps) {
  const { data: plan } = usePlan();
  const partnerLabels = getPartnerLabels(plan ?? undefined);

  if (!guest) return null;

  const address = formatGuestAddress(guest);

  return (
    <Modal
      open={!!guest}
      title={guest.name}
      onClose={onClose}
      footer={
        <ModalActions onClose={onClose}>
          <Button
            type="button"
            onClick={() => {
              onEdit(guest);
              onClose();
            }}
          >
            Edit guest
          </Button>
        </ModalActions>
      }
    >
      <dl className="grid gap-4 sm:grid-cols-2">
        <DetailItem label="Email" value={guest.email} />
        <DetailItem label="Telephone" value={guest.telephone} />
        <DetailItem label="Group" value={guest.group_label} />
        <DetailItem label="Side" value={formatGuestSide(guest.side, partnerLabels)} />
        <DetailItem label="RSVP" value={formatRsvpStatus(guest.rsvp_status)} />
        <DetailItem label="Attendance" value={formatGuestAttendance(guest.attendance)} />
        <div className="sm:col-span-2">
          <DetailItem
            label="Dietary requirements"
            value={
              guest.has_dietary_requirements
                ? guest.dietary_requirements || "Yes (no details provided)"
                : "None"
            }
          />
        </div>
        <div className="sm:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Address</dt>
            <GuestMissingAddressFlag guest={guest} />
          </div>
          <dd
            className={`mt-1 whitespace-pre-line text-sm ${
              guestNeedsAddressWarning(guest) ? "text-amber-900" : "text-stone-900"
            }`}
          >
            {address || "—"}
          </dd>
          {guestNeedsAddressWarning(guest) && (
            <p className="mt-2 text-sm text-amber-800">
              Full-day guests need an address for invitations and correspondence.
            </p>
          )}
        </div>
      </dl>
    </Modal>
  );
}
