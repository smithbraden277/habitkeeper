import { addDays, parse, today } from "../lib/dates";
import type { HardDay, HardProfile } from "./types";
import { LENGTH, TASKS } from "./types";

export const doneCount = (d?: HardDay) => (d ? TASKS.filter(([k]) => d[k]).length : 0);
export const isComplete = (d?: HardDay) => doneCount(d) === TASKS.length;
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
export const dateOfDay = (p: HardProfile, n: number) => addDays(p.start_date, n - 1);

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
export function runState(p: HardProfile, days: Map<string, HardDay>, t = today()): RunState {
  const dayNum = daysBetween(p.start_date, t) + 1;
  if (dayNum < 1) return { phase: "upcoming", dayNum, completed: 0, missedDay: null, startsIn: 1 - dayNum };
  const yesterday = addDays(t, -1);
  let completed = 0;
  let streakOpen = true;
  let missedDay: number | null = null;
  for (let n = 1; n <= Math.min(dayNum, LENGTH); n++) {
    const d = dateOfDay(p, n);
    if (isComplete(days.get(d))) {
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
  user_id: uid, date, workout1: false, workout2: false, diet: false, water: false, reading: false, photo: false, photo_path: null, note: null,
});
