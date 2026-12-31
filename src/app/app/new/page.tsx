import type { Metadata } from "next";
import Link from "next/link";
import { PourForm } from "@/client/lab";
import { today } from "@/product/clock";
import { agesOf, every, labOf, type MixRow, type PourRow, type ProjectRow } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a set" };
export default async function Page({ searchParams }: PageProps<"/app/new">) {
  const ws = await pageWorkspace(), q = await searchParams, lab = labOf(ws.data), last = ws.data.list<PourRow>("pour", { order: "created_at", desc: true, limit: 1 })[0], one = (v: unknown) => (typeof v === "string" ? v : undefined);
  return <div className="narrow"><div><h1>Add a set</h1><p>One set of cylinders from one truck. For many at once, <Link href="/app/paste">paste a log</Link>.</p></div><PourForm projects={ws.data.list<ProjectRow>("project", { order: "name", ...every }).filter(p => !p.closed).map(p => [p.id, p.name])} mixes={ws.data.list<MixRow>("mix", { order: "code", ...every }).map(m => [m.id, `${m.code}, ${m.fc.toLocaleString("en-US")} psi`])} today={today(lab.timezone)} size={lab.size} ages={agesOf(lab)} pick={{ project: one(q.project) ?? last?.project_id, mix: one(q.mix) ?? last?.mix_id }} /></div>;
}
