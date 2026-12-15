import { addDays, daysUntil } from './date';

/** Selesai membaca H-14 sebelum UAS, menyisakan dua minggu untuk mengulang. */
export const REVIEW_BUFFER_DAYS = 14;

export function defaultTargetDate(uasStart: string | null | undefined): string | null {
  return uasStart ? addDays(uasStart, -REVIEW_BUFFER_DAYS) : null;
}

export type Pace = {
  remaining: number;
  percent: number;
  daysLeft: number | null;
  perDay: number | null;
  overdue: boolean;
  done: boolean;
};

export function computePace(totalPages: number, pagesRead: number, targetDate: string | null): Pace {
  const total = Math.max(0, totalPages);
  const read = Math.min(Math.max(0, pagesRead), total);
  const remaining = total - read;
  const percent = total > 0 ? Math.round((read / total) * 100) : 0;
  const daysLeft = daysUntil(targetDate);

  if (remaining === 0) {
    return { remaining, percent, daysLeft, perDay: 0, overdue: false, done: true };
  }
  if (daysLeft === null) {
    return { remaining, percent, daysLeft, perDay: null, overdue: false, done: false };
  }
  const overdue = daysLeft < 0;
  const perDay = Math.ceil(remaining / Math.max(1, daysLeft));
  return { remaining, percent, daysLeft, perDay, overdue, done: false };
}
