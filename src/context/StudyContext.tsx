import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  Exam,
  StudentProfile,
  StudySession,
  StudyState,
  StudyTask,
  Subject,
  ThemeMode,
} from '../types';
import { createSeedData, DEFAULT_AVATAR_URL } from '../data/seedData';
import { getTodayString } from '../utils/dateUtils';

const STORAGE_KEY = 'smart_study_planner_state_v1';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface StudyContextValue {
  state: StudyState;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (message: string, type?: ToastMessage['type']) => void;
  // Theme
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  // Profile
  updateProfile: (updates: Partial<StudentProfile>) => void;
  // Subjects
  addSubject: (subject: Omit<Subject, 'id'>) => Subject;
  updateSubject: (id: string, updates: Partial<Omit<Subject, 'id'>>) => void;
  deleteSubject: (id: string) => void;
  getSubjectById: (id: string) => Subject | undefined;
  // Tasks
  addTask: (task: Omit<StudyTask, 'id' | 'createdAt' | 'completed'>) => StudyTask;
  updateTask: (id: string, updates: Partial<Omit<StudyTask, 'id'>>) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  // Sessions
  addSession: (session: Omit<StudySession, 'id'>) => StudySession;
  addSessionsBulk: (sessions: Omit<StudySession, 'id'>[], replaceDates?: string[]) => void;
  updateSession: (id: string, updates: Partial<Omit<StudySession, 'id'>>) => void;
  toggleSessionComplete: (id: string) => void;
  deleteSession: (id: string) => void;
  // Exams
  addExam: (exam: Omit<Exam, 'id'>) => Exam;
  updateExam: (id: string, updates: Partial<Omit<Exam, 'id'>>) => void;
  toggleExamComplete: (id: string) => void;
  deleteExam: (id: string) => void;
  // Reset
  resetAllData: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function loadInitialState(): StudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    const seed = createSeedData();
    if (!parsed || !Array.isArray(parsed.subjects) || !Array.isArray(parsed.tasks)) {
      return seed;
    }
    return {
      profile: {
        ...seed.profile,
        ...(parsed.profile || {}),
        avatarUrl: parsed.profile?.avatarUrl || DEFAULT_AVATAR_URL,
      },
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      subjects: parsed.subjects,
      tasks: parsed.tasks,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : seed.sessions,
      exams: Array.isArray(parsed.exams) ? parsed.exams : seed.exams,
    };
  } catch {
    return createSeedData();
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StudyState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist to LocalStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  // Keep <html class="dark"> in sync with state.theme
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const updateProfile = useCallback(
    (updates: Partial<StudentProfile>) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...updates },
      }));
      notify('Profile updated');
    },
    [notify],
  );

  const addSubject = useCallback(
    (subject: Omit<Subject, 'id'>): Subject => {
      const created: Subject = { ...subject, id: makeId('subj') };
      setState((prev) => ({ ...prev, subjects: [...prev.subjects, created] }));
      notify(`Added subject "${created.name}"`);
      return created;
    },
    [notify],
  );

  const updateSubject = useCallback(
    (id: string, updates: Partial<Omit<Subject, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      }));
      notify('Subject updated');
    },
    [notify],
  );

  const deleteSubject = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        tasks: prev.tasks.filter((t) => t.subjectId !== id),
        sessions: prev.sessions.filter((s) => s.subjectId !== id),
        exams: prev.exams.filter((e) => e.subjectId !== id),
      }));
      notify('Subject and linked items removed', 'info');
    },
    [notify],
  );

  const getSubjectById = useCallback(
    (id: string) => state.subjects.find((s) => s.id === id),
    [state.subjects],
  );

  const addTask = useCallback(
    (task: Omit<StudyTask, 'id' | 'createdAt' | 'completed'>): StudyTask => {
      const created: StudyTask = {
        ...task,
        id: makeId('task'),
        completed: false,
        createdAt: getTodayString(),
      };
      setState((prev) => ({ ...prev, tasks: [created, ...prev.tasks] }));
      notify('Task added');
      return created;
    },
    [notify],
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<StudyTask, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      }));
      notify('Task updated');
    },
    [notify],
  );

  const toggleTaskComplete = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const nextCompleted = !t.completed;
        return {
          ...t,
          completed: nextCompleted,
          completedAt: nextCompleted ? getTodayString() : undefined,
        };
      }),
    }));
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
      notify('Task deleted', 'info');
    },
    [notify],
  );

  const addSession = useCallback(
    (session: Omit<StudySession, 'id'>): StudySession => {
      const created: StudySession = { ...session, id: makeId('sess') };
      setState((prev) => ({ ...prev, sessions: [...prev.sessions, created] }));
      notify('Study session scheduled');
      return created;
    },
    [notify],
  );

  const addSessionsBulk = useCallback(
    (sessions: Omit<StudySession, 'id'>[], replaceDates?: string[]) => {
      const created: StudySession[] = sessions.map((s) => ({ ...s, id: makeId('sess') }));
      setState((prev) => {
        const filtered =
          replaceDates && replaceDates.length > 0
            ? prev.sessions.filter((s) => !(s.generated && replaceDates.includes(s.date)))
            : prev.sessions;
        return { ...prev, sessions: [...filtered, ...created] };
      });
      notify(`Saved ${created.length} study sessions to timetable`);
    },
    [notify],
  );

  const updateSession = useCallback(
    (id: string, updates: Partial<Omit<StudySession, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      }));
      notify('Session updated');
    },
    [notify],
  );

  const toggleSessionComplete = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s)),
    }));
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== id),
      }));
      notify('Session deleted', 'info');
    },
    [notify],
  );

  const addExam = useCallback(
    (exam: Omit<Exam, 'id'>): Exam => {
      const created: Exam = { ...exam, id: makeId('exam') };
      setState((prev) => ({ ...prev, exams: [...prev.exams, created] }));
      notify('Exam added');
      return created;
    },
    [notify],
  );

  const updateExam = useCallback(
    (id: string, updates: Partial<Omit<Exam, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        exams: prev.exams.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      }));
      notify('Exam updated');
    },
    [notify],
  );

  const toggleExamComplete = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e)),
    }));
  }, []);

  const deleteExam = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        exams: prev.exams.filter((e) => e.id !== id),
      }));
      notify('Exam deleted', 'info');
    },
    [notify],
  );

  const resetAllData = useCallback(() => {
    const fresh = createSeedData();
    setState((prev) => ({ ...fresh, theme: prev.theme }));
    notify('Application data reset to sample defaults', 'info');
  }, [notify]);

  return (
    <StudyContext.Provider
      value={{
        state,
        toasts,
        dismissToast,
        notify,
        toggleTheme,
        setTheme,
        updateProfile,
        addSubject,
        updateSubject,
        deleteSubject,
        getSubjectById,
        addTask,
        updateTask,
        toggleTaskComplete,
        deleteTask,
        addSession,
        addSessionsBulk,
        updateSession,
        toggleSessionComplete,
        deleteSession,
        addExam,
        updateExam,
        toggleExamComplete,
        deleteExam,
        resetAllData,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
}

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within a StudyProvider');
  return ctx;
}
