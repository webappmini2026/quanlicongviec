/**
 * MY TASK - StatisticsService.gs
 * Tính toán Dashboard, Lịch tháng/tuần và Thống kê theo ngày, tuần, tháng, nhóm, trạng thái.
 */

function getDashboard() {
  var tasks = getTasks();
  var today = todayIso_();
  var counts = {
    tong_so: tasks.length,
    chua_thuc_hien: 0,
    dang_thuc_hien: 0,
    hoan_thanh: 0,
    tam_dung: 0,
    qua_han: 0,
    sap_den_han: 0,
  };

  var upcoming = [];

  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    if (t.trang_thai === 'Chưa thực hiện') counts.chua_thuc_hien++;
    else if (t.trang_thai === 'Đang thực hiện') counts.dang_thuc_hien++;
    else if (t.trang_thai === 'Hoàn thành') counts.hoan_thanh++;
    else if (t.trang_thai === 'Tạm dừng') counts.tam_dung++;

    if (t.trang_thai !== 'Hoàn thành' && t.ngay_het_han) {
      var diff = diffDaysIso_(t.ngay_het_han, today);
      if (diff < 0) counts.qua_han++;
      if (diff >= 0 && diff <= 3) counts.sap_den_han++;
      upcoming.push(t);
    }
  }

  upcoming.sort(function (a, b) {
    return String(a.ngay_het_han).localeCompare(String(b.ngay_het_han));
  });

  var rate = counts.tong_so > 0 ? Math.round((counts.hoan_thanh / counts.tong_so) * 100) : 0;

  return {
    tong_so: counts.tong_so,
    chua_thuc_hien: counts.chua_thuc_hien,
    dang_thuc_hien: counts.dang_thuc_hien,
    hoan_thanh: counts.hoan_thanh,
    tam_dung: counts.tam_dung,
    qua_han: counts.qua_han,
    sap_den_han: counts.sap_den_han,
    ty_le_hoan_thanh: rate,
    cong_viec_gan_den_han: upcoming.slice(0, 5),
  };
}

function getCalendarData(month, year) {
  var m = Number(month);
  var y = Number(year);
  var tasks = getTasks();
  var prefix = y + '-' + (m < 10 ? '0' + m : '' + m);
  var today = todayIso_();

  var matched = tasks.filter(function (t) {
    return t.ngay_het_han && t.ngay_het_han.indexOf(prefix) === 0;
  });

  var byDate = {};
  for (var i = 0; i < matched.length; i++) {
    var t = matched[i];
    var statusColor = 'normal';
    if (t.trang_thai === 'Hoàn thành') {
      statusColor = 'completed';
    } else if (t.ngay_het_han < today) {
      statusColor = 'overdue';
    } else if (diffDaysIso_(t.ngay_het_han, today) <= 3) {
      statusColor = 'soon';
    }
    if (!byDate[t.ngay_het_han]) byDate[t.ngay_het_han] = [];
    byDate[t.ngay_het_han].push({
      task: t,
      category: statusColor,
    });
  }
  return { month: m, year: y, items: matched, byDate: byDate };
}

function getStatistics() {
  var tasks = getTasks();
  var dash = getDashboard();
  var today = todayIso_();

  var theoTrangThai = [
    { label: 'Chưa thực hiện', count: dash.chua_thuc_hien, color: '#EAB308' },
    { label: 'Đang thực hiện', count: dash.dang_thuc_hien, color: '#F97316' },
    { label: 'Hoàn thành', count: dash.hoan_thanh, color: '#10B981' },
    { label: 'Quá hạn', count: dash.qua_han, color: '#EF4444' },
  ];

  var groupMap = {};
  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    var g = t.nhom_ten || 'Công việc khác';
    if (!groupMap[g]) groupMap[g] = { nhom: g, total: 0, completed: 0, overdue: 0 };
    groupMap[g].total++;
    if (t.trang_thai === 'Hoàn thành') groupMap[g].completed++;
    else if (t.ngay_het_han && t.ngay_het_han < today) groupMap[g].overdue++;
  }

  var theoNhom = Object.keys(groupMap).map(function (k) {
    return groupMap[k];
  });

  // Thống kê 7 ngày gần nhất
  var theoNgay = [];
  var baseDate = new Date();
  for (var d = -3; d <= 3; d++) {
    var dt = new Date(baseDate.getTime() + d * 86400000);
    var iso = Utilities.formatDate(dt, CONFIG.TIMEZONE, CONFIG.ISO_DATE_FORMAT);
    var lbl = Utilities.formatDate(dt, CONFIG.TIMEZONE, 'dd/MM');
    var dayTasks = tasks.filter(function (x) {
      return x.ngay_het_han === iso;
    });
    theoNgay.push({
      label: lbl,
      date: iso,
      total: dayTasks.length,
      completed: dayTasks.filter(function (x) {
        return x.trang_thai === 'Hoàn thành';
      }).length,
    });
  }

  // Thống kê theo tháng trong năm hiện tại
  var yearNow = Utilities.formatDate(baseDate, CONFIG.TIMEZONE, 'yyyy');
  var theoThang = [];
  for (var m = 1; m <= 12; m++) {
    var pfx = yearNow + '-' + (m < 10 ? '0' + m : '' + m);
    var mTasks = tasks.filter(function (x) {
      return x.ngay_het_han && x.ngay_het_han.indexOf(pfx) === 0;
    });
    theoThang.push({
      label: 'T' + m,
      total: mTasks.length,
      completed: mTasks.filter(function (x) {
        return x.trang_thai === 'Hoàn thành';
      }).length,
    });
  }

  return {
    tong_quan: {
      tong_so: dash.tong_so,
      hoan_thanh: dash.hoan_thanh,
      qua_han: dash.qua_han,
      ty_le_hoan_thanh: dash.ty_le_hoan_thanh,
    },
    theo_trang_thai: theoTrangThai,
    theo_nhom: theoNhom,
    theo_ngay: theoNgay,
    theo_tuan: [],
    theo_thang: theoThang,
  };
}
