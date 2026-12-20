import { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { StudySession } from '../types';
import { SessionModal } from '../components/forms/SessionModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import {
  addDays,
  formatDuration,
  formatFriendlyDate,
  formatShortDate,
  formatTime12h,
  formatWeekdayShort,
  getSessionDurationMinutes,
  getTodayString,
  getWeekDates,
} from '../utils/dateUtils';

export function TimetablePage() {
  const { state, getSubjectById, toggleSessionComplete, deleteSession } = useStudy();
  const today = getTodayString();

  const [viewMode, setViewMode] = useState<'week' | 'day'>('week');
  const [anchorDate, setAnchorDate] = useState(today);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [defaultModalDate, setDefaultModalDate] = useState<string>(today);
  const [deletingSession, setDeletingSession] = useState<StudySession | null>(null);

  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, StudySession[]>();
    for (const s of state.sessions) {
      const list = map.get(s.date) || [];
      list.push(s);
      map.set(s.date, list);
    }
    for (const [k, list] of map.entries()) {
      map.set(
        k,
        list.sort((a, b) => a.startTime.localeCompare(b.startTime)),
      );
    }
    return map;
  }, [state.sessions]);

  const daySessions = sessionsByDate.get(anchorDate) || [];

  const handleNavigate = (dir: -1 | 1) => {
    setAnchorDate((prev) => addDays(prev, viewMode === 'week' ? dir * 7 : dir));
  };

  const openAdd = (dateStr?: string) => {
    setEditingSession(null);
    setDefaultModalDate(dateStr || anchorDate);
    setModalOpen(true);
  };

  const openEdit = (session: StudySession) => {
    setEditingSession(session);
    setDefaultModalDate(session.date);
    setModalOpen(true);
  };

  const weekTotalMinutes = useMemo(
    () =>
      weekDates.reduce((sum, date) => {
        const list = sessionsByDate.get(date) || [];
        return sum + list.reduce((s, item) => s + getSessionDurationMinutes(item.startTime, item.endTime), 0);
      }, 0),
    [weekDates, sessionsByDate],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Smart Timetable
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {viewMode === 'week'
              ? `${formatShortDate(weekDates[0])} – ${formatShortDate(weekDates[6])} · ${formatDuration(weekTotalMinutes)} planned`
              : formatFriendlyDate(anchorDate)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAdd(anchorDate)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Session
        </button>
      </div>

      {/* Controls toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'week'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Week View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('day')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'day'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Day View
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigate(-1)}
            aria-label={viewMode === 'week' ? 'Previous week' : 'Previous day'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate(today)}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => handleNavigate(1)}
            aria-label={viewMode === 'week' ? 'Next week' : 'Next day'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Week Calendar Layout */}
      {viewMode === 'week' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-3">
          {weekDates.map((date) => {
            const list = sessionsByDate.get(date) || [];
            const isToday = date === today;
            const totalMins = list.reduce(
              (sum, s) => sum + getSessionDurationMinutes(s.startTime, s.endTime),
              0,
            );

            return (
              <div
                key={date}
                className={`rounded-xl border flex flex-col min-h-[220px] ${
                  isToday
                    ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-700'
                    : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAnchorDate(date);
                      setViewMode('day');
                    }}
                    className="text-left group cursor-pointer"
                  >
                    <p
                      className={`text-[11px] font-medium ${
                        isToday
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {formatWeekdayShort(date)}
                    </p>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      {formatShortDate(date)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAdd(date)}
                    aria-label={`Add session on ${formatShortDate(date)}`}
                    className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-2.5 flex-1 space-y-2">
                  {list.length === 0 ? (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center py-6">
                      No sessions
                    </p>
                  ) : (
                    list.map((session) => {
                      const subj = getSubjectById(session.subjectId);
                      return (
                        <div
                          key={session.id}
                          className="p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/70 space-y-1.5 hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span
                              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate"
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: subj?.color || '#4F46E5' }}
                              />
                              {subj?.code || 'Study'}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleSessionComplete(session.id)}
                              aria-label={
                                session.completed
                                  ? `Mark "${session.title}" incomplete`
                                  : `Mark "${session.title}" complete`
                              }
                              className="text-slate-400 hover:text-emerald-600 cursor-pointer shrink-0"
                            >
                              {session.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Circle className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          <p
                            className={`text-xs font-semibold leading-snug line-clamp-2 ${
                              session.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {session.title}
                          </p>

                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            {session.startTime}–{session.endTime}
                          </p>

                          <div className="flex items-center justify-end gap-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => openEdit(session)}
                              aria-label={`Edit "${session.title}"`}
                              className="p-1 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingSession(session)}
                              aria-label={`Delete "${session.title}"`}
                              className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {totalMins > 0 && (
                  <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums text-right">
                    {formatDuration(totalMins)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Day View */
        <div>
          {daySessions.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="w-6 h-6" />}
              title={`No sessions planned for ${formatShortDate(anchorDate)}`}
              description="Schedule a focused study session or use the Smart Schedule Generator to fill your day automatically."
              actionLabel="Add Session"
              onAction={() => openAdd(anchorDate)}
            />
          ) : (
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              {daySessions.map((session) => {
                const subj = getSubjectById(session.subjectId);
                const mins = getSessionDurationMinutes(session.startTime, session.endTime);

                return (
                  <div
                    key={session.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                  >
                    <div className="sm:w-36 shrink-0">
                      <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatTime12h(session.startTime)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        to {formatTime12h(session.endTime)} · {formatDuration(mins)}
                      </p>
                    </div>

                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleSessionComplete(session.id)}
                        aria-label={
                          session.completed
                            ? `Mark "${session.title}" incomplete`
                            : `Mark "${session.title}" complete`
                        }
                        className="mt-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer shrink-0"
                      >
                        {session.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: subj?.color }}>
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: subj?.color || '#4F46E5' }}
                            />
                            {subj ? `${subj.code} ${subj.name}` : 'Study'}
                          </span>
                          {session.generated && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Auto-scheduled</span>
                            </>
                          )}
                        </div>
                        <h3
                          className={`mt-1 text-base font-semibold ${
                            session.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {session.title}
                        </h3>
                        {session.notes && (
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>{session.notes}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => openEdit(session)}
                        aria-label={`Edit "${session.title}"`}
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingSession(session)}
                        aria-label={`Delete "${session.title}"`}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <SessionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingSession={editingSession}
        defaultDate={defaultModalDate}
      />

      <ConfirmDialog
        open={Boolean(deletingSession)}
        onClose={() => setDeletingSession(null)}
        onConfirm={() => deletingSession && deleteSession(deletingSession.id)}
        title="Delete Study Session"
        message={`Are you sure you want to remove "${deletingSession?.title}" from your timetable?`}
        confirmLabel="Delete Session"
      />
    </div>
  );
}
