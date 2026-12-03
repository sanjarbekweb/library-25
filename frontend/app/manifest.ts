import type { MetadataRoute } from "next";

/** Web app manifest: lets students and librarians install libra25 to their home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "libra25 — School Library",
    short_name: "libra25",
    description:
      "Find books, place holds and track your loans at the school library. Librarians run checkouts and returns from the circulation desk.",
    start_url: "/catalog?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#FBF9F5",
    theme_color: "#1D61FF",
    categories: ["education", "books", "productivity"],
    lang: "en",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Search the catalog", short_name: "Catalog", url: "/catalog?source=pwa", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My loans", short_name: "My Library", url: "/loans?source=pwa", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My holds", short_name: "Holds", url: "/reservations?source=pwa", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
