"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import {
  useAddDecorationImage,
  useAddDecorationItem,
  useDecorationItems,
  useDeleteDecorationImage,
  useDeleteDecorationItem,
  useUpdateDecorationItem,
} from "@/features/decorations/queries";
import { compressImageToDataUrl, renderSimpleMarkdown } from "@/lib/decorationHelpers";
import type { DecorationImage, DecorationItem } from "@/lib/types";

interface DecorationsPlannerProps {
  planId: string;
}

const MAX_DEPTH = 5;

function buildChildrenMap(items: DecorationItem[]): Map<string | null, DecorationItem[]> {
  const map = new Map<string | null, DecorationItem[]>();
  for (const item of items) {
    const key = item.parent_id ?? null;
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
  }
  return map;
}

interface DecorationItemRowProps {
  item: DecorationItem;
  planId: string;
  depth: number;
  childrenMap: Map<string | null, DecorationItem[]>;
  imagesByItem: Map<string, DecorationImage[]>;
  expandedIds: Set<string>;
  detailId: string | null;
  onToggleExpand: (id: string) => void;
  onToggleDetail: (id: string) => void;
}

function DecorationItemRow({
  item,
  planId,
  depth,
  childrenMap,
  imagesByItem,
  expandedIds,
  detailId,
  onToggleExpand,
  onToggleDetail,
}: DecorationItemRowProps) {
  const updateItem = useUpdateDecorationItem();
  const addItem = useAddDecorationItem();
  const deleteItem = useDeleteDecorationItem();
  const addImage = useAddDecorationImage();
  const deleteImage = useDeleteDecorationImage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [notesDraft, setNotesDraft] = useState(item.notes_md);
  const [titleDraft, setTitleDraft] = useState(item.title);
  const [notesMode, setNotesMode] = useState<"write" | "preview">("write");
  const [imageError, setImageError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setTitleDraft(item.title);
  }, [item.title]);

  useEffect(() => {
    if (detailId === item.id) {
      setNotesDraft(item.notes_md);
    }
  }, [detailId, item.id, item.notes_md]);

  const children = childrenMap.get(item.id) ?? [];
  const images = imagesByItem.get(item.id) ?? [];
  const hasChildren = children.length > 0;
  const expanded = expandedIds.has(item.id);
  const detailOpen = detailId === item.id;
  const canNest = depth < MAX_DEPTH - 1;

  const saveTitle = () => {
    const trimmed = titleDraft.trim() || "Untitled";
    if (trimmed === item.title) return;
    updateItem.mutate({ planId, id: item.id, data: { title: trimmed } });
  };

  const saveNotes = () => {
    if (notesDraft === item.notes_md) return;
    updateItem.mutate({ planId, id: item.id, data: { notes_md: notesDraft } });
  };

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    setImageError(null);
    setUploading(true);
    try {
      for (const file of Array.from(fileList)) {
        const dataUrl = await compressImageToDataUrl(file);
        await addImage.mutateAsync({ planId, itemId: item.id, data_url: dataUrl });
      }
    } catch (err) {
      setImageError(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <li className="list-none">
      <div
        className="rounded-lg border border-stone-200 bg-white"
        style={{ marginLeft: depth * 16 }}
      >
        <div className="flex items-center gap-2 px-3 py-2">
          {hasChildren ? (
            <button
              type="button"
              className="cursor-pointer rounded px-1 text-xs text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              aria-expanded={expanded}
              onClick={() => onToggleExpand(item.id)}
            >
              {expanded ? "▼" : "▶"}
            </button>
          ) : (
            <span className="w-5" aria-hidden="true" />
          )}

          <input
            type="checkbox"
            checked={item.done}
            className="cursor-pointer"
            aria-label={`Mark ${item.title} done`}
            onChange={(event) =>
              updateItem.mutate({ planId, id: item.id, data: { done: event.target.checked } })
            }
          />

          <Input
            value={titleDraft}
            className={`min-w-0 flex-1 border-transparent bg-transparent px-1 py-1 shadow-none focus:border-stone-300 focus:bg-white ${
              item.done ? "text-stone-400 line-through" : ""
            }`}
            onChange={(event) => setTitleDraft(event.target.value)}
            onBlur={saveTitle}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                (event.target as HTMLInputElement).blur();
              }
            }}
          />

          {(item.notes_md.trim() || images.length > 0) && (
            <span className="hidden text-xs text-stone-400 sm:inline">
              {item.notes_md.trim() ? "notes" : ""}
              {item.notes_md.trim() && images.length > 0 ? " · " : ""}
              {images.length > 0 ? `${images.length} photo${images.length === 1 ? "" : "s"}` : ""}
            </span>
          )}

          <Button
            type="button"
            variant="ghost"
            className="!px-2 !py-1 text-xs"
            onClick={() => {
              setNotesDraft(item.notes_md);
              onToggleDetail(item.id);
            }}
          >
            {detailOpen ? "Hide" : "Notes & photos"}
          </Button>

          {canNest && (
            <Button
              type="button"
              variant="ghost"
              className="!px-2 !py-1 text-xs"
              onClick={() => {
                addItem.mutate({ planId, title: "New sub-item", parent_id: item.id });
                if (!expanded) onToggleExpand(item.id);
              }}
            >
              + Sub
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            className="!px-2 !py-1 text-xs text-rose-700"
            onClick={() => {
              const label = item.title || "this item";
              if (
                window.confirm(
                  `Delete “${label}”${hasChildren ? " and all sub-items" : ""}? Photos on them will be removed too.`,
                )
              ) {
                deleteItem.mutate({ planId, id: item.id });
              }
            }}
          >
            Delete
          </Button>
        </div>

        {detailOpen && (
          <div className="space-y-4 border-t border-stone-100 px-3 py-3">
            <div>
              <div className="mb-2 flex gap-2">
                <button
                  type="button"
                  className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium ${
                    notesMode === "write"
                      ? "bg-rose-100 text-rose-800"
                      : "bg-stone-100 text-stone-600"
                  }`}
                  onClick={() => setNotesMode("write")}
                >
                  Write
                </button>
                <button
                  type="button"
                  className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium ${
                    notesMode === "preview"
                      ? "bg-rose-100 text-rose-800"
                      : "bg-stone-100 text-stone-600"
                  }`}
                  onClick={() => {
                    saveNotes();
                    setNotesMode("preview");
                  }}
                >
                  Preview
                </button>
              </div>

              {notesMode === "write" ? (
                <>
                  <Textarea
                    rows={6}
                    value={notesDraft}
                    onChange={(event) => setNotesDraft(event.target.value)}
                    onBlur={saveNotes}
                    placeholder={
                      "Markdown notes…\n\n## Flowers\n- White roses\n- Greenery\n\n**Supplier:** …"
                    }
                  />
                  <p className="mt-1 text-xs text-stone-400">
                    Supports headings, lists, **bold**, *italic*, `code`, and [links](https://…).
                  </p>
                </>
              ) : (
                <div className="min-h-[8rem] rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm">
                  {renderSimpleMarkdown(notesDraft || item.notes_md)}
                </div>
              )}
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-stone-900">Photos</h4>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(event) => void handleUpload(event.target.files)}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    className="!px-3 !py-1.5 text-xs"
                    disabled={uploading || addImage.isPending}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploading ? "Uploading…" : "Add photos"}
                  </Button>
                </div>
              </div>
              {imageError && <p className="mb-2 text-sm text-rose-600">{imageError}</p>}
              {images.length === 0 ? (
                <p className="text-sm text-stone-400">No photos yet.</p>
              ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {images.map((image) => (
                    <li key={image.id} className="overflow-hidden rounded-lg border border-stone-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image.data_url}
                        alt={image.caption || item.title}
                        className="aspect-square w-full object-cover"
                      />
                      <div className="flex justify-end p-1">
                        <button
                          type="button"
                          className="cursor-pointer px-2 py-1 text-xs text-rose-700 hover:underline"
                          onClick={() => {
                            if (window.confirm("Remove this photo?")) {
                              deleteImage.mutate({ planId, id: image.id });
                            }
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {hasChildren && expanded && (
        <ul className="mt-2 space-y-2">
          {children.map((child) => (
            <DecorationItemRow
              key={child.id}
              item={child}
              planId={planId}
              depth={depth + 1}
              childrenMap={childrenMap}
              imagesByItem={imagesByItem}
              expandedIds={expandedIds}
              detailId={detailId}
              onToggleExpand={onToggleExpand}
              onToggleDetail={onToggleDetail}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function DecorationsPlanner({ planId }: DecorationsPlannerProps) {
  const { data, isLoading } = useDecorationItems(planId);
  const addItem = useAddDecorationItem();
  const [newTitle, setNewTitle] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [detailId, setDetailId] = useState<string | null>(null);

  const items = data?.items ?? [];
  const images = data?.images ?? [];

  const childrenMap = useMemo(() => buildChildrenMap(items), [items]);
  const imagesByItem = useMemo(() => {
    const map = new Map<string, DecorationImage[]>();
    for (const image of images) {
      const list = map.get(image.item_id) ?? [];
      list.push(image);
      map.set(image.item_id, list);
    }
    return map;
  }, [images]);

  const roots = childrenMap.get(null) ?? [];

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleDetail = (id: string) => {
    setDetailId((current) => (current === id ? null : id));
  };

  const handleAddRoot = async () => {
    const title = newTitle.trim() || "New item";
    const created = await addItem.mutateAsync({ planId, title, parent_id: null });
    setNewTitle("");
    setDetailId(created.id);
  };

  if (isLoading) {
    return <p className="text-stone-500">Loading decorations…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
        <h2 className="font-medium text-stone-900">Add to list</h2>
        <p className="mt-1 text-sm text-stone-500">
          Build nested checklists for florals, tablescapes, signage, and more. Open an item for
          markdown notes and reference photos.
        </p>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void handleAddRoot();
          }}
        >
          <Input
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="e.g. Ceremony arch"
            className="min-w-[12rem] flex-1"
          />
          <Button type="submit" disabled={addItem.isPending}>
            Add item
          </Button>
        </form>
      </div>

      {roots.length === 0 ? (
        <EmptyState
          title="No decorations yet"
          description="Start a nested list — add sub-items with + Sub, then attach notes and photos."
          action={
            <Button type="button" onClick={() => void handleAddRoot()} disabled={addItem.isPending}>
              Add first item
            </Button>
          }
        />
      ) : (
        <ul className="space-y-2">
          {roots.map((item) => (
            <DecorationItemRow
              key={item.id}
              item={item}
              planId={planId}
              depth={0}
              childrenMap={childrenMap}
              imagesByItem={imagesByItem}
              expandedIds={expandedIds}
              detailId={detailId}
              onToggleExpand={toggleExpand}
              onToggleDetail={toggleDetail}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
