/** Reads the break log that a lab already keeps: one row for a set with a column for each age, or one row for each cylinder. */
import { needed, type Size, SIZES, stress } from "../engine/accept.ts";
import { db } from "../server/db.ts";
import { addDays } from "./clock.ts";
import { earlyDays, keep } from "./outlook.ts";
import { type Actor, type CylinderRow, days, type MixRow, open, type PourRow, type ProjectRow, roomFor } from "./store.ts";

export function cells(text: string): string[][] {
  const head = text.split("\n")[0], tab = head.includes("\t"), sep = tab ? "\t" : (head.match(/;/g)?.length ?? 0) > (head.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false; const s = `${text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")}\n`;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]; if (quoted) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; continue; }
    if (c === '"' && !cell.trim()) { quoted = true; cell = ""; } else if (c === sep) { row.push(cell.trim()); cell = ""; } else if (c === "\n") { row.push(cell.trim()); cell = ""; if (row.some(Boolean)) rows.push(row); row = []; } else cell += c;
  }
  return rows;
}
const num = (s: string) => (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? Number(s.replaceAll(",", "")) : /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? Number(s) : null);
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
/** "1/8/2027", "1/8/27", "2027-01-08", "Jan 8, 2027", "1/8". A year that is left out is the last one that fits. */
export function readDate(s: string, today: string): string | null {
  const d = s.trim().replace(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*,?\s+/i, "").replace(/[ T]\d{1,2}:\d\d(:\d\d(\.\d+)?)?\s*(am|pm|Z)?$/i, ""); let y = 0, m = 0, a = 0, x: RegExpExecArray | null;
  if ((x = /^(\d{4})[-/](\d\d?)[-/](\d\d?)$/.exec(d))) [y, m, a] = [+x[1], +x[2], +x[3]];
  else if ((x = /^(\d\d?)[/-](\d\d?)(?:[/-](\d{4}|\d\d))?$/.exec(d))) [m, a, y] = [+x[1], +x[2], x[3] ? +x[3] + (x[3].length === 2 ? 2000 : 0) : 0];
  else if ((x = /^([a-z]{3})[a-z]*\.? (\d\d?)(?:,? (\d{4}))?$/i.exec(d) ?? /^()()()$/.exec(d)) && x[1]) [m, a, y] = [MONTHS.indexOf(x[1].toLowerCase()) + 1, +x[2], x[3] ? +x[3] : 0];
  else if ((x = /^(\d\d?)[ -]([a-z]{3})[a-z]*[ -](\d{4}|\d\d)$/i.exec(d))) [a, m, y] = [+x[1], MONTHS.indexOf(x[2].toLowerCase()) + 1, +x[3] + (x[3].length === 2 ? 2000 : 0)];
  else return null;
  const two = (n: number) => String(n).padStart(2, "0"), of = (year: number) => `${year}-${two(m)}-${two(a)}`; if (!y) { y = +today.slice(0, 4); if (of(y) > today) y--; }
  const real = new Date(`${of(y)}T00:00:00Z`); return Number.isNaN(real.getTime()) || real.toISOString().slice(0, 10) !== of(y) ? null : of(y);
}
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** "4,120", "4120 psi", "4.1 ksi", "4120 / 4180", "4,120, 4,180", "4120*". Empty for a dash or nothing. */
export function results(s: string): number[] | null {
  const t = s.replace(/[*†]/g, "").replace(/\s*psi\b/gi, "").trim(); if (!t || /^(-+|n\/?a|tbd|hold|pending|spare|\.)$/i.test(t)) return []; const k = /^([\d.]+)\s*ksi$/i.exec(t); if (k) return [Math.round(+k[1] * 1000)];
  const out = t.split(/\s*[/;&|]\s*|,\s+|\s+/).filter(Boolean).map(num); return out.some(x => x === null) ? null : (out as number[]);
}
const COLUMNS: [string, RegExp][] = [["label", /^(set|sample|specimen|report|lab|test)?\s*(set|sample|id|no\.?|#|number|specimen|report)( ?(id|no\.?|#|number))?$/i], ["project", /project|job|site/i], ["supplier", /supplier|producer|plant|ready/i], ["fc", /f'?\s?[’`]?c\b|specified|design str|spec|required/i], ["T", /design age|acceptance age|spec(ified)? age/i], ["mix", /mix|design id|class/i], ["cast", /cast|poured|pour date|placed|made|date (of )?(pour|placement|sampl)|sampled|sample date|molded/i], ["place", /location|placement|element|structure|where|area|description/i], ["broken", /date (broken|tested|of (test|break))|broken|test(ed)? (date|on)|break date/i], ["age", /^(test )?age\b|^days$|age ?\(?d/i], ["load", /load|pounds|lbs?\b|force/i], ["psi", /psi|strength|result|stress/i], ["size", /size|diameter|cylinder type|dimension/i], ["slump", /slump/i], ["air", /air/i], ["temp", /temp/i], ["ticket", /ticket/i], ["engineer", /engineer/i]];
export interface SetIn { label: string; project: string; mix: string; supplier: string; fc: number; T: number; cast: string; place: string; size: Size; slump: number | null; air: number | null; temp: number | null; ticket: string; breaks: { age: number; on: string; psi: number; pounds: number | null }[]; known: "new" | "more" | "same" }
export interface Read { rows: SetIn[]; problems: string[] }

export function readLog(text: string, ws: Actor, now: string, size: Size): Read {
  const t = cells(text), head = t[0] ?? [], problems: string[] = []; if (t.length < 2) return { rows: [], problems: ["Paste the headings and at least one row."] }; if (t.length > 5001) return { rows: [], problems: ["That is more than 5,000 rows. Split the list."] };
  const ages = head.flatMap((h, i) => { const m = /(?:^|\D)(\d{1,3})\s*-?\s*(?:d|day|days)\b/i.exec(h); return m && !/design age/i.test(h) ? [{ i, age: +m[1] }] : []; }).filter(a => a.age > 0 && a.age <= 365), map = new Map<string, number>(); for (const [k, r] of COLUMNS) { const i = head.findIndex((h, i) => ![...map.values()].includes(i) && !ages.some(a => a.i === i) && r.test(h)); if (i >= 0) map.set(k, i); }
  const has = (k: string) => map.has(k), long = !ages.length, gone = [!has("label") && "the set number", !has("cast") && "the cast date", !has("mix") && "the mix", long && !has("psi") && !has("load") && "the results (such as 7-day and 28-day, or one row for each cylinder with Age and Psi)", long && !has("age") && !has("broken") && "the age"].filter(Boolean); if (gone.length) return { rows: [], problems: [`No column for ${gone.join(", or ")} was found. The first row must name the columns.`] };
  const mixes = new Map(ws.data.list<MixRow>("mix", { limit: 200_000 }).map(m => [norm(m.code), m])), projects = new Map(ws.data.list<ProjectRow>("project", { limit: 200_000 }).map(p => [norm(p.name), p])), sets = new Map<string, SetIn & { from: number }>(), fcOf = new Map([...mixes].map(([k, m]) => [k, m.fc]));
  t.slice(1).forEach((r, i) => {
    const get = (k: string) => (map.has(k) ? r[map.get(k)!] ?? "" : ""), bad = (s: string) => void problems.push(`Row ${i + 2}: ${s}`), label = get("label"); if (!label) return bad("no set number."); if (/^(sub ?|grand )?(total|average)s?\b/i.test(label)) return; if (label.length > 60) return bad("the set number is too long.");
    const project = (get("project") || "Unnamed project").slice(0, 120), key = `${norm(project)}\n${norm(label)}`; let s = sets.get(key);
    if (!s) {
      const cast = readDate(get("cast"), now); if (!cast) return bad(get("cast") ? `"${get("cast")}" is not a date.` : "no cast date."); if (cast > now) return bad(`the cast date ${cast} is in the future.`); if (cast < "2000-01-01") return bad(`the cast date ${cast} is before the year 2000.`);
      const mix = get("mix"); if (!mix) return bad("no mix."); if (mix.length > 60) return bad("the mix code is too long."); const given = get("fc") ? results(get("fc")) : [], fc = given?.[0] ?? fcOf.get(norm(mix)); if (given === null || (fc !== undefined && (fc < 1000 || fc > 20_000))) return bad(`"${get("fc")}" is not a specified strength in psi.`); if (!fc) return bad(`what is the specified strength of mix ${mix}? Add a column "Specified psi".`);
      const other = fcOf.get(norm(mix)); if (other !== undefined && other !== fc) return bad(`mix ${mix} is ${fc.toLocaleString("en-US")} psi here and ${other.toLocaleString("en-US")} psi elsewhere. Give one of them another code.`); fcOf.set(norm(mix), fc);
      const T = get("T") ? num(get("T").replace(/\s*days?$/i, "")) : mixes.get(norm(mix))?.design_age ?? 28; if (!T || T < 14 || T > 120 || T % 1) return bad(`"${get("T")}" is not a design age between 14 and 120 days.`);
      const z = get("size"), sz: Size | null = !z ? size : /^\s*4|4\s*x\s*8/i.test(z) ? "4x8" : /^\s*6|6\s*x\s*12/i.test(z) ? "6x12" : null; if (!sz) return bad(`"${z}" is not a cylinder size we know. Use 4x8 or 6x12.`); const some = (k: string, hi: number) => { const n = num(get(k).replace(/[^\d.]+$/, "")); return n !== null && n <= hi ? n : null; };
      s = { label, project, mix, supplier: get("supplier").slice(0, 120), fc, T, cast, place: get("place").slice(0, 200), size: sz, slump: some("slump", 36), air: some("air", 25), temp: some("temp", 130), ticket: get("ticket").slice(0, 60), breaks: [], known: "new", from: i + 2 }; sets.set(key, s);
    } else if (!long) return bad(`set ${label} is in the list twice.`);
    const add = (age: number, on: string, psi: number, pounds: number | null) => { if (on > now) return bad(`the ${age}-day result is from ${on}, which has not come yet.`); if (on <= s!.cast) return bad("the break is not after the cast date."); if (psi < 100 || psi > 30_000) return bad(`${psi.toLocaleString("en-US")} psi can't be right.`); if (s!.breaks.length >= 24) return bad("more than 24 cylinders."); s!.breaks.push({ age, on, psi: Math.round(psi / 10) * 10, pounds }); };
    if (long) {
      const b = readDate(get("broken"), now), a = num(get("age").replace(/\s*-?\s*d(ays?)?$/i, "")), age = a ?? (b ? days(s.cast, b) : null), psi = get("psi") ? results(get("psi")) : null, load = num(get("load").replace(/\s*(lbs?|pounds)\.?$/i, "")); if (!get("psi") && !get("load")) return; if (!age || age % 1 || age < 1 || age > 365) return bad("no age and no date of the break.");
      const v = psi?.[0] ?? (load ? stress(load, SIZES[s.size].inches) : null); if (!v) return bad(`"${get("psi") || get("load")}" is not a strength or a load.`); add(age, b ?? addDays(s.cast, age), v, load);
    } else for (const { i: c, age } of ages) { const l = results(r[c] ?? ""); if (l === null) { bad(`"${r[c]}" is not a strength in psi.`); continue; } for (const psi of l) add(age, addDays(s.cast, age), psi, null); }
  });
  const byLabel = new Map(ws.data.list<PourRow>("pour", { limit: 200_000 }).map(p => [`${p.project_id}\n${norm(p.label)}`, p])), cyl = new Map<string, CylinderRow[]>(); for (const c of ws.data.list<CylinderRow>("cylinder", { limit: 200_000 })) cyl.set(c.pour_id, [...(cyl.get(c.pour_id) ?? []), c]);
  const rows = [...sets.values()].map(({ from: _, ...s }) => { const p = projects.get(norm(s.project)), old = p && byLabel.get(`${p.id}\n${norm(s.label)}`); return old ? { ...s, known: fresh(s, cyl.get(old.id) ?? []).length ? ("more" as const) : ("same" as const) } : s; });
  return { rows, problems };
}
/** Results in the list that a set on file doesn't have yet, by age and count. */
function fresh(s: SetIn, have: CylinderRow[]) { const left = new Map<number, number>(); for (const c of have) if (c.psi !== null) left.set(c.age, (left.get(c.age) ?? 0) + 1); return s.breaks.filter(b => { const n = left.get(b.age) ?? 0; if (n) left.set(b.age, n - 1); return !n; }); }

/** How many past forecasts are worked out again when an old log comes in. */
export const BACK = 150;
export function saveLog(ws: Actor, rows: SetIn[], now: string) {
  const add = rows.filter(r => r.known !== "same"), open_ = add.filter(r => r.known === "new" && !r.breaks.some(b => b.age === r.T)).length; if (open_) roomFor(ws, open_);
  return db().transaction(() => {
    const mixes = new Map(ws.data.list<MixRow>("mix", { limit: 200_000 }).map(m => [norm(m.code), m])), projects = new Map(ws.data.list<ProjectRow>("project", { limit: 200_000 }).map(p => [norm(p.name), p])), touched: string[] = []; let made = 0, more = 0;
    for (const s of add) {
      let p = projects.get(norm(s.project)), m = mixes.get(norm(s.mix)); if (!p) projects.set(norm(s.project), (p = ws.data.insert<ProjectRow>("project", { name: s.project }))); if (!m) mixes.set(norm(s.mix), (m = ws.data.insert<MixRow>("mix", { code: s.mix, supplier: s.supplier, fc: s.fc, design_age: s.T })));
      const done = s.breaks.some(b => b.age === s.T); let old = ws.data.list<PourRow>("pour", { where: { project_id: p.id }, limit: 200_000 }).find(x => norm(x.label) === norm(s.label)), have: CylinderRow[] = [];
      if (old) { have = ws.data.list<CylinderRow>("cylinder", { where: { pour_id: old.id }, order: "seq" }); more++; } else { old = ws.data.insert<PourRow>("pour", { project_id: p.id, mix_id: m.id, label: s.label, place: s.place, cast_on: s.cast, size: s.size, slump: s.slump, air: s.air, temp: s.temp, ticket: s.ticket, imported: done }); made++; }
      let seq = Math.max(0, ...have.map(c => c.seq)); const put = (v: Record<string, unknown>) => ws.data.insert<CylinderRow>("cylinder", { pour_id: old!.id, seq: ++seq, ...v });
      for (const b of fresh(s, have)) { const v = { age: b.age, broken_on: b.on, psi: b.psi, pounds: b.pounds, by_name: ws.userName }, slot = have.find(c => c.psi === null && !c.aside && c.age === b.age); if (slot) { ws.data.update("cylinder", slot.id, v); slot.psi = b.psi; } else put(v); }
      // a pour that still waits needs its design-age cylinders on the list of breaks
      if (!have.length && !done && days(s.cast, now) <= s.T + 30) for (let i = 0; i < needed(s.size); i++) put({ age: s.T }); touched.push(old.id);
    }
    const f = open(ws.data), ids = new Set(touched), list = f.pours.filter(p => ids.has(p.id)); for (const p of list.slice(-BACK)) keep(ws.data, f, p, earlyDays(p, f.mixes.get(p.mix_id)!, f.cylinders.get(p.id) ?? []));
    ws.record("log.added", null, undefined, `${made} new ${made === 1 ? "set" : "sets"}, ${more} with new results`); return { made, more };
  })();
}
/** The log as a spreadsheet, one row for each cylinder. It can be pasted back. */
export function writeLog(ws: Actor): string {
  const f = open(ws.data), q = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@\t]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }, out = [["Set", "Project", "Mix", "Supplier", "Specified psi", "Design age", "Cast", "Location", "Size", "Ticket", "Age", "Date broken", "Load lb", "Psi", "Not counted because"]];
  for (const p of f.pours) { const m = f.mixes.get(p.mix_id)!; for (const c of f.cylinders.get(p.id) ?? []) out.push([p.label, f.projects.get(p.project_id)!.name, m.code, m.supplier, m.fc, m.design_age, p.cast_on, p.place, p.size, p.ticket, c.age || "", c.broken_on, c.pounds, c.psi, c.aside] as string[]); }
  return `${out.map(r => r.map(q).join(",")).join("\r\n")}\r\n`;
}
