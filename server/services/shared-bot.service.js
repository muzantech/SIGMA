const { fork } = require('child_process');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');

// deploySessionId -> SessionEntry
const sessions = new Map();

// Event listeners: deploySessionId -> { qr: Set<fn>, connected: Set<fn> }
const listeners = new Map();

/**
 * @typedef {{ worker: import('child_process').ChildProcess, status: string, qrBuffer: string|null, phoneNumber: string, createdAt: Date, lastActivity: Date }} SessionEntry
 */

function getListeners(id) {
  if (!listeners.has(id)) listeners.set(id, { qr: new Set(), connected: new Set() });
  return listeners.get(id);
}

function emitQR(id, qr) {
  const session = sessions.get(id);
  if (session) { session.qrBuffer = qr; session.lastActivity = new Date(); }
  for (const fn of (getListeners(id).qr)) fn(qr);
}

function emitConnected(id) {
  const session = sessions.get(id);
  if (session) { session.status = 'connected'; session.lastActivity = new Date(); }
  for (const fn of (getListeners(id).connected)) fn();
}

function onQR(id, fn) {
  getListeners(id).qr.add(fn);
  return () => getListeners(id).qr.delete(fn);
}

function onConnected(id, fn) {
  getListeners(id).connected.add(fn);
  return () => getListeners(id).connected.delete(fn);
}

function getSession(id) {
  return sessions.get(id) || null;
}

function canStartSession() {
  const activeSessions = [...sessions.values()].filter(s => s.status !== 'disconnected');
  return activeSessions.length < config.maxSharedSessions;
}

async function startSession(phoneNumber) {
  if (!canStartSession()) {
    throw new Error('Maximum shared bot sessions reached. Please try again later.');
  }

  const deploySessionId = uuidv4();
  const sessionDir = path.join(__dirname, '../../sessions', deploySessionId);

  const entry = {
    worker: null,
    status: 'pending',
    qrBuffer: null,
    phoneNumber,
    createdAt: new Date(),
    lastActivity: new Date(),
  };
  sessions.set(deploySessionId, entry);

  const worker = fork(path.join(__dirname, '../workers/bot-worker.js'), [], {
    env: {
      ...process.env,
      SESSION_DIR: sessionDir,
      OWNER_NUMBER: phoneNumber,
      BOT_NAME: 'Sigma MDX',
      BOT_PREFIX: '!',
    },
    silent: false,
  });

  entry.worker = worker;

  worker.on('message', (msg) => {
    if (msg.type === 'qr') emitQR(deploySessionId, msg.data);
    if (msg.type === 'connected') emitConnected(deploySessionId);
    if (msg.type === 'disconnected') {
      entry.status = 'disconnected';
      entry.lastActivity = new Date();
    }
  });

  worker.on('exit', () => {
    entry.status = 'disconnected';
    entry.worker = null;
  });

  worker.on('error', (err) => {
    console.error(`[SharedBot] Worker error for ${deploySessionId}:`, err.message);
    entry.status = 'disconnected';
  });

  return deploySessionId;
}

function stopSession(deploySessionId) {
  const entry = sessions.get(deploySessionId);
  if (!entry) return;
  if (entry.worker) {
    entry.worker.kill('SIGTERM');
    entry.worker = null;
  }
  entry.status = 'disconnected';
  listeners.delete(deploySessionId);
}

function deleteSession(deploySessionId) {
  stopSession(deploySessionId);
  sessions.delete(deploySessionId);
}

// Garbage collect idle or old sessions every 10 minutes
setInterval(() => {
  const now = Date.now();
  const ttlMs = config.sessionTtlHours * 60 * 60 * 1000;
  for (const [id, entry] of sessions) {
    const age = now - entry.lastActivity.getTime();
    if (entry.status === 'disconnected' || age > ttlMs) {
      deleteSession(id);
    }
  }
}, 10 * 60 * 1000);

module.exports = { startSession, stopSession, deleteSession, getSession, onQR, onConnected };
