/**
 * MY TASK - Config.gs
 * Cấu hình hệ thống, tên sheet, múi giờ và hằng số bảo mật.
 */

var CONFIG = {
  TIMEZONE: 'Asia/Ho_Chi_Minh',
  DATE_FORMAT: 'dd/MM/yyyy',
  ISO_DATE_FORMAT: 'yyyy-MM-dd',
  DATETIME_FORMAT: 'dd/MM/yyyy HH:mm:ss',
  APP_NAME: 'MY TASK – QUẢN LÝ CÔNG VIỆC CÁ NHÂN',
  SHEETS: {
    CONGVIEC: 'CONGVIEC',
    NHOMCONGVIEC: 'NHOMCONGVIEC',
    GHICHU: 'GHICHU',
    NHACNHO: 'NHACNHO',
    NGUOIDUNG: 'NGUOIDUNG',
    NHATKY: 'NHATKY',
    CAIDAT: 'CAIDAT',
  },
  HEADERS: {
    CONGVIEC: [
      'id',
      'ten_cong_viec',
      'noi_dung',
      'nhom_id',
      'nhom_ten',
      'ngay_bat_dau',
      'ngay_het_han',
      'muc_do_uu_tien',
      'trang_thai',
      'tien_do',
      'ghi_chu',
      'ngay_tao',
      'ngay_cap_nhat',
      'nguoi_dung_id',
      'da_xoa',
    ],
    NHOMCONGVIEC: ['id', 'ten_nhom', 'mo_ta', 'mau_sac'],
    GHICHU: ['id', 'cong_viec_id', 'tieu_de', 'noi_dung', 'ngay_tao', 'ngay_cap_nhat', 'da_xoa'],
    NHACNHO: [
      'id',
      'cong_viec_id',
      'ten_cong_viec',
      'ngay_het_han',
      'loai_nhac',
      'tieu_de',
      'noi_dung',
      'muc_do',
      'da_doc',
      'da_gui_email',
      'ngay_tao',
    ],
    NGUOIDUNG: ['id', 'ho_ten', 'email', 'anh_dai_dien', 'vai_tro', 'mat_khau_hash', 'ngay_tao'],
    NHATKY: ['id', 'doi_tuong', 'doi_tuong_id', 'hanh_dong', 'du_lieu_cu', 'du_lieu_moi', 'thoi_gian'],
    CAIDAT: ['khoa', 'gia_tri', 'ngay_cap_nhat'],
  },
  DEFAULT_GROUPS: [
    ['GRP-01', 'Công việc cá nhân', 'Mục tiêu, việc riêng và phát triển bản thân', '#2563EB'],
    ['GRP-02', 'Công việc cơ quan', 'Dự án, báo cáo và nhiệm vụ chuyên môn', '#0284C7'],
    ['GRP-03', 'Công việc gia đình', 'Gia đình, tài chính và sinh hoạt', '#059669'],
    ['GRP-04', 'Công việc học tập', 'Khóa học, kỹ năng và nghiên cứu', '#D97706'],
    ['GRP-05', 'Công việc khác', 'Các công việc phát sinh khác', '#64748B'],
  ],
};

function getSpreadsheet_() {
  var propId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (propId) {
    return SpreadsheetApp.openById(propId);
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', active.getId());
    return active;
  }
  throw new Error('Chưa cấu hình SPREADSHEET_ID trong Script Properties.');
}

function getApiToken_() {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('API_SECRET_TOKEN');
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '');
    props.setProperty('API_SECRET_TOKEN', token);
  }
  return token;
}

function nowFormatted_() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, CONFIG.DATETIME_FORMAT);
}

function todayIso_() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, CONFIG.ISO_DATE_FORMAT);
}

function normalizeDateToIso_(input) {
  if (!input) return '';
  if (Object.prototype.toString.call(input) === '[object Date]') {
    return Utilities.formatDate(input, CONFIG.TIMEZONE, CONFIG.ISO_DATE_FORMAT);
  }
  var s = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  var dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) return dmy[3] + '-' + dmy[2] + '-' + dmy[1];
  return s.slice(0, 10);
}
