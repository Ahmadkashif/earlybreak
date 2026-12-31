/**
 * node bench/labs.ts dev|held. Made-up labs, one pour after another, each forecast made with only what was known that day.
 * No lab publishes its break book with 7-day and 28-day results side by side. The scatter follows 958 cylinders from
 * building sites in Florida (R. Antunes, CivilEng 2022, 3(1), 51-65, CC BY 4.0): pours of one mix differ by 7 to 10 percent
 * at 28 days, cylinders of one set by 3 to 5 percent, and some early breaks are far off. Rules the program doesn't know:
 * in one world strength gain is a fixed amount in psi, in one it follows the square root of the early strength; summer pours
 * gain less later; the cement changes now and then; some cylinders are damaged.
 */
import { type Break, forecast, learn, type Mix, type Pour, under } from "../src/engine/forecast.ts";
const part = process.argv[2] === "held" ? "held" : "dev", LABS = part === "held" ? 200 : 80, FIRST = part === "held" ? 5_000_000 : 100;
function dice(seed: number) { let a = seed >>> 0; const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); return { u, z, one: <T,>(l: readonly T[]) => l[Math.floor(u() * l.length)] }; }
type World = "ratio" | "psi" | "root"; const WORLDS: World[] = ["ratio", "psi", "root"], mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
interface One { mix: number; day: number; early: Break; end: number; fc: number }
/** One lab: 4 to 8 mixes, 150 pours over about ten months. */
function lab(seed: number, w: World) {
  const d = dice(seed), mixes = Array.from({ length: 4 + Math.floor(d.u() * 5) }, () => { const fc = d.one([3000, 4000, 4000, 4000, 5000, 5000, 6000, 8000]), slag = d.u() < 0.3 ? 0.2 + 0.4 * d.u() : 0, ash = !slag && d.u() < 0.5 ? 0.15 + 0.15 * d.u() : 0; return { fc, slag, ash, over: 0.19 + 0.08 * d.z(), cv: 0.07 + 0.04 * d.u(), gain: Math.max(0.08, 0.27 + 0.07 * d.z() + 0.3 * slag + 0.2 * ash - 0.08 * Math.log(fc / 4000)), share: d.u() + 0.2 }; });
  const all = mixes.reduce((s, m) => s + m.share, 0), test = 0.03 + 0.02 * d.u(), wob = 0.03 + 0.05 * d.u(), shift = mixes.map(() => 0), pours: One[] = [];
  for (let i = 0; i < 150; i++) {
    const day = i * 2; let x = d.u() * all, k = 0; while ((x -= mixes[k].share) > 0 && k < mixes.length - 1) k++; const m = mixes[k];
    if (d.u() < 0.03) shift.forEach((_, j) => (shift[j] = 0.7 * shift[j] + 0.05 * d.z()));
    const real = Math.log(m.fc) + m.over + shift[k] + m.cv * d.z(), season = 0.05 * Math.sin((2 * Math.PI * (day + 40)) / 365), age = d.u() < 0.12 ? 3 : 7, g7 = m.gain + wob * d.z() + season, S = Math.exp(real); let e: number;
    if (w === "ratio") e = S * Math.exp(-g7 * (age === 7 ? 1 : 2.1)); else if (w === "psi") e = Math.max(0.2 * S, S - m.fc * Math.exp(m.over) * (1 - Math.exp(-g7)) * (age === 7 ? 1 : 1.75)); else { const K = 72 * m.gain * Math.exp(wob * d.z() * 3 + season) * (age === 7 ? 1 : 2.1), y = (-K + Math.sqrt(K * K + 4 * S)) / 2; e = y * y; }
    const cyl = (n: number, s: number) => mean(Array.from({ length: n }, () => s * Math.exp(test * d.z() - (d.u() < 0.02 ? 0.5 * d.u() : 0))));
    pours.push({ mix: k, day, fc: m.fc, early: { age, psi: Math.round(cyl(1, e) / 10) * 10, n: 1 }, end: Math.round(cyl(2, S) / 10) * 10 });
  }
  return { mixes, pours };
}
console.log(`${part}: ${LABS} made-up labs for each rule of strength gain, 150 pours each`);
for (const w of WORLDS) {
  const names = ["7 days is 70%", "the mix's average ratio", "the mix's average gain in psi", "the mix's average, early break ignored", "Earlybreak"] as const, err: Record<string, number[][]> = Object.fromEntries(names.map(n => [n, [[], []]])), rows: { low: boolean; bad: boolean; p: number; short: number[] }[] = []; let inside = 0;
  for (let q = 0; q < LABS; q++) {
    const L = lab(FIRST + q * 17 + WORLDS.indexOf(w) * 700_000, w);
    L.pours.forEach((p, i) => {
      if (i % 4 !== 3) return; // every fourth pour, to keep the run short
      const now = p.day + p.early.age, done = L.pours.filter(o => o.day + 28 <= now), same = done.filter(o => o.mix === p.mix), late = same.length >= 10 ? 1 : 0, thumb = p.early.psi / (p.early.age === 7 ? 0.7 : 0.45), like = same.filter(o => o.early.age === p.early.age);
      const mixes: Mix[] = L.mixes.map((m, k) => ({ fc: m.fc, T: 28, recipe: undefined, pours: L.pours.filter((o, j) => o.mix === k && j !== i && o.day + o.early.age <= now).map((o): Pour => ({ breaks: o.day + 28 <= now ? [o.early, { age: 28, psi: o.end, n: 2 }] : [o.early] })) }));
      const f = forecast(learn(mixes)[p.mix], [p.early]), g: Record<string, number> = { "7 days is 70%": thumb, "the mix's average ratio": like.length ? p.early.psi * mean(like.map(o => o.end / o.early.psi)) : thumb, "the mix's average gain in psi": like.length ? p.early.psi + mean(like.map(o => o.end - o.early.psi)) : thumb, "the mix's average, early break ignored": same.length ? mean(same.map(o => o.end)) : thumb, Earlybreak: f.psi };
      for (const n of names) err[n][late].push(Math.abs(g[n] / p.end - 1)); if (p.end >= f.low && p.end <= f.high) inside++;
      rows.push({ low: p.end < p.fc, bad: p.end < (p.fc > 5000 ? 0.9 * p.fc : p.fc - 500), p: under(f, p.fc), short: names.slice(0, 4).map(n => g[n] / p.fc) });
    });
  }
  const lows = rows.filter(r => r.low).length, flags = rows.filter(r => r.p >= 0.3).length; console.log(`\nWorld: ${w === "ratio" ? "gain is a share" : w === "psi" ? "gain is a fixed amount in psi" : "gain follows the square root"}. ${rows.length} pours, ${lows} came out under the specified strength`);
  for (const n of names) console.log(`  ${n.padEnd(40)} mean error with under 10 finished pours ${(100 * mean(err[n][0])).toFixed(1).padStart(5)}%, with 10 or more ${(100 * mean(err[n][1])).toFixed(1).padStart(5)}%`);
  console.log(`  80% range held the result in ${(100 * inside / rows.length).toFixed(0)}%`);
  console.log(`  Flag at a 30% chance or more: ${flags} flags (${(100 * flags / rows.length).toFixed(0)}% of pours), ${rows.filter(r => r.p >= 0.3 && r.low).length} of ${lows} low pours caught`);
  names.slice(0, 4).forEach((n, k) => { const top = [...rows].sort((a, b) => a.short[k] - b.short[k]).slice(0, flags); console.log(`    as many flags by "${n}": ${top.filter(r => r.low).length} caught`); });
  console.log("  chance said / came true: " + [[0, 0.05], [0.05, 0.15], [0.15, 0.3], [0.3, 0.5], [0.5, 0.75], [0.75, 1.01]].map(([a, b]) => { const g = rows.filter(r => r.p >= a && r.p < b); return g.length ? `${(100 * mean(g.map(r => r.p))).toFixed(0)}%/${(100 * mean(g.map(r => +r.low))).toFixed(0)}% (${g.length})` : "-"; }).join("  "));
}
