import type { Metadata } from "next";
import Link from "next/link";
import { Due, type DueSet } from "@/client/lab";
import { addDays, day } from "@/product/clock";
import { open } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Breaks due" };
export default async function Page() {
  const ws = await pageWorkspace(), f = open(ws.data), sets = f.pours.flatMap(p => { const by = new Map<number, { id: string; seq: number }[]>(); for (const c of f.cylinders.get(p.id) ?? []) if (c.age > 0 && c.psi === null && !c.aside) by.set(c.age, [...(by.get(c.age) ?? []), { id: c.id, seq: c.seq }]); const project = f.projects.get(p.project_id)!; return project.closed ? [] : [...by].map(([age, cylinders]) => ({ on: addDays(p.cast_on, age), s: { id: p.id, label: p.label, place: p.place, project: project.name, mix: f.mixes.get(p.mix_id)!.code, size: p.size, age, due: day(addDays(p.cast_on, age)), cylinders } satisfies DueSet })); }).sort((a, b) => a.on.localeCompare(b.on));
  const cut = (name: string, from: string, to: string) => ({ name, sets: sets.filter(x => x.on >= from && x.on <= to).map(x => x.s) }), groups = [cut("Overdue", "0", addDays(f.now, -1)), cut("Today", f.now, f.now), cut("The next seven days", addDays(f.now, 1), addDays(f.now, 7))], shown = groups.filter(g => g.sets.length), later = sets.filter(x => x.on > addDays(f.now, 7)).length;
  return <><div><h1>Breaks due</h1><p className="lead">Type each cylinder at the press. You see at once what it means for day 28.</p></div>
    {shown.length ? <Due groups={shown} today={f.now} /> : <p className="empty">Nothing is due in the next seven days. {f.pours.length ? "" : <Link href="/app/new">Add a set</Link>}</p>}
    {later > 0 && <p className="hint">{later} more {later === 1 ? "break is" : "breaks are"} planned after that. Spares are on the page of their set.</p>}</>;
}
