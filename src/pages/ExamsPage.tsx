import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, GraduationCap, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Exam } from '../types';
import { ExamModal } from '../components/forms/ExamModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { formatShortDate, formatTime12h, getExamCountdownLabel, getTodayString } from '../utils/dateUtils';

export function ExamsPage() {
  const { state, getSubjectById, toggleExamComplete, deleteExam } = useStudy();
  const [tab, setTab] = useState<'upcoming' | 'completed'>('upcoming');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [deletingExam, setDeletingExam] = useState<Exam | null>(null);

  const today = getTodayString();

  const { upcoming, completed } = useMemo(() => {
    const up = state.exams
      .filter((e) => !e.completed && e.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    const comp = state.exams
      .filter((e) => e.completed || e.date < today)
      .sort((a, b) => b.date.localeCompare(a.date));
    return { upcoming: up, completed: comp };
  }, [state.exams, today]);

  const list = tab === 'upcoming' ? upcoming : completed;

  const openAdd = () => {
    setEditingExam(null);
    setModalOpen(true);
  };

  const openEdit = (exam: Exam) => {
    setEditingExam(exam);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Exam Planner
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {upcoming.length} upcoming · {completed.length} completed
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Exam
        </button>
      </div>

      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setTab('upcoming')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            tab === 'upcoming'
              ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('completed')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            tab === 'completed'
              ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Completed ({completed.length})
        </button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="w-6 h-6" />}
          title={tab === 'upcoming' ? 'No upcoming exams scheduled' : 'No completed exams yet'}
          description={
            tab === 'upcoming'
              ? 'Add midterms, finals, or quizzes to track countdowns and prioritize your study schedule.'
              : 'Exams marked complete or past their date will appear here for reference.'
          }
          actionLabel={tab === 'upcoming' ? 'Add Exam' : undefined}
          onAction={tab === 'upcoming' ? openAdd : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {list.map((exam) => {
            const subj = getSubjectById(exam.subjectId);
            const countdown = getExamCountdownLabel(exam.date, today);

            return (
              <div
                key={exam.id}
                className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: subj?.color || '#4F46E5' }}
                        />
                        {subj ? `${subj.code} · ${subj.name}` : 'Course'}
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {exam.title}
                      </h3>
                    </div>

                    <div className="text-right shrink-0">
                      {exam.completed ? (
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          Completed
                        </span>
                      ) : exam.date < today ? (
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Past date
                        </span>
                      ) : (
                        <>
                          <p
                            className={`font-display text-2xl font-bold tabular-nums leading-none ${
                              countdown.urgency === 'critical' || countdown.urgency === 'today'
                                ? 'text-red-600 dark:text-red-400'
                                : countdown.urgency === 'soon'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-indigo-600 dark:text-indigo-400'
                            }`}
                          >
                            {countdown.daysLeft === 0 ? 'Today' : `${countdown.daysLeft}d`}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {countdown.daysLeft === 0 ? 'exam day' : 'remaining'}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {exam.description && (
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {exam.description}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatShortDate(exam.date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {formatTime12h(exam.time)}
                    </span>
                    {exam.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        {exam.location}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  {exam.date >= today ? (
                    <button
                      type="button"
                      onClick={() => toggleExamComplete(exam.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 ${
                          exam.completed ? 'text-emerald-600 dark:text-emerald-400' : ''
                        }`}
                      />
                      {exam.completed ? 'Mark upcoming' : 'Mark completed'}
                    </button>
                  ) : !exam.completed ? (
                    <button
                      type="button"
                      onClick={() => toggleExamComplete(exam.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark completed
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Finished
                    </span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(exam)}
                      aria-label={`Edit "${exam.title}"`}
                      className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingExam(exam)}
                      aria-label={`Delete "${exam.title}"`}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ExamModal open={modalOpen} onClose={() => setModalOpen(false)} editingExam={editingExam} />

      <ConfirmDialog
        open={Boolean(deletingExam)}
        onClose={() => setDeletingExam(null)}
        onConfirm={() => deletingExam && deleteExam(deletingExam.id)}
        title="Delete Exam"
        message={`Are you sure you want to delete "${deletingExam?.title}"?`}
        confirmLabel="Delete Exam"
      />
    </div>
  );
}
