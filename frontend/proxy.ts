import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/catalog(.*)",
  "/books(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/offline",
  "/api/webhooks/clerk(.*)",
]);

// Reader-facing pages. Librarians and admins work in /staff and never see these.
const isReaderRoute = createRouteMatcher([
  "/",
  "/catalog(.*)",
  "/books(.*)",
  "/loans(.*)",
  "/reservations(.*)",
  "/suggestions(.*)",
]);

export default clerkMiddleware(async (auth, request) => {
  if (isReaderRoute(request)) {
    const { userId, sessionClaims } = await auth();
    const role = sessionClaims?.metadata?.role;
    if (userId && (role === "ASSISTANT" || role === "ADMIN")) {
      return NextResponse.redirect(new URL("/staff", request.url));
    }
  }

  if (!isPublicRoute(request)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Static files (images, icons, the service worker, the manifest) bypass auth so the
    // favicon, PWA icons and public images load for signed-out visitors.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|json|webmanifest|ttf|woff2?|ico|png|jpe?g|gif|svg|webp|avif|txt|xml|csv|docx?|xlsx?|zip)).*)",
    "/(api|trpc)(.*)",
  ],
};
