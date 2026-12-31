import type { Metadata } from "next";
import Link from "next/link";
import { ProjectForm } from "@/client/lab";
import { standings } from "@/product/outlook";
import { open } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Projects" };
export default async function Page() {
  const ws = await pageWorkspace(), f = open(ws.data), all = standings(f), list = [...f.projects.values()].sort((a, b) => a.closed - b.closed || a.name.localeCompare(b.name));
  return <><div><h1>Projects</h1><p className="lead">Who the engineer is, and how the tests on each project stand.</p></div>
    {list.length ? <ul className="projects">{list.map(p => { const s = all.filter(x => x.project.id === p.id), done = s.filter(x => x.test), low = done.filter(x => x.judged!.low || x.judged!.short).length, look = s.filter(x => !x.test && (x.level === "call" || x.level === "watch")).length; return <li key={p.id} data-closed={p.closed || undefined}><h2><Link href={`/app/projects/${p.id}`}>{p.name}</Link></h2><p>{[p.number, p.contractor, p.engineer && `engineer ${p.engineer}`].filter(Boolean).join(", ")}</p><div className="lot" aria-hidden="true">{s.map(x => <i key={x.pour.id} data-is={x.test ? (x.judged!.low || x.judged!.short ? "bad" : "ok") : x.level === "call" || x.level === "watch" ? "look" : "wait"} />)}</div><p>{done.length} tested, {s.length - done.length} waiting{low ? `. ${low} did not meet the rule` : ""}{look ? `. ${look} ${look === 1 ? "needs" : "need"} a person` : ""}{p.closed ? ". Closed" : ""}</p></li>; })}</ul> : <p className="empty">No projects yet. They come in with your log, or add one here.</p>}
    <details className="tool" open={!list.length}><summary>Add a project</summary><ProjectForm /></details></>;
}
