import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Stack,
  Typography,
} from '@mui/material';
import { ArrowBack, EventNote } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchAppointment, updateAppointment } from '../api/appointments';
import { canApproveReservations } from '../api/roles';
import { fetchServicesForAdmin } from '../api/services';
import { fetchUsers } from '../api/users';
import AppointmentDetailPanel from '../components/appointments/AppointmentDetailPanel';
import AppointmentDetailSkeleton from '../components/appointments/AppointmentDetailSkeleton';
import RescheduleAppointmentDialog from '../components/appointments/RescheduleAppointmentDialog';
import { usePermissions } from '../contexts/PermissionsContext';
import { palette } from '../theme/colors';
import { findServiceByAppointmentName } from '../utils/appointments';
import { appointmentStatusLabel } from '../utils/appointmentStatus';
import RateUsCard from '../components/appointments/RateUsCard';
import { isCustomerRole } from '../api/roles';

function AppointmentDetailPage() {
  const navigate = useNavigate();
  const { appointmentId } = useParams();
  const { roleKey } = usePermissions();
  const canApprove = canApproveReservations(roleKey);
  const [appointment, setAppointment] = useState(null);
  const [services, setServices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [updating, setUpdating] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  const loadAppointment = useCallback(async () => {
    if (!appointmentId) return;

    setLoading(true);
    setError('');
    try {
      const [appointmentData, servicesData, usersData] = await Promise.all([
        fetchAppointment(appointmentId),
        fetchServicesForAdmin().catch(() => []),
        fetchUsers().catch(() => []),
      ]);
      setAppointment(appointmentData);
      setServices(Array.isArray(servicesData) ? servicesData : []);
      setClients(Array.isArray(usersData) ? usersData : []);
    } catch (err) {
      setAppointment(null);
      setServices([]);
      setClients([]);
      setError(err.message || 'Failed to load appointment');
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    loadAppointment();
  }, [loadAppointment]);

  const matchedService = useMemo(
    () => findServiceByAppointmentName(services, appointment?.service),
    [services, appointment?.service],
  );

  const clientProfile = useMemo(() => {
    if (!appointment || !clients.length) return null;
    const userId = String(appointment.userId || '').trim();
    const email = String(appointment.email || '').trim().toLowerCase();
    return clients.find((user) => {
      if (userId && String(user.id || user.uid || '').trim() === userId) return true;
      if (email && String(user.email || '').trim().toLowerCase() === email) return true;
      return false;
    }) || null;
  }, [appointment, clients]);

  const handleStatusChange = async (status) => {
    if (!appointment || !canApprove) return;

    setUpdating(true);
    setError('');
    setMessage('');

    try {
      const updated = await updateAppointment(appointment.id, { status });
      setAppointment(updated);
      setMessage(`Appointment marked as ${appointmentStatusLabel(updated)}.`);
    } catch (err) {
      setError(err.message || 'Failed to update appointment');
    } finally {
      setUpdating(false);
    }
  };

  const handleRescheduleSave = async (payload) => {
    if (!appointment) return;
    setUpdating(true);
    setError('');
    setMessage('');
    try {
      const updated = await updateAppointment(appointment.id, payload);
      setAppointment(updated);
      setMessage('Appointment rescheduled.');
      setRescheduleOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to reschedule appointment');
      throw err;
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignDoctor = async (doctorName) => {
    if (!appointment || !canApprove || !doctorName) return;
    setUpdating(true);
    setError('');
    setMessage('');
    try {
      const updated = await updateAppointment(appointment.id, { doctor: doctorName });
      setAppointment(updated);
      setMessage(
        `Specialist assigned: ${updated.doctor || doctorName}. Client notified in-app, by push, and by email.`,
      );
    } catch (err) {
      setError(err.message || 'Failed to assign specialist');
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveAdminRemark = async (remark) => {
    if (!appointment || !canApprove) return;
    const status = String(appointment.status || '').trim().toLowerCase();
    if (status !== 'completed') {
      setError('Remarks can only be entered when the appointment is completed.');
      return;
    }
    setUpdating(true);
    setError('');
    setMessage('');
    try {
      const updated = await updateAppointment(appointment.id, {
        adminRemark: String(remark || '').trim(),
      });
      setAppointment(updated);
      setMessage(
        updated.adminRemark
          ? 'Admin remark saved for the assigned doctor.'
          : 'Admin remark cleared.',
      );
    } catch (err) {
      setError(err.message || 'Failed to save remark');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <AppointmentDetailSkeleton />;
  }

  return (
    <Box>
      <Stack spacing={2.5}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <EventNote sx={{ color: palette.primary }} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                Appointment details
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Review schedule, client contact, and payment information.
              </Typography>
            </Box>
          </Stack>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate('/dashboard/appointments')}
            sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
          >
            Back to appointments
          </Button>
        </Stack>

        {error ? <Alert severity="error">{error}</Alert> : null}
        {message ? <Alert severity="success" onClose={() => setMessage('')}>{message}</Alert> : null}

        {appointment ? (
          <AppointmentDetailPanel
            appointment={appointment}
            matchedService={matchedService}
            services={services}
            clientProfile={clientProfile}
            updating={updating}
            canApprove={canApprove}
            onStatusChange={handleStatusChange}
            onAssignDoctor={handleAssignDoctor}
            onSaveAdminRemark={handleSaveAdminRemark}
            onOpenReschedule={() => setRescheduleOpen(true)}
          />
        ) : null}

        {appointment ? (
          <RateUsCard
            appointment={appointment}
            isCustomer={isCustomerRole(roleKey)}
            onSubmitted={(updated) => {
              setAppointment(updated);
              setMessage('Thank you for your feedback.');
            }}
          />
        ) : null}
      </Stack>

      <RescheduleAppointmentDialog
        open={rescheduleOpen}
        appointment={appointment}
        saving={updating}
        onClose={() => setRescheduleOpen(false)}
        onSave={handleRescheduleSave}
      />
    </Box>
  );
}

export default AppointmentDetailPage;
