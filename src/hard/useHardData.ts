import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { addDays, today } from "../lib/dates";
import type { HardCheer, HardDay, HardGroup, HardMember, HardProfile, Player } from "./types";
import { COLORS } from "./types";
import { taskList } from "./logic";

type Part = "core" | "days" | "cheers";

export interface HardData {
  loading: boolean;
  error: string | null;
  me: HardProfile | null;
  group: HardGroup | null;
  players: Player[];
  days: HardDay[];
  cheers: HardCheer[];
  reload: (what?: Part | "all") => Promise<void>;
  setDays: React.Dispatch<React.SetStateAction<HardDay[]>>;
  setCheers: React.Dispatch<React.SetStateAction<HardCheer[]>>;
}

// Enough history to cover a full 75-day run plus some slack.
const HISTORY_DAYS = 120;

export function useHardData(userId: string): HardData {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<HardProfile | null>(null);
  const [group, setGroup] = useState<HardGroup | null>(null);
  const [members, setMembers] = useState<HardMember[]>([]);
  const [profiles, setProfiles] = useState<HardProfile[]>([]);
  const [days, setDays] = useState<HardDay[]>([]);
  const [cheers, setCheers] = useState<HardCheer[]>([]);

  const ids = useMemo(() => (members.length ? members.map((m) => m.user_id) : [userId]), [members, userId]);
  const idsKey = ids.join(",");

  const loadCore = useCallback(async () => {
    const { data: prof, error: e1 } = await supabase.from("hard_profiles").select("*").eq("id", userId).maybeSingle();
    if (e1) throw e1;
    setMe(prof ? { ...(prof as HardProfile), tasks: taskList((prof as HardProfile).tasks) } : null);
    const { data: mine, error: e2 } = await supabase.from("hard_members").select("group_id").eq("user_id", userId).order("joined_at").limit(1);
    if (e2) throw e2;
    const groupId = mine?.[0]?.group_id as string | undefined;
    if (!groupId) {
      setGroup(null);
      setMembers([]);
      setProfiles(prof ? [prof as HardProfile] : []);
      return;
    }
    const [{ data: g }, { data: ms }] = await Promise.all([
      supabase.from("hard_groups").select("*").eq("id", groupId).single(),
      supabase.from("hard_members").select("*").eq("group_id", groupId).order("joined_at"),
    ]);
    setGroup(g as HardGroup);
    setMembers((ms ?? []) as HardMember[]);
    const { data: ps } = await supabase.from("hard_profiles").select("*").in("id", (ms ?? []).map((m) => m.user_id));
    setProfiles((ps ?? []) as HardProfile[]);
  }, [userId]);

  const load = useCallback(
    async (what: Part | "all" = "all") => {
      const list = idsKey.split(",");
      const jobs: PromiseLike<unknown>[] = [];
      if (what === "all" || what === "core") jobs.push(loadCore());
      if (what === "all" || what === "days")
        jobs.push(
          supabase.from("hard_days").select("*").in("user_id", list).gte("date", addDays(today(), -HISTORY_DAYS))
            .then(({ data, error }) => {
              if (error) throw error;
              setDays(((data ?? []) as HardDay[]).map((d) => ({ ...d, done: d.done ?? [] })));
            }),
        );
      if (what === "all" || what === "cheers")
        jobs.push(
          supabase.from("hard_cheers").select("*").in("to_user", list).gte("date", addDays(today(), -3))
            .then(({ data }) => setCheers((data ?? []) as HardCheer[])),
        );
      await Promise.all(jobs);
    },
    [idsKey, loadCore],
  );

  useEffect(() => {
    let alive = true;
    setLoading(true);
    load("all")
      .catch((e) => alive && setError(e?.message ?? "Couldn't load your data."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [load]);

  // Live updates: refetch whenever someone in the group changes something.
  useEffect(() => {
    const map: Record<string, Part> = { hard_days: "days", hard_cheers: "cheers", hard_members: "core", hard_profiles: "core" };
    const ch = supabase.channel("hard-" + userId);
    for (const table of Object.keys(map))
      ch.on("postgres_changes", { event: "*", schema: "public", table }, () => void load(map[table]).catch(() => {}));
    ch.subscribe();
    const onFocus = () => void load("all").catch(() => {});
    window.addEventListener("focus", onFocus);
    return () => {
      void supabase.removeChannel(ch);
      window.removeEventListener("focus", onFocus);
    };
  }, [load, userId]);

  const players: Player[] = useMemo(() => {
    const order = members.length ? members : [{ user_id: userId, color_index: 0 } as HardMember];
    return order
      .map((m) => {
        const p = profiles.find((x) => x.id === m.user_id);
        return p ? { ...p, tasks: taskList(p.tasks), color: COLORS[m.color_index % COLORS.length] } : null;
      })
      .filter((p): p is Player => p !== null);
  }, [members, profiles, userId]);

  return { loading, error, me, group, players, days, cheers, reload: load, setDays, setCheers };
}
