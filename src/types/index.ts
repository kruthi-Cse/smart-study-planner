export type Priority = 'High' | 'Medium' | 'Low';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ThemeMode = 'light' | 'dark';

export interface StudentProfile {
  name: string;
  email: string;
  college: string;
  course: string;
  semester: string;
  dailyGoalHours: number;
  avatarUrl: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  instructor?: string;
  color: string;
  priority: Priority;
  targetHoursPerWeek: number;
}

export interface StudyTask {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  deadline: string; // YYYY-MM-DD
  priority: Priority;
  completed: boolean;
  completedAt?: string; // ISO string
  estimatedMinutes?: number;
  createdAt: string;
}

export interface StudySession {
  id: string;
  subjectId: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  completed?: boolean;
  notes?: string;
  generated?: boolean;
}

export interface Exam {
  id: string;
  subjectId: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  location?: string;
  description: string;
  completed?: boolean;
}

export interface GeneratorSubjectInput {
  subjectId: string;
  selected: boolean;
  difficulty: Difficulty;
  priority: Priority;
  examDate: string; // YYYY-MM-DD or ''
}

export interface GeneratedBlock {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  durationMinutes: number;
  type: 'study' | 'break';
  subjectId?: string;
  subjectName: string;
  color: string;
  title: string;
  reason?: string;
}

export interface StudyState {
  profile: StudentProfile;
  theme: ThemeMode;
  subjects: Subject[];
  tasks: StudyTask[];
  sessions: StudySession[];
  exams: Exam[];
}
