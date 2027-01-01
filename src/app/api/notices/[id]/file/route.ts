import { api, download } from "@/server/api";
import { shownOf } from "@/product/notice";
import { noticePdf } from "@/product/paper";
import type { NoticeRow } from "@/product/store";
export const GET = api(async ({ ws, params }) => { const n = ws.data.get<NoticeRow>("notice", params.id, "That notice"); return download(await noticePdf(n.number, shownOf(n), n.answer ? { name: n.answer_name!, on: n.answered_on!, answer: n.answer, note: n.answer_note ?? "" } : undefined), `notice-${n.number}.pdf`, "application/pdf"); });
