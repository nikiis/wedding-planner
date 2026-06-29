"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Textarea from "@/components/ui/Textarea";
import {
  useAddItineraryEvent,
  useDeleteItineraryEvent,
  useItineraryEvents,
  useUpdateItineraryEvent,
} from "@/features/itinerary/queries";
import {
  formatItineraryTimeRange,
  isValidItineraryTimeRange,
} from "@/lib/itineraryHelpers";
import type { ItineraryEvent } from "@/lib/types";

interface ItineraryPlannerProps {
  planId: string;
}

interface ItineraryEventItemProps {
  item: ItineraryEvent;
  planId: string;
  expanded: boolean;
  onToggle: () => void;
  onDelete: (title: string, id: string) => void;
  onUpdate: ReturnType<typeof useUpdateItineraryEvent>["mutate"];
}

function ItineraryEventItem({
  item,
  planId,
  expanded,
  onToggle,
  onDelete,
  onUpdate,
}: ItineraryEventItemProps) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="relative flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left hover:bg-stone-50"
      >
        <span
          className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-rose-500"
          style={{ left: "calc(-1.5rem - 1px)" }}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-sm font-medium text-rose-700">
            {formatItineraryTimeRange(item.start_time, item.end_time)}
          </p>
          <p className="truncate font-medium text-stone-900">{item.title}</p>
        </div>
        <span className="shrink-0 text-xs text-stone-400" aria-hidden="true">
          {expanded ? "▲" : "▼"}
        </span>
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-stone-100 px-4 py-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <Label htmlFor={`start-${item.id}`}>Start</Label>
                <Input
                  id={`start-${item.id}`}
                  type="time"
                  defaultValue={item.start_time}
                  onBlur={(event) => {
                    const value = event.target.value;
                    if (!value || value === item.start_time) return;
                    if (!isValidItineraryTimeRange(value, item.end_time)) return;
                    onUpdate({ planId, id: item.id, data: { start_time: value } });
                  }}
                  className="mt-1 w-32"
                />
              </div>
              <span className="pb-2 text-sm text-stone-400">–</span>
              <div>
                <Label htmlFor={`end-${item.id}`}>End (optional)</Label>
                <Input
                  id={`end-${item.id}`}
                  type="time"
                  defaultValue={item.end_time ?? ""}
                  onBlur={(event) => {
                    const value = event.target.value;
                    const current = item.end_time ?? "";
                    if (value === current) return;
                    if (!value) {
                      onUpdate({ planId, id: item.id, data: { end_time: "" } });
                      return;
                    }
                    if (!isValidItineraryTimeRange(item.start_time, value)) return;
                    onUpdate({ planId, id: item.id, data: { end_time: value } });
                  }}
                  className="mt-1 w-32"
                />
              </div>
            </div>
            <Button type="button" variant="ghost" onClick={() => onDelete(item.title, item.id)}>
              Remove
            </Button>
          </div>

          <Input
            key={`${item.id}-title-${item.title}`}
            defaultValue={item.title}
            onBlur={(event) => {
              const value = event.target.value.trim();
              if (value && value !== item.title) {
                onUpdate({ planId, id: item.id, data: { title: value } });
              }
            }}
            className="font-medium"
          />

          <Textarea
            key={`${item.id}-notes-${item.notes ?? ""}`}
            defaultValue={item.notes ?? ""}
            placeholder="Notes (optional)"
            rows={2}
            onBlur={(event) => {
              const value = event.target.value.trim();
              if (value !== (item.notes ?? "")) {
                onUpdate({ planId, id: item.id, data: { notes: value } });
              }
            }}
          />
        </div>
      )}
    </div>
  );
}

export default function ItineraryPlanner({ planId }: ItineraryPlannerProps) {
  const { data: events = [], isLoading } = useItineraryEvents(planId);
  const addEvent = useAddItineraryEvent();
  const updateEvent = useUpdateItineraryEvent();
  const deleteEvent = useDeleteItineraryEvent();

  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpanded = (id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError("Enter an event name.");
      return;
    }
    if (!startTime) {
      setFormError("Start time is required.");
      return;
    }
    if (endTime && !isValidItineraryTimeRange(startTime, endTime)) {
      setFormError("End time must be after start time.");
      return;
    }

    try {
      const created = await addEvent.mutateAsync({
        planId,
        title: trimmedTitle,
        start_time: startTime,
        end_time: endTime || undefined,
        notes: notes.trim() || undefined,
      });
      setExpandedIds((current) => new Set(current).add(created.id));
      setTitle("");
      setStartTime("");
      setEndTime("");
      setNotes("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not add event.");
    }
  };

  const handleDelete = async (eventTitle: string, id: string) => {
    if (!confirm(`Remove "${eventTitle}" from the itinerary?`)) return;
    await deleteEvent.mutateAsync({ planId, id });
    setExpandedIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  };

  if (isLoading) {
    return <p className="text-stone-500">Loading itinerary…</p>;
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="rounded-lg border border-stone-200 bg-stone-50 p-4">
        <h3 className="font-medium text-stone-900">Add event</h3>
        <p className="mt-1 text-sm text-stone-500">Build your day-of schedule with timings and notes.</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="itinerary-start">Start time</Label>
            <Input
              id="itinerary-start"
              type="time"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              className="mt-1"
              required
            />
          </div>
          <div>
            <Label htmlFor="itinerary-end">End time (optional)</Label>
            <Input
              id="itinerary-end"
              type="time"
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
              className="mt-1"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="itinerary-title">Event</Label>
            <Input
              id="itinerary-title"
              placeholder="Ceremony"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="itinerary-notes">Notes (optional)</Label>
            <Textarea
              id="itinerary-notes"
              rows={2}
              placeholder="Processional begins, guests seated by 2pm…"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        <div className="mt-4">
          <Button type="submit" disabled={addEvent.isPending}>
            Add event
          </Button>
        </div>
        <FieldError message={formError ?? undefined} />
      </form>

      {events.length === 0 ? (
        <EmptyState
          title="No events yet"
          description="Add your first event above to start planning the day."
        />
      ) : (
        <ol className="relative space-y-4 border-l-2 border-rose-200 pl-6">
          {events.map((item) => (
            <li key={item.id} className="relative">
              <ItineraryEventItem
                item={item}
                planId={planId}
                expanded={expandedIds.has(item.id)}
                onToggle={() => toggleExpanded(item.id)}
                onDelete={handleDelete}
                onUpdate={updateEvent.mutate}
              />
            </li>
          ))}
        </ol>
      )}

      <p className="text-sm text-stone-500">
        {events.length} event{events.length === 1 ? "" : "s"} scheduled
      </p>
    </div>
  );
}
