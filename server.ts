import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'mytask-db.json');

interface TaskRow {
  id: string;
  ten_cong_viec: string;
  noi_dung: string;
  nhom_id: string;
  nhom_ten: string;
  ngay_bat_dau: string;
  ngay_het_han: string;
  muc_do_uu_tien: 'Thấp' | 'Trung bình' | 'Cao' | 'Khẩn cấp';
  trang_thai: 'Chưa thực hiện' | 'Đang thực hiện' | 'Hoàn thành' | 'Tạm dừng';
  tien_do: number;
  ghi_chu: string;
  ngay_tao: string;
  ngay_cap_nhat: string;
  nguoi_dung_id: string;
  da_xoa: boolean;
}

interface NoteRow {
  id: string;
  cong_viec_id: string;
  tieu_de: string;
  noi_dung: string;
  ngay_tao: string;
  ngay_cap_nhat: string;
  da_xoa: boolean;
}

interface DatabaseSchema {
  CONGVIEC: TaskRow[];
  NHOMCONGVIEC: Array<{id: string; ten_nhom: string; mo_ta: string; mau_sac: string}>;
  GHICHU: NoteRow[];
  NHACNHO: Array<Record<string, unknown>>;
  NGUOIDUNG: Array<{
    id: string;
    ho_ten: string;
    email: string;
    anh_dai_dien: string;
    vai_tro: 'owner' | 'user';
    mat_khau_hash: string;
    ngay_tao: string;
  }>;
  NHATKY: Array<{
    id: string;
    doi_tuong: string;
    doi_tuong_id: string;
    hanh_dong: string;
    du_lieu_cu: string;
    du_lieu_moi: string;
    thoi_gian: string;
  }>;
  CAIDAT: {
    theme: 'light' | 'dark';
    nhac_truoc_3_ngay: boolean;
    nhac_truoc_1_ngay: boolean;
    nhac_dung_han: boolean;
    canh_bao_qua_han: boolean;
    nhac_chua_hoan_thanh: boolean;
    gio_nhac_nho: string;
    gui_email_nhac_nho: boolean;
    email_nhan_thong_bao: string;
    gas_web_app_url: string;
    gas_api_token: string;
    yeu_cau_mat_khau: boolean;
  };
}

function getTodayHoChiMinh(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

function getNowHoChiMinh(): string {
  const d = new Date();
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d);
  return parts;
}

function diffDays(dueIso: string, todayIso: string): number {
  const d1 = new Date(`${dueIso}T00:00:00`);
  const d2 = new Date(`${todayIso}T00:00:00`);
  return Math.round((d1.getTime() - d2.getTime()) / 86400000);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

function createInitialDb(): DatabaseSchema {
  return {
    CONGVIEC: [],
    NHOMCONGVIEC: [
      {id: 'GRP-01', ten_nhom: 'Công việc cá nhân', mo_ta: 'Mục tiêu và công việc riêng', mau_sac: '#2563EB'},
      {id: 'GRP-02', ten_nhom: 'Công việc cơ quan', mo_ta: 'Dự án, báo cáo và nhiệm vụ chuyên môn', mau_sac: '#0284C7'},
      {id: 'GRP-03', ten_nhom: 'Công việc gia đình', mo_ta: 'Gia đình, tài chính và sinh hoạt', mau_sac: '#059669'},
      {id: 'GRP-04', ten_nhom: 'Công việc học tập', mo_ta: 'Khóa học, kỹ năng và nghiên cứu', mau_sac: '#D97706'},
      {id: 'GRP-05', ten_nhom: 'Công việc khác', mo_ta: 'Các công việc phát sinh khác', mau_sac: '#64748B'},
    ],
    GHICHU: [],
    NHACNHO: [],
    NGUOIDUNG: [
      {
        id: 'USR-01',
        ho_ten: 'Người dùng MY TASK',
        email: '',
        anh_dai_dien: '',
        vai_tro: 'owner',
        mat_khau_hash: '',
        ngay_tao: getNowHoChiMinh(),
      },
    ],
    NHATKY: [],
    CAIDAT: {
      theme: 'light',
      nhac_truoc_3_ngay: true,
      nhac_truoc_1_ngay: true,
      nhac_dung_han: true,
      canh_bao_qua_han: true,
      nhac_chua_hoan_thanh: true,
      gio_nhac_nho: '08:00',
      gui_email_nhac_nho: false,
      email_nhan_thong_bao: '',
      gas_web_app_url: '',
      gas_api_token: '',
      yeu_cau_mat_khau: false,
    },
  };
}

let writeQueue = Promise.resolve();

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(DB_FILE)) {
    const init = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), 'utf8');
    return init;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  return JSON.parse(raw) as DatabaseSchema;
}

async function withDbLock<T>(fn: (db: DatabaseSchema) => T): Promise<T> {
  let result!: T;
  writeQueue = writeQueue.then(() => {
    const db = readDb();
    result = fn(db);
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  });
  await writeQueue;
  return result;
}

function appendLog(
  db: DatabaseSchema,
  doiTuong: string,
  doiTuongId: string,
  hanhDong: string,
  duLieuCu: unknown,
  duLieuMoi: unknown
) {
  db.NHATKY.unshift({
    id: `LOG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    doi_tuong: doiTuong,
    doi_tuong_id: doiTuongId,
    hanh_dong: hanhDong,
    du_lieu_cu: duLieuCu ? JSON.stringify(duLieuCu) : '',
    du_lieu_moi: duLieuMoi ? JSON.stringify(duLieuMoi) : '',
    thoi_gian: getNowHoChiMinh(),
  });
  if (db.NHATKY.length > 500) {
    db.NHATKY.length = 500;
  }
}

function computeDashboard(db: DatabaseSchema) {
  const active = db.CONGVIEC.filter((t) => !t.da_xoa);
  const today = getTodayHoChiMinh();
  let chua = 0;
  let dang = 0;
  let hoan = 0;
  let tam = 0;
  let quaHan = 0;
  let sapDenHan = 0;
  const upcoming: TaskRow[] = [];

  for (const t of active) {
    if (t.trang_thai === 'Chưa thực hiện') chua++;
    else if (t.trang_thai === 'Đang thực hiện') dang++;
    else if (t.trang_thai === 'Hoàn thành') hoan++;
    else if (t.trang_thai === 'Tạm dừng') tam++;

    if (t.trang_thai !== 'Hoàn thành' && t.ngay_het_han) {
      const d = diffDays(t.ngay_het_han, today);
      if (d < 0) quaHan++;
      if (d >= 0 && d <= 3) sapDenHan++;
      upcoming.push(t);
    }
  }

  upcoming.sort((a, b) => a.ngay_het_han.localeCompare(b.ngay_het_han));
  const rate = active.length > 0 ? Math.round((hoan / active.length) * 100) : 0;

  return {
    tong_so: active.length,
    chua_thuc_hien: chua,
    dang_thuc_hien: dang,
    hoan_thanh: hoan,
    tam_dung: tam,
    qua_han: quaHan,
    sap_den_han: sapDenHan,
    ty_le_hoan_thanh: rate,
    cong_viec_gan_den_han: upcoming.slice(0, 5),
  };
}

function computeReminders(db: DatabaseSchema) {
  const active = db.CONGVIEC.filter((t) => !t.da_xoa && t.trang_thai !== 'Hoàn thành');
  const today = getTodayHoChiMinh();
  const s = db.CAIDAT;
  const reminders: Array<Record<string, unknown>> = [];

  for (const t of active) {
    if (!t.ngay_het_han) continue;
    const d = diffDays(t.ngay_het_han, today);
    let loai = '';
    let tieuDe = '';
    let noiDung = '';
    let mucDo: 'info' | 'warning' | 'danger' = 'info';

    if (d < 0 && s.canh_bao_qua_han) {
      loai = 'qua_han';
      tieuDe = `Quá hạn ${Math.abs(d)} ngày`;
      noiDung = `"${t.ten_cong_viec}" đã quá hạn từ ${t.ngay_het_han.split('-').reverse().join('/')} (${t.tien_do}%).`;
      mucDo = 'danger';
    } else if (d === 0 && s.nhac_dung_han) {
      loai = 'dung_han';
      tieuDe = 'Đến hạn hôm nay';
      noiDung = `"${t.ten_cong_viec}" có hạn hoàn thành trong ngày hôm nay.`;
      mucDo = 'warning';
    } else if (d === 1 && s.nhac_truoc_1_ngay) {
      loai = 'truoc_1_ngay';
      tieuDe = 'Còn 1 ngày đến hạn';
      noiDung = `"${t.ten_cong_viec}" hết hạn vào ngày mai.`;
      mucDo = 'warning';
    } else if (d > 1 && d <= 3 && s.nhac_truoc_3_ngay) {
      loai = 'truoc_3_ngay';
      tieuDe = `Còn ${d} ngày đến hạn`;
      noiDung = `"${t.ten_cong_viec}" sắp đến hạn vào ${t.ngay_het_han.split('-').reverse().join('/')}.`;
      mucDo = 'info';
    } else if (t.trang_thai === 'Chưa thực hiện' && s.nhac_chua_hoan_thanh) {
      loai = 'chua_hoan_thanh';
      tieuDe = 'Chưa bắt đầu thực hiện';
      noiDung = `"${t.ten_cong_viec}" vẫn ở trạng thái Chưa thực hiện.`;
      mucDo = 'info';
    }

    if (loai) {
      reminders.push({
        id: `REM-${t.id}-${loai}`,
        cong_viec_id: t.id,
        ten_cong_viec: t.ten_cong_viec,
        ngay_het_han: t.ngay_het_han,
        trang_thai_cong_viec: t.trang_thai,
        loai_nhac: loai,
        tieu_de: tieuDe,
        noi_dung: noiDung,
        muc_do: mucDo,
        da_doc: false,
        da_gui_email: false,
        ngay_tao: getNowHoChiMinh(),
      });
    }
  }
  return reminders;
}

function computeStatistics(db: DatabaseSchema) {
  const active = db.CONGVIEC.filter((t) => !t.da_xoa);
  const dash = computeDashboard(db);
  const today = getTodayHoChiMinh();

  const theo_trang_thai = [
    {label: 'Chưa thực hiện', count: dash.chua_thuc_hien, color: '#EAB308'},
    {label: 'Đang thực hiện', count: dash.dang_thuc_hien, color: '#F97316'},
    {label: 'Hoàn thành', count: dash.hoan_thanh, color: '#10B981'},
    {label: 'Quá hạn', count: dash.qua_han, color: '#EF4444'},
  ];

  const groupMap = new Map<string, {nhom: string; total: number; completed: number; overdue: number}>();
  for (const g of db.NHOMCONGVIEC) {
    groupMap.set(g.ten_nhom, {nhom: g.ten_nhom, total: 0, completed: 0, overdue: 0});
  }
  for (const t of active) {
    const key = t.nhom_ten || 'Công việc khác';
    if (!groupMap.has(key)) groupMap.set(key, {nhom: key, total: 0, completed: 0, overdue: 0});
    const entry = groupMap.get(key)!;
    entry.total++;
    if (t.trang_thai === 'Hoàn thành') entry.completed++;
    else if (t.ngay_het_han && t.ngay_het_han < today) entry.overdue++;
  }

  const base = new Date(`${today}T00:00:00`);
  const theo_ngay = [];
  for (let i = -3; i <= 3; i++) {
    const dt = new Date(base.getTime() + i * 86400000);
    const iso = dt.toISOString().slice(0, 10);
    const lbl = `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
    const dayTasks = active.filter((t) => t.ngay_het_han === iso);
    theo_ngay.push({
      label: lbl,
      date: iso,
      total: dayTasks.length,
      completed: dayTasks.filter((t) => t.trang_thai === 'Hoàn thành').length,
    });
  }

  // 4 tuần quanh tháng hiện tại
  const theo_tuan = [];
  for (let w = -1; w <= 2; w++) {
    const start = new Date(base.getTime() + w * 7 * 86400000);
    const end = new Date(start.getTime() + 6 * 86400000);
    const startIso = start.toISOString().slice(0, 10);
    const endIso = end.toISOString().slice(0, 10);
    const wTasks = active.filter((t) => t.ngay_het_han >= startIso && t.ngay_het_han <= endIso);
    theo_tuan.push({
      label: `${startIso.slice(8, 10)}/${startIso.slice(5, 7)}`,
      total: wTasks.length,
      completed: wTasks.filter((t) => t.trang_thai === 'Hoàn thành').length,
    });
  }

  const year = today.slice(0, 4);
  const theo_thang = [];
  for (let m = 1; m <= 12; m++) {
    const prefix = `${year}-${String(m).padStart(2, '0')}`;
    const mTasks = active.filter((t) => t.ngay_het_han && t.ngay_het_han.startsWith(prefix));
    theo_thang.push({
      label: `T${m}`,
      total: mTasks.length,
      completed: mTasks.filter((t) => t.trang_thai === 'Hoàn thành').length,
    });
  }

  return {
    tong_quan: {
      tong_so: dash.tong_so,
      hoan_thanh: dash.hoan_thanh,
      qua_han: dash.qua_han,
      ty_le_hoan_thanh: dash.ty_le_hoan_thanh,
    },
    theo_trang_thai,
    theo_nhom: Array.from(groupMap.values()),
    theo_ngay,
    theo_tuan,
    theo_thang,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '4mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({success: true, status: 'ok', timezone: 'Asia/Ho_Chi_Minh'});
  });

  // Trả về mã nguồn Apps Script, Capacitor và hướng dẫn triển khai cho trình xem trong app
  app.get('/api/deployment-bundle', (_req, res) => {
    try {
      const gasDir = path.resolve(__dirname, 'gas-backend');
      const gasFiles = fs.existsSync(gasDir)
        ? fs.readdirSync(gasDir).sort().map((name) => ({
            name,
            path: `gas-backend/${name}`,
            content: fs.readFileSync(path.join(gasDir, name), 'utf8'),
          }))
        : [];
      const capPath = path.resolve(__dirname, 'capacitor.config.json');
      const capacitorConfig = fs.existsSync(capPath) ? fs.readFileSync(capPath, 'utf8') : '';
      const guidePath = path.resolve(__dirname, 'DEPLOY_GUIDE.md');
      const deployGuide = fs.existsSync(guidePath) ? fs.readFileSync(guidePath, 'utf8') : '';
      const wfPath = path.resolve(__dirname, '.github/workflows/build-android-apk.yml');
      const apkWorkflow = fs.existsSync(wfPath) ? fs.readFileSync(wfPath, 'utf8') : '';

      res.json({
        success: true,
        data: {gasFiles, capacitorConfig, deployGuide, apkWorkflow},
      });
    } catch (err) {
      res.status(500).json({success: false, error: String(err)});
    }
  });

  // Proxy an toàn tới Google Apps Script Web App URL của người dùng
  app.post('/api/gas-proxy', async (req, res) => {
    try {
      const {url, action, token, payload} = req.body || {};
      if (!url || typeof url !== 'string' || !url.startsWith('https://script.google.com/')) {
        res.status(400).json({success: false, error: 'URL Google Apps Script không hợp lệ.'});
        return;
      }
      const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify({action, token, payload}),
        redirect: 'follow',
      });
      const text = await response.text();
      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (err) {
      res.status(502).json({
        success: false,
        error: `Không kết nối được Google Apps Script: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  });

  // Endpoint RPC thống nhất cho cơ sở dữ liệu cục bộ trên máy chủ
  app.post('/api/rpc', async (req, res) => {
    try {
      const {action, payload = {}} = req.body || {};
      let data: unknown;

      switch (action) {
        case 'getDashboard': {
          const db = readDb();
          data = computeDashboard(db);
          break;
        }
        case 'getTasks': {
          const db = readDb();
          data = db.CONGVIEC.filter((t) => !t.da_xoa);
          break;
        }
        case 'getTaskDetail': {
          const db = readDb();
          const task = db.CONGVIEC.find((t) => t.id === payload.id && !t.da_xoa);
          if (!task) throw new Error('Không tìm thấy công việc.');
          const notes = db.GHICHU.filter((n) => !n.da_xoa && n.cong_viec_id === task.id);
          data = {task, notes};
          break;
        }
        case 'addTask': {
          const input = payload.data || payload;
          if (!input.ten_cong_viec || !String(input.ten_cong_viec).trim()) {
            throw new Error('Tên công việc không được để trống.');
          }
          data = await withDbLock((db) => {
            const now = getNowHoChiMinh();
            const today = getTodayHoChiMinh();
            const status = input.trang_thai || 'Chưa thực hiện';
            const group = db.NHOMCONGVIEC.find((g) => g.ten_nhom === input.nhom_ten) || db.NHOMCONGVIEC[0];
            const task: TaskRow = {
              id: `TSK-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
              ten_cong_viec: String(input.ten_cong_viec).trim(),
              noi_dung: String(input.noi_dung || '').trim(),
              nhom_id: group.id,
              nhom_ten: input.nhom_ten || group.ten_nhom,
              ngay_bat_dau: input.ngay_bat_dau || today,
              ngay_het_han: input.ngay_het_han || input.ngay_bat_dau || today,
              muc_do_uu_tien: input.muc_do_uu_tien || 'Trung bình',
              trang_thai: status,
              tien_do: status === 'Hoàn thành' ? 100 : Math.min(100, Math.max(0, Number(input.tien_do || 0))),
              ghi_chu: String(input.ghi_chu || '').trim(),
              ngay_tao: now,
              ngay_cap_nhat: now,
              nguoi_dung_id: 'USR-01',
              da_xoa: false,
            };
            db.CONGVIEC.unshift(task);
            appendLog(db, 'CONGVIEC', task.id, 'THEM_MOI', null, task);
            return task;
          });
          break;
        }
        case 'updateTask': {
          const {id, data: patch} = payload;
          data = await withDbLock((db) => {
            const idx = db.CONGVIEC.findIndex((t) => t.id === id && !t.da_xoa);
            if (idx === -1) throw new Error('Không tìm thấy công việc cần cập nhật.');
            const prev = {...db.CONGVIEC[idx]};
            const nextStatus = patch.trang_thai ?? prev.trang_thai;
            const nextProgress =
              nextStatus === 'Hoàn thành'
                ? 100
                : patch.tien_do !== undefined
                  ? Math.min(100, Math.max(0, Number(patch.tien_do)))
                  : prev.tien_do;
            const group = db.NHOMCONGVIEC.find((g) => g.ten_nhom === (patch.nhom_ten ?? prev.nhom_ten));
            const updated: TaskRow = {
              ...prev,
              ...patch,
              id: prev.id,
              nhom_id: group ? group.id : prev.nhom_id,
              trang_thai: nextStatus,
              tien_do: nextProgress,
              ngay_cap_nhat: getNowHoChiMinh(),
            };
            db.CONGVIEC[idx] = updated;
            appendLog(db, 'CONGVIEC', id, 'CAP_NHAT', prev, updated);
            return updated;
          });
          break;
        }
        case 'deleteTask': {
          const {id} = payload;
          data = await withDbLock((db) => {
            const idx = db.CONGVIEC.findIndex((t) => t.id === id && !t.da_xoa);
            if (idx === -1) throw new Error('Không tìm thấy công việc cần xóa.');
            const prev = {...db.CONGVIEC[idx]};
            db.CONGVIEC[idx].da_xoa = true;
            db.CONGVIEC[idx].ngay_cap_nhat = getNowHoChiMinh();
            appendLog(db, 'CONGVIEC', id, 'XOA_MEM', prev, {da_xoa: true});
            return {deleted: true, id};
          });
          break;
        }
        case 'searchTasks': {
          const db = readDb();
          const q = String(payload.keyword || '').trim().toLowerCase();
          data = db.CONGVIEC.filter(
            (t) =>
              !t.da_xoa &&
              (!q ||
                t.ten_cong_viec.toLowerCase().includes(q) ||
                t.noi_dung.toLowerCase().includes(q) ||
                t.nhom_ten.toLowerCase().includes(q))
          );
          break;
        }
        case 'filterTasks': {
          const db = readDb();
          const f = payload.filters || payload;
          const q = String(f.keyword || '').trim().toLowerCase();
          const today = getTodayHoChiMinh();
          const items = db.CONGVIEC.filter((t) => {
            if (t.da_xoa) return false;
            if (q && !t.ten_cong_viec.toLowerCase().includes(q) && !t.noi_dung.toLowerCase().includes(q)) return false;
            if (f.trang_thai && f.trang_thai !== 'all' && t.trang_thai !== f.trang_thai) return false;
            if (f.nhom_ten && f.nhom_ten !== 'all' && t.nhom_ten !== f.nhom_ten) return false;
            if (f.muc_do_uu_tien && f.muc_do_uu_tien !== 'all' && t.muc_do_uu_tien !== f.muc_do_uu_tien) return false;
            if (f.qua_han_only && !(t.ngay_het_han < today && t.trang_thai !== 'Hoàn thành')) return false;
            if (f.thoi_gian === 'today' && t.ngay_het_han !== today) return false;
            return true;
          });
          const weight: Record<string, number> = {'Khẩn cấp': 4, Cao: 3, 'Trung bình': 2, Thấp: 1};
          const sortBy = f.sort_by || 'ngay_het_han';
          const asc = f.sort_order !== 'desc';
          items.sort((a, b) => {
            const cmp =
              sortBy === 'muc_do_uu_tien'
                ? (weight[a.muc_do_uu_tien] || 0) - (weight[b.muc_do_uu_tien] || 0)
                : String(a[sortBy as keyof TaskRow] || '').localeCompare(String(b[sortBy as keyof TaskRow] || ''));
            return asc ? cmp : -cmp;
          });
          data = items;
          break;
        }
        case 'getCalendarData': {
          const db = readDb();
          const m = Number(payload.month);
          const y = Number(payload.year);
          const prefix = `${y}-${String(m).padStart(2, '0')}`;
          const items = db.CONGVIEC.filter((t) => !t.da_xoa && t.ngay_het_han.startsWith(prefix));
          data = {month: m, year: y, items};
          break;
        }
        case 'getStatistics': {
          const db = readDb();
          data = computeStatistics(db);
          break;
        }
        case 'getNotes': {
          const db = readDb();
          const taskMap = new Map(db.CONGVIEC.map((t) => [t.id, t.ten_cong_viec]));
          data = db.GHICHU.filter((n) => !n.da_xoa).map((n) => ({
            ...n,
            cong_viec_ten: n.cong_viec_id ? taskMap.get(n.cong_viec_id) || '' : '',
          }));
          break;
        }
        case 'addNote': {
          const input = payload.data || payload;
          if (!input.tieu_de || !String(input.tieu_de).trim()) {
            throw new Error('Tiêu đề ghi chú không được để trống.');
          }
          data = await withDbLock((db) => {
            const now = getNowHoChiMinh();
            const note: NoteRow = {
              id: `NOTE-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
              cong_viec_id: input.cong_viec_id || '',
              tieu_de: String(input.tieu_de).trim(),
              noi_dung: String(input.noi_dung || '').trim(),
              ngay_tao: now,
              ngay_cap_nhat: now,
              da_xoa: false,
            };
            db.GHICHU.unshift(note);
            appendLog(db, 'GHICHU', note.id, 'THEM_MOI', null, note);
            return note;
          });
          break;
        }
        case 'updateNote': {
          const {id, data: patch} = payload;
          data = await withDbLock((db) => {
            const idx = db.GHICHU.findIndex((n) => n.id === id && !n.da_xoa);
            if (idx === -1) throw new Error('Không tìm thấy ghi chú.');
            const prev = {...db.GHICHU[idx]};
            const updated: NoteRow = {
              ...prev,
              ...patch,
              id: prev.id,
              ngay_cap_nhat: getNowHoChiMinh(),
            };
            db.GHICHU[idx] = updated;
            appendLog(db, 'GHICHU', id, 'CAP_NHAT', prev, updated);
            return updated;
          });
          break;
        }
        case 'deleteNote': {
          const {id} = payload;
          data = await withDbLock((db) => {
            const idx = db.GHICHU.findIndex((n) => n.id === id && !n.da_xoa);
            if (idx === -1) throw new Error('Không tìm thấy ghi chú để xóa.');
            db.GHICHU[idx].da_xoa = true;
            appendLog(db, 'GHICHU', id, 'XOA_MEM', db.GHICHU[idx], {da_xoa: true});
            return {deleted: true, id};
          });
          break;
        }
        case 'getReminders': {
          const db = readDb();
          data = computeReminders(db);
          break;
        }
        case 'getSettings': {
          const db = readDb();
          data = db.CAIDAT;
          break;
        }
        case 'updateSettings': {
          const patch = payload.data || payload;
          data = await withDbLock((db) => {
            db.CAIDAT = {...db.CAIDAT, ...patch};
            appendLog(db, 'CAIDAT', 'SETTINGS', 'CAP_NHAT', null, patch);
            return db.CAIDAT;
          });
          break;
        }
        case 'getProfile': {
          const db = readDb();
          const u = db.NGUOIDUNG[0];
          data = {
            id: u.id,
            ho_ten: u.ho_ten,
            email: u.email,
            anh_dai_dien: u.anh_dai_dien,
            vai_tro: u.vai_tro,
            ngay_tao: u.ngay_tao,
            co_mat_khau: Boolean(u.mat_khau_hash),
          };
          break;
        }
        case 'updateProfile': {
          const patch = payload.data || payload;
          data = await withDbLock((db) => {
            const u = db.NGUOIDUNG[0];
            if (patch.ho_ten !== undefined) u.ho_ten = String(patch.ho_ten).trim() || u.ho_ten;
            if (patch.email !== undefined) u.email = String(patch.email).trim();
            if (patch.anh_dai_dien !== undefined) u.anh_dai_dien = String(patch.anh_dai_dien);
            if (patch.mat_khau_moi) {
              u.mat_khau_hash = hashPassword(String(patch.mat_khau_moi));
              db.CAIDAT.yeu_cau_mat_khau = true;
            }
            appendLog(db, 'NGUOIDUNG', u.id, 'CAP_NHAT_HO_SO', null, {ho_ten: u.ho_ten, email: u.email});
            return {
              id: u.id,
              ho_ten: u.ho_ten,
              email: u.email,
              anh_dai_dien: u.anh_dai_dien,
              vai_tro: u.vai_tro,
              ngay_tao: u.ngay_tao,
              co_mat_khau: Boolean(u.mat_khau_hash),
            };
          });
          break;
        }
        case 'verifyPassword': {
          const db = readDb();
          const u = db.NGUOIDUNG[0];
          if (!db.CAIDAT.yeu_cau_mat_khau || !u.mat_khau_hash) {
            data = {verified: true};
          } else {
            data = {verified: verifyPasswordHash(String(payload.password || ''), u.mat_khau_hash)};
          }
          break;
        }
        case 'getLogs': {
          const db = readDb();
          data = db.NHATKY.slice(0, 50);
          break;
        }
        case 'exportBackup': {
          const db = readDb();
          data = {
            version: '1.0.0',
            exported_at: getNowHoChiMinh(),
            CONGVIEC: db.CONGVIEC.filter((t) => !t.da_xoa),
            NHOMCONGVIEC: db.NHOMCONGVIEC,
            GHICHU: db.GHICHU.filter((n) => !n.da_xoa),
            NHACNHO: db.NHACNHO,
            NGUOIDUNG: db.NGUOIDUNG.map(({mat_khau_hash: _ignored, ...rest}) => rest),
            CAIDAT: db.CAIDAT,
          };
          break;
        }
        case 'restoreBackup': {
          const backup = payload.backup || payload;
          if (!backup || !Array.isArray(backup.CONGVIEC)) {
            throw new Error('Dữ liệu khôi phục không hợp lệ.');
          }
          data = await withDbLock((db) => {
            const existingIds = new Set(db.CONGVIEC.map((t) => t.id));
            let addedTasks = 0;
            for (const t of backup.CONGVIEC) {
              if (t && t.ten_cong_viec && !existingIds.has(t.id)) {
                db.CONGVIEC.push({...t, da_xoa: false});
                addedTasks++;
              }
            }
            if (Array.isArray(backup.GHICHU)) {
              const existingNoteIds = new Set(db.GHICHU.map((n) => n.id));
              for (const n of backup.GHICHU) {
                if (n && n.tieu_de && !existingNoteIds.has(n.id)) {
                  db.GHICHU.push({...n, da_xoa: false});
                }
              }
            }
            appendLog(db, 'SYSTEM', 'RESTORE', 'KHOI_PHUC', null, {addedTasks});
            return {restoredTasks: addedTasks};
          });
          break;
        }
        default:
          res.status(400).json({success: false, error: `Action không hợp lệ: ${action}`});
          return;
      }

      res.json({success: true, data, source: 'local_server'});
    } catch (err) {
      res.status(400).json({
        success: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MY TASK server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
