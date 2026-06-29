"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import FieldError from "@/components/ui/FieldError";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import {
  useAddMenuItem,
  useDeleteMenuItem,
  useMenu,
  useUpdateMenuItem,
  useUpdateMenuNotes,
} from "@/features/menu/queries";
import { useGuests } from "@/features/guests/queries";
import { groupMenuItemsByCourse, MENU_COURSES } from "@/lib/cateringConstants";
import type { MenuCourse } from "@/lib/types";
import DietaryOverview from "./DietaryOverview";

interface MenuPlannerProps {
  planId: string;
}

export default function MenuPlanner({ planId }: MenuPlannerProps) {
  const { data, isLoading } = useMenu(planId);
  const { data: guests = [] } = useGuests(planId);
  const updateNotes = useUpdateMenuNotes();
  const addItem = useAddMenuItem();
  const updateItem = useUpdateMenuItem();
  const deleteItem = useDeleteMenuItem();

  const [notes, setNotes] = useState("");
  const [notesInitialized, setNotesInitialized] = useState(false);
  const [course, setCourse] = useState<MenuCourse>("starter");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const items = data?.items ?? [];
  const grouped = groupMenuItemsByCourse(items);

  useEffect(() => {
    if (data && !notesInitialized) {
      setNotes(data.menu?.notes ?? "");
      setNotesInitialized(true);
    }
  }, [data, notesInitialized]);

  const handleSaveNotes = async () => {
    const trimmed = notes.trim();
    if (trimmed === (data?.menu?.notes ?? "")) return;
    await updateNotes.mutateAsync({ planId, notes: trimmed });
  };

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Enter a dish name.");
      return;
    }

    try {
      await addItem.mutateAsync({
        planId,
        course,
        name: trimmedName,
        description: description.trim() || undefined,
      });
      setName("");
      setDescription("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not add dish.");
    }
  };

  const handleDelete = async (dishName: string, id: string) => {
    if (!confirm(`Remove "${dishName}" from the menu?`)) return;
    await deleteItem.mutateAsync({ planId, id });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <DietaryOverview guests={guests} />
        <p className="text-stone-500">Loading menu…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DietaryOverview guests={guests} />

      <div className="rounded-lg border border-stone-200 bg-stone-50 p-4">
        <Label htmlFor="menu-notes">Catering notes</Label>
        <p className="mt-1 text-sm text-stone-500">
          Service times, dietary arrangements, or anything to share with your caterer.
        </p>
        <Textarea
          id="menu-notes"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          onBlur={handleSaveNotes}
          placeholder="Buffet served at 7pm. Vegetarian and gluten-free options required."
          className="mt-2"
        />
      </div>

      <form onSubmit={handleAdd} className="rounded-lg border border-stone-200 bg-stone-50 p-4">
        <h3 className="font-medium text-stone-900">Add a dish</h3>
        <p className="mt-1 text-sm text-stone-500">Build your menu course by course.</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="menu-course">Course</Label>
            <Select
              id="menu-course"
              value={course}
              onChange={(event) => setCourse(event.target.value as MenuCourse)}
              className="mt-1"
            >
              {MENU_COURSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="menu-name">Dish name</Label>
            <Input
              id="menu-name"
              placeholder="Roast lamb with rosemary"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1"
            />
          </div>
        </div>
        <div className="mt-4">
          <Label htmlFor="menu-description">Description (optional)</Label>
          <Input
            id="menu-description"
            placeholder="Served with seasonal vegetables and red wine jus"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="mt-1"
          />
        </div>
        <div className="mt-4">
          <Button type="submit" disabled={addItem.isPending}>
            Add dish
          </Button>
        </div>
        <FieldError message={formError ?? undefined} />
      </form>

      {items.length === 0 ? (
        <EmptyState
          title="No dishes yet"
          description="Add your first dish above to start building the catering menu."
        />
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <section key={group.course}>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">{group.label}</h3>
              <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200 bg-white">
                {group.items.map((item) => (
                  <li key={item.id} className="p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1 space-y-2">
                        <Input
                          key={`${item.id}-name-${item.name}`}
                          defaultValue={item.name}
                          onBlur={(event) => {
                            const value = event.target.value.trim();
                            if (value && value !== item.name) {
                              updateItem.mutate({ planId, id: item.id, data: { name: value } });
                            }
                          }}
                          className="font-medium"
                        />
                        <Input
                          key={`${item.id}-desc-${item.description ?? ""}`}
                          defaultValue={item.description ?? ""}
                          placeholder="Description (optional)"
                          onBlur={(event) => {
                            const value = event.target.value.trim();
                            if (value !== (item.description ?? "")) {
                              updateItem.mutate({ planId, id: item.id, data: { description: value } });
                            }
                          }}
                        />
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Select
                          value={item.course}
                          onChange={(event) =>
                            updateItem.mutate({
                              planId,
                              id: item.id,
                              data: { course: event.target.value as MenuCourse },
                            })
                          }
                          className="w-44"
                        >
                          {MENU_COURSES.map((courseOption) => (
                            <option key={courseOption.value} value={courseOption.value}>
                              {courseOption.label}
                            </option>
                          ))}
                        </Select>
                        <Button type="button" variant="ghost" onClick={() => handleDelete(item.name, item.id)}>
                          Remove
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <p className="text-sm text-stone-500">
        {items.length} dish{items.length === 1 ? "" : "es"} across {grouped.length} course
        {grouped.length === 1 ? "" : "s"}
      </p>
    </div>
  );
}
