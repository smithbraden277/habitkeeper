import { useState } from "react";
import { supabase } from "../lib/supabase";
import { addDays, today } from "../lib/dates";
import type { HardProfile } from "./types";

/** Name and diet; on first setup also the day the challenge starts. */
export default function ProfileForm({ userId, initial, onDone, onCancel }: {
  userId: string; initial: HardProfile | null; onDone: () => void; onCancel?: () => void;
}) {
  const t = today();
  const [name, setName] = useState(initial?.display_name ?? "");
  const [diet, setDiet] = useState(initial?.diet ?? "");
  const [start, setStart] = useState(t);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const fields = { display_name: name.trim(), diet: diet.trim() || null };
    const { error } = initial
      ? await supabase.from("hard_profiles").update(fields).eq("id", userId)
      : await supabase.from("hard_profiles").insert({ id: userId, ...fields, start_date: start });
    setBusy(false);
    if (error) return setMsg(error.message);
    onDone();
  }

  return (
    <form className="formgrid" onSubmit={save}>
      <label className="f">Your name<input id="name" required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="What your crew calls you" /></label>
      <label className="f">Your diet
        <input id="diet" maxLength={140} value={diet} onChange={(e) => setDiet(e.target.value)} placeholder="e.g. High protein, no sugar, no alcohol" />
      </label>
      {!initial && (
        <div className="formgrid" style={{ gap: 6 }}>
          <span className="label">Day 1 is</span>
          <div className="moods">
            {[[t, "Today"], [addDays(t, 1), "Tomorrow"]].map(([d, l]) => (
              <span key={d}>
                <input type="radio" name="start" id={"start-" + l} checked={start === d} onChange={() => setStart(d)} />
                <label htmlFor={"start-" + l}>{l}</label>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="row">
        <button className="primary" disabled={busy}>{busy ? "Saving…" : initial ? "Save" : "Continue"}</button>
        {onCancel && <button type="button" className="ghost" onClick={onCancel}>Cancel</button>}
      </div>
      {msg && <div className="status err" role="status">{msg}</div>}
    </form>
  );
}
