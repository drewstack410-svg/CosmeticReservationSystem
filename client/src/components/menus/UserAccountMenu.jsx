import {
  Avatar,
  Box,
  Chip,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import Logout from '@mui/icons-material/Logout';
import Person from '@mui/icons-material/Person';
import Settings from '@mui/icons-material/Settings';
import VpnKey from '@mui/icons-material/VpnKey';
import PropTypes from 'prop-types';
import { colors, palette } from '../../theme/colors';

function UserAccountMenu({
  anchorEl,
  open,
  onClose,
  displayName,
  email,
  roleLabel,
  avatarLabel,
  photoURL,
  onProfile,
  onSettings,
  onLicensing,
  onSignOut,
  showSettings = false,
  showLicensing = true,
}) {
  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      slotProps={{
        paper: {
          elevation: 0,
          sx: {
            mt: 1.25,
            minWidth: 280,
            maxWidth: 320,
            borderRadius: 2,
            overflow: 'hidden',
            border: `1px solid ${palette.border}`,
            bgcolor: palette.paper,
            boxShadow: '0 12px 32px rgba(15, 23, 42, 0.14)',
          },
        },
        list: {
          sx: { py: 0 },
        },
      }}
    >
      <Box
        sx={{
          px: 2.5,
          py: 2,
          bgcolor: palette.backgroundAlt,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar
            src={photoURL || undefined}
            sx={{
              width: 48,
              height: 48,
              bgcolor: colors.primary.main,
              color: '#fff',
              border: `2px solid ${palette.secondaryLight}`,
              fontWeight: 700,
            }}
          >
            {avatarLabel}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              variant="subtitle2"
              fontWeight={700}
              noWrap
              sx={{ color: palette.text, lineHeight: 1.3 }}
            >
              {displayName || 'User'}
            </Typography>
            {email && (
              <Typography
                variant="caption"
                noWrap
                display="block"
                sx={{ color: palette.textMuted, mt: 0.25 }}
              >
                {email}
              </Typography>
            )}
            <Chip
              label={roleLabel}
              size="small"
              sx={{
                mt: 0.75,
                height: 22,
                fontSize: '0.6875rem',
                fontWeight: 600,
                textTransform: 'capitalize',
                bgcolor: palette.paper,
                color: palette.text,
                border: `1px solid ${palette.border}`,
              }}
            />
          </Box>
        </Stack>
      </Box>

      <MenuItem
        onClick={onProfile}
        sx={{
          py: 1.35,
          px: 2,
          color: palette.text,
          '&:hover': {
            bgcolor: palette.navHover,
          },
        }}
      >
        <ListItemIcon sx={{ minWidth: 36, color: 'primary.main' }}>
          <Person fontSize="small" />
        </ListItemIcon>
        <Typography variant="body2" fontWeight={600} sx={{ color: palette.text }}>
          Profile
        </Typography>
      </MenuItem>

      {showSettings && (
        <MenuItem
          onClick={onSettings}
          sx={{
            py: 1.35,
            px: 2,
            color: palette.text,
            '&:hover': {
              bgcolor: palette.navHover,
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: 36, color: 'primary.main' }}>
            <Settings fontSize="small" />
          </ListItemIcon>
          <Typography variant="body2" fontWeight={600} sx={{ color: palette.text }}>
            Settings
          </Typography>
        </MenuItem>
      )}

      {showLicensing && (
        <MenuItem
          onClick={onLicensing}
          sx={{
            py: 1.35,
            px: 2,
            color: palette.text,
            '&:hover': {
              bgcolor: palette.navHover,
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: 36, color: 'primary.main' }}>
            <VpnKey fontSize="small" />
          </ListItemIcon>
          <Typography variant="body2" fontWeight={600} sx={{ color: palette.text }}>
            Licensing
          </Typography>
        </MenuItem>
      )}

      <MenuItem
        onClick={onSignOut}
        sx={{
          py: 1.35,
          px: 2,
          color: palette.text,
          '&:hover': {
            bgcolor: palette.navHover,
          },
        }}
      >
        <ListItemIcon sx={{ minWidth: 36, color: palette.error }}>
          <Logout fontSize="small" />
        </ListItemIcon>
        <Typography variant="body2" fontWeight={600} sx={{ color: palette.text }}>
          Sign out
        </Typography>
      </MenuItem>
    </Menu>
  );
}

UserAccountMenu.propTypes = {
  anchorEl: PropTypes.object,
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  displayName: PropTypes.string,
  email: PropTypes.string,
  roleLabel: PropTypes.string,
  avatarLabel: PropTypes.string,
  photoURL: PropTypes.string,
  onProfile: PropTypes.func.isRequired,
  onSettings: PropTypes.func,
  onLicensing: PropTypes.func,
  onSignOut: PropTypes.func.isRequired,
  showSettings: PropTypes.bool,
  showLicensing: PropTypes.bool,
};

export default UserAccountMenu;
