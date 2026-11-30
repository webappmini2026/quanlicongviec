/**
 * MY TASK - Database.gs
 * Khởi tạo 7 sheet, đọc/ghi an toàn với LockService và ghi nhật ký NHATKY.
 */

function initializeDatabase() {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getSpreadsheet_();
    var sheetNames = Object.keys(CONFIG.SHEETS);
    for (var i = 0; i < sheetNames.length; i++) {
      var name = CONFIG.SHEETS[sheetNames[i]];
      var sheet = ss.getSheetByName(name);
      if (!sheet) {
        sheet = ss.insertSheet(name);
      }
      var headers = CONFIG.HEADERS[name];
      if (sheet.getLastRow() === 0) {
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        sheet.getRange(1, 1, 1, headers.length)
          .setFontWeight('bold')
          .setBackground('#1E40AF')
          .setFontColor('#FFFFFF');
        sheet.setFrozenRows(1);
      }
    }

    // Khởi tạo nhóm công việc mặc định nếu chưa có
    var groupSheet = ss.getSheetByName(CONFIG.SHEETS.NHOMCONGVIEC);
    if (groupSheet.getLastRow() <= 1) {
      groupSheet.getRange(2, 1, CONFIG.DEFAULT_GROUPS.length, 4).setValues(CONFIG.DEFAULT_GROUPS);
    }

    // Khởi tạo người dùng chủ sở hữu mặc định
    var userSheet = ss.getSheetByName(CONFIG.SHEETS.NGUOIDUNG);
    if (userSheet.getLastRow() <= 1) {
      var ownerEmail = Session.getEffectiveUser().getEmail() || 'user@mytask.local';
      userSheet.appendRow([
        'USR-01',
        'Người dùng MY TASK',
        ownerEmail,
        '',
        'owner',
        '',
        nowFormatted_(),
      ]);
    }

    // Khởi tạo cài đặt mặc định
    var settingSheet = ss.getSheetByName(CONFIG.SHEETS.CAIDAT);
    if (settingSheet.getLastRow() <= 1) {
      var defaults = [
        ['theme', 'light', nowFormatted_()],
        ['nhac_truoc_3_ngay', 'true', nowFormatted_()],
        ['nhac_truoc_1_ngay', 'true', nowFormatted_()],
        ['nhac_dung_han', 'true', nowFormatted_()],
        ['canh_bao_qua_han', 'true', nowFormatted_()],
        ['nhac_chua_hoan_thanh', 'true', nowFormatted_()],
        ['gio_nhac_nho', '08:00', nowFormatted_()],
        ['gui_email_nhac_nho', 'true', nowFormatted_()],
        ['email_nhan_thong_bao', Session.getEffectiveUser().getEmail() || '', nowFormatted_()],
        ['yeu_cau_mat_khau', 'false', nowFormatted_()],
      ];
      settingSheet.getRange(2, 1, defaults.length, 3).setValues(defaults);
    }

    return { initialized: true, apiToken: getApiToken_() };
  } finally {
    lock.releaseLock();
  }
}

function getSheet_(name) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    initializeDatabase();
    sheet = ss.getSheetByName(name);
  }
  return sheet;
}

function readSheetObjects_(sheetName) {
  var sheet = getSheet_(sheetName);
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return [];

  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var key = String(headers[c]);
      var val = values[r][c];
      if ((key === 'ngay_bat_dau' || key === 'ngay_het_han') && val) {
        val = normalizeDateToIso_(val);
      }
      obj[key] = val;
    }
    obj._rowIndex = r + 1;
    rows.push(obj);
  }
  return rows;
}

function writeAuditLog_(doiTuong, doiTuongId, hanhDong, duLieuCu, duLieuMoi) {
  var sheet = getSheet_(CONFIG.SHEETS.NHATKY);
  var id = 'LOG-' + Utilities.getUuid().slice(0, 8).toUpperCase();
  sheet.appendRow([
    id,
    doiTuong,
    doiTuongId,
    hanhDong,
    duLieuCu ? JSON.stringify(duLieuCu) : '',
    duLieuMoi ? JSON.stringify(duLieuMoi) : '',
    nowFormatted_(),
  ]);
}

function generateId_(prefix) {
  var stamp = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyMMddHHmmss');
  var rand = Math.floor(100 + Math.random() * 900);
  return prefix + '-' + stamp + '-' + rand;
}
