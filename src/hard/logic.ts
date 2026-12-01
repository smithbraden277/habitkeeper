import { addDays, parse, today } from "../lib/dates";
import type { HardDay, HardProfile, Task } from "./types";
import { DEFAULT_TASKS, LENGTH } from "./types";

export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
export const dateOfDay = (p: HardProfile, n: number) => addDays(p.start_date, n - 1);
export const taskList = (tasks: Task[] | null | undefined) => (tasks?.length ? tasks : DEFAULT_TASKS);

/**
 * The task ids a day is judged against. Today always uses the person's current list;
 * earlier days keep the list they had when they were logged, so editing the
 * tasks never breaks a streak after the fact.
 */
export function requiredFor(d: HardDay | undefined, date: string, tasks: Task[], t = today()) {
  return date !== t && d?.required?.length ? d.required : tasks.map((x) => x.id);
}

export function progress(d: HardDay | undefined, date: string, tasks: Task[], t = today()) {
  const req = requiredFor(d, date, tasks, t);
  const done = d ? req.filter((id) => d.done.includes(id)).length : 0;
  return { done, total: req.length };
}

export function isComplete(d: HardDay | undefined, date: string, tasks: Task[], t = today()) {
  const { done, total } = progress(d, date, tasks, t);
  return !!d && done === total;
}

export type Phase = "upcoming" | "active" | "missed" | "finished";

export interface RunState {
  phase: Phase;
  /** Which day of the challenge today is (1-75; can run past 75 or below 1). */
  dayNum: number;
  /** Days fully completed in a row from Day 1. */
  completed: number;
  /** The first day that was missed, if the run is broken. */
  missedDay: number | null;
  startsIn: number;
}

/**
 * Where someone stands in their current attempt. Today and yesterday can still be
 * logged, so a day only counts as missed once it is two or more days old.
 */
export function runState(p: HardProfile, days: Map<string, HardDay>, tasks: Task[], t = today()): RunState {
  const dayNum = daysBetween(p.start_date, t) + 1;
  if (dayNum < 1) return { phase: "upcoming", dayNum, completed: 0, missedDay: null, startsIn: 1 - dayNum };
  const yesterday = addDays(t, -1);
  let completed = 0;
  let streakOpen = true;
  let missedDay: number | null = null;
  for (let n = 1; n <= Math.min(dayNum, LENGTH); n++) {
    const d = dateOfDay(p, n);
    if (isComplete(days.get(d), d, tasks, t)) {
      if (streakOpen) completed++;
    } else {
      streakOpen = false;
      if (d < yesterday && missedDay === null) missedDay = n;
    }
  }
  const phase: Phase = completed >= LENGTH ? "finished" : missedDay ? "missed" : "active";
  return { phase, dayNum, completed, missedDay, startsIn: 0 };
}

export function daysFor(all: HardDay[], uid: string) {
  return new Map(all.filter((d) => d.user_id === uid).map((d) => [d.date, d]));
}

export const blankDay = (uid: string, date: string): HardDay => ({
  user_id: uid, date, done: [], required: null, photo_path: null, note: null,
});

/** A short random id for a new custom task. */
export const newTaskId = () => "t" + Math.random().toString(36).slice(2, 8);
