import type { Metadata } from "next";
import "./globals.css";
import { getServerLocale } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/context";
import { ThemeProvider } from "@/lib/theme/context";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CommandPalette } from "@/components/CommandPalette";

export const metadata: Metadata = {
  title: {
    default: "indiehackers.cv — The Proof-of-Work CV for Indie Hackers",
    template: "%s · indiehackers.cv",
  },
  description:
    "Verified Proof-of-Work CV for indie hackers. Verify real Stripe/Creem MRR & GitHub commits, auto-generate weekly build-in-public posters & posts, and list side projects for sale.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
  ),
  openGraph: {
    title: "indiehackers.cv — Verified Proof-of-Work CV & Weekly Digest for Indie Hackers",
    description:
      "Verify real Stripe MRR & GitHub streak, auto-generate weekly build-in-public posters, and showcase shipped products.",
    siteName: "indiehackers.cv",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "indiehackers.cv — Verified Proof-of-Work CV & Weekly Digest",
    description:
      "Verify real Stripe MRR & GitHub streak, auto-generate weekly build-in-public posters, and showcase shipped products.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();

  return (
    <html lang={locale} className="dark" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-[#F8F9FA] text-zinc-950 dark:bg-[#050507] dark:text-zinc-100 selection:bg-emerald-400/25 selection:text-emerald-900 dark:selection:text-emerald-200">
        <ThemeProvider>
          <I18nProvider initialLocale={locale}>
            <Navbar />
            <CommandPalette />
            <main className="flex-1">{children}</main>
            <Footer />
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
