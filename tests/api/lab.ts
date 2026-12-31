import { addDays } from "@/product/clock";
import { db } from "@/server/db";
import type { Person } from "./helpers";
type R = Record<string, unknown>;
export type Cyl = { id: string; seq: number; age: number; psi: number | null; broken_on: string | null };
/** A date some days back, by the lab's own clock. */
export const ago = (n: number) => addDays(new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date()), -n);
export const job = async (p: Person, name = "Mill House", extra: R = {}): Promise<string> => (await p.ok("POST", "/api/projects", { name, ...extra })).project.id;
let n = 0;
export const mixOf = async (p: Person, code = `M-${++n}`, extra: R = {}): Promise<string> => (await p.ok("POST", "/api/mixes", { code, fc: 4000, ...extra })).mix.id;
export const pour = async (p: Person, project: string, mix: string, label = `S-${++n}`, cast = ago(8), extra: R = {}): Promise<string> => (await p.ok("POST", "/api/pours", { project_id: project, mix_id: mix, label, cast_on: cast, ...extra })).pour.id;
export const cylinders = (id: string) => db().prepare("select * from cylinder where pour_id = ? order by seq").all(id) as Cyl[];
export const broke = async (p: Person, id: string, age: number, psi: number, on?: string) => { const c = cylinders(id).find(c => c.age === age && c.psi === null)!; return p.ok("PATCH", `/api/cylinders/${c.id}`, { psi, ...(on && { broken_on: on }) }); };
/** A pour with a weak early break and the notice about it. */
export async function notice(p: Person, name = "Mill House") { const project = await job(p, name, { engineer: "Elena Voss" }), id = await pour(p, project, await mixOf(p)); await broke(p, id, 7, 2200, ago(1)); return { project, pour: id, notice: (await p.ok("POST", `/api/pours/${id}/notice`, { note: "SECRET-A" })).notice }; }
export const link = async (p: Person, id: string): Promise<string> => (await p.ok("POST", "/api/shares", { kind: "notice", id, do: "make" })).link.url.split("/s/")[1];
/** An old log: finished sets of one mix, `gain` times stronger at 28 days than at 7. */
export const oldLog = (count: number, { mix = "4000-A", gain = 1.4, seven = (i: number) => 3300 + ((i * 137) % 400), from = 200 } = {}) => ["Set\tProject\tMix\tSpecified psi\tCast\tLocation\t7-day\t28-day", ...Array.from({ length: count }, (_, i) => { const s = Math.round(seven(i) / 10) * 10, d = Math.round((s * gain * (1 + (((i * 7) % 5) - 2) / 100)) / 10) * 10; return `L${i + 1}\tOld Mill\t${mix}\t4000\t${ago(from - i * 3)}\tBay ${i + 1}\t${s}\t${d - 40} / ${d} / ${d + 40}`; })].join("\n");
