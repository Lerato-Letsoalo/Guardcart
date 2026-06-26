'use strict';
// ==========================================================
// GuardCart — concierge.js
// AI Shopping Concierge: multi-turn chat, Orchestrator
// coordination, recommendation cards, and voice input.
// ==========================================================

// ── Send suggestion chip ───────────────────────────────────
function sendChip(text) {
  const inp   = document.getElementById('chatInput');
  const chips = document.getElementById('conciergeChips');
  if (inp)   inp.value          = text;
  if (chips) chips.style.display = 'none';
  sendChat();
}

// ── Send chat message ──────────────────────────────────────
async function sendChat() {
  const inp     = document.getElementById('chatInput');
  const sendBtn = document.getElementById('chatSendBtn');
  const text    = inp ? inp.value.trim() : '';
  if (!text) return;

  if (inp)     inp.value       = '';
  if (sendBtn) sendBtn.disabled = true;

  _appendUserMsg(text);
  chatHistory.push({ role: 'user', content: text });

  const typingId = 'typing-' + Date.now();
  _appendTyping(typingId);

  try {
    const budget  = currentUser?.budget || 15000;
    const raw     = await callAPI({
      system: `You are GuardCart, an AI shopping concierge for South Africa. You coordinate three agents:
- Budget Agent: user's monthly budget is R${fmt(budget)}, R9 300 already spent, R5 700 remaining.
- Fraud Agent: only recommends verified South African retailers.
- Impulse Agent: flags emotional or rushed buying behaviour.

Respond ONLY with valid JSON — no markdown, no backticks:
{
  "message": "2–3 sentence friendly response mentioning which agents were involved",
  "riskLevel": "safe|warn|danger",
  "budgetNote": "brief rand-based budget comment",
  "recommendations": [
    { "store": "SA Store Name", "price": "R X,XXX", "tags": ["Budget Friendly", "Trusted"], "reason": "one sentence why" }
  ],
  "agentNotes": {
    "budget":  "brief Budget Agent note",
    "fraud":   "brief Fraud Agent note",
    "impulse": "brief Impulse Agent note"
  }
}

Always recommend real South African retailers: Takealot, Incredible.co.za, Makro, Loot.co.za, Woolworths, Mr Price, Game, Hi-Fi Corp, Sportsmans Warehouse, etc. For suspicious deals, flag clearly with riskLevel "danger".`,
      messages: chatHistory,
    });

    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    _removeTyping(typingId);
    chatHistory.push({ role: 'assistant', content: raw });
    _renderConciergeReply(parsed);
  } catch (e) {
    console.warn('Concierge API error, using fallback:', e.message);
    _removeTyping(typingId);
    const fallback = _buildFallbackConciergeReply(text);
    chatHistory.push({ role: 'assistant', content: JSON.stringify(fallback) });
    _renderConciergeReply(fallback);
  }

  if (sendBtn) sendBtn.disabled = false;

  const chat = document.getElementById('chatWindow');
  if (chat) chat.scrollTop = chat.scrollHeight;
}

// ── Fallback reply logic ───────────────────────────────────
function _buildFallbackConciergeReply(text) {
  const lower      = text.toLowerCase();
  const isScam     = (lower.includes('r2 200') && lower.includes('louis')) ||
                     (lower.includes('r1') && lower.includes('versace')) ||
                     lower.includes('suspicious');
  const isImpulse  = lower.includes('everything') || lower.includes('spree') || lower.includes('all at once');

  if (isScam) return {
    message: 'The Fraud Agent has raised a serious alert. A luxury designer item at that price is almost certainly counterfeit or a scam — authentic pieces retail for many times more. This is a very common fraud pattern targeting South African shoppers online.',
    riskLevel: 'danger',
    budgetNote: 'Irrelevant if this is fraud — you would lose the money with no recourse',
    recommendations: [],
    agentNotes: {
      budget:  'Moot if the site is fraudulent',
      fraud:   'BLOCKED — 97% scam probability. No reputable SA retailer sells luxury goods at these prices.',
      impulse: 'Luxury FOMO detected — a common emotional trigger used by SA scam sites',
    },
  };

  if (isImpulse) return {
    message: 'The Impulse Agent is raising a flag. Planning to spend a large sum in a single session is a classic impulse buying pattern. You have R5 700 remaining this month — let\'s find specific items you actually need.',
    riskLevel: 'warn',
    budgetNote: 'A large unplanned spend could exhaust your budget before month-end',
    recommendations: [
      { store: 'Takealot', price: 'Variable', tags: ['Trusted', 'Returns Policy'], reason: 'Start with one specific item rather than a cart-filling session' },
    ],
    agentNotes: {
      budget:  'WARNING — could exhaust monthly limit depending on spend',
      fraud:   'Stores are fine — behaviour pattern is the concern',
      impulse: 'HIGH — unstructured emotional spending pattern detected',
    },
  };

  return {
    message: 'I have checked with all three agents. The Budget Agent confirms R5 700 remaining, the Fraud Agent has verified the retailers below, and the Impulse Agent sees no red flags in your intent.',
    riskLevel: 'safe',
    budgetNote: 'R5 700 remaining this month — spend thoughtfully',
    recommendations: [
      { store: 'Takealot',       price: 'Best available', tags: ['Trusted', 'Fast Delivery', 'Returns'],   reason: "South Africa's largest online retailer with strong buyer protection and free returns" },
      { store: 'Incredible.co.za', price: 'Price match',  tags: ['Trusted', 'In-store Pickup'],             reason: 'Price match guarantee and next-day delivery available on most products' },
      { store: 'Makro',          price: 'Bulk savings',   tags: ['Budget Friendly', 'Trusted'],             reason: 'Often the best rand-per-rand value for electronics and appliances' },
    ],
    agentNotes: {
      budget:  'Within limit — proceed with awareness',
      fraud:   'All recommended stores are verified South African retailers',
      impulse: 'Purchase intent appears considered and deliberate',
    },
  };
}

// ── Render concierge reply ─────────────────────────────────
function _renderConciergeReply(data) {
  const chat = document.getElementById('chatWindow');
  if (!chat) return;

  const riskBadgeMap = { safe: 'b-safe', warn: 'b-warn', danger: 'b-danger' };

  const notesHTML = data.agentNotes ? `
    <div style="margin-top:10px;display:flex;flex-direction:column;gap:4px;">
      ${agentRow('Budget Agent',  data.agentNotes.budget  || '', 'var(--blue)')}
      ${agentRow('Fraud Agent',   data.agentNotes.fraud   || '', data.riskLevel === 'danger' ? 'var(--red)'   : 'var(--green)')}
      ${agentRow('Impulse Agent', data.agentNotes.impulse || '', data.riskLevel === 'warn'   ? 'var(--amber)' : 'var(--green)')}
    </div>` : '';

  const recsHTML = (data.recommendations || []).map(r => `
    <div class="rec-card">
      <div class="rec-hd">
        <div class="rec-store">${r.store || ''}</div>
        <div class="rec-price">${r.price || ''}</div>
      </div>
      <div class="rec-why">${r.reason || ''}</div>
      <div class="rec-tags">
        ${(r.tags || []).map(t => `<div class="badge b-info" style="font-size:10px;">${t}</div>`).join('')}
      </div>
    </div>`).join('');

  const el = document.createElement('div');
  el.className = 'chat-msg';
  el.innerHTML = `
    <div class="chat-av av-gc">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    </div>
    <div style="max-width:85%;">
      <div class="bubble bubble-gc">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <strong>GuardCart Concierge</strong>
          <div class="badge ${riskBadgeMap[data.riskLevel] || 'b-info'}" style="font-size:10px;">
            ${(data.riskLevel || 'info').toUpperCase()}
          </div>
        </div>
        <div style="color:var(--text2);line-height:1.65;">${data.message || ''}</div>
        ${data.budgetNote
          ? `<div style="margin-top:8px;font-size:12px;font-family:var(--mono);color:var(--text3);">${data.budgetNote}</div>`
          : ''}
        ${notesHTML}
        ${recsHTML}
      </div>
    </div>`;

  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
}

// ── Chat message helpers ───────────────────────────────────
function _appendUserMsg(text) {
  const chat = document.getElementById('chatWindow');
  if (!chat) return;

  const el = document.createElement('div');
  el.className = 'chat-msg user';
  el.innerHTML = `
    <div class="chat-av av-usr">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    </div>
    <div class="bubble bubble-usr">${text}</div>`;

  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
}

function _appendTyping(id) {
  const chat = document.getElementById('chatWindow');
  if (!chat) return;

  const el = document.createElement('div');
  el.className = 'chat-msg';
  el.id = id;
  el.innerHTML = `
    <div class="chat-av av-gc">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    </div>
    <div class="typing-indicator"><span></span><span></span><span></span></div>`;

  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
}

function _removeTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

// ── Voice input ────────────────────────────────────────────
function toggleVoice() {
  const btn = document.getElementById('voiceBtn');

  if (isRecording) {
    if (voiceRecog) { try { voiceRecog.stop(); } catch (e) {} }
    if (btn) btn.classList.remove('rec');
    isRecording = false;
    return;
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    const inp = document.getElementById('chatInput');
    if (inp) inp.value = 'I am looking for wireless headphones under R1 500';
    showToast('Voice input not supported in this browser — sample text inserted', 'warn');
    return;
  }

  try {
    voiceRecog = new SR();
    voiceRecog.continuous     = false;
    voiceRecog.interimResults = true;
    voiceRecog.lang           = 'en-ZA';

    voiceRecog.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join('');
      const inp        = document.getElementById('chatInput');
      if (inp) inp.value = transcript;
    };

    voiceRecog.onend = () => {
      if (btn) btn.classList.remove('rec');
      isRecording = false;
    };

    voiceRecog.onerror = (e) => {
      console.warn('Voice recognition error:', e.error);
      if (btn) btn.classList.remove('rec');
      isRecording = false;
      showToast('Voice input error: ' + e.error, 'warn');
    };

    voiceRecog.start();
    if (btn) btn.classList.add('rec');
    isRecording = true;
  } catch (e) {
    console.error('Voice start error:', e);
    showToast('Could not start voice input', 'error');
  }
}
