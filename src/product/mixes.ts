/** What the lab's breaks say about each mix. */
import { type Known, reach, study } from "../engine/forecast.ts";
import { verdicts } from "./outlook.ts";
import { type File, mixesAt, type MixRow, type PourRow } from "./store.ts";
export interface Learned { m: MixRow; k: Known; /** design age over day 7 */ gain: number; usual: number; tests: { pour: PourRow; psi: number; average: number | null; low: boolean; short: boolean }[]; short: number }
export function learned(f: File): Learned[] {
  const { mixes, at } = mixesAt(f), know = study(mixes), done = verdicts(f);
  return [...f.mixes.values()].map(m => { const k = know(at.get(m.id)!), tests = f.pours.flatMap(pour => { const j = pour.mix_id === m.id ? done.get(pour.id) : undefined; return j ? [{ pour, psi: j.psi, average: j.average, low: j.low, short: j.short }] : []; }); return { m, k, gain: Math.exp(k.gain * reach(7, m.design_age)), usual: Math.exp(k.level), tests, short: tests.filter(t => t.psi < m.fc).length }; });
}
