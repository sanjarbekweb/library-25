"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Loader2, RefreshCcw } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { renewLoanApi } from "@/hooks/api/useLoans";
import { describeError } from "@/lib/api/request";
import { formatTashkentDate } from "@/lib/utils/tashkent-time";
import { useLanguage } from "@/components/providers/language-provider";

type Language = "en" | "uz" | "ru";
type BlockedReason = "OVERDUE" | "LIMIT_REACHED" | "WAITLIST";

interface RenewLoanButtonProps {
  loanId: string;
  renewalsLeft: number;
  blockedReason: BlockedReason | null;
}

const BLOCKED: Record<BlockedReason, Record<Language, string>> = {
  OVERDUE: {
    en: "Overdue — return it at the desk.",
    uz: "Muddati o'tgan — stolga qaytaring.",
    ru: "Просрочено — верните на стойку.",
  },
  LIMIT_REACHED: {
    en: "Renewal limit reached.",
    uz: "Uzaytirish chegarasiga yetildi.",
    ru: "Лимит продлений исчерпан.",
  },
  WAITLIST: {
    en: "Another reader is waiting for it.",
    uz: "Boshqa kitobxon navbatda kutmoqda.",
    ru: "Эту книгу ждёт другой читатель.",
  },
};

function renewLabel(left: number, lang: Language) {
  if (lang === "uz") return `Uzaytirish · ${left} ta qoldi`;
  if (lang === "ru") return `Продлить · осталось ${left}`;
  return `Renew · ${left} left`;
}

function renewedMessage(dueDate: string, lang: Language) {
  const date = formatTashkentDate(dueDate);
  if (lang === "uz") return `Uzaytirildi. Yangi qaytarish sanasi: ${date}.`;
  if (lang === "ru") return `Продлено. Новый срок возврата: ${date}.`;
  return `Renewed. New due date: ${date}.`;
}

/** Self-service renewal for one loan; explains plainly when renewal isn't possible. */
export function RenewLoanButton({ loanId, renewalsLeft, blockedReason }: RenewLoanButtonProps) {
  const { language } = useLanguage();
  const lang = language as Language;
  const { getToken } = useAuth();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (blockedReason) {
    return <p className="text-[11px] text-muted-foreground">{BLOCKED[blockedReason][lang]}</p>;
  }

  const renew = () =>
    startTransition(async () => {
      try {
        const token = await getToken();
        const result = await renewLoanApi(loanId, token);
        toast.success(renewedMessage(result.dueDate, lang));
        router.refresh();
      } catch (error) {
        toast.error(describeError(error, "We couldn't renew this loan. Try again, or ask at the circulation desk.").message);
      }
    });

  return (
    <Button
      type="button"
      variant="outline"
      onClick={renew}
      disabled={isPending}
      className="min-h-11 rounded-full gap-1.5 text-xs font-semibold cursor-pointer"
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCcw className="h-4 w-4" aria-hidden="true" />}
      {renewLabel(renewalsLeft, lang)}
    </Button>
  );
}
