"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/providers/language-provider";
import { activeStaffItem, activeStaffSection, visibleStaffNav, type StaffLanguage } from "@/components/staff/staff-nav";
import { cn } from "@/lib/utils";

/** Pages inside the current section (e.g. Books → Add many books), shown as tabs at the top of the page. */
export function StaffSectionTabs({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const lang = language as StaffLanguage;
  const sectionId = activeStaffSection(pathname)?.id;
  const items = visibleStaffNav(isAdmin).find((section) => section.id === sectionId)?.items ?? [];
  const activeId = activeStaffItem(pathname)?.id;

  if (items.length < 2) return null;

  return (
    <nav aria-label="Section pages" className="-mx-4 mb-5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 [scrollbar-width:none]">
      <ul className="flex w-max gap-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeId;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                data-tour={`nav-${item.id}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  active
                    ? "border-brand-blue bg-brand-blue text-white"
                    : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label[lang]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
