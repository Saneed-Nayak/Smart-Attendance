import { Student, AttendanceRecord, Activity, ActivityAttendanceRecord } from '../types';
import { formatDate } from './dateUtils';

interface ExportOptions {
  fileName?: string;
  includeSrNo?: boolean;
  includePercentage?: boolean;
  className?: string;
  reportTitle?: string;
}

// Dynamic import for xlsx library
async function getXLSX() {
  const XLSX = await import('xlsx');
  return XLSX;
}

export function exportToCSV(
  students: Student[],
  attendance: AttendanceRecord[],
  dates: string[],
  options: ExportOptions = {}
): void {
  const { fileName, includeSrNo = true, includePercentage = true, className = '' } = options;
  
  // Create header
  const headers: string[] = [];
  if (includeSrNo) headers.push('Sr. No');
  headers.push('Name', 'USN');
  headers.push(...dates.map(d => formatDate(new Date(d))));
  if (includePercentage) headers.push('Attendance %');
  
  // Create rows
  const rows = students.map((student, index) => {
    const row: (string | number)[] = [];
    if (includeSrNo) row.push(index + 1);
    row.push(student.name, student.usn);
    
    let present = 0;
    let total = 0;
    
    dates.forEach(date => {
      const record = attendance.find(a => a.studentId === student.id && a.date === date);
      const status = record?.status || '';
      row.push(status);
      if (status === 'P') present++;
      if (status) total++;
    });
    
    if (includePercentage) {
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
      row.push(`${percentage}%`);
    }
    
    return row;
  });

  // Combine all
  const csv = [headers, ...rows].map(row => row.join(',')).join('\n');

  // Generate file name
  const finalFileName = fileName || generateFileName(className);

  // Download
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${finalFileName}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportToExcel(
  students: Student[],
  attendance: AttendanceRecord[],
  dates: string[],
  options: ExportOptions = {},
  activities?: Activity[],
  activityAttendance?: ActivityAttendanceRecord[]
): Promise<void> {
  const { fileName, includeSrNo = true, includePercentage = true, className = '' } = options;
  
  try {
    const XLSX = await getXLSX();
    
    // Create workbook
    const wb = XLSX.utils.book_new();

    // --- Sheet 1: All Students ---
    const allHeaders = [] as string[];
    if (includeSrNo) allHeaders.push('Sl. No.');
    allHeaders.push('Student ID', 'Name', 'Created At');
    const allData: (string | number)[][] = [allHeaders];
    students.forEach((s, i) => {
      const row: (string | number)[] = [];
      if (includeSrNo) row.push(i + 1);
      row.push(s.usn, s.name, s.createdAt || '');
      allData.push(row);
    });
    const wsAll = XLSX.utils.aoa_to_sheet(allData);
    XLSX.utils.book_append_sheet(wb, wsAll, 'All Students'.substring(0, 31));

    // --- Activity sheets (dynamic) ---
    if (activities && activities.length > 0) {
      const usedNames = new Map<string, number>();
      const sanitize = (n: string) => {
        // Remove invalid chars and trim to 31
        const invalid = /[\\\/*?:\[\]]/g;
        let s = n.replace(invalid, '');
        s = s.trim().slice(0, 31);
        if (!s) s = 'Activity';
        const count = usedNames.get(s) ?? 0;
        usedNames.set(s, count + 1);
        if (count > 0) {
          const suffix = ` (${count + 1})`;
          const base = s.slice(0, 31 - suffix.length);
          s = `${base}${suffix}`;
        }
        return s;
      };

      activities.forEach((act) => {
        const sheetName = sanitize(act.name);
        const headers = ['Sl. No.', 'Student ID', 'Name', 'Activity Name', 'Activity Date', 'Location', 'Attendance Status'];
        const rows: (string | number)[][] = [headers];
        const participants = act.participantIds.map(pid => students.find(s => s.id === pid)).filter(Boolean) as Student[];
        participants.forEach((p, idx) => {
          const rec = activityAttendance?.find(r => r.activityId === act.id && r.studentId === p.id);
          rows.push([idx + 1, p.usn, p.name, act.name, act.date, act.location || '', rec?.status || '']);
        });
        const ws = XLSX.utils.aoa_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
      });
    }
    
    // Generate file name
    const finalFileName = fileName || generateFileName(className);
    
    // Write file
    XLSX.writeFile(wb, `${finalFileName}.xlsx`);
    
  } catch (error) {
    console.error('Excel export error:', error);
    // Fallback to CSV if xlsx fails
    exportToCSV(students, attendance, dates, options);
  }
}

function generateFileName(className?: string): string {
  const date = formatDate(new Date());
  if (className) {
    return `${className.replace(/\s+/g, '_')}_Attendance_${date}`;
  }
  return `Smart_Attendance_Report_${date}`;
}

export function generateGoogleSheetsData(
  students: Student[],
  attendance: AttendanceRecord[],
  dates: string[]
): string[][] {
  const headers = ['Name', 'USN', ...dates.map(d => formatDate(new Date(d)))];
  
  const rows = students.map(student => {
    const row = [student.name, student.usn];
    dates.forEach(date => {
      const record = attendance.find(a => a.studentId === student.id && a.date === date);
      row.push(record?.status || '');
    });
    return row;
  });

  return [headers, ...rows];
}

// ── PDF Export ────────────────────────────────────────────────────────────────
export async function exportToPDF(
  students: Student[],
  attendance: AttendanceRecord[],
  dates: string[],          // pass a single-element array for single-date export
  options: ExportOptions = {}
): Promise<void> {
  const {
    fileName,
    includeSrNo = true,
    className   = '',
    reportTitle = '',
  } = options;

  const { default: jsPDF }    = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  // ── Choose orientation based on column count ─────────────────────────────
  // Fixed cols: # + Name + USN = 3 (or 2 without #). Each date col needs ~14mm.
  // Portrait usable width ≈ 182mm, Landscape ≈ 267mm.
  const fixedCount = includeSrNo ? 3 : 2;
  const totalCols  = fixedCount + dates.length;
  // Estimate minimum table width
  const minFixedW  = (includeSrNo ? 8 : 0) + 50 + 28; // #, Name, USN minimums
  const minDateW   = dates.length * 14;
  const needsLandscape = (minFixedW + minDateW) > 175;

  const doc  = new jsPDF({ orientation: needsLandscape ? 'landscape' : 'portrait', unit: 'mm' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;
  const usableW = pageW - margin * 2;

  // White background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, pageH, 'F');

  // ── Header band ──────────────────────────────────────────────────────────
  doc.setFillColor(238, 242, 255);
  doc.rect(0, 0, pageW, 28, 'F');
  // Left accent strip
  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, 4, 28, 'F');

  const title = reportTitle.trim() || (dates.length === 1
    ? `Attendance — ${formatDate(new Date(dates[0]))}`
    : 'Attendance Report');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(30, 30, 60);
  doc.text(title, margin + 5, 12);

  if (className) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 140);
    doc.text(className, margin + 5, 20);
  }

  // Right: date + counts
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(110, 110, 150);
  doc.text(formatDate(new Date()), pageW - margin, 11, { align: 'right' });

  // ── Summary band ─────────────────────────────────────────────────────────
  // Count only within the dates being exported
  const relevantAttendance = attendance.filter(a => dates.includes(a.date));
  const totalPresent = relevantAttendance.filter(a => a.status === 'P').length;
  const totalAbsent  = relevantAttendance.filter(a => a.status === 'A').length;
  const summaryY = 30;

  doc.setFillColor(248, 249, 252);
  doc.rect(0, summaryY, pageW, 13, 'F');
  doc.setDrawColor(215, 218, 235);
  doc.setLineWidth(0.25);
  doc.line(0, summaryY + 13, pageW, summaryY + 13);

  const summaryItems = [
    { label: 'PRESENT', value: String(totalPresent), rgb: [22, 163, 74]  as [number,number,number] },
    { label: 'ABSENT',  value: String(totalAbsent),  rgb: [220, 38, 38]  as [number,number,number] },
    { label: 'TOTAL',   value: String(students.length), rgb: [80, 80, 130] as [number,number,number] },
  ];
  const sw = usableW / summaryItems.length;
  summaryItems.forEach((s, i) => {
    const x = margin + i * sw + sw / 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(s.rgb[0], s.rgb[1], s.rgb[2]);
    doc.text(s.value, x, summaryY + 6.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(130, 130, 160);
    doc.text(s.label, x, summaryY + 11.5, { align: 'center' });
  });

  // ── Compute column widths to fill usable width exactly ───────────────────
  // Strategy: give # a small fixed width, Name gets remaining after USN+date cols
  const srW   = includeSrNo ? 12 : 0;
  const usnW  = 26;
  // Each date column: evenly distribute remaining space, min 13mm
  const dateAvail  = usableW - srW - usnW;
  // Name col gets 30% of date-available, but at least 40mm, max 65mm
  const nameW = Math.min(65, Math.max(40, dateAvail * 0.35));
  const datePoolW  = usableW - srW - nameW - usnW;
  const dateColW   = dates.length > 0
    ? Math.max(13, datePoolW / dates.length)
    : 14;

  // Build column styles object
  const colStyles: Record<number, object> = {};
  let ci = 0;
  if (includeSrNo) { colStyles[ci] = { cellWidth: srW,   halign: 'center' }; ci++; }
  colStyles[ci]   = { cellWidth: nameW,  halign: 'left'   }; ci++;  // Name
  colStyles[ci]   = { cellWidth: usnW,   halign: 'center', fontStyle: 'italic', textColor: [80,80,130] }; ci++; // USN
  for (let d = 0; d < dates.length; d++) {
    colStyles[ci + d] = { cellWidth: dateColW, halign: 'center' };
  }

  // ── Table data ───────────────────────────────────────────────────────────
  const head: string[] = [];
  if (includeSrNo) head.push('#');
  head.push('Name', 'USN');
  // Use short date format (dd-Mon) for headers to save space
  head.push(...dates.map(d => {
    const dt  = new Date(d);
    const day = String(dt.getDate()).padStart(2, '0');
    const mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][dt.getMonth()];
    return `${day}\n${mon}`;   // two-line header: day on top, month below
  }));

  const body = students.map((student, idx) => {
    const row: string[] = [];
    if (includeSrNo) row.push(String(idx + 1));
    row.push(student.name, student.usn);
    dates.forEach(date => {
      const r = attendance.find(a => a.studentId === student.id && a.date === date);
      row.push(r?.status || '-');
    });
    return row;
  });

  const dateColStart = includeSrNo ? 3 : 2;

  autoTable(doc, {
    head: [head],
    body,
    startY: summaryY + 17,
    margin: { left: margin, right: margin },
    tableWidth: usableW,          // fill exactly the usable width
    styles: {
      fontSize: 8,
      cellPadding: { top: 2.5, bottom: 2.5, left: 2.5, right: 2.5 },
      font: 'helvetica',
      textColor: [35, 35, 65],
      lineColor: [210, 213, 232],
      lineWidth: 0.2,
      overflow: 'ellipsize',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [99, 102, 241],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7,
      halign: 'center',
      cellPadding: { top: 3, bottom: 3, left: 2, right: 2 },
      minCellHeight: 10,
    },
    alternateRowStyles: { fillColor: [248, 249, 252] },
    bodyStyles:         { fillColor: [255, 255, 255] },
    columnStyles: colStyles,
    didParseCell(data) {
      if (data.section !== 'body') return;
      const col = data.column.index;
      if (col >= dateColStart) {
        const val = (data.cell.raw as string) || '';
        if (val === 'P') {
          data.cell.styles.textColor = [22, 163, 74];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'A') {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = 'bold';
        } else {
          data.cell.styles.textColor = [190, 195, 215];
        }
      }
    },
  });

  // ── Footer on every page ─────────────────────────────────────────────────
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    const ph = doc.internal.pageSize.getHeight();

    doc.setDrawColor(200, 205, 228);
    doc.setLineWidth(0.25);
    doc.line(margin, ph - 9, pageW - margin, ph - 9);

    // ── Measure full footer string width to center it ────────────────────
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    const prefix    = 'Designed & Developed by ';
    const suffix    = ' productions';
    const brand     = 'SAMRAK';
    doc.setFontSize(6);
    const prefixW   = doc.getTextWidth(prefix);
    doc.setFontSize(6.5);
    const brandW    = doc.getTextWidth(brand);
    doc.setFontSize(6);
    const suffixW   = doc.getTextWidth(suffix);
    const totalW    = prefixW + brandW + suffixW;

    // Start x so the full string is centred between margins
    const startX = (pageW - totalW) / 2;
    const footerY = ph - 4.5;

    // Prefix
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(150, 150, 180);
    doc.text(prefix, startX, footerY);

    // SAMRAK — purple letter-by-letter, with clickable link
    const shades: [number,number,number][] = [
      [129,90,246],[139,98,250],[149,108,255],[144,103,252],[135,95,248],[126,88,244],
    ];
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    let cx = startX + prefixW;
    brand.split('').forEach((ch, ci) => {
      const [r,g,b] = shades[ci];
      doc.setTextColor(r, g, b);
      doc.text(ch, cx, footerY);
      cx += doc.getTextWidth(ch);
    });

    // Invisible link rect over SAMRAK text
    doc.link(startX + prefixW, footerY - 4, brandW, 5, {
      url: 'https://samrakproduction.netlify.app/',
    });

    // Suffix
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(150, 150, 180);
    doc.text(suffix, startX + prefixW + brandW, footerY);

    // Page number — right aligned
    doc.setTextColor(170, 172, 200);
    doc.text(`${p} / ${pageCount}`, pageW - margin, footerY, { align: 'right' });
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  const finalFileName = fileName || generateFileName(className || reportTitle);
  doc.save(`${finalFileName}.pdf`);
}



// ── Student List PDF ──────────────────────────────────────────────────────────
export async function exportStudentListPDF(
  students: Student[],
  options: { fileName?: string; className?: string } = {}
): Promise<void> {
  const { fileName, className = '' } = options;

  const { default: jsPDF }    = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc   = new jsPDF({ orientation: 'portrait', unit: 'mm' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 12;
  const usableW = pageW - margin * 2;

  // White background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, doc.internal.pageSize.getHeight(), 'F');

  // ── Header ────────────────────────────────────────────────────────────────
  doc.setFillColor(238, 242, 255);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, 4, 28, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(30, 30, 60);
  doc.text('Student List', margin + 5, 12);

  if (className) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 140);
    doc.text(className, margin + 5, 20);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(110, 110, 150);
  doc.text(formatDate(new Date()), pageW - margin, 11, { align: 'right' });
  doc.text(`${students.length} Student${students.length !== 1 ? 's' : ''}`, pageW - margin, 19, { align: 'right' });

  // ── Table ─────────────────────────────────────────────────────────────────
  const srW   = 12;
  const usnW  = 44;
  const nameW = usableW - srW - usnW;

  const body = students.map((s, i) => [String(i + 1), s.name, s.usn]);

  autoTable(doc, {
    head: [['#', 'Name', 'USN']],
    body,
    startY: 32,
    margin: { left: margin, right: margin },
    tableWidth: usableW,
    styles: {
      fontSize: 9,
      cellPadding: { top: 3, bottom: 3, left: 3, right: 3 },
      font: 'helvetica',
      textColor: [35, 35, 65],
      lineColor: [210, 213, 232],
      lineWidth: 0.2,
      overflow: 'ellipsize',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [99, 102, 241],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
      cellPadding: { top: 3.5, bottom: 3.5, left: 3, right: 3 },
    },
    alternateRowStyles: { fillColor: [248, 249, 252] },
    bodyStyles:         { fillColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: srW,   halign: 'center' },
      1: { cellWidth: nameW, halign: 'left'   },
      2: { cellWidth: usnW,  halign: 'center', fontStyle: 'italic', textColor: [80, 80, 130] },
    },
  });

  // ── Footer ────────────────────────────────────────────────────────────────
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    const ph = doc.internal.pageSize.getHeight();

    doc.setDrawColor(200, 205, 228);
    doc.setLineWidth(0.25);
    doc.line(margin, ph - 9, pageW - margin, ph - 9);

    // Centre the branding
    const prefix   = 'Designed & Developed by ';
    const suffix   = ' productions';
    const brand    = 'SAMRAK';
    doc.setFontSize(6);
    const prefixW  = doc.getTextWidth(prefix);
    doc.setFontSize(6.5);
    const brandW   = doc.getTextWidth(brand);
    doc.setFontSize(6);
    const suffixW  = doc.getTextWidth(suffix);
    const startX   = (pageW - (prefixW + brandW + suffixW)) / 2;
    const fy       = ph - 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(150, 150, 180);
    doc.text(prefix, startX, fy);

    const shades: [number,number,number][] = [
      [129,90,246],[139,98,250],[149,108,255],[144,103,252],[135,95,248],[126,88,244],
    ];
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    let cx = startX + prefixW;
    brand.split('').forEach((ch, ci) => {
      const [r,g,b] = shades[ci];
      doc.setTextColor(r, g, b);
      doc.text(ch, cx, fy);
      cx += doc.getTextWidth(ch);
    });
    doc.link(startX + prefixW, fy - 4, brandW, 5, { url: 'https://samrakproductions.com' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(150, 150, 180);
    doc.text(suffix, cx, fy);

    doc.setTextColor(170, 172, 200);
    doc.text(`${p} / ${pageCount}`, pageW - margin, fy, { align: 'right' });
  }

  const finalFileName = fileName || `Student_List_${formatDate(new Date()).replace(/ /g, '_')}`;
  doc.save(`${finalFileName}.pdf`);
}
