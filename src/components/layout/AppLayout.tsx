import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ToastContainer } from '../ui/Toast';
import { TaskModal } from '../forms/TaskModal';

export function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F6F7FB] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickAddTask={() => setQuickTaskOpen(true)}
        />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <TaskModal open={quickTaskOpen} onClose={() => setQuickTaskOpen(false)} />
      <ToastContainer />
    </div>
  );
}
