import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getServerLocale } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/context";
import { ThemeProvider } from "@/lib/theme/context";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CommandPalette } from "@/components/CommandPalette";
import { Analytics } from "@vercel/analytics/next";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: {
    default: "indiehackers.cv — Verified Indie Hacker CVs, Playbooks & Launch Toolkit",
    template: "%s · indiehackers.cv",
  },
  description:
    "Discover real profitable indie projects with verified MRR, copy first-dollar playbooks, run a 5-second landing page audit, generate 6-platform launch copy, and claim your Proof-of-Work CV.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
  ),
  openGraph: {
    title: "indiehackers.cv — Verified Indie Hacker CVs, Playbooks & Launch Toolkit",
    description:
      "Browse profitable indie products with verified Stripe/Creem MRR, run a 5-second landing page audit, generate 6-platform launch posts, and claim your Proof-of-Work CV.",
    siteName: "indiehackers.cv",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "indiehackers.cv — Verified Indie Hacker CVs & $0→$1k Launch Toolkit",
    description:
      "Real profitable indie projects, 5-second landing page audit, 6-platform launch copy, and verified Proof-of-Work CVs.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
  ).replace(/\/$/, "");

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "indiehackers.cv",
    url: siteUrl,
    description:
      "Profitable indie projects database, founder stories, MRR leaderboard, and verified Proof-of-Work CVs.",
  };

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${jetbrainsMono.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("ihcv_site_theme");if(t==="light"){document.documentElement.classList.remove("dark");document.documentElement.style.colorScheme="light";}else{document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        {plausibleDomain && (
          <script
            defer
            data-domain={plausibleDomain}
            src="https://plausible.io/js/script.js"
          />
        )}
      </head>
      <body className="min-h-screen flex flex-col overflow-x-hidden bg-[#F8F9FA] text-zinc-950 dark:bg-[#050507] dark:text-zinc-100 selection:bg-emerald-400/25 selection:text-emerald-900 dark:selection:text-emerald-200">
        <ThemeProvider>
          <I18nProvider initialLocale={locale}>
            <Navbar />
            <CommandPalette />
            <main className="min-w-0 flex-1">{children}</main>
            <Footer />
          </I18nProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
