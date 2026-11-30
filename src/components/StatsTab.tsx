import React, {useState} from 'react';
import {Download, FileSpreadsheet, FileText} from 'lucide-react';
import type {StatisticsData, TaskItem} from '../types';
import {exportTasksToExcel, exportTasksToPdf} from '../utils/export';
import {BarComparisonChart, StatusDonutChart} from './Charts';

interface Props {
  stats: StatisticsData | null;
  tasks: TaskItem[];
}

export const StatsTab: React.FC<Props> = ({stats, tasks}) => {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');
  const [exportMessage, setExportMessage] = useState('');

  const data: StatisticsData = stats || {
    tong_quan: {tong_so: 0, hoan_thanh: 0, qua_han: 0, ty_le_hoan_thanh: 0},
    theo_trang_thai: [
      {label: 'Chưa thực hiện', count: 0, color: '#EAB308'},
      {label: 'Đang thực hiện', count: 0, color: '#F97316'},
      {label: 'Hoàn thành', count: 0, color: '#10B981'},
      {label: 'Quá hạn', count: 0, color: '#EF4444'},
    ],
    theo_nhom: [],
    theo_ngay: [],
    theo_tuan: [],
    theo_thang: [],
  };

  const activeTimeSeries =
    period === 'day'
      ? data.theo_ngay
      : period === 'week'
        ? data.theo_tuan
        : data.theo_thang;

  const groupBars = data.theo_nhom.map((g) => ({
    label: g.nhom.replace('Công việc ', ''),
    total: g.total,
    completed: g.completed,
  }));

  const handleExportExcel = () => {
    exportTasksToExcel(tasks, stats);
    setExportMessage('Đã tải xuống tệp báo cáo Excel (.xlsx).');
    setTimeout(() => setExportMessage(''), 3500);
  };

  const handleExportPdf = () => {
    exportTasksToPdf(tasks, stats);
    setExportMessage('Đã tải xuống tệp báo cáo PDF (.pdf).');
    setTimeout(() => setExportMessage(''), 3500);
  };

  return (
    <div className="space-y-5 animate-page-enter">
      {/* Thanh xuất báo cáo */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Download className="w-4 h-4 text-blue-600" />
            Xuất báo cáo tổng hợp
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {exportMessage || 'Xuất toàn bộ danh sách công việc và chỉ số hoàn thành ra Excel hoặc PDF.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex-1 sm:flex-initial min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Xuất Excel
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="flex-1 sm:flex-initial min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Xuất PDF
          </button>
        </div>
      </section>

      {/* KPI tóm tắt */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tổng công việc</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {data.tong_quan.tong_so}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Đã hoàn thành</div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {data.tong_quan.hoan_thanh}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Quá hạn</div>
          <div className="text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums mt-1">
            {data.tong_quan.qua_han}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tỷ lệ hoàn thành</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums mt-1">
            {data.tong_quan.ty_le_hoan_thanh}%
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Biểu đồ cột theo ngày / tuần / tháng */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Thống kê theo thời gian
            </h3>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(
                [
                  {id: 'day', label: 'Ngày'},
                  {id: 'week', label: 'Tuần'},
                  {id: 'month', label: 'Tháng'},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPeriod(tab.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                    period === tab.id
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <BarComparisonChart items={activeTimeSeries} />
        </section>

        {/* Biểu đồ tròn theo trạng thái */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Phân bổ theo trạng thái
          </h3>
          <StatusDonutChart
            slices={data.theo_trang_thai}
            total={data.tong_quan.tong_so}
          />
        </section>
      </div>

      {/* Biểu đồ cột theo nhóm công việc */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Thống kê theo nhóm công việc
        </h3>
        <BarComparisonChart items={groupBars} />
      </section>
    </div>
  );
};
