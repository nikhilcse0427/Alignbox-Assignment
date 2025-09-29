const token = localStorage.getItem('token');
if (!token) {
	location.href = '/login.html';
}

const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
	logoutBtn.addEventListener('click', () => {
		localStorage.removeItem('token');
		localStorage.removeItem('user');
		location.href = '/login.html';
	});
}

const socket = io({ auth: { token } });

const messagesEl = document.getElementById('messages');
const formEl = document.getElementById('chat-form');
const inputEl = document.getElementById('message-input');
const usernameEl = document.getElementById('username');

function formatTime(iso) {
	try {
		const d = new Date(iso);
		return d.toLocaleString();
	} catch {
		return '';
	}
}

function renderMessage(msg) {
	const div = document.createElement('div');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const mine = (msg.username && user && user.name) ? msg.username === user.name : false;
    div.className = 'message' + (mine ? ' me' : '');
	div.innerHTML = `
        ${mine ? '' : '<img class="avatar" src="https://i.pravatar.cc/72?u=' + encodeURIComponent(msg.username || 'anon') + '" alt="">'}
        <div class="meta"><strong>${escapeHtml(msg.username || 'Anonymous')}</strong></div>
        <div class="bubble ${mine ? 'me' : 'other'}">${escapeHtml(msg.content)}</div>
        <div class="time">${formatTime(msg.created_at)}</div>
        ${mine ? '<img class="avatar" src="https://i.pravatar.cc/72?u=' + encodeURIComponent(user?.email || user?.name || 'me') + '" alt="">' : ''}
	`;
	messagesEl.appendChild(div);
	messagesEl.scrollTop = messagesEl.scrollHeight;
}

function escapeHtml(str) {
	return String(str)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#039;');
}

async function loadHistory() {
	try {
		const res = await fetch('/api/messages?limit=100', { headers: { 'Authorization': `Bearer ${token}` } });
		const data = await res.json();
		data.forEach(renderMessage);
	} catch (e) {
		console.error('Failed to load history', e);
	}
}

loadHistory();

socket.on('chat:message', (msg) => {
	renderMessage(msg);
});

formEl.addEventListener('submit', (e) => {
	e.preventDefault();
	const content = inputEl.value.trim();
	if (!content) return;
	socket.emit('chat:send', { content });
	inputEl.value = '';
	inputEl.focus();
});


