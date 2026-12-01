import { useEffect, useState } from "react";
import { photoUrl } from "../lib/photos";
import type { HardDay, Player } from "./types";
import { BUCKET } from "./types";
import { daysBetween } from "./logic";

function Shot({ path, label, onOpen }: { path: string; label: string; onOpen: (u: string) => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void photoUrl(path, BUCKET).then((u) => alive && setUrl(u));
    return () => { alive = false; };
  }, [path]);
  return (
    <figure className="shot">
      {url ? <img src={url} alt={label} loading="lazy" onClick={() => onOpen(url)} /> : <div className="ph" />}
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/** Your own progress photos for this attempt: Day 1 next to the latest, then the rest. */
export default function Photos({ me, days }: { me: Player; days: Map<string, HardDay> }) {
  const [open, setOpen] = useState<string | null>(null);
  const shots = [...days.values()]
    .filter((d) => d.photo_path && d.date >= me.start_date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({ path: d.photo_path!, label: `Day ${daysBetween(me.start_date, d.date) + 1}` }));
  if (!shots.length) return null;
  const first = shots[0], last = shots[shots.length - 1];
  return (
    <section className="panel formgrid">
      <div className="row between">
        <h2>My progress photos</h2>
        <span className="muted" style={{ fontSize: 13 }}>Only you can see these</span>
      </div>
      <div className="compare">
        <Shot path={first.path} label={first.label} onOpen={setOpen} />
        {last !== first && <Shot path={last.path} label={last.label} onOpen={setOpen} />}
      </div>
      {shots.length > 2 && (
        <div className="thumbs">
          {shots.slice(1, -1).reverse().map((s) => <Shot key={s.path} path={s.path} label={s.label} onOpen={setOpen} />)}
        </div>
      )}
      {open && <div className="lightbox" onClick={() => setOpen(null)}><img src={open} alt="Progress photo" /></div>}
    </section>
  );
}
