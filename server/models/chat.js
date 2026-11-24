/**
 * Chat model backed by Firestore
 * Collection: chatThreads
 * Subcollection: chatThreads/{customerUid}/messages
 *
 * One thread per customer. Clinic staff share the inbox.
 */

const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const userModel = require('./user');

const MAX_MESSAGE_LENGTH = 2000;

function threadsCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('chatThreads');
}

function messagesCollection(threadId) {
  return threadsCollection().doc(String(threadId)).collection('messages');
}

function isCustomerRole(role) {
  const key = String(role || '').trim().toLowerCase();
  return key === 'customer' || key === 'patient' || key === 'client';
}

function serializeTimestamp(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}

function serializeThread(doc) {
  if (!doc || !doc.exists) return null;
  const data = doc.data() || {};
  const lastMessageAt = serializeTimestamp(data.lastMessageAt);
  const lastMessageAtMs = Number(data.lastMessageAtMs)
    || (lastMessageAt ? new Date(lastMessageAt).getTime() : 0);

  return {
    id: doc.id,
    customerId: data.customerId || doc.id,
    customerName: data.customerName || '',
    customerEmail: data.customerEmail || '',
    customerPhotoURL: data.customerPhotoURL || '',
    lastMessage: data.lastMessage || '',
    lastMessageAt: lastMessageAt || (lastMessageAtMs ? new Date(lastMessageAtMs).toISOString() : null),
    lastMessageAtMs,
    lastSenderRole: data.lastSenderRole || '',
    lastSenderId: data.lastSenderId || '',
    lastSenderName: data.lastSenderName || '',
    customerUnreadCount: Number(data.customerUnreadCount) || 0,
    staffUnreadCount: Number(data.staffUnreadCount) || 0,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

function serializeMessage(doc) {
  if (!doc || !doc.exists) return null;
  const data = doc.data() || {};
  const createdAt = serializeTimestamp(data.createdAt);
  const createdAtMs = Number(data.createdAtMs)
    || (createdAt ? new Date(createdAt).getTime() : 0);

  return {
    id: doc.id,
    senderId: data.senderId || '',
    senderRole: data.senderRole || '',
    senderName: data.senderName || '',
    text: data.text || '',
    createdAt: createdAt || (createdAtMs ? new Date(createdAtMs).toISOString() : null),
    createdAtMs,
  };
}

function sortThreads(items) {
  return [...items].sort((a, b) => {
    const aTime = Number(a.lastMessageAtMs)
      || (a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0)
      || (a.updatedAt ? new Date(a.updatedAt).getTime() : 0);
    const bTime = Number(b.lastMessageAtMs)
      || (b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0)
      || (b.updatedAt ? new Date(b.updatedAt).getTime() : 0);
    return bTime - aTime;
  });
}

function sortMessages(items) {
  return [...items].sort((a, b) => {
    const aTime = Number(a.createdAtMs)
      || (a.createdAt ? new Date(a.createdAt).getTime() : 0);
    const bTime = Number(b.createdAtMs)
      || (b.createdAt ? new Date(b.createdAt).getTime() : 0);
    return aTime - bTime;
  });
}

function customerSnapshot(user) {
  return {
    customerId: user.id,
    customerName: userModel.formatUserName(user) || user.email || 'Customer',
    customerEmail: user.email || '',
    customerPhotoURL: user.photoURL || '',
  };
}

async function getOrCreateThreadForCustomer(user) {
  if (!user?.id) {
    const error = new Error('Customer is required');
    error.statusCode = 400;
    throw error;
  }

  const ref = threadsCollection().doc(String(user.id));
  const existing = await ref.get();
  const snapshot = customerSnapshot(user);

  if (!existing.exists) {
    await ref.set({
      ...snapshot,
      lastMessage: '',
      lastMessageAt: null,
      lastSenderRole: '',
      lastSenderId: '',
      lastSenderName: '',
      customerUnreadCount: 0,
      staffUnreadCount: 0,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  } else {
    await ref.set(snapshot, { merge: true });
  }

  const doc = await ref.get();
  return serializeThread(doc);
}

async function withLiveCustomers(threads) {
  const users = await userModel.findByIds(threads.map((thread) => thread.customerId || thread.id));
  const writes = [];
  const presented = threads.map((thread) => {
    const user = users.get(thread.customerId || thread.id);
    if (!user) return thread;
    const next = {
      ...thread,
      customerId: user.id,
      customerName: userModel.formatUserName(user) || thread.customerName || user.email || 'Customer',
      customerEmail: user.email || thread.customerEmail || '',
      customerPhotoURL: user.photoURL || thread.customerPhotoURL || '',
    };
    if (
      next.customerId !== thread.customerId
      || next.customerName !== thread.customerName
      || next.customerEmail !== thread.customerEmail
      || next.customerPhotoURL !== thread.customerPhotoURL
    ) {
      writes.push(threadsCollection().doc(thread.id).set({
        customerId: next.customerId,
        customerName: next.customerName,
        customerEmail: next.customerEmail,
        customerPhotoURL: next.customerPhotoURL,
      }, { merge: true }));
    }
    return next;
  });
  if (writes.length > 0) await Promise.all(writes);
  return presented;
}

async function listThreads() {
  const snapshot = await threadsCollection().get();
  const threads = snapshot.docs.map(serializeThread).filter(Boolean);
  return sortThreads(await withLiveCustomers(threads));
}

async function getThread(threadId) {
  if (!threadId) return null;
  const doc = await threadsCollection().doc(String(threadId)).get();
  const thread = serializeThread(doc);
  if (!thread) return null;
  const [withCustomer] = await withLiveCustomers([thread]);
  return withCustomer;
}

async function listMessages(threadId) {
  const snapshot = await messagesCollection(threadId).get();
  return sortMessages(snapshot.docs.map(serializeMessage).filter(Boolean));
}

async function sendMessage({
  threadId,
  senderId,
  senderRole,
  senderName,
  text,
  customer,
}) {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    const error = new Error('Message text is required');
    error.statusCode = 400;
    throw error;
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    const error = new Error(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer`);
    error.statusCode = 400;
    throw error;
  }

  const thread = await getOrCreateThreadForCustomer(customer);
  const id = thread.id || threadId;
  const fromCustomer = isCustomerRole(senderRole);
  const role = fromCustomer ? 'customer' : 'staff';
  const name = String(senderName || '').trim() || (fromCustomer ? 'Customer' : 'Clinic');

  const nowMs = Date.now();
  const messageRef = await messagesCollection(id).add({
    senderId: String(senderId || '').trim(),
    senderRole: role,
    senderName: name,
    text: trimmed,
    createdAt: FieldValue.serverTimestamp(),
    createdAtMs: nowMs,
  });

  await threadsCollection().doc(id).set({
    lastMessage: trimmed,
    lastMessageAt: FieldValue.serverTimestamp(),
    lastMessageAtMs: nowMs,
    lastSenderRole: role,
    lastSenderId: String(senderId || '').trim(),
    lastSenderName: name,
    customerUnreadCount: fromCustomer ? 0 : FieldValue.increment(1),
    staffUnreadCount: fromCustomer ? FieldValue.increment(1) : 0,
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });

  const messageDoc = await messageRef.get();
  const updatedThread = await getThread(id);

  return {
    thread: updatedThread,
    message: serializeMessage(messageDoc),
  };
}

async function markThreadRead({ threadId, asCustomer }) {
  const ref = threadsCollection().doc(String(threadId));
  const existing = await ref.get();
  if (!existing.exists) {
    const error = new Error('Conversation not found');
    error.statusCode = 404;
    throw error;
  }

  await ref.update({
    [asCustomer ? 'customerUnreadCount' : 'staffUnreadCount']: 0,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return getThread(threadId);
}

module.exports = {
  MAX_MESSAGE_LENGTH,
  isCustomerRole,
  serializeThread,
  serializeMessage,
  sortThreads,
  sortMessages,
  getOrCreateThreadForCustomer,
  listThreads,
  getThread,
  listMessages,
  sendMessage,
  markThreadRead,
};
