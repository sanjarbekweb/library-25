"use client";

import Link from "next/link";
import { BookCover } from "@/components/shared/book-cover";
import { Clock, CheckCircle2, XCircle, AlertTriangle, BookOpen, Users } from "lucide-react";
import { AppShellLayout } from "@/components/shared/app-shell-layout";
import { ReservationCancelButton } from "@/app/reservations/reservation-cancel-button";
import { useLanguage } from "@/components/providers/language-provider";
import React from "react";
import type { StudentReservationItem } from "@/hooks/api/useReservations";

// useSyncExternalStore requires getSnapshot to return the same value until the store changes.
// Returning Date.now() directly gave a new value on every call, so React re-rendered forever
// ("Maximum update depth exceeded"). The clock is a cached value refreshed once a minute.
let clockNow = 0;

function subscribeToClock(callback: () => void) {
  clockNow = Date.now(); // React re-reads the snapshot right after subscribing.
  const interval = setInterval(() => {
    clockNow = Date.now();
    callback();
  }, 60_000);
  return () => clearInterval(interval);
}

function getClockSnapshot() {
  return clockNow;
}

function getServerClockSnapshot() {
  return 0;
}

function useCurrentTime(): number {
  return React.useSyncExternalStore(subscribeToClock, getClockSnapshot, getServerClockSnapshot);
}

interface StudentReservationsViewProps {
  reservations: StudentReservationItem[];
}

export function StudentReservationsView({ reservations }: StudentReservationsViewProps) {
  const now = useCurrentTime();
  const { t, language } = useLanguage();

  // Ready-for-pickup holds first, then waitlist places in line order.
  const activeReservations = reservations
    .filter((r) => r.status === "PENDING" || r.status === "WAITING")
    .sort((a, b) => (a.status === b.status ? (a.queuePosition ?? 0) - (b.queuePosition ?? 0) : a.status === "PENDING" ? -1 : 1));
  const pastReservations = reservations.filter((r) => r.status !== "PENDING" && r.status !== "WAITING");

  const headerTitle = t("myHolds");
  const activeCountLabel = language === "uz"
    ? `${activeReservations.length} ta faol bandlik`
    : language === "ru"
    ? `${activeReservations.length} активных броней`
    : `${activeReservations.length} Active Hold${activeReservations.length === 1 ? "" : "s"}`;

  const noHoldsText = language === "uz"
    ? "Hozirda faol band qilingan kitoblar yo'q"
    : language === "ru"
    ? "Нет активных бронирований"
    : "No active book reservations";

  const exploreCatalogSubtitle = language === "uz"
    ? "Katalogdan istalgan kitobni topib, nusxasini band qiling va kutubxonadan olib keting."
    : language === "ru"
    ? "Выберите любую книгу в каталоге и забронируйте экземпляр для самовывоза."
    : "Explore the catalog and click 'Reserve Book for Pickup' on any available title to hold a physical copy.";

  const browseCatalogText = language === "uz" ? "Katalogni ko'rish →" : language === "ru" ? "Открыть каталог →" : "Browse Catalog →";
  const historyHeading = language === "uz" ? `Bandliklar tarixi (${pastReservations.length})` : language === "ru" ? `История бронирований (${pastReservations.length})` : `Reservation History (${pastReservations.length})`;

  return (
    <AppShellLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Header Title */}
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <h1 className="font-display font-bold text-xl sm:text-2xl text-foreground">
            {headerTitle}
          </h1>
          <span className="text-xs px-3 py-1 rounded-full bg-accent text-foreground border border-border font-medium">
            {activeCountLabel}
          </span>
        </div>

        {/* Active Reservations Section */}
        <section className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs space-y-4">
          <h2 className="font-display font-bold text-base sm:text-lg text-foreground flex items-center gap-2">
            <Clock className="h-5 w-5 text-brand-blue shrink-0" />
            {t("activeHoldCount")} ({activeReservations.length})
          </h2>

          {activeReservations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-6 sm:p-8 text-center bg-card space-y-3">
              <BookOpen className="h-8 w-8 text-muted-foreground/40 mx-auto" />
              <p className="text-sm font-medium text-foreground">{noHoldsText}</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                {exploreCatalogSubtitle}
              </p>
              <Link href="/catalog">
                <button className="text-xs font-bold text-brand-blue hover:underline pt-2 cursor-pointer inline-flex items-center gap-1 min-h-[36px]">
                  {browseCatalogText}
                </button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {activeReservations.map((item) => {
                const expiresDate = new Date(item.expiresAt);
                const isWaiting = item.status === "WAITING";
                const isNearingExpiry = !isWaiting && now > 0 && expiresDate.getTime() - now < 1000 * 60 * 60 * 12;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-border bg-card p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                      {/* Cover Thumbnail */}
                      <BookCover
                        title={item.bookTitle}
                        author={item.bookAuthor}
                        coverImageUrl={item.coverImageUrl}
                        sizes="48px"
                        compact
                        className="w-12 shrink-0 rounded-lg border border-border shadow-2xs"
                      />

                      {/* Details */}
                      <div className="space-y-1 min-w-0 flex-1">
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-accent text-foreground border border-border inline-block">
                          {item.category}
                        </span>
                        <h3 className="font-display font-bold text-sm sm:text-base text-foreground leading-snug truncate">
                          <Link href={`/books/${item.bookId}`} className="hover:text-brand-blue transition-colors">
                            {item.bookTitle}
                          </Link>
                        </h3>
                        <p className="text-xs text-muted-foreground truncate">by {item.bookAuthor}</p>
                        {item.copyBarcode && (
                          <p className="text-[11px] text-muted-foreground font-mono">
                            Barcode: <span className="font-semibold text-foreground">{item.copyBarcode}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Expiration & Cancellation */}
                    <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-2.5 w-full md:w-auto shrink-0 border-t md:border-t-0 border-border/80 pt-3 md:pt-0">
                      {isWaiting ? (
                        <div className="flex flex-col items-start md:items-end gap-0.5">
                          <span className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold px-3 py-1 rounded-full bg-muted text-foreground border border-border">
                            <Users className="h-3.5 w-3.5 text-brand-blue shrink-0" aria-hidden="true" />
                            {language === "uz"
                              ? `Navbatda: ${item.queuePosition ?? "—"}-o'rin`
                              : language === "ru"
                              ? `Место в очереди: ${item.queuePosition ?? "—"}`
                              : `#${item.queuePosition ?? "—"} in line`}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {language === "uz"
                              ? "Nusxa qaytarilganda siz uchun ajratiladi."
                              : language === "ru"
                              ? "Экземпляр отложат для вас, когда его вернут."
                              : "A copy is set aside for you when one is returned."}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {language === "uz" ? "Olishga tayyor · muddat" : language === "ru" ? "Готово к выдаче · до" : "Ready for pickup · by"}{" "}
                            {expiresDate.toLocaleDateString()} {expiresDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      )}

                      {isNearingExpiry && (
                        <span className="text-[11px] text-foreground flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3 text-brand-blue shrink-0" />
                          {language === "uz" ? "Olib ketish muddati tugamoqda" : language === "ru" ? "Срок выдачи скоро истечет" : "Pickup window expiring soon"}
                        </span>
                      )}

                      <ReservationCancelButton
                        reservationId={item.id}
                        bookId={item.bookId}
                        label={
                          isWaiting
                            ? language === "uz" ? "Navbatdan chiqish" : language === "ru" ? "Покинуть очередь" : "Leave Waitlist"
                            : undefined
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Past Reservation History */}
        {pastReservations.length > 0 && (
          <section className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs space-y-4">
            <h2 className="font-display font-bold text-base sm:text-lg text-foreground flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-muted-foreground shrink-0" />
              {historyHeading}
            </h2>

            <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border/60">
              {pastReservations.map((item) => (
                <div key={item.id} className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="space-y-0.5 min-w-0">
                      <Link href={`/books/${item.bookId}`} className="font-bold text-foreground hover:underline truncate block">
                        {item.bookTitle}
                      </Link>
                      <p className="text-muted-foreground truncate">by {item.bookAuthor}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>

                    {item.status === "FULFILLED" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-blue/10 text-brand-blue dark:text-blue-400 border border-brand-blue/20 font-semibold text-[11px]">
                        <CheckCircle2 className="h-3 w-3" /> {t("holdFulfilled")}
                      </span>
                    )}

                    {item.status === "CANCELLED" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border font-medium text-[11px]">
                        <XCircle className="h-3 w-3" /> {t("holdCancelled")}
                      </span>
                    )}

                    {item.status === "EXPIRED" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border font-medium text-[11px]">
                        <AlertTriangle className="h-3 w-3" /> {t("holdExpired")}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShellLayout>
  );
}
