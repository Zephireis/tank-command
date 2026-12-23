const $ = (id) => document.getElementById(id);
const all = (sel) => document.querySelectorAll(sel);
const game = $('game');

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

let statusTimer;
function status(text, isError = false) {
  $('status').textContent = text;
  $('status').className = isError ? 'error' : '';
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $('status').textContent = ''; }, 4000);
}

// ---- Chat ----
let lastSignature = '';
function renderMessage(m) {
  let avatar;
  if (m.avatar) avatar = el('img', { className: 'avatar', src: m.avatar, alt: '' });
  else avatar = el('div', { className: 'avatar', textContent: (m.author || '?')[0].toUpperCase() });
  const time = new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return el('div', { className: 'msg' }, avatar,
    el('div', {},
      el('b', { textContent: m.author }),
      el('small', { textContent: time }),
      el('p', { textContent: m.content })));
}

async function refreshChat() {
  const res = await window.api.messages();
  $('dot').className = res.ok ? 'live' : '';
  if (!res.ok) {
    $('channel').textContent = 'Offline';
    if (!lastSignature) $('feed').replaceChildren(el('p', { className: 'empty', textContent: res.error }));
    return;
  }
  const { channel, messages } = res.data;
  $('channel').textContent = `#${channel}`;
  const signature = messages.map((m) => m.id + m.content).join('|') || 'none';
  if (signature === lastSignature) return;
  const feed = $('feed');
  const atBottom = !lastSignature || feed.scrollHeight - feed.scrollTop - feed.clientHeight < 60;
  lastSignature = signature;
  feed.replaceChildren(...(messages.length
    ? messages.map(renderMessage)
    : [el('p', { className: 'empty', textContent: 'No messages yet. Say hello.' })]));
  if (atBottom) feed.scrollTop = feed.scrollHeight;
}

async function poll() {
  try { await refreshChat(); } finally { setTimeout(poll, 4000); }
}

let discord = null; // set when the real Discord channel is shown in the panel

// Puts the text in Discord's message box. The player presses Enter to send it.
async function typeIntoDiscord(text) {
  const ready = await discord.executeJavaScript(`
    (() => {
      const box = document.querySelector('[role="textbox"][contenteditable="true"]');
      box?.focus();
      return Boolean(box);
    })()
  `).catch(() => false);
  if (!ready) { status('Log in and open the channel first.', true); return false; }
  discord.focus();
  await discord.insertText(text);
  status('Press Enter to send.');
  return true;
}

async function send(text) {
  if (discord) return typeIntoDiscord(text);
  const res = await window.api.send($('name').value.trim(), text);
  if (!res.ok) { status(res.error, true); return false; }
  status('Sent');
  refreshChat();
  return true;
}

$('name').value = localStorage.getItem('tp_username') || '';
$('name').oninput = () => localStorage.setItem('tp_username', $('name').value);

$('chat-form').onsubmit = async (e) => {
  e.preventDefault();
  const text = $('message').value.trim();
  if (text && await send(text)) $('message').value = '';
};
$('ping-form').onsubmit = async (e) => {
  e.preventDefault();
  const coords = $('coords').value.trim();
  if (coords && await send(`📍 [${coords}] Need backup / regroup here!`)) $('coords').value = '';
};
all('[data-msg]').forEach((b) => { b.onclick = () => send(b.dataset.msg); });

// ---- Toolbar ----
let zoom = 1;
function setZoom(value) {
  zoom = Math.min(2, Math.max(0.5, Math.round(value * 10) / 10));
  game.setZoomFactor(zoom);
  $('zoom-label').textContent = `${Math.round(zoom * 100)}%`;
}
$('zoom-in').onclick = () => setZoom(zoom + 0.1);
$('zoom-out').onclick = () => setZoom(zoom - 0.1);
$('zoom-label').onclick = () => setZoom(1);

let muted = false;
$('mute').onclick = () => {
  muted = !muted;
  game.setAudioMuted(muted);
  $('mute').textContent = muted ? 'Muted' : 'Sound on';
};
let pinned = false;
$('pin').onclick = () => {
  pinned = !pinned;
  window.api.pin(pinned);
  $('pin').classList.toggle('on', pinned);
};
$('reload').onclick = () => game.reload();
$('side-toggle').onclick = () => $('side').classList.toggle('hidden');
$('shot').onclick = async () => {
  const r = game.getBoundingClientRect();
  const ok = await window.api.screenshot({ x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) });
  status(ok ? 'Screenshot copied. Paste it into Discord.' : 'Screenshot failed.', !ok);
};

const started = Date.now();
setInterval(() => {
  const s = Math.floor((Date.now() - started) / 1000);
  $('timer').textContent = [s / 3600, (s % 3600) / 60, s % 60]
    .map((n) => String(Math.floor(n)).padStart(2, '0')).join(':');
}, 1000);

// ---- Chat relay: forwards only lines that appear after it is switched on ----
let relayTimer = null;
let seen = null;
async function readGameChat() {
  const text = await game.executeJavaScript(`
    document.querySelector('#chat, .chat, #messages, .messages, #log, [class*="chat"], [class*="log"]')?.innerText || ''
  `);
  const lines = text.split('\n').map((l) => l.trim())
    .filter((l) => l && !l.startsWith('***') && !l.startsWith('Tip ('));
  const fresh = seen ? lines.filter((l) => !seen.has(l)) : [];
  seen = new Set([...(seen || []), ...lines].slice(-300));
  for (const line of new Set(fresh)) await send(line);
}
function relayLoop() {
  relayTimer = setTimeout(async () => {
    const mine = relayTimer;
    try { await readGameChat(); } catch (err) { console.error(err); }
    if (relayTimer === mine) relayLoop();
  }, 1500);
}
$('relay').onclick = () => {
  if (relayTimer) { clearTimeout(relayTimer); relayTimer = null; }
  else { seen = null; relayLoop(); }
  $('relay').textContent = relayTimer ? 'Relay on' : 'Relay off';
  $('relay').classList.toggle('on', Boolean(relayTimer));
};

// ---- Tabs ----
all('.tab').forEach((tab) => {
  tab.onclick = () => {
    all('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    all('.panel').forEach((p) => p.classList.toggle('active', p.id === tab.dataset.tab));
    if (tab.dataset.tab === 'intel' && !$('controls').childElementCount) setMode('games');
  };
});

// ---- Intel (all API text is inserted as text, never as HTML) ----
function view(value, depth = 0) {
  if (value === null || typeof value !== 'object') return el('span', { textContent: String(value ?? '—') });
  const entries = Object.entries(value);
  if (!entries.length) return el('span', { textContent: 'None' });
  if (depth > 4) return el('span', { textContent: JSON.stringify(value) });
  if (Array.isArray(value)) {
    return el('div', {}, ...value.slice(0, 100).map((v) => el('div', { className: 'card' }, view(v, depth + 1))));
  }
  return el('div', {}, ...entries.map(([key, v]) => {
    const label = el('span', { textContent: key.replace(/_/g, ' ') });
    return v && typeof v === 'object'
      ? el('div', {}, label, el('div', { className: 'nested' }, view(v, depth + 1)))
      : el('div', { className: 'row' }, label, view(v));
  }));
}

let latestRequest = 0;
async function load(endpoint, shareTitle) {
  const id = ++latestRequest;
  const out = $('output');
  out.replaceChildren(el('p', { className: 'empty', textContent: 'Loading…' }));
  const res = await window.api.tankpit(endpoint);
  if (id !== latestRequest) return;
  if (!res.ok) return out.replaceChildren(el('p', { className: 'empty', textContent: res.error }));
  out.replaceChildren(view(res.data));
  if (shareTitle) {
    out.prepend(el('button', {
      className: 'accent',
      textContent: 'Share to Discord',
      onclick: () => send(`${shareTitle}\n${JSON.stringify(res.data).slice(0, 1500)}`)
    }));
  }
}

const field = (placeholder, value = '') => el('input', { placeholder, value });
const action = (textContent, onclick) => el('button', { textContent, onclick });
const query = (path, params) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
  return q.toString() ? `${path}?${q}` : path;
};

const modes = {
  games() {
    const run = () => load('/api/active_games', 'Active Tankpit games');
    run();
    return [action('Refresh', run)];
  },
  tank() {
    const name = field('Tank name');
    const id = field('Or tank ID');
    $('output').replaceChildren();
    return [
      name, action('Find', () => name.value && load(query('/api/find_tank', { name: name.value }), `Tank lookup: ${name.value}`)),
      id, action('By ID', () => id.value && load(query('/api/tank', { tank_id: id.value }), `Tank ID ${id.value}`))
    ];
  },
  leaderboards() {
    const board = field('Board (optional)');
    const page = field('Page');
    const search = field('Search name');
    const run = () => load(query('/api/leaderboards', { leaderboard: board.value, page: page.value, search: search.value }));
    run();
    return [board, page, search, action('Load', run)];
  },
  tournaments() {
    const id = field('Tournament ID');
    load('/api/upcoming_tournaments');
    return [
      action('Upcoming', () => load('/api/upcoming_tournaments')),
      action('Last finished', () => load('/api/last_finished_tournament')),
      action('All finished', () => load('/api/finished_tournaments')),
      id, action('Results', () => id.value && load(query('/api/tournament_results', { tournament_id: id.value })))
    ];
  },
  bb() {
    const now = new Date();
    const y = field('Year', now.getFullYear());
    const m = field('Month', now.getMonth() + 1);
    const d = field('Day', now.getDate());
    const post = field('Post ID');
    $('output').replaceChildren();
    return [y, m, d, action('Posts', () => load(query('/api/bb', { year: y.value, month: m.value, day: d.value }))),
      post, action('Read', () => post.value && load(query('/api/bb/post', { post_id: post.value })))];
  }
};

function setMode(mode) {
  latestRequest++;
  all('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  $('controls').replaceChildren(...modes[mode]());
}
all('[data-mode]').forEach((b) => { b.onclick = () => setMode(b.dataset.mode); });

async function startChat() {
  const { channelUrl, inviteUrl } = await window.api.chatConfig();
  if (!channelUrl) return poll();

  discord = el('webview', { id: 'discord' });
  discord.setAttribute('partition', 'persist:discord'); // keeps the player logged in
  discord.setAttribute('src', channelUrl);
  $('chat').querySelector('.bar').remove();
  $('chat-form').remove();
  $('relay').remove(); // auto-posting from a player's own account is against Discord's rules
  $('feed').replaceWith(discord);
  if (inviteUrl) {
    $('status').before(el('button', {
      textContent: 'Join our Discord server',
      onclick: () => discord.loadURL(inviteUrl)
    }));
  }
}
startChat();
