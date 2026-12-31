import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Fit } from "@/client/scene";
export const metadata: Metadata = { title: "Pricing", description: "Earlybreak costs $99, $199 or $399 a month for a lab branch, by the number of sets you cast. The first 30 days are free." };
export default function Page() {
  return <><div className="wrap price-top"><h1>Priced by the branch, by how much you cast</h1><p className="lead">Every plan has all of it: forecasts, notices, the engineer&apos;s link and the score.</p></div>
    <div className="shelves">{product.plans.map((p, i) => <section key={p.id} aria-labelledby={p.id}><div className="wrap"><div className="stock" aria-hidden="true">{Array.from({ length: p.limits.pours / 15 }, (_, k) => <i key={k} />)}</div><div className="plan"><h2 id={p.id}>{p.name}</h2><p className="amount">${p.monthly} <span>a month</span></p><p>Up to {p.limits.pours.toLocaleString("en-US")} new sets in any 30 days, and {p.limits.members} people</p><Link className={i === 1 ? "button" : "button plain"} href="/sign-up" prefetch={false}>Start with {p.name}</Link></div></div></section>)}</div>
    <p className="wrap hint">One cylinder on a shelf stands for 15 sets a month.</p>
    <section className="wrap which" aria-labelledby="wh"><h2 id="wh">Which one is yours?</h2><Fit plans={product.plans.map(p => ({ name: p.name, monthly: p.monthly, pours: p.limits.pours }))} /></section>
    <section className="wrap small-print" aria-labelledby="sm"><h2 id="sm">The rest</h2><dl><div><dt>The first 30 days</dt><dd>Free, with up to {product.trial.limits.pours} new sets and {product.trial.limits.members} people. No card. If you don&apos;t choose a plan, you can still read and download all of it.</dd></div><div><dt>Old logs</dt><dd>Finished pours that you paste don&apos;t count.</dd></div><div><dt>Several branches</dt><dd>Each branch has its own workspace and plan, so mixes from one plant don&apos;t blur another&apos;s. <Link href="/contact" prefetch={false}>Write to us</Link> about more than three.</dd></div><div><dt>Stopping</dt><dd>At the end of any month. Your data stays yours to export.</dd></div></dl></section></>;
}
