import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { forgetPhoto, shrink } from "../lib/photos";
import { fmtDate, today } from "../lib/dates";
import type { HardData } from "./useHardData";
import type { HardDay, Player } from "./types";
import { BUCKET } from "./types";
import { blankDay, progress } from "./logic";

export default function Today({ me, date, dayNo, data, onEditTasks }: { me: Player; date: string; dayNo: number; data: HardData; onEditTasks: () => void }) {
  const cur = data.days.find((d) => d.user_id === me.id && d.date === date);
  const isToday = date === today();
  // Today shows your current list; an earlier day shows the tasks you had then.
  const tasks = isToday || !cur?.required?.length
    ? me.tasks
    : cur.required.map((id) => me.tasks.find((x) => x.id === id) ?? { id, label: "Removed task", sub: "No longer on your list", icon: "•" });
  const { done: n, total } = progress(cur, date, me.tasks);
  const [note, setNote] = useState(cur?.note ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => setNote(cur?.note ?? ""), [date, cur?.note]);

  async function save(patch: Partial<HardDay>) {
    const base = cur ?? blankDay(me.id, date);
    const next: HardDay = {
      user_id: me.id, date, done: base.done, photo_path: base.photo_path, note: base.note,
      required: tasks.map((x) => x.id), ...patch,
    };
    data.setDays((ds) => [...ds.filter((d) => !(d.user_id === me.id && d.date === date)), next]);
    setErr(null);
    const { error } = await supabase.from("hard_days").upsert({ ...next, updated_at: new Date().toISOString() });
    if (error) {
      setErr("Couldn't save that. Check your connection and try again.");
      void data.reload("days");
    }
  }

  async function upload(f: File) {
    setUploading(true);
    setErr(null);
    try {
      const path = `${me.id}/${date}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, await shrink(f), { upsert: true, contentType: "image/jpeg" });
      if (error) throw error;
      forgetPhoto(path, BUCKET);
      const hasPhotoTask = tasks.some((x) => x.id === "photo");
      const done = cur?.done ?? [];
      await save({ photo_path: path, done: hasPhotoTask && !done.includes("photo") ? [...done, "photo"] : done });
    } catch {
      setErr("Couldn't upload that photo. Try again, or just tap the photo task.");
    } finally {
      setUploading(false);
    }
  }

  const toggle = (id: string) => {
    const done = cur?.done ?? [];
    void save({ done: done.includes(id) ? done.filter((x) => x !== id) : [...done, id] });
  };

  return (
    <section className="panel formgrid">
      <div className="row between">
        <div>
          <div className="label">{isToday ? "Today" : fmtDate(date)} · Day {dayNo}</div>
          <h2>{cur && n === total ? "Day complete. 🔥" : isToday ? "Today's tasks" : "Log this day"}</h2>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className={"pill " + (cur && n === total ? "good" : "warn")}>{n} of {total}</span>
          <button className="small ghost" onClick={onEditTasks}>Edit my tasks</button>
        </div>
      </div>
      <div className="tasks">
        {tasks.map((x) => {
          const on = !!cur?.done.includes(x.id);
          return (
            <button key={x.id} className={"task" + (on ? " on" : "")} aria-pressed={on} onClick={() => toggle(x.id)}>
              <span className="ic" aria-hidden>{on ? "✓" : x.icon}</span>
              <span className="tx"><span className="t">{x.label}</span>{x.sub && <span className="s">{x.sub}</span>}</span>
            </button>
          );
        })}
      </div>
      <div className="row" style={{ gap: 8 }}>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
        <button className="small" disabled={uploading} onClick={() => file.current?.click()}>
          {uploading ? "Uploading…" : cur?.photo_path ? "Replace progress photo" : "Add progress photo"}
        </button>
        <span className="muted" style={{ fontSize: 13 }}>Only you can see your photos.</span>
      </div>
      <label className="f">Note for the crew (optional)
        <textarea id="note" maxLength={500} rows={2} style={{ minHeight: 56 }} value={note} placeholder="How'd it go? What was hard?"
          onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (cur?.note ?? "") && save({ note: note.trim() || null })} />
      </label>
      {err && <div className="status err" role="status">{err}</div>}
    </section>
  );
}
