import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Inter } from "next/font/google";
import { QueryProvider } from "@/components/providers/query-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { LanguageProvider } from "@/components/providers/language-provider";
import { ServiceWorkerRegistrar } from "@/components/providers/service-worker-registrar";
import { InteractionFeedback } from "@/components/providers/interaction-feedback";
import { NavigationProgress } from "@/components/shared/navigation-progress";
import { Suspense } from "react";
import "./globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({
  variable: "--font-sans-main",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "libra25 — School Library Management",
    template: "%s | libra25",
  },
  description:
    "libra25 is a modern school library management platform with typo-tolerant search, rapid circulation desk workflows, and real-time collection analytics.",
  applicationName: "libra25",
  // Icons come from the app/icon.svg, app/apple-icon.png and app/favicon.ico file conventions;
  // the web app manifest from app/manifest.ts.
  appleWebApp: {
    capable: true,
    title: "libra25",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets content use the full screen on notched phones; layouts pad with safe-area insets.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF9F5" },
    { media: "(prefers-color-scheme: dark)", color: "#0D0F12" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        suppressHydrationWarning
        className={cn(
          "h-full antialiased font-sans",
          inter.variable
        )}
      >
        <head>
          <link rel="preconnect" href="https://covers.openlibrary.org" />
        </head>
        <body className="min-h-full flex flex-col bg-background text-foreground">
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange={false}>
            <LanguageProvider>
              <QueryProvider>
                <Suspense fallback={null}>
                  <NavigationProgress />
                </Suspense>
                {children}
                <ToastProvider />
                <InteractionFeedback />
                <ServiceWorkerRegistrar />
              </QueryProvider>
            </LanguageProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
