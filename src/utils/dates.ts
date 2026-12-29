/** Utilitaires de dates locales (YYYY-MM-DD), indépendants du fuseau UTC. */

export function toDayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDayKey(dayKey: string): Date {
  const [year, month, day] = dayKey.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function startOfMonth(date: Date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function monthLabel(date: Date = new Date()): string {
  return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

export function shortDayLabel(dayKey: string): string {
  return parseDayKey(dayKey).toLocaleDateString('fr-FR', { weekday: 'short' });
}

export function formatDay(dayKey: string): string {
  return parseDayKey(dayKey).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  });
}

/** Les 7 derniers jours, du plus ancien au plus récent. */
export function lastNDays(count: number, from: Date = new Date()): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    days.push(toDayKey(addDays(from, -i)));
  }
  return days;
}

export function currentYearMonth(date: Date = new Date()): { year: number; month: number } {
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}
