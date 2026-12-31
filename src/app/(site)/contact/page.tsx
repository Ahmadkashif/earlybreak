import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
export const metadata: Metadata = { title: "Contact", description: "Ask about your lab, a fault, or a forecast that looks wrong." };
export default function Page() { return <div className="wrap contact"><div><h1>Contact</h1><p className="lead">A question about your lab, a fault, or a forecast that looks wrong: write it here.</p><p>For a forecast, give the early break and its age, the mix&apos;s specified strength and what the test showed. Please leave out the names of projects and clients.</p></div><ContactForm /></div>; }
