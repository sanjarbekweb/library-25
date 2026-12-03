"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface BookCoverProps {
  title: string;
  author?: string | null;
  isbn?: string | null;
  coverImageUrl?: string | null;
  /** next/image `sizes`, matched to the grid the cover sits in. */
  sizes?: string;
  preload?: boolean;
  /** Thumbnail-size fallback (under ~80px wide): shows the initial instead of the full title. */
  compact?: boolean;
  className?: string;
}

/**
 * Generic stock-photo hosts are not book covers. Titles seeded with them fall through to the
 * Open Library cover or the typographic cover instead of showing an unrelated photograph.
 */
const NON_COVER_HOSTS = ["images.unsplash.com"];

function usableStoredCover(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return NON_COVER_HOSTS.includes(parsed.hostname) ? null : url;
  } catch {
    return null;
  }
}

function openLibraryCover(isbn?: string | null): string | null {
  const digits = isbn?.replace(/[^0-9Xx]/g, "");
  if (!digits || (digits.length !== 10 && digits.length !== 13)) return null;
  // default=false makes Open Library return 404 (→ fallback) instead of a blank placeholder image.
  return `https://covers.openlibrary.org/b/isbn/${digits}-M.jpg?default=false`;
}

/**
 * Book cover with a fixed 3:4 frame (no layout shift) and a three-step source order:
 * stored cover → Open Library by ISBN → designed typographic cover in brand tokens.
 */
export function BookCover({ title, author, isbn, coverImageUrl, sizes, preload, compact, className }: BookCoverProps) {
  const sources = [usableStoredCover(coverImageUrl), openLibraryCover(isbn)].filter(
    (src): src is string => Boolean(src),
  );
  const [sourceIndex, setSourceIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const src = sources[sourceIndex];

  return (
    <div className={cn("relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-muted", className)}>
      {/* The typographic cover is always rendered underneath: it is the fallback and the loading state. */}
      {compact ? <CompactCover title={title} /> : <TypographicCover title={title} author={author} />}

      {src && (
        <Image
          key={src}
          src={src}
          alt={`Cover of ${title}`}
          fill
          sizes={sizes ?? "(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 180px"}
          preload={preload}
          // Open Library answers with a redirect to its image archive; load it directly.
          unoptimized={src.startsWith("https://covers.openlibrary.org/")}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setSourceIndex((index) => index + 1);
          }}
          className={cn(
            "object-cover transition-opacity duration-300 motion-reduce:transition-none",
            loaded ? "opacity-100" : "opacity-0",
          )}
        />
      )}
    </div>
  );
}

function CompactCover({ title }: { title: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between bg-brand-blue p-1.5 text-white">
      <span className="h-0.5 w-4 rounded-full bg-brand-yellow" />
      <span className="font-display text-lg font-extrabold leading-none">{title.trim().charAt(0).toUpperCase()}</span>
    </div>
  );
}

function TypographicCover({ title, author }: { title: string; author?: string | null }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex flex-col justify-between bg-brand-blue p-3 text-white"
    >
      <span className="h-1 w-8 rounded-full bg-brand-yellow" />
      <div className="space-y-1.5">
        <p className="font-display text-[13px] font-extrabold leading-snug line-clamp-4 sm:text-sm">{title}</p>
        {author && <p className="text-[10px] font-medium text-white/75 line-clamp-2">{author}</p>}
      </div>
    </div>
  );
}
