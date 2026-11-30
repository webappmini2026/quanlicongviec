import React, {useState} from 'react';
import {
  Bell,
  Lock,
  Moon,
  Smartphone,
  Sun,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {api} from '../services/api';
import type {AppSettings, UserProfile} from '../types';

const DEFAULT_AVATAR_URL = '/src/assets/images/default_avatar_1796021819802.jpg';

interface Props {
  profile: (UserProfile & {co_mat_khau?: boolean}) | null;
  settings: AppSettings | null;
  onProfileUpdated: (p: UserProfile & {co_mat_khau?: boolean}) => void;
  onSettingsUpdated: (s: AppSettings) => void;
}

export const ProfileTab: React.FC<Props> = ({
  profile,
  settings,
  onProfileUpdated,
  onSettingsUpdated,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

  const [hoTen, setHoTen] = useState(profile?.ho_ten || 'Người dùng MY TASK');
  const [email, setEmail] = useState(profile?.email || '');
  const [avatar, setAvatar] = useState(profile?.anh_dai_dien || '');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [feedback, setFeedback] = useState<{type: 'ok' | 'err'; text: string} | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setFeedback({type, text});
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      notify('err', 'Ảnh đại diện nên nhỏ hơn 500KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await api.updateProfile({
        ho_ten: hoTen,
        email,
        anh_dai_dien: avatar,
        ...(newPassword.trim() ? {mat_khau_moi: newPassword.trim()} : {}),
      });
      onProfileUpdated(updated);
      setNewPassword('');
      notify('ok', 'Đã lưu thông tin cá nhân.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không thể lưu hồ sơ.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleSetting = async (patch: Partial<AppSettings>) => {
    try {
      const updated = await api.updateSettings(patch);
      onSettingsUpdated(updated);
      notify('ok', 'Đã cập nhật cài đặt.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Lỗi cập nhật cài đặt.');
    }
  };

  const currentTheme = settings?.theme || 'light';

  return (
    <div className="space-y-5 animate-page-enter">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Thông tin cá nhân & Bảo mật */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Hồ sơ cá nhân
          </h2>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-blue-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                <img
                  src={avatar || DEFAULT_AVATAR_URL}
                  alt={hoTen}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  Đổi ảnh đại diện
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ảnh PNG/JPG dưới 500KB
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Tên người sử dụng
              </label>
              <input
                type="text"
                value={hoTen}
                onChange={(e) => setHoTen(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Email cá nhân (nhận thông báo)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@gmail.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Đặt / Đổi mật khẩu khóa ứng dụng
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Để trống nếu giữ nguyên mật khẩu hiện tại"
                  className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between py-1">
              <span className="text-sm text-slate-700 dark:text-slate-200">
                Yêu cầu mật khẩu khi mở app
              </span>
              <input
                type="checkbox"
                checked={Boolean(settings?.yeu_cau_mat_khau)}
                onChange={(e) => handleToggleSetting({yeu_cau_mat_khau: e.target.checked})}
                className="w-5 h-5 accent-blue-600 cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              {savingProfile ? 'Đang lưu...' : 'Lưu thông tin cá nhân'}
            </button>
          </form>
        </section>

        {/* Giao diện & Nhắc nhở */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Giao diện hiển thị
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chuyển đổi chế độ Sáng / Tối
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleToggleSetting({theme: currentTheme === 'dark' ? 'light' : 'dark'})
              }
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold flex items-center gap-2"
            >
              {currentTheme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-500" />
                  Chế độ sáng
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-blue-600" />
                  Chế độ tối
                </>
              )}
            </button>
          </div>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="w-full min-h-[48px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Smartphone className="w-4 h-4" />
              Cài đặt ứng dụng PWA lên điện thoại
            </button>
          )}

          {!isInstalled && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSModal(true)}
              className="w-full min-h-[44px] px-4 rounded-xl border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Smartphone className="w-4 h-4" />
              Hướng dẫn cài PWA trên iOS
            </button>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600" />
              Cấu hình nhắc nhở
            </h3>

            {[
              {key: 'nhac_truoc_3_ngay', label: 'Nhắc trước ngày hết hạn 3 ngày'},
              {key: 'nhac_truoc_1_ngay', label: 'Nhắc trước ngày hết hạn 1 ngày'},
              {key: 'nhac_dung_han', label: 'Nhắc vào đúng ngày hết hạn'},
              {key: 'canh_bao_qua_han', label: 'Cảnh báo công việc quá hạn'},
              {key: 'nhac_chua_hoan_thanh', label: 'Thông báo khi công việc chưa hoàn thành'},
              {key: 'gui_email_nhac_nho', label: 'Gửi Email tự động qua Apps Script Trigger'},
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between py-1.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings?.[item.key as keyof AppSettings])}
                  onChange={(e) =>
                    handleToggleSetting({[item.key]: e.target.checked} as Partial<AppSettings>)
                  }
                  className="w-5 h-5 accent-blue-600"
                />
              </label>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Giờ chạy Trigger hàng ngày
                </label>
                <input
                  type="time"
                  value={settings?.gio_nhac_nho || '08:00'}
                  onChange={(e) => handleToggleSetting({gio_nhac_nho: e.target.value})}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Email nhận nhắc nhở
                </label>
                <input
                  type="email"
                  value={settings?.email_nhan_thong_bao || ''}
                  onChange={(e) => handleToggleSetting({email_nhan_thong_bao: e.target.value})}
                  placeholder="Email nhận cảnh báo"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
              Phân biệt kênh thông báo: Cảnh báo trong ứng dụng hiển thị trực tiếp ở Trang chủ;
              Email được gửi tự động theo lịch qua Google Apps Script (`MailApp`); thông báo đẩy
              nền trên Android APK yêu cầu tích hợp thêm `@capacitor/local-notifications` hoặc
              Firebase Cloud Messaging khi đóng gói Android Studio.
            </p>
          </div>
        </section>
      </div>

      {/* Modal hướng dẫn cài iOS */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Cài đặt MY TASK trên iPhone / iPad
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              1. Nhấn nút <strong>Chia sẻ (Share)</strong> ở thanh dưới trình duyệt Safari.
              <br />
              2. Cuộn xuống và chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="w-full min-h-[44px] rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
