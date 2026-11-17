import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ChatBubbleOutline, Search, Send } from '@mui/icons-material';
import { useSearchParams } from 'react-router-dom';
import { markChatThreadRead, openChatThread, sendChatMessage } from '../api/chats';
import { fetchUsers, formatUserName, isUserArchived } from '../api/users';
import { isCustomerRole } from '../api/roles';
import { useAuth } from '../contexts/AuthContext';
import { useChatMessagesRealtime, sortChatMessages } from '../hooks/useChatMessagesRealtime';
import { useChatThreadsRealtime } from '../hooks/useChatThreadsRealtime';
import { palette } from '../theme/colors';

const paperSx = {
  borderColor: palette.border,
  bgcolor: palette.paper,
  borderRadius: 2,
};

function formatChatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function Messages() {
  const { currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedCustomerId = String(searchParams.get('customerId') || '').trim();
  const { threads, loading, error } = useChatThreadsRealtime();
  const [selectedId, setSelectedId] = useState(requestedCustomerId);
  const [threadFilter, setThreadFilter] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [customerQuery, setCustomerQuery] = useState('');
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [pendingMessages, setPendingMessages] = useState([]);
  const bottomRef = useRef(null);

  const { messages, loading: messagesLoading, error: messagesError } = useChatMessagesRealtime(
    selectedId || '',
  );

  const visibleMessages = useMemo(() => {
    const pendingStill = pendingMessages.filter((pending) => (
      !messages.some((message) => (
        message.id === pending.id
        || (
          message.senderId === pending.senderId
          && message.text === pending.text
          && Math.abs((Number(message.createdAtMs) || 0) - pending.createdAtMs) < 20000
        )
      ))
    ));
    return sortChatMessages([...messages, ...pendingStill]);
  }, [messages, pendingMessages]);

  const selectedThread = useMemo(
    () => threads.find((thread) => thread.id === selectedId) || null,
    [threads, selectedId],
  );

  const filteredThreads = useMemo(() => {
    const query = threadFilter.trim().toLowerCase();
    if (!query) return threads;
    return threads.filter((thread) => {
      const haystack = [
        thread.customerName,
        thread.customerEmail,
        thread.lastMessage,
      ].join(' ').toLowerCase();
      return haystack.includes(query);
    });
  }, [threads, threadFilter]);

  const filteredCustomers = useMemo(() => {
    const query = customerQuery.trim().toLowerCase();
    const list = customers.filter((user) => !isUserArchived(user));
    if (!query) return list;
    return list.filter((user) => {
      const haystack = [formatUserName(user), user.email].join(' ').toLowerCase();
      return haystack.includes(query);
    });
  }, [customers, customerQuery]);

  useEffect(() => {
    if (requestedCustomerId) {
      setSelectedId(requestedCustomerId);
    }
  }, [requestedCustomerId]);

  useEffect(() => {
    if (!requestedCustomerId) return undefined;
    let cancelled = false;

    openChatThread(requestedCustomerId)
      .then((thread) => {
        if (cancelled || !thread?.id) return;
        setSelectedId(thread.id);
      })
      .catch((err) => {
        if (!cancelled) {
          setActionError(err.message || 'Unable to open this conversation');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [requestedCustomerId]);

  useEffect(() => {
    setPendingMessages([]);
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return undefined;
    let cancelled = false;

    markChatThreadRead(selectedId).catch((err) => {
      if (!cancelled) {
        console.warn('Failed to mark conversation read:', err);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedId, visibleMessages.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages, selectedId]);

  const handleSelectThread = (threadId) => {
    setActionError('');
    setSelectedId(threadId);
    setSearchParams(threadId ? { customerId: threadId } : {});
  };

  const loadCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    try {
      const users = await fetchUsers();
      setCustomers(
        (Array.isArray(users) ? users : []).filter((user) => isCustomerRole(user.role)),
      );
    } catch (err) {
      setActionError(err.message || 'Failed to load customers');
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  const handleOpenPicker = () => {
    setPickerOpen(true);
    setCustomerQuery('');
    loadCustomers();
  };

  const handleStartConversation = async (customer) => {
    if (!customer?.id) return;
    try {
      const thread = await openChatThread(customer.id);
      setPickerOpen(false);
      handleSelectThread(thread.id);
    } catch (err) {
      setActionError(err.message || 'Unable to start conversation');
    }
  };

  const handleSend = async (event) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || !selectedId || sending) return;

    const createdAtMs = Date.now();
    const optimistic = {
      id: `local-${createdAtMs}`,
      senderId: currentUser?.uid || '',
      senderRole: 'staff',
      senderName: currentUser?.displayName || currentUser?.email || 'Clinic',
      text,
      createdAt: new Date(createdAtMs).toISOString(),
      createdAtMs,
      pending: true,
    };

    setPendingMessages((current) => [...current, optimistic]);
    setDraft('');
    setSending(true);
    setActionError('');
    try {
      await sendChatMessage(selectedId, text);
    } catch (err) {
      setPendingMessages((current) => current.filter((item) => item.id !== optimistic.id));
      setDraft(text);
      setActionError(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <Box>
      <Stack spacing={2}>
        {(error || actionError) && (
          <Alert severity="error">{actionError || error}</Alert>
        )}

        <Paper
          variant="outlined"
          elevation={0}
          sx={{
            ...paperSx,
            display: 'flex',
            minHeight: { xs: 520, md: 'calc(100vh - 180px)' },
            overflow: 'hidden',
            flexDirection: { xs: 'column', md: 'row' },
          }}
        >
          <Box
            sx={{
              width: { xs: '100%', md: 320 },
              borderRight: { md: `1px solid ${palette.border}` },
              borderBottom: { xs: `1px solid ${palette.border}`, md: 'none' },
              display: 'flex',
              flexDirection: 'column',
              minHeight: { xs: 240, md: 'auto' },
            }}
          >
            <Box sx={{ p: 2, borderBottom: `1px solid ${palette.border}` }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ flex: 1 }}>
                  Inbox
                </Typography>
                <Button size="small" onClick={handleOpenPicker}>
                  New
                </Button>
              </Stack>
              <TextField
                size="small"
                fullWidth
                placeholder="Search conversations"
                value={threadFilter}
                onChange={(event) => setThreadFilter(event.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            <Box sx={{ flex: 1, overflowY: 'auto' }}>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                  <CircularProgress size={24} />
                </Box>
              ) : filteredThreads.length === 0 ? (
                <Box sx={{ px: 2, py: 4 }}>
                  <Typography variant="body2" color="text.secondary" textAlign="center">
                    {threadFilter.trim()
                      ? 'No conversations match that search.'
                      : 'No conversations yet. Message a customer to start.'}
                  </Typography>
                </Box>
              ) : (
                <List disablePadding>
                  {filteredThreads.map((thread) => {
                    const selected = thread.id === selectedId;
                    const unread = Number(thread.staffUnreadCount) || 0;
                    return (
                      <ListItemButton
                        key={thread.id}
                        selected={selected}
                        onClick={() => handleSelectThread(thread.id)}
                        sx={{
                          alignItems: 'flex-start',
                          borderBottom: `1px solid ${palette.border}`,
                          bgcolor: unread && !selected ? `${palette.primary}08` : undefined,
                        }}
                      >
                        <ListItemAvatar>
                          <Badge
                            color="error"
                            badgeContent={unread}
                            max={99}
                            overlap="circular"
                          >
                            <Avatar
                              src={thread.customerPhotoURL || undefined}
                              sx={{ bgcolor: palette.navHover, color: 'primary.main' }}
                            >
                              {(thread.customerName || thread.customerEmail || '?').charAt(0).toUpperCase()}
                            </Avatar>
                          </Badge>
                        </ListItemAvatar>
                        <ListItemText
                          primary={(
                            <Typography variant="body2" fontWeight={unread ? 700 : 600} noWrap>
                              {thread.customerName || thread.customerEmail || 'Customer'}
                            </Typography>
                          )}
                          secondary={(
                            <>
                              <Typography variant="caption" color="text.secondary" noWrap display="block">
                                {thread.lastMessage || 'No messages yet'}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {formatChatTime(thread.lastMessageAt || thread.updatedAt)}
                              </Typography>
                            </>
                          )}
                        />
                      </ListItemButton>
                    );
                  })}
                </List>
              )}
            </Box>
          </Box>

          <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            {!selectedId ? (
              <Box
                sx={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  p: 4,
                  gap: 1,
                }}
              >
                <ChatBubbleOutline sx={{ fontSize: 40, color: 'text.secondary' }} />
                <Typography variant="subtitle1" fontWeight={700}>
                  Select a conversation
                </Typography>
                <Typography variant="body2" color="text.secondary" textAlign="center">
                  Chat with customers from the mobile app in real time.
                </Typography>
              </Box>
            ) : (
              <>
                <Box
                  sx={{
                    px: 2.5,
                    py: 1.75,
                    borderBottom: `1px solid ${palette.border}`,
                    bgcolor: palette.backgroundAlt,
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar
                      src={selectedThread?.customerPhotoURL || undefined}
                      sx={{ bgcolor: palette.navHover, color: 'primary.main' }}
                    >
                      {(selectedThread?.customerName || '?').charAt(0).toUpperCase()}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle1" fontWeight={700} noWrap>
                        {selectedThread?.customerName || 'Customer'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {selectedThread?.customerEmail || ''}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>

                <Box sx={{ flex: 1, overflowY: 'auto', px: 2.5, py: 2 }}>
                  {messagesError && (
                    <Alert severity="error" sx={{ mb: 2 }}>{messagesError}</Alert>
                  )}
                  {messagesLoading && visibleMessages.length === 0 ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                      <CircularProgress size={24} />
                    </Box>
                  ) : visibleMessages.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 6 }}>
                      No messages yet. Say hello to start the conversation.
                    </Typography>
                  ) : (
                    <Stack spacing={1.25}>
                      {visibleMessages.map((message) => {
                        const mine = message.senderId === currentUser?.uid
                          || message.senderRole === 'staff';
                        return (
                          <Box
                            key={message.id}
                            sx={{
                              display: 'flex',
                              justifyContent: mine ? 'flex-end' : 'flex-start',
                            }}
                          >
                            <Box
                              sx={{
                                maxWidth: '78%',
                                px: 1.5,
                                py: 1,
                                borderRadius: 2,
                                bgcolor: mine ? palette.primary : palette.backgroundAlt,
                                color: mine ? palette.primaryContrast : palette.text,
                                opacity: message.pending ? 0.72 : 1,
                              }}
                            >
                              {!mine && (
                                <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mb: 0.25 }}>
                                  {message.senderName || 'Customer'}
                                </Typography>
                              )}
                              {mine && (
                                <Typography
                                  variant="caption"
                                  sx={{
                                    fontWeight: 700,
                                    display: 'block',
                                    mb: 0.25,
                                    opacity: 0.85,
                                  }}
                                >
                                  {message.senderName || 'Clinic'}
                                </Typography>
                              )}
                              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                                {message.text}
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{ display: 'block', mt: 0.5, opacity: 0.75 }}
                              >
                                {formatChatTime(message.createdAt)}
                              </Typography>
                            </Box>
                          </Box>
                        );
                      })}
                      <div ref={bottomRef} />
                    </Stack>
                  )}
                </Box>

                <Box
                  component="form"
                  onSubmit={handleSend}
                  sx={{
                    p: 2,
                    borderTop: `1px solid ${palette.border}`,
                    display: 'flex',
                    gap: 1,
                    alignItems: 'flex-end',
                  }}
                >
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Write a message"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    multiline
                    maxRows={4}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        handleSend();
                      }
                    }}
                  />
                  <IconButton
                    type="submit"
                    color="primary"
                    disabled={sending || !draft.trim()}
                    aria-label="Send message"
                  >
                    {sending ? <CircularProgress size={18} /> : <Send />}
                  </IconButton>
                </Box>
              </>
            )}
          </Box>
        </Paper>
      </Stack>

      <Dialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Message a customer</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            size="small"
            placeholder="Search customers"
            value={customerQuery}
            onChange={(event) => setCustomerQuery(event.target.value)}
            sx={{ mt: 1, mb: 1.5 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          {loadingCustomers ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={22} />
            </Box>
          ) : filteredCustomers.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No customers found.
            </Typography>
          ) : (
            <List disablePadding>
              {filteredCustomers.slice(0, 20).map((customer) => (
                <ListItemButton
                  key={customer.id}
                  onClick={() => handleStartConversation(customer)}
                >
                  <ListItemAvatar>
                    <Avatar src={customer.photoURL || undefined}>
                      {(formatUserName(customer) || customer.email || '?').charAt(0).toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={formatUserName(customer) || customer.email}
                    secondary={customer.email}
                  />
                </ListItemButton>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPickerOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Messages;
