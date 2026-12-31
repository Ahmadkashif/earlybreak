"use client";
import { useId, useState } from "react";
export interface CurveIn { curve: { age: number; mid: number; low: number; high: number }[]; breaks: { age: number; psi: number; n: number }[]; fc: number; floor: number; T: number; test?: number; start?: number }
const n = (v: number) => (Math.round(v / 10) * 10).toLocaleString("en-US");
/** Strength against age: the breaks, the forecast with its range, and the two lines of the rule. A slider reads it out for any day. */
export function Curve({ curve, breaks, fc, floor, T, test, start }: CurveIn) {
  const id = useId(), [day, setDay] = useState(start ?? T), W = 720, H = 340, L = 74, R = 16, B = 34, max = Math.max(fc, ...curve.map(c => c.high), ...breaks.map(b => b.psi), test ?? 0) * 1.07, X = (a: number) => L + ((W - L - R) * a) / T, Y = (v: number) => H - B - ((H - B - 12) * v) / max;
  const i = Math.max(1, curve.findIndex(c => c.age >= day)), a = curve[i - 1], b = curve[i], t = Math.max(0, Math.min(1, (day - a.age) / (b.age - a.age))), at = (k: "mid" | "low" | "high") => a[k] + (b[k] - a[k]) * t, line = (k: "mid" | "low" | "high", l = curve) => l.map(c => `${X(c.age).toFixed(1)} ${Y(c[k]).toFixed(1)}`).join("L"), step = max > 9000 ? 2000 : 1000, near = Math.abs(Y(fc) - Y(floor)) < 8;
  return (
    <figure className="curve">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Strength against age. Breaks: ${breaks.map(q => `${n(q.psi)} psi at ${q.age} days`).join(", ")}. Forecast for day ${T}: ${n(curve.at(-1)!.mid)} psi. Specified: ${n(fc)} psi.`}>
        {Array.from({ length: Math.floor(max / step) + 1 }, (_, k) => <g key={k}><path className="grid" d={`M${L} ${Y(k * step)}H${W - R}`} /><text x={L - 8} y={Y(k * step) + 5} textAnchor="end">{(k * step).toLocaleString("en-US")}</text></g>)}
        <path className="fan" d={`M${line("high")}L${line("low", [...curve].reverse())}Z`} /><path className="mid" d={`M${line("mid")}`} />
        <path className="floor" d={`M${L} ${Y(floor)}H${W - R}`} /><path className="spec" d={`M${L} ${Y(fc)}H${W - R}`} /><text className="on" x={L + 8} y={Y(fc) - 7}>Specified {fc.toLocaleString("en-US")}</text>{!near && <text x={L + 8} y={Y(floor) + 20}>Limit for one test {floor.toLocaleString("en-US")}</text>}
        {[...new Set([1, 7, 14, 21, 28, T].filter(d => d <= T && (d === T || T - d > 3)))].map(d => <text key={d} x={X(d)} y={H - 10} textAnchor={d === T ? "end" : "middle"}>day {d}</text>)}
        <path className="cursor" d={`M${X(day)} 12V${H - B}`} /><circle className="read" cx={X(day)} cy={Y(at("mid"))} r="5" />
        {breaks.map(q => <circle key={q.age} className="hit" cx={X(q.age)} cy={Y(q.psi)} r="7" />)}{test !== undefined && <circle className="hit end" cx={X(T)} cy={Y(test)} r="8" />}
      </svg>
      <figcaption><label htmlFor={id}>Strength on day <b>{day}</b></label><input id={id} type="range" min={1} max={T} value={day} onChange={e => setDay(+e.target.value)} /><output htmlFor={id}>about <b>{n(at("mid"))} psi</b>, 8 times out of 10 between {n(at("low"))} and {n(at("high"))}</output></figcaption>
    </figure>
  );
}
