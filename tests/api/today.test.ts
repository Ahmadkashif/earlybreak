import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { dayOf, firstZone, today, zoneOf } from "@/server/zone";
import { seedSample } from "@/product/seed";
import { addDays, date } from "@/product/clock";
import type { NoticeRow } from "@/product/store";
import { pdfText } from "../pdf";
import { Browser, signUp } from "./helpers";
import { job, link, mixOf, notice } from "./lab";

let share: { row: NoticeRow; workspaceId: string };
vi.mock("@/server/page", () => ({ pageShare: async () => share }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
afterEach(() => { vi.useRealTimers(); });
const paper = async (r: Response) => (await pdfText(new Uint8Array(await r.arrayBuffer()))).join(" ").replace(/\s+/g, " ");
async function seen(ws: string, id: string, token: string) {
  const { default: Page } = await import("@/app/s/[token]/page"); share = { row: db().prepare("select * from notice where id = ?").get(id) as NoticeRow, workspaceId: ws };
  return renderToStaticMarkup(h("div", null, await Page({ params: Promise.resolve({ token }), searchParams: Promise.resolve({}) }))).replace(/<[^>]+>/g, "");
}
// In the first three the day in UTC is one ahead. The last is one minute later in Hawaii: a new day there too.
const CASES = [["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14"], ["Pacific/Honolulu", "2027-01-15T09:59:00Z", "2027-01-14"], ["Pacific/Honolulu", "2027-01-15T10:00:00Z", "2027-01-15"]];

test.each(CASES)("%s at %s: the engineer answers on the lab's day, and a new zone leaves it", async (timezone, now, day) => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  const p = await signUp(), { notice: n } = await notice(p); await p.ok("PATCH", "/api/lab", { timezone }); const t = await link(p, n.id), c = new Browser();
  await c.ok("POST", `/api/shared/${t}`, { answer: "noted", name: "Elena Voss" });
  for (const zone of [timezone, "America/Puerto_Rico", "Pacific/Honolulu"]) {
    await p.ok("PATCH", "/api/lab", { timezone: zone });
    expect(await paper(await p.get(`/api/notices/${n.id}/file`))).toContain(`Answer from Elena Voss, ${date(day)}`);
    expect(await paper(await c.get(`/api/shared/${t}`))).toContain(`Answer from Elena Voss, ${date(day)}`);
    expect(await seen(p.ws, n.id, t)).toContain(`Elena Voss, ${date(day)}:`);
  }
});
test.each(CASES)("%s at %s: a set can be cast today and not tomorrow", async (timezone, now, day) => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  const p = await signUp(); await p.ok("PATCH", "/api/lab", { timezone }); const project = await job(p), mix = await mixOf(p), cast = (label: string, cast_on: string) => p.post("/api/pours", { project_id: project, mix_id: mix, label, cast_on });
  const no = await cast("A", addDays(day, 1)); expect([no.status, (await no.json()).error]).toEqual([400, "The cast date is in the future."]);
  expect((await cast("B", day)).status).toBe(200);
});
const headers = (zone: string) => new Headers({ "x-time-zone": zone });
test("the days of a link and of the trial, and the name of the export, go by the lab's zone", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-15T01:00:00Z") });
  const p = await signUp(), { notice: q } = await notice(p); await link(p, q.id);
  db().prepare("update share set expires_at = '2099-01-15T09:00:00.000Z', opened_at = '2027-01-15T01:00:00.000Z'").run();
  for (const [timezone, until, now] of [["America/New_York", "2099-01-15", "2027-01-14"], ["America/Los_Angeles", "2099-01-15", "2027-01-14"], ["Pacific/Honolulu", "2099-01-14", "2027-01-14"]]) {
    await p.ok("PATCH", "/api/lab", { timezone });
    expect((await p.ok("POST", "/api/shares", { kind: "notice", id: q.id, do: "make" })).link).toMatchObject({ until, opened: now });
    expect(dayOf({ id: p.ws }, "2099-01-15T09:00:00Z")).toBe(until);
    expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain(`export-${now}.zip`);
  }
});
test("a new workspace starts in the zone of the browser, when our list has its clock", async () => {
  const p = await signUp(), ws = { id: p.ws }, { lab } = await p.ok("GET", "/api/lab"); expect(lab.timezone).toBe("America/New_York");
  for (const [given, zone] of [["America/Los_Angeles", "America/Los_Angeles"], ["America/Detroit", "America/New_York"], ["America/Boise", "America/Denver"], ["America/Phoenix", "America/Phoenix"], ["Europe/London", "America/Phoenix"], ["no zone", "America/Phoenix"]]) { firstZone(ws, headers(given)); expect([given, zoneOf(ws).zone]).toEqual([given, zone]); }
  expect((await p.ok("GET", "/api/lab")).lab.timezone).toBe("America/Phoenix");
});
test("the sample is filled by the day of the visitor's zone", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-15T07:00:00Z") });
  const p = await signUp(), ws = { id: p.ws, data: scoped(p.ws) }; firstZone(ws, headers("America/Los_Angeles")); await seedSample(ws);
  expect([zoneOf(ws).zone, today(ws)]).toEqual(["America/Los_Angeles", "2027-01-14"]);
  expect(db().prepare("select label from pour where workspace_id = ? and cast_on > ?").all(p.ws, "2027-01-14")).toEqual([]);
});
