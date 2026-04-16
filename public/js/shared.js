let deploySessionId = null;
let eventSource = null;

// Pre-fill phone from URL params (coming from builder)
const params = new URLSearchParams(window.location.search);
if (params.get('phone')) {
  document.getElementById('phoneInput').value = params.get('phone');
}

function showError(msg) {
  const el = document.getElementById('form-error');
  el.textContent = msg;
  el.classList.add('show');
}

function hideError() {
  document.getElementById('form-error').classList.remove('show');
}

async function startDeploy() {
  hideError();
  const phoneNumber = document.getElementById('phoneInput').value.trim();

  if (!/^\+?[0-9]{7,15}$/.test(phoneNumber)) {
    showError('Please enter a valid phone number including country code.');
    return;
  }

  try {
    const res = await fetch('/api/deploy/shared', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber }),
    });
    const data = await res.json();
    if (!res.ok) { showError(data.error || 'Failed to start session.'); return; }

    deploySessionId = data.deploySessionId;
    document.getElementById('setup-form').style.display = 'none';
    document.getElementById('qr-section').style.display = 'block';

    startQRStream(data.qrEndpoint);
  } catch {
    showError('Network error. Please try again.');
  }
}

function startQRStream(endpoint) {
  if (eventSource) eventSource.close();

  eventSource = new EventSource(endpoint);

  eventSource.onmessage = (e) => {
    const data = JSON.parse(e.data);

    if (data.qr) {
      const qrBox = document.getElementById('qr-box');
      qrBox.innerHTML = `<img src="${data.qr}" alt="QR Code" />`;
      setStatus('pending', 'Scan the QR code with WhatsApp');
    }

    if (data.status === 'connected') {
      eventSource.close();
      showConnected();
    }
  };

  eventSource.onerror = () => {
    setStatus('error', 'Connection lost. Trying to reconnect...');
  };
}

function setStatus(type, text) {
  const badge = document.getElementById('status-badge');
  badge.className = `status-badge status-${type}${type === 'pending' ? ' pulse' : ''}`;
  const icons = { pending: '⏳', connected: '✅', error: '❌' };
  badge.innerHTML = `<span>${icons[type] || '⏳'}</span> ${text}`;
}

function showConnected() {
  document.getElementById('qr-section').style.display = 'none';
  document.getElementById('connected-section').style.display = 'block';
}

async function stopSession() {
  if (!deploySessionId) return;
  if (eventSource) { eventSource.close(); eventSource = null; }

  await fetch(`/api/deploy/session/${deploySessionId}`, { method: 'DELETE' }).catch(() => {});
  resetPage();
}

function resetPage() {
  deploySessionId = null;
  document.getElementById('setup-form').style.display = 'block';
  document.getElementById('qr-section').style.display = 'none';
  document.getElementById('connected-section').style.display = 'none';
  document.getElementById('qr-box').innerHTML = '<div class="qr-placeholder pulse">Generating QR code...</div>';
  hideError();
}
