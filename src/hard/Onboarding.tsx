import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { HardData } from "./useHardData";
import ProfileForm from "./ProfileForm";
import { Brand } from "./App";

const PENDING = "hard75.invite";

export default function Onboarding({ userId, email, data }: { userId: string; email: string; data: HardData }) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const m = location.hash.match(/join=([A-Za-z0-9]+)/);
    const saved = (() => { try { return localStorage.getItem(PENDING); } catch { return null; } })();
    const c = m?.[1] ?? saved;
    if (c) setCode(c.toUpperCase());
  }, []);

  async function run(fn: "hard_create_group" | "hard_join_group") {
    setBusy(true);
    setMsg(null);
    const { error } = fn === "hard_create_group"
      ? await supabase.rpc(fn, { group_name: name || "75 Hard crew" })
      : await supabase.rpc(fn, { code });
    setBusy(false);
    if (error) return setMsg(error.message);
    try { localStorage.removeItem(PENDING); } catch { /* ignore */ }
    if (location.hash) history.replaceState(null, "", location.pathname);
    await data.reload("all");
  }

  return (
    <div className="wrap narrow">
      <div className="topbar">
        <Brand />
        <button className="small ghost" onClick={() => supabase.auth.signOut()}>Sign out {email}</button>
      </div>
      {!data.me ? (
        <section className="panel formgrid">
          <div className="label">Step 1 of 2</div>
          <h2>Set up your challenge</h2>
          <ul className="rules">
            <li>Two 45-minute workouts a day, one of them outdoors</li>
            <li>Follow a diet. No cheat meals, no alcohol</li>
            <li>Drink a gallon of water</li>
            <li>Read 10 pages of nonfiction</li>
            <li>Take a progress photo</li>
          </ul>
          <p className="muted" style={{ margin: 0 }}>Miss anything and you start over at Day 1.</p>
          <ProfileForm userId={userId} initial={null} onDone={() => data.reload("all")} />
        </section>
      ) : (
        <section className="panel formgrid">
          <div className="label">Step 2 of 2</div>
          <h2>Find your crew</h2>
          {code ? (
            <>
              <p className="muted" style={{ margin: 0 }}>You've been invited to a group.</p>
              <div className="row">
                <input id="join-code" className="code" style={{ maxWidth: 200 }} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} aria-label="Invite code" />
                <button className="primary" disabled={busy || code.length < 6} onClick={() => run("hard_join_group")}>Join group</button>
              </div>
              <button className="linkbtn" style={{ justifySelf: "start" }} onClick={() => { setCode(""); try { localStorage.removeItem(PENDING); } catch { /* ignore */ } }}>Start my own group instead</button>
            </>
          ) : (
            <div className="grid2" style={{ alignItems: "start" }}>
              <div className="formgrid">
                <h3 style={{ fontSize: 16 }}>Start a group</h3>
                <label className="f">Group name<input id="group-name" maxLength={40} placeholder="75 Hard crew" value={name} onChange={(e) => setName(e.target.value)} /></label>
                <button className="primary" disabled={busy} onClick={() => run("hard_create_group")}>Create group</button>
                <span className="muted" style={{ fontSize: 13 }}>You'll get an invite link to send your friends (up to 20 people).</span>
              </div>
              <div className="formgrid">
                <h3 style={{ fontSize: 16 }}>Join a group</h3>
                <label className="f">Invite code<input id="join-code" className="code" maxLength={6} placeholder="ABC123" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /></label>
                <button disabled={busy || code.length < 6} onClick={() => run("hard_join_group")}>Join group</button>
              </div>
            </div>
          )}
          {msg && <div className="status err" role="status">{msg}</div>}
        </section>
      )}
    </div>
  );
}
