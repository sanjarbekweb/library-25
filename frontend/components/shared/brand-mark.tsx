import { cn } from "@/lib/utils";

/**
 * libra25 brand mark: brand-blue tile, open book, brand-yellow bookmark.
 * Inline SVG so it is crisp at every size, costs no request and never shifts layout.
 * Same artwork as the PWA icons (scripts/generate-pwa-icons.mjs).
 */
export function BrandMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect width="64" height="64" rx="14" className="fill-brand-blue" />
      <path d="M13 19.5c6.5-2.2 12.6-1.6 18 2v25c-5.4-3.6-11.5-4.2-18-2z" fill="#fff" />
      <path d="M51 19.5c-6.5-2.2-12.6-1.6-18 2v25c5.4-3.6 11.5-4.2 18-2z" fill="#fff" />
      <path d="M40 18.5h6.5v14l-3.25-2.4-3.25 2.4z" className="fill-brand-yellow" />
    </svg>
  );
}
