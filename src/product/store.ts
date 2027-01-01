import { z } from "zod";
import { type Size, stress } from "../engine/accept.ts";
import type { Break, Mix, Pour, Recipe } from "../engine/forecast.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import { standing, usage } from "../server/plans.ts";
import type { Scoped } from "../server/scoped.ts";
import { today, ZONES } from "./clock.ts";
import { DECIDE, REPLY } from "./words.ts";

export type Actor = { id: string; userName: string; data: Scoped; record: (action: string, subject?: string | null, before?: unknown, after?: unknown) => void };
export type LabRow = { id: string; timezone: string; address: string; phone: string; email: string; size: Size; ages: string; watch: number };
export type ProjectRow = { id: string; name: string; number: string; client: string; contractor: string; engineer: string; engineer_email: string; note: string; closed: number; created_at: string };
export type MixRow = { id: string; code: string; supplier: string; fc: number; design_age: number; cement: number | null; slag: number | null; ash: number | null; water: number | null; note: string };
export type PourRow = { id: string; project_id: string; mix_id: string; label: string; place: string; cast_on: string; size: Size; slump: number | null; air: number | null; temp: number | null; ticket: string; note: string; imported: number; decision: Decision | null; decision_note: string; decided_by: string | null; decided_at: string | null; finished_at: string | null; created_at: string };
export type CylinderRow = { id: string; pour_id: string; seq: number; age: number; broken_on: string | null; pounds: number | null; inches: number | null; psi: number | null; fracture: string; note: string; aside: string | null; by_name: string; finished_at: string | null };
export type SaidRow = { id: string; pour_id: string; on_day: string; age: number; psi: number; low: number; high: number; chance: number; thumb: number; ratio: number | null; known: number; later: number };
export type NoticeRow = { id: string; pour_id: string; number: number; state: "open" | "answered" | "replaced" | "withdrawn"; shown: string; made_by: string; sent_to: string | null; sent_at: string | null; answer: Reply | null; answer_name: string | null; answer_note: string | null; answered_at: string | null; /** The day of the answer, by the lab's clock. */ answered_on: string | null; created_at: string };

export const DECISIONS = DECIDE;
export type Decision = keyof typeof DECISIONS;
export const REPLIES = REPLY;
export type Reply = keyof typeof REPLIES;
export const FRACTURES = ["Type 1, cones at both ends", "Type 2, cone at one end", "Type 3, columnar cracks", "Type 4, diagonal", "Type 5, side at an end", "Type 6, pointed end"];

export const every = { limit: 200_000 };
export const labOf = (data: Scoped): LabRow => data.list<LabRow>("lab")[0] ?? data.insert<LabRow>("lab", {});
export const agesOf = (l: LabRow) => JSON.parse(l.ages) as number[];
export const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400_000);
export const recipeOf = (m: MixRow): Recipe | undefined => { const { cement: c, slag = 0, ash = 0, water: w } = m; if (c === null || w === null) return undefined; const b = c + (slag ?? 0) + (ash ?? 0); return b > 0 ? { slag: (slag ?? 0) / b, ash: (ash ?? 0) / b, wb: w / b } : undefined; };
export const counts = (c: CylinderRow) => c.psi !== null && c.broken_on !== null && !c.aside;

/** Results of one set by real age, in order. Cylinders meant for the design age count as that age, a day late or not. */
export function breaksOf(cast: string, cyl: CylinderRow[], T: number, until?: string): Break[] {
  const by = new Map<number, number[]>(); for (const c of cyl) { if (!counts(c) || (until && c.broken_on! > until)) continue; const real = Math.max(1, days(cast, c.broken_on!)), age = c.age === T ? T : real; by.set(age, [...(by.get(age) ?? []), c.psi!]); }
  return [...by].sort((a, b) => a[0] - b[0]).map(([age, l]) => ({ age, psi: l.reduce((a, b) => a + b, 0) / l.length, n: l.length }));
}
/** The strength test: the average at the design age. */
export const testOf = (bs: Break[], T: number) => bs.find(b => b.age === T);

/** Everything on file, read once for a page or a change. */
export interface File { lab: LabRow; now: string; projects: Map<string, ProjectRow>; mixes: Map<string, MixRow>; pours: PourRow[]; cylinders: Map<string, CylinderRow[]> }
export function open(data: Scoped): File {
  const lab = labOf(data), cylinders = new Map<string, CylinderRow[]>(); for (const c of data.list<CylinderRow>("cylinder", { order: "seq", ...every })) { const l = cylinders.get(c.pour_id); if (l) l.push(c); else cylinders.set(c.pour_id, [c]); }
  return { lab, now: today(lab.timezone), projects: new Map(data.list<ProjectRow>("project", every).map(p => [p.id, p])), mixes: new Map(data.list<MixRow>("mix", { order: "code", ...every }).map(m => [m.id, m])), pours: data.list<PourRow>("pour", { order: "cast_on", ...every }).sort((a, b) => a.cast_on.localeCompare(b.cast_on) || a.label.localeCompare(b.label, "en", { numeric: true })), cylinders };
}
/** A mix's last pours are enough to know it. Older ones hardly count. */
export const DEEP = 120;
/** What the engine sees on a day: only breaks made up to then. */
export function mixesAt(f: File, until?: string): { mixes: Mix[]; at: Map<string, number>; pour: Map<string, Pour> } {
  const list = [...f.mixes.values()], at = new Map(list.map((m, i) => [m.id, i])), mixes: Mix[] = list.map(m => ({ fc: m.fc, T: m.design_age, recipe: recipeOf(m), pours: [] })), pour = new Map<string, Pour>(), seen = list.map(() => 0);
  for (let i = f.pours.length - 1; i >= 0; i--) { const p = f.pours[i], k = at.get(p.mix_id)!; if (until && p.cast_on > until) continue; if (seen[k] >= DEEP) continue; const breaks = breaksOf(p.cast_on, f.cylinders.get(p.id) ?? [], mixes[k].T, until).filter(b => b.age <= mixes[k].T); if (!breaks.length) continue; seen[k]++; const x = { breaks }; mixes[k].pours.push(x); pour.set(p.id, x); }
  for (const m of mixes) m.pours.reverse(); return { mixes, at, pour };
}

const text = (max: number) => z.string().trim().max(max, `Use at most ${max} characters`);
const name = (what: string, max = 120) => text(max).min(1, `Write ${what}`);
const num = (lo: number, hi: number, what = "Write a number") => z.coerce.number({ error: what }).min(lo, `Use ${lo.toLocaleString("en-US")} or more`).max(hi, `Use at most ${hi.toLocaleString("en-US")}`);
const maybe = (n: z.ZodType<number>) => z.union([z.literal("").transform(() => null), z.null(), n]);
const mail = z.union([z.literal(""), z.email("Write a full email address").max(200)]);
const flag = z.coerce.boolean().transform(Number);
const Day = z.iso.date("Write a real date");
const AGES = z.array(z.number().int("Use whole days").min(0).max(365, "Use at most 365 days")).min(1, "Plan at least one cylinder").max(24, "Use at most 24 cylinders");
export const LabChange = z.object({ timezone: z.enum(ZONES.map(z => z[0]) as [string, ...string[]]), address: text(300), phone: text(60), email: mail, size: z.enum(["4x8", "6x12"]), ages: AGES, watch: num(0.05, 0.9) }).partial();
const Project = z.object({ name: name("the project's name"), number: text(60), client: text(120), contractor: text(120), engineer: text(120), engineer_email: mail, note: text(2000), closed: flag });
export const ProjectChange = Project.partial(), NewProject = Project.partial().required({ name: true });
const Mix_ = z.object({ code: name("the mix's code", 60), supplier: text(120), fc: num(1000, 20_000, "Write the specified strength in psi").pipe(z.number().int("Use whole psi")), design_age: num(14, 120).pipe(z.number().int("Use whole days")), cement: maybe(num(0, 2000)), slag: maybe(num(0, 2000)), ash: maybe(num(0, 2000)), water: maybe(num(0, 1000)), note: text(2000) });
export const MixChange = Mix_.partial(), NewMix = Mix_.partial().required({ code: true, fc: true });
const Pour_ = z.object({ project_id: z.string().max(64), mix_id: z.string().max(64), label: name("the set number", 60), place: text(200), cast_on: Day, size: z.enum(["4x8", "6x12"]), slump: maybe(num(0, 36)), air: maybe(num(0, 25)), temp: maybe(num(20, 130)), ticket: text(60), note: text(2000) });
export const PourChange = Pour_.partial().extend({ decision: z.enum(Object.keys(DECISIONS) as [Decision, ...Decision[]]).nullable().optional(), decision_note: text(1000).optional() });
export const NewPour = Pour_.partial().required({ project_id: true, mix_id: true, label: true, cast_on: true }).extend({ ages: AGES.optional() });
export const BreakIn = z.object({ broken_on: Day.optional(), pounds: maybe(num(100, 1_000_000)).optional(), psi: maybe(num(100, 30_000)).optional(), inches: maybe(num(3, 7)).optional(), fracture: text(80).optional(), note: text(500).optional(), aside: text(200).nullable().optional(), age: z.coerce.number().int().min(0).max(365).optional(), undo: z.literal(true).optional() });

/** Refuses when the plan has no room for this many new pours. */
export function roomFor(ws: { id: string }, adding = 1) {
  const u = usage(ws.id).find(x => x.name === "pours")!; if (u.used + adding > u.max) throw new Oops(402, `The ${standing(ws.id).plan.name} plan has room for ${u.max.toLocaleString("en-US")} new pours in 30 days, and ${u.used.toLocaleString("en-US")} are used. Choose a bigger plan, or wait until an older one drops out. Old pours with their design-age result are free.`, "plan_limit");
}
/** A new set with its cylinders. */
export function addPour(ws: Actor, v: z.infer<typeof NewPour>, imported = false): PourRow {
  const { ages, ...rest } = v, lab = labOf(ws.data); ws.data.get("project", v.project_id, "That project"); const m = ws.data.get<MixRow>("mix", v.mix_id, "That mix");
  if (!imported && v.cast_on > today(lab.timezone)) throw new Oops(400, "The cast date is in the future.");
  if (taken(ws, v.project_id, v.label)) throw new Oops(409, `This project already has a set ${v.label}.`);
  return db().transaction(() => { const p = ws.data.insert<PourRow>("pour", { size: lab.size, ...rest, imported }); (ages ?? agesOf(lab).map(a => (a === 28 ? m.design_age : a))).forEach((age, seq) => ws.data.insert("cylinder", { pour_id: p.id, seq: seq + 1, age })); return p; })();
}
export const taken = (ws: { id: string }, project: string, label: string, but = "") => !!db().prepare("select 1 from pour where workspace_id = ? and project_id = ? and lower(label) = lower(?) and id <> ?").get(ws.id, project, label, but);
/** The columns to write for a result. A day that is saved already is not checked against today again: after a move to a zone further west it can still be to come. */
export function resultOf(p: PourRow, c: CylinderRow, v: z.infer<typeof BreakIn>, now: string, by: string): Partial<CylinderRow> {
  if (v.undo) return { broken_on: null, pounds: null, inches: null, psi: null, fracture: "", note: "", aside: null, by_name: "" };
  const out: Partial<CylinderRow> = {}; for (const k of ["fracture", "note", "aside"] as const) if (v[k] !== undefined) out[k] = (k === "aside" ? v[k] || null : v[k]) as never;
  if (v.age !== undefined) { if (c.psi !== null && v.age !== c.age) throw new Oops(409, "This cylinder is broken already. Undo the result first."); out.age = v.age; }
  const pounds = v.pounds ?? null, psi = v.psi ?? null;
  if (pounds !== null || psi !== null) {
    const on = v.broken_on ?? c.broken_on ?? now; if (on < p.cast_on || on === p.cast_on) throw new Oops(400, "A cylinder can't be broken before the day after it was cast."); if (on !== c.broken_on && on > now) throw new Oops(400, "That day has not come yet.");
    const inches = v.inches ?? c.inches ?? null, d = inches ?? (p.size === "4x8" ? 4 : 6), got = pounds !== null ? stress(pounds, d) : Math.round(psi! / 10) * 10; if (got < 100 || got > 30_000) throw new Oops(400, `That load gives ${got.toLocaleString("en-US")} psi for a ${p.size.replace("x", " x ")} cylinder. Check the load and the size.`);
    Object.assign(out, { broken_on: on, pounds, inches, psi: got, by_name: by });
  } else if (c.psi !== null && (v.broken_on || v.inches !== undefined)) { const on = v.broken_on ?? c.broken_on!; if (on <= p.cast_on || (on !== c.broken_on && on > now)) throw new Oops(400, "Check the date of the break."); Object.assign(out, { broken_on: on, inches: v.inches ?? null, ...(c.pounds !== null && { psi: stress(c.pounds, v.inches ?? (p.size === "4x8" ? 4 : 6)) }) }); }
  return out;
}
