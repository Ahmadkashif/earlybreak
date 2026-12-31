import { z } from "zod";
import { api } from "@/server/api";
import { sendMail } from "@/server/email";
import { Oops } from "@/server/errors";
import { limit } from "@/server/limit";
import { makeShare, stopShare } from "@/server/share";
import { nowIso } from "@/product/clock";
import { psi, shownOf, STATEMENT } from "@/product/notice";
import type { NoticeRow } from "@/product/store";
export const PATCH = api(async ({ ws, params, body }) => {
  const n = ws.data.get<NoticeRow>("notice", params.id, "That notice"), v = await body(z.discriminatedUnion("do", [z.object({ do: z.literal("withdraw") }), z.object({ do: z.literal("send"), to: z.email("Write a full email address").max(200) })])), s = shownOf(n), name = `Set ${s.set}, notice ${n.number}`;
  if (n.state === "replaced" || n.state === "withdrawn") throw new Oops(409, "This notice is no longer open. Write a new one.");
  if (v.do === "withdraw") { stopShare(ws, "notice", n.id); ws.record("notice.withdrawn", name); return { notice: ws.data.update<NoticeRow>("notice", n.id, { state: "withdrawn" }) }; }
  limit(`notice:${ws.id}`, 40, 3600); const link = makeShare(ws, "notice", n.id, { days: 90 });
  const how = await sendMail({ to: v.to, subject: `${s.project}: set ${s.set} may end short of ${s.fc.toLocaleString("en-US")} psi`, text: `${s.engineer ? `${s.engineer},\n\n` : ""}Set ${s.set}${s.place ? ` (${s.place})` : ""} was cast on ${s.cast}. From its early break we expect about ${psi(s.psi)} at ${s.T} days. The specified strength is ${s.fc.toLocaleString("en-US")} psi.\n\nRead the notice and answer here:\n${link.url}\n\n${STATEMENT(s)}\n\n${ws.name}` });
  if (how === "failed") throw new Oops(502, "The message could not be sent. Copy the link and send it yourself."); ws.record("notice.sent", name, undefined, { to: v.to, how: how === "sent" ? "by email" : "kept in the outbox" }); return { notice: ws.data.update<NoticeRow>("notice", n.id, { sent_to: v.to, sent_at: nowIso() }), how };
});
