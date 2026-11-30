import React, {useState} from 'react';

export interface DonutSlice {
  label: string;
  count: number;
  color: string;
}

export const StatusDonutChart: React.FC<{
  slices: DonutSlice[];
  total: number;
  centerLabel?: string;
}> = ({slices, total, centerLabel = 'Tổng việc'}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const size = 176;
  const stroke = 22;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const nonZeroSum = slices.reduce((acc, s) => acc + s.count, 0);
  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{width: size, height: size}}>
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-slate-100 dark:text-slate-800"
          />
          {nonZeroSum > 0 &&
            slices.map((slice, idx) => {
              if (slice.count <= 0) return null;
              const ratio = slice.count / nonZeroSum;
              const dash = ratio * circumference;
              const offset = -cumulative * circumference;
              cumulative += ratio;
              const isSelected = activeIdx === idx;
              return (
                <circle
                  key={slice.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={isSelected ? stroke + 4 : stroke}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="butt"
                  className="transition-all duration-200 cursor-pointer"
                  onClick={() => setActiveIdx(isSelected ? null : idx)}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseLeave={() => setActiveIdx(null)}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {activeIdx !== null && slices[activeIdx] ? slices[activeIdx].count : total}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-full">
            {activeIdx !== null && slices[activeIdx] ? slices[activeIdx].label : centerLabel}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2.5">
        {slices.map((slice, idx) => {
          const pct = nonZeroSum > 0 ? Math.round((slice.count / nonZeroSum) * 100) : 0;
          return (
            <button
              key={slice.label}
              type="button"
              onClick={() => setActiveIdx(activeIdx === idx ? null : idx)}
              className={`w-full flex items-center justify-between py-2 px-3 rounded-xl text-left transition-colors min-h-[44px] ${
                activeIdx === idx
                  ? 'bg-slate-100 dark:bg-slate-800'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{backgroundColor: slice.color}}
                />
                {slice.label}
              </span>
              <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                {slice.count}{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  ({pct}%)
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export interface BarSeriesItem {
  label: string;
  total: number;
  completed: number;
}

export const BarComparisonChart: React.FC<{
  items: BarSeriesItem[];
  emptyText?: string;
}> = ({items, emptyText = 'Chưa có dữ liệu thống kê.'}) => {
  const [selected, setSelected] = useState<number | null>(null);
  const maxVal = Math.max(1, ...items.map((i) => i.total));

  if (items.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-200 dark:bg-blue-900/80" />
            Tổng công việc
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
            Đã hoàn thành
          </span>
        </div>
        {selected !== null && items[selected] && (
          <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
            {items[selected].label}: {items[selected].completed}/{items[selected].total} xong
          </span>
        )}
      </div>

      <div className="grid gap-2 items-end h-44 pt-4" style={{gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`}}>
        {items.map((item, idx) => {
          const totalHeight = Math.round((item.total / maxVal) * 100);
          const doneHeight = Math.round((item.completed / maxVal) * 100);
          const isActive = selected === idx;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setSelected(isActive ? null : idx)}
              className="group flex flex-col items-center justify-end h-full focus-visible:outline-none"
            >
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums mb-1">
                {item.total > 0 ? item.total : ''}
              </span>
              <div className="w-full max-w-[28px] h-28 bg-slate-100 dark:bg-slate-800/70 rounded-t-lg relative overflow-hidden flex items-end">
                <div
                  className="w-full bg-blue-200 dark:bg-blue-900/70 rounded-t-lg transition-all duration-200"
                  style={{height: `${totalHeight}%`}}
                />
                <div
                  className="absolute bottom-0 left-0 right-0 bg-blue-600 dark:bg-blue-500 rounded-t-lg transition-all duration-200"
                  style={{height: `${doneHeight}%`}}
                />
              </div>
              <span
                className={`mt-2 text-[11px] truncate max-w-full tabular-nums ${
                  isActive
                    ? 'font-bold text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
