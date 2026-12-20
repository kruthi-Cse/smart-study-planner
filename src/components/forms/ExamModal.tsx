import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Exam } from '../../types';
import { useStudy } from '../../context/StudyContext';
import { addDays, getTodayString } from '../../utils/dateUtils';

interface ExamModalProps {
  open: boolean;
  onClose: () => void;
  editingExam?: Exam | null;
}

export function ExamModal({ open, onClose, editingExam }: ExamModalProps) {
  const { state, addExam, updateExam } = useStudy();
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(addDays(getTodayString(), 7));
  const [time, setTime] = useState('09:30');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingExam) {
      setSubjectId(editingExam.subjectId);
      setTitle(editingExam.title);
      setDate(editingExam.date);
      setTime(editingExam.time);
      setLocation(editingExam.location || '');
      setDescription(editingExam.description);
      setCompleted(Boolean(editingExam.completed));
    } else {
      setSubjectId(state.subjects[0]?.id || '');
      setTitle('');
      setDate(addDays(getTodayString(), 7));
      setTime('09:30');
      setLocation('');
      setDescription('');
      setCompleted(false);
    }
    setError('');
  }, [open, editingExam, state.subjects]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) {
      setError('Please select a subject.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter an exam title.');
      return;
    }
    if (!date) {
      setError('Please select the exam date.');
      return;
    }
    if (!time) {
      setError('Please select the exam time.');
      return;
    }

    const payload = {
      subjectId,
      title: title.trim(),
      date,
      time,
      location: location.trim() || undefined,
      description: description.trim(),
      completed,
    };

    if (editingExam) {
      updateExam(editingExam.id, payload);
    } else {
      addExam(payload);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingExam ? 'Edit Exam' : 'Add Upcoming Exam'}
      description="Stay ahead with live countdowns and syllabus reminders."
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 rounded-lg">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="exam-subject" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Subject
          </label>
          <select
            id="exam-subject"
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
          <label htmlFor="exam-title" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Exam Title
          </label>
          <input
            id="exam-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Midterm Examination"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="exam-date" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Exam Date
            </label>
            <input
              id="exam-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="exam-time" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Exam Time
            </label>
            <input
              id="exam-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="exam-location" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Room / Location (optional)
          </label>
          <input
            id="exam-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g., Hall B, Room 204"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        <div>
          <label htmlFor="exam-desc" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Syllabus / Notes (optional)
          </label>
          <textarea
            id="exam-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Chapters covered, allowed materials, or format details..."
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 resize-none"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={completed}
            onChange={(e) => setCompleted(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Mark exam as completed
        </label>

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
            {editingExam ? 'Save Changes' : 'Add Exam'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
