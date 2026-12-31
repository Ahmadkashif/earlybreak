import type { Metadata } from "next";
import Link from "next/link";
import { MixForm } from "@/client/lab";
import { learned } from "@/product/mixes";
import { psi } from "@/product/notice";
import { open } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Mixes" };
export default async function Page() {
  const ws = await pageWorkspace(), list = learned(open(ws.data)), top = Math.max(1.5, ...list.map(x => x.gain));
  return <><div><h1>Mixes</h1><p className="lead">Every mix gains strength at its own speed. This is what your own breaks say.</p></div>
    {list.length ? <div className="scroll"><table className="mixes"><thead><tr><th>Mix</th><th>Specified</th><th>From day 7 to the design age</th><th>Usual test</th><th>Short tests</th></tr></thead><tbody>{list.map(({ m, k, gain, usual, tests, short }) => <tr key={m.id}><th scope="row"><Link href={`/app/mixes/${m.id}`}>{m.code}</Link><small>{m.supplier}</small></th><td>{m.fc.toLocaleString("en-US")} psi<small>at {m.design_age} days</small></td><td><span className="gain" aria-hidden="true"><i style={{ width: `${100 / top}%` }} /><i style={{ width: `${(100 * (gain - 1)) / top}%` }} /></span>gains {Math.round((gain - 1) * 100)}%{k.pours < 5 && <small>mostly from your other mixes, {k.pours} finished</small>}</td><td>{tests.length ? psi(usual) : "None yet"}</td><td>{tests.length ? `${short} of ${tests.length}` : ""}</td></tr>)}</tbody></table></div> : <p className="empty">No mixes yet. They come in with your log, or add one here.</p>}
    <details className="tool" open={!list.length}><summary>Add a mix</summary><MixForm /></details></>;
}
