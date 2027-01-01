/** The notice to the engineer: frozen when it is made, answered by link. */
import { z } from "zod";
import { floorOf, needed, rule } from "../engine/accept.ts";
import { type Break, forecast, type Known } from "../engine/forecast.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import { nowIso, today } from "./clock.ts";
import { standings } from "./outlook.ts";
import { type Actor, breaksOf, type Decision, every, type NoticeRow, open, type Reply, REPLIES, testOf } from "./store.ts";

export interface Curve { age: number; mid: number; low: number; high: number }
export interface Shown { lab: { name: string; address: string; phone: string; email: string }; project: string; number: string; engineer: string; contractor: string; set: string; place: string; ticket: string; mix: string; supplier: string; fc: number; T: number; floor: number; cast: string; made: string; due: string; breaks: { age: number; psi: number; n: number }[]; psi: number; low: number; high: number; short: number; under: number; average: number | null; before: { value: number; tested: boolean }[]; pours: number; curve: Curve[]; plan: Decision | null; planNote: string; spares: number; note: string }
export const shownOf = (n: NoticeRow) => JSON.parse(n.shown) as Shown;
export const NewNotice = z.object({ note: z.string().trim().max(2000, "Use at most 2,000 characters").default("") });
/** The strength at each age, with its range. */
export function curveOf(k: Known, breaks: Break[], n: number): Curve[] { const T = k.T; return [1, 2, 3, 4, 5, 6, 7, 9, 11, 14, 17, 21, 25, 28, 35, 42, 56, 70, 90, 120].filter(a => a < T).concat(T).map(age => { const f = forecast(k, breaks, n, undefined, age); return { age, mid: f.psi, low: f.low, high: f.high }; }); }
export const round = (x: number) => Math.round(x / 10) * 10;
/** "about 58%", never 0 or 100. */
export const pct = (p: number) => (p < 0.01 ? "under 1%" : p > 0.99 ? "over 99%" : `${Math.round(p * 100)}%`);
export const psi = (x: number) => `${round(x).toLocaleString("en-US")} psi`;

export function makeNotice(ws: Actor & { name: string }, id: string, given: z.infer<typeof NewNotice>): NoticeRow {
  ws.data.get("pour", id, "That pour"); const f = open(ws.data), s = standings(f, p => p.id === id)[0]; if (s.test) throw new Oops(409, "This pour has its design-age test already. There is nothing to forecast."); if (!s.early.length) throw new Oops(400, "Type the first early break before you write to the engineer.");
  const { pour: p, mix: m, project: j } = s, shown: Shown = { lab: { name: ws.name, address: f.lab.address, phone: f.lab.phone, email: f.lab.email }, project: j.name, number: j.number, engineer: j.engineer, contractor: j.contractor, set: p.label, place: p.place, ticket: p.ticket, mix: m.code, supplier: m.supplier, fc: m.fc, T: m.design_age, floor: floorOf(m.fc), cast: p.cast_on, made: f.now, due: s.due, breaks: s.early.map(b => ({ age: b.age, psi: round(b.psi), n: b.n })), psi: s.f.psi, low: s.f.low, high: s.f.high, short: s.o.short, under: s.o.low, average: s.o.average, before: s.before.map(b => (typeof b === "number" ? { value: b, tested: true } : { value: round(b.psi), tested: false })), pours: f.pours.filter(q => q.mix_id === m.id && q.id !== p.id && testOf(breaksOf(q.cast_on, f.cylinders.get(q.id) ?? [], m.design_age), m.design_age)).length, curve: curveOf(s.known, s.early, needed(p.size)), plan: p.decision, planNote: p.decision_note, spares: s.spares, note: given.note };
  return db().transaction(() => {
    db().prepare("update notice set state = 'replaced' where workspace_id = ? and pour_id = ? and state in ('open', 'answered')").run(ws.id, id); const number = ((db().prepare("select max(number) n from notice where workspace_id = ?").get(ws.id) as { n: number | null }).n ?? 0) + 1;
    const n = ws.data.insert<NoticeRow>("notice", { pour_id: id, number, shown, made_by: ws.userName, created_at: nowIso() }); ws.record("notice.made", `Set ${p.label}, notice ${number}`); return n;
  })();
}
export const noticesOf = (data: Scoped, pour?: string) => data.list<NoticeRow>("notice", { where: pour ? { pour_id: pour } : {}, order: "number", desc: true, ...every });
export const Answer = z.object({ answer: z.enum(Object.keys(REPLIES) as [Reply, ...Reply[]], { error: "Choose one of the answers" }), name: z.string().trim().min(1, "Write your name").max(100), note: z.string().trim().max(2000).default("") });
export function answerNotice(workspace: string, n: NoticeRow, a: z.infer<typeof Answer>) {
  if (n.state === "replaced") throw new Oops(409, "There is a newer notice for this pour. Ask the lab for its link."); if (n.state === "withdrawn") throw new Oops(409, "The lab has withdrawn this notice.");
  const zone = (db().prepare("select timezone from lab where workspace_id = ?").get(workspace) as { timezone: string } | undefined)?.timezone ?? "America/New_York";
  db().prepare("update notice set state = 'answered', answer = ?, answer_name = ?, answer_note = ?, answered_at = ?, answered_on = ? where id = ? and workspace_id = ?").run(a.answer, a.name, a.note, nowIso(), today(zone), n.id, workspace);
}
export const STATEMENT = (s: Pick<Shown, "T">) => `This is a forecast, not a test result. The ${s.T}-day test decides whether the concrete is accepted. Nothing here says that a structure is safe to load, or that it is not.`;
export const ruleText = (s: Pick<Shown, "fc" | "floor">) => `${rule.standard}: the average of any three tests in a row must be at least ${s.fc.toLocaleString("en-US")} psi, and no single test may be under ${s.floor.toLocaleString("en-US")} psi.`;
