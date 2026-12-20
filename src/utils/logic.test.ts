import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  daysBetween,
  getExamCountdownLabel,
  getSessionDurationMinutes,
  isTaskOverdue,
  sessionsOverlap,
} from './dateUtils';
import { calculateSubjectWeight, generateSmartSchedule } from './scheduler';
import {
  computeConsistencyWindow,
  computeDailyGoalProgress,
  computeSubjectDistribution,
  computeTaskStats,
} from './analytics';
import { StudySession, StudyTask, Subject } from '../types';
import { createSeedData } from '../data/seedData';

const sampleSubjects: Subject[] = [
  { id: 's1', name: 'Algorithms', code: 'CS301', color: '#4F46E5', priority: 'High', targetHoursPerWeek: 6 },
  { id: 's2', name: 'History', code: 'HS101', color: '#059669', priority: 'Low', targetHoursPerWeek: 2 },
];

test('date utils calculate day differences, countdowns, and overdue status accurately', () => {
  assert.equal(addDays('2026-12-20', 5), '2026-12-25');
  assert.equal(daysBetween('2026-12-20', '2026-12-24'), 4);
  assert.equal(isTaskOverdue('2026-12-19', false, '2026-12-20'), true);
  assert.equal(isTaskOverdue('2026-12-19', true, '2026-12-20'), false);
  assert.equal(isTaskOverdue('2026-12-20', false, '2026-12-20'), false);

  const soon = getExamCountdownLabel('2026-12-21', '2026-12-20');
  assert.equal(soon.label, 'Tomorrow');
  assert.equal(soon.urgency, 'critical');

  const passed = getExamCountdownLabel('2026-12-18', '2026-12-20');
  assert.equal(passed.urgency, 'overdue');
});

test('session duration and overlap detection behave accurately', () => {
  assert.equal(getSessionDurationMinutes('09:00', '10:30'), 90);
  assert.equal(getSessionDurationMinutes('11:00', '10:00'), 0);
  assert.equal(sessionsOverlap('09:00', '10:30', '10:00', '11:00'), true);
  assert.equal(sessionsOverlap('09:00', '10:30', '10:30', '12:00'), false);
});

test('scheduler prioritizes higher priority, difficulty, and urgent exams and inserts breaks', () => {
  const highUrgent = calculateSubjectWeight(
    { subjectId: 's1', selected: true, priority: 'High', difficulty: 'Hard', examDate: '2026-12-22' },
    '2026-12-20',
  );
  const lowRelaxed = calculateSubjectWeight(
    { subjectId: 's2', selected: true, priority: 'Low', difficulty: 'Easy', examDate: '2027-01-20' },
    '2026-12-20',
  );
  assert.ok(highUrgent.weight > lowRelaxed.weight * 3);

  const result = generateSmartSchedule({
    startDate: '2026-12-20',
    numDays: 2,
    dailyHours: 4,
    dayStartTime: '09:00',
    sessionLengthMinutes: 60,
    breakLengthMinutes: 15,
    subjects: sampleSubjects,
    subjectConfigs: [
      { subjectId: 's1', selected: true, priority: 'High', difficulty: 'Hard', examDate: '2026-12-22' },
      { subjectId: 's2', selected: true, priority: 'Low', difficulty: 'Easy', examDate: '2027-01-10' },
    ],
  });

  const studyBlocks = result.blocks.filter((b) => b.type === 'study');
  const breakBlocks = result.blocks.filter((b) => b.type === 'break');
  assert.equal(result.summary.totalStudyMinutes, 480); // 2 days * 4 hours
  assert.ok(studyBlocks.length >= 6);
  assert.ok(breakBlocks.length >= 4);
  assert.ok(result.summary.subjectMinutes.s1 > result.summary.subjectMinutes.s2);
});

test('analytics helpers compute progress, distribution, task stats, and streaks', () => {
  const sessions: StudySession[] = [
    { id: '1', subjectId: 's1', title: 'A', date: '2026-12-20', startTime: '09:00', endTime: '11:00', completed: true },
    { id: '2', subjectId: 's2', title: 'B', date: '2026-12-19', startTime: '10:00', endTime: '11:30', completed: true },
  ];
  const progress = computeDailyGoalProgress(sessions, 4, '2026-12-20');
  assert.equal(progress.scheduledHours, 2);
  assert.equal(progress.completedHours, 2);
  assert.equal(progress.percentage, 50);

  const dist = computeSubjectDistribution(sessions, sampleSubjects);
  assert.equal(dist[0].subjectId, 's1');
  assert.equal(dist[0].hours, 2);

  const streak = computeConsistencyWindow(sessions, 7, '2026-12-20');
  assert.equal(streak.currentStreak, 2);
  assert.equal(streak.activeDays, 2);

  const tasks: StudyTask[] = [
    { id: 't1', title: 'A', description: '', subjectId: 's1', deadline: '2026-12-18', priority: 'High', completed: false, createdAt: '2026-12-10' },
    { id: 't2', title: 'B', description: '', subjectId: 's2', deadline: '2026-12-25', priority: 'Low', completed: true, createdAt: '2026-12-10' },
  ];
  const stats = computeTaskStats(tasks, '2026-12-20');
  assert.equal(stats.total, 2);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.completionRate, 50);
});

test('seed data contains zero overlapping study sessions on the same date', () => {
  const seed = createSeedData();
  const byDate = new Map<string, StudySession[]>();
  for (const s of seed.sessions) {
    const list = byDate.get(s.date) || [];
    list.push(s);
    byDate.set(s.date, list);
  }
  for (const [date, list] of byDate.entries()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        assert.equal(
          sessionsOverlap(list[i].startTime, list[i].endTime, list[j].startTime, list[j].endTime),
          false,
          `Unexpected overlap on ${date}: ${list[i].title} and ${list[j].title}`,
        );
      }
    }
  }
});
