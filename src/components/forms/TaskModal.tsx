import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Priority, StudyTask } from '../../types';
import { useStudy } from '../../context/StudyContext';
import { getTodayString } from '../../utils/dateUtils';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: StudyTask | null;
}

export function TaskModal({ open, onClose, editingTask }: TaskModalProps) {
  const { state, addTask, updateTask } = useStudy();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [deadline, setDeadline] = useState(getTodayString());
  const [priority, setPriority] = useState<Priority>('Medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState('45');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setSubjectId(editingTask.subjectId);
      setDeadline(editingTask.deadline);
      setPriority(editingTask.priority);
      setEstimatedMinutes(String(editingTask.estimatedMinutes || 45));
    } else {
      setTitle('');
      setDescription('');
      setSubjectId(state.subjects[0]?.id || '');
      setDeadline(getTodayString());
      setPriority('Medium');
      setEstimatedMinutes('45');
    }
    setError('');
  }, [open, editingTask, state.subjects]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    if (!subjectId) {
      setError('Please select a subject (add a subject first if none exist).');
      return;
    }
    if (!deadline) {
      setError('Please choose a deadline date.');
      return;
    }
    let parsedMinutes: number | undefined;
    if (estimatedMinutes.trim() !== '') {
      const mins = Number(estimatedMinutes);
      if (!Number.isFinite(mins) || mins < 5 || mins > 600) {
        setError('Estimated time must be between 5 and 600 minutes.');
        return;
      }
      parsedMinutes = Math.round(mins);
    }
    const payload = {
      title: title.trim(),
      description: description.trim(),
      subjectId,
      deadline,
      priority,
      estimatedMinutes: parsedMinutes,
    };

    if (editingTask) {
      updateTask(editingTask.id, payload);
    } else {
      addTask(payload);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? 'Edit Task' : 'Add Study Task'}
      description="Track assignments, labs, reading chapters, and revision checklists."
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 rounded-lg">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="task-title" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Task Title
          </label>
          <input
            id="task-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Complete Chapter 6 practice problems"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        <div>
          <label htmlFor="task-desc" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Description (optional)
          </label>
          <textarea
            id="task-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add notes, page numbers, or submission details..."
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="task-subject" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Subject
            </label>
            <select
              id="task-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            >
              {state.subjects.length === 0 ? (
                <option value="">No subjects available</option>
              ) : (
                state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label htmlFor="task-deadline" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Deadline
            </label>
            <input
              id="task-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="task-priority" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div>
            <label htmlFor="task-est" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Est. Time (minutes)
            </label>
            <input
              id="task-est"
              type="number"
              min={5}
              max={600}
              step={5}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
          >
            {editingTask ? 'Save Changes' : 'Add Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
