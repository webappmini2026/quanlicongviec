export type TaskGroupName =
  | 'Công việc cá nhân'
  | 'Công việc cơ quan'
  | 'Công việc gia đình'
  | 'Công việc học tập'
  | 'Công việc khác';

export type TaskPriority = 'Thấp' | 'Trung bình' | 'Cao' | 'Khẩn cấp';

export type TaskStatus =
  | 'Chưa thực hiện'
  | 'Đang thực hiện'
  | 'Hoàn thành'
  | 'Tạm dừng';

export interface TaskGroup {
  id: string;
  ten_nhom: TaskGroupName | string;
  mo_ta: string;
  mau_sac: string;
}

export interface TaskItem {
  id: string;
  ten_cong_viec: string;
  noi_dung: string;
  nhom_id: string;
  nhom_ten: TaskGroupName | string;
  ngay_bat_dau: string; // YYYY-MM-DD (hiển thị dd/MM/yyyy)
  ngay_het_han: string; // YYYY-MM-DD (hiển thị dd/MM/yyyy)
  muc_do_uu_tien: TaskPriority;
  trang_thai: TaskStatus;
  tien_do: number; // 0 - 100
  ghi_chu: string;
  ngay_tao: string; // ISO string hoặc dd/MM/yyyy HH:mm
  ngay_cap_nhat: string;
  nguoi_dung_id?: string;
}

export interface NoteItem {
  id: string;
  cong_viec_id: string;
  cong_viec_ten?: string;
  tieu_de: string;
  noi_dung: string;
  ngay_tao: string;
  ngay_cap_nhat: string;
}

export type ReminderType =
  | 'truoc_3_ngay'
  | 'truoc_1_ngay'
  | 'dung_han'
  | 'qua_han'
  | 'chua_hoan_thanh';

export interface ReminderItem {
  id: string;
  cong_viec_id: string;
  ten_cong_viec: string;
  ngay_het_han: string;
  trang_thai_cong_viec: TaskStatus;
  loai_nhac: ReminderType;
  tieu_de: string;
  noi_dung: string;
  muc_do: 'info' | 'warning' | 'danger';
  da_doc: boolean;
  da_gui_email: boolean;
  ngay_tao: string;
}

export interface UserProfile {
  id: string;
  ho_ten: string;
  email: string;
  anh_dai_dien: string;
  vai_tro: 'owner' | 'user';
  ngay_tao: string;
}

export interface AuditLogItem {
  id: string;
  doi_tuong: string;
  doi_tuong_id: string;
  hanh_dong: string;
  du_lieu_cu: string;
  du_lieu_moi: string;
  thoi_gian: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  nhac_truoc_3_ngay: boolean;
  nhac_truoc_1_ngay: boolean;
  nhac_dung_han: boolean;
  canh_bao_qua_han: boolean;
  nhac_chua_hoan_thanh: boolean;
  gio_nhac_nho: string; // HH:mm theo Asia/Ho_Chi_Minh
  gui_email_nhac_nho: boolean;
  email_nhan_thong_bao: string;
  gas_web_app_url: string;
  gas_api_token: string;
  yeu_cau_mat_khau: boolean;
}

export interface DashboardSummary {
  tong_so: number;
  chua_thuc_hien: number;
  dang_thuc_hien: number;
  hoan_thanh: number;
  tam_dung: number;
  qua_han: number;
  sap_den_han: number;
  ty_le_hoan_thanh: number;
  cong_viec_gan_den_han: TaskItem[];
}

export interface StatisticsData {
  tong_quan: {
    tong_so: number;
    hoan_thanh: number;
    qua_han: number;
    ty_le_hoan_thanh: number;
  };
  theo_trang_thai: Array<{
    label: TaskStatus | 'Quá hạn';
    count: number;
    color: string;
  }>;
  theo_nhom: Array<{
    nhom: string;
    total: number;
    completed: number;
    overdue: number;
  }>;
  theo_ngay: Array<{
    label: string;
    date: string;
    total: number;
    completed: number;
  }>;
  theo_tuan: Array<{
    label: string;
    total: number;
    completed: number;
  }>;
  theo_thang: Array<{
    label: string;
    total: number;
    completed: number;
  }>;
}

export interface TaskFilters {
  keyword?: string;
  trang_thai?: string;
  nhom_ten?: string;
  muc_do_uu_tien?: string;
  thoi_gian?: 'all' | 'today' | 'week' | 'month';
  qua_han_only?: boolean;
  sort_by?: 'ngay_het_han' | 'muc_do_uu_tien' | 'ngay_cap_nhat';
  sort_order?: 'asc' | 'desc';
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  source?: 'google_sheets' | 'local_server';
}

export type ActiveTab = 'dashboard' | 'tasks' | 'calendar' | 'stats' | 'profile';

export interface BackupPayload {
  version: string;
  exported_at: string;
  CONGVIEC: TaskItem[];
  NHOMCONGVIEC: TaskGroup[];
  GHICHU: NoteItem[];
  NHACNHO: ReminderItem[];
  NGUOIDUNG: UserProfile[];
  CAIDAT: AppSettings;
}
