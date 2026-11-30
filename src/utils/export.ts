import {jsPDF} from 'jspdf';
import * as XLSX from 'xlsx';
import type {StatisticsData, TaskItem} from '../types';
import {formatDateVi, getTodayIso} from './date';

export function exportTasksToExcel(tasks: TaskItem[], stats: StatisticsData | null) {
  const taskRows = tasks.map((t, index) => ({
    STT: index + 1,
    'Mã công việc': t.id,
    'Tên công việc': t.ten_cong_viec,
    'Nội dung chi tiết': t.noi_dung,
    'Nhóm công việc': t.nhom_ten,
    'Ngày bắt đầu': formatDateVi(t.ngay_bat_dau),
    'Ngày hết hạn': formatDateVi(t.ngay_het_han),
    'Mức độ ưu tiên': t.muc_do_uu_tien,
    'Trạng thái': t.trang_thai,
    'Tiến độ (%)': t.tien_do,
    'Ghi chú': t.ghi_chu,
    'Ngày tạo': t.ngay_tao,
    'Ngày cập nhật': t.ngay_cap_nhat,
  }));

  const wb = XLSX.utils.book_new();
  const wsTasks = XLSX.utils.json_to_sheet(
    taskRows.length > 0
      ? taskRows
      : [
          {
            STT: 0,
            'Mã công việc': '-',
            'Tên công việc': 'Chưa có công việc nào',
          },
        ]
  );
  wsTasks['!cols'] = [
    {wch: 5},
    {wch: 16},
    {wch: 30},
    {wch: 34},
    {wch: 20},
    {wch: 14},
    {wch: 14},
    {wch: 14},
    {wch: 16},
    {wch: 12},
    {wch: 24},
    {wch: 20},
    {wch: 20},
  ];
  XLSX.utils.book_append_sheet(wb, wsTasks, 'CONGVIEC');

  if (stats) {
    const statRows = [
      {'Chỉ số': 'Tổng số công việc', 'Giá trị': stats.tong_quan.tong_so},
      {'Chỉ số': 'Đã hoàn thành', 'Giá trị': stats.tong_quan.hoan_thanh},
      {'Chỉ số': 'Công việc quá hạn', 'Giá trị': stats.tong_quan.qua_han},
      {'Chỉ số': 'Tỷ lệ hoàn thành (%)', 'Giá trị': `${stats.tong_quan.ty_le_hoan_thanh}%`},
      ...stats.theo_nhom.map((g) => ({
        'Chỉ số': `Nhóm: ${g.nhom}`,
        'Giá trị': `Tổng ${g.total} | Hoàn thành ${g.completed} | Quá hạn ${g.overdue}`,
      })),
    ];
    const wsStats = XLSX.utils.json_to_sheet(statRows);
    wsStats['!cols'] = [{wch: 30}, {wch: 40}];
    XLSX.utils.book_append_sheet(wb, wsStats, 'THONGKE');
  }

  XLSX.writeFile(wb, `MY_TASK_Bao_Cao_${getTodayIso()}.xlsx`);
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 2);
}

/**
 * Render báo cáo lên Canvas độ phân giải cao để đảm bảo hiển thị chuẩn xác 100% tiếng Việt có dấu trên PDF.
 */
export function exportTasksToPdf(tasks: TaskItem[], stats: StatisticsData | null) {
  const pageWidth = 1240;
  const pageHeight = 1754;
  const margin = 72;
  const rowsPerPage = 16;
  const chunks: TaskItem[][] = [];

  if (tasks.length === 0) {
    chunks.push([]);
  } else {
    for (let i = 0; i < tasks.length; i += rowsPerPage) {
      chunks.push(tasks.slice(i, i + rowsPerPage));
    }
  }

  const pdf = new jsPDF({orientation: 'portrait', unit: 'pt', format: 'a4'});
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();

  chunks.forEach((chunk, pageIndex) => {
    const canvas = document.createElement('canvas');
    canvas.width = pageWidth;
    canvas.height = pageHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageWidth, pageHeight);

    // Header band
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, 0, pageWidth, 130);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('MY TASK – BÁO CÁO CÔNG VIỆC CÁ NHÂN', margin, 62);

    ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#DBEAFE';
    ctx.fillText(
      `Ngày xuất: ${formatDateVi(getTodayIso())}  ·  Múi giờ: Asia/Ho_Chi_Minh  ·  Trang ${pageIndex + 1}/${chunks.length}`,
      margin,
      100
    );

    let y = 172;
    if (pageIndex === 0 && stats) {
      const kpis = [
        {label: 'Tổng công việc', val: String(stats.tong_quan.tong_so), color: '#1E293B'},
        {label: 'Hoàn thành', val: String(stats.tong_quan.hoan_thanh), color: '#059669'},
        {label: 'Quá hạn', val: String(stats.tong_quan.qua_han), color: '#DC2626'},
        {label: 'Tỷ lệ hoàn thành', val: `${stats.tong_quan.ty_le_hoan_thanh}%`, color: '#2563EB'},
      ];
      const cardW = (pageWidth - margin * 2 - 48) / 4;
      kpis.forEach((k, idx) => {
        const cx = margin + idx * (cardW + 16);
        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx, y, cardW, 96, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(k.label, cx + 18, y + 34);

        ctx.fillStyle = k.color;
        ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(k.val, cx + 18, y + 74);
      });
      y += 132;
    }

    // Table header
    const cols = [
      {label: 'STT', x: margin, w: 56},
      {label: 'Tên công việc', x: margin + 56, w: 360},
      {label: 'Nhóm', x: margin + 416, w: 190},
      {label: 'Hạn', x: margin + 606, w: 130},
      {label: 'Ưu tiên', x: margin + 736, w: 120},
      {label: 'Trạng thái', x: margin + 856, w: 160},
      {label: 'Tiến độ', x: margin + 1016, w: 80},
    ];

    ctx.fillStyle = '#EFF6FF';
    ctx.fillRect(margin, y, pageWidth - margin * 2, 46);
    ctx.fillStyle = '#1E3A8A';
    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    cols.forEach((c) => ctx.fillText(c.label, c.x + 8, y + 29));
    y += 46;

    if (chunk.length === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Hiện chưa có công việc nào trong danh sách.', margin + 12, y + 48);
    } else {
      chunk.forEach((t, idx) => {
        const rowH = 74;
        if (idx % 2 === 1) {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(margin, y, pageWidth - margin * 2, rowH);
        }
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(margin, y + rowH);
        ctx.lineTo(pageWidth - margin, y + rowH);
        ctx.stroke();

        ctx.fillStyle = '#334155';
        ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(String(pageIndex * rowsPerPage + idx + 1), cols[0].x + 12, y + 36);

        ctx.fillStyle = '#0F172A';
        ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
        const lines = wrapCanvasText(ctx, t.ten_cong_viec, cols[1].w - 18);
        lines.forEach((ln, li) => ctx.fillText(ln, cols[1].x + 8, y + 28 + li * 22));

        ctx.fillStyle = '#475569';
        ctx.font = '400 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(t.nhom_ten, cols[2].x + 8, y + 36);
        ctx.fillText(formatDateVi(t.ngay_het_han), cols[3].x + 8, y + 36);
        ctx.fillText(t.muc_do_uu_tien, cols[4].x + 8, y + 36);
        ctx.fillText(t.trang_thai, cols[5].x + 8, y + 36);
        ctx.fillText(`${t.tien_do}%`, cols[6].x + 12, y + 36);

        y += rowH;
      });
    }

    const imgData = canvas.toDataURL('image/png');
    if (pageIndex > 0) pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH);
  });

  pdf.save(`MY_TASK_Bao_Cao_${getTodayIso()}.pdf`);
}
