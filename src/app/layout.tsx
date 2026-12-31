import type { Metadata } from "next";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { product } from "@config";
import { env } from "@/server/env";
import "./globals.css";
import "./site.css";

export function generateMetadata(): Metadata {
  const description = "Earlybreak reads your lab's 7-day cylinder breaks and tells you which pour will probably end short on day 28, while a spare can still be broken and the engineer can still act.";
  return { metadataBase: new URL(env.appUrl), title: { default: `${product.name}: see a short pour in the first week`, template: `%s | ${product.name}` }, description, openGraph: { siteName: product.name, type: "website", images: [{ url: "/share.png", width: 1200, height: 630, alt: "A concrete frame going up floor by floor, with test cylinders on a shelf beside it and one floor marked in red" }] }, twitter: { card: "summary_large_image" } };
}
export default function Layout({ children }: { children: ReactNode }) {
  preload("/fonts/geologica.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return <html lang="en"><body>{children}</body></html>;
}
