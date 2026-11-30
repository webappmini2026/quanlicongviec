import React from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  Plus,
} from 'lucide-react';
import type {DashboardSummary, ReminderItem, TaskItem} from '../types';
import {describeDeadline} from '../utils/date';
import {StatusDonutChart} from './Charts';

interface Props {
  dashboard: DashboardSummary | null;
  reminders: ReminderItem[];
  loading: boolean;
  onAddTask: () => void;
  onOpenTask: (task: TaskItem) => void;
  onQuickComplete: (task: TaskItem) => void;
  onGoToTasks: (filterPreset?: {trang_thai?: string; qua_han_only?: boolean}) => void;
}

export const DashboardTab: React.FC<Props> = ({
  dashboard,
  reminders,
  loading,
  onAddTask,
  onOpenTask,
  onQuickComplete,
  onGoToTasks,
}) => {
  const data: DashboardSummary = dashboard || {
    tong_so: 0,
    chua_thuc_hien: 0,
    dang_thuc_hien: 0,
    hoan_thanh: 0,
    tam_dung: 0,
    qua_han: 0,
    sap_den_han: 0,
    ty_le_hoan_thanh: 0,
    cong_viec_gan_den_han: [],
  };

  const donutSlices = [
    {label: 'Chưa thực hiện', count: data.chua_thuc_hien, color: '#EAB308'},
    {label: 'Đang thực hiện', count: data.dang_thuc_hien, color: '#F97316'},
    {label: 'Hoàn thành', count: data.hoan_thanh, color: '#10B981'},
    {label: 'Quá hạn', count: data.qua_han, color: '#EF4444'},
  ];

  const statCards = [
    {
      label: 'Chưa thực hiện',
      value: data.chua_thuc_hien,
      cardClass:
        'bg-amber-50/90 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200',
      numClass: 'text-amber-600 dark:text-amber-400',
      icon: Clock,
      onClick: () => onGoToTasks({trang_thai: 'Chưa thực hiện'}),
    },
    {
      label: 'Đang thực hiện',
      value: data.dang_thuc_hien,
      cardClass:
        'bg-orange-50/90 dark:bg-orange-950/30 border-orange-200 dark:border-orange-900/60 text-orange-900 dark:text-orange-200',
      numClass: 'text-orange-600 dark:text-orange-400',
      icon: CalendarClock,
      onClick: () => onGoToTasks({trang_thai: 'Đang thực hiện'}),
    },
    {
      label: 'Hoàn thành',
      value: data.hoan_thanh,
      cardClass:
        'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-200',
      numClass: 'text-emerald-600 dark:text-emerald-400',
      icon: CheckCircle2,
      onClick: () => onGoToTasks({trang_thai: 'Hoàn thành'}),
    },
    {
      label: 'Quá hạn',
      value: data.qua_han,
      cardClass:
        'bg-red-50/90 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 text-red-900 dark:text-red-200',
      numClass: 'text-red-600 dark:text-red-400',
      icon: AlertTriangle,
      onClick: () => onGoToTasks({qua_han_only: true}),
    },
  ];

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Banner tổng quan + nút thêm nhanh */}
      <section className="rounded-2xl bg-gradient-to-br from-blue-700 to-blue-600 dark:from-blue-800 dark:to-blue-700 text-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-blue-100">
              Tổng quan hiệu suất cá nhân
            </p>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight">
                {data.ty_le_hoan_thanh}%
              </span>
              <span className="text-sm text-blue-100 tabular-nums">
                hoàn thành · {data.tong_so} công việc · {data.sap_den_han} sắp đến hạn
              </span>
            </div>
            <div className="w-full max-w-md h-2 bg-blue-900/40 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-white rounded-full transition-all duration-300"
                style={{width: `${data.ty_le_hoan_thanh}%`}}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onAddTask}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-white text-blue-700 font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:bg-blue-50 active:scale-[0.98] transition-all shrink-0"
          >
            <Plus className="w-5 h-5" />
            Thêm công việc nhanh
          </button>
        </div>
      </section>

      {/* 4 thẻ trạng thái có màu sắc */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={`text-left p-4 rounded-2xl border transition-transform active:scale-[0.98] min-h-[96px] flex flex-col justify-between ${card.cardClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold">{card.label}</span>
                <Icon className={`w-4 h-4 shrink-0 ${card.numClass}`} />
              </div>
              <div className={`text-2xl sm:text-3xl font-bold tabular-nums mt-2 ${card.numClass}`}>
                {loading && !dashboard ? '—' : card.value}
              </div>
            </button>
          );
        })}
      </section>

      {/* 2 cột trên màn hình lớn: Biểu đồ trạng thái & 5 công việc gần hạn nhất */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Biểu đồ theo trạng thái
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {data.tong_so} việc
            </span>
          </div>
          <StatusDonutChart slices={donutSlices} total={data.tong_so} />
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              5 công việc gần đến hạn nhất
            </h2>
            <button
              type="button"
              onClick={() => onGoToTasks()}
              className="min-h-[40px] px-2.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
            >
              Xem tất cả
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {data.cong_viec_gan_den_han.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Chưa có công việc nào sắp đến hạn.
              </p>
              <button
                type="button"
                onClick={onAddTask}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-sm font-semibold"
              >
                Tạo công việc đầu tiên
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.cong_viec_gan_den_han.map((task) => {
                const deadline = describeDeadline(
                  task.ngay_het_han,
                  task.trang_thai === 'Hoàn thành'
                );
                return (
                  <div
                    key={task.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onQuickComplete(task)}
                      aria-label={`Hoàn thành ${task.ten_cong_viec}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 shrink-0"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenTask(task)}
                      className="flex-1 min-w-0 text-left py-1"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {task.ten_cong_viec}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                        <span>{task.nhom_ten}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            deadline.tone === 'overdue'
                              ? 'text-red-600 dark:text-red-400 font-semibold'
                              : deadline.tone === 'soon'
                                ? 'text-orange-600 dark:text-orange-400 font-semibold'
                                : ''
                          }
                        >
                          {deadline.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{task.tien_do}%</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenTask(task)}
                      aria-label="Chi tiết"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Nhắc nhở trong ứng dụng */}
      {reminders.length > 0 && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Nhắc nhở công việc trong ứng dụng
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {reminders.length} thông báo
            </span>
          </div>
          <div className="space-y-2.5">
            {reminders.slice(0, 5).map((r) => (
              <div
                key={r.id}
                className={`p-3.5 rounded-xl border text-sm ${
                  r.muc_do === 'danger'
                    ? 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 text-red-900 dark:text-red-200'
                    : r.muc_do === 'warning'
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200'
                      : 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/50 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="font-semibold">{r.tieu_de}</div>
                <div className="text-xs opacity-90 mt-0.5">{r.noi_dung}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
