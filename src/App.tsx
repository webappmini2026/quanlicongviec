import React, {useCallback, useEffect, useState} from 'react';
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Home,
  Lock,
  Plus,
  RefreshCw,
  User,
  WifiOff,
} from 'lucide-react';
import {CalendarTab} from './components/CalendarTab';
import {DashboardTab} from './components/DashboardTab';
import {ProfileTab} from './components/ProfileTab';
import {StatsTab} from './components/StatsTab';
import {TaskDetailSheet} from './components/TaskDetailSheet';
import {TaskFormSheet} from './components/TaskFormSheet';
import {TasksTab} from './components/TasksTab';
import {useOnlineStatus} from './hooks/usePWAInstall';
import {api} from './services/api';
import type {
  ActiveTab,
  AppSettings,
  DashboardSummary,
  NoteItem,
  ReminderItem,
  StatisticsData,
  TaskFilters,
  TaskItem,
  UserProfile,
} from './types';

const APP_ICON_URL = '/src/assets/images/mytask_app_icon_1796021819733.jpg';

const NAV_ITEMS: Array<{id: ActiveTab; label: string; icon: React.ComponentType<{className?: string}>}> = [
  {id: 'dashboard', label: 'Trang chủ', icon: Home},
  {id: 'tasks', label: 'Công việc', icon: CheckSquare},
  {id: 'calendar', label: 'Lịch', icon: CalendarDays},
  {id: 'stats', label: 'Thống kê', icon: BarChart3},
  {id: 'profile', label: 'Cá nhân', icon: User},
];

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState('');

  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [stats, setStats] = useState<StatisticsData | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [profile, setProfile] = useState<(UserProfile & {co_mat_khau?: boolean}) | null>(null);

  const [filters, setFilters] = useState<TaskFilters>({
    keyword: '',
    trang_thai: 'all',
    nhom_ten: 'all',
    muc_do_uu_tien: 'all',
    thoi_gian: 'all',
    qua_han_only: false,
    sort_by: 'ngay_het_han',
    sort_order: 'asc',
  });

  // Modals / Sheets
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [defaultDueDate, setDefaultDueDate] = useState<string | undefined>(undefined);
  const [detailTask, setDetailTask] = useState<TaskItem | null>(null);

  // App Lock state
  const [locked, setLocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const applyTheme = useCallback((theme?: 'light' | 'dark') => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const loadAllData = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      setApiError('');
      try {
        const [dashRes, tasksRes, notesRes, remRes, statsRes, setRes, profRes] =
          await Promise.all([
            api.getDashboard(),
            api.getTasks(),
            api.getNotes(),
            api.getReminders(),
            api.getStatistics(),
            api.getSettings(),
            api.getProfile(),
          ]);

        setDashboard(dashRes);
        setTasks(tasksRes);
        setNotes(notesRes);
        setReminders(remRes);
        setStats(statsRes);
        setSettings(setRes);
        setProfile(profRes);
        applyTheme(setRes?.theme);

        if (setRes?.yeu_cau_mat_khau && profRes?.co_mat_khau && !sessionStorage.getItem('mytask_unlocked')) {
          setLocked(true);
        }
      } catch (err) {
        setApiError(err instanceof Error ? err.message : 'Không thể tải dữ liệu.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [applyTheme]
  );

  useEffect(() => {
    loadAllData(false);
  }, [loadAllData]);

  const handleSaveTask = async (payload: Partial<TaskItem>, editId?: string) => {
    if (editId) {
      await api.updateTask(editId, payload);
    } else {
      await api.addTask(payload);
    }
    await loadAllData(true);
  };

  const handleDeleteTask = async (id: string) => {
    await api.deleteTask(id);
    await loadAllData(true);
  };

  const handleQuickComplete = async (task: TaskItem) => {
    const nextStatus = task.trang_thai === 'Hoàn thành' ? 'Đang thực hiện' : 'Hoàn thành';
    const nextProgress = nextStatus === 'Hoàn thành' ? 100 : Math.min(90, task.tien_do || 50);
    await api.updateTask(task.id, {trang_thai: nextStatus, tien_do: nextProgress});
    await loadAllData(true);
  };

  const handleQuickUpdate = async (id: string, patch: Partial<TaskItem>) => {
    await api.updateTask(id, patch);
    await loadAllData(true);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    try {
      const res = await api.verifyPassword(pinInput);
      if (res.verified) {
        sessionStorage.setItem('mytask_unlocked', '1');
        setLocked(false);
        setPinInput('');
      } else {
        setPinError('Mật khẩu không chính xác.');
      }
    } catch {
      setPinError('Không thể xác thực mật khẩu.');
    }
  };

  const openCreateModal = (dueIso?: string) => {
    setEditingTask(null);
    setDefaultDueDate(dueIso);
    setFormOpen(true);
  };

  const activeTitle = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'MY TASK';

  if (locked) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-5">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-sm"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-center">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">MY TASK</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Nhập mật khẩu cá nhân để mở khóa dữ liệu
            </p>
          </div>
          {pinError && (
            <p className="text-xs text-red-600 dark:text-red-400 text-center font-medium">
              {pinError}
            </p>
          )}
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Nhập mật khẩu..."
            autoFocus
            className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-center"
          />
          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            Mở khóa
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Thanh điều hướng bên trái cho màn hình lớn (Desktop/Tablet) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 py-1">
            <img
              src={APP_ICON_URL}
              alt="MY TASK"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0">
              <div className="text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                MY TASK
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Quản lý công việc
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openCreateModal()}
            className="w-full min-h-[46px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Thêm công việc
          </button>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => loadAllData(true)}
            disabled={refreshing}
            className="w-full min-h-[44px] px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Đang đồng bộ...' : 'Tải lại dữ liệu'}
          </button>
        </div>
      </aside>

      {/* Khu vực nội dung chính */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-8">
        {/* Top bar di động gọn nhẹ (chiều cao 52px, tuân thủ <=15% sticky viewport) */}
        <header className="sticky top-0 z-30 h-13 px-4 lg:px-8 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={APP_ICON_URL}
              alt="MY TASK"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg object-cover lg:hidden shrink-0"
            />
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {activeTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => loadAllData(true)}
              aria-label="Tải lại dữ liệu"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => openCreateModal()}
              aria-label="Thêm công việc mới"
              className="lg:hidden min-h-[40px] px-3 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Thêm
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 lg:px-8 py-5 space-y-4">
          {!isOnline && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3 text-sm text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2.5">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>Mất kết nối Internet. Đang sử dụng dữ liệu lưu đệm trên thiết bị.</span>
              </div>
              <button
                type="button"
                onClick={() => loadAllData(true)}
                className="min-h-[36px] px-3 rounded-lg bg-amber-600 text-white text-xs font-semibold shrink-0"
              >
                Thử lại
              </button>
            </div>
          )}

          {apiError && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 flex items-center justify-between gap-3 text-sm text-red-800 dark:text-red-200">
              <span>{apiError}</span>
              <button
                type="button"
                onClick={() => loadAllData(true)}
                className="min-h-[36px] px-3 rounded-lg bg-red-600 text-white text-xs font-semibold shrink-0"
              >
                Tải lại
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardTab
              dashboard={dashboard}
              reminders={reminders}
              loading={loading}
              onAddTask={() => openCreateModal()}
              onOpenTask={(t) => setDetailTask(t)}
              onQuickComplete={handleQuickComplete}
              onGoToTasks={(preset) => {
                setFilters((prev) => ({
                  ...prev,
                  trang_thai: preset?.trang_thai || 'all',
                  qua_han_only: Boolean(preset?.qua_han_only),
                }));
                setActiveTab('tasks');
              }}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksTab
              tasks={tasks}
              notes={notes}
              filters={filters}
              onChangeFilters={setFilters}
              onAddTask={() => openCreateModal()}
              onOpenTask={(t) => setDetailTask(t)}
              onQuickComplete={handleQuickComplete}
              onAddNote={async (d) => {
                await api.addNote(d);
                await loadAllData(true);
              }}
              onUpdateNote={async (id, d) => {
                await api.updateNote(id, d);
                await loadAllData(true);
              }}
              onDeleteNote={async (id) => {
                await api.deleteNote(id);
                await loadAllData(true);
              }}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarTab
              tasks={tasks}
              onOpenTask={(t) => setDetailTask(t)}
              onAddTaskForDate={(iso) => openCreateModal(iso)}
            />
          )}

          {activeTab === 'stats' && <StatsTab stats={stats} tasks={tasks} />}

          {activeTab === 'profile' && (
            <ProfileTab
              profile={profile}
              settings={settings}
              onProfileUpdated={(p) => setProfile(p)}
              onSettingsUpdated={(s) => {
                setSettings(s);
                applyTheme(s.theme);
              }}
            />
          )}
        </main>
      </div>

      {/* Thanh điều hướng dưới màn hình điện thoại (5 mục cố định) */}
      <nav
        aria-label="Điều hướng chính"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom Sheet Thêm / Sửa công việc */}
      <TaskFormSheet
        open={formOpen}
        initialTask={editingTask}
        defaultDueDate={defaultDueDate}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveTask}
      />

      {/* Bottom Sheet Chi tiết công việc */}
      <TaskDetailSheet
        task={detailTask}
        onClose={() => setDetailTask(null)}
        onEdit={(t) => {
          setDetailTask(null);
          setEditingTask(t);
          setFormOpen(true);
        }}
        onDelete={handleDeleteTask}
        onQuickUpdate={handleQuickUpdate}
        onNotesChanged={() => loadAllData(true)}
      />
    </div>
  );
}
