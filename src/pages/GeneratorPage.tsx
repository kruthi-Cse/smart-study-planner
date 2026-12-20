import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CalendarCheck, Coffee, Sparkles, ArrowRight } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Difficulty, GeneratedBlock, GeneratorSubjectInput, Priority } from '../types';
import { convertGeneratedBlocksToSessions, generateSmartSchedule } from '../utils/scheduler';
import {
  formatDuration,
  formatFriendlyDate,
  formatShortDate,
  formatTime12h,
  getTodayString,
} from '../utils/dateUtils';
import { EmptyState } from '../components/ui/EmptyState';

export function GeneratorPage() {
  const navigate = useNavigate();
  const { state, addSessionsBulk, notify } = useStudy();
  const today = getTodayString();

  const [dailyHours, setDailyHours] = useState(4);
  const [numDays, setNumDays] = useState(5);
  const [startDate, setStartDate] = useState(today);
  const [dayStartTime, setDayStartTime] = useState('09:00');
  const [sessionLengthMinutes, setSessionLengthMinutes] = useState(50);
  const [breakLengthMinutes, setBreakLengthMinutes] = useState(15);
  const [replaceExistingAuto, setReplaceExistingAuto] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [subjectConfigs, setSubjectConfigs] = useState<GeneratorSubjectInput[]>([]);
  const [generated, setGenerated] = useState<ReturnType<typeof generateSmartSchedule> | null>(null);
  const [formError, setFormError] = useState('');

  // Keep subject config rows synchronized with subjects & nearest upcoming exam dates
  useEffect(() => {
    setSubjectConfigs((prev) => {
      const prevMap = new Map(prev.map((c) => [c.subjectId, c]));
      return state.subjects.map((subject) => {
        const existing = prevMap.get(subject.id);
        if (existing) return existing;
        const nextExam = state.exams
          .filter((e) => e.subjectId === subject.id && !e.completed && e.date >= today)
          .sort((a, b) => a.date.localeCompare(b.date))[0];
        return {
          subjectId: subject.id,
          selected: true,
          difficulty: subject.priority === 'High' ? 'Hard' : 'Medium',
          priority: subject.priority,
          examDate: nextExam?.date || '',
        };
      });
    });
  }, [state.subjects, state.exams, today]);

  const updateConfig = (subjectId: string, patch: Partial<GeneratorSubjectInput>) => {
    setSubjectConfigs((prev) =>
      prev.map((c) => (c.subjectId === subjectId ? { ...c, ...patch } : c)),
    );
    setSavedSuccess(false);
  };

  const handleGenerate = () => {
    setFormError('');
    setSavedSuccess(false);

    if (subjectConfigs.filter((c) => c.selected).length === 0) {
      setFormError('Select at least one subject to generate a study schedule.');
      return;
    }
    if (dailyHours < 0.5 || dailyHours > 12) {
      setFormError('Available study hours per day must be between 0.5 and 12.');
      return;
    }

    const result = generateSmartSchedule({
      startDate,
      numDays,
      dailyHours,
      dayStartTime,
      sessionLengthMinutes,
      breakLengthMinutes,
      subjectConfigs,
      subjects: state.subjects,
    });
    setGenerated(result);
    notify('Personalized study schedule generated', 'info');
  };

  const handleSaveToTimetable = () => {
    if (!generated || generated.blocks.length === 0) return;
    const sessions = convertGeneratedBlocksToSessions(generated.blocks);
    const dates = Array.from(new Set(sessions.map((s) => s.date)));
    addSessionsBulk(
      sessions.map(({ id: _unused, ...rest }) => rest),
      replaceExistingAuto ? dates : undefined,
    );
    setSavedSuccess(true);
  };

  const blocksByDate = useMemo(() => {
    if (!generated) return [];
    const map = new Map<string, GeneratedBlock[]>();
    for (const block of generated.blocks) {
      const list = map.get(block.date) || [];
      list.push(block);
      map.set(block.date, list);
    }
    return Array.from(map.entries());
  }, [generated]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Smart Study Schedule Generator
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 max-w-2xl">
          Rule-based scheduling weighs your subject priority, difficulty, and upcoming exam dates to build a balanced study plan with structured breaks—no external API required.
        </p>
      </div>

      {state.subjects.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-6 h-6" />}
          title="Add subjects to generate a schedule"
          description="You need at least one subject before the smart scheduler can distribute your study sessions."
          actionLabel="Go to Subjects"
          onAction={() => navigate('/subjects')}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Configuration */}
          <div className="xl:col-span-5 space-y-5">
            <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-5">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                1. Daily Availability &amp; Rhythm
              </h3>

              {formError && (
                <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 rounded-lg">
                  {formError}
                </p>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="gen-hours" className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Study hours per day
                  </label>
                  <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {dailyHours} hrs
                  </span>
                </div>
                <input
                  id="gen-hours"
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={dailyHours}
                  onChange={(e) => setDailyHours(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gen-start-date" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Start Date
                  </label>
                  <input
                    id="gen-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label htmlFor="gen-days" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Plan Duration
                  </label>
                  <select
                    id="gen-days"
                    value={numDays}
                    onChange={(e) => setNumDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                  >
                    <option value={3}>3 days</option>
                    <option value={5}>5 days</option>
                    <option value={7}>7 days (1 week)</option>
                    <option value={14}>14 days (2 weeks)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="gen-start-time" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Start Time
                  </label>
                  <input
                    id="gen-start-time"
                    type="time"
                    value={dayStartTime}
                    onChange={(e) => setDayStartTime(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="gen-session-len" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Block Length
                  </label>
                  <select
                    id="gen-session-len"
                    value={sessionLengthMinutes}
                    onChange={(e) => setSessionLengthMinutes(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs"
                  >
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                    <option value={50}>50 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="gen-break-len" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Break Length
                  </label>
                  <select
                    id="gen-break-len"
                    value={breakLengthMinutes}
                    onChange={(e) => setBreakLengthMinutes(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs"
                  >
                    <option value={10}>10 min</option>
                    <option value={15}>15 min</option>
                    <option value={20}>20 min</option>
                    <option value={30}>30 min</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                2. Subjects, Difficulty &amp; Exam Dates
              </h3>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {subjectConfigs.map((cfg) => {
                  const subj = state.subjects.find((s) => s.id === cfg.subjectId);
                  if (!subj) return null;

                  return (
                    <div key={subj.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.selected}
                          onChange={(e) => updateConfig(subj.id, { selected: e.target.checked })}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: subj.color }}
                        />
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {subj.code} · {subj.name}
                        </span>
                      </label>

                      {cfg.selected && (
                        <div className="grid grid-cols-3 gap-2 pl-6">
                          <div>
                            <label
                              htmlFor={`diff-${subj.id}`}
                              className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1"
                            >
                              Difficulty
                            </label>
                            <select
                              id={`diff-${subj.id}`}
                              value={cfg.difficulty}
                              onChange={(e) =>
                                updateConfig(subj.id, { difficulty: e.target.value as Difficulty })
                              }
                              className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                            >
                              <option value="Easy">Easy</option>
                              <option value="Medium">Medium</option>
                              <option value="Hard">Hard</option>
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor={`prio-${subj.id}`}
                              className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1"
                            >
                              Priority
                            </label>
                            <select
                              id={`prio-${subj.id}`}
                              value={cfg.priority}
                              onChange={(e) =>
                                updateConfig(subj.id, { priority: e.target.value as Priority })
                              }
                              className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                            >
                              <option value="High">High</option>
                              <option value="Medium">Medium</option>
                              <option value="Low">Low</option>
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor={`exam-${subj.id}`}
                              className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1"
                            >
                              Exam Date
                            </label>
                            <input
                              id={`exam-${subj.id}`}
                              type="date"
                              value={cfg.examDate}
                              onChange={(e) => updateConfig(subj.id, { examDate: e.target.value })}
                              className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 tabular-nums"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Generate Study Schedule
              </button>
            </div>
          </div>

          {/* Right: Generated Schedule Preview */}
          <div className="xl:col-span-7 space-y-5">
            {!generated ? (
              <div className="p-10 rounded-xl bg-white dark:bg-[#111827] border border-dashed border-slate-300 dark:border-slate-700 text-center">
                <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Your personalized plan will appear here
                </h3>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Adjust your daily hours, select subjects, and click &ldquo;Generate Study Schedule&rdquo; to allocate prioritized study blocks with built-in rest breaks.
                </p>
              </div>
            ) : (
              <>
                {/* Allocation summary & Save bar */}
                <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 tabular-nums">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Total Study</p>
                        <p className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                          {formatDuration(generated.summary.totalStudyMinutes)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Sessions</p>
                        <p className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                          {generated.summary.sessionCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Break Time</p>
                        <p className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                          {formatDuration(generated.summary.totalBreakMinutes)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveToTimetable}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CalendarCheck className="w-4 h-4" />
                      Save to Timetable
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={replaceExistingAuto}
                        onChange={(e) => setReplaceExistingAuto(e.target.checked)}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600"
                      />
                      Replace previously auto-scheduled blocks on the same dates
                    </label>

                    {savedSuccess && (
                      <Link
                        to="/timetable"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                      >
                        View in Timetable
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>

                  {/* Warn if late start time capped total hours below target */}
                  {generated.summary.totalStudyMinutes < Math.round(dailyHours * 60) * numDays - 15 && (
                    <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Scheduled {formatDuration(generated.summary.totalStudyMinutes)} of{' '}
                        {formatDuration(Math.round(dailyHours * 60) * numDays)} requested because sessions stop at 11:30 PM. Try an earlier start time or shorter breaks to fit the full target.
                      </span>
                    </div>
                  )}

                  {/* Subject time distribution strip */}
                  <div className="pt-2 space-y-1.5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Time allocation by subject
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums">
                      {Object.entries(generated.summary.subjectMinutes)
                        .sort((a, b) => b[1] - a[1])
                        .map(([subjectId, mins]) => {
                          const subj = state.subjects.find((s) => s.id === subjectId);
                          if (!subj || mins === 0) return null;
                          const pct = Math.round((mins / Math.max(1, generated.summary.totalStudyMinutes)) * 100);
                          return (
                            <span key={subjectId} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: subj.color }} />
                              <span>{subj.code}:</span>
                              <span className="font-mono font-medium">
                                {formatDuration(mins)} ({pct}%)
                              </span>
                            </span>
                          );
                        })}
                    </div>
                  </div>
                </div>

                {/* Day-by-day preview */}
                <div className="space-y-4">
                  {blocksByDate.map(([date, blocks]) => (
                    <div
                      key={date}
                      className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden"
                    >
                      <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {formatFriendlyDate(date)}
                        </h4>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatShortDate(date)}
                        </span>
                      </div>

                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {blocks.map((block) =>
                          block.type === 'break' ? (
                            <div
                              key={block.id}
                              className="px-5 py-2.5 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40"
                            >
                              <span className="font-mono w-36 shrink-0 tabular-nums">
                                {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)}
                              </span>
                              <Coffee className="w-3.5 h-3.5 shrink-0" />
                              <span className="flex-1">{block.title}</span>
                              <span className="font-mono tabular-nums">{block.durationMinutes}m</span>
                            </div>
                          ) : (
                            <div key={block.id} className="px-5 py-3.5 flex items-center gap-3">
                              <span className="font-mono text-xs text-slate-600 dark:text-slate-300 w-36 shrink-0 tabular-nums">
                                {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)}
                              </span>
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: block.color }}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {block.title}
                                </p>
                                {block.reason && (
                                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                    {block.reason}
                                  </p>
                                )}
                              </div>
                              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                                {formatDuration(block.durationMinutes)}
                              </span>
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
