"use client";

import { useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import { TASK_COLUMNS, TASK_COLUMN_STYLES } from "@/features/tasks/constants";
import { useCreateTask, useDeleteTask, useMoveTask, useTasks, useUpdateTask } from "@/features/tasks/queries";
import { getTaskAssigneeSuggestions } from "@/lib/helpers";
import type { TaskStatus, WeddingPlan, WeddingTask } from "@/lib/types";

interface TaskBoardProps {
  planId: string;
  plan: WeddingPlan;
}

function TaskCard({
  task,
  planId,
  assigneeSuggestions,
  onDragStart,
}: {
  task: WeddingTask;
  planId: string;
  assigneeSuggestions: string[];
  onDragStart: (taskId: string) => void;
}) {
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const datalistId = `assignees-${task.id}`;

  return (
    <div
      draggable
      onDragStart={() => onDragStart(task.id)}
      className="cursor-grab rounded-lg border border-stone-200 bg-white p-3 shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-stone-900">{task.title}</p>
        <button
          type="button"
          className="shrink-0 text-xs text-stone-400 hover:text-red-600"
          onClick={() => deleteTask.mutate({ planId, id: task.id })}
          aria-label={`Delete ${task.title}`}
        >
          Delete
        </button>
      </div>

      <div className="mt-3">
        <label htmlFor={`assignee-${task.id}`} className="text-xs font-medium text-stone-500">
          Assigned to
        </label>
        <Input
          id={`assignee-${task.id}`}
          list={datalistId}
          placeholder="Unassigned"
          value={task.assignee ?? ""}
          onChange={(event) =>
            updateTask.mutate({
              planId,
              id: task.id,
              data: { assignee: event.target.value },
            })
          }
          className="mt-1"
        />
        <datalist id={datalistId}>
          {assigneeSuggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </div>
    </div>
  );
}

function KanbanColumn({
  status,
  label,
  tasks,
  planId,
  assigneeSuggestions,
  draggedTaskId,
  onDragStart,
  onDrop,
}: {
  status: TaskStatus;
  label: string;
  tasks: WeddingTask[];
  planId: string;
  assigneeSuggestions: string[];
  draggedTaskId: string | null;
  onDragStart: (taskId: string) => void;
  onDrop: (status: TaskStatus) => void;
}) {
  const [isOver, setIsOver] = useState(false);
  const styles = TASK_COLUMN_STYLES[status];

  return (
    <div
      className={`flex min-h-72 flex-col rounded-lg border ${
        isOver ? styles.columnActive : styles.column
      }`}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        onDrop(status);
      }}
    >
      <div className={`border-b px-3 py-3 ${styles.headerBorder}`}>
        <div className="flex items-center justify-between">
          <h3 className={`text-sm font-semibold ${styles.header}`}>{label}</h3>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${styles.badge}`}>
            {tasks.length}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        {tasks.length === 0 ? (
          <p className={`py-8 text-center text-sm ${styles.empty}`}>
            {draggedTaskId ? "Drop here" : "No tasks yet"}
          </p>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              planId={planId}
              assigneeSuggestions={assigneeSuggestions}
              onDragStart={onDragStart}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default function TaskBoard({ planId, plan }: TaskBoardProps) {
  const { data: tasks = [], isLoading } = useTasks(planId);
  const createTask = useCreateTask();
  const moveTask = useMoveTask();
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const assigneeSuggestions = useMemo(() => {
    const fromTasks = tasks.map((task) => task.assignee).filter(Boolean) as string[];
    return [...new Set([...getTaskAssigneeSuggestions(plan), ...fromTasks])];
  }, [plan, tasks]);

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, WeddingTask[]> = {
      todo: [],
      in_progress: [],
      done: [],
    };

    for (const task of tasks) {
      grouped[task.status].push(task);
    }

    for (const status of Object.keys(grouped) as TaskStatus[]) {
      grouped[status].sort((a, b) => a.sort_order - b.sort_order);
    }

    return grouped;
  }, [tasks]);

  const handleAddTask = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    await createTask.mutateAsync({
      planId,
      title: trimmedTitle,
      assignee: assignee.trim() || undefined,
    });

    setTitle("");
    setAssignee("");
  };

  const handleDrop = (status: TaskStatus) => {
    if (!draggedTaskId) return;
    const task = tasks.find((item) => item.id === draggedTaskId);
    if (!task || task.status === status) {
      setDraggedTaskId(null);
      return;
    }

    moveTask.mutate({ planId, id: draggedTaskId, status });
    setDraggedTaskId(null);
  };

  const assigneeListId = `new-task-assignees-${planId}`;

  return (
    <Card>
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-stone-900">Tasks</h2>
        <p className="mt-1 text-sm text-stone-500">Track what needs doing and who is on it.</p>
      </div>

      <form onSubmit={handleAddTask} className="mb-5 grid gap-3 sm:grid-cols-[1fr_180px_auto]">
        <div>
          <Label htmlFor="new-task-title">New task</Label>
          <Input
            id="new-task-title"
            placeholder="Book photographer, send invites…"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="new-task-assignee">Assign to</Label>
          <Input
            id="new-task-assignee"
            list={assigneeListId}
            placeholder="Unassigned"
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
            className="mt-1"
          />
          <datalist id={assigneeListId}>
            {assigneeSuggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={createTask.isPending || !title.trim()}>
            Add task
          </Button>
        </div>
      </form>

      {isLoading ? (
        <p className="text-sm text-stone-500">Loading tasks…</p>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <div className="grid min-w-[768px] grid-cols-3 gap-4">
            {TASK_COLUMNS.map((column) => (
              <KanbanColumn
                key={column.status}
                status={column.status}
                label={column.label}
                tasks={tasksByStatus[column.status]}
                planId={planId}
                assigneeSuggestions={assigneeSuggestions}
                draggedTaskId={draggedTaskId}
                onDragStart={setDraggedTaskId}
                onDrop={handleDrop}
              />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
