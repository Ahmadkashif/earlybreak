/** The notice on paper: what broke, what day 28 will probably show, and what the lab plans. */
import fontkit from "@pdf-lib/fontkit";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument, type PDFFont, type PDFPage, rgb } from "pdf-lib";
import { date } from "./clock.ts";
import { pct, psi, ruleText, type Shown, STATEMENT } from "./notice.ts";
import { DECISIONS, type Reply, REPLIES } from "./store.ts";

const INK = rgb(0.063, 0.2, 0.227), SOFT = rgb(0.31, 0.4, 0.42), LINE = rgb(0.78, 0.82, 0.82), WATER = rgb(0.62, 0.85, 0.84), KEEL = rgb(0.76, 0.07, 0.18), CAST = rgb(0.93, 0.95, 0.945);
const page: [number, number] = [612, 792], M = 48, W = page[0] - 2 * M;
type F = { r: PDFFont; b: PDFFont };
/** Letters that the printed font has; others lose their accent or become "?". */
const NEAR: Record<string, string> = { "€": "€", "Ł": "L", "ł": "l", "Đ": "D", "đ": "d", "ı": "i", "\u2013": "-", "\u2014": "-", "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2022": "-" };
export const plain = (s: string) => [...s.replace(/\s+/g, " ")].map(c => NEAR[c] ?? ((c >= " " && c <= "~") || (c >= "\u00a1" && c <= "\u00ff" && c !== "\u00ad") ? c : c.normalize("NFKD").replace(/[^\x20-\x7e]/g, "") || "?")).join("");
class Paper {
  p!: PDFPage; y = 0; n = 0; doc: PDFDocument; f: F; head: string;
  constructor(doc: PDFDocument, f: F, head: string) { this.doc = doc; this.f = f; this.head = head; }
  static async start(title: string, head: string) {
    const doc = await PDFDocument.create(); doc.registerFontkit(fontkit); const file = (n: string) => readFileSync(join(/* turbopackIgnore: true */ process.cwd(), "assets/fonts", n));
    const f = { r: await doc.embedFont(file("geologica-400.ttf"), { subset: true }), b: await doc.embedFont(file("geologica-700.ttf"), { subset: true }) }; doc.setTitle(title); doc.setProducer("Earlybreak"); doc.setCreator("Earlybreak"); const x = new Paper(doc, f, head); x.next(); return x;
  }
  next() { this.p = this.doc.addPage(page); this.n++; this.y = page[1] - M; this.p.drawText(this.fit(this.head, this.f.r, 9, W - 60), { x: M, y: this.y, size: 9, font: this.f.r, color: SOFT }); const s = `Page ${this.n}`; this.p.drawText(s, { x: M + W - this.f.r.widthOfTextAtSize(s, 9), y: this.y, size: 9, font: this.f.r, color: SOFT }); this.y -= 26; }
  room(h: number) { if (this.y - h < M) { this.next(); return true; } return false; }
  fit(s: string, font: PDFFont, pt: number, width: number) { let t = plain(s); if (font.widthOfTextAtSize(t, pt) <= width) return t; while (t.length > 1 && font.widthOfTextAtSize(`${t}...`, pt) > width) t = t.slice(0, -1); return `${t.trimEnd()}...`; }
  wrap(s: string, font: PDFFont, pt: number, width: number): string[] { const out: string[] = []; let line = ""; for (let w of plain(s).split(" ")) { while (font.widthOfTextAtSize(w, pt) > width) { let k = w.length - 1; while (k > 1 && font.widthOfTextAtSize(w.slice(0, k), pt) > width) k--; if (line) { out.push(line); line = ""; } out.push(w.slice(0, k)); w = w.slice(k); } const t = line ? `${line} ${w}` : w; if (font.widthOfTextAtSize(t, pt) > width) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
  put(s: string, x: number, pt: number, { bold = false, width = W - x, color = INK, y = this.y } = {}) { const font = bold ? this.f.b : this.f.r; this.p.drawText(this.fit(s, font, pt, width), { x: M + x, y, size: pt, font, color }); }
  /** Text that takes as many lines, and pages, as it needs. */
  text(s: string, x = 0, pt = 10, { bold = false, width = W - x, color = INK } = {}) { const font = bold ? this.f.b : this.f.r; for (const l of this.wrap(s, font, pt, width)) { this.room(pt + 4); this.p.drawText(l, { x: M + x, y: this.y, size: pt, font, color }); this.y -= pt + 4; } }
  rule(color = LINE, thickness = 0.6) { this.p.drawLine({ start: { x: M, y: this.y }, end: { x: M + W, y: this.y }, color, thickness }); }
  async done() { return (await this.doc.save()) as Uint8Array<ArrayBuffer>; }
}

export async function noticePdf(number: number, x: Shown, answer?: { name: string; on: string; answer: Reply; note: string }): Promise<Uint8Array<ArrayBuffer>> {
  const d = await Paper.start(`Early strength notice ${number}`, `${x.lab.name}, early strength notice ${number}, ${date(x.made)}`), n = (v: number) => v.toLocaleString("en-US");
  d.p.drawRectangle({ x: 0, y: page[1] - 8, width: page[0], height: 8, color: WATER });
  d.text(x.short >= 0.5 ? `Set ${x.set} will probably end short of ${n(x.fc)} psi` : `Set ${x.set} may end short of ${n(x.fc)} psi`, 0, 21, { bold: true }); d.y -= 6;
  const facts: [string, string][] = [["To", x.engineer], ["Project", [x.project, x.number].filter(Boolean).join(", ")], ["Contractor", x.contractor], ["Where", x.place], ["Cast", date(x.cast)], ["Mix", [x.mix, x.supplier].filter(Boolean).join(", ")], ["Truck ticket", x.ticket], ["Specified", `${n(x.fc)} psi at ${x.T} days`]]; for (const [k, v] of facts) if (v) { d.put(k, 0, 10, { color: SOFT, width: 84 }); d.text(v, 88, 10.5); d.y -= 1; }
  // the curve, drawn from the same figures
  d.y -= 8; const H = 190, X0 = M + 40, X1 = M + W - 78, top = d.y, bottom = top - H, max = Math.max(x.fc, ...x.curve.map(c => c.high), ...x.breaks.map(b => b.psi)) * 1.06, X = (a: number) => X0 + ((X1 - X0) * a) / x.T, Y = (v: number) => bottom + (H * v) / max, step = max > 9000 ? 2000 : 1000;
  d.p.drawRectangle({ x: M, y: bottom - 24, width: W, height: H + 32, color: CAST }); for (let v = 0; v <= max; v += step) { d.p.drawLine({ start: { x: X0, y: Y(v) }, end: { x: X1, y: Y(v) }, color: LINE, thickness: 0.5 }); const t = n(v); d.p.drawText(t, { x: X0 - 6 - d.f.r.widthOfTextAtSize(t, 8), y: Y(v) - 3, size: 8, font: d.f.r, color: SOFT }); }
  const path = [...x.curve.map(c => [X(c.age), Y(c.high)]), ...[...x.curve].reverse().map(c => [X(c.age), Y(c.low)])].map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)} ${(-b).toFixed(1)}`).join("") + "Z"; d.p.drawSvgPath(path, { x: 0, y: 0, color: WATER, borderWidth: 0 });
  x.curve.slice(1).forEach((c, i) => d.p.drawLine({ start: { x: X(x.curve[i].age), y: Y(x.curve[i].mid) }, end: { x: X(c.age), y: Y(c.mid) }, color: INK, thickness: 1.6 })); d.p.drawLine({ start: { x: X0, y: Y(x.fc) }, end: { x: X1, y: Y(x.fc) }, color: KEEL, thickness: 1.4 });
  const apart = Math.abs(Y(x.fc) - Y(x.psi)) < 12 ? (x.psi < x.fc ? -8 : 8) : 0; d.p.drawText("Specified", { x: X1 + 5, y: Y(x.fc) - 3 - (apart < 0 ? -4 : apart > 0 ? 4 : 0), size: 8.5, font: d.f.b, color: KEEL }); d.p.drawText("Forecast", { x: X1 + 5, y: Y(x.psi) - 3 + apart, size: 8.5, font: d.f.b, color: INK }); for (const b of x.breaks) d.p.drawCircle({ x: X(b.age), y: Y(b.psi), size: 4, color: INK, borderColor: rgb(1, 1, 1), borderWidth: 1 });
  for (const a of [...new Set([7, 14, 21, x.T].filter(a => a <= x.T))]) { const t = `day ${a}`; d.p.drawText(t, { x: X(a) - d.f.r.widthOfTextAtSize(t, 8) / 2, y: bottom - 13, size: 8, font: d.f.r, color: SOFT }); } d.y = bottom - 46;
  const row = (k: string, v: string, bold = false) => { d.room(20); d.put(k, 0, 10.5, { width: W - 190 }); d.put(v, W - 184, 10.5, { bold, width: 184 }); d.y -= 7; d.rule(); d.y -= 14; };
  for (const b of x.breaks) row(`Broken at ${b.age} ${b.age === 1 ? "day" : "days"}, ${b.n} ${b.n === 1 ? "cylinder" : "cylinders"}`, psi(b.psi), true);
  row(`Forecast for the ${x.T}-day test`, psi(x.psi), true); row("Eight times out of ten between", `${n(Math.round(x.low / 10) * 10)} and ${psi(x.high)}`); row(`Chance that it is under ${n(x.fc)} psi`, pct(x.short), true); row(`Chance that it is under ${n(x.floor)} psi, the limit for one test`, pct(x.under)); if (x.average !== null) row(`Chance that three tests in a row average under ${n(x.fc)} psi`, pct(x.average));
  d.y -= 4; d.text(`The forecast rests on ${x.pours} finished ${x.pours === 1 ? "pour" : "pours"} of this mix${x.pours < 5 ? " and on this lab's other mixes. With so few, take it as a hint" : ", broken by this lab"}. The next deciding test is due on ${date(x.due)}.`, 0, 10); d.y -= 4;
  if (x.plan || x.planNote || x.note) { d.room(60); d.y -= 6; d.put("What the lab plans", 0, 13, { bold: true }); d.y -= 18; if (x.plan) d.text(`${DECISIONS[x.plan]}.`, 0, 10.5); for (const l of [x.planNote, x.note].filter(Boolean).join("\n").split(/\n+/).filter(Boolean)) d.text(l, 0, 10.5); d.text(x.spares ? `${x.spares} spare ${x.spares === 1 ? "cylinder is" : "cylinders are"} still in the curing room.` : "There is no spare cylinder left.", 0, 10.5); }
  if (answer) { d.room(60); d.y -= 6; d.put(`Answer from ${answer.name}, ${date(answer.on)}`, 0, 13, { bold: true, width: W }); d.y -= 18; d.text(`${REPLIES[answer.answer]}.`, 0, 10.5); if (answer.note) for (const l of answer.note.split(/\n+/)) d.text(l, 0, 10.5); }
  d.room(80); d.y -= 8; d.text(STATEMENT(x), 0, 10.5, { bold: true }); d.y -= 2; d.text(ruleText(x), 0, 9, { color: SOFT }); d.y -= 6; d.text([x.lab.name, x.lab.address, x.lab.phone, x.lab.email].filter(Boolean).join(", "), 0, 9.5, { color: SOFT }); return d.done();
}
