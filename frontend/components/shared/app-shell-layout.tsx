"use client";

import { SidebarProvider, useSidebar } from "@/components/providers/sidebar-provider";
import { AppSidebar } from "@/components/shared/app-sidebar";
import { AppHeader } from "@/components/shared/app-header";
import { MobileTabBar } from "@/components/shared/mobile-tab-bar";
import { StaffRedirect } from "@/components/shared/staff-redirect";
import { ReaderGuidance } from "@/components/shared/reader-guidance";
import { cn } from "@/lib/utils";

interface AppShellLayoutProps {
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
}

function AppShellContent({ children, rightPanel }: AppShellLayoutProps) {
  const { isCollapsed } = useSidebar();

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Left Navigation Sidebar */}
      <AppSidebar />

      {/* Main App Container */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 transition-all duration-300 ease-in-out",
          isCollapsed ? "md:pl-[68px]" : "md:pl-64"
        )}
      >
        {/* Top Header */}
        <AppHeader />

        {/* Content Body & Optional Right Panel */}
        <div className="flex flex-1 min-w-0">
          {/* Bottom padding on phones keeps content clear of the tab bar (incl. the home-indicator inset). */}
          <main className="flex-1 min-w-0 px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 md:pb-8 lg:p-8 space-y-6">
            {children}
          </main>

          {rightPanel && rightPanel}
        </div>
      </div>

      <MobileTabBar />
      <StaffRedirect />
      <ReaderGuidance />
    </div>
  );
}

export function AppShellLayout(props: AppShellLayoutProps) {
  return (
    <SidebarProvider>
      <AppShellContent {...props} />
    </SidebarProvider>
  );
}
