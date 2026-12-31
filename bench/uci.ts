/** node bench/uci.ts <folder> dev|held. Forecast the 28-day strength of a mix never seen, from its 3-day or 7-day break and its recipe. */
import { readFileSync } from "node:fs";
import { type Break, forecast, learn, type Mix, START } from "../src/engine/forecast.ts";
type Row = { mix: number[]; breaks: Record<string, number> };
const [dir, part = "dev"] = process.argv.slice(2), read = (p: string): Row[] => JSON.parse(readFileSync(`${dir}/uci-${p}.json`, "utf8")), PSI = 145.038;
const mix = (r: Row, ages: number[], end: boolean): Mix => { const [c, s, f, w] = r.mix, b = c + s + f; return { fc: 5000, T: 28, recipe: { slag: s / b, ash: f / b, wb: w / b }, pours: [{ breaks: [...ages, ...(end ? [28] : [])].filter(a => r.breaks[a]).map((a): Break => ({ age: a, psi: r.breaks[a] * PSI, n: 2 })) }] }; };
// these mixes run from 2,500 to 11,000 psi and no strength was specified, so the level says nothing: the prior is left wide open
const open = { ...START, over: [0, 0], overSd: [1, 3], mixOver: 0.3 }, mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
for (const age of [3, 7]) {
  const dev = read("dev").filter(r => r.breaks[28] && r.breaks[age]), test = part === "dev" ? dev : read("held").filter(r => r.breaks[28] && r.breaks[age]), out: Record<string, number[]> = {}; let held = 0;
  for (const r of test) {
    const past = dev.filter(d => d !== r), y = r.breaks[28], x = r.breaks[age], put = (k: string, v: number) => (out[k] ??= []).push(Math.abs(v / y - 1));
    const k = learn([...past.map(d => mix(d, [3, 7, 14], true)), mix(r, [], false)], open).at(-1)!, f = forecast(k, mix(r, [age], false).pours[0].breaks, 2, open); put("Earlybreak", f.psi / PSI); if (y * PSI >= f.low && y * PSI <= f.high) held++;
    const fresh = forecast(learn([mix(r, [], false)], open)[0], mix(r, [age], false).pours[0].breaks, 2, open); put("Earlybreak, no other mixes", fresh.psi / PSI);
    put("rule of thumb (7 days is 70%, 3 days 45%)", x / (age === 7 ? 0.7 : 0.45)); put("average ratio of the other mixes", x * mean(past.map(d => d.breaks[28] / d.breaks[age])));
    const lx = past.map(d => Math.log(d.breaks[age])), ly = past.map(d => Math.log(d.breaks[28])), mx = mean(lx), my = mean(ly), sl = lx.reduce((a, v, i) => a + (v - mx) * (ly[i] - my), 0) / lx.reduce((a, v) => a + (v - mx) ** 2, 0); put("straight line through the other mixes", Math.exp(my + sl * (Math.log(x) - mx)));
  }
  console.log(`\n${part}: from the ${age}-day break, ${test.length} mixes never seen, ${dev.length - (part === "dev" ? 1 : 0)} others known`);
  for (const [k, e] of Object.entries(out)) console.log(`  ${k.padEnd(44)} mean error ${(100 * mean(e)).toFixed(1).padStart(5)}%  over 20% off: ${(100 * mean(e.map(v => +(v > 0.2)))).toFixed(0).padStart(3)}%`);
  console.log(`  80% range held the result in ${(100 * held / test.length).toFixed(0)}%`);
}
