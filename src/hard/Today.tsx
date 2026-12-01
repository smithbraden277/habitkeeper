import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { forgetPhoto, shrink } from "../lib/photos";
import { fmtDate, today } from "../lib/dates";
import type { HardData } from "./useHardData";
import type { HardDay, Player, TaskKey } from "./types";
import { BUCKET, TASKS } from "./types";
import { blankDay, doneCount } from "./logic";

export default function Today({ me, date, dayNo, data }: { me: Player; date: string; dayNo: number; data: HardData }) {
  const cur = data.days.find((d) => d.user_id === me.id && d.date === date);
  const n = doneCount(cur);
  const [note, setNote] = useState(cur?.note ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => setNote(cur?.note ?? ""), [date, cur?.note]);

  async function save(patch: Partial<HardDay>) {
    const next: HardDay = { ...blankDay(me.id, date), ...cur, ...patch };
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
      await save({ photo: true, photo_path: path });
    } catch {
      setErr("Couldn't upload that photo. Try again, or just tap the photo task.");
    } finally {
      setUploading(false);
    }
  }

  const isToday = date === today();
  return (
    <section className="panel formgrid">
      <div className="row between">
        <div>
          <div className="label">{isToday ? "Today" : fmtDate(date)} · Day {dayNo}</div>
          <h2>{n === TASKS.length ? "Day complete. 🔥" : isToday ? "Today's tasks" : "Log this day"}</h2>
        </div>
        <span className={"pill " + (n === TASKS.length ? "good" : "warn")}>{n} of {TASKS.length}</span>
      </div>
      <div className="tasks">
        {TASKS.map(([k, label, sub, icon]) => {
          const on = !!cur?.[k as TaskKey];
          return (
            <button key={k} className={"task" + (on ? " on" : "")} aria-pressed={on} onClick={() => save({ [k]: !on })}>
              <span className="ic" aria-hidden>{on ? "✓" : icon}</span>
              <span className="tx"><span className="t">{label}</span><span className="s">{sub}</span></span>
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
