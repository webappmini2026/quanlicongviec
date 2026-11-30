const TZ = 'Asia/Ho_Chi_Minh';

export function getTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function formatDateVi(isoDate?: string): string {
  if (!isoDate) return '--/--/----';
  const clean = isoDate.slice(0, 10);
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function diffDaysFromToday(dueIso?: string): number | null {
  if (!dueIso) return null;
  const today = getTodayIso();
  const d1 = new Date(`${dueIso.slice(0, 10)}T00:00:00`);
  const d2 = new Date(`${today}T00:00:00`);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return null;
  return Math.round((d1.getTime() - d2.getTime()) / 86400000);
}

export function describeDeadline(dueIso?: string, isCompleted?: boolean): {
  label: string;
  tone: 'neutral' | 'soon' | 'overdue' | 'done';
} {
  if (isCompleted) {
    return {label: `Hoàn thành · ${formatDateVi(dueIso)}`, tone: 'done'};
  }
  const diff = diffDaysFromToday(dueIso);
  if (diff === null) return {label: 'Chưa đặt hạn', tone: 'neutral'};
  if (diff < 0) return {label: `Quá hạn ${Math.abs(diff)} ngày`, tone: 'overdue'};
  if (diff === 0) return {label: 'Hết hạn hôm nay', tone: 'soon'};
  if (diff === 1) return {label: 'Hết hạn ngày mai', tone: 'soon'};
  if (diff <= 3) return {label: `Còn ${diff} ngày`, tone: 'soon'};
  return {label: `Hạn ${formatDateVi(dueIso)}`, tone: 'neutral'};
}

export function getMonthGridDays(year: number, month: number): Array<{
  iso: string;
  day: number;
  inMonth: boolean;
}> {
  const firstDay = new Date(year, month - 1, 1);
  // Thứ Hai là ngày đầu tuần (0 = Mon ... 6 = Sun)
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const prevMonthDays = new Date(year, month - 1, 0).getDate();

  const cells: Array<{iso: string; day: number; inMonth: boolean}> = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevM = month === 1 ? 12 : month - 1;
    const prevY = month === 1 ? year - 1 : year;
    cells.push({
      iso: `${prevY}-${String(prevM).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      day: d,
      inMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      iso: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      day: d,
      inMonth: true,
    });
  }

  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    const nextM = month === 12 ? 1 : month + 1;
    const nextY = month === 12 ? year + 1 : year;
    cells.push({
      iso: `${nextY}-${String(nextM).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      day: d,
      inMonth: false,
    });
  }

  return cells;
}

export function getWeekDaysAround(anchorIso: string): Array<{
  iso: string;
  day: number;
  weekdayLabel: string;
}> {
  const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const anchor = new Date(`${anchorIso}T00:00:00`);
  const mondayOffset = (anchor.getDay() + 6) % 7;
  const monday = new Date(anchor.getTime() - mondayOffset * 86400000);
  const list = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(monday.getTime() + i * 86400000);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    list.push({
      iso: `${y}-${m}-${d}`,
      day: dt.getDate(),
      weekdayLabel: labels[i],
    });
  }
  return list;
}
