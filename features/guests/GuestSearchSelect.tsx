"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Label from "@/components/ui/Label";
import type { Guest } from "@/lib/types";

function guestMatchesQuery(guest: Guest, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  return (
    guest.name.toLowerCase().includes(normalized) ||
    (guest.email?.toLowerCase().includes(normalized) ?? false) ||
    (guest.group_label?.toLowerCase().includes(normalized) ?? false) ||
    (guest.telephone?.includes(normalized) ?? false)
  );
}

function defaultGuestLabel(guest: Guest): string {
  return guest.group_label ? `${guest.name} (${guest.group_label})` : guest.name;
}

interface GuestSearchSelectProps {
  id: string;
  label?: string;
  guests: Guest[];
  value: string;
  onChange: (guestId: string) => void;
  placeholder?: string;
  emptyOptionLabel?: string;
  disabled?: boolean;
  className?: string;
  formatGuestLabel?: (guest: Guest) => string;
}

export default function GuestSearchSelect({
  id,
  label,
  guests,
  value,
  onChange,
  placeholder = "Search guests…",
  emptyOptionLabel,
  disabled = false,
  className = "",
  formatGuestLabel = defaultGuestLabel,
}: GuestSearchSelectProps) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedGuest = useMemo(
    () => guests.find((guest) => guest.id === value),
    [guests, value],
  );

  const filteredGuests = useMemo(
    () => guests.filter((guest) => guestMatchesQuery(guest, query)),
    [guests, query],
  );

  const inputValue = open ? query : selectedGuest ? formatGuestLabel(selectedGuest) : query;

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const handleSelect = (guestId: string) => {
    onChange(guestId);
    setOpen(false);
    setQuery("");
  };

  const handleInputChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setOpen(true);
    if (value) onChange("");
  };

  const handleFocus = () => {
    setOpen(true);
    setQuery("");
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && <Label htmlFor={id}>{label}</Label>}
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        autoComplete="off"
        disabled={disabled}
        placeholder={placeholder}
        value={inputValue}
        onChange={(event) => handleInputChange(event.target.value)}
        onFocus={handleFocus}
        className={`w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500 disabled:cursor-not-allowed disabled:opacity-50 ${label ? "mt-1" : ""}`}
      />

      {open && !disabled && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-stone-200 bg-white py-1 shadow-lg"
        >
          {emptyOptionLabel && (
            <li>
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => handleSelect("")}
                className="w-full cursor-pointer px-3 py-2 text-left text-sm text-stone-600 hover:bg-stone-50"
              >
                {emptyOptionLabel}
              </button>
            </li>
          )}

          {filteredGuests.length === 0 ? (
            <li className="px-3 py-2 text-sm text-stone-500">No guests found</li>
          ) : (
            filteredGuests.map((guest) => (
              <li key={guest.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={value === guest.id}
                  onClick={() => handleSelect(guest.id)}
                  className={`w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-stone-50 ${
                    value === guest.id ? "bg-rose-50 font-medium text-rose-900" : "text-stone-900"
                  }`}
                >
                  {formatGuestLabel(guest)}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
