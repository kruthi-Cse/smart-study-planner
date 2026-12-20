import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Priority, Subject } from '../../types';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../context/StudyContext';

interface SubjectModalProps {
  open: boolean;
  onClose: () => void;
  editingSubject?: Subject | null;
}

export function SubjectModal({ open, onClose, editingSubject }: SubjectModalProps) {
  const { state, addSubject, updateSubject } = useStudy();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [instructor, setInstructor] = useState('');
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [priority, setPriority] = useState<Priority>('Medium');
  const [targetHoursPerWeek, setTargetHoursPerWeek] = useState('4');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingSubject) {
      setName(editingSubject.name);
      setCode(editingSubject.code);
      setInstructor(editingSubject.instructor || '');
      setColor(editingSubject.color);
      setPriority(editingSubject.priority);
      setTargetHoursPerWeek(String(editingSubject.targetHoursPerWeek));
    } else {
      setName('');
      setCode('');
      setInstructor('');
      setColor(SUBJECT_COLORS[Math.floor(Math.random() * SUBJECT_COLORS.length)]);
      setPriority('Medium');
      setTargetHoursPerWeek('4');
    }
    setError('');
  }, [open, editingSubject]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedCode = code.trim().toUpperCase();
    const hours = Number(targetHoursPerWeek);

    if (!trimmedName) {
      setError('Please enter a subject name.');
      return;
    }
    if (!trimmedCode) {
      setError('Please enter a course code (e.g., CS301).');
      return;
    }
    const duplicate = state.subjects.find(
      (s) => s.code.toUpperCase() === trimmedCode && s.id !== editingSubject?.id,
    );
    if (duplicate) {
      setError(`Course code "${trimmedCode}" is already used by ${duplicate.name}.`);
      return;
    }
    if (!Number.isFinite(hours) || hours < 1 || hours > 40) {
      setError('Weekly goal must be between 1 and 40 hours.');
      return;
    }

    const payload = {
      name: trimmedName,
      code: trimmedCode,
      instructor: instructor.trim() || undefined,
      color,
      priority,
      targetHoursPerWeek: hours,
    };

    if (editingSubject) {
      updateSubject(editingSubject.id, payload);
    } else {
      addSubject(payload);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSubject ? 'Edit Subject' : 'Add New Subject'}
      description="Organize your courses with custom colors, priorities, and weekly study targets."
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 rounded-lg">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="subj-name" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Subject Name
          </label>
          <input
            id="subj-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Linear Algebra"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="subj-code" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Course Code
            </label>
            <input
              id="subj-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g., MA204"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="subj-hours" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Weekly Target (hours)
            </label>
            <input
              id="subj-hours"
              type="number"
              min={1}
              max={40}
              step={0.5}
              value={targetHoursPerWeek}
              onChange={(e) => setTargetHoursPerWeek(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="subj-instructor" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Instructor (optional)
            </label>
            <input
              id="subj-instructor"
              type="text"
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="e.g., Dr. Lin"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="subj-priority" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Priority
            </label>
            <select
              id="subj-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
            Subject Color
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {SUBJECT_COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                aria-label={`Select color ${swatch}`}
                className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                  color === swatch
                    ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#111827] scale-105'
                    : 'hover:scale-105'
                }`}
                style={{ backgroundColor: swatch }}
              />
            ))}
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
            {editingSubject ? 'Save Changes' : 'Add Subject'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
