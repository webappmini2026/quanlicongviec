import type {
  ApiResponse,
  AppSettings,
  BackupPayload,
  DashboardSummary,
  NoteItem,
  ReminderItem,
  StatisticsData,
  TaskFilters,
  TaskItem,
  UserProfile,
} from '../types';

const GAS_CONFIG_KEY = 'mytask_gas_connection_v1';
const CACHE_PREFIX = 'mytask_cache_';

export interface GasConnectionConfig {
  url: string;
  token: string;
  useDirectFetch?: boolean;
}

export function getGasConfig(): GasConnectionConfig {
  try {
    const raw = localStorage.getItem(GAS_CONFIG_KEY);
    if (!raw) return {url: '', token: ''};
    return JSON.parse(raw) as GasConnectionConfig;
  } catch {
    return {url: '', token: ''};
  }
}

export function saveGasConfig(cfg: GasConnectionConfig) {
  localStorage.setItem(GAS_CONFIG_KEY, JSON.stringify(cfg));
}

function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, val: T) {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
}

async function callRpc<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const gas = getGasConfig();
  const isGasConnected = Boolean(gas.url && gas.url.startsWith('https://script.google.com/'));

  if (!navigator.onLine) {
    const cached = readCache<T>(action);
    if (cached !== null) return cached;
    throw new Error('Thiết bị đang ngoại tuyến. Vui lòng kiểm tra kết nối Internet.');
  }

  let res: Response;
  if (isGasConnected) {
    // Trong môi trường web ưu tiên proxy để tránh CORS, trên Capacitor Android APK có thể gọi trực tiếp
    const isNativeCapacitor =
      window.location.protocol === 'capacitor:' || window.location.protocol === 'https:' && !window.location.origin.includes('localhost') && gas.useDirectFetch;

    if (isNativeCapacitor) {
      res = await fetch(gas.url, {
        method: 'POST',
        headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify({action, token: gas.token, payload}),
      });
    } else {
      try {
        res = await fetch('/api/gas-proxy', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({url: gas.url, action, token: gas.token, payload}),
        });
      } catch {
        // Fallback gọi trực tiếp nếu chạy tĩnh trên Capacitor không có Express server
        res = await fetch(gas.url, {
          method: 'POST',
          headers: {'Content-Type': 'text/plain;charset=utf-8'},
          body: JSON.stringify({action, token: gas.token, payload}),
        });
      }
    }
  } else {
    res = await fetch('/api/rpc', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({action, payload}),
    });
  }

  if (!res.ok) {
    throw new Error(`Máy chủ phản hồi lỗi HTTP ${res.status}`);
  }

  const json = (await res.json()) as ApiResponse<T>;
  if (!json.success) {
    throw new Error(json.error || 'Yêu cầu thất bại.');
  }

  if (['getDashboard', 'getTasks', 'getStatistics', 'getNotes', 'getReminders', 'getSettings', 'getProfile'].includes(action)) {
    writeCache(action, json.data);
  }
  return json.data as T;
}

export const api = {
  isGasMode: () => {
    const cfg = getGasConfig();
    return Boolean(cfg.url && cfg.url.startsWith('https://script.google.com/'));
  },

  testGasConnection: async (url: string, token: string) => {
    const res = await fetch('/api/gas-proxy', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({url, action: 'getDashboard', token, payload: {}}),
    });
    const json = (await res.json()) as ApiResponse<DashboardSummary>;
    if (!json.success) throw new Error(json.error || 'Không thể xác thực với Apps Script.');
    return json.data;
  },

  getDashboard: () => callRpc<DashboardSummary>('getDashboard'),
  getTasks: () => callRpc<TaskItem[]>('getTasks'),
  getTaskDetail: (id: string) => callRpc<{task: TaskItem; notes: NoteItem[]}>('getTaskDetail', {id}),
  addTask: (data: Partial<TaskItem>) => callRpc<TaskItem>('addTask', {data}),
  updateTask: (id: string, data: Partial<TaskItem>) => callRpc<TaskItem>('updateTask', {id, data}),
  deleteTask: (id: string) => callRpc<{deleted: boolean; id: string}>('deleteTask', {id}),
  searchTasks: (keyword: string) => callRpc<TaskItem[]>('searchTasks', {keyword}),
  filterTasks: (filters: TaskFilters) => callRpc<TaskItem[]>('filterTasks', {filters}),
  getCalendarData: (month: number, year: number) =>
    callRpc<{month: number; year: number; items: TaskItem[]}>('getCalendarData', {month, year}),
  getStatistics: () => callRpc<StatisticsData>('getStatistics'),
  getNotes: () => callRpc<NoteItem[]>('getNotes'),
  addNote: (data: Partial<NoteItem>) => callRpc<NoteItem>('addNote', {data}),
  updateNote: (id: string, data: Partial<NoteItem>) => callRpc<NoteItem>('updateNote', {id, data}),
  deleteNote: (id: string) => callRpc<{deleted: boolean; id: string}>('deleteNote', {id}),
  getReminders: () => callRpc<ReminderItem[]>('getReminders'),
  getSettings: () => callRpc<AppSettings>('getSettings'),
  updateSettings: (data: Partial<AppSettings>) => callRpc<AppSettings>('updateSettings', {data}),
  getProfile: () => callRpc<UserProfile & {co_mat_khau?: boolean}>('getProfile'),
  updateProfile: (data: Partial<UserProfile> & {mat_khau_moi?: string}) =>
    callRpc<UserProfile & {co_mat_khau?: boolean}>('updateProfile', {data}),
  verifyPassword: (password: string) => callRpc<{verified: boolean}>('verifyPassword', {password}),
  exportBackup: () => callRpc<BackupPayload>('exportBackup'),
  restoreBackup: (backup: BackupPayload) => callRpc<{restoredTasks: number}>('restoreBackup', {backup}),
  getDeploymentBundle: async () => {
    const res = await fetch('/api/deployment-bundle');
    const json = (await res.json()) as ApiResponse<{
      gasFiles: Array<{name: string; path: string; content: string}>;
      capacitorConfig: string;
      deployGuide: string;
      apkWorkflow?: string;
    }>;
    if (!json.success || !json.data) throw new Error(json.error || 'Không tải được mã nguồn.');
    return json.data;
  },
};
