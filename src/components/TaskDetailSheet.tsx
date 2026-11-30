import React, {useEffect, useState} from 'react';
import {CheckCircle2, Edit3, Plus, StickyNote, Trash2, X} from 'lucide-react';
import {api} from '../services/api';
import type {NoteItem, TaskItem} from '../types';
import {describeDeadline, formatDateVi} from '../utils/date';

interface Props {
  task: TaskItem | null;
  onClose: () => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => Promise<void>;
  onQuickUpdate: (id: string, patch: Partial<TaskItem>) => Promise<void>;
  onNotesChanged: () => void;
}

export const TaskDetailSheet: React.FC<Props> = ({
  task,
  onClose,
  onEdit,
  onDelete,
  onQuickUpdate,
  onNotesChanged,
}) => {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!task) return;
    setConfirmDelete(false);
    setLoadingNotes(true);
    api
      .getTaskDetail(task.id)
      .then((res) => setNotes(res.notes || []))
      .catch(() => setNotes([]))
      .finally(() => setLoadingNotes(false));
  }, [task]);

  if (!task) return null;

  const deadline = describeDeadline(task.ngay_het_han, task.trang_thai === 'Hoàn thành');

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    setAddingNote(true);
    try {
      const created = await api.addNote({
        cong_viec_id: task.id,
        tieu_de: noteTitle.trim(),
        noi_dung: noteBody.trim(),
      });
      setNotes((prev) => [created, ...prev]);
      setNoteTitle('');
      setNoteBody('');
      onNotesChanged();
    } finally {
      setAddingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    await api.deleteNote(noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    onNotesChanged();
  };

  const handleDeleteTask = async () => {
    setDeleting(true);
    try {
      await onDelete(task.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-lg max-h-[92vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="sm:hidden pt-3 pb-1">
          <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {task.id}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label="Sửa công việc"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50"
            >
              <Edit3 className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete((v) => !v)}
              aria-label="Xóa công việc"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50"
            >
              <Trash2 className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {confirmDelete && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 space-y-3">
              <p className="text-sm font-medium text-red-800 dark:text-red-200">
                Xác nhận xóa công việc này? Dữ liệu lịch sử vẫn được lưu trong nhật ký hệ thống.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 min-h-[44px] rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Giữ lại
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteTask}
                  className="flex-1 min-h-[44px] rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
                >
                  {deleting ? 'Đang xóa...' : 'Xác nhận xóa'}
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              <span className="font-medium text-blue-600 dark:text-blue-400">{task.nhom_ten}</span>
              <span aria-hidden="true">·</span>
              <span>Ưu tiên {task.muc_do_uu_tien}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  deadline.tone === 'overdue'
                    ? 'text-red-600 dark:text-red-400 font-medium'
                    : deadline.tone === 'soon'
                      ? 'text-amber-600 dark:text-amber-400 font-medium'
                      : deadline.tone === 'done'
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : ''
                }
              >
                {deadline.label}
              </span>
            </div>

            <h3 className="text-xl font-bold text-slate-900 dark:text-white leading-snug">
              {task.ten_cong_viec}
            </h3>

            {task.noi_dung && (
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {task.noi_dung}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-sm">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Ngày bắt đầu</div>
              <div className="font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {formatDateVi(task.ngay_bat_dau)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Ngày hết hạn</div>
              <div className="font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {formatDateVi(task.ngay_het_han)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Trạng thái</div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {task.trang_thai}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Tiến độ</div>
              <div className="font-semibold text-blue-600 dark:text-blue-400 tabular-nums mt-0.5">
                {task.tien_do}%
              </div>
            </div>
          </div>

          {task.ghi_chu && (
            <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 text-sm text-slate-700 dark:text-slate-200">
              <div className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-1">
                Ghi chú công việc
              </div>
              {task.ghi_chu}
            </div>
          )}

          {task.trang_thai !== 'Hoàn thành' && (
            <button
              type="button"
              onClick={async () => {
                await onQuickUpdate(task.id, {trang_thai: 'Hoàn thành', tien_do: 100});
                onClose();
              }}
              className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm"
            >
              <CheckCircle2 className="w-5 h-5" />
              Đánh dấu đã hoàn thành (100%)
            </button>
          )}

          {/* Ghi chú gắn với công việc */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <StickyNote className="w-4 h-4 text-blue-600" />
              Ghi chú đính kèm ({notes.length})
            </div>

            <form onSubmit={handleAddNote} className="space-y-2">
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Tiêu đề ghi chú mới..."
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-900 dark:text-white"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Nội dung chi tiết (không bắt buộc)..."
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={addingNote || !noteTitle.trim()}
                  className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Lưu
                </button>
              </div>
            </form>

            {loadingNotes ? (
              <p className="text-xs text-slate-500">Đang tải ghi chú...</p>
            ) : notes.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chưa có ghi chú nào gắn với công việc này.
              </p>
            ) : (
              <div className="space-y-2">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {n.tieu_de}
                      </div>
                      {n.noi_dung && (
                        <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {n.noi_dung}
                        </div>
                      )}
                      <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                        {n.ngay_cap_nhat}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(n.id)}
                      aria-label="Xóa ghi chú"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between tabular-nums">
            <span>Tạo: {task.ngay_tao}</span>
            <span>Cập nhật: {task.ngay_cap_nhat}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
