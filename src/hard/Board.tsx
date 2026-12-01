import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { supabase } from "../lib/supabase";
import { fmtShort, today } from "../lib/dates";
import type { HardData } from "./useHardData";
import { LENGTH } from "./types";
import { dateOfDay, daysBetween, daysFor, runState } from "./logic";
import { Brand } from "./App";
import ProfileForm from "./ProfileForm";
import Today from "./Today";
import Grid75 from "./Grid75";
import Crew from "./Crew";
import Photos from "./Photos";
import Invite from "./Invite";
import TaskEditor from "./TaskEditor";
import GroupSettings from "./GroupSettings";

export default function Board({ userId, data }: { userId: string; data: HardData }) {
  const [editing, setEditing] = useState(false);
  const [editingTasks, setEditingTasks] = useState(false);
  const me = data.players.find((p) => p.id === userId) ?? { ...data.me!, color: "var(--p0)" };
  const mine = useMemo(() => daysFor(data.days, userId), [data.days, userId]);
  const t = today();
  const run = runState(me, mine, me.tasks, t);
  const [selected, setSelected] = useState(t);
  const best = Math.max(me.best_day, run.completed);

  // Record the finish once, so it shows for the whole group.
  useEffect(() => {
    if (run.phase === "finished" && !me.finished_on)
      void supabase.from("hard_profiles").update({ finished_on: t, best_day: LENGTH }).eq("id", userId).then(() => data.reload("core"));
  }, [run.phase, me.finished_on, t, userId, data]);

  async function restart() {
    const msg = run.phase === "finished"
      ? "Start a new 75-day round today?"
      : "Start over at Day 1 today? Your current progress will be reset.";
    if (!window.confirm(msg)) return;
    await supabase.from("hard_profiles").update({
      start_date: t, attempt: me.attempt + 1, best_day: best, finished_on: null,
    }).eq("id", userId);
    setSelected(t);
    await data.reload("core");
  }

  const canLog = run.phase !== "upcoming" && selected >= me.start_date && selected <= t;

  return (
    <div className="wrap" style={{ "--c": me.color } as CSSProperties}>
      <div className="topbar">
        <Brand />
        <div className="row" style={{ gap: 8 }}>
          <button className="small ghost" onClick={() => setEditing((v) => !v)}>Edit profile</button>
          <button className="small ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </div>

      {editing && (
        <section className="panel formgrid">
          <h2>Edit your profile</h2>
          <ProfileForm userId={userId} initial={me} onDone={() => { setEditing(false); void data.reload("core"); }} onCancel={() => setEditing(false)} />
          <div className="tip row between">
            <span>Need to start over? This sets today as Day 1.</span>
            <button className="small" onClick={restart}>Restart at Day 1</button>
          </div>
        </section>
      )}

      <header className="hero">
        <div className="label">Attempt #{me.attempt} · Started {fmtShort(me.start_date)}{best > 0 ? ` · Best: Day ${best}` : ""}</div>
        {run.phase === "upcoming" ? (
          <>
            <h1>Day 1 is {run.startsIn === 1 ? "tomorrow" : fmtShort(me.start_date)}</h1>
            <p className="muted">Get your water jug, your book and your workouts lined up.</p>
          </>
        ) : run.phase === "finished" ? (
          <>
            <h1 className="daynum">75<small>/75</small></h1>
            <p className="celebrate">You finished 75 Hard. 🎉 That's 75 straight days of doing what you said you'd do.</p>
          </>
        ) : (
          <>
            <h1 className="daynum">Day {Math.min(run.dayNum, LENGTH)}<small>/75</small></h1>
            <div className="bar fire"><i style={{ width: `${(run.completed / LENGTH) * 100}%` }} /></div>
            <p className="muted" style={{ margin: 0 }}>
              {run.completed} {run.completed === 1 ? "day" : "days"} done in a row · {LENGTH - run.completed} to go
            </p>
          </>
        )}
        {me.diet && <div className="why">My diet: {me.diet}</div>}
      </header>

      {run.phase === "missed" && run.missedDay && (
        <section className="panel missed formgrid">
          <h2>Day {run.missedDay} wasn't completed</h2>
          <p style={{ margin: 0 }}>
            The rules say you start over at Day 1. If you actually did everything on {fmtShort(dateOfDay(me, run.missedDay))} and just forgot to log it, fix it below.
          </p>
          <div className="row">
            <button className="primary" onClick={restart}>Restart at Day 1</button>
            <button onClick={() => setSelected(dateOfDay(me, run.missedDay!))}>Fix Day {run.missedDay}</button>
          </div>
        </section>
      )}
      {run.phase === "finished" && (
        <div className="row"><button className="primary" onClick={restart}>Start another round</button></div>
      )}

      {editingTasks ? (
        <TaskEditor me={me} onDone={() => { setEditingTasks(false); void data.reload("core"); }} onCancel={() => setEditingTasks(false)} />
      ) : canLog ? (
        <Today me={me} date={selected} dayNo={daysBetween(me.start_date, selected) + 1} data={data} onEditTasks={() => setEditingTasks(true)} />
      ) : (
        <div><button className="small" onClick={() => setEditingTasks(true)}>Edit my tasks</button></div>
      )}
      {run.phase !== "upcoming" && <Grid75 me={me} days={mine} run={run} selected={selected} onPick={setSelected} />}
      {data.players.length < 2 && <Invite group={data.group!} />}
      <Crew userId={userId} data={data} />
      <Photos days={mine} me={me} />
      {data.players.length >= 2 && <Invite group={data.group!} compact />}
      <GroupSettings key={data.group!.id + data.group!.name} userId={userId} data={data} />
    </div>
  );
}
