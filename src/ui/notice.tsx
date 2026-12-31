import { Curve } from "@/client/curve";
import { date } from "@/product/clock";
import { pct, psi, ruleText, type Shown, STATEMENT } from "@/product/notice";
import { DECISIONS } from "@/product/store";
/** The notice as the engineer reads it. */
export function Sheet({ s, number, page }: { s: Shown; number: number; page?: boolean }) {
  const H = page ? "h1" : "h2", n = (v: number) => v.toLocaleString("en-US");
  return <article className="sheet"><header><p><b>{s.lab.name}</b><span>{[s.lab.address, s.lab.phone, s.lab.email].filter(Boolean).join(", ")}</span></p><p>Early strength notice {number}<span>{date(s.made)}</span></p></header>
    <H>Set {s.set} {s.short >= 0.5 ? "will probably" : "may"} end short of {n(s.fc)} psi</H>
    <dl className="facts">{([["To", s.engineer], ["Project", [s.project, s.number].filter(Boolean).join(", ")], ["Contractor", s.contractor], ["Where", s.place], ["Cast", date(s.cast)], ["Mix", [s.mix, s.supplier].filter(Boolean).join(", ")], ["Truck ticket", s.ticket]] as const).map(([k, v]) => v && <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <Curve curve={s.curve} breaks={s.breaks} fc={s.fc} floor={s.floor} T={s.T} />
    <dl className="facts">{s.breaks.map(b => <div key={b.age}><dt>Broken at {b.age} days, {b.n} {b.n === 1 ? "cylinder" : "cylinders"}</dt><dd>{psi(b.psi)}</dd></div>)}<div><dt>Forecast for the {s.T}-day test</dt><dd>{psi(s.psi)}, 8 times out of 10 between {n(Math.round(s.low / 10) * 10)} and {n(Math.round(s.high / 10) * 10)}</dd></div><div><dt>Chance that it is under {n(s.fc)} psi</dt><dd>{pct(s.short)}</dd></div><div><dt>Chance that it is under {n(s.floor)} psi, the limit for one test</dt><dd>{pct(s.under)}</dd></div>{s.average !== null && <div><dt>Chance that three tests in a row average under {n(s.fc)} psi</dt><dd>{pct(s.average)}</dd></div>}</dl>
    <p>The forecast rests on {s.pours} finished {s.pours === 1 ? "pour" : "pours"} of this mix{s.pours < 5 ? " and on this lab's other mixes. With so few, take it as a hint" : ", broken by this lab"}. The deciding test is due on {date(s.due)}.</p>
    {(s.plan || s.planNote || s.note) && <section><h3>What the lab plans</h3>{s.plan && <p>{DECISIONS[s.plan]}.</p>}{s.planNote && <p className="pre">{s.planNote}</p>}{s.note && <p className="pre">{s.note}</p>}<p>{s.spares ? `${s.spares} spare ${s.spares === 1 ? "cylinder is" : "cylinders are"} still in the curing room.` : "There is no spare cylinder left."}</p></section>}
    <p className="line">{STATEMENT(s)}</p><p className="hint">{ruleText(s)}</p></article>;
}
