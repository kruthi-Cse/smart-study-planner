import { Menu, Moon, Sun, Plus } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useStudy } from '../../context/StudyContext';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/subjects': 'Subjects',
  '/tasks': 'Tasks',
  '/timetable': 'Timetable',
  '/exams': 'Exam Planner',
  '/generator': 'Smart Schedule Generator',
  '/analytics': 'Analytics',
  '/settings': 'Profile & Settings',
};

interface TopBarProps {
  onOpenMobileMenu: () => void;
  onQuickAddTask: () => void;
}

export function TopBar({ onOpenMobileMenu, onQuickAddTask }: TopBarProps) {
  const { pathname } = useLocation();
  const { state, toggleTheme } = useStudy();
  const pageTitle = ROUTE_TITLES[pathname] || 'Smart Study Planner';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/85 dark:bg-[#0F172A]/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={state.theme === 'dark' ? 'Light mode' : 'Dark mode'}
          className="w-9 h-9 rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        {pathname !== '/' && (
          <button
            type="button"
            onClick={onQuickAddTask}
            aria-label="Add Task"
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Task</span>
          </button>
        )}
      </div>
    </header>
  );
}
