import { addDays, fmtShort, today } from "../lib/dates";
import type { HardDay, Player } from "./types";
import { LENGTH, TASKS } from "./types";
import type { RunState } from "./logic";
import { dateOfDay, doneCount } from "./logic";

/** All 75 days as a board of squares. Tap any logged-able day to open it. */
export default function Grid75({ me, days, run, selected, onPick }: {
  me: Player; days: Map<string, HardDay>; run: RunState; selected: string; onPick: (d: string) => void;
}) {
  const t = today();
  const yesterday = addDays(t, -1);
  return (
    <section className="panel formgrid">
      <div className="row between">
        <h2>The 75</h2>
        <span className="muted" style={{ fontSize: 13 }}>Tap a day to see or fix it</span>
      </div>
      <div className="grid75">
        {Array.from({ length: LENGTH }, (_, i) => {
          const n = i + 1;
          const d = dateOfDay(me, n);
          const c = doneCount(days.get(d));
          const future = d > t;
          const state = future ? "future" : c === TASKS.length ? "full" : d < yesterday ? "miss" : c ? "part" : "open";
          const label = `Day ${n}, ${fmtShort(d)}: ` + (future ? "coming up" : `${c} of ${TASKS.length} tasks`);
          return (
            <button key={n} className={`cell ${state}${d === t ? " today" : ""}${d === selected ? " sel" : ""}`}
              style={state === "part" ? { "--f": `${(c / TASKS.length) * 100}%` } as React.CSSProperties : undefined}
              disabled={future} aria-label={label} title={label} onClick={() => onPick(d)}>
              {state === "miss" && run.missedDay === n ? "✗" : n}
            </button>
          );
        })}
      </div>
    </section>
  );
}
