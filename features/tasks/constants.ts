import type { TaskStatus } from "@/lib/types";

export const TASK_COLUMNS: Array<{ status: TaskStatus; label: string }> = [
  { status: "todo", label: "To do" },
  { status: "in_progress", label: "In progress" },
  { status: "done", label: "Done" },
];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export const TASK_COLUMN_STYLES: Record<
  TaskStatus,
  {
    column: string;
    columnActive: string;
    headerBorder: string;
    header: string;
    badge: string;
    empty: string;
  }
> = {
  todo: {
    column: "border-blue-200 bg-blue-50",
    columnActive: "border-blue-400 ring-2 ring-blue-100",
    headerBorder: "border-blue-200",
    header: "text-blue-900",
    badge: "bg-blue-100 text-blue-700",
    empty: "text-blue-400",
  },
  in_progress: {
    column: "border-orange-200 bg-orange-50",
    columnActive: "border-orange-400 ring-2 ring-orange-100",
    headerBorder: "border-orange-200",
    header: "text-orange-900",
    badge: "bg-orange-100 text-orange-700",
    empty: "text-orange-400",
  },
  done: {
    column: "border-green-200 bg-green-50",
    columnActive: "border-green-400 ring-2 ring-green-100",
    headerBorder: "border-green-200",
    header: "text-green-900",
    badge: "bg-green-100 text-green-700",
    empty: "text-green-500",
  },
};
