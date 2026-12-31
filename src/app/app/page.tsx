import type { Metadata } from "next";
import Link from "next/link";
import { floorOf } from "@/engine/accept";
import { addDays, day } from "@/product/clock";
import { pct, psi } from "@/product/notice";
import { type Standing, standings, waiting } from "@/product/outlook";
import { counts, DECISIONS, type NoticeRow, open, REPLIES } from "@/product/store";
import { pageWorkspace } from "@/server/page";
import { Range, Tag } from "@/ui/range";

export const metadata: Metadata = { title: "Pours" };
const ORDER = { call: 0, watch: 1, fine: 2, none: 3 };
export default async function Page() {
  const ws = await pageWorkspace(), f = open(ws.data), all = standings(f, waiting).sort((a, b) => ORDER[a.level] - ORDER[b.level] || b.o.short - a.o.short), look = all.filter(s => s.level === "call" || s.level === "watch"), rest = all.filter(s => !look.includes(s));
  const due = [...f.cylinders].flatMap(([id, l]) => { const p = f.pours.find(x => x.id === id)!; return l.filter(c => c.age > 0 && c.psi === null && !c.aside && addDays(p.cast_on, c.age) <= f.now); }).length, done = standings(f, (p, t) => t && f.cylinders.get(p.id)!.some(c => counts(c) && c.age === f.mixes.get(p.mix_id)!.design_age && c.broken_on! >= addDays(f.now, -14))).reverse();
  const asked = ws.data.list<NoticeRow>("notice", { where: { state: "answered" }, limit: 200_000 }).filter(n => all.some(s => s.pour.id === n.pour_id)), learned = f.pours.length > 0;
  return (
    <>
      <div className="head"><h1>Open pours</h1><p className="acts"><Link className="button" href="/app/breaks">{due ? `${due} ${due === 1 ? "break" : "breaks"} due` : "Breaks due"}</Link><Link className="button plain" href="/app/new">Add a set</Link><Link className="button plain" href="/app/paste">Paste a log</Link></p></div>
      {!learned && <section className="start" aria-labelledby="st"><h2 id="st">Two ways to begin</h2><div><p><Link href="/app/paste"><b>Paste your break log</b></Link>Finished pours teach us how each of your mixes gains strength. Open ones appear here at once. Fifty rows are a fine start.</p><p><Link href="/app/new"><b>Add one set by hand</b></Link>Works too. Until a mix has finished pours of its own, the forecast is wide and says so.</p></div></section>}
      {asked.length > 0 && <section className="heard" aria-labelledby="he"><h2 id="he">Engineers answered</h2><ul>{asked.map(n => <li key={n.id}><Link href={`/app/n/${n.id}`}>Set {all.find(s => s.pour.id === n.pour_id)!.pour.label}</Link> {n.answer_name}: {REPLIES[n.answer!]}.</li>)}</ul></section>}
      {look.length > 0 && <section aria-labelledby="lk"><h2 id="lk">Needs a person</h2><ul className="alerts">{look.map(s => <li key={s.pour.id} data-level={s.level}><div><Tag level={s.level} /><h3><Link href={`/app/p/${s.pour.id}`}>Set {s.pour.label}, {s.pour.place || s.project.name}</Link></h3><p>{s.project.name}, mix {s.mix.code}</p></div><p className="big"><b>{psi(s.f.psi)}</b> expected on day {s.mix.design_age}, specified {s.mix.fc.toLocaleString("en-US")}</p><Range fc={s.mix.fc} {...s.f} /><p>{pct(s.o.short)} chance of ending short, {pct(s.o.low)} of falling under {floorOf(s.mix.fc).toLocaleString("en-US")}. {s.spares ? `${s.spares} ${s.spares === 1 ? "spare" : "spares"} left.` : "No spare left."}</p><p className="decided">{s.pour.decision ? <>{DECISIONS[s.pour.decision]}, says {s.pour.decided_by}</> : <Link href={`/app/p/${s.pour.id}#do`}>Decide what to do</Link>}</p></li>)}</ul></section>}
      {learned && <section aria-labelledby="ot"><h2 id="ot">{look.length ? "The others" : "Waiting for their design-age test"}</h2>{rest.length ? <><p className="key"><span><i className="k-band" />8 times out of 10</span><span><i className="k-dot" />forecast</span><span><i className="k-fc" />specified strength, at the same place for every mix</span></p><ul className="pours">{rest.map(s => <Row key={s.pour.id} s={s} />)}</ul></> : <p className="empty">{look.length ? "No other pour is waiting." : <>No pour is waiting for its test. <Link href="/app/new">Add a set</Link> or <Link href="/app/paste">paste a log</Link>.</>}</p>}</section>}
      {done.length > 0 && <section aria-labelledby="fi"><h2 id="fi">Tested in the last two weeks</h2><ul className="pours done">{done.map(s => <li key={s.pour.id}><b className="tag" data-level={s.judged!.low || s.judged!.short ? "call" : "fine"}>{s.judged!.low ? "Under the limit" : s.judged!.short ? "Average is short" : s.test!.psi < s.mix.fc ? "Short, within the rule" : "Made it"}</b><Link href={`/app/p/${s.pour.id}`}>Set {s.pour.label}, {s.pour.place || s.project.name}</Link><Range fc={s.mix.fc} psi={s.test!.psi} done /><span>{psi(s.test!.psi)}, specified {s.mix.fc.toLocaleString("en-US")}</span></li>)}</ul></section>}
    </>
  );
}
function Row({ s }: { s: Standing }) {
  return <li><Tag level={s.level} /><Link href={`/app/p/${s.pour.id}`}>Set {s.pour.label}, {s.pour.place || s.project.name}</Link>{s.level === "none" ? <span className="none">First break {(() => { const c = s.cylinders.filter(c => c.age && c.psi === null).sort((a, b) => a.age - b.age)[0]; return c ? day(addDays(s.pour.cast_on, c.age)) : "not planned"; })()}</span> : <Range fc={s.mix.fc} {...s.f} />}<span>{s.level === "none" ? `Mix ${s.mix.code}` : `${psi(s.f.psi)}, specified ${s.mix.fc.toLocaleString("en-US")}`}</span></li>;
}
