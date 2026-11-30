/**
 * MY TASK - ExportService.gs
 * Xuất báo cáo Excel (.xlsx) và PDF trực tiếp từ Google Sheets thông qua UrlFetchApp.
 */

function exportExcel() {
  var ss = getSpreadsheet_();
  var sheet = getSheet_(CONFIG.SHEETS.CONGVIEC);
  var url =
    'https://docs.google.com/spreadsheets/d/' +
    ss.getId() +
    '/export?format=xlsx&gid=' +
    sheet.getSheetId();

  var response = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
  });
  var blob = response.getBlob().setName('MY_TASK_Bao_Cao_' + todayIso_() + '.xlsx');
  return {
    fileName: blob.getName(),
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    base64: Utilities.base64Encode(blob.getBytes()),
  };
}

function exportPDF() {
  var ss = getSpreadsheet_();
  var sheet = getSheet_(CONFIG.SHEETS.CONGVIEC);
  var url =
    'https://docs.google.com/spreadsheets/d/' +
    ss.getId() +
    '/export?format=pdf&size=A4&portrait=true&fitw=true&sheetnames=false&printtitle=true&gridlines=true&gid=' +
    sheet.getSheetId();

  var response = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
  });
  var blob = response.getBlob().setName('MY_TASK_Bao_Cao_' + todayIso_() + '.pdf');
  return {
    fileName: blob.getName(),
    mimeType: 'application/pdf',
    base64: Utilities.base64Encode(blob.getBytes()),
  };
}
