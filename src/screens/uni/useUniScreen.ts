import { useState } from "react";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { useUniCourses, useUniEvents, useUniFeeds, useUniLinks } from "../../hooks/useUni";
import { useUniActions } from "../../hooks/useUniActions";
import { UniCourse } from "../../types";
import { addDays } from "../../utils/todoDates";
import { groupLinks, startOfWeek } from "../../utils/uni";
import { isUniDeadline } from "../../utils/uniDeadlines";

/** Everything Uni knows apart from its layout: the week, the courses, the submissions and what its sheets show. */
export function useUniScreen() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  // `null` = closed, `{ course: null }` = ask for the course first.
  const [creating, setCreating] = useState<{ course: UniCourse | null } | null>(null);
  const [addingCourse, setAddingCourse] = useState(false);
  const [editingTodo, setEditingTodo] = useState<string | null>(null);
  const [editingExam, setEditingExam] = useState<UniCourse | null>(null);
  const [addingExam, setAddingExam] = useState(false);
  const feeds = useUniFeeds();
  const courses = useUniCourses();
  const events = useUniEvents(weekStart);
  const links = useUniLinks();
  const todos = useTodos();
  const todoActions = useTodoActions();
  const { syncNow, updateCourse, updateEvent } = useUniActions();

  const active = (courses.data ?? []).filter((course) => !course.archived);
  const byId = new Map((courses.data ?? []).map((course) => [course.id, course]));
  const deadlines = (todos.data ?? []).filter(isUniDeadline);
  const open = links.data ? groupLinks(links.data).open.length : 0;
  const failedQuery = [feeds, courses].find((query) => query.isError);
  const refresh = () => Promise.all([feeds.refetch(), courses.refetch(), events.refetch(), links.refetch(), todos.refetch()]);
  const shiftWeek = (weeks: number) => setWeekStart((current) => addDays(current, weeks * 7));

  return {
    active,
    addingCourse,
    addingExam,
    byId,
    courses,
    creating,
    deadlines,
    editingExam,
    editingTodo,
    events,
    failedQuery,
    feeds,
    open,
    refresh,
    setAddingCourse,
    setAddingExam,
    setCreating,
    setEditingExam,
    setEditingTodo,
    setWeekStart,
    shiftWeek,
    syncNow,
    todoActions,
    updateCourse,
    updateEvent,
    weekStart
  };
}

export type UniScreenState = ReturnType<typeof useUniScreen>;
