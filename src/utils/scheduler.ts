import {
  Difficulty,
  GeneratedBlock,
  GeneratorSubjectInput,
  Priority,
  StudySession,
  Subject,
} from '../types';
import { addDays, daysBetween, getTodayString, minutesToTime, timeToMinutes } from './dateUtils';

export interface GeneratorConfig {
  startDate: string; // YYYY-MM-DD
  numDays: number; // 1..14
  dailyHours: number; // 1..12
  dayStartTime: string; // HH:MM
  sessionLengthMinutes: number; // 30 | 45 | 50 | 60 | 90
  breakLengthMinutes: number; // 10 | 15 | 20 | 30
  subjectConfigs: GeneratorSubjectInput[];
  subjects: Subject[];
}

const PRIORITY_WEIGHT: Record<Priority, number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

const DIFFICULTY_WEIGHT: Record<Difficulty, number> = {
  Hard: 1.5,
  Medium: 1.15,
  Easy: 0.85,
};

export interface SubjectWeightInfo {
  subject: Subject;
  config: GeneratorSubjectInput;
  weight: number;
  daysUntilExam: number | null;
  reason: string;
}

export function calculateSubjectWeight(
  config: GeneratorSubjectInput,
  referenceDate: string,
): { weight: number; daysUntilExam: number | null; reason: string } {
  const priorityScore = PRIORITY_WEIGHT[config.priority];
  const difficultyScore = DIFFICULTY_WEIGHT[config.difficulty];
  let urgencyBoost = 1;
  let daysUntilExam: number | null = null;
  const reasons: string[] = [];

  reasons.push(`${config.priority} priority`);
  reasons.push(`${config.difficulty.toLowerCase()} difficulty`);

  if (config.examDate) {
    const days = daysBetween(referenceDate, config.examDate);
    daysUntilExam = days;
    if (days >= 0 && days <= 3) {
      urgencyBoost = 2.1;
      reasons.push(days === 0 ? 'exam today' : `exam in ${days}d`);
    } else if (days > 3 && days <= 7) {
      urgencyBoost = 1.65;
      reasons.push(`exam in ${days}d`);
    } else if (days > 7 && days <= 14) {
      urgencyBoost = 1.3;
      reasons.push(`exam in ${days}d`);
    } else if (days > 14) {
      urgencyBoost = 1.05;
    } else {
      urgencyBoost = 0.6;
    }
  }

  return {
    weight: priorityScore * difficultyScore * urgencyBoost,
    daysUntilExam,
    reason: reasons.join(' · '),
  };
}

/**
 * Generates an intelligent, balanced rule-based study schedule.
 * Distributes daily study slots proportional to priority, difficulty, and exam urgency,
 * interleaving subjects to avoid fatigue and inserting structured breaks between sessions.
 */
export function generateSmartSchedule(config: GeneratorConfig): {
  blocks: GeneratedBlock[];
  summary: {
    totalStudyMinutes: number;
    totalBreakMinutes: number;
    sessionCount: number;
    subjectMinutes: Record<string, number>;
  };
} {
  const startDate = config.startDate || getTodayString();
  const numDays = Math.max(1, Math.min(14, Math.floor(config.numDays)));
  const totalDailyMinutes = Math.max(30, Math.round(config.dailyHours * 60));
  const baseSession = Math.max(25, Math.min(120, config.sessionLengthMinutes));
  const breakLen = Math.max(0, Math.min(45, config.breakLengthMinutes));

  const subjectMap = new Map(config.subjects.map((s) => [s.id, s]));
  const activeConfigs = config.subjectConfigs.filter(
    (c) => c.selected && subjectMap.has(c.subjectId),
  );

  if (activeConfigs.length === 0) {
    return {
      blocks: [],
      summary: { totalStudyMinutes: 0, totalBreakMinutes: 0, sessionCount: 0, subjectMinutes: {} },
    };
  }

  const blocks: GeneratedBlock[] = [];
  const subjectMinutes: Record<string, number> = {};
  const cumulativeMinutes: Record<string, number> = {};
  activeConfigs.forEach((c) => {
    subjectMinutes[c.subjectId] = 0;
    cumulativeMinutes[c.subjectId] = 0;
  });

  let totalStudyMinutes = 0;
  let totalBreakMinutes = 0;
  let sessionCount = 0;

  const focusLabels = [
    'Core concepts',
    'Practice problems',
    'Active recall',
    'Past paper review',
    'Summary notes',
    'Deep dive',
  ];

  for (let d = 0; d < numDays; d++) {
    const date = addDays(startDate, d);
    // Re-evaluate exam urgency for each day (skip subjects whose exam already passed yesterday)
    const eligible = activeConfigs
      .map((c) => {
        const subject = subjectMap.get(c.subjectId)!;
        const { weight, daysUntilExam, reason } = calculateSubjectWeight(c, date);
        return { subject, config: c, weight, daysUntilExam, reason };
      })
      .filter((item) => item.daysUntilExam === null || item.daysUntilExam >= 0);

    const pool = eligible.length > 0
      ? eligible
      : activeConfigs.map((c) => {
          const subject = subjectMap.get(c.subjectId)!;
          const { weight, daysUntilExam, reason } = calculateSubjectWeight(c, date);
          return { subject, config: c, weight, daysUntilExam, reason };
        });

    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    // Target share across all days up to day d+1 helps smooth rounding fairly
    let remainingStudy = totalDailyMinutes;
    let cursorMinutes = timeToMinutes(config.dayStartTime || '09:00');
    let lastSubjectId: string | null = null;
    let daySessionIndex = 0;

    while (remainingStudy >= 20 && cursorMinutes < 23 * 60 + 30) {
      const slotMinutes =
        remainingStudy < baseSession + 20 ? remainingStudy : Math.min(baseSession, remainingStudy);

      // Weighted deficit selection: pick the subject furthest behind its ideal cumulative share
      // while applying a gentle penalty to avoid back-to-back identical subjects when alternatives exist.
      const totalPlannedSoFar =
        Object.values(cumulativeMinutes).reduce((a, b) => a + b, 0) + slotMinutes;

      let best = pool[0];
      let bestScore = -Infinity;

      for (const candidate of pool) {
        const idealShare = (candidate.weight / totalWeight) * totalPlannedSoFar;
        const actual = cumulativeMinutes[candidate.subject.id] || 0;
        let deficit = idealShare - actual;
        if (pool.length > 1 && candidate.subject.id === lastSubjectId) {
          deficit -= baseSession * 0.85;
        }
        if (deficit > bestScore) {
          bestScore = deficit;
          best = candidate;
        }
      }

      const startTime = minutesToTime(cursorMinutes);
      const endTime = minutesToTime(cursorMinutes + slotMinutes);
      const focusLabel =
        best.daysUntilExam !== null && best.daysUntilExam <= 2
          ? 'Exam revision'
          : focusLabels[(sessionCount + daySessionIndex) % focusLabels.length];

      blocks.push({
        id: `gen-study-${date}-${daySessionIndex}-${best.subject.id}`,
        date,
        startTime,
        endTime,
        durationMinutes: slotMinutes,
        type: 'study',
        subjectId: best.subject.id,
        subjectName: best.subject.name,
        color: best.subject.color,
        title: `${best.subject.name}: ${focusLabel}`,
        reason: best.reason,
      });

      cumulativeMinutes[best.subject.id] = (cumulativeMinutes[best.subject.id] || 0) + slotMinutes;
      subjectMinutes[best.subject.id] = (subjectMinutes[best.subject.id] || 0) + slotMinutes;
      totalStudyMinutes += slotMinutes;
      remainingStudy -= slotMinutes;
      cursorMinutes += slotMinutes;
      lastSubjectId = best.subject.id;
      sessionCount += 1;
      daySessionIndex += 1;

      if (remainingStudy >= 20 && breakLen > 0 && cursorMinutes + breakLen < 23 * 60 + 30) {
        const isLongBreak = daySessionIndex % 3 === 0;
        const actualBreak = isLongBreak ? Math.min(30, breakLen + 10) : breakLen;
        blocks.push({
          id: `gen-break-${date}-${daySessionIndex}`,
          date,
          startTime: minutesToTime(cursorMinutes),
          endTime: minutesToTime(cursorMinutes + actualBreak),
          durationMinutes: actualBreak,
          type: 'break',
          subjectName: isLongBreak ? 'Long Break' : 'Short Break',
          color: '#64748B',
          title: isLongBreak ? 'Recharge & stretch break' : 'Quick break',
        });
        totalBreakMinutes += actualBreak;
        cursorMinutes += actualBreak;
      }
    }
  }

  return {
    blocks,
    summary: {
      totalStudyMinutes,
      totalBreakMinutes,
      sessionCount,
      subjectMinutes,
    },
  };
}

export function convertGeneratedBlocksToSessions(blocks: GeneratedBlock[]): StudySession[] {
  return blocks
    .filter((b) => b.type === 'study' && b.subjectId)
    .map((b) => ({
      id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      subjectId: b.subjectId!,
      title: b.title,
      date: b.date,
      startTime: b.startTime,
      endTime: b.endTime,
      completed: false,
      notes: b.reason ? `Auto-scheduled (${b.reason})` : 'Auto-scheduled session',
      generated: true,
    }));
}
