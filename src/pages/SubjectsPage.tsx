import { useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Subject } from '../types';
import { SubjectModal } from '../components/forms/SubjectModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { formatHours, getSessionDurationMinutes, getTodayString, getWeekDates } from '../utils/dateUtils';

export function SubjectsPage() {
  const { state, deleteSubject } = useStudy();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');

  const weekDates = new Set(getWeekDates(getTodayString()));

  const filteredSubjects = state.subjects.filter(
    (s) => priorityFilter === 'All' || s.priority === priorityFilter,
  );

  const openAdd = () => {
    setEditingSubject(null);
    setModalOpen(true);
  };

  const openEdit = (subject: Subject) => {
    setEditingSubject(subject);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Manage Subjects
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {state.subjects.length} {state.subjects.length === 1 ? 'course' : 'courses'} registered for {state.profile.semester}
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Subject
        </button>
      </div>

      {/* Priority filter control */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
        {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setPriorityFilter(level)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              priorityFilter === level
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {level}
          </button>
        ))}
      </div>

      {filteredSubjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title={state.subjects.length === 0 ? 'No subjects added yet' : 'No subjects match this priority'}
          description={
            state.subjects.length === 0
              ? 'Add your college courses with custom colors and weekly goals to organize tasks and timetables.'
              : 'Try selecting a different priority filter or add a new subject.'
          }
          actionLabel="Add Subject"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredSubjects.map((subject) => {
            const pendingTasks = state.tasks.filter(
              (t) => t.subjectId === subject.id && !t.completed,
            ).length;
            const totalTasks = state.tasks.filter((t) => t.subjectId === subject.id).length;
            const weekMins = state.sessions
              .filter((s) => s.subjectId === subject.id && weekDates.has(s.date))
              .reduce((sum, s) => sum + getSessionDurationMinutes(s.startTime, s.endTime), 0);
            const weekHours = weekMins / 60;
            const pct = Math.min(100, Math.round((weekHours / Math.max(1, subject.targetHoursPerWeek)) * 100));

            return (
              <div
                key={subject.id}
                className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xs font-mono font-semibold shrink-0"
                        style={{ backgroundColor: subject.color }}
                      >
                        {subject.code.slice(0, 4)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {subject.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {subject.code} · {subject.priority} priority
                          {subject.instructor ? ` · ${subject.instructor}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(subject)}
                        aria-label={`Edit "${subject.name}"`}
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingSubject(subject)}
                        aria-label={`Delete "${subject.name}"`}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">Weekly study progress</span>
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {formatHours(weekHours)} / {formatHours(subject.targetHoursPerWeek)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{ width: `${pct}%`, backgroundColor: subject.color }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>{pendingTasks} pending tasks</span>
                  <span>{totalTasks} total</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SubjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingSubject={editingSubject}
      />

      <ConfirmDialog
        open={Boolean(deletingSubject)}
        onClose={() => setDeletingSubject(null)}
        onConfirm={() => deletingSubject && deleteSubject(deletingSubject.id)}
        title="Delete Subject"
        message={`Are you sure you want to delete "${deletingSubject?.name}"? All linked tasks, study sessions, and exams for this subject will also be removed.`}
        confirmLabel="Delete Subject"
      />
    </div>
  );
}
