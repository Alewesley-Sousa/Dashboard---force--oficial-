import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { VoltarTopo } from './VoltarTopo';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="h-dvh overflow-hidden pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] lg:p-[var(--spacing-sidebar-margin)] lg:pl-[calc(var(--spacing-sidebar-w)+var(--spacing-sidebar-margin)*2)] lg:transition-[padding-left] lg:duration-300 lg:has-[aside:hover]:pl-[calc(var(--spacing-sidebar-expanded)+var(--spacing-sidebar-margin)*2)] lg:[body.sidebar-pinned_&]:pl-[calc(var(--spacing-sidebar-expanded)+var(--spacing-sidebar-margin)*2)]">
      <Sidebar />

      <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 lg:gap-4">
        <Topbar />

        <main
          id="app-content"
          className="scroll-force-fina flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden pr-1 pb-4"
        >
          <div className="mx-auto w-full max-w-[112rem]">{children}</div>
        </main>
      </div>

      <VoltarTopo />
    </div>
  );
}