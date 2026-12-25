import {
  BookOpen,
  ClipboardList,
  FileSpreadsheet,
  History,
  Inbox,
  LayoutDashboard,
  MessageSquareQuote,
  PieChart,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type StaffLanguage = "en" | "uz" | "ru";
type Localized = Record<StaffLanguage, string>;

export interface StaffNavItem {
  id: string;
  href: string;
  icon: LucideIcon;
  label: Localized;
  /** Shown under the page title in the header. */
  description: Localized;
  /** Second key of the "G then <key>" shortcut. */
  shortcut: string;
  adminOnly?: boolean;
}

/**
 * A top-level section (sidebar row and phone tab). Its pages show as tabs at the top of the section,
 * so e.g. "Add many books" lives inside Books instead of crowding the sidebar.
 */
export interface StaffNavSection {
  id: string;
  href: string;
  icon: LucideIcon;
  label: Localized;
  adminOnly?: boolean;
  items: StaffNavItem[];
}

/** Single source of truth for the staff workspace: sidebar, phone bar, section tabs, header titles and shortcuts. */
export const STAFF_NAV: StaffNavSection[] = [
  {
    id: "today",
    href: "/staff",
    icon: LayoutDashboard,
    label: { en: "Today", uz: "Bugun", ru: "Сегодня" },
    items: [
      {
        id: "today",
        href: "/staff",
        icon: LayoutDashboard,
        shortcut: "t",
        label: { en: "Today", uz: "Bugun", ru: "Сегодня" },
        description: {
          en: "What needs you today: returns due, overdue books and holds to pull.",
          uz: "Bugungi ishlar: qaytarilishi kerak, muddati o'tgan kitoblar va tayyorlanadigan bandlar.",
          ru: "Дела на сегодня: возвраты, просрочки и брони к выдаче.",
        },
      },
    ],
  },
  {
    id: "desk",
    href: "/staff/desk",
    icon: ClipboardList,
    label: { en: "Desk", uz: "Stol", ru: "Выдача" },
    items: [
      {
        id: "desk",
        href: "/staff/desk",
        icon: ClipboardList,
        shortcut: "d",
        label: { en: "Check out & return", uz: "Berish va qaytarish", ru: "Выдача и возврат" },
        description: {
          en: "Scan a reader and a barcode to lend a book, or scan a returned copy.",
          uz: "Kitob berish uchun o'quvchi va shtrix-kodni skanerlang yoki qaytgan nusxani skanerlang.",
          ru: "Отсканируйте читателя и штрихкод, чтобы выдать книгу, или вернувшийся экземпляр.",
        },
      },
    ],
  },
  {
    id: "books",
    href: "/staff/books",
    icon: BookOpen,
    label: { en: "Books", uz: "Kitoblar", ru: "Книги" },
    items: [
      {
        id: "books",
        href: "/staff/books",
        icon: BookOpen,
        shortcut: "b",
        label: { en: "Books & copies", uz: "Kitoblar va nusxalar", ru: "Книги и экземпляры" },
        description: {
          en: "Add titles, edit details, print barcodes and manage physical copies.",
          uz: "Kitob qo'shish, ma'lumotlarni tahrirlash va nusxalarni boshqarish.",
          ru: "Добавляйте книги, редактируйте данные и управляйте экземплярами.",
        },
      },
      {
        id: "import",
        href: "/staff/books/import",
        icon: Upload,
        shortcut: "i",
        label: { en: "Add many books", uz: "Ko'p kitob qo'shish", ru: "Добавить много книг" },
        description: {
          en: "Paste rows from Excel or Google Sheets to add many books at once.",
          uz: "Ko'p kitobni bir vaqtda qo'shish uchun Excel jadvalidan qatorlarni joylang.",
          ru: "Вставьте строки из Excel или Google Таблиц, чтобы добавить много книг сразу.",
        },
      },
      {
        id: "history",
        href: "/staff/history",
        icon: History,
        shortcut: "h",
        label: { en: "Copy history", uz: "Nusxa tarixi", ru: "История экземпляра" },
        description: {
          en: "Trace every checkout, return and status change of a copy.",
          uz: "Nusxaning har bir berilishi va qaytarilishini kuzating.",
          ru: "Каждая выдача, возврат и смена статуса экземпляра.",
        },
      },
      {
        id: "requests",
        href: "/staff/requests",
        icon: Inbox,
        shortcut: "q",
        label: { en: "Purchase requests", uz: "Xarid so'rovlari", ru: "Заявки на покупку" },
        description: {
          en: "Titles readers asked the library to buy.",
          uz: "O'quvchilar sotib olishni so'ragan kitoblar.",
          ru: "Книги, которые читатели просят купить.",
        },
      },
    ],
  },
  {
    id: "reports",
    href: "/staff/reports",
    icon: FileSpreadsheet,
    label: { en: "Reports", uz: "Hisobotlar", ru: "Отчёты" },
    items: [
      {
        id: "reports",
        href: "/staff/reports",
        icon: FileSpreadsheet,
        shortcut: "r",
        label: { en: "Circulation reports", uz: "Aylanma hisobotlari", ru: "Отчёты о выдаче" },
        description: {
          en: "Day, week, month or year — who borrowed what. Export to Excel, Word or CSV.",
          uz: "Kun, hafta, oy yoki yil — kim nima olgan. Excel, Word yoki CSV ga yuklab oling.",
          ru: "День, неделя, месяц или год — кто что брал. Экспорт в Excel, Word или CSV.",
        },
      },
      {
        id: "analytics",
        href: "/staff/analytics",
        icon: PieChart,
        shortcut: "a",
        adminOnly: true,
        label: { en: "Analytics", uz: "Tahlil", ru: "Аналитика" },
        description: {
          en: "Collection health and usage trends.",
          uz: "Fond holati va foydalanish tendensiyalari.",
          ru: "Состояние фонда и тренды использования.",
        },
      },
    ],
  },
  {
    id: "admin",
    href: "/staff/people",
    icon: ShieldCheck,
    adminOnly: true,
    label: { en: "Admin", uz: "Boshqaruv", ru: "Админ" },
    items: [
      {
        id: "people",
        href: "/staff/people",
        icon: Users,
        shortcut: "p",
        adminOnly: true,
        label: { en: "People & roles", uz: "Foydalanuvchilar va rollar", ru: "Люди и роли" },
        description: {
          en: "Give librarian access, deactivate accounts and find readers.",
          uz: "Kutubxonachi huquqini bering, hisoblarni o'chiring.",
          ru: "Выдавайте права библиотекаря и отключайте учётные записи.",
        },
      },
      {
        id: "reviews",
        href: "/staff/reviews",
        icon: MessageSquareQuote,
        shortcut: "v",
        adminOnly: true,
        label: { en: "Review moderation", uz: "Sharhlar moderatsiyasi", ru: "Модерация отзывов" },
        description: {
          en: "Hide or remove reader reviews that break library rules.",
          uz: "Qoidalarni buzgan sharhlarni yashiring yoki o'chiring.",
          ru: "Скрывайте или удаляйте отзывы, нарушающие правила.",
        },
      },
    ],
  },
];

export function visibleStaffNav(isAdmin: boolean): StaffNavSection[] {
  return STAFF_NAV.filter((section) => isAdmin || !section.adminOnly).map((section) => ({
    ...section,
    items: section.items.filter((item) => isAdmin || !item.adminOnly),
  })).filter((section) => section.items.length > 0);
}

/** The nav item a path belongs to (longest matching href wins, so /staff/books/import beats /staff/books). */
export function activeStaffItem(pathname: string): StaffNavItem | undefined {
  return STAFF_NAV.flatMap((section) => section.items)
    .filter((item) => pathname === item.href || (item.href !== "/staff" && pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/** The section a path belongs to, found through its active page. */
export function activeStaffSection(pathname: string): StaffNavSection | undefined {
  const item = activeStaffItem(pathname);
  return item && STAFF_NAV.find((section) => section.items.includes(item));
}
