/** The acceptance rule for cylinder tests, and what a forecast means for it. The rule is in rules/acceptance.json with its source. */
import rule from "../../rules/acceptance.json" with { type: "json" };
import { type Break, type Forecast, forecast, type Known, under } from "./forecast.ts";
export { rule };
export type Size = "4x8" | "6x12";
export const SIZES: Record<Size, { name: string; inches: number }> = { "4x8": { name: "4 x 8 in", inches: 4 }, "6x12": { name: "6 x 12 in", inches: 6 } };
/** Load at failure over the area of the end, to the nearest 10 psi. */
export const stress = (pounds: number, inches: number) => Math.round(pounds / ((Math.PI / 4) * inches ** 2) / 10) * 10;
/** The lowest that one test may be. */
export const floorOf = (fc: number) => (fc <= rule.low_until_psi ? fc - rule.below_by_psi : fc * (1 - rule.below_by_share));
/** A strength test is the average of at least this many cylinders. */
export const needed = (size: Size) => rule.cylinders[size];
export interface Tested { id: string; psi: number }
export interface Judged extends Tested { average: number | null; low: boolean; short: boolean }
/** Tests of one mix on one project, in the order they were cast. */
export function judge(tests: Tested[], fc: number): Judged[] {
  return tests.map((t, i) => { const average = i >= rule.average_of - 1 ? tests.slice(i - rule.average_of + 1, i + 1).reduce((s, x) => s + x.psi, 0) / rule.average_of : null; return { ...t, average, low: t.psi < floorOf(fc), short: average !== null && average < fc }; });
}
/** Mean and spread of a forecast in psi. */
export const spread = (f: Forecast) => { const v = (f.sd ** 2 * f.df) / Math.max(1, f.df - 2), mean = Math.exp(f.mid + v / 2); return { mean, sd: mean * Math.sqrt(Math.exp(v) - 1) }; };
const bell = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp((-x * x) / 2); return x > 0 ? (1 + y) / 2 : (1 - y) / 2; };
export interface Outlook { /** under the specified strength */ short: number; /** under the limit for one test */ low: number; /** this test and the two before it average under the specified strength */ average: number | null }
/** The two tests before this one: a result in psi, or a forecast. */
export function outlook(f: Forecast, fc: number, before: (number | Forecast)[] = []): Outlook {
  let average: number | null = null;
  if (before.length === rule.average_of - 1) { const all = [f, ...before].map(b => (typeof b === "number" ? { mean: b, sd: 0 } : spread(b))), m = all.reduce((s, x) => s + x.mean, 0) / all.length, sd = Math.sqrt(all.reduce((s, x) => s + x.sd ** 2, 0)) / all.length; average = bell((fc - m) / sd); }
  return { short: under(f, fc), low: under(f, floorOf(fc)), average };
}
export type Level = "call" | "watch" | "fine" | "none";
/** `watch` is the lab's own line: the chance of ending short at which a pour gets attention. */
export function level(o: Outlook, tested: boolean, watch: number): Level {
  if (!tested) return "none"; if (o.short >= 0.5 || o.low >= 0.2 || (o.average ?? 0) >= 0.5) return "call"; return o.short >= watch || (o.average ?? 0) >= watch ? "watch" : "fine";
}
/** What one more early break of a spare would do: the width of the range now, and with it. */
export function another(k: Known, breaks: Break[], age: number, n = 2): { now: number; then: number } {
  const f = forecast(k, breaks, n), g = Math.sqrt(k.T / age) - 1, guess = Math.exp(f.mid - (Math.sqrt(k.T / breaks[breaks.length - 1].age) - 1 ? (g / (Math.sqrt(k.T / breaks[breaks.length - 1].age) - 1)) * (f.mid - Math.log(breaks[breaks.length - 1].psi)) : 0)), h = forecast(k, [...breaks, { age, psi: guess, n: 1 }], n);
  return { now: f.high - f.low, then: h.high - h.low };
}
