import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import { Grain } from "@/components/Grain";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteLoader } from "@/components/SiteLoader";
import { site } from "@/data/site";
import "./globals.css";

/** Matches the Birbaux Records wordmark: geometric bold sans, single-story a. */
const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-brand",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://birbauxrecords.com"),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: {
    title: site.name,
    description: site.description,
    images: ["/images/hero-still.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${montserrat.variable} h-full antialiased`}>
      <body
        className={`${montserrat.className} flex min-h-full flex-col bg-bg text-ink`}
      >
        <Grain />
        <SiteLoader>
          <SiteHeader />
          <main className="relative z-10 flex-1">{children}</main>
          <SiteFooter />
        </SiteLoader>
      </body>
    </html>
  );
}
