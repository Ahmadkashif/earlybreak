import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { ProjectForm } from "@/client/lab";
import { rule } from "@/engine/accept";
import { date } from "@/product/clock";
import { pct, psi } from "@/product/notice";
import { standings } from "@/product/outlook";
import { open, type ProjectRow } from "@/product/store";
import { pageWorkspace } from "@/server/page";
import { Tag } from "@/ui/range";
export const metadata: Metadata = { title: "Project" };
export default async function Page({ params }: PageProps<"/app/projects/[id]">) {
  const { id } = await params, ws = await pageWorkspace(), p = ws.data.find<ProjectRow>("project", id); if (!p) notFound(); const list = standings(open(ws.data), x => x.project_id === id), mixes = [...new Map(list.map(s => [s.mix.id, s.mix])).values()];
  return <><div className="title"><p><Link href="/app/projects">Projects</Link></p><h1>{p.name}</h1><p>{[p.number, p.client, p.contractor, p.engineer && `engineer ${p.engineer}`].filter(Boolean).join(", ")}</p></div>
    {mixes.map(m => { const rows = list.filter(s => s.mix.id === m.id).reverse(); return <section key={m.id} aria-label={`Mix ${m.code}`}><h2>{m.code}, {m.fc.toLocaleString("en-US")} psi</h2><div className="scroll"><table><thead><tr><th>Set</th><th>Cast</th><th>Test at {m.design_age} days</th><th>Average of three</th></tr></thead><tbody>{rows.map(s => <tr key={s.pour.id}><th scope="row"><Link href={`/app/p/${s.pour.id}`}>{s.pour.label}</Link><small>{s.pour.place}</small></th><td className="day">{date(s.pour.cast_on)}</td><td data-bad={s.judged?.low || undefined}>{s.test ? <>{psi(s.test.psi)}{s.judged!.low && <small>under the limit for one test</small>}{!s.enough && <small>not all cylinders are broken</small>}</> : <><Tag level={s.level} />{s.early.length > 0 && <small>{pct(s.o.short)} chance of ending short</small>}</>}</td><td data-bad={s.judged?.short || undefined}>{s.judged?.average ? psi(s.judged.average) : ""}{s.judged?.short && <small>under {m.fc.toLocaleString("en-US")}</small>}</td></tr>)}</tbody></table></div></section>; })}
    {!list.length && <p className="empty">No sets on this project yet. <Link href={`/app/new?project=${id}`}>Add one</Link></p>}<p className="hint">Judged by <a href={rule.source}>{rule.standard}</a>, mix by mix in the order they were cast. The project&apos;s own specification can ask for more.</p>
    <section aria-labelledby="pf"><h2 id="pf">Details</h2><ProjectForm project={{ id: p.id, name: p.name, number: p.number, client: p.client, contractor: p.contractor, engineer: p.engineer, engineer_email: p.engineer_email, note: p.note }} /><p className="acts"><Do path={`/api/projects/${id}`} method="PATCH" body={{ closed: !p.closed }}>{p.closed ? "Open the project again" : "Close the project"}</Do>{ws.role === "owner" && <Do path={`/api/projects/${id}`} method="DELETE" then="/app/projects" confirm={`Delete ${p.name} with its ${list.length} sets, breaks and notices? This can't be undone.`}>Delete project</Do>}</p><p className="hint">Closing hides its breaks from the due list. Everything stays on file.</p></section></>;
}
