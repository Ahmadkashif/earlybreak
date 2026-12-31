"use client";
import { useId, useState } from "react";
import { floorOf, level, outlook, stress } from "@/engine/accept";
import { forecast, type Known } from "@/engine/forecast";
import known from "@/ui/known.json";
import { Range, Tag } from "@/ui/range";
const K = (known as Record<string, Known>)["4000-SL50"], FC = K.fc, r = (v: number) => (Math.round(v / 10) * 10).toLocaleString("en-US"), pct = (p: number) => (p < 0.01 ? "under 1%" : p > 0.99 ? "over 99%" : `${Math.round(p * 100)}%`);
const tell = (psi: number) => { const f = forecast(K, [{ age: 7, psi, n: 1 }], 3), o = outlook(f, FC); return { f, o, level: level(o, true, 0.3) as "call" | "watch" | "fine" }; };
/** Floors go up at one a week. The first one stands on our slab on day 9. */
const START_DAY = [9, 16, 23];

/** The first screen: a press, a building and four weeks. Both sliders drive the product's own forecast. */
export function Rise() {
  const id = useId(), [psi, setPsi] = useState(2170), [day, setDay] = useState(7), { f, o, level: l } = tell(psi), above = START_DAY.filter(d => day >= d).length, bad = l === "call", S = 70, G = 600, slab = (k: number) => G - k * S, cols = [30, 128, 226, 324, 422];
  return <>
    <div className="press-view"><svg viewBox="0 0 470 300" role="img" aria-label={`A concrete cylinder breaking in the press at ${r(psi)} psi. Four more wait beside it.`}>
      <path d="M26 24h188v34H26zM40 58h18v196H40zM182 58h18v196h-18zM14 254h212v46H14z" className="iron" /><path d="M92 58h56v26H92zM78 84h84v12H78zM74 240h92v14H74z" className="steel" />
      <path d="M86 104c0-5 15-8 34-8s34 3 34 8v28l-68 22z" className={bad ? "lump bad" : "lump top"} /><path d="M86 166l68-22v88c0 5-15 8-34 8s-34-3-34-8z" className="lump" /><path d="M98 190l6 3-5 4zM128 172l8-2 1 6zM136 208l6 2-3 5zM108 216l5-2 1 5z" className="grit" />
      <circle cx="120" cy="277" r="17" fill="#fff" /><path d="M120 277V264" className="needle" transform={`rotate(${((psi - 1600) / 2000) * 220 - 110} 120 277)`} />
      {["28", "28", "28", "spare"].map((t, i) => <g key={i} transform={`translate(${246 + i * 56} 200)`}><path d="M0 9c0-5 10-9 23-9s23 4 23 9v82c0 5-10 9-23 9S0 96 0 91z" className="lump" /><ellipse cx="23" cy="9" rx="23" ry="9" className="cap" /><text x="23" y="60" textAnchor="middle">{t}</text></g>)}
    </svg></div>
    <div className="frame-view"><svg viewBox="0 0 560 600" role="img" aria-label={`A concrete building on day ${day}. ${above === 0 ? "Nothing stands on the level 4 slab yet." : `${above} ${above === 1 ? "floor stands" : "floors stand"} on the level 4 slab.`}`}>
      <g className="crane"><path d="M500 600V26M520 600V26M500 26h20M500 600l20-40-20-40 20-40-20-40 20-40-20-40 20-40-20-40 20-40-20-40 20-40-20-40 20-40-20-40 20-30M270 40h284M270 40l240-32 44 32M330 40v44" /><path d="M536 40h20v26h-20z" className="iron" /></g>
      {[1, 2, 3, 4, 5, 6, 7].map(k => { const from = k <= 4 ? -99 : START_DAY[k - 5] - 5, grown = Math.max(0, Math.min(1, (day - from) / 5)); return <g key={k}>{cols.map(x => <path key={x} className="post" d={`M${x} ${slab(k - 1)}h16v${-(S - 12)}h-16z`} style={{ transform: `scaleY(${grown})`, transformOrigin: `0 ${slab(k - 1)}px` }} />)}{k !== 4 && <path className="deck" d={`M12 ${slab(k)}h444v13H12z`} style={{ opacity: grown >= 1 ? 1 : 0 }} />}</g>; })}
      <path className="deck ours" data-level={l} d={`M4 ${slab(4)}h460v18H4z`} />{bad && <path className="cracked" d={`M150 ${slab(4)}l-8 8 9 3-5 7M300 ${slab(4)}l7 7-8 4 6 7`} />}
      {[1, 2, 3].map(k => <path key={k} className="glass" d={`M46 ${slab(k) + 13}h82v${S - 13}h-82zM144 ${slab(k) + 13}h82v${S - 13}h-82zM340 ${slab(k) + 13}h82v${S - 13}h-82z`} />)}
      {[0, 1].map(i => <g key={i} className="who" transform={`translate(${190 + i * 130} ${slab(4 + above)})`}><path d="M-6 0v-15h-3v-14h18v14h-3V0h-4v-13h-4V0z" /><circle cy="-34" r="5" /><path d="M-8-35c0-9 16-9 16 0z" className="hat" /></g>)}
    </svg></div>
    <div className="ground"><div className="wrap">
      <div className="set"><label htmlFor={`${id}a`}>The 7-day break of the level 4 slab <b>{r(psi)} psi</b></label><input id={`${id}a`} type="range" min={1800} max={3400} step={10} value={psi} onChange={e => setPsi(+e.target.value)} /></div>
      <div className="set"><label htmlFor={`${id}b`}>Days since the pour <b>{day}</b></label><input id={`${id}b`} type="range" min={7} max={28} value={day} onChange={e => setDay(+e.target.value)} /></div>
      <output htmlFor={`${id}a ${id}b`}><Tag level={l} /><span><b>{r(f.psi)} psi</b> expected on day 28, and {r(FC)} is specified. {pct(o.short)} chance that it ends short.</span><span>{day === 28 ? "Day 28: the test tells everyone." : above === 0 ? "You can say so today." : `You could have said so on day 7.`} <b>{above === 0 ? "Nothing stands on it yet." : `${above} ${above === 1 ? "floor stands" : "floors stand"} on it.`}</b></span></output>
    </div></div>
  </>;
}
/** One entry at the press, with the answer it gives. */
export function AtPress() {
  const id = useId(), [text, setText] = useState("27270"), lb = Number(text.replace(/[ ,]/g, "")), psi = stress(lb, 4), ok = lb >= 6000 && lb <= 90000, t = ok ? tell(psi) : null;
  return <div className="atpress"><p className="small">Set 1245, level 4 slab, bay B<br />7-day break, 4 x 8 in cylinder, mix with half slag</p><label htmlFor={id}>Load when it broke, in pounds</label><input id={id} inputMode="numeric" value={text} onChange={e => setText(e.target.value)} aria-invalid={!ok} />
    <div role="status">{t ? <><p className="psi">{r(psi)} psi</p><Tag level={t.level} /><Range fc={FC} {...t.f} /><p>On day 28 about <b>{r(t.f.psi)} psi</b>, 8 times out of 10 between {r(t.f.low)} and {r(t.f.high)}. {r(FC)} is specified.</p><p>{pct(t.o.low)} chance that it falls under {r(floorOf(FC))}, the limit for one test.</p></> : <p>Type a load between 6,000 and 90,000 pounds.</p>}</div></div>;
}
/** Which plan fits a month of pours. */
export function Fit({ plans }: { plans: { name: string; monthly: number; pours: number }[] }) {
  const id = useId(), [n, setN] = useState(120), p = plans.find(x => n <= x.pours), hours = 24;
  return <div className="fit"><div className="set"><label htmlFor={id}>Sets you cast in a month <b>{n}</b></label><input id={id} type="range" min={10} max={1600} step={10} value={n} onChange={e => setN(+e.target.value)} /></div><output htmlFor={id}>{p ? <><b>{p.name}, ${p.monthly} a month.</b> That is {(p.monthly / n).toLocaleString("en-US", { style: "currency", currency: "USD" })} for each set.</> : <><b>More than our largest plan.</b> Write to us and say how many.</>}</output><p className="hint">Every set gets its first forecast on the day of its first early break. Finished pours from an old log are free, and stay on file. A sample lab lasts {hours} hours.</p></div>;
}
