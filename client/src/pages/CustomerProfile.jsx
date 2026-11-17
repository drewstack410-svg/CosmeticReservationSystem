import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Stack,
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchAppointments } from '../api/appointments';
import { isCustomerRole } from '../api/roles';
import {
  CUSTOMER_ROLE_KEY,
  fetchUser,
  updateUser,
} from '../api/users';
import CustomerDetailPanel from '../components/customers/CustomerDetailPanel';
import CustomerProfileSkeleton from '../components/customers/CustomerProfileSkeleton';

function isStaffRole(role) {
  const value = String(role || '').trim().toLowerCase();
  return ['admin', 'doctor', 'staff', 'receptionist'].includes(value);
}

function matchesClient(appointment, customer) {
  if (!appointment || !customer) return false;
  const userId = String(appointment.userId || '').trim();
  if (userId && userId === customer.id) return true;
  const email = String(appointment.email || '').trim().toLowerCase();
  const customerEmail = String(customer.email || '').trim().toLowerCase();
  return Boolean(email && customerEmail && email === customerEmail);
}

function CustomerProfile() {
  const navigate = useNavigate();
  const { customerId } = useParams();
  const { currentUser, userProfile } = useAuth();
  const isOwnProfile = Boolean(currentUser?.uid && customerId === currentUser.uid);
  const staffViewer = isStaffRole(userProfile?.role);
  const [customer, setCustomer] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [remarksSaving, setRemarksSaving] = useState(false);
  const [error, setError] = useState('');
  const [remarksError, setRemarksError] = useState('');

  const loadCustomer = useCallback(async () => {
    if (!customerId) return;

    setLoading(true);
    setError('');
    try {
      const data = await fetchUser(customerId);
      if (!data || !isCustomerRole(data.role || CUSTOMER_ROLE_KEY)) {
        setCustomer(null);
        setError('Client not found.');
        return;
      }
      setCustomer(data);
    } catch (err) {
      setCustomer(null);
      setError(err.message || 'Failed to load client');
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  const loadAppointments = useCallback(async () => {
    if (!customerId) return;
    setAppointmentsLoading(true);
    try {
      const rows = await fetchAppointments();
      setAppointments(Array.isArray(rows) ? rows : []);
    } catch {
      setAppointments([]);
    } finally {
      setAppointmentsLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    loadCustomer();
    loadAppointments();
  }, [loadCustomer, loadAppointments]);

  const clientAppointments = useMemo(() => {
    if (!customer) return [];
    return appointments.filter((row) => matchesClient(row, customer));
  }, [appointments, customer]);

  const saveRemarks = async (payload) => {
    if (!customer?.id) return;
    setRemarksSaving(true);
    setRemarksError('');
    try {
      const updated = await updateUser(customer.id, payload);
      setCustomer(updated);
    } catch (err) {
      setRemarksError(err.message || 'Failed to save remarks');
    } finally {
      setRemarksSaving(false);
    }
  };

  if (loading) {
    return <CustomerProfileSkeleton />;
  }

  return (
    <Box>
      <Stack spacing={2}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(isOwnProfile ? '/dashboard' : '/dashboard/customers')}
          sx={{ alignSelf: 'flex-start' }}
        >
          {isOwnProfile ? 'Back to home' : 'Back to clients'}
        </Button>

        {error && <Alert severity="error">{error}</Alert>}
        {remarksError && <Alert severity="error">{remarksError}</Alert>}

        {customer && (
          <CustomerDetailPanel
            customer={customer}
            showMessageAction={!isOwnProfile && staffViewer}
            appointments={clientAppointments}
            appointmentsLoading={appointmentsLoading}
            canEditClientRemarks={staffViewer || isOwnProfile}
            canEditDoctorRemarks={staffViewer}
            remarksSaving={remarksSaving}
            onSaveClientRemarks={(text) => saveRemarks({ clientRemarks: text })}
            onSaveDoctorRemarks={(text) => saveRemarks({ doctorRemarks: text })}
          />
        )}
      </Stack>
    </Box>
  );
}

export default CustomerProfile;
