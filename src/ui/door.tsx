import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./logo";
/** The frame of the sign-in pages: a form beside the shelves of the curing room. */
export function Door({ children }: { children: ReactNode }) {
  return <div className="door"><div className="side"><Link href="/" aria-label="Earlybreak, home page"><Logo /></Link>
    <svg viewBox="0 0 420 330" aria-hidden="true"><defs><g id="dc"><path d="M0 8c0-4 9-7 20-7s20 3 20 7v62c0 4-9 7-20 7S0 74 0 70z" fill="#c9cfcb" /><ellipse cx="20" cy="8" rx="20" ry="7" fill="#e6eae6" /><path d="M6 24l4 2-3 3zM26 34l6-2 1 5zM12 48l5 3-5 2zM28 58l4 1-2 4zM18 28l3 1-2 2z" fill="#8f9995" /></g></defs>
      {[0, 1, 2].map(r => <g key={r} transform={`translate(0 ${20 + r * 104})`}>{[0, 1, 2, 3, 4, 5].map(c => (r === 1 && c === 3 ? null : <use key={c} href="#dc" x={34 + c * 60} y="6" />))}<path d="M14 84h392v8H14z" fill="#12343b" /></g>)}
      <path d="M206 206h56v10h-56z" fill="none" stroke="#12343b" strokeWidth="2" strokeDasharray="5 4" transform="translate(6 -14)" /></svg>
    <p>One cylinder left the shelf early. It says how this pour will probably end.</p></div><main>{children}</main></div>;
}
