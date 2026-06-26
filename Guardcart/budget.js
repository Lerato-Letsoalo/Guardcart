'use strict';
// ==========================================================
// GuardCart — budget.js
// Budget Agent UI: category list rendering, add-category
// flow, and AI-powered spending advice.
// ==========================================================

// ── Render category list ───────────────────────────────────
function renderCategories() {
  const el = document.getElementById('catList');
  if (!el) return;

  el.innerHTML = CATEGORIES.map((c, i) => {
    const pct    = Math.min(Math.round((c.spent / c.limit) * 100), 100);
    const badgeCls = pct >= 90 ? 'b-danger' : pct >= 70 ? 'b-warn' : 'b-safe';
    const barColor = pct >= 90 ? 'var(--red)' : pct >= 70 ? 'var(--amber)' : c.color;

    return `
      <div style="background:var(--surface2);border:1px solid var(--border);border-radius:var(--r-md);padding:12px 14px;margin-bottom:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <div>
            <div style="font-size:14px;font-weight:600;">${c.name}</div>
            <div style="font-size:11px;font-family:var(--mono);color:var(--text3);margin-top:1px;">
              ${fmtR(c.spent)} / ${fmtR(c.limit)}
            </div>
          </div>
          <div class="badge ${badgeCls}">${pct}%</div>
        </div>
        <div class="risk-track">
          <div class="risk-fill" style="width:${pct}%;background:${barColor};transition:width 0.5s ease;"></div>
        </div>
      </div>`;
  }).join('');
}

// ── Add category ───────────────────────────────────────────
function addCategory() {
  const name = (prompt('Category name:') || '').trim();
  if (!name) return;

  const limitStr = prompt('Monthly limit (R):') || '';
  const limit    = parseFloat(limitStr);
  if (!limit || limit < 1) {
    showToast('Please enter a valid limit', 'error');
    return;
  }

  CATEGORIES.push({ name, spent: 0, limit, color: 'var(--blue)' });
  renderCategories();
  _refreshBudgetChart();
  showToast(`Category "${name}" added`, 'success');
}

// ── Refresh budget chart after data change ─────────────────
function _refreshBudgetChart() {
  if (!budgetChartInst) return;
  try {
    budgetChartInst.data.labels              = CATEGORIES.map(c => c.name);
    budgetChartInst.data.datasets[0].data   = CATEGORIES.map(c => c.spent);
    budgetChartInst.data.datasets[1].data   = CATEGORIES.map(c => c.limit);
    budgetChartInst.update();
  } catch (e) {
    console.error('Budget chart refresh error:', e);
  }
}

// ── AI budget advice ───────────────────────────────────────
async function getBudgetAdvice(btn) {
  if (!btn) return;

  const box  = document.getElementById('budgetAdviceBox');
  const orig = btn.innerHTML;

  btn.disabled    = true;
  btn.innerHTML   = '<span class="spin"></span> Consulting Budget Agent…';
  if (box) { box.style.color = 'var(--text3)'; box.textContent = ''; }

  const budget   = currentUser?.budget || 15000;
  const catText  = CATEGORIES.map(c => `${c.name}: ${fmtR(c.spent)} of ${fmtR(c.limit)}`).join(', ');

  try {
    const text = await callAPI({
      system: `You are GuardCart's Budget Agent for South Africa. Give 3–4 specific, actionable rand-based budget recommendations based on the user's data. Be direct and practical. Use plain numbered lines — no markdown, no bullet points, no asterisks.`,
      message: `Monthly budget: R${fmt(budget)}. Total spent so far: R9 300. Remaining: R5 700. Categories: ${catText}. Days left in month: 22. Give personalised, South Africa-relevant advice.`,
    });

    if (box) {
      box.style.color = 'var(--text)';
      typeText(box, text);
    }
  } catch (e) {
    console.warn('Budget advice API error, using fallback:', e.message);
    if (box) {
      box.style.color = 'var(--text2)';
      box.textContent =
        '1. Electronics (R4 260 / R6 000) — 71% used. Avoid new tech purchases until next month.\n' +
        '2. Clothing (R1 790 / R2 250) — Only R460 left. Skip impulse clothing buys this month.\n' +
        '3. Groceries (R2 060 / R3 750) — Good headroom. You can still spend R1 690 here comfortably.\n' +
        '4. Overall: At R9 300 with 22 days left, keep to roughly R260/day to stay within your R15 000 limit.';
    }
  }

  btn.disabled  = false;
  btn.innerHTML = orig;
}
