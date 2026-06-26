'use strict';
// ==========================================================
// GuardCart — app.js
// Global state, constants, formatting utilities, navigation,
// chart initialisation, and DOMContentLoaded bootstrap.
// Load order: app.js → auth.js → agents.js → scanner.js →
//             simulator.js → budget.js → concierge.js → ui.js
// ==========================================================

// ── API config ─────────────────────────────────────────────
const API   = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-20250514';

// ── Global mutable state ───────────────────────────────────
let currentUser    = null;
let currentProduct = null;
let cooldownTimer  = null;
let isRecording    = false;
let voiceRecog     = null;
let chatHistory    = [];

// ── Static data ────────────────────────────────────────────
const PRODUCTS = [
  { id: 1, name: 'Laptop Stand',        price: 749,   store: 'takealot.com',       risk: 'low',    riskPct: 12, signals: ['Within budget', 'Verified retailer', 'Good value'] },
  { id: 2, name: 'Samsung Galaxy S24',  price: 18999, store: 'incredible.co.za',   risk: 'medium', riskPct: 58, signals: ['Exceeds budget', 'Trusted store', 'Large purchase'] },
  { id: 3, name: 'Nike Air Max 270',    price: 1799,  store: 'nike.com/za',        risk: 'medium', riskPct: 52, signals: ['Budget at 62%', 'First visit today', 'Impulse signal'] },
  { id: 4, name: 'Louis Vuitton Bag',   price: 2200,  store: 'luxurydeals99.co.za',risk: 'high',   riskPct: 94, signals: ['Suspicious pricing', 'New domain', 'Likely counterfeit', 'No SSL'] },
  { id: 5, name: 'Sony WH-1000XM5',    price: 5999,  store: 'takealot.com',       risk: 'medium', riskPct: 48, signals: ['Budget warning', 'Trusted store', 'Late-night session'] },
  { id: 6, name: 'Python Programming', price: 450,   store: 'loot.co.za',         risk: 'low',    riskPct: 8,  signals: ['Within budget', 'Trusted SA retailer', 'Good price'] },
];

const CATEGORIES = [
  { name: 'Electronics', spent: 4260, limit: 6000, color: 'var(--blue)'   },
  { name: 'Clothing',    spent: 1790, limit: 2250, color: 'var(--purple)' },
  { name: 'Books',       spent: 1190, limit: 1500, color: 'var(--green)'  },
  { name: 'Groceries',   spent: 2060, limit: 3750, color: 'var(--amber)'  },
];

// ── Formatting ─────────────────────────────────────────────
function fmt(n) {
  return Number(n).toLocaleString('en-ZA');
}
function fmtR(n) {
  return 'R' + fmt(n);
}

// ── Navigation ─────────────────────────────────────────────
const PAGE_LABELS = {
  dashboard: 'Dashboard',
  budget:    'Budget Planner',
  scanner:   'Website Scanner',
  simulator: 'Shopping Simulator',
  concierge: 'AI Concierge',
  agents:    'Agent Monitor',
  settings:  'Settings',
};

function nav(name) {
  try {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const pg = document.getElementById('page-' + name);
    if (pg) pg.classList.add('active');

    document.querySelectorAll('.nav-item').forEach(item => {
      if ((item.getAttribute('onclick') || '').includes("'" + name + "'")) {
        item.classList.add('active');
      }
    });

    // Update topbar breadcrumb
    const crumb = document.getElementById('topbarPath');
    if (crumb) crumb.textContent = PAGE_LABELS[name] || name;
  } catch (e) {
    console.error('Navigation error:', e);
  }
}

// ── Charts ─────────────────────────────────────────────────
let spendChartInst  = null;
let riskChartInst   = null;
let budgetChartInst = null;

function initCharts() {
  try { initSpendChart();  } catch (e) { console.error('Spend chart error:', e); }
  try { initRiskChart();   } catch (e) { console.error('Risk chart error:', e); }
  try { initBudgetChart(); } catch (e) { console.error('Budget chart error:', e); }
}

function initSpendChart() {
  const el = document.getElementById('spendChart');
  if (!el) return;
  if (spendChartInst) { spendChartInst.destroy(); spendChartInst = null; }

  spendChartInst = new Chart(el.getContext('2d'), {
    type: 'bar',
    data: {
      labels: ['1 Jun', '3 Jun', '5 Jun', '7 Jun', '9 Jun'],
      datasets: [
        {
          label: 'Spending',
          data: [1190, 1799, 749, 1299, 4263],
          backgroundColor: 'rgba(26,95,255,0.15)',
          borderColor: 'rgba(26,95,255,0.7)',
          borderWidth: 1.5,
          borderRadius: 3,
        },
        {
          label: 'Safe purchases',
          data: [1190, 0, 749, 1299, 0],
          backgroundColor: 'rgba(13,122,78,0.12)',
          borderColor: 'rgba(13,122,78,0.5)',
          borderWidth: 1.5,
          borderRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: '#8896A8', font: { family: 'IBM Plex Mono', size: 11 } } },
      },
      scales: {
        x: {
          grid: { color: 'rgba(0,0,0,0.04)' },
          ticks: { color: '#8896A8', font: { family: 'IBM Plex Mono', size: 10 } },
        },
        y: {
          grid: { color: 'rgba(0,0,0,0.04)' },
          ticks: {
            color: '#8896A8',
            font: { family: 'IBM Plex Mono', size: 10 },
            callback: v => 'R' + v,
          },
        },
      },
    },
  });
}

function initRiskChart() {
  const el = document.getElementById('riskChart');
  if (!el) return;
  if (riskChartInst) { riskChartInst.destroy(); riskChartInst = null; }

  riskChartInst = new Chart(el.getContext('2d'), {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [68, 22, 10],
        backgroundColor: [
          'rgba(13,122,78,0.75)',
          'rgba(180,83,9,0.75)',
          'rgba(185,28,28,0.75)',
        ],
        borderWidth: 0,
        hoverOffset: 3,
      }],
    },
    options: {
      cutout: '72%',
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => ctx.raw + '%' } },
      },
    },
  });
}

function initBudgetChart() {
  const el = document.getElementById('budgetChart');
  if (!el) return;
  if (budgetChartInst) { budgetChartInst.destroy(); budgetChartInst = null; }

  budgetChartInst = new Chart(el.getContext('2d'), {
    type: 'bar',
    data: {
      labels: CATEGORIES.map(c => c.name),
      datasets: [
        {
          label: 'Spent',
          data: CATEGORIES.map(c => c.spent),
          backgroundColor: [
            'rgba(26,95,255,0.6)',
            'rgba(91,33,182,0.6)',
            'rgba(13,122,78,0.6)',
            'rgba(180,83,9,0.6)',
          ],
          borderRadius: 3,
          borderWidth: 0,
        },
        {
          label: 'Limit',
          data: CATEGORIES.map(c => c.limit),
          backgroundColor: 'transparent',
          borderColor: 'rgba(0,0,0,0.15)',
          borderWidth: 1.5,
          borderRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: '#8896A8', font: { family: 'IBM Plex Mono', size: 11 } } },
      },
      scales: {
        x: {
          grid: { color: 'rgba(0,0,0,0.04)' },
          ticks: { color: '#8896A8', font: { family: 'IBM Plex Mono', size: 10 } },
        },
        y: {
          grid: { color: 'rgba(0,0,0,0.04)' },
          ticks: {
            color: '#8896A8',
            font: { family: 'IBM Plex Mono', size: 10 },
            callback: v => 'R' + v,
          },
        },
      },
    },
  });
}

// ── Dashboard helpers ──────────────────────────────────────
function refreshDash(btn) {
  if (!btn) return;
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span class="spin spin-dark"></span> Refreshing';
  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = orig;
    showToast('Dashboard refreshed', 'success');
  }, 1400);
}

// ── Settings ───────────────────────────────────────────────
function saveSettings(btn) {
  if (!btn) return;
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span class="spin"></span> Saving…';
  try {
    const bv = document.getElementById('settingsBudget');
    if (bv && currentUser) {
      const newBudget = parseFloat(bv.value);
      if (newBudget >= 100) {
        currentUser.budget = newBudget;
        const t = document.getElementById('sbBudgetTotal');
        if (t) t.textContent = '/ R' + fmt(newBudget);
      }
    }
  } catch (e) {
    console.error('Settings save error:', e);
  }
  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = orig;
    showToast('Settings saved', 'success');
  }, 800);
}

// ── Core API wrapper ───────────────────────────────────────
async function callAPI({ system, message, messages }) {
  const key  = getApiKey();
  const body = {
    model: MODEL,
    max_tokens: 1000,
    messages: messages || [{ role: 'user', content: message }],
  };
  if (system) body.system = system;

  const resp = await fetch(API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `API error ${resp.status}`);
  }

  const data = await resp.json();
  if (!data || !Array.isArray(data.content)) {
    throw new Error('Unexpected API response structure');
  }
  return data.content.filter(b => b && b.type === 'text').map(b => b.text).join('');
}

// ── Utility: sleep ─────────────────────────────────────────
function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// ── Utility: typewriter ────────────────────────────────────
function typeText(el, text, onDone) {
  if (!el) return;
  let i = 0;
  el.textContent = '';
  const iv = setInterval(() => {
    if (i < text.length) {
      el.textContent += text[i];
      i++;
    } else {
      clearInterval(iv);
      if (typeof onDone === 'function') onDone();
    }
  }, 14);
}

// ── Bootstrap ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  try { renderNotifs();       } catch (e) { console.error('Notif init error:', e); }
  try { updateNotifBadge();   } catch (e) { console.error('Notif badge error:', e); }
  try { startTelemetry();     } catch (e) { console.error('Telemetry error:', e); }
  try { loadApiKey();         } catch (e) { console.error('API key load error:', e); }
  try { injectTopbar();       } catch (e) { console.error('Topbar inject error:', e); }
  try { injectTelemetryBar(); } catch (e) { console.error('Telemetry bar inject error:', e); }
  try { injectApiKeySettings(); } catch (e) { console.error('API key settings error:', e); }

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeOverlay();
      closeNotifPanel();
    }
  });
});
