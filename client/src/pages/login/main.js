import '../../styles/base.css';
import '../../styles/app.css';
import { isConfigured, getUser, isAdmin, sendLoginLink, verifyCode } from '../../services/index.js';

document.documentElement.classList.remove('no-js');

const params = new URLSearchParams(location.search);
const next = params.get('next') || '';
const $ = (id) => document.getElementById(id);
const emailInput = $('email');
if (params.get('email')) emailInput.value = params.get('email');

async function goOn() {
  const admin = await isAdmin();
  location.replace(next || (admin ? '/admin.html' : '/account.html'));
}

if (!isConfigured) {
  $('not-configured').hidden = false;
  $('send-btn').disabled = true;
} else {
  getUser().then((u) => u && goOn());
}

let email = '';

$('email-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  email = emailInput.value.trim().toLowerCase();
  $('email-error').textContent = '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    $('email-error').textContent = 'Please enter a valid email.';
    return;
  }
  const btn = $('send-btn');
  btn.disabled = true;
  btn.textContent = 'Sending…';
  try {
    await sendLoginLink(email, next || '/account.html');
    $('sent-to').textContent = email;
    $('step-email').hidden = true;
    $('step-check').hidden = false;
    $('code').focus();
  } catch (err) {
    $('email-error').textContent = err.message || 'Something went wrong. Please try again.';
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Email me a sign-in link <span class="arrow">→</span>';
  }
});

$('code-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = $('code').value.replace(/\D/g, '');
  $('code-error').textContent = '';
  if (code.length !== 6) {
    $('code-error').textContent = 'The code has 6 digits.';
    return;
  }
  try {
    await verifyCode(email, code);
    goOn();
  } catch (err) {
    $('code-error').textContent = 'That code didn’t work. It may have expired; send a new one.';
  }
});

$('resend').addEventListener('click', () => $('email-form').requestSubmit());
$('change').addEventListener('click', () => {
  $('step-check').hidden = true;
  $('step-email').hidden = false;
  emailInput.focus();
});
