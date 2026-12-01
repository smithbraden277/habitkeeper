import { useState } from "react";
import { supabase } from "../lib/supabase";
import type { HardData } from "./useHardData";

/** Rename (creator), leave (anyone) or delete (creator) the group. */
export default function GroupSettings({ userId, data }: { userId: string; data: HardData }) {
  const group = data.group!;
  const isCreator = group.created_by === userId;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(group.name);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function act(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true);
    setMsg(null);
    const { error } = await fn();
    setBusy(false);
    if (error) setMsg(error.message);
    return !error;
  }

  async function rename() {
    if (await act(() => supabase.from("hard_groups").update({ name: name.trim() || group.name }).eq("id", group.id))) {
      setOpen(false);
      await data.reload("core");
    }
  }

  async function leave() {
    if (!window.confirm(`Leave ${group.name}? Your own progress stays, and you can join or start another group.`)) return;
    if (await act(() => supabase.from("hard_members").delete().eq("group_id", group.id).eq("user_id", userId))) await data.reload("all");
  }

  async function remove() {
    if (!window.confirm(`Delete ${group.name} for everyone? Each person keeps their own progress, but the group and its invite code are gone.`)) return;
    if (!(await act(() => supabase.from("hard_groups").delete().eq("id", group.id)))) return;
    // Without the delete permission the database quietly deletes nothing, so check.
    const { data: still } = await supabase.from("hard_groups").select("id").eq("id", group.id);
    if (still?.length)
      return setMsg("The database needs a quick update first: run supabase/migrations/0004_75hard_delete_group.sql in the Supabase SQL Editor.");
    await data.reload("all");
  }

  if (!open) return <div><button className="small ghost" onClick={() => setOpen(true)}>Group settings</button></div>;
  return (
    <section className="panel formgrid">
      <div className="row between">
        <h2>Group settings</h2>
        <button className="small ghost" onClick={() => setOpen(false)}>Close</button>
      </div>
      {isCreator && (
        <div className="row">
          <label className="f" style={{ flex: 1 }}>Group name<input id="group-rename" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <button style={{ alignSelf: "end" }} disabled={busy || !name.trim() || name.trim() === group.name} onClick={rename}>Rename</button>
        </div>
      )}
      <div className="tip">
        To start yourself over at Day 1, use <b>Edit profile → Restart at Day 1</b>. Everyone restarts their own run.
      </div>
      <div className="row">
        <button disabled={busy} onClick={leave}>Leave group</button>
        {isCreator && <button className="danger" disabled={busy} onClick={remove}>Delete group</button>}
      </div>
      {!isCreator && <span className="muted" style={{ fontSize: 13 }}>Only the person who made the group can rename or delete it.</span>}
      {msg && <div className="status err" role="status">{msg}</div>}
    </section>
  );
}
