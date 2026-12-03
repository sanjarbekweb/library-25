import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/catalog(.*)",
  "/books(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/offline",
  "/api/webhooks/clerk(.*)",
]);

export default clerkMiddleware(async (auth, request) => {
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
