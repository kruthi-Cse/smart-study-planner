import { StudySession, StudyTask, Subject } from '../types';
import {
  addDays,
  formatShortDate,
  formatWeekdayShort,
  getSessionDurationMinutes,
  getTodayString,
  getWeekDates,
  isTaskOverdue,
} from './dateUtils';

export interface DailyHoursPoint {
  date: string;
  day: string;
  label: string;
  hours: number;
  completedHours: number;
  sessions: number;
}

export interface SubjectDistributionPoint {
  subjectId: string;
  name: string;
  code: string;
  color: string;
  hours: number;
  sessions: number;
  percentage: number;
}

export interface ConsistencyDay {
  date: string;
  shortLabel: string;
  hours: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function computeTotalStudyHours(sessions: StudySession[]): number {
  const totalMinutes = sessions.reduce(
    (sum, s) => sum + getSessionDurationMinutes(s.startTime, s.endTime),
    0,
  );
  return Math.round((totalMinutes / 60) * 10) / 10;
}

export function computeDailyGoalProgress(
  sessions: StudySession[],
  dailyGoalHours: number,
  dateStr: string = getTodayString(),
): {
  scheduledHours: number;
  completedHours: number;
  goalHours: number;
  percentage: number;
  completedPercentage: number;
} {
  const todaySessions = sessions.filter((s) => s.date === dateStr);
  const scheduledMins = todaySessions.reduce(
    (sum, s) => sum + getSessionDurationMinutes(s.startTime, s.endTime),
    0,
  );
  const completedMins = todaySessions
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + getSessionDurationMinutes(s.startTime, s.endTime), 0);

  const safeGoal = Math.max(0.5, dailyGoalHours);
  const scheduledHours = Math.round((scheduledMins / 60) * 10) / 10;
  const completedHours = Math.round((completedMins / 60) * 10) / 10;
  const percentage = Math.min(100, Math.round((scheduledHours / safeGoal) * 100));
  const completedPercentage = Math.min(100, Math.round((completedHours / safeGoal) * 100));

  return { scheduledHours, completedHours, goalHours: safeGoal, percentage, completedPercentage };
}

export function computeWeeklyStudySeries(
  sessions: StudySession[],
  anchorDate: string = getTodayString(),
): DailyHoursPoint[] {
  const weekDates = getWeekDates(anchorDate);
  return weekDates.map((date) => {
    const daySessions = sessions.filter((s) => s.date === date);
    const totalMins = daySessions.reduce(
      (sum, s) => sum + getSessionDurationMinutes(s.startTime, s.endTime),
      0,
    );
    const completedMins = daySessions
      .filter((s) => s.completed)
      .reduce((sum, s) => sum + getSessionDurationMinutes(s.startTime, s.endTime), 0);

    return {
      date,
      day: formatWeekdayShort(date),
      label: formatShortDate(date),
      hours: Math.round((totalMins / 60) * 10) / 10,
      completedHours: Math.round((completedMins / 60) * 10) / 10,
      sessions: daySessions.length,
    };
  });
}

export function computeSubjectDistribution(
  sessions: StudySession[],
  subjects: Subject[],
): SubjectDistributionPoint[] {
  const totalMinutes = sessions.reduce(
    (sum, s) => sum + getSessionDurationMinutes(s.startTime, s.endTime),
    0,
  );

  return subjects
    .map((subject) => {
      const subSessions = sessions.filter((s) => s.subjectId === subject.id);
      const mins = subSessions.reduce(
        (sum, s) => sum + getSessionDurationMinutes(s.startTime, s.endTime),
        0,
      );
      return {
        subjectId: subject.id,
        name: subject.name,
        code: subject.code,
        color: subject.color,
        hours: Math.round((mins / 60) * 10) / 10,
        sessions: subSessions.length,
        percentage: totalMinutes > 0 ? Math.round((mins / totalMinutes) * 100) : 0,
      };
    })
    .filter((row) => row.hours > 0 || row.sessions > 0)
    .sort((a, b) => b.hours - a.hours);
}

export function computeTaskStats(
  tasks: StudyTask[],
  todayStr: string = getTodayString(),
): {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  completionRate: number;
  byPriority: { name: string; completed: number; pending: number }[];
} {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = tasks.filter((t) => !t.completed).length;
  const overdue = tasks.filter((t) => isTaskOverdue(t.deadline, t.completed, todayStr)).length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const priorities: Array<'High' | 'Medium' | 'Low'> = ['High', 'Medium', 'Low'];
  const byPriority = priorities.map((p) => ({
    name: p,
    completed: tasks.filter((t) => t.priority === p && t.completed).length,
    pending: tasks.filter((t) => t.priority === p && !t.completed).length,
  }));

  return { total, completed, pending, overdue, completionRate, byPriority };
}

export function computeConsistencyWindow(
  sessions: StudySession[],
  days: number = 28,
  endDate: string = getTodayString(),
): {
  grid: ConsistencyDay[];
  activeDays: number;
  currentStreak: number;
} {
  const startDate = addDays(endDate, -(days - 1));
  const hoursByDate = new Map<string, number>();

  for (const s of sessions) {
    const h = getSessionDurationMinutes(s.startTime, s.endTime) / 60;
    hoursByDate.set(s.date, (hoursByDate.get(s.date) || 0) + h);
  }

  const grid: ConsistencyDay[] = [];
  let activeDays = 0;

  for (let i = 0; i < days; i++) {
    const date = addDays(startDate, i);
    const hours = Math.round((hoursByDate.get(date) || 0) * 10) / 10;
    if (hours > 0) activeDays += 1;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (hours >= 4) level = 4;
    else if (hours >= 2.5) level = 3;
    else if (hours >= 1.2) level = 2;
    else if (hours > 0) level = 1;

    grid.push({
      date,
      shortLabel: formatShortDate(date),
      hours,
      level,
    });
  }

  // Current streak counting backwards from endDate (allow today to be 0 if yesterday has study)
  let currentStreak = 0;
  let cursor = endDate;
  if ((hoursByDate.get(cursor) || 0) <= 0) {
    cursor = addDays(endDate, -1);
  }
  while (true) {
    const h = hoursByDate.get(cursor) || 0;
    if (h > 0) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  return { grid, activeDays, currentStreak };
}
