import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { VoltarTopo } from './VoltarTopo';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="h-screen overflow-hidden p-[var(--spacing-sidebar-margin)] pl-[calc(var(--spacing-sidebar-w)+var(--spacing-sidebar-margin)*2)] transition-[padding-left] duration-300 has-[aside:hover]:pl-[calc(var(--spacing-sidebar-expanded)+var(--spacing-sidebar-margin)*2)] [body.sidebar-pinned_&]:pl-[calc(var(--spacing-sidebar-expanded)+var(--spacing-sidebar-margin)*2)]">
      <Sidebar />

      <div className="flex h-full min-h-0 min-w-0 flex-col gap-4">
        <Topbar />

        <main
          id="app-content"
          className="scroll-force-fina flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden pr-1 pb-4"
        >
          {children}
        </main>
      </div>

      <VoltarTopo />
    </div>
  );
}