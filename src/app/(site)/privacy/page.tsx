import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Privacy", description: "What Earlybreak keeps, why, and how to remove it." };
export default function Page() {
  return <div className="wrap legal"><h1>Privacy</h1><p className="lead">We keep what your lab needs to follow its pours. Nothing is sold, and there are no trackers on these pages.</p>
    <h2>What we keep</h2><p>Your name, email and a scrambled form of your password. What your lab enters: projects, mixes, sets, breaks, decisions and notices, with the names and emails of the engineers you write to. The name and note of an engineer who answers. Who changed what, and when. Short-lived technical data such as the address a request came from, to stop abuse.</p>
    <h2>Why</h2><p>To run the service you signed up for. Your breaks are used for your own forecasts only. They don&apos;t go into any other lab&apos;s.</p>
    <h2>Who else sees it</h2><p>People in your workspace. An engineer with a notice link sees that notice until you switch the link off. If you pay, Stripe handles the card. We never see the card number. If mail is sent, our mail provider delivers it.</p>
    <h2>How long</h2><p>Until you delete it. A sample lab is deleted after 24 hours. When an owner deletes a workspace, its data goes at once from the live system and from backups as they expire.</p>
    <h2>Your choices</h2><p>Download your data or delete your account under Your account. Owners can export or delete the whole workspace. For anything else, <Link href="/contact" prefetch={false}>write to us</Link>.</p>
    <h2>Cookies</h2><p>One kind: the cookie that keeps you signed in.</p></div>;
}
