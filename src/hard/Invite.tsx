import { useState } from "react";
import type { HardGroup } from "./types";
import { HOME } from "./App";

export default function Invite({ group, compact }: { group: HardGroup; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}${HOME}#join=${group.invite_code}`;
  async function copy() {
    try {
      if (!compact && navigator.share && /Mobi/.test(navigator.userAgent)) {
        await navigator.share({ title: "Join my 75 Hard group", url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the link stays visible to copy by hand */
    }
  }
  if (compact)
    return (
      <div className="muted" style={{ fontSize: 13 }}>
        Group invite code <span className="num">{group.invite_code}</span> · <button className="linkbtn" onClick={copy}>{copied ? "Link copied" : "Copy invite link"}</button>
      </div>
    );
  return (
    <section className="panel formgrid">
      <h2>Invite your crew</h2>
      <p className="muted" style={{ margin: 0 }}>Send this link. They'll make an account and land in your group.</p>
      <div className="row">
        <input id="invite-link" readOnly value={link} onFocus={(e) => e.target.select()} style={{ flex: 1, minWidth: 0 }} />
        <button className="primary" onClick={copy}>{copied ? "Copied" : "Share link"}</button>
      </div>
      <div className="muted" style={{ fontSize: 13 }}>Or they can enter the code <span className="code" style={{ fontSize: 15 }}>{group.invite_code}</span> after signing up.</div>
    </section>
  );
}
