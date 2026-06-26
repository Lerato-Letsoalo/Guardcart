'use strict';
// ==========================================================
// GuardCart — agents.js
// Agent Monitor page: keeps the three agent status cards and
// the Orchestrator activity log feeling "alive" with periodic,
// low-frequency simulated updates. The shared addLog() helper
// (used by scanner.js and simulator.js too) lives in
// simulator.js since it's needed before this file loads in
// some flows — this file only adds passive monitor behaviour.
// ==========================================================

const AGENT_SIM_EVENTS = [
  { agent: 'Budget Agent',  type: 'safe',   msg: 'APPROVED · Routine grocery top-up · Budget at 62%' },
  { agent: 'Fraud Agent',   type: 'safe',   msg: 'SAFE · woolworths.co.za · Score: 97/100' },
  { agent: 'Impulse Agent', type: 'warn',   msg: 'WATCHING · Late-night browsing session detected' },
  { agent: 'Fraud Agent',   type: 'warn',   msg: 'CAUTION · unknown-electronics-deals.co.za · Score: 54/100' },
  { agent: 'Budget Agent',  type: 'warn',   msg: 'WARNING · Electronics category at 71% of limit' },
];

let _agentSimInterval = null;

// ── Periodically inject a low-frequency simulated log line ──
// Only runs while the Agent Monitor page is visible, so it
// doesn't clutter the log when the user isn't looking at it.
function startAgentMonitorSim() {
  if (_agentSimInterval) return;
  _agentSimInterval = setInterval(() => {
    try {
      const page = document.getElementById('page-agents');
      if (!page || !page.classList.contains('active')) return;

      const evt = AGENT_SIM_EVENTS[Math.floor(Math.random() * AGENT_SIM_EVENTS.length)];
      if (typeof addLog === 'function') {
        addLog(evt.agent, evt.msg, evt.type);
      }
    } catch (e) {
      console.error('Agent monitor sim error:', e);
    }
  }, 45000); // one simulated event roughly every 45s, only while viewing the page
}

function stopAgentMonitorSim() {
  if (_agentSimInterval) {
    clearInterval(_agentSimInterval);
    _agentSimInterval = null;
  }
}

// ── Bootstrap ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  try {
    startAgentMonitorSim();
  } catch (e) {
    console.error('Agents init error:', e);
  }
});
