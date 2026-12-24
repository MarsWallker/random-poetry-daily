'use strict';

// ── Icons (Material Design paths) ─────────────────────────────────────────────
function icon(path, size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`;
}
const SVG = {
  today:    icon('M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z'),
  random:   icon('M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z'),
  authors:  icon('M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'),
  heartOn:  icon('M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'),
  heartOff: icon('M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z'),
  search:   icon('M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z'),
  share:    icon('M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z'),
  settings: icon('M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z'),
  filter:   icon('M10 18h4v-2h-4v2zM3 6v2h18V6H3zM6 13h12v-2H6v2z'),
  back:     icon('M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z'),
};

// ── State ──────────────────────────────────────────────────────────────────────
const S = {
  tab: 'today',
  poems: null,
  authorYears: null,
  authors: null,          // [{ name, poems }]
  todayEntry: null,
  randomEntry: null,
  overrideEntry: null,    // poem opened from authors/favorites
  todayBody: null,
  randomBody: null,
  overrideBody: null,     // body for the currently displayed entry
  poemLoading: false,
  poemError: null,
  selectedAuthor: null,   // { name, poems }
  favorites: new Set(),
  favoriteBodies: {},     // tid → body
  settings: { fontSize: 16, theme: 'system', bgType: 'none', bgColor: '' },
  bgPhoto: '',  // data URL — stored separately in localStorage due to size
  randomFilter: { yearEnabled: false, yearMin: 1621, yearMax: 1987 },
  authorFilter:  { search: '', yearEnabled: false, yearMin: 1621, yearMax: 1987 },
  showAuthorSearch: false,
};

// ── Persistence ────────────────────────────────────────────────────────────────
function loadPersisted() {
  try {
    const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    S.favorites = new Set(favs.map(Number));
    for (const tid of S.favorites) {
      const b = localStorage.getItem(`fb_${tid}`);
      if (b) S.favoriteBodies[tid] = b;
    }
    const s = JSON.parse(localStorage.getItem('settings') || '{}');
    S.settings.fontSize = s.fontSize || 16;
    S.settings.theme    = s.theme    || 'system';
    S.settings.bgType   = s.bgType   || 'none';
    S.settings.bgColor  = s.bgColor  || '';
    S.bgPhoto = localStorage.getItem('bg_photo') || '';
  } catch {}
  applyTheme();
  applyFontSize();
  applyBackground();
}

function saveFavorites() {
  localStorage.setItem('favorites', JSON.stringify([...S.favorites]));
}

function saveSettings() {
  localStorage.setItem('settings', JSON.stringify(S.settings));
  applyTheme();
  applyFontSize();
  applyBackground();
}

function bgLuminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lin = v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function applyBackground() {
  const { bgType, bgColor } = S.settings;
  const body = document.body;

  // Remove inline overrides from body — theme class rules define these vars on body,
  // so we must set/unset on body (via inline style) to win the cascade, not on :root.
  body.style.removeProperty('--bg');
  body.style.removeProperty('--nav-bg');
  body.style.removeProperty('--text');
  body.style.removeProperty('--text-secondary');
  body.style.backgroundImage = '';
  body.style.backgroundColor = '';
  body.classList.remove('has-bg-color', 'has-bg-photo');

  if (bgType === 'color' && bgColor) {
    const light = bgLuminance(bgColor) > 0.179;
    body.style.setProperty('--bg', bgColor);
    body.style.setProperty('--nav-bg', bgColor);
    body.style.setProperty('--text',           light ? '#1c1b1f' : '#e6e1e5');
    body.style.setProperty('--text-secondary', light ? '#49454f' : '#cac4d0');
    body.classList.add('has-bg-color');
  } else if (bgType === 'photo' && S.bgPhoto) {
    body.style.backgroundImage = `url(${S.bgPhoto})`;
    body.style.backgroundSize = 'cover';
    body.style.backgroundPosition = 'center';
    body.style.backgroundAttachment = 'fixed';
    body.classList.add('has-bg-photo');
    const isDark = S.settings.theme === 'dark' ||
      (S.settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    body.style.setProperty('--bg',     isDark ? 'rgba(28,27,31,0.82)'   : 'rgba(255,251,254,0.82)');
    body.style.setProperty('--nav-bg', isDark ? 'rgba(43,41,48,0.90)'   : 'rgba(255,251,254,0.90)');
  }
}

function setBgNone() {
  S.settings.bgType  = 'none';
  S.settings.bgColor = '';
  S.bgPhoto = '';
  localStorage.removeItem('bg_photo');
  saveSettings();
  updateBgPaletteUI();
}

function setBgColor(el) {
  S.settings.bgType  = 'color';
  S.settings.bgColor = el.dataset.color;
  S.bgPhoto = '';
  localStorage.removeItem('bg_photo');
  saveSettings();
  updateBgPaletteUI();
}

function setBgPhoto(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    S.settings.bgType  = 'photo';
    S.settings.bgColor = '';
    S.bgPhoto = e.target.result;
    try {
      localStorage.setItem('bg_photo', S.bgPhoto);
    } catch (_) {
      showToast('Фото не збережено (завелике для кешу)');
    }
    saveSettings();
    updateBgPaletteUI();
  };
  reader.readAsDataURL(file);
}

function updateBgPaletteUI() {
  const { bgType, bgColor } = S.settings;
  document.querySelectorAll('.bg-swatch').forEach(el => {
    const type  = el.dataset.bg;
    const color = el.dataset.color;
    const active =
      (type === 'none'  && bgType === 'none') ||
      (type === 'color' && bgType === 'color' && color === bgColor) ||
      (type === 'photo' && bgType === 'photo');
    el.classList.toggle('selected', active);
    // Show photo thumbnail in the photo swatch
    if (type === 'photo') {
      const svgIcon = el.querySelector('svg');
      if (bgType === 'photo' && S.bgPhoto) {
        if (svgIcon) svgIcon.style.display = 'none';
        if (!el.querySelector('img')) {
          const img = document.createElement('img');
          img.style.cssText = 'width:36px;height:36px;border-radius:50%;object-fit:cover;';
          el.prepend(img);
        }
        el.querySelector('img').src = S.bgPhoto;
      } else {
        if (svgIcon) svgIcon.style.display = '';
        const img = el.querySelector('img');
        if (img) img.remove();
      }
    }
  });
}

function applyTheme() {
  document.body.className = S.settings.theme === 'system' ? '' : `theme-${S.settings.theme}`;
}

function applyFontSize() {
  document.documentElement.style.setProperty('--poem-font-size', S.settings.fontSize + 'px');
}

// ── Utils ──────────────────────────────────────────────────────────────────────
function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return h;
}

function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function seededRandom(seed) {
  // Mulberry32 — simple 32-bit seeded PRNG
  let t = (seed + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function selectToday(poems) {
  const seed = hashCode(todayString());
  return poems[Math.floor(seededRandom(seed) * poems.length)];
}

function ukSort(arr, key) {
  return [...arr].sort((a, b) =>
    (key ? a[key] : a).localeCompare(key ? b[key] : b, 'uk', { sensitivity: 'base' }));
}

function isValidAuthor(name) {
  const c = name?.[0];
  return !!c && /\p{Lu}/u.test(c);
}

function esc(s) {
  return String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── API ────────────────────────────────────────────────────────────────────────
async function apiFetch(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

async function ensureData() {
  if (S.poems) return;
  const [poems, years] = await Promise.all([
    apiFetch('/api/poems'),
    apiFetch('/api/author_years'),
  ]);
  S.poems      = poems;
  S.authorYears = years;
  S.poemByTid   = new Map(poems.map(p => [p.tid, p]));

  const byAuthor = new Map();
  for (const p of poems) {
    if (!isValidAuthor(p.author)) continue;
    if (!byAuthor.has(p.author)) byAuthor.set(p.author, []);
    byAuthor.get(p.author).push(p);
  }
  S.authors = ukSort(
    [...byAuthor.entries()].map(([name, ps]) => ({ name, poems: ukSort(ps, 'title') })),
    'name',
  );
}

function decodeEntities(text) {
  return text.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}

async function fetchBody(entry) {
  // 1. offline favorites cache
  if (S.favoriteBodies[entry.tid]) return decodeEntities(S.favoriteBodies[entry.tid]);
  // 2. session cache
  const sk = `sp_${entry.tid}`;
  const sc = sessionStorage.getItem(sk);
  if (sc) return decodeEntities(sc);
  // 3. network
  const { body } = await apiFetch(`/api/poem?url=${encodeURIComponent(entry.url)}`);
  sessionStorage.setItem(sk, body);
  // cache immediately if favorited
  if (S.favorites.has(entry.tid)) {
    S.favoriteBodies[entry.tid] = body;
    localStorage.setItem(`fb_${entry.tid}`, body);
  }
  return body;
}

// ── Navigation ─────────────────────────────────────────────────────────────────
function switchTab(tab) {
  const prev = S.tab;
  S.tab = tab;
  S.selectedAuthor = null;
  S.showAuthorSearch = false;

  if (tab === 'today') {
    if (prev !== 'today' && !S.todayEntry) {
      loadTodayPoem();
    } else if (prev !== 'today' && S.overrideEntry) {
      // keep override
    }
    S.overrideEntry = null; // clear override when explicitly switching to today
  } else if (tab === 'random') {
    loadRandomPoem();
  } else {
    S.overrideEntry = null;
  }

  render();
}

function openPoem(entry) {
  S.tab           = 'today';
  S.overrideEntry = entry;
  S.overrideBody  = null;
  S.poemLoading   = true;
  S.poemError     = null;
  render();
  fetchBody(entry).then(body => {
    if (S.overrideEntry?.tid === entry.tid) {
      S.overrideBody = body;
      S.poemLoading  = false;
      render();
    }
  }).catch(e => {
    if (S.overrideEntry?.tid === entry.tid) {
      S.poemError   = e.message;
      S.poemLoading = false;
      render();
    }
  });
}

function closeAuthor() {
  S.selectedAuthor = null;
  render();
}

function showAuthorByName(name) {
  S.tab = 'authors';
  if (!S.authors) { render(); ensureData().then(() => { selectAuthorByName(name); render(); }); return; }
  selectAuthorByName(name);
  render();
}

function selectAuthorByName(name) {
  const a = S.authors?.find(a => a.name === name);
  if (a) selectAuthor(a);
}

function selectAuthor(author) {
  S.selectedAuthor = author;
  render();
}

// ── Poem loading ────────────────────────────────────────────────────────────────
function loadTodayPoem() {
  S.poemLoading = true; S.poemError = null; S.todayBody = null; S.todayEntry = null;
  render();
  ensureData().then(() => {
    S.todayEntry = selectToday(S.poems);
    return fetchBody(S.todayEntry);
  }).then(body => {
    S.todayBody   = body;
    S.poemLoading = false;
    render();
  }).catch(e => {
    S.poemError   = e.message;
    S.poemLoading = false;
    render();
  });
}

function loadRandomPoem() {
  S.poemLoading = true; S.poemError = null; S.randomBody = null;
  render();
  ensureData().then(() => {
    const { yearEnabled, yearMin, yearMax } = S.randomFilter;
    const eligible = S.poems.filter(p => {
      if (!yearEnabled) return true;
      const yr = S.authorYears[p.author];
      return yr?.born != null && yr.born >= yearMin && yr.born <= yearMax;
    });
    S.randomEntry = (eligible.length ? eligible : S.poems)[Math.floor(Math.random() * (eligible.length || S.poems.length))];
    return fetchBody(S.randomEntry);
  }).then(body => {
    S.randomBody  = body;
    S.poemLoading = false;
    render();
  }).catch(e => {
    S.poemError   = e.message;
    S.poemLoading = false;
    render();
  });
}

function retryPoem() {
  if (S.tab === 'random') loadRandomPoem();
  else loadTodayPoem();
}

// ── Favorites ───────────────────────────────────────────────────────────────────
function openPoemByTid(tid) {
  const entry = S.poemByTid?.get(tid);
  if (entry) openPoem(entry);
}

function toggleFavorite(tid) {
  const entry = currentEntry();
  if (!entry || entry.tid !== tid) return;
  if (S.favorites.has(tid)) {
    S.favorites.delete(tid);
  } else {
    S.favorites.add(tid);
    const body = currentBody();
    if (body) {
      S.favoriteBodies[tid] = body;
      localStorage.setItem(`fb_${tid}`, body);
    }
  }
  saveFavorites();
  render();
}

function currentEntry() {
  if (S.tab === 'today')  return S.overrideEntry || S.todayEntry;
  if (S.tab === 'random') return S.randomEntry;
  return null;
}

function currentBody() {
  if (S.tab === 'today')  return S.overrideEntry ? S.overrideBody : S.todayBody;
  if (S.tab === 'random') return S.randomBody;
  return null;
}

// ── Render ─────────────────────────────────────────────────────────────────────
function render() {
  renderTopBar();
  renderContent();
  renderBottomNav();
}

function renderTopBar() {
  const bar  = document.getElementById('topbar');
  const tab  = S.tab;
  const isAuthorDetail = tab === 'authors' && S.selectedAuthor;
  const rfActive = S.randomFilter.yearEnabled;
  const afActive = S.authorFilter.yearEnabled;
  const searchActive = S.showAuthorSearch || S.authorFilter.search;

  if (isAuthorDetail) {
    bar.innerHTML = `
      <button class="icon-btn back-btn" onclick="closeAuthor()" title="Назад">${SVG.back}</button>
      <span class="spacer"></span>`;
  } else if (tab === 'authors') {
    bar.innerHTML = `
      <span class="spacer"></span>
      <button class="icon-btn ${searchActive ? 'active' : ''}" onclick="toggleAuthorSearch()" title="Пошук">${SVG.search}</button>
      <button class="icon-btn ${afActive ? 'active' : ''}" onclick="openAuthorFilter()" title="Фільтр">${SVG.filter}</button>`;
  } else if (tab === 'random') {
    bar.innerHTML = `
      <span class="spacer"></span>
      <button class="icon-btn ${rfActive ? 'active' : ''}" onclick="openRandomFilter()" title="Фільтр">${SVG.filter}</button>
      <button class="icon-btn" onclick="openSettings()" title="Налаштування">${SVG.settings}</button>`;
  } else {
    bar.innerHTML = `
      <span class="spacer"></span>
      <button class="icon-btn" onclick="openSettings()" title="Налаштування">${SVG.settings}</button>`;
  }
}

function renderBottomNav() {
  const nav  = document.getElementById('bottom-nav');
  const defs = [
    { id: 'today',     icon: SVG.today    },
    { id: 'random',    icon: SVG.random   },
    { id: 'authors',   icon: SVG.authors  },
    { id: 'favorites', icon: SVG.heartOff },
  ];
  nav.innerHTML = defs.map(d => `
    <button class="nav-btn ${S.tab === d.id ? 'active' : ''}" onclick="switchTab('${d.id}')">
      <span class="nav-pill">${d.icon}</span>
    </button>`).join('');
}

function renderContent() {
  const el = document.getElementById('content');
  switch (S.tab) {
    case 'today':
    case 'random':
      el.innerHTML = renderPoemTab(); break;
    case 'authors':
      el.innerHTML = S.selectedAuthor ? renderAuthorDetail() : renderAuthorList(); break;
    case 'favorites':
      el.innerHTML = renderFavorites(); break;
  }
  el.scrollTop = 0;
}

// ── Poem tab ────────────────────────────────────────────────────────────────────
function renderPoemTab() {
  if (S.poemLoading) return `<div class="center-state"><div class="spinner"></div></div>`;
  if (S.poemError)   return `<div class="center-state">
    <p>${esc(S.poemError)}</p>
    <button class="retry-btn" onclick="retryPoem()">Повторити</button>
  </div>`;

  const entry = currentEntry();
  const body  = currentBody();
  if (!entry || !body) return `<div class="center-state"><div class="spinner"></div></div>`;

  const isFav  = S.favorites.has(entry.tid);
  const heart  = isFav ? SVG.heartOn : SVG.heartOff;
  const hClass = isFav ? 'fav-btn active' : 'fav-btn';

  let html = `<div class="poem-view">
    <div class="poem-title-row">
      <h1 class="poem-title">${esc(entry.title)}</h1>
      <button class="fav-btn" onclick="copyPoemLink(${entry.tid})" title="Копіювати посилання">${SVG.share}</button>
      <button class="${hClass}" onclick="toggleFavorite(${entry.tid})" title="${isFav ? 'Видалити з вибраних' : 'Додати до вибраних'}">${heart}</button>
    </div>
    <span class="poem-author" onclick="showAuthorByName('${esc(entry.author)}')">${esc(entry.author)}</span>
    <pre class="poem-body">${esc(body)}</pre>`;

  if (S.tab === 'random') {
    html += `<button class="poem-new-btn" onclick="loadRandomPoem()">&#127922; Нова</button>`;
  }

  html += `</div>`;
  return html;
}

// ── Author list ─────────────────────────────────────────────────────────────────
function renderAuthorList() {
  if (!S.authors) {
    ensureData().then(render);
    return `<div class="center-state"><div class="spinner"></div></div>`;
  }

  const { search, yearEnabled, yearMin, yearMax } = S.authorFilter;
  const displayed = S.authors.filter(a => {
    const matchSearch = !search || a.name.toLowerCase().includes(search.toLowerCase());
    const matchYear   = !yearEnabled || (() => {
      const yr = S.authorYears?.[a.name];
      return yr?.born != null && yr.born >= yearMin && yr.born <= yearMax;
    })();
    return matchSearch && matchYear;
  });

  let html = '';
  if (S.showAuthorSearch) {
    html += `<div class="search-bar">
      <input class="search-input" type="search" placeholder="Пошук автора…" value="${esc(search)}"
        oninput="updateAuthorSearch(this.value)" autofocus>
    </div>`;
  }

  if (!displayed.length) {
    html += `<div class="center-state"><p>Нічого не знайдено</p></div>`;
  } else {
    html += displayed.map(a => `
      <div class="list-row" data-author-name="${esc(a.name)}" onclick="selectAuthorByName(this.dataset.authorName)">
        <span class="list-row-main">${esc(a.name)}</span>
        <span class="list-row-count">${a.poems.length}</span>
      </div>`).join('');
  }
  return html;
}

// ── Author detail ───────────────────────────────────────────────────────────────
function renderAuthorDetail() {
  const a = S.selectedAuthor;
  return `
    <div class="author-header">
      <h2 class="author-name">${esc(a.name)}</h2>
    </div>
    <div class="section-label">Вірші (${a.poems.length})</div>
    ${a.poems.map(p => `
      <div class="list-row" data-tid="${p.tid}" onclick="openPoemByTid(+this.dataset.tid)">
        <span class="list-row-main">${esc(p.title)}</span>
      </div>`).join('')}`;
}

// ── Favorites ───────────────────────────────────────────────────────────────────
function renderFavorites() {
  if (!S.favorites.size) {
    return `<div class="center-state"><p>Немає вибраних</p></div>`;
  }

  if (!S.poems) {
    ensureData().then(render);
    return `<div class="center-state"><div class="spinner"></div></div>`;
  }

  const entries = [...S.favorites]
    .map(tid => S.poemByTid?.get(tid) || null)
    .filter(Boolean);

  // group by author (Ukrainian sort)
  const byAuthor = new Map();
  for (const e of entries) {
    if (!byAuthor.has(e.author)) byAuthor.set(e.author, []);
    byAuthor.get(e.author).push(e);
  }
  const sorted = ukSort([...byAuthor.keys()]);

  return sorted.map(author => {
    const poems = ukSort(byAuthor.get(author), 'title');
    return `
      <div class="section-header">${esc(author)}</div>
      ${poems.map(p => `
        <div class="list-row" data-tid="${p.tid}" onclick="openPoemByTid(+this.dataset.tid)">
          <span class="list-row-main">${esc(p.title)}</span>
        </div>`).join('')}`;
  }).join('');
}

// ── Author search ───────────────────────────────────────────────────────────────
function toggleAuthorSearch() {
  S.showAuthorSearch = !S.showAuthorSearch;
  if (!S.showAuthorSearch) S.authorFilter.search = '';
  render();
  if (S.showAuthorSearch) document.querySelector('.search-input')?.focus();
}

function updateAuthorSearch(val) {
  S.authorFilter.search = val;
  document.getElementById('content').innerHTML =
    S.selectedAuthor ? renderAuthorDetail() : renderAuthorList();
  renderTopBar();
  const inp = document.querySelector('.search-input');
  if (inp) { inp.focus(); inp.setSelectionRange(val.length, val.length); }
}

// ── Dialogs ─────────────────────────────────────────────────────────────────────
function openSettings() {
  const d = document.getElementById('settings-dialog');
  document.getElementById('font-size-input').value   = S.settings.fontSize;
  document.getElementById('font-size-val').textContent = S.settings.fontSize;
  document.querySelectorAll('[name="theme"]').forEach(r => r.checked = r.value === S.settings.theme);
  updateBgPaletteUI();
  d.showModal();
}

function openRandomFilter() {
  const d  = document.getElementById('random-filter-dialog');
  const cb = document.getElementById('rf-year-enabled');
  cb.checked = S.randomFilter.yearEnabled;
  document.getElementById('rf-year-min').value = S.randomFilter.yearMin;
  document.getElementById('rf-year-max').value = S.randomFilter.yearMax;
  document.getElementById('rf-year-controls').classList.toggle('hidden', !cb.checked);
  d.showModal();
}

function applyRandomFilter(apply) {
  if (apply) {
    const enabled = document.getElementById('rf-year-enabled').checked;
    S.randomFilter = {
      yearEnabled: enabled,
      yearMin: parseInt(document.getElementById('rf-year-min').value) || 1621,
      yearMax: parseInt(document.getElementById('rf-year-max').value) || 1987,
    };
  } else {
    S.randomFilter = { yearEnabled: false, yearMin: 1621, yearMax: 1987 };
  }
  document.getElementById('random-filter-dialog').close();
  if (apply) loadRandomPoem();
  else render();
}

function openAuthorFilter() {
  const d  = document.getElementById('author-filter-dialog');
  const cb = document.getElementById('af-year-enabled');
  cb.checked = S.authorFilter.yearEnabled;
  document.getElementById('af-year-min').value = S.authorFilter.yearMin;
  document.getElementById('af-year-max').value = S.authorFilter.yearMax;
  document.getElementById('af-year-controls').classList.toggle('hidden', !cb.checked);
  d.showModal();
}

function applyAuthorFilter(apply) {
  if (apply) {
    const enabled = document.getElementById('af-year-enabled').checked;
    S.authorFilter = {
      ...S.authorFilter,
      yearEnabled: enabled,
      yearMin: parseInt(document.getElementById('af-year-min').value) || 1621,
      yearMax: parseInt(document.getElementById('af-year-max').value) || 1987,
    };
  } else {
    S.authorFilter = { search: S.authorFilter.search, yearEnabled: false, yearMin: 1621, yearMax: 1987 };
  }
  document.getElementById('author-filter-dialog').close();
  render();
}

// ── Dialog event wiring ─────────────────────────────────────────────────────────
function wireDialogs() {
  // Font size live update
  document.getElementById('font-size-input').addEventListener('input', e => {
    S.settings.fontSize = parseInt(e.target.value);
    document.getElementById('font-size-val').textContent = S.settings.fontSize;
    applyFontSize();
    saveSettings();
  });

  // Theme live update
  document.querySelectorAll('[name="theme"]').forEach(r =>
    r.addEventListener('change', e => {
      S.settings.theme = e.target.value;
      saveSettings();
    })
  );

  // Show/hide year range in random filter
  document.getElementById('rf-year-enabled').addEventListener('change', e => {
    document.getElementById('rf-year-controls').classList.toggle('hidden', !e.target.checked);
  });

  // Show/hide year range in author filter
  document.getElementById('af-year-enabled').addEventListener('change', e => {
    document.getElementById('af-year-controls').classList.toggle('hidden', !e.target.checked);
  });

  // Close dialogs on backdrop click
  for (const id of ['settings-dialog', 'random-filter-dialog', 'author-filter-dialog']) {
    document.getElementById(id).addEventListener('click', e => {
      if (e.target === e.currentTarget) e.currentTarget.close();
    });
  }
}

// ── Share / link ────────────────────────────────────────────────────────────────
function copyPoemLink(tid) {
  const url = `${location.origin}${location.pathname}?tid=${tid}`;
  history.replaceState(null, '', url);
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => showToast('Посилання скопійовано'));
  } else {
    const el = document.createElement('textarea');
    el.value = url;
    Object.assign(el.style, { position: 'fixed', opacity: '0' });
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    showToast('Посилання скопійовано');
  }
}

function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.className = 'toast show';
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.className = 'toast'; }, 2000);
}

function loadPoemByTid(tid) {
  S.poemLoading = true; S.poemError = null; S.overrideBody = null;
  render();
  ensureData().then(() => {
    const entry = S.poemByTid.get(tid);
    if (!entry) throw new Error('Вірш не знайдено');
    S.overrideEntry = entry;
    return fetchBody(entry);
  }).then(body => {
    S.overrideBody = body;
    S.poemLoading  = false;
    render();
  }).catch(e => {
    S.poemError   = e.message;
    S.poemLoading = false;
    render();
  });
}

// ── Init ────────────────────────────────────────────────────────────────────────
loadPersisted();
wireDialogs();
render();
const _urlTid = +new URLSearchParams(location.search).get('tid');
if (_urlTid) {
  loadPoemByTid(_urlTid);
} else {
  loadTodayPoem();
}
