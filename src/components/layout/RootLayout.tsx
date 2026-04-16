import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useSettingsStore } from "@/store/settings";

interface RootLayoutProps {
  children: ReactNode;
}

export function RootLayout({ children }: RootLayoutProps) {
  const { sidebar_collapsed } = useSettingsStore();

  return (
    <TooltipProvider>
      <div className="flex h-[100dvh] w-full bg-background overflow-hidden selection:bg-primary/20">
        {/* Desktop Sidebar */}
        {!sidebar_collapsed && (
          <div className="hidden md:flex w-[260px] h-full flex-col transition-all duration-300">
            <Sidebar />
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col h-full min-w-0 bg-background relative">
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}