import { useMemo, type CSSProperties } from "react";
import { supabase } from "../lib/supabase";
import { addDays, fmtShort, today } from "../lib/dates";
import type { HardData } from "./useHardData";
import type { HardCheer, Player } from "./types";
import { CHEERS, LENGTH } from "./types";
import { daysFor, isComplete, progress, runState } from "./logic";

export default function Crew({ userId, data }: { userId: string; data: HardData }) {
  const t = today();
  const rows = useMemo(
    () => data.players.map((p) => {
      const days = daysFor(data.days, p.id);
      return { p, run: runState(p, days, p.tasks, t), day: days.get(t), last7: [...Array(7)].map((_, i) => days.get(addDays(t, i - 6))) };
    }),
    [data.players, data.days, t],
  );
  // Me first, then whoever is furthest along.
  rows.sort((a, b) => (a.p.id === userId ? -1 : b.p.id === userId ? 1 : b.run.completed - a.run.completed));
  const finishedToday = rows.filter((r) => isComplete(r.day, t, r.p.tasks, t)).length;

  async function toggleCheer(to: string, emoji: string) {
    const mine = data.cheers.find((c) => c.to_user === to && c.date === t && c.from_user === userId && c.emoji === emoji);
    if (mine) {
      data.setCheers((cs) => cs.filter((c) => c.id !== mine.id));
      await supabase.from("hard_cheers").delete().eq("id", mine.id);
    } else {
      const { data: row } = await supabase.from("hard_cheers").insert({ to_user: to, date: t, emoji }).select().single();
      if (row) data.setCheers((cs) => [...cs, row as HardCheer]);
    }
  }

  return (
    <section className="panel formgrid">
      <div className="row between">
        <div>
          <div className="label">Your group</div>
          <h2>{data.group!.name}</h2>
        </div>
        <span className="pill good">{finishedToday} of {rows.length} done today</span>
      </div>
      <div className="crew">
        {rows.map(({ p, run, day, last7 }) => {
          const doneToday = isComplete(day, t, p.tasks, t);
          const isMe = p.id === userId;
          const status =
            run.phase === "finished" ? "Finished 75 Hard 🏆"
            : run.phase === "upcoming" ? `Starts ${fmtShort(p.start_date)}`
            : run.phase === "missed" ? `Missed Day ${run.missedDay}. Needs a restart`
            : `Day ${Math.min(run.dayNum, LENGTH)} of 75`;
          const cheers = data.cheers.filter((c) => c.to_user === p.id && c.date === t);
          return (
            <div key={p.id} className={"player" + (doneToday ? " done" : "")} style={{ "--c": p.color } as CSSProperties}>
              <div className="row between" style={{ gap: 8 }}>
                <div className="who"><span className="dot" />{p.display_name}{isMe && <span className="muted"> (you)</span>}</div>
                <span className={"status-txt" + (run.phase === "missed" ? " bad" : "")}>{status}</span>
              </div>
              <div className="row between" style={{ gap: 8 }}>
                <div className="taskdots" aria-label={`Today: ${p.tasks.filter((x) => day?.done.includes(x.id)).length} of ${p.tasks.length} tasks`}>
                  {p.tasks.map((x) => {
                    const on = !!day?.done.includes(x.id);
                    return <span key={x.id} className={on ? "on" : ""} title={x.label + (on ? ": done" : ": not yet")}>{x.icon}</span>;
                  })}
                </div>
                <div className="week7" aria-label="Last 7 days">
                  {last7.map((d, i) => {
                    const date = addDays(t, i - 6);
                    return <i key={i} className={isComplete(d, date, p.tasks, t) ? "full" : progress(d, date, p.tasks, t).done ? "part" : ""} />;
                  })}
                </div>
              </div>
              {day?.note && <div className="note pnote">“{day.note}”</div>}
              <div className="cheers">
                {CHEERS.map((e) => {
                  const n = cheers.filter((c) => c.emoji === e).length;
                  const mine = cheers.some((c) => c.emoji === e && c.from_user === userId);
                  if (isMe) return n ? <span key={e} className="cheer static">{e} {n}</span> : null;
                  return (
                    <button key={e} className={"cheer small" + (mine ? " mine" : "")} aria-pressed={mine} onClick={() => toggleCheer(p.id, e)}>
                      {e}{n ? ` ${n}` : ""}
                    </button>
                  );
                })}
                {isMe && !cheers.length && <span className="muted" style={{ fontSize: 13 }}>Cheers from your crew show up here.</span>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
