import type { Metadata } from "next";
export const metadata: Metadata = { title: "Terms", description: "The terms for using Earlybreak." };
export default function Page() {
  return <div className="wrap legal"><h1>Terms</h1><p className="lead">Plain terms for using Earlybreak.</p>
    <h2>What it does</h2><p>Earlybreak works out a likely design-age strength from the breaks you enter, with a range and a chance. These are forecasts. They miss some weak pours and flag some sound ones, and we show how often.</p>
    <h2>What it is not</h2><p>It is not a test, a test report or an engineer&apos;s opinion. It doesn&apos;t accept or refuse concrete and doesn&apos;t say that a structure is safe. Tests at the design age and the project&apos;s specification decide.</p>
    <h2>What you do</h2><p>You test by the standards your work requires, check what you enter and decide what to do about a flag. You choose what to send to an engineer. You keep your passwords safe.</p>
    <h2>Paying</h2><p>The first 30 days are free. After that you pay by the month, in advance. You can stop at the end of any month. If prices change, you hear it at least 30 days before.</p>
    <h2>Your data</h2><p>It stays yours. We use it only to run the service for you. You can export it at any time, also after a trial or a plan has ended.</p>
    <h2>Fair use</h2><p>Don&apos;t try to break in, overload the service or see another lab&apos;s data.</p>
    <h2>If something goes wrong</h2><p>We fix faults as fast as we can and tell you about any that touch your records. As far as the law allows, we are not liable for losses from a forecast that was wrong or missing, and in any case for no more than what you paid in the last 12 months.</p>
    <h2>Ending</h2><p>You can delete your workspace at any time. We may close an account that breaks these terms, after telling you why.</p></div>;
}
