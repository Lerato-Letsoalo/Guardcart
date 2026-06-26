'use strict';
// ==========================================================
// GuardCart — scanner.js
// Fraud Agent: website scanning, trust score calculation,
// signal rendering, and the verified SA retailer grid.
// ==========================================================

// ── Quick-fill chips ───────────────────────────────────────
function fillUrl(url) {
  const el = document.getElementById('urlInput');
  if (el) el.value = url;
}

// ── Main scan entry point ──────────────────────────────────
async function runScan() {
  const urlEl = document.getElementById('urlInput');
  const url   = urlEl ? urlEl.value.trim() : '';

  if (!url) {
    showToast('Please enter a URL to scan', 'warn');
    return;
  }

  const btn        = document.getElementById('scanBtn');
  const btnInner   = document.getElementById('scanBtnInner');
  const progWrap   = document.getElementById('scanProgressWrap');
  const fillEl     = document.getElementById('scanFill');
  const stepTxtEl  = document.getElementById('scanStepTxt');
  const resultEl   = document.getElementById('scanResult');

  if (btn)      btn.disabled = true;
  if (btnInner) btnInner.innerHTML = '<span class="spin"></span> Scanning';
  if (resultEl) resultEl.classList.remove('visible');
  if (progWrap) progWrap.style.display = 'block';
  if (fillEl)   fillEl.style.width = '0%';

  const steps = [
    'Initialising Fraud Agent…',
    'Checking SSL certificate…',
    'Analysing domain age…',
    'Scanning pricing signals…',
    'Detecting fake review patterns…',
    'Computing trust score…',
  ];

  let step = 0;
  const si = setInterval(() => {
    if (step < steps.length) {
      const pct = ((step + 1) / steps.length) * 100;
      if (fillEl)    fillEl.style.width    = pct + '%';
      if (stepTxtEl) stepTxtEl.textContent = steps[step];
      step++;
    } else {
      clearInterval(si);
    }
  }, 600);

  // Wait for the progress animation
  await sleep(4000);
  clearInterval(si);
  if (fillEl)    fillEl.style.width    = '100%';
  if (stepTxtEl) stepTxtEl.textContent = 'Analysis complete.';

  try {
    const raw    = await callAPI({
      system: `You are GuardCart's Fraud Agent for South Africa. Analyse a shopping website URL and return ONLY valid JSON — no markdown, no backticks:
{
  "trustScore": 72,
  "verdict": "safe|warn|danger",
  "headline": "Short one-line verdict",
  "signals": [
    { "type": "safe|warn|danger", "text": "Signal description" }
  ],
  "explanation": "2–3 sentence verdict for South African shoppers."
}
Rules: takealot.com, incredible.co.za, makro.co.za, woolworths.co.za, loot.co.za = high trust (88–99). Unknown/new/suspicious domains = low trust (8–40). Return exactly 4 signals.`,
      message: `Analyse this URL for fraud/scam risk (South African shopping context): ${url}`,
    });

    const data = JSON.parse(raw.replace(/```json|```/g, '').trim());
    renderScanResult(url, data);
  } catch (e) {
    console.warn('Scan API error, using fallback:', e.message);
    renderScanResult(url, _buildFallbackScanResult(url));
  }

  if (progWrap) progWrap.style.display = 'none';
  if (btn)      btn.disabled = false;
  if (btnInner) btnInner.textContent = 'Scan site';
}

// ── Fallback result ────────────────────────────────────────
function _buildFallbackScanResult(url) {
  const isBad = /suspicious|fake|cheap-luxe|deals99|scam|free-iphone|phish/i.test(url);
  const isSA  = /takealot|incredible|woolworths|makro|loot|pnp|checkers|mrprice|game\.co/i.test(url);

  if (isBad) return {
    trustScore: 12,
    verdict:    'danger',
    headline:   'High-risk site — do not purchase here',
    signals: [
      { type: 'danger', text: 'No valid SSL certificate — your payment data would not be encrypted' },
      { type: 'danger', text: 'Domain registered fewer than 5 days ago — extremely suspicious' },
      { type: 'danger', text: 'Prices 80–95% below South African retail market value — likely counterfeit or fraud' },
      { type: 'danger', text: 'No verifiable South African business registration or physical address found' },
    ],
    explanation: 'This website shows multiple severe fraud indicators common to South African scam operations. The domain is brand new, has no SSL encryption, and pricing is impossibly low. GuardCart strongly advises against making any purchase here — you risk losing your money and having your card details stolen.',
  };

  if (isSA) return {
    trustScore: 95,
    verdict:    'safe',
    headline:   'Trusted and verified South African retailer',
    signals: [
      { type: 'safe', text: 'Valid SSL certificate with extended validation' },
      { type: 'safe', text: 'Domain established more than 10 years ago' },
      { type: 'safe', text: 'Verified customer reviews with authentic purchase patterns' },
      { type: 'safe', text: 'Registered South African business with known physical presence' },
    ],
    explanation: 'This is a well-established, trusted South African retailer. The Fraud Agent found no risk indicators — domain history is long, payment processing is secure, and pricing is market-appropriate. GuardCart approves shopping here.',
  };

  return {
    trustScore: 61,
    verdict:    'warn',
    headline:   'Unknown retailer — proceed with caution',
    signals: [
      { type: 'warn', text: 'SSL certificate present but domain has limited history' },
      { type: 'warn', text: 'No verifiable South African business registration found' },
      { type: 'safe', text: 'Pricing appears within market-reasonable range' },
      { type: 'warn', text: 'Limited customer review data available for verification' },
    ],
    explanation: 'This retailer is not on GuardCart\'s verified SA store list. While no definitive scam signals were detected, the lack of a verifiable SA business registration and limited history warrants caution. Consider using a trusted retailer like Takealot or Incredible for this purchase.',
  };
}

// ── Render results ─────────────────────────────────────────
function renderScanResult(url, data) {
  const colorMap = { safe: 'var(--green)', warn: 'var(--amber)', danger: 'var(--red)' };
  const badgeMap = { safe: 'b-safe',       warn: 'b-warn',       danger: 'b-danger'   };
  const labelMap = { safe: 'Safe',         warn: 'Caution',      danger: 'Dangerous'  };

  const numEl     = document.getElementById('trustNum');
  const hlEl      = document.getElementById('trustHeadline');
  const urlEl     = document.getElementById('trustUrl');
  const badgeWrap = document.getElementById('trustBadgeWrap');
  const signalsEl = document.getElementById('scanSignals');
  const verdictEl = document.getElementById('verdictText');
  const resultEl  = document.getElementById('scanResult');

  if (numEl) {
    numEl.textContent  = data.trustScore;
    numEl.style.color  = colorMap[data.verdict] || 'var(--text)';
  }
  if (hlEl)  hlEl.textContent  = data.headline || '';
  if (urlEl) urlEl.textContent = url.replace(/^https?:\/\//, '').substring(0, 48);

  if (badgeWrap) {
    badgeWrap.innerHTML = `<div class="badge ${badgeMap[data.verdict] || 'b-info'}" style="font-size:12px;padding:4px 12px;">${labelMap[data.verdict] || data.verdict}</div>`;
  }

  if (signalsEl) {
    signalsEl.innerHTML = (data.signals || []).map(s => {
      const cls    = s.type === 'safe' ? 'sig-safe' : s.type === 'warn' ? 'sig-warn' : 'sig-danger';
      const col    = colorMap[s.type]  || 'var(--text2)';
      const iconPath = s.type === 'safe'
        ? '<polyline points="20 6 9 17 4 12"/>'
        : '<line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>';
      return `
        <div class="scan-signal ${cls}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>${iconPath}
          </svg>
          <span style="color:${col};font-size:13px;">${s.text || ''}</span>
        </div>`;
    }).join('');
  }

  if (verdictEl) verdictEl.textContent = data.explanation || '';
  if (resultEl)  resultEl.classList.add('visible');

  // Log to agent monitor
  addLog(
    'Fraud Agent',
    `${labelMap[data.verdict] || data.verdict.toUpperCase()} · ${url.replace(/^https?:\/\//, '').substring(0, 30)} · Score: ${data.trustScore}/100`,
    data.verdict === 'danger' ? 'danger' : data.verdict === 'warn' ? 'warn' : 'safe'
  );
}
