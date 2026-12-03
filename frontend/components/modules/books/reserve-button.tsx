"use client";

import { useState, useTransition, useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { Bookmark, Clock, CheckCircle2, AlertCircle, Loader2, X, RefreshCw, Users } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import {
  requestReservationApi,
  cancelReservationApi,
  joinWaitlistApi,
  type BookHoldState,
} from "@/hooks/api/useReservations";
import { useLanguage } from "@/components/providers/language-provider";
import { describeError } from "@/lib/api/request";
import { cn } from "@/lib/utils";
import { ReserveHoldModal } from "./reserve-hold-modal";

type Language = "en" | "uz" | "ru";
type ActiveHold = NonNullable<BookHoldState["hold"]>;

interface ReserveButtonProps {
  bookId: string;
  availableCopiesCount: number;
  hold?: BookHoldState["hold"];
  /** Readers already in this title's waitlist. */
  waitingCount?: number;
  isSignedIn: boolean;
  bookTitle?: string;
}

const COPY = {
  signIn: { en: "Sign In to Reserve Book", uz: "Band qilish uchun tizimga kiring", ru: "Войдите для бронирования" },
  holdReady: {
    en: "Your copy is held at the circulation desk for pickup.",
    uz: "Nusxangiz ijara stolida sizni kutmoqda.",
    ru: "Ваш экземпляр ждёт вас на стойке выдачи.",
  },
  holdPlaced: {
    en: "Hold placed. Pick up your copy at the circulation desk before the deadline.",
    uz: "Band qilindi. Nusxani muddat tugaguncha ijara stolidan oling.",
    ru: "Бронь оформлена. Заберите книгу на стойке выдачи до конца срока.",
  },
  holdCancelled: { en: "Hold cancelled.", uz: "Band qilish bekor qilindi.", ru: "Бронь отменена." },
  joinWaitlist: { en: "Join Waitlist", uz: "Navbatga yozilish", ru: "Встать в очередь" },
  leaveWaitlist: { en: "Leave Waitlist", uz: "Navbatdan chiqish", ru: "Покинуть очередь" },
  joinedWaitlist: {
    en: "You're on the waitlist. We'll set a copy aside for you when one comes back.",
    uz: "Siz navbatdasiz. Nusxa qaytarilganda u siz uchun ajratiladi.",
    ru: "Вы в очереди. Когда экземпляр вернут, его отложат для вас.",
  },
  leftWaitlist: { en: "You've left the waitlist.", uz: "Navbatdan chiqdingiz.", ru: "Вы покинули очередь." },
  firstInLine: { en: "No one is waiting yet — you'd be first in line.", uz: "Hozircha navbat yo'q — siz birinchi bo'lasiz.", ru: "Очереди пока нет — вы будете первым." },
  allCopiesOut: { en: "All copies are on loan.", uz: "Barcha nusxalar band.", ru: "Все экземпляры выданы." },
  refresh: { en: "Refresh Availability", uz: "Qayta yuklash", ru: "Обновить данные" },
  failed: { en: "We couldn't complete that request. Try again.", uz: "So'rovni bajarib bo'lmadi. Qayta urinib ko'ring.", ru: "Не удалось выполнить запрос. Попробуйте ещё раз." },
} satisfies Record<string, Record<Language, string>>;

function waitingLine(count: number, lang: Language) {
  if (lang === "uz") return `Navbatda ${count} kitobxon bor.`;
  if (lang === "ru") return `В очереди: ${count}.`;
  return count === 1 ? "1 reader is waiting." : `${count} readers are waiting.`;
}

function placeInLine(position: number, lang: Language) {
  if (lang === "uz") return `Siz navbatda ${position}-o'rindasiz`;
  if (lang === "ru") return `Вы ${position}-й в очереди`;
  return `You're #${position} in line`;
}

const pickupPromise = {
  en: "When a copy is returned it's set aside for you, and you'll have 3 days to collect it.",
  uz: "Nusxa qaytarilganda u siz uchun ajratiladi va olish uchun 3 kun beriladi.",
  ru: "Когда экземпляр вернут, его отложат для вас на 3 дня.",
} satisfies Record<Language, string>;

export function ReserveButton({
  bookId,
  availableCopiesCount,
  hold = null,
  waitingCount = 0,
  isSignedIn,
  bookTitle,
}: ReserveButtonProps) {
  const { t, language } = useLanguage();
  const lang = language as Language;
  const { getToken } = useAuth();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeHold, setActiveHold] = useState<ActiveHold | null>(hold);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; code?: string; message: string } | null>(null);
  const clientSessionId = useId();

  const run = (action: () => Promise<void>) => {
    setFeedback(null);
    startTransition(async () => {
      try {
        await action();
      } catch (error) {
        const { message, code } = describeError(error, COPY.failed[lang]);
        setFeedback({ type: "error", code, message });
        toast.error(message);
      }
    });
  };

  const succeed = (message: string, kind: "success" | "info" = "success") => {
    setFeedback({ type: "success", message });
    if (kind === "info") toast.info(message);
    else toast.success(message);
    router.refresh();
  };

  const handleConfirmReservation = (holdDays?: number, holdUntilDate?: string) => {
    setIsModalOpen(false);
    run(async () => {
      const token = await getToken();
      const idempotencyKey = `reserve-${bookId}-${clientSessionId}-${Date.now()}`;
      const res = await requestReservationApi({ bookId, holdDays, holdUntilDate, idempotencyKey }, token);
      setActiveHold({ id: res.data.id, status: "PENDING", expiresAt: res.data.expiresAt, queuePosition: null });
      succeed(COPY.holdPlaced[lang]);
    });
  };

  const handleJoinWaitlist = () =>
    run(async () => {
      const token = await getToken();
      const entry = await joinWaitlistApi(bookId, token);
      setActiveHold({ id: entry.id, status: entry.status, expiresAt: "", queuePosition: entry.queuePosition });
      succeed(entry.status === "PENDING" ? COPY.holdPlaced[lang] : COPY.joinedWaitlist[lang]);
    });

  const handleCancel = () => {
    if (!activeHold) return;
    const wasWaiting = activeHold.status === "WAITING";
    run(async () => {
      const token = await getToken();
      await cancelReservationApi({ reservationId: activeHold.id, idempotencyKey: `cancel-${activeHold.id}-${Date.now()}` }, token);
      setActiveHold(null);
      succeed(wasWaiting ? COPY.leftWaitlist[lang] : COPY.holdCancelled[lang], "info");
    });
  };

  if (!isSignedIn) {
    return (
      <SignInButton mode="modal" fallbackRedirectUrl={`/books/${bookId}`} forceRedirectUrl={`/books/${bookId}`}>
        <Button size="lg" className="w-full sm:w-auto min-h-12 rounded-full gap-2 font-bold px-6 bg-brand-yellow text-black hover:bg-brand-yellow/90 cursor-pointer">
          <Bookmark className="h-5 w-5" aria-hidden="true" />
          {COPY.signIn[lang]}
        </Button>
      </SignInButton>
    );
  }

  const isConflictError =
    feedback?.code === "COPY_CONCURRENTLY_RESERVED" ||
    feedback?.code === "NO_COPIES_AVAILABLE" ||
    feedback?.code === "COPIES_AVAILABLE" ||
    feedback?.code === "CONCURRENCY_CONFLICT";

  const isWaiting = activeHold?.status === "WAITING";

  return (
    <div className="space-y-3 w-full sm:w-auto" aria-live="polite">
      {activeHold ? (
        <div className="space-y-2">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-brand-blue/10 border border-brand-blue/20 text-brand-blue dark:text-blue-400">
            {isWaiting ? <Users className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />}
            <div className="text-xs">
              <span className="font-bold block text-sm">
                {isWaiting && activeHold.queuePosition ? placeInLine(activeHold.queuePosition, lang) : t("holdPending")}
              </span>
              <span>{isWaiting ? pickupPromise[lang] : COPY.holdReady[lang]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button asChild variant="outline" className="flex-1 min-h-11 rounded-full gap-1.5 text-xs font-semibold">
              <Link href="/reservations">
                <Clock className="h-4 w-4" aria-hidden="true" /> {t("myHolds")}
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isPending}
              className="min-h-11 rounded-full gap-1.5 text-xs font-semibold cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
              {isWaiting ? COPY.leaveWaitlist[lang] : t("cancelHold")}
            </Button>
          </div>
        </div>
      ) : availableCopiesCount > 0 ? (
        <Button
          size="lg"
          onClick={() => setIsModalOpen(true)}
          disabled={isPending}
          className="w-full sm:w-auto min-h-12 rounded-full gap-2 font-bold px-8 bg-brand-blue text-white hover:bg-brand-blue/90 shadow-sm cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              {t("placingHold")}
            </>
          ) : (
            <>
              <Bookmark className="h-5 w-5 fill-current" aria-hidden="true" />
              {t("reserveBook")}
            </>
          )}
        </Button>
      ) : (
        <div className="space-y-2">
          <Button
            size="lg"
            onClick={handleJoinWaitlist}
            disabled={isPending}
            className="w-full sm:w-auto min-h-12 rounded-full gap-2 font-bold px-8 bg-brand-yellow text-black hover:bg-brand-yellow/90 shadow-sm cursor-pointer"
          >
            {isPending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Users className="h-5 w-5" aria-hidden="true" />}
            {COPY.joinWaitlist[lang]}
          </Button>
          <p className="text-xs text-muted-foreground px-1">
            {COPY.allCopiesOut[lang]} {waitingCount > 0 ? waitingLine(waitingCount, lang) : COPY.firstInLine[lang]}
          </p>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "success"
              ? "p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex flex-col gap-2"
              : "p-3 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex flex-col gap-2"
          }
        >
          <div className="flex items-start gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span className="flex-1">{feedback.message}</span>
          </div>
          {isConflictError && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => startTransition(() => router.refresh())}
              disabled={isPending}
              className="self-start text-xs rounded-full gap-1.5 h-9 px-3 cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isPending && "animate-spin")} aria-hidden="true" />
              {COPY.refresh[lang]}
            </Button>
          )}
        </div>
      )}

      <ReserveHoldModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleConfirmReservation}
        isPending={isPending}
        bookTitle={bookTitle}
      />
    </div>
  );
}
