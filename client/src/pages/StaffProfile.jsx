import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Stack,
} from '@mui/material';
import { ArchiveOutlined, ArrowBack, UnarchiveOutlined } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchRoles, findRoleForUser, formatRoleLabel } from '../api/roles';
import {
  archiveUser,
  CUSTOMER_ROLE_KEY,
  fetchUser,
  isUserArchived,
  unarchiveUser,
} from '../api/users';
import { useAuth } from '../contexts/AuthContext';
import BulkDeleteDialog from '../components/dialogs/BulkDeleteDialog';
import StaffDetailPanel from '../components/panels/StaffDetailPanel';
import StaffProfileSkeleton from '../components/skeletons/StaffProfileSkeleton';

function StaffProfile() {
  const navigate = useNavigate();
  const { staffId } = useParams();
  const { currentUser } = useAuth();
  const [staff, setStaff] = useState(null);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const staffRole = useMemo(
    () => findRoleForUser(staff?.role, roles),
    [staff?.role, roles],
  );

  const roleLabel = useMemo(() => {
    if (!staff) return '';
    if (staffRole) return formatRoleLabel(staffRole);
    return staff.role || 'staff';
  }, [staff, staffRole]);

  const loadStaff = useCallback(async ({ silent = false } = {}) => {
    if (!staffId) return;

    if (!silent) {
      setLoading(true);
    }
    setError('');
    try {
      const [data, rolesData] = await Promise.all([fetchUser(staffId), fetchRoles()]);
      setRoles(Array.isArray(rolesData) ? rolesData : []);

      if (!data || (data.role || CUSTOMER_ROLE_KEY) === CUSTOMER_ROLE_KEY) {
        setStaff(null);
        setError('Member not found.');
        return;
      }
      setStaff(data);
    } catch (err) {
      setStaff(null);
      setError(err.message || 'Failed to load member');
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [staffId]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const archived = isUserArchived(staff);
  const isSelf = Boolean(
    currentUser?.uid
    && staff
    && (staff.id === currentUser.uid || staff.uid === currentUser.uid),
  );

  const handleArchiveConfirm = async () => {
    if (!staff?.id) return;

    setArchiving(true);
    setError('');
    setMessage('');
    try {
      if (archived) {
        const restored = await unarchiveUser(staff.id);
        setStaff((current) => ({
          ...(current || {}),
          ...(restored || {}),
          archived: false,
          archivedAt: null,
        }));
        setMessage('Member restored.');
      } else {
        const archivedRow = await archiveUser(staff.id);
        setStaff((current) => ({
          ...(current || {}),
          ...(archivedRow || {}),
          archived: true,
        }));
        setMessage('Member archived.');
      }
      setArchiveOpen(false);
      window.setTimeout(() => {
        loadStaff({ silent: true });
      }, 400);
    } catch (err) {
      setError(err.message || (archived ? 'Failed to restore member' : 'Failed to archive member'));
    } finally {
      setArchiving(false);
    }
  };

  if (loading) {
    return <StaffProfileSkeleton />;
  }

  return (
    <Box>
      <Stack spacing={2}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
        >
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate('/dashboard/staffs')}
            sx={{ alignSelf: 'flex-start' }}
          >
            Back to members
          </Button>

          {staff && !isSelf && (
            <Button
              variant="outlined"
              color={archived ? 'primary' : 'warning'}
              startIcon={archived ? <UnarchiveOutlined /> : <ArchiveOutlined />}
              onClick={() => setArchiveOpen(true)}
              disabled={archiving}
              sx={{ alignSelf: { xs: 'stretch', sm: 'auto' } }}
            >
              {archived ? 'Restore member' : 'Archive member'}
            </Button>
          )}
        </Stack>

        {error && <Alert severity="error">{error}</Alert>}
        {message && <Alert severity="success">{message}</Alert>}

        {staff && (
          <StaffDetailPanel
            staff={staff}
            role={staffRole}
            roleLabel={roleLabel}
          />
        )}
      </Stack>

      <BulkDeleteDialog
        open={archiveOpen}
        count={1}
        entityLabel="member"
        mode={archived ? 'restore' : 'archive'}
        onClose={() => !archiving && setArchiveOpen(false)}
        onConfirm={handleArchiveConfirm}
        deleting={archiving}
      />
    </Box>
  );
}

export default StaffProfile;
