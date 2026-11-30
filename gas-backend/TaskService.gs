/**
 * MY TASK - TaskService.gs
 * CRUD Công việc, Ghi chú, Nhóm công việc, Tìm kiếm, Lọc và Sắp xếp.
 */

function validateTaskPayload_(data, isCreate) {
  if (!data || typeof data !== 'object') {
    throw new Error('Dữ liệu công việc không hợp lệ.');
  }
  if (isCreate && (!data.ten_cong_viec || String(data.ten_cong_viec).trim() === '')) {
    throw new Error('Tên công việc không được để trống.');
  }
  var validPriorities = ['Thấp', 'Trung bình', 'Cao', 'Khẩn cấp'];
  if (data.muc_do_uu_tien && validPriorities.indexOf(data.muc_do_uu_tien) === -1) {
    throw new Error('Mức độ ưu tiên không hợp lệ.');
  }
  var validStatuses = ['Chưa thực hiện', 'Đang thực hiện', 'Hoàn thành', 'Tạm dừng'];
  if (data.trang_thai && validStatuses.indexOf(data.trang_thai) === -1) {
    throw new Error('Trạng thái công việc không hợp lệ.');
  }
  if (data.tien_do !== undefined) {
    var progress = Number(data.tien_do);
    if (isNaN(progress) || progress < 0 || progress > 100) {
      throw new Error('Tiến độ phải nằm trong khoảng 0 đến 100%.');
    }
  }
}

function getTasks() {
  var rows = readSheetObjects_(CONFIG.SHEETS.CONGVIEC);
  return rows
    .filter(function (item) {
      return String(item.da_xoa) !== 'true';
    })
    .map(function (item) {
      delete item._rowIndex;
      item.tien_do = Number(item.tien_do || 0);
      return item;
    });
}

function getTaskDetail(id) {
  if (!id) throw new Error('Thiếu ID công việc.');
  var tasks = getTasks();
  var found = null;
  for (var i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) {
      found = tasks[i];
      break;
    }
  }
  if (!found) throw new Error('Không tìm thấy công việc: ' + id);
  var notes = getNotes().filter(function (n) {
    return n.cong_viec_id === id;
  });
  return { task: found, notes: notes };
}

function addTask(data) {
  validateTaskPayload_(data, true);
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheet_(CONFIG.SHEETS.CONGVIEC);
    var id = generateId_('TSK');
    var now = nowFormatted_();
    var startDate = normalizeDateToIso_(data.ngay_bat_dau) || todayIso_();
    var dueDate = normalizeDateToIso_(data.ngay_het_han) || startDate;
    var status = data.trang_thai || 'Chưa thực hiện';
    var progress = status === 'Hoàn thành' ? 100 : Number(data.tien_do || 0);
    var groupName = data.nhom_ten || 'Công việc cá nhân';
    var groupId = data.nhom_id || mapGroupNameToId_(groupName);

    var row = [
      id,
      String(data.ten_cong_viec).trim(),
      String(data.noi_dung || '').trim(),
      groupId,
      groupName,
      startDate,
      dueDate,
      data.muc_do_uu_tien || 'Trung bình',
      status,
      progress,
      String(data.ghi_chu || '').trim(),
      now,
      now,
      data.nguoi_dung_id || 'USR-01',
      'false',
    ];
    sheet.appendRow(row);

    var created = {
      id: id,
      ten_cong_viec: row[1],
      noi_dung: row[2],
      nhom_id: groupId,
      nhom_ten: groupName,
      ngay_bat_dau: startDate,
      ngay_het_han: dueDate,
      muc_do_uu_tien: row[7],
      trang_thai: status,
      tien_do: progress,
      ghi_chu: row[10],
      ngay_tao: now,
      ngay_cap_nhat: now,
      nguoi_dung_id: row[13],
    };
    writeAuditLog_('CONGVIEC', id, 'THEM_MOI', null, created);
    return created;
  } finally {
    lock.releaseLock();
  }
}

function updateTask(id, data) {
  if (!id) throw new Error('Thiếu ID công việc cần cập nhật.');
  validateTaskPayload_(data, false);
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var rows = readSheetObjects_(CONFIG.SHEETS.CONGVIEC);
    var target = null;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === id && String(rows[i].da_xoa) !== 'true') {
        target = rows[i];
        break;
      }
    }
    if (!target) throw new Error('Không tìm thấy công việc cần cập nhật.');

    var oldSnapshot = JSON.parse(JSON.stringify(target));
    delete oldSnapshot._rowIndex;

    var nextStatus = data.trang_thai !== undefined ? data.trang_thai : target.trang_thai;
    var nextProgress = data.tien_do !== undefined ? Number(data.tien_do) : Number(target.tien_do || 0);
    if (nextStatus === 'Hoàn thành') nextProgress = 100;
    var nextGroupName = data.nhom_ten !== undefined ? data.nhom_ten : target.nhom_ten;
    var nextGroupId = data.nhom_id !== undefined ? data.nhom_id : mapGroupNameToId_(nextGroupName);
    var now = nowFormatted_();

    var updatedRow = [
      target.id,
      data.ten_cong_viec !== undefined ? String(data.ten_cong_viec).trim() : target.ten_cong_viec,
      data.noi_dung !== undefined ? String(data.noi_dung).trim() : target.noi_dung,
      nextGroupId,
      nextGroupName,
      data.ngay_bat_dau !== undefined ? normalizeDateToIso_(data.ngay_bat_dau) : target.ngay_bat_dau,
      data.ngay_het_han !== undefined ? normalizeDateToIso_(data.ngay_het_han) : target.ngay_het_han,
      data.muc_do_uu_tien !== undefined ? data.muc_do_uu_tien : target.muc_do_uu_tien,
      nextStatus,
      nextProgress,
      data.ghi_chu !== undefined ? String(data.ghi_chu).trim() : target.ghi_chu,
      target.ngay_tao,
      now,
      target.nguoi_dung_id || 'USR-01',
      'false',
    ];

    var sheet = getSheet_(CONFIG.SHEETS.CONGVIEC);
    sheet.getRange(target._rowIndex, 1, 1, updatedRow.length).setValues([updatedRow]);

    var updatedObj = {
      id: updatedRow[0],
      ten_cong_viec: updatedRow[1],
      noi_dung: updatedRow[2],
      nhom_id: updatedRow[3],
      nhom_ten: updatedRow[4],
      ngay_bat_dau: updatedRow[5],
      ngay_het_han: updatedRow[6],
      muc_do_uu_tien: updatedRow[7],
      trang_thai: updatedRow[8],
      tien_do: updatedRow[9],
      ghi_chu: updatedRow[10],
      ngay_tao: updatedRow[11],
      ngay_cap_nhat: updatedRow[12],
      nguoi_dung_id: updatedRow[13],
    };
    writeAuditLog_('CONGVIEC', id, 'CAP_NHAT', oldSnapshot, updatedObj);
    return updatedObj;
  } finally {
    lock.releaseLock();
  }
}

function deleteTask(id) {
  if (!id) throw new Error('Thiếu ID công việc cần xóa.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var rows = readSheetObjects_(CONFIG.SHEETS.CONGVIEC);
    var target = null;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === id && String(rows[i].da_xoa) !== 'true') {
        target = rows[i];
        break;
      }
    }
    if (!target) throw new Error('Không tìm thấy công việc để xóa.');

    var sheet = getSheet_(CONFIG.SHEETS.CONGVIEC);
    // Đánh dấu xóa mềm để bảo toàn lịch sử dữ liệu trên Google Sheets
    sheet.getRange(target._rowIndex, 15).setValue('true');
    sheet.getRange(target._rowIndex, 13).setValue(nowFormatted_());
    writeAuditLog_('CONGVIEC', id, 'XOA_MEM', target, { da_xoa: 'true' });
    return { deleted: true, id: id };
  } finally {
    lock.releaseLock();
  }
}

function searchTasks(keyword) {
  var q = String(keyword || '').trim().toLowerCase();
  var tasks = getTasks();
  if (!q) return tasks;
  return tasks.filter(function (t) {
    return (
      String(t.ten_cong_viec).toLowerCase().indexOf(q) !== -1 ||
      String(t.noi_dung).toLowerCase().indexOf(q) !== -1 ||
      String(t.nhom_ten).toLowerCase().indexOf(q) !== -1
    );
  });
}

function filterTasks(filters) {
  var f = filters || {};
  var tasks = searchTasks(f.keyword || '');
  var today = todayIso_();

  tasks = tasks.filter(function (t) {
    if (f.trang_thai && f.trang_thai !== 'all' && t.trang_thai !== f.trang_thai) return false;
    if (f.nhom_ten && f.nhom_ten !== 'all' && t.nhom_ten !== f.nhom_ten) return false;
    if (f.muc_do_uu_tien && f.muc_do_uu_tien !== 'all' && t.muc_do_uu_tien !== f.muc_do_uu_tien) return false;
    if (f.qua_han_only && !(t.ngay_het_han < today && t.trang_thai !== 'Hoàn thành')) return false;
    if (f.thoi_gian === 'today' && t.ngay_het_han !== today) return false;
    return true;
  });

  var priorityWeight = { 'Khẩn cấp': 4, 'Cao': 3, 'Trung bình': 2, 'Thấp': 1 };
  var sortBy = f.sort_by || 'ngay_het_han';
  var asc = f.sort_order !== 'desc';

  tasks.sort(function (a, b) {
    var cmp = 0;
    if (sortBy === 'muc_do_uu_tien') {
      cmp = (priorityWeight[a.muc_do_uu_tien] || 0) - (priorityWeight[b.muc_do_uu_tien] || 0);
    } else {
      cmp = String(a[sortBy] || '').localeCompare(String(b[sortBy] || ''));
    }
    return asc ? cmp : -cmp;
  });
  return tasks;
}

function getNotes() {
  var rows = readSheetObjects_(CONFIG.SHEETS.GHICHU);
  return rows
    .filter(function (item) {
      return String(item.da_xoa) !== 'true';
    })
    .map(function (item) {
      delete item._rowIndex;
      return item;
    });
}

function addNote(data) {
  if (!data || !data.tieu_de) throw new Error('Tiêu đề ghi chú không được để trống.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheet_(CONFIG.SHEETS.GHICHU);
    var id = generateId_('NOTE');
    var now = nowFormatted_();
    var row = [
      id,
      data.cong_viec_id || '',
      String(data.tieu_de).trim(),
      String(data.noi_dung || '').trim(),
      now,
      now,
      'false',
    ];
    sheet.appendRow(row);
    var note = {
      id: id,
      cong_viec_id: row[1],
      tieu_de: row[2],
      noi_dung: row[3],
      ngay_tao: now,
      ngay_cap_nhat: now,
    };
    writeAuditLog_('GHICHU', id, 'THEM_MOI', null, note);
    return note;
  } finally {
    lock.releaseLock();
  }
}

function updateNote(id, data) {
  if (!id) throw new Error('Thiếu ID ghi chú.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var rows = readSheetObjects_(CONFIG.SHEETS.GHICHU);
    var target = null;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === id && String(rows[i].da_xoa) !== 'true') {
        target = rows[i];
        break;
      }
    }
    if (!target) throw new Error('Không tìm thấy ghi chú.');
    var now = nowFormatted_();
    var updated = [
      target.id,
      data.cong_viec_id !== undefined ? data.cong_viec_id : target.cong_viec_id,
      data.tieu_de !== undefined ? String(data.tieu_de).trim() : target.tieu_de,
      data.noi_dung !== undefined ? String(data.noi_dung).trim() : target.noi_dung,
      target.ngay_tao,
      now,
      'false',
    ];
    getSheet_(CONFIG.SHEETS.GHICHU).getRange(target._rowIndex, 1, 1, updated.length).setValues([updated]);
    writeAuditLog_('GHICHU', id, 'CAP_NHAT', target, updated);
    return {
      id: updated[0],
      cong_viec_id: updated[1],
      tieu_de: updated[2],
      noi_dung: updated[3],
      ngay_tao: updated[4],
      ngay_cap_nhat: updated[5],
    };
  } finally {
    lock.releaseLock();
  }
}

function deleteNote(id) {
  if (!id) throw new Error('Thiếu ID ghi chú.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var rows = readSheetObjects_(CONFIG.SHEETS.GHICHU);
    var target = null;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === id && String(rows[i].da_xoa) !== 'true') {
        target = rows[i];
        break;
      }
    }
    if (!target) throw new Error('Không tìm thấy ghi chú để xóa.');
    getSheet_(CONFIG.SHEETS.GHICHU).getRange(target._rowIndex, 7).setValue('true');
    writeAuditLog_('GHICHU', id, 'XOA_MEM', target, { da_xoa: 'true' });
    return { deleted: true, id: id };
  } finally {
    lock.releaseLock();
  }
}

function mapGroupNameToId_(name) {
  for (var i = 0; i < CONFIG.DEFAULT_GROUPS.length; i++) {
    if (CONFIG.DEFAULT_GROUPS[i][1] === name) return CONFIG.DEFAULT_GROUPS[i][0];
  }
  return 'GRP-05';
}
