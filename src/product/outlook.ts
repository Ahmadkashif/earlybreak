/** Where each pour stands, and the forecasts that are stored for the score. */
import { type Judged, judge, type Level, level, needed, type Outlook, outlook } from "../engine/accept.ts";
import { type Break, type Forecast, forecast, type Known, study } from "../engine/forecast.ts";
import type { Scoped } from "../server/scoped.ts";
import { addDays } from "./clock.ts";
import { breaksOf, counts, type CylinderRow, days, type File, mixesAt, type MixRow, type PourRow, type ProjectRow, type SaidRow, testOf } from "./store.ts";

export interface Standing { pour: PourRow; mix: MixRow; project: ProjectRow; cylinders: CylinderRow[]; breaks: Break[]; test: Break | undefined; judged: Judged | null; enough: boolean; early: Break[]; known: Known; f: Forecast; o: Outlook; level: Level; due: string; spares: number; before: (number | Forecast)[] }
/** Every pour, or only the open ones, with a forecast for those that wait for their design-age test. */
export function standings(file: File, pick: (p: PourRow, done: boolean, waiting: boolean) => boolean = () => true): Standing[] {
  const { mixes, at, pour } = mixesAt(file), know = study(mixes), judged = verdicts(file), out: Standing[] = [], memo = new Map<string, Forecast>();
  const tell = (p: PourRow, m: MixRow, early: Break[]) => { let f = memo.get(p.id); if (!f) { f = forecast(know(at.get(m.id)!, pour.get(p.id)), early, needed(p.size)); memo.set(p.id, f); } return f; };
  const line = new Map<string, PourRow[]>(); for (const p of file.pours) { const k = `${p.project_id} ${p.mix_id}`; line.set(k, [...(line.get(k) ?? []), p]); }
  for (const p of file.pours) {
    const m = file.mixes.get(p.mix_id)!, project = file.projects.get(p.project_id)!, cyl = file.cylinders.get(p.id) ?? [], breaks = breaksOf(p.cast_on, cyl, m.design_age), test = testOf(breaks, m.design_age); if (!pick(p, !!test, cyl.some(c => c.age > 0 && c.psi === null && !c.aside))) continue;
    const early = breaks.filter(b => b.age < m.design_age), known = know(at.get(m.id)!, pour.get(p.id)), f = tell(p, m, early), row = line.get(`${p.project_id} ${p.mix_id}`)!, i = row.indexOf(p);
    const before = row.slice(Math.max(0, i - 2), i).map(q => { const bs = breaksOf(q.cast_on, file.cylinders.get(q.id) ?? [], m.design_age), t = testOf(bs, m.design_age); return t ? Math.round(t.psi) : tell(q, m, bs); }), o = outlook(f, m.fc, before);
    out.push({ pour: p, mix: m, project, cylinders: cyl, breaks, test, judged: judged.get(p.id) ?? null, enough: !test || test.n >= needed(p.size), early, known, f, o, level: level(o, early.length > 0, file.lab.watch), due: addDays(p.cast_on, m.design_age), spares: cyl.filter(c => c.age === 0 && c.psi === null && !c.aside).length, before });
  }
  return out;
}
/** Pours on the board: no design-age test yet, and cylinders still waiting. */
export const waiting = (_: PourRow, done: boolean, still: boolean) => !done && still;
/** Finished tests judged by the rule, project by project and mix by mix. */
export function verdicts(file: File): Map<string, Judged> {
  const by = new Map<string, { id: string; psi: number; fc: number }[]>(); for (const p of file.pours) { const m = file.mixes.get(p.mix_id)!, t = testOf(breaksOf(p.cast_on, file.cylinders.get(p.id) ?? [], m.design_age), m.design_age); if (!t) continue; const k = `${p.project_id} ${p.mix_id}`; by.set(k, [...(by.get(k) ?? []), { id: p.id, psi: Math.round(t.psi / 10) * 10, fc: m.fc }]); }
  return new Map([...by.values()].flatMap(l => judge(l, l[0].fc)).map(j => [j.id, j]));
}
/** What the file could teach on a day. Many sets of a pasted log share their days, so each day is learned once. */
const learned = new WeakMap<File, Map<string, ReturnType<typeof mixesAt> & { know: ReturnType<typeof study> }>>();
function knownOn(file: File, day: string) {
  let of = learned.get(file); if (!of) learned.set(file, (of = new Map())); let got = of.get(day);
  if (!got) { const then = mixesAt(file, day); of.set(day, (got = { ...then, know: study(then.mixes) })); }
  return got;
}
/** The forecast that could have been made on a day, with only what was known then. Null when there was no early break yet. */
export function sayOn(file: File, p: PourRow, day: string): Omit<SaidRow, "id" | "pour_id" | "later"> | null {
  const m = file.mixes.get(p.mix_id)!, cyl = file.cylinders.get(p.id) ?? [], T = m.design_age, bs = breaksOf(p.cast_on, cyl, T, day); if (!bs.length || testOf(bs, T)) return null;
  const { mixes, at, pour, know } = knownOn(file, day), i = at.get(m.id)!, self = pour.get(p.id), mine = mixes[i].pours.filter(x => x !== self), k = know(i, self), f = forecast(k, bs, needed(p.size)), last = bs.at(-1)!;
  const same = mine.flatMap(x => { const e = x.breaks.find(b => Math.abs(b.age - last.age) <= 1 && b.age < T), t = testOf(x.breaks, T); return e && t ? [t.psi / e.psi] : []; });
  return { on_day: day, age: last.age, psi: f.psi, low: f.low, high: f.high, chance: outlook(f, m.fc).short, thumb: last.psi / (last.age === 7 ? 0.7 : curve(last.age, T)), ratio: same.length ? (last.psi * same.reduce((a, b) => a + b, 0)) / same.length : null, known: mine.filter(x => testOf(x.breaks, T)).length };
}
/** The rule of thumb for other days than the seventh: a line on the logarithm of age from 70 percent at day 7 to 100 percent at the design age. */
const curve = (age: number, T: number) => Math.max(0.2, 0.7 + (0.3 * Math.log(age / 7)) / Math.log(T / 7));
/** Stores the forecast of each day on which this pour had an early break. Days that were stored are only replaced when their own breaks changed. */
export function keep(data: Scoped, file: File, p: PourRow, days: string[], later = false) {
  for (const day of days) { const s = sayOn(file, p, day), old = data.list<SaidRow>("said", { where: { pour_id: p.id, on_day: day } })[0]; if (old) data.remove("said", old.id); if (s) data.insert("said", { ...s, pour_id: p.id, later: later || (old?.later ?? 0) || days_(day, file.now) > 2 }); }
}
const days_ = days;
export const earlyDays = (p: PourRow, m: MixRow, cyl: CylinderRow[]) => [...new Set(cyl.filter(c => counts(c) && c.age !== m.design_age && days(p.cast_on, c.broken_on!) < m.design_age).map(c => c.broken_on!))].sort();

export interface Score { n: number; ours: number; thumb: number; ratio: number | null; ratioN: number; oursThere: number; held: number; shorts: number; flagged: number; caught: number; thumbCaught: number; rows: { pour: PourRow; said: SaidRow; psi: number; fc: number }[] }
/** Forecasts from each pour's first early break against its design-age test. */
export function score(file: File, said: SaidRow[], later: boolean): Score | null {
  const first = new Map<string, SaidRow>(); for (const s of said) if (!!s.later === later && (!first.has(s.pour_id) || first.get(s.pour_id)!.on_day > s.on_day)) first.set(s.pour_id, s);
  const done = verdicts(file), rows = file.pours.flatMap(pour => { const s = first.get(pour.id), j = done.get(pour.id); return s && j ? [{ pour, said: s, psi: j.psi, fc: file.mixes.get(pour.mix_id)!.fc }] : []; }); if (!rows.length) return null;
  const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, off = (x: number, y: number) => Math.abs(x / y - 1), r = rows.filter(x => x.said.ratio !== null), flags = rows.filter(x => x.said.chance >= file.lab.watch), shorts = rows.filter(x => x.psi < x.fc), thumb = [...rows].sort((a, b) => a.said.thumb / a.fc - b.said.thumb / b.fc).slice(0, flags.length);
  return { n: rows.length, ours: mean(rows.map(x => off(x.said.psi, x.psi))), thumb: mean(rows.map(x => off(x.said.thumb, x.psi))), ratio: r.length ? mean(r.map(x => off(x.said.ratio!, x.psi))) : null, ratioN: r.length, oursThere: r.length ? mean(r.map(x => off(x.said.psi, x.psi))) : 0, held: rows.filter(x => x.psi >= x.said.low && x.psi <= x.said.high).length, shorts: shorts.length, flagged: flags.length, caught: flags.filter(x => x.psi < x.fc).length, thumbCaught: thumb.filter(x => x.psi < x.fc).length, rows };
}
