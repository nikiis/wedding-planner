import type { MenuCourse } from "./types";

export const MENU_COURSES: Array<{ value: MenuCourse; label: string }> = [
  { value: "canapes", label: "Canapés & welcome" },
  { value: "starter", label: "Starter" },
  { value: "main", label: "Main course" },
  { value: "side", label: "Sides" },
  { value: "dessert", label: "Dessert" },
  { value: "evening", label: "Evening food" },
  { value: "other", label: "Other" },
];

export function getMenuCourseLabel(course: MenuCourse): string {
  return MENU_COURSES.find((item) => item.value === course)?.label ?? course;
}

export function groupMenuItemsByCourse<T extends { course: MenuCourse; sort_order: number }>(
  items: T[],
): Array<{ course: MenuCourse; label: string; items: T[] }> {
  return MENU_COURSES.map(({ value, label }) => ({
    course: value,
    label,
    items: items
      .filter((item) => item.course === value)
      .sort((a, b) => a.sort_order - b.sort_order),
  })).filter((group) => group.items.length > 0);
}
