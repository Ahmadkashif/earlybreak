import type { Metadata } from "next";
import { AnswerForm } from "@/client/lab";
import { date } from "@/product/clock";
import { shownOf } from "@/product/notice";
import { type NoticeRow, REPLIES } from "@/product/store";
import { pageShare } from "@/server/page";
import { Sheet } from "@/ui/notice";
export const metadata: Metadata = { title: "Early strength notice", robots: "noindex" };
/** What the engineer sees: the frozen notice and one answer. */
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row: n } = await pageShare<NoticeRow>("notice", token), s = shownOf(n), live = n.state === "open" || n.state === "answered";
  return <main className="reader"><Sheet s={s} number={n.number} page /><section className="answer" aria-labelledby="an"><h2 id="an">{!live ? "This notice is no longer open" : n.answer ? "Your answer is with the lab" : "Tell the lab what you want"}</h2>
    {n.answer && <p role="status">{n.answer_name}, {date(n.answered_on!)}: {REPLIES[n.answer]}.{n.answer_note && ` ${n.answer_note}`}</p>}{live ? n.answer ? <details><summary>Change the answer</summary><AnswerForm token={token} /></details> : <AnswerForm token={token} /> : <p>There is a newer notice for this pour. Ask {s.lab.name} for its link.</p>}<p><a href={`/api/shared/${token}`} download>Download as a PDF</a></p></section></main>;
}
