/** Hourly question cadence utilities */

export function formatHourId(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  return `${y}${m}${d}${h}`;
}

export function questionIdForHour(date = new Date()): string {
  return `q_${formatHourId(date)}`;
}

/** End of the current UTC hour (when live reveal unlocks). */
export function getHourEndTimestamp(date = new Date()): number {
  const end = new Date(date);
  end.setUTCMinutes(0, 0, 0);
  end.setUTCHours(end.getUTCHours() + 1);
  return end.getTime();
}

export function msUntilHourEnd(date = new Date()): number {
  return Math.max(0, getHourEndTimestamp(date) - date.getTime());
}

export function isQuestionArchived(revealAt: number, now = Date.now()): boolean {
  return now >= revealAt;
}
