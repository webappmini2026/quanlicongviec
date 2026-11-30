/**
 * MY TASK - Code.gs
 * Điểm vào Google Apps Script Web App API (doGet / doPost).
 * Hỗ trợ xác thực token bảo mật, định tuyến tất cả API và sao lưu/khôi phục dữ liệu.
 */

function doGet(e) {
  return handleRequest_(e, 'GET');
}

function doPost(e) {
  return handleRequest_(e, 'POST');
}

function handleRequest_(e, method) {
  try {
    var params = (e && e.parameter) || {};
    var body = {};
    if (method === 'POST' && e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }

    var action = body.action || params.action || 'getDashboard';
    var token = body.token || params.token || '';
    var expectedToken = getApiToken_();

    if (action !== 'ping' && token !== expectedToken) {
      return jsonResponse_({
        success: false,
        error: 'Token xác thực không hợp lệ hoặc thiếu quyền truy cập.',
      });
    }

    var payload = body.payload || body;
    var result = dispatchAction_(action, payload, params);

    return jsonResponse_({
      success: true,
      data: result,
      source: 'google_sheets',
    });
  } catch (err) {
    return jsonResponse_({
      success: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function dispatchAction_(action, payload, params) {
  switch (action) {
    case 'ping':
      return { status: 'ok', app: CONFIG.APP_NAME, time: nowFormatted_() };
    case 'init':
      return initializeDatabase();
    case 'getDashboard':
      return getDashboard();
    case 'getTasks':
      return getTasks();
    case 'addTask':
      return addTask(payload.data || payload);
    case 'updateTask':
      return updateTask(payload.id || params.id, payload.data || payload);
    case 'deleteTask':
      return deleteTask(payload.id || params.id);
    case 'getTaskDetail':
      return getTaskDetail(payload.id || params.id);
    case 'searchTasks':
      return searchTasks(payload.keyword !== undefined ? payload.keyword : params.keyword);
    case 'filterTasks':
      return filterTasks(payload.filters || payload);
    case 'getCalendarData':
      return getCalendarData(
        payload.month || params.month || new Date().getMonth() + 1,
        payload.year || params.year || new Date().getFullYear()
      );
    case 'getStatistics':
      return getStatistics();
    case 'getNotes':
      return getNotes();
    case 'addNote':
      return addNote(payload.data || payload);
    case 'updateNote':
      return updateNote(payload.id || params.id, payload.data || payload);
    case 'deleteNote':
      return deleteNote(payload.id || params.id);
    case 'getReminders':
      return getReminders();
    case 'getSettings':
      return getSettingsMap_();
    case 'updateSettings':
      return updateSettings(payload.data || payload);
    case 'getProfile':
      return getProfile_();
    case 'updateProfile':
      return updateProfile_(payload.data || payload);
    case 'exportExcel':
      return exportExcel();
    case 'exportPDF':
      return exportPDF();
    case 'exportBackup':
      return {
        version: '1.0.0',
        exported_at: nowFormatted_(),
        CONGVIEC: getTasks(),
        GHICHU: getNotes(),
        CAIDAT: getSettingsMap_(),
      };
    case 'restoreBackup':
      return restoreBackup_(payload.backup || payload);
    default:
      throw new Error('API action không được hỗ trợ: ' + action);
  }
}

function getProfile_() {
  var users = readSheetObjects_(CONFIG.SHEETS.NGUOIDUNG);
  if (users.length === 0) {
    initializeDatabase();
    users = readSheetObjects_(CONFIG.SHEETS.NGUOIDUNG);
  }
  var u = users[0];
  delete u._rowIndex;
  delete u.mat_khau_hash;
  return u;
}

function updateProfile_(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var users = readSheetObjects_(CONFIG.SHEETS.NGUOIDUNG);
    if (users.length === 0) throw new Error('Không tìm thấy hồ sơ người dùng.');
    var u = users[0];
    var sheet = getSheet_(CONFIG.SHEETS.NGUOIDUNG);
    if (data.ho_ten !== undefined) sheet.getRange(u._rowIndex, 2).setValue(String(data.ho_ten));
    if (data.email !== undefined) sheet.getRange(u._rowIndex, 3).setValue(String(data.email));
    if (data.anh_dai_dien !== undefined) sheet.getRange(u._rowIndex, 4).setValue(String(data.anh_dai_dien));
    if (data.mat_khau_moi) {
      var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(data.mat_khau_moi));
      var hash = digest.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
      sheet.getRange(u._rowIndex, 6).setValue(hash);
    }
    writeAuditLog_('NGUOIDUNG', u.id, 'CAP_NHAT_HO_SO', null, { ho_ten: data.ho_ten, email: data.email });
    return getProfile_();
  } finally {
    lock.releaseLock();
  }
}

function restoreBackup_(backup) {
  if (!backup || !Array.isArray(backup.CONGVIEC)) {
    throw new Error('Tệp sao lưu không hợp lệ.');
  }
  for (var i = 0; i < backup.CONGVIEC.length; i++) {
    addTask(backup.CONGVIEC[i]);
  }
  if (Array.isArray(backup.GHICHU)) {
    for (var j = 0; j < backup.GHICHU.length; j++) {
      addNote(backup.GHICHU[j]);
    }
  }
  return { restoredTasks: backup.CONGVIEC.length };
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
