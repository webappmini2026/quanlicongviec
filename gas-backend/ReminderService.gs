/**
 * MY TASK - ReminderService.gs
 * Kiểm tra hạn công việc, lưu sheet NHACNHO và gửi Email theo Trigger hàng ngày.
 */

function getSettingsMap_() {
  var rows = readSheetObjects_(CONFIG.SHEETS.CAIDAT);
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    map[rows[i].khoa] = rows[i].gia_tri;
  }
  return map;
}

function updateSettings(data) {
  if (!data || typeof data !== 'object') throw new Error('Dữ liệu cài đặt không hợp lệ.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheet_(CONFIG.SHEETS.CAIDAT);
    var rows = readSheetObjects_(CONFIG.SHEETS.CAIDAT);
    var now = nowFormatted_();
    var keys = Object.keys(data);

    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'gas_web_app_url' || k === 'gas_api_token') continue;
      var val = String(data[k]);
      var foundRow = -1;
      for (var r = 0; r < rows.length; r++) {
        if (rows[r].khoa === k) {
          foundRow = rows[r]._rowIndex;
          break;
        }
      }
      if (foundRow > 0) {
        sheet.getRange(foundRow, 2, 1, 2).setValues([[val, now]]);
      } else {
        sheet.appendRow([k, val, now]);
      }
    }

    if (data.gio_nhac_nho) {
      setupReminderTrigger(String(data.gio_nhac_nho));
    }

    writeAuditLog_('CAIDAT', 'SETTINGS', 'CAP_NHAT', null, data);
    return getSettingsMap_();
  } finally {
    lock.releaseLock();
  }
}

function diffDaysIso_(dueIso, todayIso) {
  var d1 = new Date(dueIso + 'T00:00:00');
  var d2 = new Date(todayIso + 'T00:00:00');
  return Math.round((d1.getTime() - d2.getTime()) / 86400000);
}

function getReminders() {
  var tasks = getTasks();
  var settings = getSettingsMap_();
  var today = todayIso_();
  var reminders = [];

  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    if (t.trang_thai === 'Hoàn thành' || !t.ngay_het_han) continue;
    var diff = diffDaysIso_(t.ngay_het_han, today);
    var loai = '';
    var tieuDe = '';
    var noiDung = '';
    var mucDo = 'info';

    if (diff < 0 && settings.canh_bao_qua_han !== 'false') {
      loai = 'qua_han';
      tieuDe = 'Công việc đã quá hạn ' + Math.abs(diff) + ' ngày';
      noiDung = '"' + t.ten_cong_viec + '" hết hạn ngày ' + t.ngay_het_han + ' (tiến độ ' + t.tien_do + '%).';
      mucDo = 'danger';
    } else if (diff === 0 && settings.nhac_dung_han !== 'false') {
      loai = 'dung_han';
      tieuDe = 'Đến hạn hôm nay';
      noiDung = '"' + t.ten_cong_viec + '" cần hoàn thành trong hôm nay.';
      mucDo = 'warning';
    } else if (diff === 1 && settings.nhac_truoc_1_ngay !== 'false') {
      loai = 'truoc_1_ngay';
      tieuDe = 'Còn 1 ngày đến hạn';
      noiDung = '"' + t.ten_cong_viec + '" sẽ hết hạn vào ngày mai (' + t.ngay_het_han + ').';
      mucDo = 'warning';
    } else if (diff <= 3 && diff > 1 && settings.nhac_truoc_3_ngay !== 'false') {
      loai = 'truoc_3_ngay';
      tieuDe = 'Sắp đến hạn (' + diff + ' ngày nữa)';
      noiDung = '"' + t.ten_cong_viec + '" sẽ hết hạn vào ' + t.ngay_het_han + '.';
      mucDo = 'info';
    } else if (t.trang_thai === 'Chưa thực hiện' && settings.nhac_chua_hoan_thanh !== 'false') {
      loai = 'chua_hoan_thanh';
      tieuDe = 'Công việc chưa bắt đầu';
      noiDung = '"' + t.ten_cong_viec + '" hiện ở trạng thái Chưa thực hiện.';
      mucDo = 'info';
    }

    if (loai) {
      reminders.push({
        id: 'REM-' + t.id + '-' + loai,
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
        ngay_tao: nowFormatted_(),
      });
    }
  }
  return reminders;
}

/**
 * Hàm chạy tự động theo Trigger Google Apps Script để ghi NHACNHO & gửi Email.
 */
function runDailyReminderCheck() {
  var reminders = getReminders();
  var settings = getSettingsMap_();
  var email = settings.email_nhan_thong_bao || Session.getEffectiveUser().getEmail();
  var sendEmail = settings.gui_email_nhac_nho === 'true' && email;

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheet_(CONFIG.SHEETS.NHACNHO);
    var now = nowFormatted_();
    var urgentItems = [];

    for (var i = 0; i < reminders.length; i++) {
      var r = reminders[i];
      if (r.loai_nhac !== 'chua_hoan_thanh') {
        urgentItems.push(r);
      }
      sheet.appendRow([
        r.id,
        r.cong_viec_id,
        r.ten_cong_viec,
        r.ngay_het_han,
        r.loai_nhac,
        r.tieu_de,
        r.noi_dung,
        r.muc_do,
        'false',
        sendEmail ? 'true' : 'false',
        now,
      ]);
    }

    if (sendEmail && urgentItems.length > 0) {
      var htmlList = urgentItems
        .map(function (item) {
          return (
            '<li style="margin-bottom:8px;"><strong>[' +
            item.tieu_de +
            ']</strong> ' +
            item.noi_dung +
            '</li>'
          );
        })
        .join('');
      var htmlBody =
        '<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">' +
        '<h2 style="color:#1d4ed8;margin-top:0;">MY TASK – Nhắc nhở công việc (' +
        todayIso_() +
        ')</h2>' +
        '<p>Bạn có <strong>' +
        urgentItems.length +
        '</strong> công việc cần chú ý:</p>' +
        '<ul>' +
        htmlList +
        '</ul>' +
        '<p style="color:#64748b;font-size:12px;">Email tự động từ hệ thống Google Apps Script MY TASK.</p>' +
        '</div>';

      MailApp.sendEmail({
        to: email,
        subject: '[MY TASK] Có ' + urgentItems.length + ' nhắc nhở công việc cần xử lý',
        htmlBody: htmlBody,
      });
    }
  } finally {
    lock.releaseLock();
  }
}

function setupReminderTrigger(timeStr) {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'runDailyReminderCheck') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  var hour = 8;
  if (timeStr && /^\d{2}:\d{2}$/.test(timeStr)) {
    hour = parseInt(timeStr.split(':')[0], 10);
  }
  ScriptApp.newTrigger('runDailyReminderCheck')
    .timeBased()
    .everyDays(1)
    .atHour(hour)
    .inTimezone(CONFIG.TIMEZONE)
    .create();
}
