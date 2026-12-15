import type { CourseResult } from './types';

/**
 * Bobot huruf mutu untuk IPK. Sesuaikan dengan Katalog UT program studi Anda;
 * hanya perlu diubah di sini.
 */
export const GRADE_POINTS: Record<string, number> = {
  A: 4,
  'A-': 3.7,
  'B+': 3.3,
  B: 3,
  'B-': 2.7,
  'C+': 2.3,
  C: 2,
  'C-': 1.7,
  D: 1,
  E: 0,
};

export const GRADE_OPTIONS = Object.keys(GRADE_POINTS);

/** Bobot untuk proyeksi IPK berdasarkan target nilai tiap mata kuliah. */
export const TARGET_POINTS: Record<string, number> = { A: 4, B: 3, C: 2 };

export function summarize(courses: CourseResult[], targetSks: number) {
  const sum = (list: CourseResult[]) => list.reduce((s, c) => s + c.sks, 0);
  const passed = courses.filter((c) => c.status === 'passed');
  const ongoing = courses.filter((c) => c.status === 'ongoing');

  const passedSks = sum(passed);
  const ongoingSks = sum(ongoing);

  const graded = passed.filter((c) => c.grade_point !== null);
  const gradedSks = sum(graded);
  const points = graded.reduce((s, c) => s + c.sks * (c.grade_point ?? 0), 0);
  const gpa = gradedSks > 0 ? points / gradedSks : null;

  const projPoints = ongoing.reduce((s, c) => s + c.sks * (TARGET_POINTS[c.target_grade] ?? 0), 0);
  const projSks = gradedSks + ongoingSks;
  const projectedGpa = projSks > 0 ? (points + projPoints) / projSks : null;

  return {
    passedSks,
    ongoingSks,
    remainingSks: Math.max(0, targetSks - passedSks),
    remainingAfterOngoing: Math.max(0, targetSks - passedSks - ongoingSks),
    gpa,
    projectedGpa,
    ungradedPassed: passed.length - graded.length,
  };
}
