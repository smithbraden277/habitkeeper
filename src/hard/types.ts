export interface HardProfile {
  id: string;
  display_name: string;
  diet: string | null;
  start_date: string;
  attempt: number;
  best_day: number;
  finished_on: string | null;
  tasks: Task[];
}

export interface Task {
  id: string;
  label: string;
  sub: string;
  icon: string;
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
  /** Ids of the tasks done that day. */
  done: string[];
  /** Ids of the tasks the person had that day (null on days never saved). */
  required: string[] | null;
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

/** The standard 75 Hard list; everyone starts with it. */
export const DEFAULT_TASKS: Task[] = [
  { id: "workout1", label: "Workout 1", sub: "45 minutes, any kind", icon: "🏋️" },
  { id: "workout2", label: "Workout 2, outdoors", sub: "45 minutes, outside", icon: "🌤️" },
  { id: "diet", label: "Followed my diet", sub: "No cheat meals, no alcohol", icon: "🥗" },
  { id: "water", label: "Drank a gallon", sub: "1 gallon (3.8 L) of water", icon: "💧" },
  { id: "reading", label: "Read 10 pages", sub: "Nonfiction", icon: "📖" },
  { id: "photo", label: "Progress photo", sub: "One photo, every day", icon: "📸" },
];
export const MAX_TASKS = 12;
export const TASK_ICONS = ["🏋️", "🌤️", "🏃", "🚴", "🧘", "🥗", "🚫", "💧", "📖", "📸", "😴", "🧊", "🙏", "✍️", "🚶", "⏰"];

export const LENGTH = 75;
export const CHEERS = ["🔥", "💪", "👏", "🙌"];
export const COLORS = ["var(--p0)", "var(--p1)", "var(--p2)", "var(--p3)", "var(--p4)", "var(--p5)", "var(--p6)", "var(--p7)"];
export const BUCKET = "hard-photos";
