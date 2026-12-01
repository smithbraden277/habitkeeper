import { useState } from "react";
import { supabase } from "../lib/supabase";
import type { Player, Task } from "./types";
import { DEFAULT_TASKS, MAX_TASKS, TASK_ICONS } from "./types";
import { newTaskId } from "./logic";

/** Each person edits their own daily list. Changes apply from today on. */
export default function TaskEditor({ me, onDone, onCancel }: { me: Player; onDone: () => void; onCancel: () => void }) {
  const [tasks, setTasks] = useState<Task[]>(me.tasks.map((x) => ({ ...x })));
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const edit = (i: number, patch: Partial<Task>) => setTasks((ts) => ts.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, by: number) =>
    setTasks((ts) => {
      const next = [...ts];
      const [x] = next.splice(i, 1);
      next.splice(i + by, 0, x);
      return next;
    });

  async function save() {
    const clean = tasks.map((x) => ({ ...x, label: x.label.trim(), sub: x.sub.trim() })).filter((x) => x.label);
    if (!clean.length) return setMsg("Keep at least one task.");
    setBusy(true);
    const { error } = await supabase.from("hard_profiles").update({ tasks: clean }).eq("id", me.id);
    setBusy(false);
    if (error) return setMsg(/column|schema cache/i.test(error.message)
      ? "The database needs a quick update first: run supabase/migrations/0003_75hard_custom_tasks.sql in the Supabase SQL Editor."
      : error.message);
    onDone();
  }

  return (
    <section className="panel formgrid">
      <div>
        <div className="label">Your daily tasks</div>
        <h2>Edit my tasks</h2>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>
        Changes count from today. Days you already logged are judged by the tasks you had then. Your crew sees your list.
      </p>
      <div className="editlist">
        {tasks.map((x, i) => (
          <div key={x.id} className="editrow">
            <select aria-label="Icon" value={x.icon} onChange={(e) => edit(i, { icon: e.target.value })}>
              {[...new Set([x.icon, ...TASK_ICONS])].map((ic) => <option key={ic} value={ic}>{ic}</option>)}
            </select>
            <div className="editfields">
              <input aria-label="Task" maxLength={40} placeholder="Task, e.g. No phone after 10pm" value={x.label} onChange={(e) => edit(i, { label: e.target.value })} />
              <input aria-label="Details" maxLength={60} placeholder="Details (optional)" value={x.sub} onChange={(e) => edit(i, { sub: e.target.value })} />
            </div>
            <div className="editbtns">
              <button className="small ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button className="small ghost" aria-label="Move down" disabled={i === tasks.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button className="small ghost" aria-label={"Remove " + (x.label || "task")} disabled={tasks.length <= 1} onClick={() => setTasks((ts) => ts.filter((_, j) => j !== i))}>✕</button>
            </div>
          </div>
        ))}
      </div>
      <div className="row" style={{ gap: 8 }}>
        <button className="small" disabled={tasks.length >= MAX_TASKS} onClick={() => setTasks((ts) => [...ts, { id: newTaskId(), label: "", sub: "", icon: "⏰" }])}>
          + Add a task
        </button>
        <button className="small ghost" onClick={() => setTasks(DEFAULT_TASKS.map((x) => ({ ...x })))}>Reset to standard 75 Hard</button>
      </div>
      <div className="row">
        <button className="primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save my tasks"}</button>
        <button className="ghost" onClick={onCancel}>Cancel</button>
      </div>
      {msg && <div className="status err" role="status">{msg}</div>}
    </section>
  );
}
