import { useMemo, useState } from 'react';
import { CheckCircle2, CheckSquare, Circle, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Priority, StudyTask } from '../types';
import { TaskModal } from '../components/forms/TaskModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDuration, formatShortDate, getTodayString, isTaskOverdue } from '../utils/dateUtils';

type StatusFilter = 'All' | 'Pending' | 'Completed' | 'Overdue';

export function TasksPage() {
  const { state, getSubjectById, toggleTaskComplete, deleteTask } = useStudy();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | Priority>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [deletingTask, setDeletingTask] = useState<StudyTask | null>(null);

  const today = getTodayString();

  const counts = useMemo(() => {
    const overdue = state.tasks.filter((t) => isTaskOverdue(t.deadline, t.completed, today)).length;
    const pending = state.tasks.filter((t) => !t.completed).length;
    const completed = state.tasks.filter((t) => t.completed).length;
    return { all: state.tasks.length, pending, completed, overdue };
  }, [state.tasks, today]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.tasks
      .filter((t) => {
        if (statusFilter === 'Pending' && t.completed) return false;
        if (statusFilter === 'Completed' && !t.completed) return false;
        if (statusFilter === 'Overdue' && !isTaskOverdue(t.deadline, t.completed, today)) return false;
        if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
        if (q) {
          const subj = getSubjectById(t.subjectId);
          const match =
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            subj?.name.toLowerCase().includes(q) ||
            subj?.code.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return a.deadline.localeCompare(b.deadline);
      });
  }, [state.tasks, statusFilter, priorityFilter, searchQuery, today, getSubjectById]);

  const openAdd = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const openEdit = (task: StudyTask) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Study Tasks
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {counts.pending} pending · {counts.completed} completed
            {counts.overdue > 0 ? (
              <span className="text-red-600 dark:text-red-400 font-medium">
                {' '}· {counts.overdue} overdue
              </span>
            ) : null}
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          {([
            { id: 'All', label: `All (${counts.all})` },
            { id: 'Pending', label: `Pending (${counts.pending})` },
            { id: 'Completed', label: `Completed (${counts.completed})` },
            { id: 'Overdue', label: `Overdue (${counts.overdue})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="w-full sm:w-56 pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'All' | Priority)}
            aria-label="Filter tasks by priority"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          >
            <option value="All">All priorities</option>
            <option value="High">High priority</option>
            <option value="Medium">Medium priority</option>
            <option value="Low">Low priority</option>
          </select>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-6 h-6" />}
          title="No tasks found"
          description={
            state.tasks.length === 0
              ? 'Create your first study task to stay on top of assignments and exam prep.'
              : 'Try adjusting your status filter, priority selection, or search query.'
          }
          actionLabel="Add Task"
          onAction={openAdd}
        />
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {filteredTasks.map((task) => {
            const subj = getSubjectById(task.subjectId);
            const overdue = isTaskOverdue(task.deadline, task.completed, today);

            return (
              <div
                key={task.id}
                className="p-4 sm:px-5 sm:py-4 flex items-start gap-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleTaskComplete(task.id)}
                  aria-label={
                    task.completed
                      ? `Mark "${task.title}" as pending`
                      : `Mark "${task.title}" as completed`
                  }
                  className="mt-0.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer shrink-0"
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <h3
                      className={`text-sm font-semibold ${
                        task.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </h3>
                    {overdue && (
                      <span className="text-xs font-medium text-red-600 dark:text-red-400">
                        Overdue
                      </span>
                    )}
                  </div>

                  {task.description && (
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                      {task.description}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: subj?.color || '#4F46E5' }}
                      />
                      {subj ? `${subj.code} ${subj.name}` : 'Unassigned'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        task.priority === 'High'
                          ? 'text-red-600 dark:text-red-400 font-medium'
                          : task.priority === 'Medium'
                          ? 'text-amber-600 dark:text-amber-400 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {task.priority} priority
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={overdue ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
                      Due {formatShortDate(task.deadline)}
                    </span>
                    {task.estimatedMinutes ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Est. {formatDuration(task.estimatedMinutes)}</span>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    aria-label={`Edit "${task.title}"`}
                    className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingTask(task)}
                    aria-label={`Delete "${task.title}"`}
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

      <TaskModal open={modalOpen} onClose={() => setModalOpen(false)} editingTask={editingTask} />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => deletingTask && deleteTask(deletingTask.id)}
        title="Delete Task"
        message={`Are you sure you want to delete "${deletingTask?.title}"?`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}
