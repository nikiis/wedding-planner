import type { Guest } from "@/lib/types";
import { guestNeedsAddressWarning } from "@/lib/helpers";

interface GuestMissingAddressFlagProps {
  guest: Guest;
  className?: string;
}

export default function GuestMissingAddressFlag({ guest, className = "" }: GuestMissingAddressFlagProps) {
  if (!guestNeedsAddressWarning(guest)) return null;

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 ${className}`}
      title="Full-day guest with no address on file"
    >
      No address
    </span>
  );
}
