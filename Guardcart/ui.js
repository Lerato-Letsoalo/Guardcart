'use strict';
// ==========================================================
// GuardCart — ui.js
// All UI chrome: toast notifications, top bar, telemetry
// footer, notification panel, welcome modal, API key
// management, and CSV export.
// ==========================================================

// ── Toast ──────────────────────────────────────────────────
function showToast(msg, type) {
  try {
    const toast = document.getElementById('toast');
    const msgEl = document.getElementById('toastMsg');
    const iconEl = document.getElementById('toastIcon');
    if (!toast || !msgEl) return;

    msgEl.textContent = msg;
    toast.className   = `toast toast-${type} show`;

    const icons = {
      success: '<polyline points="20 6 9 17 4 12"/>',
      error:   '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
      warn:    '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    };
    const strokes = { success: 'var(--green)', error: 'var(--red)', warn: 'var(--amber)' };

    if (iconEl) {
      iconEl.setAttribute('stroke', strokes[type] || 'var(--blue)');
      iconEl.innerHTML = icons[type] || icons.success;
    }

    setTimeout(() => { if (toast) toast.classList.remove('show'); }, 3000);
  } catch (e) {
    console.error('Toast error:', e);
  }
}

// ── Top bar injection ──────────────────────────────────────
function injectTopbar() {
  const appShell = document.getElementById('appShell');
  if (!appShell) return;
  if (document.getElementById('topbar')) return; // already injected

  const topbar = document.createElement('div');
  topbar.className = 'topbar';
  topbar.id = 'topbar';
  topbar.innerHTML = `
    <div class="topbar-left" id="topbarPath">Dashboard</div>
    <div class="topbar-right">
      <button class="topbar-btn" onclick="exportTransactions()" title="Export transactions as CSV">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
      </button>
      <button class="topbar-btn" onclick="toggleNotifPanel()" title="Notifications">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        <div class="notif-badge" id="notifBadge" style="display:none;">0</div>
      </button>
      <button class="topbar-btn" onclick="nav('settings')" title="Settings">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      </button>
    </div>`;

  const mainEl = appShell.querySelector('.main');
  if (mainEl) {
    appShell.insertBefore(topbar, mainEl);
  } else {
    appShell.prepend(topbar);
  }
}

// ── Telemetry bar injection ────────────────────────────────
function injectTelemetryBar() {
  const appShell = document.getElementById('appShell');
  if (!appShell) return;
  if (document.querySelector('.telemetry-bar')) return;

  const bar = document.createElement('div');
  bar.className = 'telemetry-bar';
  bar.innerHTML = `
    <div class="tl-live"><div class="tl-live-dot"></div>LIVE</div>
    <div class="tl-divider"></div>
    <div class="tl-msg" id="tlMsg">Initialising agents…</div>
    <div class="tl-divider"></div>
    <div class="tl-clock" id="tlClock">--:--:--</div>`;
  appShell.appendChild(bar);
}

// ── Telemetry ticker ───────────────────────────────────────
const TELEMETRY_MSGS = [
  'Fraud Agent scanned takealot.com — Trust: 96/100',
  'Budget Agent: 3 users approaching monthly limits',
  'Impulse Agent blocked a late-night flash sale attempt',
  'New suspicious domain flagged: cheap-appliances-sa.net',
  'Safe purchase approved: Sony headphones via Incredible',
  'Price anomaly detected: item at 94% below retail value',
  'Fraud Agent: SSL check passed for woolworths.co.za',
  'Budget Agent: category "Electronics" at 71% this month',
];
let _tlIdx = 0;

function startTelemetry() {
  _updateClock();
  setInterval(_updateClock, 1000);
  _rotateTelemetry();
  setInterval(_rotateTelemetry, 5000);
}

function _updateClock() {
  const el = document.getElementById('tlClock');
  if (el) el.textContent = new Date().toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function _rotateTelemetry() {
  const el = document.getElementById('tlMsg');
  if (!el) return;
  el.style.opacity = '0';
  setTimeout(() => {
    el.textContent  = TELEMETRY_MSGS[_tlIdx % TELEMETRY_MSGS.length];
    el.style.opacity = '1';
    _tlIdx++;
  }, 300);
}

// ── Notification panel ─────────────────────────────────────
const NOTIFS = [
  { type: 'danger', title: 'Scam site blocked',    body: 'suspicious-deals.io was blocked. Trust score: 12/100. No SSL, domain 3 days old.', time: '2 hours ago' },
  { type: 'warn',   title: 'Budget warning',        body: 'You have used 62% of your R15 000 monthly budget. R5 700 remaining.', time: '5 hours ago' },
  { type: 'warn',   title: 'Impulse nudge sent',    body: 'Nike Air Max checkout triggered a cooling-off period. Late-night first-visit purchase.', time: '6 hours ago' },
  { type: 'safe',   title: 'Purchase approved',     body: 'Takealot laptop stand (R749) cleared by all three agents. Safe to buy.', time: 'Yesterday' },
  { type: 'safe',   title: 'Weekly report ready',   body: 'Your spending summary for the week ending 8 June is ready to view.', time: 'Yesterday' },
];

function toggleNotifPanel() {
  const panel   = document.getElementById('notifPanel');
  const overlay = document.getElementById('notifOverlay');
  if (!panel) return;
  const isOpen = panel.classList.contains('open');
  if (isOpen) {
    closeNotifPanel();
  } else {
    panel.classList.add('open');
    if (overlay) overlay.classList.add('open');
  }
}

function closeNotifPanel() {
  const panel   = document.getElementById('notifPanel');
  const overlay = document.getElementById('notifOverlay');
  if (panel)   panel.classList.remove('open');
  if (overlay) overlay.classList.remove('open');
}

function renderNotifs() {
  const list = document.getElementById('notifList');
  if (!list) return;

  const iconMap = {
    danger: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    warn:   `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    safe:   `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  };
  const bgMap = { danger: 'var(--red-lt)', warn: 'var(--amber-lt)', safe: 'var(--green-lt)' };

  if (NOTIFS.length === 0) {
    list.innerHTML = '<div style="padding:40px 20px;text-align:center;color:var(--text3);font-size:13px;">No notifications</div>';
    return;
  }

  list.innerHTML = NOTIFS.map((n, i) => `
    <div style="display:flex;gap:12px;padding:14px 20px;border-bottom:1px solid var(--border);cursor:pointer;transition:background 0.12s;"
         onmouseover="this.style.background='var(--bg2)'"
         onmouseout="this.style.background=''"
         onclick="dismissNotif(${i}, this)">
      <div style="width:30px;height:30px;border-radius:8px;background:${bgMap[n.type]};display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;">
        ${iconMap[n.type] || ''}
      </div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:13px;font-weight:600;margin-bottom:2px;">${n.title}</div>
        <div style="font-size:12px;color:var(--text2);line-height:1.5;">${n.body}</div>
        <div style="font-size:11px;color:var(--text3);font-family:var(--mono);margin-top:4px;">${n.time}</div>
      </div>
    </div>`).join('');
}

function dismissNotif(idx, el) {
  NOTIFS.splice(idx, 1);
  if (el) el.remove();
  updateNotifBadge();
  if (NOTIFS.length === 0) renderNotifs();
}

function updateNotifBadge() {
  const badge = document.getElementById('notifBadge');
  if (!badge) return;
  badge.textContent   = NOTIFS.length;
  badge.style.display = NOTIFS.length ? 'flex' : 'none';
}

// ── Welcome modal ──────────────────────────────────────────
function showWelcome() {
  const ov = document.getElementById('welcomeOverlay');
  if (ov) { ov.classList.add('open'); ov.style.pointerEvents = 'all'; }
}

function closeWelcome() {
  const ov = document.getElementById('welcomeOverlay');
  if (ov) { ov.classList.remove('open'); ov.style.pointerEvents = 'none'; }
  try { sessionStorage.setItem('gc_welcomed', '1'); } catch (e) {}
}

function saveWelcomeKey() {
  try {
    const inp = document.getElementById('welcomeApiKey');
    if (!inp) return;
    const key = inp.value.trim();
    if (key && !key.startsWith('sk-ant-')) {
      showToast('Key should start with sk-ant-', 'warn');
      return;
    }
    if (key) {
      localStorage.setItem('gc_api_key', key);
      showToast('API key saved', 'success');
    }
  } catch (e) {
    console.error('Welcome key save error:', e);
  }
}

// Show welcome on first app launch per session —
// called from auth.js launchApp() after the patch below is applied.
document.addEventListener('DOMContentLoaded', () => {
  // Patch launchApp to trigger welcome modal on first session load
  const _origLaunch = window.launchApp;
  if (typeof _origLaunch === 'function') {
    window.launchApp = function (user) {
      _origLaunch(user);
      try {
        const seen = sessionStorage.getItem('gc_welcomed');
        if (!seen) setTimeout(showWelcome, 400);
      } catch (e) {}
    };
  }
});

// ── API key management ─────────────────────────────────────
function getApiKey() {
  try { return localStorage.getItem('gc_api_key') || ''; } catch (e) { return ''; }
}

function loadApiKey() {
  try {
    const key = getApiKey();
    const inp = document.getElementById('apiKeyInput');
    if (inp && key) inp.value = key;
  } catch (e) {}
}

function saveApiKey() {
  try {
    const inp = document.getElementById('apiKeyInput');
    if (!inp) return;
    const key = inp.value.trim();
    if (key && !key.startsWith('sk-ant-')) {
      showToast('API key should start with sk-ant-', 'warn');
      return;
    }
    localStorage.setItem('gc_api_key', key);
    showToast(key ? 'API key saved' : 'API key cleared', 'success');
  } catch (e) {
    showToast('Could not save API key', 'error');
  }
}

function toggleApiKeyVisibility() {
  const inp = document.getElementById('apiKeyInput');
  if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
}

// ── Inject API key section into Settings page ──────────────
function injectApiKeySettings() {
  const settingsPage = document.getElementById('page-settings');
  if (!settingsPage) return;
  if (settingsPage.querySelector('.api-key-section')) return; // already injected

  const saveBtn = settingsPage.querySelector('.btn-primary');
  if (!saveBtn) return;

  const wrapper    = document.createElement('div');
  wrapper.style.marginTop = '16px';

  const section    = document.createElement('div');
  section.className = 'card';

  section.innerHTML = `
    <div class="sec-title">AI Configuration</div>
    <div class="settings-row">
      <div>
        <div class="settings-lbl">Anthropic API key</div>
        <div class="settings-desc">Powers live AI analysis in the Scanner and Concierge. Stored locally only — never sent to our servers.</div>
      </div>
    </div>
    <div class="api-key-row" style="margin-top:10px;">
      <input type="password" class="api-key-input" id="apiKeyInput" placeholder="sk-ant-api03-…" autocomplete="off">
      <button class="btn btn-secondary" onclick="saveApiKey()" style="font-size:12px;padding:8px 14px;white-space:nowrap;">Save</button>
      <button class="btn btn-secondary" onclick="toggleApiKeyVisibility()" style="font-size:12px;padding:8px 12px;" title="Show / hide key">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
      </button>
    </div>
    <div style="font-size:11px;color:var(--text3);margin-top:8px;">
      Get your key at
      <a href="https://console.anthropic.com" target="_blank" rel="noopener" style="color:var(--blue);text-decoration:none;">console.anthropic.com</a>.
      Without a key, GuardCart uses intelligent fallback responses.
    </div>`;

  wrapper.appendChild(section);
  saveBtn.parentNode.insertBefore(wrapper, saveBtn);
  loadApiKey();
}

// ── CSV export ─────────────────────────────────────────────
function exportTransactions() {
  try {
    const rows = [
      ['Date', 'Item', 'Store', 'Status', 'Amount (R)'],
      ['2025-06-09', 'MacBook accessory',                'takealot.com',    'Safe',    '-749'],
      ['2025-06-08', 'Nike Air Max',                     'nike.com/za',     'Impulse', '-1799'],
      ['2025-06-07', 'suspicious-deals.io — BLOCKED',   'Fraud Agent',     'Blocked', '0'],
      ['2025-06-06', 'Programming books',                'loot.co.za',      'Safe',    '-1190'],
      ['2025-06-04', 'Samsung earbuds',                  'incredible.co.za','Safe',    '-1299'],
    ];

    const csv  = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'guardcart-transactions.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Transactions exported as CSV', 'success');
  } catch (e) {
    console.error('Export error:', e);
    showToast('Export failed', 'error');
  }
}
