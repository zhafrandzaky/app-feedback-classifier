import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ApiColdStartBanner } from "@/components/api-cold-start-banner";
import { ApiHealthProvider } from "@/components/api-health-provider";
import { RecapProvider } from "@/components/recap-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Klasifikasi Ulasan Aplikasi E-Wallet",
  description:
    "Alat kerja klasifikasi otomatis ulasan pengguna aplikasi dompet digital ke lima kategori pengembangan menggunakan model IndoBERTweet.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="flex min-h-dvh flex-col bg-background font-sans text-foreground antialiased">
        <ThemeProvider>
          <TooltipProvider>
            <ApiHealthProvider>
              <RecapProvider>
                <a
                  href="#main-content"
                  className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-chip)] focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
                >
                  Lewati ke konten utama
                </a>
                <SiteHeader />
                <main
                  id="main-content"
                  className="mx-auto w-full max-w-[1200px] min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8"
                >
                  <ApiColdStartBanner />
                  {children}
                </main>
                <SiteFooter />
                <Toaster />
              </RecapProvider>
            </ApiHealthProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
