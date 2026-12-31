import { download, visitor } from "@/server/api";
import { Answer, answerNotice, shownOf } from "@/product/notice";
import { noticePdf } from "@/product/paper";
import { type NoticeRow, REPLIES } from "@/product/store";
/** The engineer's copy, as a file. */
export const GET = visitor<NoticeRow>("notice", async ({ visit: { row: n } }) => download(await noticePdf(n.number, shownOf(n), n.answer ? { name: n.answer_name!, at: n.answered_at!, answer: n.answer, note: n.answer_note ?? "" } : undefined), `notice-${n.number}.pdf`, "application/pdf"));
export const POST = visitor<NoticeRow>("notice", async ({ visit, body }) => { const a = await body(Answer); answerNotice(visit.workspaceId, visit.row, a); visit.record(a.name, "notice.answered", `Set ${shownOf(visit.row).set}, notice ${visit.row.number}`, undefined, [REPLIES[a.answer], a.note].filter(Boolean).join(". ")); });
