"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Button } from "@/components/ui/button";
import { useUser, SignInButton } from "@clerk/nextjs";
import { useLanguage } from "@/components/providers/language-provider";
import { ClickSpark } from "@/components/ui/click-spark";
import type { PublicLibraryStats } from "@/lib/api-client";
import heroImg from "@/public/hero.png";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export function LandingHero({ stats }: { stats?: PublicLibraryStats | null }) {
  const { language } = useLanguage();
  const { isSignedIn, isLoaded, user } = useUser();
  const userRole = user?.publicMetadata?.role as string | undefined;
  const isAssistantOrAdmin = userRole === "ASSISTANT" || userRole === "ADMIN";

  const sectionRef = useRef<HTMLElement>(null);
  const visualZoneRef = useRef<HTMLDivElement>(null);
  const sculptureRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  // Localized headline lines
  const headlineLine1 =
    language === "uz"
      ? "Kutubxona boshqaruvi"
      : language === "ru"
      ? "Управление библиотекой"
      : "Library workflows with";

  const headlineLine2 =
    language === "uz"
      ? "tezlik va qulaylik."
      : language === "ru"
      ? "точностью и скоростью."
      : "speed and simplicity.";

  const subtitle =
    language === "uz"
      ? "Kitoblarni tezkor qidirish, band qilish, 10 soniyalik ijara va kitoblar fondini boshqarishning zamonaviy platformasi."
      : language === "ru"
      ? "Удобный поиск книг, онлайн-бронирование, выдача на стойке за 10 секунд и учет библиотечного фонда."
      : "Streamline book discovery, hold reservations, desk checkouts, and collection tracking with speed and simplicity.";

  const badgeText =
    language === "uz"
      ? "Yangi avlod kutubxona tizimi"
      : language === "ru"
      ? "Платформа нового поколения"
      : "Campus Library Platform";

  const primaryBtnText =
    language === "uz"
      ? "Katalogni ko'rish"
      : language === "ru"
      ? "Открыть каталог"
      : "Visit Catalog";

  const exploreText =
    language === "uz"
      ? "Imkoniyatlarni ko‘rish →"
      : language === "ru"
      ? "Смотреть возможности →"
      : "See how it works →";

  // Live counts from the catalog (never fabricated). Hidden entirely when unavailable.
  const numberFormat = new Intl.NumberFormat(language === "ru" ? "ru-RU" : language === "uz" ? "uz-UZ" : "en-US");
  const heroStats = stats
    ? [
        {
          value: stats.titles,
          label: language === "uz" ? "kitob nomlari" : language === "ru" ? "названий в каталоге" : "titles in the catalog",
        },
        {
          value: stats.availableCopies,
          label: language === "uz" ? "nusxa javonda" : language === "ru" ? "экземпляров на полке" : "copies on the shelf",
        },
        {
          value: stats.readers,
          label: language === "uz" ? "ro‘yxatdagi o‘quvchilar" : language === "ru" ? "читателей" : "registered readers",
        },
      ]
    : [];

  // GSAP Orchestration with useGSAP
  useGSAP(
    () => {
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        gsap.set(
          [
            ".hero-badge",
            ".hero-title-1",
            ".hero-title-2",
            ".hero-subtitle",
            ".hero-actions",
            ".hero-stats",
            ".hero-visual",
          ],
          { opacity: 1, visibility: "visible", y: 0, scale: 1 }
        );
        return;
      }

      // Initial coordinated hero timeline entrance with explicit fromTo
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      tl.fromTo(
        ".hero-badge",
        { opacity: 0, y: -20 },
        { opacity: 1, y: 0, duration: 0.6, clearProps: "transform,opacity,visibility" }
      )
        .fromTo(
          ".hero-title-1",
          { opacity: 0, y: 30 },
          { opacity: 1, y: 0, duration: 0.7, clearProps: "transform,opacity,visibility" },
          "-=0.35"
        )
        .fromTo(
          ".hero-title-2",
          { opacity: 0, y: 30 },
          { opacity: 1, y: 0, duration: 0.7, clearProps: "transform,opacity,visibility" },
          "-=0.45"
        )
        .fromTo(
          ".hero-subtitle",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.6, clearProps: "transform,opacity,visibility" },
          "-=0.4"
        )
        .fromTo(
          ".hero-actions",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.55, clearProps: "transform,opacity,visibility" },
          "-=0.35"
        )
        .fromTo(
          ".hero-stats",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.55, clearProps: "transform,opacity,visibility" },
          "-=0.35"
        )
        .fromTo(
          ".hero-visual",
          { opacity: 0, scale: 0.88, y: 35 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 1.1,
            ease: "back.out(1.2)",
            clearProps: "transform,scale,opacity,visibility",
          },
          "-=1.0"
        );

      // Continuous gentle idle floating oscillation on 3D sculpture
      gsap.to(".hero-floating-sculpture", {
        y: -14,
        rotationZ: 1.5,
        duration: 3.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // Soft ambient breathing on spotlight glow
      if (glowRef.current) {
        gsap.to(glowRef.current, {
          scale: 1.15,
          opacity: 0.75,
          duration: 4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      // Interactive 3D Perspective Tilt on Mouse Movement
      const visualZone = visualZoneRef.current;
      const sculptureEl = sculptureRef.current;

      if (visualZone && sculptureEl) {
        gsap.set(sculptureEl, {
          transformPerspective: 1200,
          transformStyle: "preserve-3d",
        });

        const rotX = gsap.quickTo(sculptureEl, "rotationX", {
          duration: 0.35,
          ease: "power2.out",
        });
        const rotY = gsap.quickTo(sculptureEl, "rotationY", {
          duration: 0.35,
          ease: "power2.out",
        });
        const scaleTo = gsap.quickTo(sculptureEl, "scale", {
          duration: 0.4,
          ease: "power2.out",
        });

        const glowEl = glowRef.current;
        const glowMoveX = glowEl
          ? gsap.quickTo(glowEl, "x", { duration: 0.5, ease: "power2.out" })
          : null;
        const glowMoveY = glowEl
          ? gsap.quickTo(glowEl, "y", { duration: 0.5, ease: "power2.out" })
          : null;

        const handleMouseEnter = () => {
          scaleTo(1.04);
        };

        const handleMouseMove = (e: MouseEvent) => {
          const rect = visualZone.getBoundingClientRect();
          if (!rect.width || !rect.height) return;

          // Normalized coordinates (-0.5 to +0.5) centered on the visual container
          const xNorm = (e.clientX - rect.left) / rect.width - 0.5;
          const yNorm = (e.clientY - rect.top) / rect.height - 0.5;

          // Dynamic 3D tilt tracking cursor
          rotY(xNorm * 26);
          rotX(-yNorm * 26);

          if (glowMoveX && glowMoveY) {
            glowMoveX(xNorm * 35);
            glowMoveY(yNorm * 35);
          }
        };

        const handleMouseLeave = () => {
          rotX(0);
          rotY(0);
          scaleTo(1);
          if (glowMoveX && glowMoveY) {
            glowMoveX(0);
            glowMoveY(0);
          }
        };

        visualZone.addEventListener("mouseenter", handleMouseEnter);
        visualZone.addEventListener("mousemove", handleMouseMove);
        visualZone.addEventListener("mouseleave", handleMouseLeave);

        return () => {
          visualZone.removeEventListener("mouseenter", handleMouseEnter);
          visualZone.removeEventListener("mousemove", handleMouseMove);
          visualZone.removeEventListener("mouseleave", handleMouseLeave);
        };
      }
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="product"
      ref={sectionRef}
      className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-center bg-slate-100/70 dark:bg-[#07090D] border-b border-border/80 dark:border-white/10 py-12 lg:py-20 overflow-hidden text-foreground dark:text-white transition-colors duration-300"
    >
      <ClickSpark
        sparkColor="#3B82F6"
        sparkSize={22}
        sparkRadius={38}
        sparkCount={10}
        duration={500}
        extraScale={1.2}
        className="flex flex-col justify-center py-6 sm:py-12"
      >
        {/* Background Radial Ambiance */}
        <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-brand-blue/10 dark:bg-brand-blue/15 rounded-full blur-[120px] pointer-events-none -z-0" />
        <div className="absolute bottom-10 left-10 w-[350px] h-[350px] bg-indigo-500/10 dark:bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none -z-0" />

        <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Hero Content & CTAs */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-8 text-left">
              {/* Top Pill Capsule Badge */}
              <div className="hero-badge will-change-transform">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border/90 dark:border-white/15 bg-card/80 dark:bg-white/5 backdrop-blur-md text-xs text-muted-foreground dark:text-white/80 shadow-2xs">
                  <span className="px-1.5 py-0.5 rounded-full bg-brand-blue/10 dark:bg-white/20 text-[10px] font-bold text-brand-blue dark:text-white uppercase tracking-wider">
                    NEW
                  </span>
                  <span>{badgeText}</span>
                </div>
              </div>

              {/* Main Headline */}
              <div className="space-y-1">
                <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.12]">
                  <span className="hero-title-1 text-muted-foreground dark:text-white/60 block font-normal will-change-transform">
                    {headlineLine1}
                  </span>
                  <span className="hero-title-2 text-foreground dark:text-white block font-extrabold will-change-transform">
                    {headlineLine2}
                  </span>
                </h1>
              </div>

              {/* Subtitle Description */}
              <p className="hero-subtitle text-sm sm:text-base text-muted-foreground dark:text-zinc-400 max-w-xl leading-relaxed font-normal will-change-transform">
                {subtitle}
              </p>

              {/* Action Buttons */}
              <div className="hero-actions flex items-center gap-5 pt-2 will-change-transform">
                {!isLoaded ? (
                  <div className="h-11 w-36 rounded-full bg-muted/60 animate-pulse" />
                ) : isSignedIn ? (
                  <Button
                    size="lg"
                    asChild
                    className="rounded-full bg-brand-blue dark:bg-white text-white dark:text-zinc-950 font-bold px-7 py-3 shadow-md hover:bg-brand-blue/90 dark:hover:bg-zinc-100 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Link href={isAssistantOrAdmin ? "/admin" : "/catalog"}>
                      {isAssistantOrAdmin ? "Admin Workspace" : primaryBtnText}
                    </Link>
                  </Button>
                ) : (
                  <SignInButton mode="modal" fallbackRedirectUrl="/catalog" forceRedirectUrl="/catalog">
                    <Button
                      size="lg"
                      className="rounded-full bg-brand-blue dark:bg-white text-white dark:text-zinc-950 font-bold px-7 py-3 shadow-md hover:bg-brand-blue/90 dark:hover:bg-zinc-100 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      {primaryBtnText}
                    </Button>
                  </SignInButton>
                )}

                <a
                  href="#features"
                  className="inline-flex items-center min-h-[44px] px-2 text-sm font-semibold text-muted-foreground dark:text-zinc-400 hover:text-foreground dark:hover:text-white transition-colors cursor-pointer"
                >
                  {exploreText}
                </a>
              </div>

              {/* Live collection metrics from the catalog API */}
              {heroStats.length > 0 && (
                <dl className="hero-stats pt-6 sm:pt-8 grid grid-cols-3 gap-4 sm:gap-8 max-w-xl border-t border-border/80 dark:border-white/10 will-change-transform">
                  {heroStats.map((stat) => (
                    <div key={stat.label} className="space-y-0.5 min-w-0">
                      <dd className="text-2xl sm:text-4xl font-extrabold text-foreground dark:text-white tracking-tight font-display tabular-nums">
                        {numberFormat.format(stat.value)}
                      </dd>
                      <dt className="text-[11px] sm:text-xs text-muted-foreground dark:text-zinc-400 font-medium leading-snug">
                        {stat.label}
                      </dt>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            {/* Right Column: 3D Ribbed Book Bloom Sculpture with Interactive Tilt */}
            <div
              ref={visualZoneRef}
              className="hero-visual lg:col-span-5 relative flex items-center justify-center lg:justify-end [perspective:1200px] will-change-transform"
            >
              {/* Ambient Multi-Layered Radial Spotlight Glow */}
              <div
                ref={glowRef}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 sm:w-[420px] h-80 sm:h-[420px] bg-gradient-to-tr from-brand-blue/20 dark:from-brand-blue/30 via-brand-blue/10 dark:via-brand-blue/15 to-brand-yellow/10 dark:to-brand-yellow/10 rounded-full blur-[110px] pointer-events-none will-change-transform"
              />

              {/* Interactive 3D Tilt Container (Receives direct cursor events) */}
              <div
                ref={sculptureRef}
                className="relative z-10 w-full max-w-[380px] sm:max-w-[460px] lg:max-w-[520px] aspect-square flex items-center justify-center [transform-style:preserve-3d] cursor-pointer will-change-transform"
              >
                {/* Isolated Idle Floating Layer */}
                <div className="hero-floating-sculpture w-full h-full flex items-center justify-center [transform-style:preserve-3d] pointer-events-none">
                  <Image
                    src={heroImg}
                    alt="libra25 3D Origami Book Bloom Sculpture"
                    priority
                    unoptimized
                    className="w-full h-full object-contain -scale-x-100 drop-shadow-[0_20px_50px_rgba(120,80,255,0.25)] dark:drop-shadow-[0_25px_60px_rgba(120,80,255,0.35)] drop-shadow-[0_10px_25px_rgba(29,97,255,0.15)] dark:drop-shadow-[0_10px_25px_rgba(29,97,255,0.25)] select-none pointer-events-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </ClickSpark>
    </section>
  );
}
