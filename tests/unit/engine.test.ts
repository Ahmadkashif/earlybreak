import { describe, expect, it } from "vitest";
import { another, floorOf, judge, level, needed, outlook, spread, stress } from "@/engine/accept";
import { type Break, forecast, inverse, learn, type Mix, type Pour, quantile, START, student, study, under } from "@/engine/forecast";

const pour = (e: number, end?: number, age = 7): Pour => ({ breaks: [{ age, psi: e, n: 1 }, ...(end ? [{ age: 28, psi: end, n: 2 }] : [])] });
const mix = (pours: Pour[], fc = 4000, recipe?: Mix["recipe"], T = 28): Mix => ({ fc, T, recipe, pours });
const steady = Array.from({ length: 15 }, (_, i) => { const end = 4700 + 260 * Math.sin(i * 2.1); return pour(end * 0.74 * (1 + 0.02 * Math.cos(i * 3.3)), end); });

describe("the rule, checked by hand", () => {
  it("turns a load into psi", () => { expect(stress(50_265, 4)).toBe(4000); expect(stress(113_097, 6)).toBe(4000); expect(stress(52_800, 4)).toBe(4200); expect(stress(113_097, 6.02)).toBe(3970); });
  it("knows the limit for one test", () => { expect(floorOf(3000)).toBe(2500); expect(floorOf(5000)).toBe(4500); expect(floorOf(6000)).toBe(5400); expect(floorOf(8000)).toBe(7200); });
  it("needs two large or three small cylinders", () => { expect(needed("6x12")).toBe(2); expect(needed("4x8")).toBe(3); });
  it("judges single tests and three in a row", () => {
    const j = judge([4100, 3900, 3980, 4300, 3490, 3500].map((psi, i) => ({ id: `${i}`, psi })), 4000);
    expect(j.map(x => x.average && Math.round(x.average))).toEqual([null, null, 3993, 4060, 3923, 3763]);
    expect(j.map(x => x.short)).toEqual([false, false, true, false, true, true]); expect(j.map(x => x.low)).toEqual([false, false, false, false, true, false]);
  });
});
describe("arithmetic", () => {
  it("has Student's t right against printed tables", () => { expect(quantile(0.9, 6)).toBeCloseTo(1.44, 2); expect(quantile(0.9, 7)).toBeCloseTo(1.415, 2); expect(quantile(0.975, 10)).toBeCloseTo(2.228, 2); expect(student(0, 5)).toBeCloseTo(0.5, 10); expect(student(-2.015, 5)).toBeCloseTo(0.05, 3); });
  it("inverts a matrix", () => { const [[a, b], [c, d]] = inverse([[4, 1], [1, 3]]); expect([a, b, c, d].map(x => +(x * 11).toFixed(6))).toEqual([3, -1, -1, 4]); });
  it("agrees with a simulation for three in a row", () => {
    const k = learn([mix(steady)])[0], f = forecast(k, [{ age: 7, psi: 2950, n: 1 }]), s = spread(f), before = [4100, 4300]; let seed = 7, hits = 0; const u = () => (seed = (seed * 16807) % 2147483647) / 2147483647, n = 40_000;
    for (let i = 0; i < n; i++) { const x = Math.exp(f.mid + f.sd * quantileFast(u(), f.df)); if ((x + before[0] + before[1]) / 3 < 4000) hits++; }
    expect(Math.abs(outlook(f, 4000, before).average! - hits / n)).toBeLessThan(0.03); expect(s.mean).toBeGreaterThan(f.psi);
  });
});
const table = new Map<number, number[]>(); const quantileFast = (p: number, df: number) => { let l = table.get(df); if (!l) { l = Array.from({ length: 1001 }, (_, i) => quantile(Math.min(0.9995, Math.max(0.0005, i / 1000)), df)); table.set(df, l); } const x = p * 1000, i = Math.floor(x); return l[i] + (x - i) * (l[Math.min(1000, i + 1)] - l[i]); };

describe("forecasts", () => {
  it("learns a mix's own gain", () => { const f = forecast(learn([mix(steady)])[0], [{ age: 7, psi: 3480, n: 1 }]); expect(f.psi).toBeGreaterThan(4500); expect(f.psi).toBeLessThan(4900); expect(f.low).toBeLessThan(f.psi); expect(f.high).toBeGreaterThan(f.psi); });
  it("a weaker early break never raises the forecast, and never lowers the chance of ending short", () => { const k = learn([mix(steady)])[0]; let last = Infinity, chance = 0; for (let e = 4200; e >= 2000; e -= 100) { const f = forecast(k, [{ age: 7, psi: e, n: 1 }]), p = under(f, 4000); expect(f.psi).toBeLessThan(last); expect(p).toBeGreaterThan(chance - 0.001); last = f.psi; chance = p; } expect(chance).toBeGreaterThan(0.8); });
  it("the range narrows with a later break and with more history", () => {
    const k = learn([mix(steady)])[0], fresh = learn([mix([])])[0], one: Break[] = [{ age: 7, psi: 3200, n: 1 }], w = (f: { low: number; high: number }) => f.high - f.low;
    expect(w(forecast(k, one))).toBeLessThan(w(forecast(fresh, one))); const a = another(k, one, 14); expect(a.then).toBeLessThan(a.now); expect(a.now).toBeCloseTo(w(forecast(k, one)), 6);
  });
  it("one wild result moves a mix a little, not wildly", () => { const a = learn([mix(steady)])[0], b = learn([mix([...steady, pour(3400, 2000)])])[0]; expect(Math.abs(Math.exp(b.level - a.level) - 1)).toBeLessThan(0.025); });
  it("expects slag to gain more after day 7", () => { const r = (slag: number) => learn([mix([], 4000, { slag, ash: 0, wb: 0.45 })])[0].gain; expect(r(0.5)).toBeGreaterThan(r(0) + 0.1); });
  it("handles design ages of 28, 56 and 90 days, and no break at all", () => { for (const T of [28, 56, 90]) { const k = learn([mix([], 6000, undefined, T)])[0], f = forecast(k, [{ age: 7, psi: 4300, n: 1 }]), g = forecast(k, []); for (const x of [f, g]) { expect(Number.isFinite(x.psi)).toBe(true); expect(x.low).toBeGreaterThan(2000); expect(x.high).toBeLessThan(14_000); } } });
  it("leaves the pour itself out when asked", () => { const odd = pour(2300), m = mix([...steady, odd]), s = study([m]); expect(s(0, odd).level).toBeGreaterThan(s(0).level); expect(s(0, odd).level).toBeCloseTo(learn([mix(steady)])[0].level, 2); });
  it("gives the same answer whatever the order of the mixes", () => { const a = mix(steady), b = mix(steady.slice(0, 5), 5000); expect(learn([a, b])[0].level).toBeCloseTo(learn([b, a])[1].level, 9); });
  it("sorts pours by what they need", () => { const o = (short: number, low = 0, average: number | null = null) => level({ short, low, average }, true, 0.3); expect([o(0.1), o(0.35), o(0.6), o(0.4, 0.25), o(0.1, 0, 0.55)]).toEqual(["fine", "watch", "call", "call", "call"]); expect(level({ short: 0.9, low: 0, average: null }, false, 0.3)).toBe("none"); expect(START.half).toBe(40); });
});
