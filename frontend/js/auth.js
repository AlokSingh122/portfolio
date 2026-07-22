/**
 * Auth JS — Login page logic
 */
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  // Redirect if already logged in
  if (localStorage.getItem('admin_token')) {
    window.location.href = '/admin/dashboard.html';
    return;
  }

  const form = document.getElementById('loginForm');
  if (form) form.addEventListener('submit', handleLogin);
});

async function handleLogin(e) {
  e.preventDefault();

  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const btnText  = document.getElementById('loginBtnText');
  const btnLoader = document.getElementById('loginBtnLoader');
  const btn       = document.getElementById('loginBtn');

  if (!email || !password) {
    showToast('Please fill in all fields.', 'error');
    return;
  }

  // Show loader
  btnText.style.display   = 'none';
  btnLoader.style.display = '';
  btn.disabled = true;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (res.ok && data.success) {
      localStorage.setItem('admin_token', data.token);
      localStorage.setItem('admin_user',  JSON.stringify(data.data.user));
      showToast('Login successful! Redirecting…', 'success');
      setTimeout(() => { window.location.href = '/admin/dashboard.html'; }, 800);
    } else {
      showToast(data.message || 'Invalid credentials.', 'error');
      btnText.style.display   = '';
      btnLoader.style.display = 'none';
      btn.disabled = false;
    }
  } catch (err) {
    showToast('Connection error. Please try again.', 'error');
    btnText.style.display   = '';
    btnLoader.style.display = 'none';
    btn.disabled = false;
  }
}

function togglePasswordVisibility() {
  const input = document.getElementById('password');
  const btn   = document.getElementById('togglePwdBtn');
  if (input.type === 'password') {
    input.type = 'text';
    btn.querySelector('i').className = 'fas fa-eye-slash';
  } else {
    input.type = 'password';
    btn.querySelector('i').className = 'fas fa-eye';
  }
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fas ${icons[type]}"></i>${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

window.togglePasswordVisibility = togglePasswordVisibility;
