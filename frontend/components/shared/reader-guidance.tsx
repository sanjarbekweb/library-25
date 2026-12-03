"use client";

import { useMemo } from "react";
import { useUser } from "@clerk/nextjs";
import { useLanguage } from "@/components/providers/language-provider";
import { KeyboardShortcuts, type GoShortcut } from "@/components/shared/shortcuts/keyboard-shortcuts";
import { GuidedTour, type TourStep } from "@/components/shared/guided-tour/guided-tour";

type Lang = "en" | "uz" | "ru";

const GO_TO: Record<Lang, GoShortcut[]> = {
  en: [
    { key: "c", href: "/catalog", label: "Catalog" },
    { key: "l", href: "/loans", label: "My library" },
    { key: "h", href: "/reservations", label: "Holds" },
    { key: "s", href: "/suggestions", label: "Suggest a book" },
  ],
  uz: [
    { key: "c", href: "/catalog", label: "Katalog" },
    { key: "l", href: "/loans", label: "Mening kutubxonam" },
    { key: "h", href: "/reservations", label: "Bandlar" },
    { key: "s", href: "/suggestions", label: "Kitob taklif qilish" },
  ],
  ru: [
    { key: "c", href: "/catalog", label: "Каталог" },
    { key: "l", href: "/loans", label: "Моя библиотека" },
    { key: "h", href: "/reservations", label: "Брони" },
    { key: "s", href: "/suggestions", label: "Предложить книгу" },
  ],
};

/** Targets list the sidebar link first and the phone tab second; the tour uses whichever is on screen. */
const STEPS: Record<Lang, TourStep[]> = {
  en: [
    { target: '[data-tour="search"], [data-tour="nav-catalog"], [data-tour="tab-catalog"]', title: "Find a book", body: "Search by title, author or ISBN. Each result shows how many copies are on the shelf right now." },
    { target: '[data-tour="nav-reservations"], [data-tour="tab-reservations"]', title: "Reserve before you walk over", body: "Place a hold and the library keeps a copy for you. If every copy is out, join the waitlist." },
    { target: '[data-tour="nav-loans"], [data-tour="tab-loans"]', title: "Your books and due dates", body: "See what you have borrowed, when it is due, and renew a loan if nobody is waiting for it." },
    { target: '[data-tour="nav-suggestions"], [data-tour="tab-more"]', title: "Missing a title?", body: "Suggest a book and the librarians will tell you if they order it." },
    { target: '[data-tour="account"], [data-tour="tab-more"]', title: "Sign out on shared computers", body: "Open your profile to sign out. Press ? on a keyboard to see shortcuts such as G then C for the catalog." },
  ],
  uz: [
    { target: '[data-tour="search"], [data-tour="nav-catalog"], [data-tour="tab-catalog"]', title: "Kitob toping", body: "Nomi, muallifi yoki ISBN bo‘yicha qidiring. Har bir natijada javondagi nusxalar soni ko‘rinadi." },
    { target: '[data-tour="nav-reservations"], [data-tour="tab-reservations"]', title: "Oldindan band qiling", body: "Kitobni band qiling — kutubxona siz uchun nusxa saqlaydi. Hammasi band bo‘lsa, navbatga yoziling." },
    { target: '[data-tour="nav-loans"], [data-tour="tab-loans"]', title: "Kitoblaringiz va muddatlar", body: "Olgan kitoblaringiz, qaytarish muddati va muddatni uzaytirish shu yerda." },
    { target: '[data-tour="nav-suggestions"], [data-tour="tab-more"]', title: "Kerakli kitob yo‘qmi?", body: "Kitob taklif qiling — kutubxonachilar buyurtma qilsa, sizga xabar beriladi." },
    { target: '[data-tour="account"], [data-tour="tab-more"]', title: "Umumiy kompyuterda chiqing", body: "Chiqish uchun profilingizni oching. Klaviaturada ? ni bossangiz, tezkor tugmalar ko‘rinadi." },
  ],
  ru: [
    { target: '[data-tour="search"], [data-tour="nav-catalog"], [data-tour="tab-catalog"]', title: "Найдите книгу", body: "Ищите по названию, автору или ISBN. В каждом результате видно, сколько экземпляров на полке." },
    { target: '[data-tour="nav-reservations"], [data-tour="tab-reservations"]', title: "Бронируйте заранее", body: "Оформите бронь — библиотека отложит экземпляр. Если все выданы, встаньте в очередь." },
    { target: '[data-tour="nav-loans"], [data-tour="tab-loans"]', title: "Ваши книги и сроки", body: "Здесь книги на руках, сроки возврата и продление, если книгу никто не ждёт." },
    { target: '[data-tour="nav-suggestions"], [data-tour="tab-more"]', title: "Нет нужной книги?", body: "Предложите книгу — библиотекари сообщат, если закажут её." },
    { target: '[data-tour="account"], [data-tour="tab-more"]', title: "Выходите на общих компьютерах", body: "Откройте профиль, чтобы выйти. Нажмите ? на клавиатуре, чтобы увидеть горячие клавиши." },
  ],
};

/** Keyboard shortcuts for every reader page, plus a first-visit tour once the reader is signed in. */
export function ReaderGuidance() {
  const { language } = useLanguage();
  const { isSignedIn } = useUser();
  const lang: Lang = language === "uz" || language === "ru" ? language : "en";
  const goTo = useMemo(() => GO_TO[lang], [lang]);
  const steps = useMemo(() => STEPS[lang], [lang]);

  return (
    <>
      <KeyboardShortcuts goTo={goTo} />
      {isSignedIn && <GuidedTour tourId="reader-v1" steps={steps} />}
    </>
  );
}
