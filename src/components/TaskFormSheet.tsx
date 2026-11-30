import React, {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import type {TaskGroupName, TaskItem, TaskPriority, TaskStatus} from '../types';
import {getTodayIso} from '../utils/date';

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
  open: boolean;
  initialTask?: TaskItem | null;
  defaultDueDate?: string;
  onClose: () => void;
  onSave: (payload: Partial<TaskItem>, editId?: string) => Promise<void>;
}

export const TaskFormSheet: React.FC<Props> = ({
  open,
  initialTask,
  defaultDueDate,
  onClose,
  onSave,
}) => {
  const [ten, setTen] = useState('');
  const [noiDung, setNoiDung] = useState('');
  const [nhom, setNhom] = useState<TaskGroupName>('Công việc cá nhân');
  const [ngayBatDau, setNgayBatDau] = useState(getTodayIso());
  const [ngayHetHan, setNgayHetHan] = useState(getTodayIso());
  const [uuTien, setUuTien] = useState<TaskPriority>('Trung bình');
  const [trangThai, setTrangThai] = useState<TaskStatus>('Chưa thực hiện');
  const [tienDo, setTienDo] = useState(0);
  const [ghiChu, setGhiChu] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialTask) {
      setTen(initialTask.ten_cong_viec);
      setNoiDung(initialTask.noi_dung || '');
      setNhom((initialTask.nhom_ten as TaskGroupName) || 'Công việc cá nhân');
      setNgayBatDau(initialTask.ngay_bat_dau || getTodayIso());
      setNgayHetHan(initialTask.ngay_het_han || getTodayIso());
      setUuTien(initialTask.muc_do_uu_tien || 'Trung bình');
      setTrangThai(initialTask.trang_thai || 'Chưa thực hiện');
      setTienDo(Number(initialTask.tien_do || 0));
      setGhiChu(initialTask.ghi_chu || '');
    } else {
      const today = getTodayIso();
      setTen('');
      setNoiDung('');
      setNhom('Công việc cá nhân');
      setNgayBatDau(today);
      setNgayHetHan(defaultDueDate || today);
      setUuTien('Trung bình');
      setTrangThai('Chưa thực hiện');
      setTienDo(0);
      setGhiChu('');
    }
  }, [open, initialTask, defaultDueDate]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ten.trim()) {
      setError('Vui lòng nhập tên công việc.');
      return;
    }
    if (ngayHetHan && ngayBatDau && ngayHetHan < ngayBatDau) {
      setError('Ngày hết hạn phải lớn hơn hoặc bằng ngày bắt đầu.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          ten_cong_viec: ten.trim(),
          noi_dung: noiDung.trim(),
          nhom_ten: nhom,
          ngay_bat_dau: ngayBatDau,
          ngay_het_han: ngayHetHan,
          muc_do_uu_tien: uuTien,
          trang_thai: trangThai,
          tien_do: trangThai === 'Hoàn thành' ? 100 : tienDo,
          ghi_chu: ghiChu.trim(),
        },
        initialTask?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu công việc.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-lg max-h-[92vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="sm:hidden pt-3 pb-1">
          <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {initialTask ? 'Cập nhật công việc' : 'Thêm công việc mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Tên công việc <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={ten}
              onChange={(e) => setTen(e.target.value)}
              placeholder="Ví dụ: Hoàn thành báo cáo tháng 12"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Nội dung chi tiết
            </label>
            <textarea
              rows={3}
              value={noiDung}
              onChange={(e) => setNoiDung(e.target.value)}
              placeholder="Mô tả các đầu việc cần thực hiện..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Nhóm công việc
              </label>
              <select
                value={nhom}
                onChange={(e) => setNhom(e.target.value as TaskGroupName)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Mức độ ưu tiên
              </label>
              <select
                value={uuTien}
                onChange={(e) => setUuTien(e.target.value as TaskPriority)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Ngày bắt đầu
              </label>
              <input
                type="date"
                value={ngayBatDau}
                onChange={(e) => setNgayBatDau(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Ngày hết hạn
              </label>
              <input
                type="date"
                value={ngayHetHan}
                onChange={(e) => setNgayHetHan(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Trạng thái
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setTrangThai(st);
                    if (st === 'Hoàn thành') setTienDo(100);
                    else if (st === 'Chưa thực hiện' && tienDo === 100) setTienDo(0);
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                    trangThai === st
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Tiến độ thực hiện
              </label>
              <span className="text-sm font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                {trangThai === 'Hoàn thành' ? 100 : tienDo}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={trangThai === 'Hoàn thành' ? 100 : tienDo}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTienDo(v);
                if (v === 100) setTrangThai('Hoàn thành');
                else if (v > 0 && trangThai === 'Chưa thực hiện') setTrangThai('Đang thực hiện');
              }}
              className="w-full h-2 accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Ghi chú nhanh
            </label>
            <input
              type="text"
              value={ghiChu}
              onChange={(e) => setGhiChu(e.target.value)}
              placeholder="Ghi chú ngắn cho công việc này..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-2 pb-safe flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm"
            >
              {saving ? 'Đang lưu...' : initialTask ? 'Lưu cập nhật' : 'Tạo công việc'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
