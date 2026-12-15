import type { TutonSession } from './types';

/** Syarat UT: nilai Tuton hanya dihitung jika capaian UAS minimal 30% benar. */
export const MIN_UAS_PERCENT = 30;

/**
 * Ambang huruf mutu PERKIRAAN (bukan angka resmi UT). Sesuaikan dengan Katalog UT
 * program studi Anda; hanya perlu diubah di sini.
 */
export const GRADE_THRESHOLDS = { A: 80, B: 65, C: 55, D: 40 } as const;

export const TUTON_WEIGHTS = { attendance: 0.2, discussion: 0.3, assignment: 0.5 } as const;
export const SESSION_COUNT = 8;
export const ASSIGNMENT_COUNT = 3;

export type Letter = 'A' | 'B' | 'C' | 'D' | 'E';
export type TargetLetter = 'A' | 'B' | 'C';

const clamp = (n: number) => (Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0);

export function tutonBreakdown(sessions: TutonSession[]) {
  const attended = sessions.filter((s) => s.attendance_done).length;
  const attendance = (attended / SESSION_COUNT) * 100;
  const discussion =
    sessions.reduce((sum, s) => sum + clamp(s.discussion_score), 0) / SESSION_COUNT;
  const assignment =
    sessions
      .filter((s) => s.has_assignment)
      .reduce((sum, s) => sum + clamp(s.assignment_score), 0) / ASSIGNMENT_COUNT;

  const total =
    attendance * TUTON_WEIGHTS.attendance +
    discussion * TUTON_WEIGHTS.discussion +
    assignment * TUTON_WEIGHTS.assignment;

  return { attendance, discussion, assignment, total, attended };
}

/** Bobot Tuton terhadap nilai akhir: 30%, atau 40% untuk mata kuliah berpraktik. */
export function tutonWeight(hasPracticum: boolean): number {
  return hasPracticum ? 0.4 : 0.3;
}

export function letterFor(score: number): Letter {
  if (score >= GRADE_THRESHOLDS.A) return 'A';
  if (score >= GRADE_THRESHOLDS.B) return 'B';
  if (score >= GRADE_THRESHOLDS.C) return 'C';
  if (score >= GRADE_THRESHOLDS.D) return 'D';
  return 'E';
}

/** Jumlah minimal soal benar agar UAS mencapai ambang 30%. */
export function minCorrectForThreshold(totalQuestions: number): number {
  return Math.ceil((totalQuestions * MIN_UAS_PERCENT) / 100 - 1e-9);
}

export function simulateFinal(tuton: number, weight: number, correct: number, totalQuestions: number) {
  const uasPercent = totalQuestions > 0 ? (correct / totalQuestions) * 100 : 0;
  const tutonCounted = uasPercent >= MIN_UAS_PERCENT;
  const blended = uasPercent * (1 - weight) + tuton * weight;
  // Jika nilai UAS lebih tinggi dari nilai Tuton, nilai UAS yang dipakai.
  const final = tutonCounted ? Math.max(uasPercent, blended) : uasPercent;
  return { uasPercent, tutonCounted, final, letter: letterFor(final) };
}

/** Soal benar minimal untuk mencapai huruf target; null jika mustahil dengan nilai Tuton saat ini. */
export function requiredCorrect(
  target: TargetLetter,
  tuton: number,
  weight: number,
  totalQuestions: number
): number | null {
  const targetScore = GRADE_THRESHOLDS[target];
  const viaBlend = (targetScore - tuton * weight) / (1 - weight);
  const needPercent = Math.max(MIN_UAS_PERCENT, Math.min(targetScore, viaBlend));
  const n = Math.max(0, Math.ceil((needPercent / 100) * totalQuestions - 1e-9));
  return n <= totalQuestions ? n : null;
}
