import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do, ShareLink } from "@/client/account-forms";
import { SendNotice } from "@/client/lab";
import { day, local } from "@/product/clock";
import { shownOf } from "@/product/notice";
import { labOf, type NoticeRow, type PourRow, type ProjectRow, REPLIES } from "@/product/store";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
import { Sheet } from "@/ui/notice";
export const metadata: Metadata = { title: "Notice" };
export default async function Page({ params }: PageProps<"/app/n/[id]">) {
  const { id } = await params, ws = await pageWorkspace(), n = ws.data.find<NoticeRow>("notice", id); if (!n) notFound(); const s = shownOf(n), zone = labOf(ws.data).timezone, p = ws.data.get<PourRow>("pour", n.pour_id), project = ws.data.get<ProjectRow>("project", p.project_id), live = n.state === "open" || n.state === "answered";
  return <><div className="title"><p><Link href={`/app/p/${p.id}`}>Set {p.label}</Link></p><h1>Notice {n.number}</h1><p>Written by {n.made_by} on {day(local(n.created_at, zone))}.{n.sent_at && ` Sent to ${n.sent_to} on ${day(local(n.sent_at, zone))}.`}{n.state === "replaced" && " A newer notice took its place."}{n.state === "withdrawn" && " It was withdrawn, and its link no longer opens."}</p></div>
    <div className="offer"><div className="side">{n.answer && <blockquote><p>{REPLIES[n.answer]}</p>{n.answer_note && <p>{n.answer_note}</p>}<footer>{n.answer_name}, {day(local(n.answered_at!, zone))}</footer></blockquote>}{live && <><section><h2>Send it</h2><SendNotice id={id} to={project.engineer_email} /></section><section><h2>Or share the link</h2><p>The engineer reads the notice and answers without an account.</p><ShareLink kind="notice" id={id} link={getShare(ws, "notice", id)} /></section></>}<p className="acts"><a className="button plain" href={`/api/notices/${id}/file`} download>Download the PDF</a>{live && <Do path={`/api/notices/${id}`} method="PATCH" body={{ do: "withdraw" }} confirm="Withdraw this notice? Its link stops working.">Withdraw</Do>}</p></div><Sheet s={s} number={n.number} /></div></>;
}
