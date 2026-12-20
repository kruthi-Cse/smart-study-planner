import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
  GraduationCap,
  ListTodo,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudy } from '../context/StudyContext';
import {
  computeDailyGoalProgress,
  computeTaskStats,
  computeWeeklyStudySeries,
} from '../utils/analytics';
import {
  formatDuration,
  formatFriendlyDate,
  formatHours,
  formatShortDate,
  formatTime12h,
  getExamCountdownLabel,
  getGreeting,
  getSessionDurationMinutes,
  getTodayString,
  isTaskOverdue,
} from '../utils/dateUtils';
import { TaskModal } from '../components/forms/TaskModal';

export function DashboardPage() {
  const { state, getSubjectById, toggleSessionComplete, toggleTaskComplete } = useStudy();
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const today = getTodayString();
  const firstName = state.profile.name.trim().split(/\s+/)[0] || 'Student';
  const greeting = getGreeting();

  const taskStats = useMemo(() => computeTaskStats(state.tasks, today), [state.tasks, today]);
  const dailyProgress = useMemo(
    () => computeDailyGoalProgress(state.sessions, state.profile.dailyGoalHours, today),
    [state.sessions, state.profile.dailyGoalHours, today],
  );
  const weeklySeries = useMemo(
    () => computeWeeklyStudySeries(state.sessions, today),
    [state.sessions, today],
  );
  const weeklyTotalHours = useMemo(
    () => Math.round(weeklySeries.reduce((sum, d) => sum + d.hours, 0) * 10) / 10,
    [weeklySeries],
  );

  const todaySessions = useMemo(
    () =>
      state.sessions
        .filter((s) => s.date === today)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [state.sessions, today],
  );

  const upcomingExams = useMemo(
    () =>
      state.exams
        .filter((e) => !e.completed && e.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)),
    [state.exams, today],
  );

  const priorityTasks = useMemo(
    () =>
      state.tasks
        .filter((t) => !t.completed)
        .sort((a, b) => {
          const aOver = isTaskOverdue(a.deadline, a.completed, today) ? 0 : 1;
          const bOver = isTaskOverdue(b.deadline, b.completed, today) ? 0 : 1;
          if (aOver !== bOver) return aOver - bOver;
          return a.deadline.localeCompare(b.deadline);
        })
        .slice(0, 4),
    [state.tasks, today],
  );

  const isDark = state.theme === 'dark';

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
            {formatFriendlyDate(today)}
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {greeting}, {firstName}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Plan Smart. Study Better. Achieve More.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTaskModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Task
          </button>
          <Link
            to="/timetable"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <CalendarPlus className="w-4 h-4" />
            Create Timetable
          </Link>
          <Link
            to="/generator"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            Smart Schedule
          </Link>
        </div>
      </section>

      {/* KPI summary row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/subjects"
          className="group p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Total Subjects
            </span>
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {state.subjects.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Active this semester
          </p>
        </Link>

        <Link
          to="/tasks"
          className="group p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Pending Tasks
            </span>
            <ListTodo className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {taskStats.pending}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {taskStats.overdue > 0 ? (
              <span className="text-red-600 dark:text-red-400 font-medium">
                {taskStats.overdue} overdue
              </span>
            ) : (
              'All on schedule'
            )}
          </p>
        </Link>

        <Link
          to="/tasks"
          className="group p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Completed Tasks
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {taskStats.completed}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {taskStats.completionRate}% completion rate
          </p>
        </Link>

        <Link
          to="/exams"
          className="group p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Upcoming Exams
            </span>
            <GraduationCap className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {upcomingExams.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
            {upcomingExams[0]
              ? `Next: ${getExamCountdownLabel(upcomingExams[0].date, today).label}`
              : 'No exams scheduled'}
          </p>
        </Link>
      </section>

      {/* Main grid: Weekly Study Hours + Daily Progress */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-5">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Weekly Study Hours
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {formatHours(weeklyTotalHours)} scheduled across this week
              </p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              View analytics
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="w-full flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? '#1E293B' : '#E2E8F0'}
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }}
                  unit="h"
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(99,102,241,0.1)' : 'rgba(79,70,229,0.06)' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: isDark ? '#334155' : '#E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: isDark ? '#F1F5F9' : '#0F172A',
                  }}
                  formatter={(value) => [`${value} hrs`, 'Study time']}
                />
                <Bar dataKey="hours" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Study Progress + Upcoming Exams */}
        <div className="space-y-6">
          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily Study Progress
              </h3>
              <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {dailyProgress.completedPercentage}%
              </span>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {formatHours(dailyProgress.completedHours)}
              </span>{' '}
              completed of {formatHours(dailyProgress.goalHours)} daily goal
            </p>

            <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-blue-500 transition-[width] duration-300"
                style={{ width: `${dailyProgress.completedPercentage}%` }}
              />
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>Planned today: {formatHours(dailyProgress.scheduledHours)}</span>
              <span>Goal: {formatHours(dailyProgress.goalHours)}</span>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Upcoming Exams
              </h3>
              <Link
                to="/exams"
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                View all
              </Link>
            </div>

            {upcomingExams.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
                No upcoming exams right now.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingExams.slice(0, 3).map((exam) => {
                  const subj = getSubjectById(exam.subjectId);
                  const countdown = getExamCountdownLabel(exam.date, today);
                  return (
                    <li key={exam.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: subj?.color || '#4F46E5' }}
                          />
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {exam.title}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 pl-4 tabular-nums">
                          {subj?.code || 'Course'} · {formatShortDate(exam.date)} at {formatTime12h(exam.time)}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-mono font-medium shrink-0 tabular-nums ${
                          countdown.urgency === 'critical' || countdown.urgency === 'today'
                            ? 'text-red-600 dark:text-red-400'
                            : countdown.urgency === 'soon'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        {countdown.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Bottom grid: Today's Study Schedule + Priority Tasks */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Today&apos;s Study Schedule
            </h3>
            <Link
              to="/timetable"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Open timetable
            </Link>
          </div>

          {todaySessions.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No sessions scheduled for today yet.
              </p>
              <Link
                to="/timetable"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Schedule a study block
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {todaySessions.map((session) => {
                const subj = getSubjectById(session.subjectId);
                const mins = getSessionDurationMinutes(session.startTime, session.endTime);
                return (
                  <li key={session.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSessionComplete(session.id)}
                      aria-label={
                        session.completed
                          ? `Mark "${session.title}" as incomplete`
                          : `Mark "${session.title}" as completed`
                      }
                      className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer shrink-0"
                    >
                      {session.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium truncate ${
                          session.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {session.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: subj?.color || '#4F46E5' }}
                          />
                          {subj?.code || 'Study'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTime12h(session.startTime)} – {formatTime12h(session.endTime)}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {formatDuration(mins)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Upcoming Deadlines
            </h3>
            <Link
              to="/tasks"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Manage tasks
            </Link>
          </div>

          {priorityTasks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              You&apos;re all caught up. No pending tasks!
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {priorityTasks.map((task) => {
                const subj = getSubjectById(task.subjectId);
                const overdue = isTaskOverdue(task.deadline, task.completed, today);
                return (
                  <li key={task.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      aria-label={`Mark "${task.title}" as completed`}
                      className="mt-0.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer shrink-0"
                    >
                      <Circle className="w-5 h-5" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {task.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span style={{ color: subj?.color }}>{subj?.code || 'General'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.priority} priority</span>
                        <span aria-hidden="true">·</span>
                        <span className={overdue ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
                          {overdue ? `Overdue (${formatShortDate(task.deadline)})` : `Due ${formatShortDate(task.deadline)}`}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <TaskModal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} />
    </div>
  );
}
