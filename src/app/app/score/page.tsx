import type { Metadata } from "next";
import Link from "next/link";
import { date } from "@/product/clock";
import { psi } from "@/product/notice";
import { type Score, score } from "@/product/outlook";
import { every, open, type SaidRow } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Score" };
const p1 = (v: number) => `${(v * 100).toFixed(1)}%`;
export default async function Page() {
  const ws = await pageWorkspace(), f = open(ws.data), said = ws.data.list<SaidRow>("said", every), live = score(f, said, false), late = score(f, said, true);
  return <><div><h1>Score</h1><p className="lead">Each forecast is stored on the day of the first early break. Here they meet their design-age tests.</p></div>
    {live && <Part s={live} title="Said at the time" text="These were on file before the test was broken." watch={f.lab.watch} />}{late && <Part s={late} title="Worked out afterwards" text="From an old log, using only what was known on each day. Fair, but nobody relied on them." watch={f.lab.watch} />}
    {!live && !late && <p className="empty">Nothing to compare yet. The score starts when a pour with an early break gets its design-age test. <Link href="/app/paste">An old log</Link> gives you one today.</p>}</>;
}
function Part({ s, title, text, watch }: { s: Score; title: string; text: string; watch: number }) {
  const rows: [string, number, boolean][] = [["Earlybreak", s.ours, true], ["7-day break divided by 0.7", s.thumb, false], ...(s.ratio !== null ? [[`The mix's own average ratio${s.ratioN < s.n ? `, ${s.ratioN} pours` : ""}`, s.ratio, false] as [string, number, boolean]] : [])], top = Math.max(...rows.map(r => r[1])), lo = Math.min(...s.rows.map(r => Math.min(r.said.psi, r.psi) / r.fc)) * 0.96, hi = Math.max(...s.rows.map(r => Math.max(r.said.psi, r.psi) / r.fc)) * 1.03, P = (v: number) => 34 + (300 * (v - lo)) / (hi - lo), Q = (v: number) => 334 - (300 * (v - lo)) / (hi - lo);
  return <section className="score" aria-label={title}><div className="say"><h2>{title}: {s.n} {s.n === 1 ? "pour" : "pours"}</h2><p>{text}{s.n < 20 && " With so few, one odd pour moves these figures a lot."}</p>
      <h3>How far off, on average</h3><ul className="offs">{rows.map(([t, v, us]) => <li key={t} data-us={us || undefined}><span>{t}</span><i style={{ width: `${(100 * v) / top}%` }} /><b>{p1(v)}</b></li>)}</ul>{s.ratio !== null && s.ratioN < s.n && <p className="hint">On those {s.ratioN} pours Earlybreak was {p1(s.oursThere)} off.</p>}
      <p>The range held {s.held} of {s.n} tests. It is made to hold 8 out of 10.</p><p>{s.shorts ? `${s.shorts} ${s.shorts === 1 ? "test" : "tests"} ended under the specified strength. We flagged ${s.flagged} ${s.flagged === 1 ? "pour" : "pours"} at ${Math.round(watch * 100)}% or more and found ${s.caught} of the ${s.shorts}. Taking the same number of pours by the 0.7 rule finds ${s.thumbCaught}.` : `No test ended short. We flagged ${s.flagged}.`}</p></div>
    <figure><svg viewBox="0 0 350 366" role="img" aria-label={`Forecast against test for ${s.n} pours. The table below has each one.`}><path className="plot" d="M34 34h300v300H34z" /><path className="even" d={`M${P(lo)} ${Q(lo)}L${P(hi)} ${Q(hi)}`} /><path className="spec" d={`M${P(1)} 34V334M34 ${Q(1)}H334`} />{s.rows.map(r => <circle key={r.pour.id} className={r.psi < r.fc ? "hit bad" : "hit"} cx={P(r.said.psi / r.fc)} cy={Q(r.psi / r.fc)} r="5"><title>{`Set ${r.pour.label}: said ${psi(r.said.psi)}, tested ${psi(r.psi)}`}</title></circle>)}<text x="184" y="356" textAnchor="middle">What we said</text><text transform="translate(20 184) rotate(-90)" textAnchor="middle">What the test showed</text></svg><figcaption>Red lines: the specified strength. On the slanted line, the forecast was exact.</figcaption></figure>
    <details><summary>Each pour in a table</summary><div className="scroll"><table><thead><tr><th>Set</th><th>Said on</th><th>From</th><th>Forecast</th><th>Test</th><th>Off by</th></tr></thead><tbody>{[...s.rows].reverse().map(r => <tr key={r.pour.id}><th scope="row"><Link href={`/app/p/${r.pour.id}`}>{r.pour.label}</Link></th><td>{date(r.said.on_day)}</td><td>{r.said.age} days</td><td>{psi(r.said.psi)}</td><td>{psi(r.psi)}</td><td>{p1(Math.abs(r.said.psi / r.psi - 1))}</td></tr>)}</tbody></table></div></details></section>;
}
