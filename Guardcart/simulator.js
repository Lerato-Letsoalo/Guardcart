'use strict';
// ==========================================================
// GuardCart — simulator.js
// Shopping Simulator: renders the product shelf, dispatches
// the Orchestrator, and drives the Nudge overlay (The Nudge).
// ==========================================================

// ── SVG icon paths per product ─────────────────────────────
const PRODUCT_ICONS = {
  1: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
  2: '<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
  3: '<circle cx="12" cy="12" r="10"/>',
  4: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/>',
  5: '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>',
  6: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
};

// ── Render product shelf ───────────────────────────────────
function renderProducts() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;

  grid.innerHTML = PRODUCTS.map(p => {
    const riskColor = p.risk === 'low' ? 'var(--green)' : p.risk === 'medium' ? 'var(--amber)' : 'var(--red)';
    const badgeCls  = p.risk === 'low' ? 'b-safe'       : p.risk === 'medium' ? 'b-warn'       : 'b-danger';

    return `
      <div class="product-card" onclick="tryBuy(${p.id})">
        <div class="product-img">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
            ${PRODUCT_ICONS[p.id] || ''}
          </svg>
        </div>
        <div class="product-body">
          <div class="product-name">${p.name}</div>
          <div class="product-price">${fmtR(p.price)}</div>
          <div class="product-store">${p.store}</div>
          <div class="risk-track">
            <div class="risk-fill" style="width:${p.riskPct}%;background:${riskColor};"></div>
          </div>
          <div class="risk-label-row">
            <span>Risk level</span>
            <span class="badge ${badgeCls}" style="padding:2px 7px;font-size:10px;">${p.risk.toUpperCase()}</span>
          </div>
        </div>
      </div>`;
  }).join('');
}

// ── Orchestrator entry point ───────────────────────────────
async function tryBuy(id) {
  currentProduct = PRODUCTS.find(p => p.id === id);
  if (!currentProduct) return;

  if (currentProduct.risk === 'low') {
    _showApproved(currentProduct);
  } else {
    await _showNudge(currentProduct);
  }
}

// ── Approved flow ──────────────────────────────────────────
function _showApproved(p) {
  _setModalStyle('success');
  _setModalHeader('Purchase approved', 'All three agents cleared this transaction');

  _setAgentRows([
    { label: 'Budget Agent',  msg: 'APPROVED — within monthly limit', color: 'var(--green)' },
    { label: 'Fraud Agent',   msg: 'SAFE — verified SA retailer',     color: 'var(--green)' },
    { label: 'Impulse Agent', msg: 'CLEAR — no risk signals detected', color: 'var(--green)' },
  ]);

  const aiText = document.getElementById('aiText');
  const cursor = document.getElementById('aiCursor');
  if (aiText) aiText.textContent = `${p.name} from ${p.store} is a solid, budget-friendly choice. All agents gave the green light — no fraud signals, the price is within your budget, and no impulse indicators were detected. Proceed with confidence.`;
  if (cursor) cursor.style.display = 'none';

  _setSignalPills(p.signals, 'b-safe');

  const cooldownWrap = document.getElementById('cooldownWrap');
  const buyBtn       = document.getElementById('modalBuyBtn');
  if (cooldownWrap) cooldownWrap.style.display = 'none';
  if (buyBtn)       buyBtn.style.display = 'none';

  openOverlay();
}

// ── Nudge flow ─────────────────────────────────────────────
async function _showNudge(p) {
  const isHigh = p.risk === 'high';

  _setModalStyle(isHigh ? 'danger' : 'warn');
  _setModalHeader(
    isHigh ? 'High risk detected'        : 'Proceed with caution',
    isHigh ? 'Multiple agents flagged this purchase' : 'The Orchestrator has concerns about this purchase'
  );

  _setAgentRows(
    isHigh ? [
      { label: 'Budget Agent',  msg: 'WARNING — potential overspend',      color: 'var(--amber)' },
      { label: 'Fraud Agent',   msg: 'DANGER — suspicious domain detected', color: 'var(--red)'   },
      { label: 'Impulse Agent', msg: 'ALERT — high-pressure signals',       color: 'var(--amber)' },
    ] : [
      { label: 'Budget Agent',  msg: 'WARNING — 62% budget used',           color: 'var(--amber)' },
      { label: 'Fraud Agent',   msg: 'SAFE — trusted retailer',             color: 'var(--green)' },
      { label: 'Impulse Agent', msg: 'CAUTION — watch your spending',       color: 'var(--amber)' },
    ]
  );

  const aiText = document.getElementById('aiText');
  const cursor = document.getElementById('aiCursor');
  if (aiText) aiText.textContent = '';
  if (cursor) cursor.style.display = 'inline-block';

  _setSignalPills(p.signals, isHigh ? 'b-danger' : 'b-warn');

  const cooldownWrap = document.getElementById('cooldownWrap');
  const buyBtn       = document.getElementById('modalBuyBtn');
  if (cooldownWrap) cooldownWrap.style.display = isHigh ? 'block' : 'none';
  if (buyBtn)       { buyBtn.style.display = ''; buyBtn.disabled = isHigh; }

  if (isHigh) startCooldown(60);

  openOverlay();
  await _streamNudgeText(p);
}

// ── Stream AI nudge explanation ────────────────────────────
async function _streamNudgeText(p) {
  const el     = document.getElementById('aiText');
  const cursor = document.getElementById('aiCursor');
  if (!el) return;

  try {
    const text = await callAPI({
      system: 'You are GuardCart, a South African AI shopping assistant. Write 2–3 sentences explaining why this purchase is risky. Be specific, use rand amounts, mention South African context where relevant. Plain text only — no markdown, no lists.',
      message: `Product: ${p.name} (${fmtR(p.price)}) from ${p.store}. Risk level: ${p.risk}. Risk signals: ${p.signals.join(', ')}.`,
    });

    typeText(el, text, () => {
      if (cursor) cursor.style.display = 'none';
    });
  } catch (err) {
    console.warn('Nudge AI stream error, using fallback:', err.message);
    const fallback = p.risk === 'high'
      ? `This site shows multiple scam indicators common to South African fraud operations. With prices far below retail and a domain registered just days ago, you risk losing your ${fmtR(p.price)} and having your card details stolen. GuardCart strongly recommends purchasing from a verified SA retailer instead.`
      : `Your budget is already 62% used this month with R5 700 remaining. This ${fmtR(p.price)} purchase would put you in a tight position for the rest of the month. Consider whether you need this today, or whether it can wait until next month's budget resets.`;

    typeText(el, fallback, () => {
      if (cursor) cursor.style.display = 'none';
    });
  }
}

// ── Cooldown timer ─────────────────────────────────────────
function startCooldown(seconds) {
  if (cooldownTimer) clearInterval(cooldownTimer);
  let remaining = seconds;

  const _tick = () => {
    const timeEl = document.getElementById('cooldownTime');
    const fillEl = document.getElementById('cooldownFill');
    const buyBtn = document.getElementById('modalBuyBtn');

    const m = '0' + Math.floor(remaining / 60);
    const s = String(remaining % 60).padStart(2, '0');
    if (timeEl) timeEl.textContent = m + ':' + s;
    if (fillEl) fillEl.style.width = (remaining / seconds * 100) + '%';

    if (remaining <= 0) {
      clearInterval(cooldownTimer);
      cooldownTimer = null;
      if (buyBtn) buyBtn.disabled = false;
    }
    remaining--;
  };

  _tick();
  cooldownTimer = setInterval(_tick, 1000);
}

// ── Overlay controls ───────────────────────────────────────
function openOverlay() {
  const ov = document.getElementById('nudgeOverlay');
  if (ov) ov.classList.add('open');
}

function closeOverlay() {
  const ov = document.getElementById('nudgeOverlay');
  if (ov) ov.classList.remove('open');
  if (cooldownTimer) { clearInterval(cooldownTimer); cooldownTimer = null; }
}

function dismissNudge() {
  closeOverlay();
  addLog('Impulse Agent', 'RESPECTED — user heeded nudge for ' + (currentProduct?.name || 'item'), 'safe');
  showToast('Good call. Nudge respected.', 'success');
}

function overrideNudge() {
  closeOverlay();
  addLog('Orchestrator', 'OVERRIDE — user proceeded with ' + (currentProduct?.name || 'item'), 'warn');
  showToast('Purchase override recorded', 'warn');
}

function findAlts() {
  closeOverlay();
  nav('concierge');
  setTimeout(() => {
    const inp = document.getElementById('chatInput');
    if (inp && currentProduct) {
      inp.value = `Find me safer alternatives to ${currentProduct.name} (around ${fmtR(currentProduct.price)}) from trusted South African retailers`;
    }
  }, 200);
}

// ── Modal helpers ──────────────────────────────────────────
function _setModalHeader(title, sub) {
  const titleEl = document.getElementById('modalTitle');
  const subEl   = document.getElementById('modalSub');
  if (titleEl) titleEl.textContent = title;
  if (subEl)   subEl.textContent   = sub;
}

function _setModalStyle(type) {
  const icon = document.getElementById('modalIcon');
  if (!icon) return;

  const styles = {
    success: { bg: 'var(--green-lt)', border: 'rgba(13,122,78,0.2)',  stroke: 'var(--green)', path: '<polyline points="20 6 9 17 4 12"/>' },
    warn:    { bg: 'var(--amber-lt)', border: 'rgba(180,83,9,0.2)',   stroke: 'var(--amber)', path: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>' },
    danger:  { bg: 'var(--red-lt)',   border: 'rgba(185,28,28,0.2)',  stroke: 'var(--red)',   path: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>' },
  };
  const s = styles[type] || styles.warn;

  icon.style.cssText = `background:${s.bg};border:1px solid ${s.border};width:48px;height:48px;border-radius:var(--r-md);display:flex;align-items:center;justify-content:center;flex-shrink:0;`;
  icon.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${s.stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s.path}</svg>`;
}

function _setAgentRows(rows) {
  const el = document.getElementById('modalAgentRows');
  if (!el) return;
  el.innerHTML = rows.map(r => agentRow(r.label, r.msg, r.color)).join('');
}

function agentRow(name, msg, color) {
  return `
    <div class="agent-row">
      <div class="agent-row-dot" style="background:${color};"></div>
      <span style="color:var(--text2)">${name}</span>
      <span style="margin-left:auto;color:var(--text3);">${msg}</span>
    </div>`;
}

function _setSignalPills(signals, badgeCls) {
  const el = document.getElementById('signalPills');
  if (!el) return;
  el.innerHTML = (signals || []).map(s => `<div class="badge ${badgeCls}">${s}</div>`).join('');
}

// ── Agent log helper (shared with agents page) ─────────────
function addLog(agent, msg, type) {
  try {
    const log = document.getElementById('agentLog');
    if (!log) return;
    const el       = document.createElement('div');
    el.className   = `log-item ${type}`;
    el.innerHTML   = `${agent} — ${msg}<span class="log-time">just now</span>`;
    log.prepend(el);
  } catch (e) {
    console.error('addLog error:', e);
  }
}
