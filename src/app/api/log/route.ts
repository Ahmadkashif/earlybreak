import { z } from "zod";
import { api, download } from "@/server/api";
import { today } from "@/product/clock";
import { readLog, saveLog, writeLog } from "@/product/log";
import { labOf } from "@/product/store";
export const POST = api(async ({ ws, body }) => {
  const { text, save } = await body(z.object({ text: z.string().max(1_500_000, "That list is too long. Split it."), save: z.boolean().default(false) })), lab = labOf(ws.data), now = today(lab.timezone), got = readLog(text, ws, now, lab.size);
  return save && got.rows.length ? { ...got, ...saveLog(ws, got.rows, now) } : got;
});
export const GET = api(({ ws }) => download(writeLog(ws), "break-log.csv", "text/csv; charset=utf-8"));
