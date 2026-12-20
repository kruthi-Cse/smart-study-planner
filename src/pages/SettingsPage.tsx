import React, { useEffect, useState } from 'react';
import { Moon, RotateCcw, Save, Sun } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export function SettingsPage() {
  const { state, updateProfile, setTheme, resetAllData } = useStudy();
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email);
  const [college, setCollege] = useState(state.profile.college);
  const [course, setCourse] = useState(state.profile.course);
  const [semester, setSemester] = useState(state.profile.semester);
  const [dailyGoalHours, setDailyGoalHours] = useState(String(state.profile.dailyGoalHours));
  const [error, setError] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const initials = state.profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'S';

  useEffect(() => {
    setName(state.profile.name);
    setEmail(state.profile.email);
    setCollege(state.profile.college);
    setCourse(state.profile.course);
    setSemester(state.profile.semester);
    setDailyGoalHours(String(state.profile.dailyGoalHours));
  }, [state.profile]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Student name cannot be empty.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    const goal = Number(dailyGoalHours);
    if (!Number.isFinite(goal) || goal < 0.5 || goal > 16) {
      setError('Daily study goal must be between 0.5 and 16 hours.');
      return;
    }

    updateProfile({
      name: name.trim(),
      email: email.trim(),
      college: college.trim(),
      course: course.trim(),
      semester: semester.trim(),
      dailyGoalHours: goal,
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Profile &amp; Settings
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Manage your student details, display theme, and locally saved data.
        </p>
      </div>

      {/* Profile card */}
      <form
        noValidate
        onSubmit={handleSave}
        className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-5"
      >
        <div className="flex items-center gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          {avatarFailed ? (
            <div className="w-16 h-16 rounded-full bg-indigo-600 text-white font-display font-bold text-xl flex items-center justify-center shrink-0">
              {initials}
            </div>
          ) : (
            <img
              src={state.profile.avatarUrl}
              alt={state.profile.name}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700 bg-indigo-100 shrink-0"
              onError={() => setAvatarFailed(true)}
            />
          )}
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
              {state.profile.name}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
              {state.profile.course} · {state.profile.semester}
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
              {state.profile.college}
            </p>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 rounded-lg">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Student Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-college" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            College / University
          </label>
          <input
            id="prof-college"
            type="text"
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label htmlFor="prof-course" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Course / Major
            </label>
            <input
              id="prof-course"
              type="text"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="prof-semester" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Semester
            </label>
            <input
              id="prof-semester"
              type="text"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="prof-goal" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Daily Goal (hrs)
            </label>
            <input
              id="prof-goal"
              type="number"
              min={0.5}
              max={16}
              step={0.5}
              value={dailyGoalHours}
              onChange={(e) => setDailyGoalHours(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Profile
          </button>
        </div>
      </form>

      {/* Theme Preferences */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Appearance
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose between a crisp light workspace or a low-glare dark mode.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-4 rounded-lg border text-left flex items-center gap-3 transition-colors cursor-pointer ${
              state.theme === 'light'
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <div className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400">
              <Sun className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Light Mode</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Clean white &amp; soft gray canvas</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-lg border text-left flex items-center gap-3 transition-colors cursor-pointer ${
              state.theme === 'dark'
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-indigo-300">
              <Moon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Dark Mode</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Deep slate comfortable at night</p>
            </div>
          </button>
        </div>
      </section>

      {/* Reset data */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Reset Application Data
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-md">
            All study records are stored privately in your browser&apos;s LocalStorage. Resetting restores the default sample courses, tasks, timetable, and exams.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Data
        </button>
      </section>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetAllData}
        title="Reset Application Data"
        message="This will replace all your current subjects, tasks, timetable sessions, exams, and profile edits with the initial sample data. This action cannot be undone."
        confirmLabel="Reset to Defaults"
      />
    </div>
  );
}
