import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudy } from '../context/StudyContext';
import {
  computeConsistencyWindow,
  computeDailyGoalProgress,
  computeSubjectDistribution,
  computeTaskStats,
  computeTotalStudyHours,
  computeWeeklyStudySeries,
} from '../utils/analytics';
import { formatHours, getTodayString } from '../utils/dateUtils';

export function AnalyticsPage() {
  const { state } = useStudy();
  const today = getTodayString();
  const isDark = state.theme === 'dark';

  const totalHours = useMemo(() => computeTotalStudyHours(state.sessions), [state.sessions]);
  const dailyProgress = useMemo(
    () => computeDailyGoalProgress(state.sessions, state.profile.dailyGoalHours, today),
    [state.sessions, state.profile.dailyGoalHours, today],
  );
  const weeklySeries = useMemo(
    () => computeWeeklyStudySeries(state.sessions, today),
    [state.sessions, today],
  );
  const subjectDist = useMemo(
    () => computeSubjectDistribution(state.sessions, state.subjects),
    [state.sessions, state.subjects],
  );
  const taskStats = useMemo(() => computeTaskStats(state.tasks, today), [state.tasks, today]);
  const consistency = useMemo(
    () => computeConsistencyWindow(state.sessions, 28, today),
    [state.sessions, today],
  );

  const weeklyHours = useMemo(
    () => Math.round(weeklySeries.reduce((sum, d) => sum + d.hours, 0) * 10) / 10,
    [weeklySeries],
  );

  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#0F172A',
  };

  const levelClasses: Record<number, string> = {
    0: 'bg-slate-100 dark:bg-slate-800',
    1: 'bg-indigo-200 dark:bg-indigo-900/70',
    2: 'bg-indigo-400 dark:bg-indigo-700',
    3: 'bg-indigo-500 dark:bg-indigo-500',
    4: 'bg-indigo-700 dark:bg-indigo-400',
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Study Analytics
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Track study consistency, subject allocation, and task momentum across your semester.
        </p>
      </div>

      {/* Summary KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Study Hours</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatHours(totalHours)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.sessions.length} total sessions logged
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">This Week</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatHours(weeklyHours)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Today: {formatHours(dailyProgress.completedHours)} / {formatHours(dailyProgress.goalHours)}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Task Completion</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {taskStats.completionRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {taskStats.completed} done · {taskStats.pending} pending
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Study Streak</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {consistency.currentStreak} {consistency.currentStreak === 1 ? 'day' : 'days'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {consistency.activeDays} active days in last 28
          </p>
        </div>
      </section>

      {/* Charts Row 1: Weekly Productivity Area + Subject Distribution Donut */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Daily &amp; Weekly Study Progress
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
            Planned hours compared against completed study hours this week
          </p>

          <div className="w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklySeries} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="plannedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1E293B' : '#E2E8F0'} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }} unit="h" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="hours"
                  name="Planned (hrs)"
                  stroke="#4F46E5"
                  strokeWidth={2}
                  fill="url(#plannedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="completedHours"
                  name="Completed (hrs)"
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#completedGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Subject-Wise Distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Share of total study time by course
          </p>

          {subjectDist.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 my-auto text-center py-8">
              Schedule study sessions to visualize your subject breakdown.
            </p>
          ) : (
            <>
              <div className="w-full h-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={subjectDist}
                      dataKey="hours"
                      nameKey="code"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={3}
                      stroke={isDark ? '#111827' : '#FFFFFF'}
                      strokeWidth={2}
                    >
                      {subjectDist.map((entry) => (
                        <Cell key={entry.subjectId} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val, _name, props) => [`${val}h (${props.payload.percentage}%)`, props.payload.name]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="mt-4 space-y-2 text-xs tabular-nums">
                {subjectDist.map((row) => (
                  <li key={row.subjectId} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 min-w-0 text-slate-700 dark:text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: row.color }} />
                      <span className="truncate">{row.name}</span>
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0">
                      {formatHours(row.hours)} · {row.percentage}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>

      {/* Charts Row 2: Completed vs Pending Tasks + 28-Day Study Consistency */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Completed vs. Pending Tasks
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
            Breakdown of task progress grouped by priority level
          </p>

          <div className="w-full h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskStats.byPriority} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1E293B' : '#E2E8F0'} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="completed" name="Completed" fill="#059669" radius={[5, 5, 0, 0]} maxBarSize={42} />
                <Bar dataKey="pending" name="Pending" fill="#7C3AED" radius={[5, 5, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Study Consistency (Last 28 Days)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-6 tabular-nums">
              {consistency.activeDays} of 28 days active · Current streak: {consistency.currentStreak}{' '}
              {consistency.currentStreak === 1 ? 'day' : 'days'}
            </p>

            <div className="grid grid-cols-7 gap-2">
              {consistency.grid.map((day) => (
                <div
                  key={day.date}
                  title={`${day.shortLabel}: ${formatHours(day.hours)}`}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center text-[11px] font-mono tabular-nums transition-transform hover:scale-105 ${levelClasses[day.level]} ${
                    day.level >= 2
                      ? 'text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span>{day.date.slice(-2)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Less study</span>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span key={lvl} className={`w-3.5 h-3.5 rounded ${levelClasses[lvl]}`} />
              ))}
            </div>
            <span>4h+</span>
          </div>
        </div>
      </section>
    </div>
  );
}
