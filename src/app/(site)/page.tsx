import Link from "next/link";
import { Do } from "@/client/account-forms";
import { AtPress, Rise } from "@/client/scene";
import { type Known, reach } from "@/engine/forecast";
import known from "@/ui/known.json";
import { LABS, MIXES } from "@/ui/results";

const THREE: [string, string][] = [["4500-AE", "Plain cement, with air"], ["5000-A20", "One fifth fly ash"], ["4000-SL50", "Half slag"]];
export default function Page() {
  const found = LABS.map(w => w.rows[0][2] / w.low);
  return (
    <>
      <section className="rise"><div className="wrap say"><h1>Find the weak pour before three floors stand on it</h1><p>Earlybreak reads your lab&apos;s 7-day cylinder breaks and tells you which pour will probably end short on day 28.</p><div className="acts"><Do path="/api/sample" then="/app">Open the sample lab</Do><Link className="button plain" href="/sign-up" prefetch={false}>Start free</Link></div></div><Rise /></section>

      <section className="speeds" aria-labelledby="sp"><div className="wrap"><Speeds /><div><h2 id="sp">Same break on day 7. Three different endings.</h2><p>Dividing by 0.7 treats every mix alike. Slag and fly ash start slowly and gain for longer, so the same early number can mean a sound pour or a short one.</p><p>Earlybreak learns each mix from the breaks you already have. Paste the log you keep today and it starts from your own history.</p></div></div></section>

      <section className="wrap entry" aria-labelledby="en"><AtPress /><div><h2 id="en">Type the load. See day 28.</h2><p>Your technician stands at the press with a phone. The breaks that are due today are one list. Each load gives the strength, the forecast and its range at once.</p><p>Change the number here and watch it move. It uses the same sums as the product.</p><p className="small">In the lab, one odd cylinder can be set aside with a reason, and any entry can be corrected. The history keeps both.</p></div></section>

      <section className="told" aria-labelledby="to"><div className="wrap"><h2 id="to">The engineer hears it from you, on day 8</h2><div className="letter"><p className="from"><b>Millrace Materials Testing</b><span>Early strength notice 2</span></p><h3>Set 1245 will probably end short of 4,000 psi</h3><dl><div><dt>Broken at 7 days</dt><dd>2,170 psi</dd></div><div><dt>Forecast for the 28-day test</dt><dd>3,770 psi</dd></div><div><dt>Spares in the curing room</dt><dd>2</dd></div></dl><p>We suggest breaking one spare at 14 days.</p><p className="small">This is a forecast, not a test result. The 28-day test decides.</p></div><div className="reply"><p>Please break a spare early. Keep the other until I have seen it.</p><small>The engineer answers on the link, without an account. This exchange is an example.</small></div><p className="aside">One page with the breaks, the curve, the chances and the rule. Send it by email, as a link or as a PDF. You write down what you decided, and your name stays with it.</p></div></section>

      <section className="wrap proof" aria-labelledby="pr"><h2 id="pr">How far off is it?</h2><ul className="offs">{([["Earlybreak", MIXES.ours], ["Straight line through other mixes", MIXES.line], ["7-day break divided by 0.7", MIXES.thumb], ["Average ratio of other mixes", MIXES.ratio]] as const).map(([t, v], i) => <li key={t} data-us={i === 0 || undefined}><span>{t}</span><i style={{ width: `${(v / MIXES.ratio) * 100}%` }} /><b>{v.toFixed(1)}%</b></li>)}</ul><div><p>Average error on {MIXES.n} real laboratory mixes that it had never seen, going from the 7-day break to day 28.</p><p>It does not find everything. In tests on made-up labs it flagged between {Math.floor(Math.min(...found) * 100)}% and {Math.ceil(Math.max(...found) * 100)}% of the pours that later ended short. Cylinders vary, and some weak pours look fine on day 7. <Link href="/method" prefetch={false}>See every result</Link></p></div></section>

      <section className="last"><div className="wrap"><h2>Your old break log is enough to start</h2><p>From $99 a month for a branch. The first 30 days are free, without a card.</p><p className="acts"><Link className="button" href="/sign-up" prefetch={false}>Start free</Link><Link href="/pricing" prefetch={false}>See the prices</Link></p></div></section>
    </>
  );
}
/** One 7-day break, carried on at the speed the sample lab learned for three mixes. */
function Speeds() {
  const W = 700, H = 440, X = (d: number) => 60 + (d - 7) * 21.5, Y = (v: number) => H - 50 - ((v - 2600) / 2200) * 370, days = Array.from({ length: 22 }, (_, i) => 7 + i), from = 2900, all = THREE.map(([code, name]) => { const g = (known as Record<string, Known>)[code].gain, at = (d: number) => from * Math.exp(g * (reach(7, 28) - reach(d, 28))); return { name, end: at(28), d: days.map(d => `${X(d).toFixed(1)} ${Y(at(d)).toFixed(1)}`).join("L") }; });
  return <figure><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A 7-day break of 2,900 psi. ${all.map(a => `${a.name}: ${Math.round(a.end / 10) * 10} psi on day 28`).join(". ")}. Dividing by 0.7 says 4,140 for all three.`}>{[7, 14, 21, 28].map(d => <g key={d}><path d={`M${X(d)} 20V${H - 40}`} className="grid" /><text x={X(d)} y={H - 14} textAnchor="middle">day {d}</text></g>)}<path d={`M${X(7)} ${Y(2900)}L${X(28)} ${Y(4143)}`} className="thumb" />{all.map((a, i) => <path key={a.name} d={`M${a.d}`} className={`way w${i}`} />)}<circle cx={X(7)} cy={Y(from)} r="11" className="hit" /><text x={X(7) + 4} y={Y(from) + 34} className="strong">2,900 psi</text>{all.map((a, i) => <g key={a.name}><circle cx={X(28)} cy={Y(a.end)} r="9" className={`end w${i}`} /><text x={X(28) + 18} y={Y(a.end) + (i === 1 ? -6 : i === 0 ? 14 : 2)} className="strong">{(Math.round(a.end / 10) * 10).toLocaleString("en-US")}</text></g>)}</svg><figcaption><ul>{all.map((a, i) => <li key={a.name}><i className={`w${i}`} />{a.name}, {(Math.round(a.end / 10) * 10).toLocaleString("en-US")} psi</li>)}<li><i className="thumb" />Divided by 0.7, always 4,140 psi</li></ul>Speeds learned from the made-up sample lab. Yours will differ.</figcaption></figure>;
}
