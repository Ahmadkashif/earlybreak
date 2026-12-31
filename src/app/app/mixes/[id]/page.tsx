import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { MixForm } from "@/client/lab";
import { floorOf } from "@/engine/accept";
import { date } from "@/product/clock";
import { learned } from "@/product/mixes";
import { psi } from "@/product/notice";
import { type MixRow, open } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Mix" };
export default async function Page({ params }: PageProps<"/app/mixes/[id]">) {
  const { id } = await params, ws = await pageWorkspace(); if (!ws.data.find<MixRow>("mix", id)) notFound();
  const f = open(ws.data), { m, k, gain, usual, tests, short } = learned(f).find(x => x.m.id === id)!, list = tests.slice(-40), W = 720, H = 280, floor = floorOf(m.fc), hi = Math.max(m.fc * 1.2, ...list.map(t => t.psi)) * 1.03, lo = Math.min(floor, ...list.map(t => t.psi)) * 0.94, X = (i: number) => 78 + ((W - 94) * (i + 0.5)) / list.length, Y = (v: number) => H - 26 - ((H - 40) * (v - lo)) / (hi - lo), n = (v: number) => v.toLocaleString("en-US"), used = f.pours.some(p => p.mix_id === id);
  return <><div className="title"><p><Link href="/app/mixes">Mixes</Link></p><h1>{m.code}</h1><p>{[m.supplier, `${n(m.fc)} psi at ${m.design_age} days`].filter(Boolean).join(", ")}</p></div>
    <section className="facts3"><p><b>{Math.round((gain - 1) * 100)}%</b> gained from day 7 to day {m.design_age}. The rule of thumb says 43%.</p><p><b>{tests.length ? psi(usual) : "No test yet"}</b> {tests.length ? "is a usual test, with recent pours counting more." : "The forecast leans on your other mixes."}</p><p><b>{tests.length ? `${short} of ${tests.length}` : k.pours}</b> {tests.length ? `tests under ${n(m.fc)}.` : "finished pours on file."}</p></section>
    {list.length > 0 && <section aria-labelledby="te"><h2 id="te">Tests at {m.design_age} days</h2><p className="key"><span><i className="k-dot" />one test</span><span><i className="k-line" />average of three in a row on one project</span><span><i className="k-fc" />specified</span></p><figure className="tests"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${list.length} tests from ${psi(Math.min(...list.map(t => t.psi)))} to ${psi(Math.max(...list.map(t => t.psi)))}. The table below has each one.`}><path className="floor" d={`M74 ${Y(floor)}H${W - 10}`} /><path className="spec" d={`M74 ${Y(m.fc)}H${W - 10}`} /><text x="66" y={Y(m.fc) + 5} textAnchor="end">{n(m.fc)}</text><text x="66" y={Y(floor) + 5} textAnchor="end">{n(floor)}</text>{list.map((t, i) => t.average !== null && <path key={`a${t.pour.id}`} className="avg" d={`M${X(i) - (W - 94) / list.length / 2.4} ${Y(t.average)}h${(W - 94) / list.length / 1.2}`} />)}{list.map((t, i) => <circle key={t.pour.id} className={t.low ? "hit bad" : "hit"} cx={X(i)} cy={Y(t.psi)} r="5"><title>{`Set ${t.pour.label}: ${psi(t.psi)}`}</title></circle>)}<text x={X(0)} y={H - 6}>{date(list[0].pour.cast_on)}</text>{list.length > 3 && <text x={X(list.length - 1)} y={H - 6} textAnchor="end">{date(list.at(-1)!.pour.cast_on)}</text>}</svg></figure>
      <details><summary>The same as a table</summary><div className="scroll"><table><thead><tr><th>Set</th><th>Cast</th><th>Test</th><th>Average of three</th></tr></thead><tbody>{[...list].reverse().map(t => <tr key={t.pour.id}><th scope="row"><Link href={`/app/p/${t.pour.id}`}>{t.pour.label}</Link></th><td>{date(t.pour.cast_on)}</td><td data-bad={t.low || undefined}>{psi(t.psi)}</td><td data-bad={t.short || undefined}>{t.average ? psi(t.average) : ""}</td></tr>)}</tbody></table></div></details></section>}
    <section aria-labelledby="mf"><h2 id="mf">Details</h2><MixForm mix={{ id: m.id, code: m.code, supplier: m.supplier, fc: m.fc, design_age: m.design_age, cement: m.cement, slag: m.slag, ash: m.ash, water: m.water, note: m.note }} />{!used && <Do path={`/api/mixes/${id}`} method="DELETE" then="/app/mixes" confirm={`Delete mix ${m.code}?`}>Delete mix</Do>}</section></>;
}
