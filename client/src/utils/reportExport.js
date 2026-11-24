import { appointmentReceipt } from './appointments';

let excelModulePromise;
let pdfModulePromise;

function loadExcel() {
  excelModulePromise ??= import('xlsx').then((mod) => (mod.default?.utils ? mod.default : mod));
  return excelModulePromise;
}

function loadPdf() {
  pdfModulePromise ??= Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]).then(([pdfModule, tableModule]) => ({
    jsPDF: pdfModule.default,
    autoTable: tableModule.default,
  }));
  return pdfModulePromise;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function reportTimestamp() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}`;
}

export function formatReportDateTime(value) {
  if (!value) return '—';
  const t = typeof value === 'number' ? value : Date.parse(String(value));
  if (!Number.isFinite(t) || t <= 0) return '—';
  return new Date(t).toLocaleString();
}

function sanitizeFilename(name) {
  return String(name || 'report')
    .replace(/[^\w\-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * @param {{ filename: string, sheets: Array<{ name: string, headers: string[], rows: string[][] }> }} options
 */
export async function downloadExcelReport({ filename, sheets }) {
  const XLSX = await loadExcel();
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const safeName = String(sheet.name || 'Sheet').slice(0, 31);
    const aoa = [sheet.headers, ...(sheet.rows || [])];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  }
  XLSX.writeFile(wb, `${sanitizeFilename(filename)}.xlsx`);
}

/**
 * @param {{ filename: string, title: string, subtitle?: string, sections: Array<{ heading: string, headers: string[], rows: string[][] }> }} options
 */
export async function downloadPdfReport({ filename, title, subtitle, sections }) {
  const { jsPDF, autoTable } = await loadPdf();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 14;

  doc.setFontSize(16);
  doc.text(title, 14, y);
  y += 8;

  doc.setFontSize(10);
  doc.setTextColor(90, 90, 90);
  doc.text(subtitle || `Generated ${new Date().toLocaleString()}`, 14, y);
  doc.setTextColor(0, 0, 0);
  y += 8;

  for (const section of sections || []) {
    if (y > doc.internal.pageSize.getHeight() - 30) {
      doc.addPage();
      y = 14;
    }

    doc.setFontSize(12);
    doc.text(section.heading, 14, y);
    y += 4;

    autoTable(doc, {
      head: [section.headers],
      body: section.rows || [],
      startY: y,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [0, 180, 216] },
      margin: { left: 14, right: 14 },
      tableWidth: pageWidth - 28,
    });

    y = doc.lastAutoTable.finalY + 10;
  }

  doc.save(`${sanitizeFilename(filename)}.pdf`);
}

export function exportReportExcel(report) {
  return downloadExcelReport({ filename: report.filename, sheets: report.excelSheets });
}

export function exportReportPdf(report) {
  return downloadPdfReport({
    filename: report.filename,
    title: report.title,
    subtitle: report.subtitle,
    sections: report.pdfSections,
  });
}

function formatPdfMoney(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return 'PHP 0';
  return `PHP ${value.toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function shareRows(slices, formatValue) {
  const rows = (slices || [])
    .filter((slice) => Number(slice.value) > 0 || Number(slice.percent) > 0)
    .map((slice) => [
      slice.label || '—',
      formatValue(slice.value),
      `${Number(slice.percent) || 0}%`,
    ]);
  return rows.length ? rows : [['No data for this month', '—', '—']];
}

/**
 * Landscape PDF of the analytics page for the selected month.
 * @param {ReturnType<import('./clinicAnalytics').buildClinicAnalytics>} report
 */
export function exportClinicAnalyticsPdf(report) {
  const fastServices = report.fastServices || [];
  const monthlyTrend = report.monthlyTrend || [];
  const contributionSeries = report.contributionSeries || [];

  return downloadPdfReport({
    filename: `pose_analytics_${sanitizeFilename(report.rangeLabel)}_${reportTimestamp()}`,
    title: 'Cosmetic Reservation System · Analytics',
    subtitle: `${report.rangeLabel || 'Selected month'} · Generated ${new Date().toLocaleString()}`,
    sections: [
      {
        heading: 'Total Clients',
        headers: ['Metric', 'Value'],
        rows: [
          ['Total Clients', String(report.totalClients ?? 0)],
          ['New Clients', String(report.newClients ?? 0)],
          ['Returning Clients', String(report.returningClients ?? 0)],
        ],
      },
      {
        heading: 'Monthly Transaction',
        headers: ['Metric', 'Value'],
        rows: [
          ['Monthly Transaction', formatPdfMoney(report.monthlyTransaction)],
          ['Average Transaction Value', formatPdfMoney(report.averageTransaction)],
          ['High Contribution Service', report.highContributionService || '—'],
        ],
      },
      {
        heading: 'Booking Metrics',
        headers: ['Metric', 'Value'],
        rows: [
          ['Total Reservation', String(report.totalReservations ?? 0)],
          ['Show Rate', `${(report.bookingMetricSlices || []).find((slice) => slice.label === 'Show Rate')?.value ?? 0} (${report.showRate ?? 0}%)`],
          ['Cancellation Rate', `${(report.bookingMetricSlices || []).find((slice) => slice.label === 'Cancellation Rate')?.value ?? 0} (${report.cancellationRate ?? 0}%)`],
        ],
      },
      {
        heading: 'Monthly Contribution by Service Type',
        headers: ['Service Type', 'Amount', 'Share'],
        rows: shareRows(report.serviceTypeShares, formatPdfMoney),
      },
      {
        heading: 'Appointment Stats',
        headers: ['Status', 'Count', 'Share'],
        rows: [
          ['Total Appointments', String(report.totalReservations ?? 0), '100%'],
          ...((report.appointmentStatusStats || []).length
            ? report.appointmentStatusStats.map((item) => [
              item.label || '—',
              String(item.count ?? 0),
              `${item.percent ?? 0}%`,
            ])
            : [
              ['Pending', '0', '0%'],
              ['Approved', '0', '0%'],
              ['Rejected', '0', '0%'],
              ['Cancelled', '0', '0%'],
              ['Reschedule', '0', '0%'],
              ['Completed', '0', '0%'],
            ]),
        ],
      },
      {
        heading: 'Client Type',
        headers: ['Type', 'Clients', 'Share'],
        rows: shareRows(report.clientTypeShares, (value) => String(Number(value) || 0)),
      },
      {
        heading: 'Fast Running Services',
        headers: ['Service', 'Total Clients', 'Revenue'],
        rows: fastServices.length
          ? fastServices.map((service) => [
            service.name || '—',
            String(service.clients ?? 0),
            formatPdfMoney(service.revenue),
          ])
          : [['No services booked this month', '—', '—']],
      },
      {
        heading: 'Monthly Transaction Analysis',
        headers: ['Month', 'Amount'],
        rows: monthlyTrend.map((point) => [
          point.selected ? `${point.label} (selected)` : (point.label || '—'),
          formatPdfMoney(point.value),
        ]),
      },
      {
        heading: 'Contribution Amount by Service Type',
        headers: ['Service Type', 'Monthly amount'],
        rows: contributionSeries.length
          ? contributionSeries.map((point) => [point.label || '—', formatPdfMoney(point.value)])
          : [['No contribution this month', '—']],
      },
    ],
  });
}

/**
 * Appointments-only table report for Excel / PDF export.
 */
export function buildAppointmentsReport({
  appointments = [],
  filterLabel = 'All',
} = {}) {
  const headers = [
    'Booking #',
    'Date',
    'Time',
    'Client',
    'Client type',
    'Email',
    'Specialist',
    'Services',
    'Payment status',
    'Payment method',
    'Total (PHP)',
    'Reservation fee (PHP)',
    'Amount paid (PHP)',
    'Balance (PHP)',
    'Status',
    'Discount',
  ];

  const rows = (appointments || []).map((item) => {
    const statusRaw = String(item.status || '').trim().toLowerCase();
    const status = statusRaw
      || (item.confirmed ? 'approved' : 'pending');
    const discountAmount = Number(item.discountAmount);
    const discount = Number.isFinite(discountAmount) && discountAmount > 0
      ? `${item.isVip ? 'VIP ' : ''}−${discountAmount.toFixed(2)}`
      : (item.isVip ? 'VIP' : '—');
    const receipt = appointmentReceipt(item);
    const bookingNumber = String(item.bookingNumber || '').trim()
      || (item.id
        ? `CRS-${String(item.id).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-8)}`
        : '—');
    return [
      bookingNumber,
      item.date || '—',
      item.timeSlot || '—',
      item.name || '—',
      item.isVip ? 'VIP' : 'Non-VIP',
      item.email || '—',
      item.doctor || '—',
      item.service || '—',
      item.paymentStatus || '—',
      item.paymentMethod || '—',
      receipt.total.toFixed(2),
      receipt.reservationFee.toFixed(2),
      receipt.amountPaid.toFixed(2),
      receipt.balance.toFixed(2),
      status,
      discount,
    ];
  });

  const filterSlug = sanitizeFilename(String(filterLabel).toLowerCase());

  return {
    filename: `pose_appointments_${filterSlug}_${reportTimestamp()}`,
    title: 'Cosmetic Reservation System · Appointments Report',
    subtitle: `${appointments.length} record(s) · Filter: ${filterLabel} · Generated ${new Date().toLocaleString()}`,
    excelSheets: [{ name: 'Appointments', headers, rows }],
    pdfSections: [{ heading: 'Appointments', headers, rows }],
  };
}
