import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { addMonths, endOfMonth, format, startOfMonth } from 'date-fns';
import { useAppointmentsRealtime } from '../hooks/useAppointmentsRealtime';
import { CUSTOMER_ROLE_KEY, fetchUsers, isUserArchived } from '../api/users';
import { buildClinicAnalytics } from '../utils/clinicAnalytics';
import { exportClinicAnalyticsPdf } from '../utils/reportExport';
import {
  ShareChart,
  TrendBars,
  VerticalBars,
} from '../components/charts/AnalyticsCharts';
import { chartColor } from '../utils/clinicAnalytics';
import { palette } from '../theme/colors';

function formatMoney(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '₱0';
  return `₱${value.toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function AnalyticsCard({ title, children }) {
  return (
    <Paper
      variant="outlined"
      className="analytics-card"
      sx={{
        p: 2,
        height: '100%',
        borderRadius: 2,
        borderColor: palette.border,
        bgcolor: palette.paper,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
        {title}
      </Typography>
      <Box sx={{ flex: 1 }}>{children}</Box>
    </Paper>
  );
}

function MetricLine({ label, value }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ py: 0.35 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={700}>
        {value}
      </Typography>
    </Stack>
  );
}

function ClinicAnalytics() {
  const { appointments, loading, error } = useAppointmentsRealtime();
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchUsers()
      .then((data) => {
        if (!cancelled) setUsers(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setUsers([]);
      })
      .finally(() => {
        if (!cancelled) setUsersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const customers = useMemo(
    () => users.filter(
      (user) => (user.role || '') === CUSTOMER_ROLE_KEY && !isUserArchived(user),
    ),
    [users],
  );

  const report = useMemo(
    () => buildClinicAnalytics(appointments, customers, monthCursor),
    [appointments, customers, monthCursor],
  );

  const busy = loading || usersLoading;
  const rangeLabel = `${format(monthCursor, 'MMM d')} – ${format(endOfMonth(monthCursor), 'MMM d, yyyy')}`;

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={1.5}
        sx={{ mb: 2 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Analytics
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Clients, payments, and reservations for the selected month.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <Button
            variant="contained"
            startIcon={<PrintOutlinedIcon />}
            onClick={() => {
              setExportError('');
              exportClinicAnalyticsPdf(report).catch((err) => {
                setExportError(err.message || 'Failed to export PDF');
              });
            }}
            disabled={busy}
            sx={{ borderRadius: 2 }}
          >
            Print All
          </Button>
          <Stack
            direction="row"
            alignItems="center"
            sx={{
              border: '1px solid',
              borderColor: palette.border,
              borderRadius: 2,
              bgcolor: palette.paper,
              pl: 0.5,
              pr: 1,
            }}
          >
            <IconButton
              aria-label="Previous month"
              size="small"
              onClick={() => setMonthCursor((prev) => addMonths(prev, -1))}
            >
              <ChevronLeftIcon />
            </IconButton>
            <Typography variant="body2" fontWeight={600} sx={{ minWidth: 168, textAlign: 'center' }}>
              {rangeLabel}
            </Typography>
            <IconButton
              aria-label="Next month"
              size="small"
              onClick={() => setMonthCursor((prev) => addMonths(prev, 1))}
            >
              <ChevronRightIcon />
            </IconButton>
          </Stack>
        </Stack>
      </Stack>

      {error || exportError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || exportError}
        </Alert>
      ) : null}

      {busy ? (
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: 'repeat(4, 1fr)' },
          }}
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={180} />
          ))}
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', lg: 'repeat(12, 1fr)' },
          }}
        >
          <Box sx={{ gridColumn: { xs: '1', lg: 'span 3' } }}>
            <AnalyticsCard title="Total Clients">
              <Typography variant="h3" fontWeight={800} sx={{ letterSpacing: '-0.04em', lineHeight: 1.1 }}>
                {report.totalClients}
              </Typography>
              <Box sx={{ mt: 2 }}>
                <MetricLine label="New Clients" value={report.newClients} />
                <MetricLine label="Returning Clients" value={report.returningClients} />
              </Box>
            </AnalyticsCard>
          </Box>

          <Box sx={{ gridColumn: { xs: '1', lg: 'span 3' } }}>
            <AnalyticsCard title="Monthly Transaction">
              <Typography variant="h3" fontWeight={800} sx={{ letterSpacing: '-0.04em', lineHeight: 1.1 }}>
                {formatMoney(report.monthlyTransaction)}
              </Typography>
              <Box sx={{ mt: 2 }}>
                <MetricLine label="Average Transaction Value" value={formatMoney(report.averageTransaction)} />
                <MetricLine label="High Contribution Service" value={report.highContributionService} />
              </Box>
            </AnalyticsCard>
          </Box>

          <Box sx={{ gridColumn: { xs: '1', lg: 'span 3' } }}>
            <AnalyticsCard title="Monthly Contribution by Service Type">
              <ShareChart slices={report.serviceTypeShares} formatValue={formatMoney} />
            </AnalyticsCard>
          </Box>

          <Box sx={{ gridColumn: { xs: '1', lg: 'span 3' } }}>
            <AnalyticsCard title="Booking Metrics">
              <Typography variant="body2" color="text.secondary">
                Total Reservation
              </Typography>
              <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: '-0.03em', lineHeight: 1.15, mb: 1 }}>
                {report.totalReservations}
              </Typography>
              <ShareChart
                slices={report.bookingMetricSlices}
                percentLabel=""
                emptyLabel="No reservations this month"
              />
            </AnalyticsCard>
          </Box>

          <Box sx={{ gridColumn: { xs: '1', lg: 'span 4' } }}>
            <AnalyticsCard title="Appointment Stats">
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Total · {report.totalReservations}
              </Typography>
              <ShareChart
                slices={(report.appointmentStatusStats || []).map((item) => ({
                  label: item.label,
                  value: item.count,
                  percent: item.percent,
                  color: item.color,
                }))}
                percentLabel=""
                emptyLabel="No appointments this month"
              />
            </AnalyticsCard>
          </Box>

          <Box sx={{ gridColumn: { xs: '1', lg: 'span 4' } }}>
            <AnalyticsCard title="Client Type">
              <ShareChart
                slices={report.clientTypeShares}
                donut
                percentLabel=""
                emptyLabel="No client bookings this month"
              />
            </AnalyticsCard>
          </Box>

          <Box sx={{ gridColumn: { xs: '1', lg: 'span 4' } }}>
            <AnalyticsCard title="Fast Running Services">
              {report.fastServices.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                  No services booked this month.
                </Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, pl: 0 }}>Service</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Total Clients</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, pr: 0 }}>Revenue</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {report.fastServices.map((service) => (
                      <TableRow key={service.name}>
                        <TableCell sx={{ pl: 0 }}>{service.name}</TableCell>
                        <TableCell align="right">{service.clients}</TableCell>
                        <TableCell align="right" sx={{ pr: 0 }}>{formatMoney(service.revenue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </AnalyticsCard>
          </Box>

          <Box sx={{ gridColumn: { xs: '1', lg: 'span 7' } }}>
            <AnalyticsCard title="Monthly Transaction Analysis">
              <TrendBars points={report.monthlyTrend} />
            </AnalyticsCard>
          </Box>

          <Box sx={{ gridColumn: { xs: '1', lg: 'span 5' } }}>
            <AnalyticsCard title="Contribution Amount by Service Type">
              <VerticalBars
                points={(report.contributionSeries || []).map((point, index) => ({
                  ...point,
                  color: chartColor(index),
                }))}
                emptyLabel="No contribution this month"
                formatValue={formatMoney}
              />
            </AnalyticsCard>
          </Box>
        </Box>
      )}
    </Box>
  );
}

export default ClinicAnalytics;
