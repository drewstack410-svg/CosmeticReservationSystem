import {
  eachMonthOfInterval,
  endOfMonth,
  endOfYear,
  format,
  isWithinInterval,
  startOfMonth,
  startOfYear,
} from 'date-fns';
import { parseAppointmentDateTime, appointmentPaymentLabel } from './appointments';
import {
  APPOINTMENT_STATUSES,
  normalizeAppointmentStatus,
} from './appointmentStatus';

export const SERVICE_TYPES = ['Face', 'Skin', 'Body', 'Lip', 'Laser', 'Slim'];

const CHART_COLORS = ['#f4a261', '#4c6ef5', '#94a3b8', '#f4d35e', '#2a9d8f', '#e76f51', '#7209b7'];

export function chartColor(index) {
  return CHART_COLORS[index % CHART_COLORS.length];
}

export function classifyService(name) {
  const value = String(name || '');
  if (/face|facial|rejuvenat|botox/i.test(value)) return 'Face';
  if (/skin|whiten|booster|acne|peel|derma/i.test(value)) return 'Skin';
  if (/lip/i.test(value)) return 'Lip';
  if (/laser/i.test(value)) return 'Laser';
  if (/slim|weight|fat/i.test(value)) return 'Slim';
  if (/body|contour|massage/i.test(value)) return 'Body';
  return 'Other';
}

function serviceNames(row) {
  const parts = String(row?.service || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length ? parts : [];
}

/** Stable identity for a booking client (email → userId → name). */
function canonicalClientKey(row) {
  const email = String(row?.email || '').trim().toLowerCase();
  if (email) return `email:${email}`;
  const userId = String(row?.userId || '').trim();
  if (userId) return `user:${userId}`;
  const name = String(row?.name || '').trim().toLowerCase();
  if (name) return `name:${name}`;
  return `appt:${row?.id || ''}`;
}

function clientKeys(row) {
  const keys = [];
  const email = String(row?.email || '').trim().toLowerCase();
  if (email) keys.push(`email:${email}`);
  const userId = String(row?.userId || '').trim();
  if (userId) keys.push(`user:${userId}`);
  if (!keys.length) {
    const name = String(row?.name || '').trim().toLowerCase();
    keys.push(name ? `name:${name}` : `appt:${row?.id || ''}`);
  }
  return keys;
}

function userKeys(user) {
  const keys = [];
  const email = String(user?.email || '').trim().toLowerCase();
  if (email) keys.push(`email:${email}`);
  const id = String(user?.id || user?.uid || '').trim();
  if (id) keys.push(`user:${id}`);
  return keys;
}

function isCustomer(user) {
  return String(user?.role || '').trim().toLowerCase() === 'customer';
}

function isPaid(row) {
  return String(row?.paymentStatus || '').trim().toLowerCase() === 'paid';
}

function sharesFromMap(map) {
  const entries = [...map.entries()].filter(([, value]) => value > 0);
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  return entries
    .sort((a, b) => b[1] - a[1])
    .map(([label, value], index) => ({
      label,
      value,
      percent: total ? Math.round((value / total) * 100) : 0,
      color: chartColor(index),
    }));
}

/**
 * Clinic analytics for one calendar month, from appointments and customer accounts.
 * Booking metrics are a share of the month's reservations:
 * show rate = completed, cancellation rate = cancelled.
 */
export function buildClinicAnalytics(appointments, users, monthDate) {
  const monthStart = startOfMonth(monthDate);
  const monthEnd = endOfMonth(monthDate);
  const range = { start: monthStart, end: monthEnd };
  const list = Array.isArray(appointments) ? appointments : [];

  const dated = list
    .map((row) => ({ row, at: parseAppointmentDateTime(row) }))
    .filter((item) => item.at);

  const visitsByClient = new Map();
  dated.forEach(({ row }) => {
    const key = canonicalClientKey(row);
    visitsByClient.set(key, (visitsByClient.get(key) || 0) + 1);
  });

  const inMonth = dated.filter(({ at }) => isWithinInterval(at, range));

  const monthClientKeys = new Set();
  inMonth.forEach(({ row }) => {
    clientKeys(row).forEach((key) => monthClientKeys.add(key));
  });

  // Unique clients who booked in this month.
  // Returning = same client booked again (2+ appointments overall).
  // New = first-time bookers (only 1 appointment overall).
  const monthClients = new Set();
  inMonth.forEach(({ row }) => monthClients.add(canonicalClientKey(row)));
  let newClients = 0;
  let returningClients = 0;
  monthClients.forEach((key) => {
    if ((visitsByClient.get(key) || 0) >= 2) returningClients += 1;
    else newClients += 1;
  });
  const totalClients = monthClients.size;

  const paidInMonth = inMonth.filter(({ row }) => isPaid(row));
  const monthlyTransaction = paidInMonth.reduce(
    (sum, { row }) => sum + (Number(row.totalAmount) || 0),
    0,
  );
  const averageTransaction = paidInMonth.length
    ? monthlyTransaction / paidInMonth.length
    : 0;

  const typeRevenue = new Map();
  const serviceStats = new Map();
  let highName = '';
  let highValue = 0;

  inMonth.forEach(({ row }) => {
    const names = serviceNames(row);
    if (!names.length) return;
    const share = (Number(row.totalAmount) || 0) / names.length;
    const paidShare = isPaid(row) ? share : 0;
    const primary = canonicalClientKey(row);

    names.forEach((name) => {
      const type = classifyService(name);
      typeRevenue.set(type, (typeRevenue.get(type) || 0) + paidShare);

      if (!serviceStats.has(name)) {
        serviceStats.set(name, { clients: new Set(), revenue: 0, count: 0 });
      }
      const stat = serviceStats.get(name);
      stat.clients.add(primary);
      stat.count += 1;
      stat.revenue += paidShare;
      if (stat.revenue > highValue) {
        highValue = stat.revenue;
        highName = name;
      }
    });
  });

  const serviceTypeShares = sharesFromMap(typeRevenue);

  const contributionSeries = SERVICE_TYPES.map((label) => ({
    label,
    value: typeRevenue.get(label) || 0,
  }));
  if ((typeRevenue.get('Other') || 0) > 0) {
    contributionSeries.push({ label: 'Other', value: typeRevenue.get('Other') });
  }

  const totalReservations = inMonth.length;
  const statusCounts = Object.fromEntries(
    APPOINTMENT_STATUSES.map((item) => [item.value, 0]),
  );
  inMonth.forEach(({ row }) => {
    const status = normalizeAppointmentStatus(row.status, row.confirmed);
    statusCounts[status] = (statusCounts[status] || 0) + 1;
  });
  const appointmentStatusStats = APPOINTMENT_STATUSES.map((item, index) => {
    const count = statusCounts[item.value] || 0;
    return {
      value: item.value,
      label: item.label,
      count,
      percent: totalReservations
        ? Math.round((count / totalReservations) * 100)
        : 0,
      color: chartColor(index),
    };
  });

  const showedCount = inMonth.filter(({ row }) => (
    normalizeAppointmentStatus(row.status, row.confirmed) === 'completed'
  )).length;
  const cancelledCount = inMonth.filter(({ row }) => (
    normalizeAppointmentStatus(row.status, row.confirmed) === 'cancelled'
  )).length;
  const otherCount = Math.max(0, totalReservations - showedCount - cancelledCount);
  const showRate = totalReservations ? Math.round((showedCount / totalReservations) * 100) : 0;
  const cancellationRate = totalReservations
    ? Math.round((cancelledCount / totalReservations) * 100)
    : 0;
  const otherRate = totalReservations
    ? Math.max(0, 100 - showRate - cancellationRate)
    : 0;
  const bookingMetricSlices = [
    { label: 'Show Rate', value: showedCount, percent: showRate, color: '#2a9d8f' },
    { label: 'Cancellation Rate', value: cancelledCount, percent: cancellationRate, color: '#e76f51' },
  ];
  if (otherCount > 0) {
    bookingMetricSlices.push({
      label: '',
      value: otherCount,
      percent: otherRate,
      color: '#ffffff',
    });
  }

  const paymentMap = new Map();
  paidInMonth.forEach(({ row }) => {
    const label = appointmentPaymentLabel(row.paymentMethod);
    const name = label === '—' ? 'Unspecified' : label;
    paymentMap.set(name, (paymentMap.get(name) || 0) + (Number(row.totalAmount) || 0));
  });
  const paymentMethods = [...paymentMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, value], index) => ({
      label,
      value,
      color: chartColor(index),
    }));

  const customerList = (Array.isArray(users) ? users : []).filter(
    (user) => isCustomer(user) && user?.archived !== true && user?.archived !== 'true' && user?.archived !== 1,
  );
  let inactiveClients = 0;
  const vipProfileKeys = new Set();
  customerList.forEach((user) => {
    const keys = userKeys(user);
    if (!keys.length) return;
    if (user.isVip === true) keys.forEach((key) => vipProfileKeys.add(key));
    const visited = keys.some((key) => monthClientKeys.has(key));
    if (!visited) inactiveClients += 1;
  });

  // VIP vs Non-VIP among unique clients who booked this month.
  const monthClientVip = new Map();
  inMonth.forEach(({ row }) => {
    const key = canonicalClientKey(row);
    const vip = row?.isVip === true
      || clientKeys(row).some((item) => vipProfileKeys.has(item));
    if (vip) monthClientVip.set(key, true);
    else if (!monthClientVip.has(key)) monthClientVip.set(key, false);
  });
  let vipClients = 0;
  let nonVipClients = 0;
  monthClientVip.forEach((vip) => {
    if (vip) vipClients += 1;
    else nonVipClients += 1;
  });

  const clientTypeShares = sharesFromMap(new Map([
    ['VIP', vipClients],
    ['Non-VIP', nonVipClients],
  ]));

  // Bar chart: each service type's share of monthly contribution (%).
  const serviceTypeContributionRating = serviceTypeShares.map((slice) => ({
    label: slice.label,
    value: slice.percent || 0,
    percent: slice.percent || 0,
    color: slice.color,
  }));

  const fastServices = [...serviceStats.entries()]
    .map(([name, stat]) => ({
      name,
      clients: stat.clients.size,
      visits: stat.count,
      revenue: stat.revenue,
    }))
    .sort((a, b) => b.visits - a.visits || b.revenue - a.revenue)
    .slice(0, 6);

  const yearStart = startOfYear(monthDate);
  const yearEnd = endOfYear(monthDate);
  const monthlyTrend = eachMonthOfInterval({ start: yearStart, end: yearEnd }).map((month) => {
    const start = startOfMonth(month);
    const end = endOfMonth(month);
    const value = dated
      .filter(({ at, row }) => isPaid(row) && isWithinInterval(at, { start, end }))
      .reduce((sum, { row }) => sum + (Number(row.totalAmount) || 0), 0);
    return {
      key: format(month, 'yyyy-MM'),
      label: format(month, 'MMM'),
      value,
      selected: format(month, 'yyyy-MM') === format(monthStart, 'yyyy-MM'),
    };
  });

  return {
    rangeLabel: `${format(monthStart, 'MMM d')} – ${format(monthEnd, 'MMM d, yyyy')}`,
    totalClients,
    newClients,
    returningClients,
    inactiveClients,
    monthlyTransaction,
    averageTransaction,
    highContributionService: highName || '—',
    serviceTypeShares,
    totalReservations,
    statusCounts,
    appointmentStatusStats,
    showRate,
    cancellationRate,
    bookingMetricSlices,
    paymentMethods,
    clientTypeShares,
    serviceTypeContributionRating,
    vipClients,
    nonVipClients,
    fastServices,
    monthlyTrend,
    contributionSeries,
  };
}
