/**
 * From early cylinder breaks to the strength at the design age, with a range. Plain arithmetic on logs of strength.
 *
 * For one pour:  ln S(a) = x - (s + d) * g(a) + test error,  g(a) = sqrt(T / a) - 1,  T = design age.
 *   x  the pour's strength at T: the mix's own level plus how far this batch is off
 *   s  how much the mix still gains after an early break (the shape is the one in the CEB-FIP model code)
 *   d  how far this pour's gain is off the mix's
 * Level and gain are learned for each mix from the lab's finished pours. A new mix leans on the lab's other mixes, and a
 * new lab on START. Odd results count for less, and old ones slowly fade.
 */
export interface Recipe { slag: number; ash: number; wb: number }
export interface Break { age: number; psi: number; n: number }
export interface Pour { breaks: Break[] }
export interface Mix { fc: number; T: number; recipe?: Recipe; pours: Pour[] }
export interface Spread { batch: number; gain: number; test: number }
export interface Tune { gain0: number[]; gainSd: number[]; mixGain: number; mixGainBlind: number; over: number[]; overSd: number[]; mixOver: number; spread: Spread; df: number; nu: number; half: number; day: number }
/** gain0: plain mix, all slag, all fly ash, one more of water/binder, ln(f'c / 4000). over: how far above f'c, and one more of water/binder. */
export const START: Tune = { gain0: [0.3, 0.35, 0.2, 0.25, -0.1], gainSd: [0.12, 0.25, 0.25, 0.4, 0.12], mixGain: 0.07, mixGainBlind: 0.09, over: [0.2, 0], overSd: [0.12, 0.5], mixOver: 0.09, spread: { batch: 0.09, gain: 0.06, test: 0.04 }, df: 12, nu: 6, half: 40, day: 0.012 };

export type Vec = number[]; type Mat = number[][];
/** Solve A x = B for a small symmetric positive A (Cholesky). */
export function solve(A: Mat, B: Mat): Mat {
  const n = A.length, L = A.map(r => r.map(() => 0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let v = A[i][j]; for (let k = 0; k < j; k++) v -= L[i][k] * L[j][k]; if (i === j) { if (!(v > 0)) throw new Error("not positive"); L[i][i] = Math.sqrt(v); } else L[i][j] = v / L[j][j]; }
  const X = B.map(r => [...r]);
  for (let c = 0; c < B[0].length; c++) { for (let i = 0; i < n; i++) { let v = X[i][c]; for (let k = 0; k < i; k++) v -= L[i][k] * X[k][c]; X[i][c] = v / L[i][i]; } for (let i = n - 1; i >= 0; i--) { let v = X[i][c]; for (let k = i + 1; k < n; k++) v -= L[k][i] * X[k][c]; X[i][c] = v / L[i][i]; } }
  return X;
}
const eye = (n: number): Mat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
export const inverse = (A: Mat) => solve(A, eye(A.length));
const mul = (A: Mat, B: Mat): Mat => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const T_ = (A: Mat): Mat => A[0].map((_, j) => A.map(r => r[j]));
const add = (A: Mat, B: Mat, w = 1): Mat => A.map((r, i) => r.map((v, j) => v + w * B[i][j]));

export const reach = (age: number, T: number) => Math.sqrt(T / age) - 1;
const features = (m: Mix): Vec => [1, m.recipe?.slag ?? 0, m.recipe?.ash ?? 0, m.recipe ? m.recipe.wb - 0.45 : 0, Math.log(m.fc / 4000)];
const above = (m: Mix): Vec => [1, m.recipe ? m.recipe.wb - 0.45 : 0];
/** Straight-line fit of one figure per mix on what is known of the mix, with the mixes' own scatter learned on the way. */
function common(rows: { f: Vec; y: number; v: number; sd: number }[], b0: Vec, b0sd: Vec, df: number) {
  let scale = 1, beta = b0, C: Mat = [];
  for (let i = 0; i < 4; i++) {
    let A = b0sd.map((x, j) => b0sd.map((_, k) => (j === k ? 1 / x ** 2 : 0))), b = b0.map((x, j) => [x / b0sd[j] ** 2]);
    for (const r of rows) { const k = 1 / (r.v + (r.sd * scale) ** 2), f = [r.f]; A = add(A, mul(T_(f), f), k); b = add(b, T_(f).map(x => [x[0] * r.y]), k); }
    beta = solve(A, b).map(x => x[0]); C = inverse(A);
    // how far mixes are from the line, against what was assumed
    let q = df, n = df; for (const r of rows) { const e = r.y - r.f.reduce((a, x, j) => a + x * beta[j], 0), own = (r.sd * scale) ** 2, w = own / (own + r.v); q += (w * e) ** 2 / r.sd ** 2 + (w * r.v) / r.sd ** 2; n++; }
    scale = Math.min(3, Math.max(0.4, Math.sqrt(q / n)));
  }
  return (f: Vec, sd: number) => ({ mean: f.reduce((a, x, j) => a + x * beta[j], 0), v: mul([f], mul(C, f.map(x => [x])))[0][0] + (sd * scale) ** 2 });
}
/** covariance of a pour's results, and its design rows for (level, gain) */
function shape(bs: Break[], T: number, s: Spread, t: Tune) { const g = bs.map(b => reach(b.age, T)); return { H: g.map(x => [1, -x]), V: g.map((x, i) => g.map((y, j) => s.batch ** 2 + s.gain ** 2 * x * y + (i === j ? s.test ** 2 / bs[i].n + t.day ** 2 : 0))) }; }

export interface Known { level: number; gain: number; P: Mat; spread: Spread; pours: number; fc: number; T: number }
interface Prior { m: Vec; P: Mat }
/** Pours broken on the same days share their weights, so these are worked out once: H'WH and H'W, with W the inverse of V. */
const weights = new WeakMap<Spread, Map<string, { HWH: Mat; HW: Mat; W: Mat }>>();
function weigh(bs: Break[], T: number, s: Spread, t: Tune) {
  let of = weights.get(s); if (!of) weights.set(s, (of = new Map())); let key = `${T} ${t.day}`; for (const b of bs) key += ` ${b.age}x${b.n}`; let got = of.get(key);
  if (!got) { const { H, V } = shape(bs, T, s, t), W = inverse(V), HW = mul(T_(H), W); of.set(key, (got = { W, HW, HWH: mul(HW, H) })); }
  return got;
}
type Sum = { pour: Pour; M: Mat; b: number; c: number; yy: number; n: number };
/** What each pour says about level and gain. */
const tally = (m: Mix, s: Spread, t: Tune): Sum[] => m.pours.filter(p => p.breaks.length).map(p => { const { HWH, HW, W } = weigh(p.breaks, m.T, s, t), y = p.breaks.map(q => Math.log(q.psi)); let b = 0, c = 0, yy = 0; for (let j = 0; j < y.length; j++) { b += HW[0][j] * y[j]; c += HW[1][j] * y[j]; for (let k = 0; k < y.length; k++) yy += y[j] * W[j][k] * y[k]; } return { pour: p, M: HWH, b, c, yy, n: y.length }; });
/** Level and gain of one mix. Later pours count more, odd ones less. */
function fit(m: Mix, prior: Prior | null, s: Spread, t: Tune, all = tally(m, s, t), without?: Pour): { m: Vec; A: Mat } {
  const use = without ? all.filter(p => p.pour !== without) : all, last = use.length - 1, A0 = prior ? inverse(prior.P) : [[1e-6, 0], [0, 1e-6]], b0 = prior ? mul(A0, prior.m.map(v => [v])) : [[0], [0]]; let mean: Vec = [0, 0], A = A0;
  const sums = use.map((p, i) => ({ ...p, fade: 0.5 ** ((last - i) / t.half), w: 1 }));
  for (let round = 0; round < 4; round++) {
    let a00 = A0[0][0], a01 = A0[0][1], a11 = A0[1][1], b = b0[0][0], c = b0[1][0];
    for (const p of sums) { const k = p.w * p.fade; a00 += k * p.M[0][0]; a01 += k * p.M[0][1]; a11 += k * p.M[1][1]; b += k * p.b; c += k * p.c; }
    A = [[a00, a01], [a01, a11]]; const det = a00 * a11 - a01 * a01, x = (a11 * b - a01 * c) / det, z = (a00 * c - a01 * b) / det; mean = [x, z];
    for (const p of sums) { const q = p.yy - 2 * (x * p.b + z * p.c) + x * x * p.M[0][0] + 2 * x * z * p.M[0][1] + z * z * p.M[1][1]; p.w = (t.nu + p.n) / (t.nu + Math.max(0, q)); }
  }
  return { m: mean, A };
}
/** Older pours of a mix weigh under 2 percent of the newest, so they are left out. */
const KEPT = 240;
/** Everything the lab's finished and open pours can teach, mix by mix. */
export const learn = (mixes: Mix[], t: Tune = START): Known[] => { const l = study(mixes, t); return mixes.map((_, i) => l(i)); };
/** The same, but one mix at a time, and if you like without one pour of it: a forecast must not lean on the pour itself. */
export function study(all: Mix[], t: Tune = START): (mix: number, without?: Pour) => Known {
  const mixes = all.map(m => (m.pours.length > KEPT ? { ...m, pours: m.pours.slice(-KEPT) } : m));
  let s = t.spread, priors: Prior[] = [];
  for (let round = 0; round < 2; round++) {
    // what the lab's mixes have in common: gain by recipe, and how far above f'c they are made
    const own = mixes.map(m => { const two = m.pours.filter(p => p.breaks.length > 1); if (!two.length) return null; const f = fit({ ...m, pours: two }, { m: [Math.log(m.fc) + t.over[0], 0.3], P: [[4, 0], [0, 4]] }, s, t), C = inverse(f.A); return { s: f.m[1], v: C[1][1] }; });
    const lev = mixes.map(m => { const done = m.pours.filter(p => p.breaks.some(b => b.age >= m.T)); if (!done.length) return null; const f = fit({ ...m, pours: done }, { m: [Math.log(m.fc) + t.over[0], 0.3], P: [[4, 0], [0, 4]] }, s, t), C = inverse(f.A); return { o: f.m[0] - Math.log(m.fc), v: C[0][0] }; });
    const mg = (m: Mix) => (m.recipe ? t.mixGain : t.mixGainBlind), got = <T,>(l: (T | null)[], f: (x: T, m: Mix) => { f: Vec; y: number; v: number; sd: number }) => l.flatMap((x, i) => (x ? [f(x, mixes[i])] : []));
    const gain = common(got(own, (o, m) => ({ f: features(m), y: o.s, v: o.v, sd: mg(m) })), t.gain0, t.gainSd, t.df / 2), level = common(got(lev, (l, m) => ({ f: above(m), y: l.o, v: l.v, sd: t.mixOver })), t.over, t.overSd, t.df / 2);
    priors = mixes.map(m => { const g = gain(features(m), mg(m)), l = level(above(m), t.mixOver); return { m: [Math.log(m.fc) + l.mean, Math.max(0.02, g.mean)], P: [[l.v, 0], [0, g.v]] }; });
    if (round === 0) s = spreads(mixes, priors, s, t);
  }
  const sums: Sum[][] = [];
  return (i, without) => { const m = mixes[i], f = fit(m, priors[i], s, t, (sums[i] ??= tally(m, s, t)), without); return { level: f.m[0], gain: Math.max(0, f.m[1]), P: inverse(f.A), spread: s, pours: all[i].pours.length - (without ? 1 : 0), fc: m.fc, T: m.T }; };
}
/** How much this lab's pours scatter, leaning on START until there are enough. */
function spreads(mixes: Mix[], priors: Prior[], s: Spread, t: Tune): Spread {
  let bs = t.df * s.batch ** 2, bn = t.df, gs = t.df * s.gain ** 2, gn = t.df;
  mixes.forEach((m, i) => { if (m.pours.length < 4) return; const f = fit(m, priors[i], s, t); let k = 0; const clip = (x: number, sd: number) => Math.min(x, (2.5 * sd) ** 2);
    for (const p of m.pours) { const end = p.breaks.find(b => b.age >= m.T); if (!end) continue; k++; const noise = s.test ** 2 / end.n + t.day ** 2; bs += Math.max(0, clip((Math.log(end.psi) - f.m[0]) ** 2, s.batch * 1.3) - noise); bn++;
      for (const b of p.breaks) { const g = reach(b.age, m.T); if (g < 0.5) continue; const r = Math.log(end.psi / b.psi) - f.m[1] * g; gs += Math.max(0, clip(r * r, 0.1 * (1 + g)) - noise - s.test ** 2 / b.n - t.day ** 2) / g ** 2; gn++; } }
    if (k) { bn -= 1; gn -= 1; } });
  return { batch: Math.min(0.2, Math.max(0.03, Math.sqrt(bs / Math.max(4, bn)))), gain: Math.min(0.2, Math.max(0.02, Math.sqrt(gs / Math.max(4, gn)))), test: s.test };
}

export interface Forecast { psi: number; low: number; high: number; mid: number; sd: number; df: number }
/** The strength the design-age test will show, from this pour's early breaks (none is fine: then it is the mix's own level). `at` asks for another age, to draw the curve. */
export function forecast(k: Known, breaks: Break[], n = 2, t: Tune = START, at = k.T): Forecast {
  const { H, V } = shape([...breaks, { age: at, psi: 1, n }], k.T, k.spread, t), full = add(V, mul(H, mul(k.P, T_(H)))), e = breaks.length, mean = H.map(h => h[0] * k.level + h[1] * k.gain); let mid = mean[e], v = full[e][e], df = t.nu;
  if (e) { const Vee = full.slice(0, e).map(r => r.slice(0, e)), c = full[e].slice(0, e).map(x => [x]), r = breaks.map((b, i) => [Math.log(b.psi) - mean[i]]), Wc = solve(Vee, c), q = mul(T_(r), solve(Vee, r))[0][0]; mid += mul(T_(Wc), r)[0][0]; v = (v - mul(T_(Wc), c)[0][0]) * ((t.nu + q) / (t.nu + e)); df = t.nu + e; }
  const sd = Math.sqrt(v), z = quantile(0.9, df); return { mid, sd, df, psi: Math.exp(mid), low: Math.exp(mid - z * sd), high: Math.exp(mid + z * sd) };
}
/** Chance that the result comes out under a strength. */
export const under = (f: Pick<Forecast, "mid" | "sd" | "df">, psi: number) => (psi <= 0 ? 0 : student((Math.log(psi) - f.mid) / f.sd, f.df));

/** Student's t: distribution and its inverse, for a whole number of degrees. */
export function student(x: number, df: number): number {
  const th = Math.atan(x / Math.sqrt(df)), c = Math.cos(th), s = Math.sin(th); let a: number;
  if (df % 2) { let term = c, sum = df > 1 ? c : 0; for (let k = 3; k <= df - 2; k += 2) { term *= (c * c * (k - 1)) / k; sum += term; } a = (2 / Math.PI) * (th + s * sum); }
  else { let term = 1, sum = 1; for (let k = 2; k <= df - 2; k += 2) { term *= (c * c * (k - 1)) / k; sum += term; } a = s * sum; }
  return 0.5 + a / 2;
}
export function quantile(p: number, df: number): number { let lo = -50, hi = 50; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (student(m, df) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
