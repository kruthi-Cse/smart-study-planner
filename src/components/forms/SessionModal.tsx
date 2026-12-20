import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { StudySession } from '../../types';
import { useStudy } from '../../context/StudyContext';
import { getTodayString, sessionsOverlap, timeToMinutes } from '../../utils/dateUtils';

interface SessionModalProps {
  open: boolean;
  onClose: () => void;
  editingSession?: StudySession | null;
  defaultDate?: string;
}

export function SessionModal({ open, onClose, editingSession, defaultDate }: SessionModalProps) {
  const { state, addSession, updateSession } = useStudy();
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(defaultDate || getTodayString());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [notes, setNotes] = useState('');
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingSession) {
      setSubjectId(editingSession.subjectId);
      setTitle(editingSession.title);
      setDate(editingSession.date);
      setStartTime(editingSession.startTime);
      setEndTime(editingSession.endTime);
      setNotes(editingSession.notes || '');
      setCompleted(Boolean(editingSession.completed));
    } else {
      setSubjectId(state.subjects[0]?.id || '');
      setTitle('');
      setDate(defaultDate || getTodayString());
      setStartTime('09:00');
      setEndTime('10:30');
      setNotes('');
      setCompleted(false);
    }
    setError('');
  }, [open, editingSession, defaultDate, state.subjects]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) {
      setError('Please select a subject.');
      return;
    }
    if (!date) {
      setError('Please choose a date.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError('End time must be after start time.');
      return;
    }

    const overlap = state.sessions.find(
      (s) =>
        s.date === date &&
        s.id !== editingSession?.id &&
        sessionsOverlap(startTime, endTime, s.startTime, s.endTime),
    );
    if (overlap) {
      setError(`Overlaps with "${overlap.title}" (${overlap.startTime}–${overlap.endTime}).`);
      return;
    }

    const subj = state.subjects.find((s) => s.id === subjectId);
    const payload = {
      subjectId,
      title: title.trim() || `${subj?.name || 'Study'} Session`,
      date,
      startTime,
      endTime,
      notes: notes.trim() || undefined,
      completed,
    };

    if (editingSession) {
      updateSession(editingSession.id, payload);
    } else {
      addSession(payload);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSession ? 'Edit Study Session' : 'Schedule Study Session'}
      description="Block focused time on your weekly timetable with overlap protection."
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 rounded-lg">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="sess-subject" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Subject
          </label>
          <select
            id="sess-subject"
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
          <label htmlFor="sess-title" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Topic / Session Title
          </label>
          <input
            id="sess-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Dynamic Programming Practice"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="sess-date" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Date
            </label>
            <input
              id="sess-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="sess-start" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Start Time
            </label>
            <input
              id="sess-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="sess-end" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              End Time
            </label>
            <input
              id="sess-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="sess-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Notes (optional)
          </label>
          <textarea
            id="sess-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Resources, chapter numbers, or goals for this block..."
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
          Mark session as completed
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
            {editingSession ? 'Save Changes' : 'Add Session'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
