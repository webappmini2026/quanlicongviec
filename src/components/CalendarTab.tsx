import React, {useMemo, useState} from 'react';
import {ChevronLeft, ChevronRight, Plus} from 'lucide-react';
import type {TaskItem} from '../types';
import {
  diffDaysFromToday,
  formatDateVi,
  getMonthGridDays,
  getTodayIso,
  getWeekDaysAround,
} from '../utils/date';

interface Props {
  tasks: TaskItem[];
  onOpenTask: (t: TaskItem) => void;
  onAddTaskForDate: (isoDate: string) => void;
}

type DayCategory = 'normal' | 'soon' | 'overdue' | 'completed';

function classifyTask(t: TaskItem, today: string): DayCategory {
  if (t.trang_thai === 'Hoàn thành') return 'completed';
  if (t.ngay_het_han < today) return 'overdue';
  const diff = diffDaysFromToday(t.ngay_het_han);
  if (diff !== null && diff <= 3) return 'soon';
  return 'normal';
}

const DOT_COLOR: Record<DayCategory, string> = {
  normal: 'bg-blue-600',
  soon: 'bg-orange-500',
  overdue: 'bg-red-600',
  completed: 'bg-emerald-500',
};

export const CalendarTab: React.FC<Props> = ({tasks, onOpenTask, onAddTaskForDate}) => {
  const today = getTodayIso();
  const [selectedDate, setSelectedDate] = useState(today);
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [cursorYear, setCursorYear] = useState(Number(today.slice(0, 4)));
  const [cursorMonth, setCursorMonth] = useState(Number(today.slice(5, 7)));

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Array<{task: TaskItem; category: DayCategory}>>();
    for (const t of tasks) {
      if (!t.ngay_het_han) continue;
      const key = t.ngay_het_han.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push({task: t, category: classifyTask(t, today)});
    }
    return map;
  }, [tasks, today]);

  const monthCells = useMemo(
    () => getMonthGridDays(cursorYear, cursorMonth),
    [cursorYear, cursorMonth]
  );

  const weekDays = useMemo(() => getWeekDaysAround(selectedDate), [selectedDate]);

  const selectedDayTasks = tasksByDate.get(selectedDate) || [];

  const shiftMonth = (delta: number) => {
    let m = cursorMonth + delta;
    let y = cursorYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setCursorMonth(m);
    setCursorYear(y);
  };

  const shiftWeek = (deltaDays: number) => {
    const dt = new Date(`${selectedDate}T00:00:00`);
    dt.setDate(dt.getDate() + deltaDays);
    const nextIso = dt.toISOString().slice(0, 10);
    setSelectedDate(nextIso);
    setCursorYear(dt.getFullYear());
    setCursorMonth(dt.getMonth() + 1);
  };

  return (
    <div className="space-y-5 animate-page-enter">
      {/* Thanh điều khiển Lịch tháng / Lịch tuần */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors ${
              viewMode === 'month'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Lịch tháng
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors ${
              viewMode === 'week'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Lịch tuần
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => (viewMode === 'month' ? shiftMonth(-1) : shiftWeek(-7))}
            aria-label="Kỳ trước"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedDate(today);
              setCursorYear(Number(today.slice(0, 4)));
              setCursorMonth(Number(today.slice(5, 7)));
            }}
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold tabular-nums"
          >
            Tháng {cursorMonth}/{cursorYear}
          </button>
          <button
            type="button"
            onClick={() => (viewMode === 'month' ? shiftMonth(1) : shiftWeek(7))}
            aria-label="Kỳ sau"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Chú thích màu sắc */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
          Bình thường
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
          Sắp hết hạn
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
          Quá hạn
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          Hoàn thành
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
          {viewMode === 'month' ? (
            <>
              <div className="grid grid-cols-7 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2">
                {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((cell) => {
                  const entries = tasksByDate.get(cell.iso) || [];
                  const isSelected = cell.iso === selectedDate;
                  const isToday = cell.iso === today;
                  const uniqueCats = Array.from(new Set(entries.map((e) => e.category)));

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedDate(cell.iso)}
                      className={`min-h-[48px] sm:min-h-[58px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors ${
                        isSelected
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : isToday
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800'
                            : cell.inMonth
                              ? 'text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                              : 'text-slate-300 dark:text-slate-600'
                      }`}
                    >
                      <span className="text-sm tabular-nums">{cell.day}</span>
                      {uniqueCats.length > 0 && (
                        <span className="flex items-center gap-1">
                          {uniqueCats.slice(0, 3).map((cat) => (
                            <span
                              key={cat}
                              className={`w-1.5 h-1.5 rounded-full ${
                                isSelected ? 'bg-white' : DOT_COLOR[cat]
                              }`}
                            />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-7 gap-1.5">
              {weekDays.map((wd) => {
                const entries = tasksByDate.get(wd.iso) || [];
                const isSelected = wd.iso === selectedDate;
                const isToday = wd.iso === today;
                return (
                  <button
                    key={wd.iso}
                    type="button"
                    onClick={() => setSelectedDate(wd.iso)}
                    className={`min-h-[84px] py-3 px-1 rounded-2xl flex flex-col items-center justify-between transition-colors border ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : isToday
                          ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                          : 'bg-slate-50 dark:bg-slate-800/50 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span className="text-xs opacity-80">{wd.weekdayLabel}</span>
                    <span className="text-lg font-bold tabular-nums">{wd.day}</span>
                    <span className="text-[11px] tabular-nums opacity-85">
                      {entries.length > 0 ? `${entries.length} việc` : '-'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Công việc trong ngày được chọn */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                Ngày {formatDateVi(selectedDate)}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedDayTasks.length} công việc đến hạn
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAddTaskForDate(selectedDate)}
              className="min-h-[44px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Thêm cho ngày này
            </button>
          </div>

          {selectedDayTasks.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Không có công việc nào hết hạn vào ngày {formatDateVi(selectedDate)}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedDayTasks.map(({task, category}) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onOpenTask(task)}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors flex items-start gap-3"
                >
                  <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${DOT_COLOR[category]}`} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {task.ten_cong_viec}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <span>{task.nhom_ten}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.trang_thai}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{task.tien_do}%</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
