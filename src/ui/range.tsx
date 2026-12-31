/** A pour's likely strength on one line, set against its own specified strength. */
export function Range({ fc, low, high, psi, done }: { fc: number; low?: number; high?: number; psi: number; done?: boolean }) {
  const x = (v: number) => Math.max(0, Math.min(100, ((v / fc - 0.7) / 0.9) * 100)), n = (v: number) => `${(Math.round(v / 10) * 10).toLocaleString("en-US")}`;
  return <svg className="range" role="img" viewBox="0 0 100 26" preserveAspectRatio="none" aria-label={done ? `Tested ${n(psi)} psi against ${n(fc)}` : `Forecast ${n(psi)} psi, between ${n(low!)} and ${n(high!)}, against ${n(fc)}`}><path className="under" d={`M0 0h${x(fc)}v26H0z`} />{!done && <path className="band" d={`M${x(low!)} 6h${Math.max(1, x(high!) - x(low!))}v14h-${Math.max(1, x(high!) - x(low!))}z`} />}<path className="fc" d={`M${x(fc)} 0v26`} /><path className={done ? "dot done" : "dot"} d={`M${x(psi)} 3v20`} /></svg>;
}
export const LEVEL = { call: "Likely short", watch: "Keep an eye on it", fine: "On track", none: "No break yet" } as const;
/** Three ways to say it: shape, word and colour. */
export const Tag = ({ level }: { level: keyof typeof LEVEL }) => <b className="tag" data-level={level}><svg width="14" height="18" viewBox="0 0 14 18" aria-hidden="true"><path d="M1 3c0-1.200 2.700-2 6-2s6 .8 6 2v12c0 1.200-2.700 2-6 2s-6-.8-6-2z" className="c" />{level === "call" && <path d="M10 2L5 9l4 1-4 7" className="k" />}{level === "watch" && <path d="M9 2L6 8" className="k" />}</svg>{LEVEL[level]}</b>;
