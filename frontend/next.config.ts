import type { NextConfig } from "next";

process.env.TZ = "Asia/Tashkent";

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin-allow-popups",
  },
];

const nextConfig: NextConfig = {
  // Old staff URLs (bookmarks, links in docs) now live in the staff workspace.
  async redirects() {
    return [
      { source: "/assistant", destination: "/staff", permanent: true },
      { source: "/assistant/suggestions", destination: "/staff/requests", permanent: true },
      { source: "/assistant/:path*", destination: "/staff/:path*", permanent: true },
      { source: "/admin", destination: "/staff", permanent: true },
      { source: "/admin/users", destination: "/staff/people", permanent: true },
      { source: "/admin/analytics", destination: "/staff/analytics", permanent: true },
      { source: "/admin/feedback", destination: "/staff/reviews", permanent: true },
    ];
  },
  compress: true,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "date-fns",
      "@tanstack/react-query",
      "zod",
      "@clerk/nextjs",
      "@radix-ui/react-avatar",
      "@radix-ui/react-progress",
      "@radix-ui/react-tabs",
      "@radix-ui/react-tooltip",
      "clsx",
      "tailwind-merge",
    ],
  },
  images: {
    minimumCacheTTL: 2592000, // 30 Days Cache for Book Cover Images
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "m.media-amazon.com",
      },
      {
        protocol: "https",
        hostname: "images-na.ssl-images-amazon.com",
      },
      {
        protocol: "https",
        hostname: "covers.openlibrary.org",
      },
      {
        protocol: "https",
        hostname: "books.google.com",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        protocol: "https",
        hostname: "**.cloudflare-r2.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // The service worker must always be revalidated so fixes reach installed apps promptly.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          // connect-src allows the worker to refresh cached cover images from their HTTPS hosts.
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'; connect-src 'self' https:" },
        ],
      },
    ];
  },
};

export default nextConfig;

