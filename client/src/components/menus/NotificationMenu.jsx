import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Box,
  Button,
  CircularProgress,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Menu,
  Tooltip,
  Typography,
} from '@mui/material';
import { NotificationsNoneOutlined } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { usePermissions } from '../../contexts/PermissionsContext';
import { useNotificationsRealtime } from '../../hooks/useNotificationsRealtime';
import { palette } from '../../theme/colors';

function formatNotificationTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function NotificationMenu({ iconColor = 'inherit' }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { roleKey } = usePermissions();
  const [anchorEl, setAnchorEl] = useState(null);
  const {
    notifications,
    loading,
    unreadCount,
    markRead,
    markAllRead,
  } = useNotificationsRealtime({
    userId: currentUser?.uid,
    roleKey,
  });

  const open = Boolean(anchorEl);

  const visibleNotifications = useMemo(
    () => notifications.slice(0, 8),
    [notifications],
  );

  const handleOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleItemClick = async (notification) => {
    if (!notification.read) {
      await markRead(notification.id);
    }

    handleClose();

    const appointmentId = String(notification.appointmentId || '').trim();
    if (appointmentId) {
      navigate(`/dashboard/appointments/${appointmentId}`);
      return;
    }

    const threadId = String(notification.threadId || '').trim();
    if (notification.type === 'chat_message' || threadId) {
      navigate(threadId ? `/dashboard/messages?customerId=${threadId}` : '/dashboard/messages');
    }
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
  };

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton onClick={handleOpen} sx={{ color: iconColor, mr: 1 }}>
          <Badge badgeContent={unreadCount} color="error" max={99}>
            <NotificationsNoneOutlined />
          </Badge>
        </IconButton>
      </Tooltip>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              width: 360,
              maxWidth: '92vw',
              mt: 1,
              borderRadius: 2,
              border: `1px solid ${palette.border}`,
            },
          },
        }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Notifications
          </Typography>
          {unreadCount > 0 ? (
            <Button size="small" onClick={handleMarkAllRead}>
              Mark all read
            </Button>
          ) : null}
        </Box>
        <Divider />

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={22} />
          </Box>
        ) : visibleNotifications.length === 0 ? (
          <Box sx={{ px: 2, py: 3 }}>
            <Typography variant="body2" color="text.secondary">
              No notifications yet.
            </Typography>
          </Box>
        ) : (
          <List dense disablePadding sx={{ maxHeight: 360, overflowY: 'auto' }}>
            {visibleNotifications.map((notification) => (
              <ListItem
                key={notification.id}
                alignItems="flex-start"
                sx={{
                  bgcolor: notification.read ? 'transparent' : `${palette.primary}08`,
                  cursor: 'pointer',
                }}
                onClick={() => handleItemClick(notification)}
              >
                <ListItemText
                  primary={(
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: notification.read ? 500 : 700 }}
                    >
                      {notification.title}
                    </Typography>
                  )}
                  secondary={(
                    <>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        {notification.body}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                        {formatNotificationTime(notification.createdAt)}
                      </Typography>
                    </>
                  )}
                />
              </ListItem>
            ))}
          </List>
        )}
      </Menu>
    </>
  );
}

NotificationMenu.propTypes = {
  iconColor: PropTypes.string,
};

export default NotificationMenu;
