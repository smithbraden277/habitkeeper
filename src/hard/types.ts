export interface HardProfile {
  id: string;
  display_name: string;
  diet: string | null;
  start_date: string;
  attempt: number;
  best_day: number;
  finished_on: string | null;
}

export interface HardGroup {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
}

export interface HardMember {
  group_id: string;
  user_id: string;
  color_index: number;
}

export interface HardDay {
  user_id: string;
  date: string;
  workout1: boolean;
  workout2: boolean;
  diet: boolean;
  water: boolean;
  reading: boolean;
  photo: boolean;
  photo_path: string | null;
  note: string | null;
}

export interface HardCheer {
  id: string;
  to_user: string;
  date: string;
  from_user: string;
  emoji: string;
}

/** A group member with their profile, as the board shows them. */
export interface Player extends HardProfile {
  color: string;
}

export const TASKS = [
  ["workout1", "Workout 1", "45 minutes, any kind", "🏋️"],
  ["workout2", "Workout 2, outdoors", "45 minutes, outside", "🌤️"],
  ["diet", "Followed my diet", "No cheat meals, no alcohol", "🥗"],
  ["water", "Drank a gallon", "1 gallon (3.8 L) of water", "💧"],
  ["reading", "Read 10 pages", "Nonfiction", "📖"],
  ["photo", "Progress photo", "One photo, every day", "📸"],
] as const;
export type TaskKey = (typeof TASKS)[number][0];

export const LENGTH = 75;
export const CHEERS = ["🔥", "💪", "👏", "🙌"];
export const COLORS = ["var(--p0)", "var(--p1)", "var(--p2)", "var(--p3)", "var(--p4)", "var(--p5)", "var(--p6)", "var(--p7)"];
export const BUCKET = "hard-photos";
