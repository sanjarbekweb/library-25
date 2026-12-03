import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { Navbar } from "@/components/shared/navbar";
import { LenisProvider } from "@/components/providers/lenis-provider";
import { LandingHero } from "@/components/modules/landing/landing-hero";
import { fetchCatalogBooks, fetchPublicStats } from "@/lib/api-client";
import { LandingBentoGrid } from "@/components/modules/landing/landing-bento-grid";
import { LandingHowItWorks } from "@/components/modules/landing/landing-how-it-works";
import { LandingFaq } from "@/components/modules/landing/landing-faq";
import { LandingContact } from "@/components/modules/landing/landing-contact";
import { LandingFooter } from "@/components/modules/landing/landing-footer";

export const metadata = {
  title: "libra25 | Unified Campus Library Management Platform",
  description:
    "libra25 is a modern, all-in-one library management platform designed to streamline book discovery, hold reservations, desk checkouts, and collection tracking.",
};

export default async function HomePage() {
  const { userId, sessionClaims } = await auth();

  if (userId) {
    const role = sessionClaims?.metadata?.role;
    redirect(role === "ASSISTANT" || role === "ADMIN" ? "/staff" : "/catalog");
  }

  // Live counts and the newest titles for the hero shelf; either may be missing if the API is down.
  const [stats, newBooks] = await Promise.all([
    fetchPublicStats(),
    fetchCatalogBooks({ sort: "newest", limit: 16 })
      .then((response) => response.data)
      .catch(() => []),
  ]);

  // Smooth scrolling is a landing-page effect only; app pages keep fast native scrolling.
  return (
    <LenisProvider>
      <div className="min-h-screen flex flex-col bg-background selection:bg-brand-blue selection:text-white overflow-x-clip">
        <Navbar />

        <main className="flex-1">
          {/* 1. Hero Section */}
          <LandingHero stats={stats} newBooks={newBooks} />

          {/* 2. Bento Grid Section ("Built for Modern Libraries") */}
          <LandingBentoGrid />

          {/* 3. How borrowing works (replaces stock-photo testimonials: honest content only) */}
          <LandingHowItWorks />

          {/* 4. FAQ Section (Headless Animated Accordion) */}
          <LandingFaq />

          {/* 5. Direct Telegram Contact & Feedback */}
          <LandingContact />
        </main>

        {/* 6. Modern Campus Library Footer */}
        <LandingFooter />
      </div>
    </LenisProvider>
  );
}
