const chatModel = require('../models/chat');
const userModel = require('../models/user');
const { notifyChatMessage } = require('../services/notificationService');

function isCustomerUser(req) {
  return chatModel.isCustomerRole(req.userProfile?.role);
}

function senderNameFromRequest(req) {
  if (req.userProfile) {
    return userModel.formatUserName(req.userProfile) || req.userProfile.email || '';
  }
  return req.auth?.email || '';
}

function forbid(res, message = 'Not authorized') {
  return res.status(403).json({ success: false, error: message });
}

function requireStaff(req, res) {
  if (!req.userId) {
    res.status(401).json({ success: false, error: 'Authentication required' });
    return false;
  }
  if (isCustomerUser(req)) {
    forbid(res, 'Staff access required');
    return false;
  }
  return true;
}

function canAccessThread(req, threadId) {
  if (!req.userId || !threadId) return false;
  if (isCustomerUser(req)) {
    return String(threadId) === String(req.userId);
  }
  return true;
}

async function loadCustomerForThread(threadId) {
  const customer = await userModel.findById(threadId);
  if (!customer || !chatModel.isCustomerRole(customer.role)) {
    const error = new Error('Customer not found');
    error.statusCode = 404;
    throw error;
  }
  return customer;
}

async function listThreads(req, res) {
  try {
    if (!requireStaff(req, res)) return;

    const data = await chatModel.listThreads();
    res.json({ success: true, data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

async function getMyThread(req, res) {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }
    if (!isCustomerUser(req)) {
      return forbid(res, 'Customer access required');
    }

    const customer = req.userProfile || await userModel.findById(req.userId);
    if (!customer) {
      return res.status(403).json({ success: false, error: 'Customer profile not found' });
    }

    const data = await chatModel.getOrCreateThreadForCustomer(customer);
    res.json({ success: true, data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

async function openThread(req, res) {
  try {
    if (!requireStaff(req, res)) return;

    const customerId = String(req.body?.customerId || '').trim();
    if (!customerId) {
      return res.status(400).json({ success: false, error: 'customerId is required' });
    }

    const customer = await loadCustomerForThread(customerId);
    const data = await chatModel.getOrCreateThreadForCustomer(customer);
    res.json({ success: true, data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

async function getThread(req, res) {
  try {
    const { id } = req.params;
    if (!canAccessThread(req, id)) {
      return forbid(res);
    }

    let data = await chatModel.getThread(id);
    if (!data && isCustomerUser(req)) {
      const customer = req.userProfile || await userModel.findById(req.userId);
      if (customer) {
        data = await chatModel.getOrCreateThreadForCustomer(customer);
      }
    }

    if (!data) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    res.json({ success: true, data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

async function listMessages(req, res) {
  try {
    const { id } = req.params;
    if (!canAccessThread(req, id)) {
      return forbid(res);
    }

    const thread = await chatModel.getThread(id);
    if (!thread && !isCustomerUser(req)) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    const data = await chatModel.listMessages(id);
    res.json({ success: true, data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

async function sendMessage(req, res) {
  try {
    const { id } = req.params;
    if (!canAccessThread(req, id)) {
      return forbid(res);
    }

    const customer = isCustomerUser(req)
      ? (req.userProfile || await userModel.findById(req.userId))
      : await loadCustomerForThread(id);

    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    const result = await chatModel.sendMessage({
      threadId: id,
      senderId: req.userId,
      senderRole: isCustomerUser(req) ? 'customer' : (req.userProfile?.role || 'staff'),
      senderName: senderNameFromRequest(req),
      text: req.body?.text,
      customer,
    });

    const preview = String(result.message?.text || '').slice(0, 140);
    notifyChatMessage({
      fromCustomer: isCustomerUser(req),
      customerId: customer.id,
      customerName: userModel.formatUserName(customer) || customer.email || 'Customer',
      senderName: result.message?.senderName || '',
      preview,
      threadId: result.thread?.id || id,
    }).catch((notifyErr) => {
      console.warn('Failed to create chat notification:', notifyErr.message);
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

async function markRead(req, res) {
  try {
    const { id } = req.params;
    if (!canAccessThread(req, id)) {
      return forbid(res);
    }

    const existing = await chatModel.getThread(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    const data = await chatModel.markThreadRead({
      threadId: id,
      asCustomer: isCustomerUser(req),
    });

    res.json({ success: true, data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

module.exports = {
  listThreads,
  getMyThread,
  openThread,
  getThread,
  listMessages,
  sendMessage,
  markRead,
};
