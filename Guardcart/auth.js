'use strict';
// ==========================================================
// GuardCart — auth.js
// Handles sign-in, registration, demo login, and sign-out.
// All user records are stored in localStorage for demo
// purposes. In production, replace with your backend API.
// ==========================================================

const DEMO_USER = {
  first: 'Demo', last: 'User',
  email: 'demo@guardcart.co.za',
  budget: 15000, spent: 9300
};

// ── Screen switcher ────────────────────────────────────────
function showScreen(name) {
  const signin   = document.getElementById('signInScreen');
  const register = document.getElementById('registerScreen');
  if (signin)   signin.style.display   = name === 'signin'   ? 'grid' : 'none';
  if (register) register.style.display = name === 'register' ? 'grid' : 'none';
}

// ── Validation helpers ─────────────────────────────────────
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function setErr(id, msg, show) {
  const el = document.getElementById(id);
  if (!el) return;
  if (msg) el.textContent = msg;
  el.classList.toggle('visible', show);
  // Mark the sibling input red when show=true
  const grp = el.closest('.form-group');
  if (grp) {
    const inp = grp.querySelector('.form-input');
    if (inp) inp.classList.toggle('error', show);
  }
}

function clearErrs(...ids) {
  ids.forEach(id => setErr(id, null, false));
}

// ── Sign in ────────────────────────────────────────────────
function handleSignIn() {
  const emailEl = document.getElementById('siEmail');
  const passEl  = document.getElementById('siPassword');
  const errBanner = document.getElementById('signInError');
  const errMsg    = document.getElementById('signInErrorMsg');
  const btn       = document.getElementById('signInBtn');

  if (!emailEl || !passEl || !btn) return;

  const email = emailEl.value.trim();
  const pass  = passEl.value;
  let valid   = true;

  clearErrs('siEmailErr', 'siPassErr');
  if (errBanner) errBanner.style.display = 'none';

  if (!validateEmail(email)) { setErr('siEmailErr', null, true); valid = false; }
  if (!pass)                  { setErr('siPassErr',  null, true); valid = false; }
  if (!valid) return;

  btn.disabled = true;
  btn.innerHTML = '<span class="spin"></span> Signing in…';

  setTimeout(() => {
    try {
      const users  = JSON.parse(localStorage.getItem('gc_users') || '[]');
      const found  = users.find(u => u.email === email);

      // Accept demo credentials or any registered account
      if (!found && email !== DEMO_USER.email) {
        if (errBanner) errBanner.style.display = 'flex';
        if (errMsg)    errMsg.textContent = 'No account found with that email. Please register first.';
        btn.disabled = false;
        btn.textContent = 'Sign in';
        return;
      }
      launchApp(found || DEMO_USER);
    } catch (e) {
      console.error('Sign-in error:', e);
      launchApp(DEMO_USER);
    }
  }, 900);
}

// ── Demo login ─────────────────────────────────────────────
function demoLogin() {
  try { launchApp(DEMO_USER); } catch (e) { console.error('Demo login error:', e); }
}

// ── Register ───────────────────────────────────────────────
function handleRegister() {
  const firstEl  = document.getElementById('regFirst');
  const lastEl   = document.getElementById('regLast');
  const emailEl  = document.getElementById('regEmail');
  const budgetEl = document.getElementById('regBudget');
  const passEl   = document.getElementById('regPass');
  const pass2El  = document.getElementById('regPass2');
  const errBanner = document.getElementById('regError');
  const errMsg    = document.getElementById('regErrorMsg');
  const btn       = document.getElementById('regBtn');

  if (!btn) return;

  const first  = firstEl  ? firstEl.value.trim()    : '';
  const last   = lastEl   ? lastEl.value.trim()     : '';
  const email  = emailEl  ? emailEl.value.trim()    : '';
  const budget = budgetEl ? parseFloat(budgetEl.value) : 0;
  const pass   = passEl   ? passEl.value            : '';
  const pass2  = pass2El  ? pass2El.value           : '';
  let valid    = true;

  clearErrs('regFirstErr','regLastErr','regEmailErr','regBudgetErr','regPassErr','regPass2Err');
  if (errBanner) errBanner.style.display = 'none';

  if (!first)                   { setErr('regFirstErr',  null,                       true); valid = false; }
  if (!last)                    { setErr('regLastErr',   null,                       true); valid = false; }
  if (!validateEmail(email))    { setErr('regEmailErr',  null,                       true); valid = false; }
  if (!budget || budget < 100)  { setErr('regBudgetErr', null,                       true); valid = false; }
  if (pass.length < 8)          { setErr('regPassErr',   null,                       true); valid = false; }
  if (pass !== pass2)           { setErr('regPass2Err',  'Passwords do not match',   true); valid = false; }
  if (!valid) return;

  btn.disabled = true;
  btn.innerHTML = '<span class="spin"></span> Creating account…';

  setTimeout(() => {
    try {
      const users = JSON.parse(localStorage.getItem('gc_users') || '[]');
      if (users.find(u => u.email === email)) {
        if (errBanner) errBanner.style.display = 'flex';
        if (errMsg)    errMsg.textContent = 'An account with this email already exists.';
        btn.disabled = false;
        btn.textContent = 'Create account';
        return;
      }
      const user = { first, last, email, budget, spent: 0 };
      users.push(user);
      localStorage.setItem('gc_users', JSON.stringify(users));
      launchApp(user);
    } catch (e) {
      console.error('Register error:', e);
      launchApp({ first, last, email, budget, spent: 0 });
    }
  }, 1000);
}

// ── Launch app ─────────────────────────────────────────────
function launchApp(user) {
  try {
    currentUser = user;
    const authShell = document.getElementById('authShell');
    const appShell  = document.getElementById('appShell');
    if (authShell) authShell.style.display = 'none';
    if (appShell)  appShell.classList.add('visible');

    // Update sidebar user chip
    const initials   = ((user.first || '')[0] || '') + ((user.last || '')[0] || '');
    const nameEl     = document.getElementById('userName');
    const avatarEl   = document.getElementById('userAvatar');
    const budgetTotal = document.getElementById('sbBudgetTotal');
    if (nameEl)      nameEl.textContent    = (user.first || '') + ' ' + (user.last || '');
    if (avatarEl)    avatarEl.textContent  = initials.toUpperCase();
    if (budgetTotal) budgetTotal.textContent = '/ R' + fmt(user.budget || 15000);

    initCharts();
    renderProducts();
    renderCategories();
  } catch (e) {
    console.error('App launch error:', e);
  }
}

// ── Sign out ───────────────────────────────────────────────
function handleSignOut() {
  currentUser  = null;
  chatHistory  = [];
  const appShell  = document.getElementById('appShell');
  const authShell = document.getElementById('authShell');
  if (appShell)  appShell.classList.remove('visible');
  if (authShell) authShell.style.display = 'block';
  showScreen('signin');
}
