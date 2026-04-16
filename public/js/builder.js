let currentStep = 1;
let botSessionId = null;
let selectedDelivery = 'zip';
let githubConnected = false;

// --- Step navigation ---

function goStep(n) {
  if (n > currentStep && !validateStep(currentStep)) return;

  document.getElementById(`step-${currentStep}`).classList.remove('active');
  document.querySelectorAll('.step-item').forEach(el => {
    const s = parseInt(el.dataset.step);
    el.classList.remove('active', 'done');
    if (s < n) el.classList.add('done');
  });

  currentStep = n;
  document.getElementById(`step-${currentStep}`).classList.add('active');
  document.querySelector(`.step-item[data-step="${currentStep}"]`).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// --- Validation ---

function setError(fieldId, show) {
  const fg = document.getElementById(`fg-${fieldId}`);
  if (fg) fg.classList.toggle('has-error', show);
}

function validateStep(step) {
  if (step !== 1) return true;

  const botName = document.getElementById('botName').value.trim();
  const prefix = document.getElementById('prefix').value.trim();
  const ownerName = document.getElementById('ownerName').value.trim();
  const ownerNumber = document.getElementById('ownerNumber').value.trim();

  setError('botName', botName.length < 2 || botName.length > 40);
  setError('prefix', prefix.length < 1 || prefix.length > 5);
  setError('ownerName', !ownerName);
  setError('ownerNumber', !/^\+?[0-9]{7,15}$/.test(ownerNumber));

  return botName.length >= 2 && botName.length <= 40 &&
    prefix.length >= 1 && prefix.length <= 5 &&
    !!ownerName &&
    /^\+?[0-9]{7,15}$/.test(ownerNumber);
}

// --- Feature checkboxes (toggle) ---

document.querySelectorAll('.feature-check').forEach(el => {
  el.addEventListener('click', () => {
    el.classList.toggle('checked');
  });
});

function isChecked(key) {
  const el = document.querySelector(`.feature-check[data-key="${key}"]`);
  return el ? el.classList.contains('checked') : false;
}

// --- Delivery options ---

document.querySelectorAll('.delivery-option').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.delivery-option').forEach(o => o.classList.remove('selected'));
    opt.classList.add('selected');
    selectedDelivery = opt.dataset.delivery;
    const radio = opt.querySelector('input[type=radio]');
    if (radio) radio.checked = true;
  });
});

// --- GitHub OAuth ---

document.getElementById('githubConnectBtn').addEventListener('click', () => {
  if (!botSessionId) {
    showAlert('Click "Generate Bot" once first to create your session, then reconnect GitHub.', 'info');
    return;
  }
  window.location.href = `/api/github/auth?botSessionId=${botSessionId}`;
});

// Check if we returned from GitHub OAuth
const params = new URLSearchParams(window.location.search);
if (params.get('githubConnected') === '1') {
  botSessionId = params.get('botSessionId') || botSessionId;
  githubConnected = true;
  document.getElementById('github-connect-area').style.display = 'none';
  document.getElementById('github-connected-area').style.display = 'block';
  document.querySelector('[data-delivery="github"]').click();
  window.history.replaceState({}, '', '/builder.html');
}

// --- Alert ---

function showAlert(message, type = 'error') {
  const el = document.getElementById('alert');
  el.className = `alert alert-${type} show`;
  el.textContent = message;
  if (type !== 'info') setTimeout(() => el.classList.remove('show'), 8000);
}

// --- Build config from form ---

function buildConfig() {
  return {
    // Identity
    botName:        document.getElementById('botName').value.trim(),
    prefix:         document.getElementById('prefix').value.trim(),
    ownerName:      document.getElementById('ownerName').value.trim(),
    ownerNumber:    document.getElementById('ownerNumber').value.trim(),
    description:    document.getElementById('description').value.trim(),
    stickerName:    document.getElementById('stickerName').value.trim(),
    sessionId:      document.getElementById('sessionId').value.trim(),
    mode:           document.getElementById('mode').value,
    antiDelPath:    document.getElementById('antiDelPath').value,
    aliveImg:       document.getElementById('aliveImg').value.trim(),
    menuImg:        document.getElementById('menuImg').value.trim(),
    // Auto features
    autoStatusSeen:  isChecked('autoStatusSeen'),
    autoStatusReact: isChecked('autoStatusReact'),
    autoStatusReply: isChecked('autoStatusReply'),
    autoStatusMsg:   document.getElementById('autoStatusMsg').value.trim(),
    autoReact:       isChecked('autoReact'),
    autoSticker:     isChecked('autoSticker'),
    autoReply:       isChecked('autoReply'),
    autoVoice:       isChecked('autoVoice'),
    autoTyping:      isChecked('autoTyping'),
    autoRecording:   isChecked('autoRecording'),
    readMessage:     isChecked('readMessage'),
    readCmd:         isChecked('readCmd'),
    welcomeEnabled:  isChecked('welcomeEnabled'),
    alwaysOnline:    isChecked('alwaysOnline'),
    // Anti & security
    antiLink:           isChecked('antiLink'),
    antiBad:            isChecked('antiBad'),
    antiVV:             isChecked('antiVV'),
    deleteLinks:        isChecked('deleteLinks'),
    customReact:        isChecked('customReact'),
    customReactEmojis:  document.getElementById('customReactEmojis').value.trim(),
  };
}

// --- Main generate / deliver ---

async function handleGenerate() {
  const btn = document.getElementById('generateBtn');

  if (selectedDelivery === 'shared') {
    const phone = document.getElementById('sharedPhone').value.trim();
    window.location.href = phone
      ? `/shared.html?phone=${encodeURIComponent(phone)}`
      : '/shared.html';
    return;
  }

  if (!validateStep(1)) { goStep(1); return; }

  btn.disabled = true;
  btn.textContent = 'Generating...';

  try {
    const res = await fetch('/api/bot/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildConfig()),
    });

    const data = await res.json();
    if (!res.ok) {
      showAlert(data.error || 'Generation failed.');
      btn.disabled = false;
      btn.textContent = '⚙️ Generate Bot';
      return;
    }

    botSessionId = data.sessionId;

    if (selectedDelivery === 'zip') {
      btn.textContent = '⬇️ Downloading...';
      window.location.href = `/api/bot/download/${botSessionId}`;
      setTimeout(() => { btn.disabled = false; btn.textContent = '⚙️ Generate Bot'; }, 3000);
    } else if (selectedDelivery === 'github') {
      if (!githubConnected) {
        window.location.href = `/api/github/auth?botSessionId=${botSessionId}`;
        return;
      }
      await pushToGitHub();
      btn.disabled = false;
      btn.textContent = '⚙️ Generate Bot';
    }
  } catch {
    showAlert('Network error. Please try again.');
    btn.disabled = false;
    btn.textContent = '⚙️ Generate Bot';
  }
}

async function pushToGitHub() {
  const repoName = document.getElementById('repoName').value.trim();
  const createNew = document.getElementById('createNew').checked;

  if (!repoName) { showAlert('Please enter a repository name.'); return; }

  const btn = document.getElementById('generateBtn');
  btn.textContent = '🐙 Pushing to GitHub...';

  try {
    const res = await fetch('/api/github/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botSessionId, repoName, createNew }),
    });
    const data = await res.json();
    if (!res.ok) { showAlert(data.error || 'Push failed.'); return; }

    showAlert(`✅ Pushed to GitHub: ${data.repoUrl}`, 'success');
    setTimeout(() => window.open(data.repoUrl, '_blank'), 1500);
  } catch {
    showAlert('Failed to push to GitHub. Try again.');
  }
}
