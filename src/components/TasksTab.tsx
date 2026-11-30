import React, {useMemo, useState} from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  Edit3,
  Filter,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import type {
  NoteItem,
  TaskFilters,
  TaskGroupName,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '../types';
import {describeDeadline, getTodayIso} from '../utils/date';

const GROUPS: TaskGroupName[] = [
  'Công việc cá nhân',
  'Công việc cơ quan',
  'Công việc gia đình',
  'Công việc học tập',
  'Công việc khác',
];
const PRIORITIES: TaskPriority[] = ['Thấp', 'Trung bình', 'Cao', 'Khẩn cấp'];
const STATUSES: TaskStatus[] = ['Chưa thực hiện', 'Đang thực hiện', 'Hoàn thành', 'Tạm dừng'];

interface Props {
  tasks: TaskItem[];
  notes: NoteItem[];
  filters: TaskFilters;
  onChangeFilters: (f: TaskFilters) => void;
  onAddTask: () => void;
  onOpenTask: (t: TaskItem) => void;
  onQuickComplete: (t: TaskItem) => void;
  onAddNote: (data: Partial<NoteItem>) => Promise<void>;
  onUpdateNote: (id: string, data: Partial<NoteItem>) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
}

export const TasksTab: React.FC<Props> = ({
  tasks,
  notes,
  filters,
  onChangeFilters,
  onAddTask,
  onOpenTask,
  onQuickComplete,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
}) => {
  const [subMode, setSubMode] = useState<'tasks' | 'notes'>('tasks');
  const [showFilters, setShowFilters] = useState(false);

  // Notes state
  const [noteQuery, setNoteQuery] = useState('');
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTaskId, setNoteTaskId] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const today = getTodayIso();

  const filteredTasks = useMemo(() => {
    const q = (filters.keyword || '').trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (q) {
        const hit =
          t.ten_cong_viec.toLowerCase().includes(q) ||
          (t.noi_dung || '').toLowerCase().includes(q) ||
          (t.nhom_ten || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filters.trang_thai && filters.trang_thai !== 'all' && t.trang_thai !== filters.trang_thai) {
        return false;
      }
      if (filters.nhom_ten && filters.nhom_ten !== 'all' && t.nhom_ten !== filters.nhom_ten) {
        return false;
      }
      if (
        filters.muc_do_uu_tien &&
        filters.muc_do_uu_tien !== 'all' &&
        t.muc_do_uu_tien !== filters.muc_do_uu_tien
      ) {
        return false;
      }
      if (filters.qua_han_only) {
        if (!(t.ngay_het_han < today && t.trang_thai !== 'Hoàn thành')) return false;
      }
      if (filters.thoi_gian === 'today' && t.ngay_het_han !== today) return false;
      if (filters.thoi_gian === 'week') {
        const endWeek = new Date(`${today}T00:00:00`);
        endWeek.setDate(endWeek.getDate() + 7);
        const endIso = endWeek.toISOString().slice(0, 10);
        if (t.ngay_het_han < today || t.ngay_het_han > endIso) return false;
      }
      if (filters.thoi_gian === 'month') {
        if (!t.ngay_het_han.startsWith(today.slice(0, 7))) return false;
      }
      return true;
    });

    const pWeight: Record<string, number> = {'Khẩn cấp': 4, Cao: 3, 'Trung bình': 2, Thấp: 1};
    const sortBy = filters.sort_by || 'ngay_het_han';
    const asc = filters.sort_order !== 'desc';

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'muc_do_uu_tien') {
        cmp = (pWeight[a.muc_do_uu_tien] || 0) - (pWeight[b.muc_do_uu_tien] || 0);
      } else {
        cmp = String(a[sortBy] || '').localeCompare(String(b[sortBy] || ''));
      }
      return asc ? cmp : -cmp;
    });
  }, [tasks, filters, today]);

  const filteredNotes = useMemo(() => {
    const q = noteQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.tieu_de.toLowerCase().includes(q) ||
        n.noi_dung.toLowerCase().includes(q) ||
        (n.cong_viec_ten || '').toLowerCase().includes(q)
    );
  }, [notes, noteQuery]);

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    setSavingNote(true);
    try {
      if (editingNote) {
        await onUpdateNote(editingNote.id, {
          tieu_de: noteTitle.trim(),
          noi_dung: noteContent.trim(),
          cong_viec_id: noteTaskId,
        });
      } else {
        await onAddNote({
          tieu_de: noteTitle.trim(),
          noi_dung: noteContent.trim(),
          cong_viec_id: noteTaskId,
        });
      }
      setEditingNote(null);
      setNoteTitle('');
      setNoteContent('');
      setNoteTaskId('');
    } finally {
      setSavingNote(false);
    }
  };

  const statusColorText = (status: TaskStatus, isOverdue: boolean) => {
    if (isOverdue) return 'text-red-600 dark:text-red-400';
    if (status === 'Hoàn thành') return 'text-emerald-600 dark:text-emerald-400';
    if (status === 'Đang thực hiện') return 'text-orange-600 dark:text-orange-400';
    if (status === 'Chưa thực hiện') return 'text-amber-600 dark:text-amber-400';
    return 'text-slate-500 dark:text-slate-400';
  };

  return (
    <div className="space-y-4 animate-page-enter">
      {/* Chuyển đổi Công việc / Ghi chú */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setSubMode('tasks')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              subMode === 'tasks'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Công việc ({tasks.length})
          </button>
          <button
            type="button"
            onClick={() => setSubMode('notes')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              subMode === 'notes'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Ghi chú ({notes.length})
          </button>
        </div>

        {subMode === 'tasks' && (
          <button
            type="button"
            onClick={onAddTask}
            className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Thêm việc
          </button>
        )}
      </div>

      {subMode === 'tasks' ? (
        <>
          {/* Thanh tìm kiếm và nút lọc */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={filters.keyword || ''}
                onChange={(e) => onChangeFilters({...filters, keyword: e.target.value})}
                placeholder="Tìm kiếm công việc theo tên..."
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`min-h-[44px] px-3.5 rounded-xl border text-sm font-medium flex items-center gap-1.5 whitespace-nowrap ${
                showFilters || filters.qua_han_only || (filters.trang_thai && filters.trang_thai !== 'all')
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Filter className="w-4 h-4" />
              Lọc
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  ...filters,
                  sort_order: filters.sort_order === 'desc' ? 'asc' : 'desc',
                })
              }
              aria-label="Đảo chiều sắp xếp"
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>

          {/* Bộ lọc mở rộng */}
          {showFilters && (
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select
                  value={filters.trang_thai || 'all'}
                  onChange={(e) => onChangeFilters({...filters, trang_thai: e.target.value})}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">Tất cả trạng thái</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.nhom_ten || 'all'}
                  onChange={(e) => onChangeFilters({...filters, nhom_ten: e.target.value})}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">Tất cả nhóm công việc</option>
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.muc_do_uu_tien || 'all'}
                  onChange={(e) => onChangeFilters({...filters, muc_do_uu_tien: e.target.value})}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">Tất cả mức độ ưu tiên</option>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      Ưu tiên {p}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.thoi_gian || 'all'}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      thoi_gian: e.target.value as TaskFilters['thoi_gian'],
                    })
                  }
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">Mọi thời gian</option>
                  <option value="today">Hết hạn hôm nay</option>
                  <option value="week">Trong 7 ngày tới</option>
                  <option value="month">Trong tháng này</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 min-h-[44px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(filters.qua_han_only)}
                    onChange={(e) => onChangeFilters({...filters, qua_han_only: e.target.checked})}
                    className="w-4 h-4 accent-red-600 rounded"
                  />
                  Chỉ hiển thị công việc quá hạn
                </label>

                <div className="flex items-center gap-2">
                  <select
                    value={filters.sort_by || 'ngay_het_han'}
                    onChange={(e) =>
                      onChangeFilters({
                        ...filters,
                        sort_by: e.target.value as TaskFilters['sort_by'],
                      })
                    }
                    className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="ngay_het_han">Sắp xếp: Ngày hết hạn</option>
                    <option value="muc_do_uu_tien">Sắp xếp: Mức độ ưu tiên</option>
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeFilters({
                        keyword: '',
                        trang_thai: 'all',
                        nhom_ten: 'all',
                        muc_do_uu_tien: 'all',
                        thoi_gian: 'all',
                        qua_han_only: false,
                        sort_by: 'ngay_het_han',
                        sort_order: 'asc',
                      })
                    }
                    className="min-h-[44px] px-3 text-xs font-semibold text-blue-600 dark:text-blue-400"
                  >
                    Đặt lại
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Danh sách thẻ công việc */}
          {filteredTasks.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Không có công việc nào khớp bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={onAddTask}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                Thêm công việc mới
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredTasks.map((task) => {
                const isOverdue =
                  task.trang_thai !== 'Hoàn thành' && Boolean(task.ngay_het_han) && task.ngay_het_han < today;
                const deadline = describeDeadline(task.ngay_het_han, task.trang_thai === 'Hoàn thành');

                return (
                  <div
                    key={task.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => onQuickComplete(task)}
                        aria-label={`Hoàn thành ${task.ten_cong_viec}`}
                        className={`min-h-[44px] min-w-[44px] -ml-1 -mt-1 flex items-center justify-center rounded-xl shrink-0 transition-colors ${
                          task.trang_thai === 'Hoàn thành'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-300 dark:text-slate-600 hover:text-emerald-600'
                        }`}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenTask(task)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                          <span className="font-medium text-blue-600 dark:text-blue-400">
                            {task.nhom_ten}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Ưu tiên {task.muc_do_uu_tien}</span>
                        </div>
                        <h3
                          className={`text-base font-bold mt-0.5 leading-snug ${
                            task.trang_thai === 'Hoàn thành'
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {task.ten_cong_viec}
                        </h3>
                        {task.noi_dung && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                            {task.noi_dung}
                          </p>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenTask(task)}
                      className="w-full text-left space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-semibold ${statusColorText(task.trang_thai, isOverdue)}`}>
                          {isOverdue ? 'Quá hạn' : task.trang_thai}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          {deadline.label} · {task.tien_do}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            task.trang_thai === 'Hoàn thành'
                              ? 'bg-emerald-500'
                              : isOverdue
                                ? 'bg-red-500'
                                : 'bg-blue-600'
                          }`}
                          style={{width: `${task.tien_do}%`}}
                        />
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Quản lý Ghi chú (GHICHU) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveNote}
            className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-blue-600" />
              {editingNote ? 'Chỉnh sửa ghi chú' : 'Tạo ghi chú mới'}
            </h3>

            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Tiêu đề ghi chú..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
            />

            <textarea
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Nội dung ghi chú..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
            />

            <select
              value={noteTaskId}
              onChange={(e) => setNoteTaskId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
            >
              <option value="">Không gắn công việc cụ thể</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  Gắn việc: {t.ten_cong_viec}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              {editingNote && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNote(null);
                    setNoteTitle('');
                    setNoteContent('');
                    setNoteTaskId('');
                  }}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-600 dark:text-slate-300"
                >
                  Hủy sửa
                </button>
              )}
              <button
                type="submit"
                disabled={savingNote || !noteTitle.trim()}
                className="flex-1 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                {savingNote ? 'Đang lưu...' : editingNote ? 'Cập nhật ghi chú' : 'Lưu ghi chú'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={noteQuery}
                onChange={(e) => setNoteQuery(e.target.value)}
                placeholder="Tìm kiếm ghi chú..."
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>

            {filteredNotes.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Chưa có ghi chú nào.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredNotes.map((n) => (
                  <div
                    key={n.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="tabular-nums">{n.ngay_cap_nhat}</span>
                        {n.cong_viec_ten && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-blue-600 dark:text-blue-400 font-medium truncate">
                              {n.cong_viec_ten}
                            </span>
                          </>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                        {n.tieu_de}
                      </h4>
                      {n.noi_dung && (
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-line">
                          {n.noi_dung}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNote(n);
                          setNoteTitle(n.tieu_de);
                          setNoteContent(n.noi_dung);
                          setNoteTaskId(n.cong_viec_id || '');
                        }}
                        aria-label="Sửa ghi chú"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(n.id)}
                        aria-label="Xóa ghi chú"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
