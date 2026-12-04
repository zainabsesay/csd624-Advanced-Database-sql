// ■■ Login ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
async function handleLogin(event) {
event.preventDefault();
const btn = document.getElementById('loginBtn');
const errBox = document.getElementById('loginError');
btn.disabled = true;
btn.textContent = 'Signing in…';
errBox.style.display = 'none';

const username = document.getElementById('loginUsername').value;
const password = document.getElementById('loginPassword').value;

try {
const data = await fetch('http://localhost:3000/api/auth/login', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ username, password }),
}).then(r => r.json());

if (data.error) throw new Error(data.error);

// Store JWT token and user info
localStorage.setItem('sms_token', data.token);
localStorage.setItem('sms_user', JSON.stringify(data.user));

// Redirect to dashboard
window.location.href = '/dashboard.html';

} catch (err) {
errBox.textContent = err.message || 'Invalid username or password';
errBox.style.display = 'block';
} finally {
btn.disabled = false;
btn.textContent = 'Sign In';
}
}

// ■■ Guard — redirect to login if no token ■■■■■■■■■■■■■■■■■
function requireAuth() {
const token = localStorage.getItem('sms_token');
if (!token) {
window.location.href = '/index.html';
return false;
}
// Show username in topbar
const user = JSON.parse(localStorage.getItem('sms_user') || '{}');
const el = document.getElementById('currentUser');
if (el) el.textContent = user.fullName || user.username;
return true;
}

// ■■ Logout ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
function logout() {
localStorage.removeItem('sms_token');
localStorage.removeItem('sms_user');
window.location.href = '/index.html';
}

// ■■ Run auth guard on every protected page ■■■■■■■■■■■■■■■■■■
if (!window.location.pathname.includes('index.html')) {
requireAuth();
}