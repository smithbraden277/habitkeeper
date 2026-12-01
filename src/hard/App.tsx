import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { configured, supabase } from "../lib/supabase";
import Auth from "../components/Auth";
import { useHardData } from "./useHardData";
import Onboarding from "./Onboarding";
import Board from "./Board";

export const HOME = import.meta.env.BASE_URL + "75hard/";
export const ICON = HOME + "icon.svg";

export function Brand() {
  return <div className="brand"><img src={ICON} alt="" />75 Hard Crew</div>;
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!configured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!configured)
    return (
      <div className="wrap">
        <div className="panel auth">
          <h2>Almost there</h2>
          <p className="muted">This copy isn't connected to a database yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY and rebuild.</p>
        </div>
      </div>
    );
  if (session === undefined) return <div className="wrap muted">Loading…</div>;
  if (!session)
    return (
      <Auth
        brand="75 Hard Crew"
        icon={ICON}
        home={HOME}
        newTitle="Go hard together"
        tagline="75 days, no excuses. Check off your daily tasks, keep your streak, and keep your crew honest."
      />
    );
  return <SignedIn userId={session.user.id} email={session.user.email ?? ""} />;
}

function SignedIn({ userId, email }: { userId: string; email: string }) {
  const data = useHardData(userId);
  if (data.loading) return <div className="wrap muted">Loading your challenge…</div>;
  if (data.error)
    return (
      <div className="wrap">
        <div className="panel formgrid">
          <h2>Couldn't load your data</h2>
          <p className="muted" style={{ margin: 0 }}>{data.error}</p>
          {/relation|does not exist|schema cache/i.test(data.error) && (
            <div className="tip">The 75 Hard tables haven't been added to the database yet. Run <b>supabase/migrations/0002_75hard.sql</b> in the Supabase SQL Editor.</div>
          )}
          <div><button onClick={() => location.reload()}>Try again</button></div>
        </div>
      </div>
    );
  if (!data.me || !data.group) return <Onboarding userId={userId} email={email} data={data} />;
  return <Board userId={userId} data={data} />;
}
