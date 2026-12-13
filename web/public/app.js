'use strict';

// ── Icons ──────────────────────────────────────────────────────────────────────
const SVG = {
  today:     `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12L12 3l9 9v8a1 1 0 01-1 1h-5v-5h-4v5H4a1 1 0 01-1-1z"/></svg>`,
  random:    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/></svg>`,
  authors:   `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>`,
  heartOff:  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>`,
  heartOn:   `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>`,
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
  poemBody: null,         // body for the currently displayed entry
  poemLoading: false,
  poemError: null,
  selectedAuthor: null,   // { name, poems }
  selectedAuthorBio: null,
  favorites: new Set(),
  favoriteBodies: {},     // tid → body
  settings: { fontSize: 16, theme: 'system' },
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
  } catch {}
  applyTheme();
  applyFontSize();
}

function saveFavorites() {
  localStorage.setItem('favorites', JSON.stringify([...S.favorites]));
}

function saveSettings() {
  localStorage.setItem('settings', JSON.stringify(S.settings));
  applyTheme();
  applyFontSize();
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

function selectToday(poems) {
  const seed = hashCode(todayString());
  return poems[((seed % poems.length) + poems.length) % poems.length];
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

async function fetchBody(entry) {
  // 1. offline favorites cache
  if (S.favoriteBodies[entry.tid]) return S.favoriteBodies[entry.tid];
  // 2. session cache
  const sk = `sp_${entry.tid}`;
  const sc = sessionStorage.getItem(sk);
  if (sc) return sc;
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
  S.tab          = 'today';
  S.overrideEntry = entry;
  S.poemLoading  = true;
  S.poemError    = null;
  S.poemBody     = null;
  render();
  fetchBody(entry).then(body => {
    if (S.overrideEntry?.tid === entry.tid) {
      S.poemBody    = body;
      S.poemLoading = false;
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
  S.selectedAuthor    = null;
  S.selectedAuthorBio = null;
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
  S.selectedAuthor    = author;
  S.selectedAuthorBio = null;
  render();
  loadAuthorBio(author);
}

async function loadAuthorBio(author) {
  if (!author.poems.length) return;
  try {
    const { bio } = await apiFetch(`/api/author_bio?poemUrl=${encodeURIComponent(author.poems[0].url)}`);
    if (S.selectedAuthor?.name === author.name) {
      S.selectedAuthorBio = bio || '';
      render();
    }
  } catch {
    if (S.selectedAuthor?.name === author.name) {
      S.selectedAuthorBio = '';
      render();
    }
  }
}

// ── Poem loading ────────────────────────────────────────────────────────────────
function loadTodayPoem() {
  S.poemLoading = true; S.poemError = null; S.poemBody = null; S.todayEntry = null;
  render();
  ensureData().then(() => {
    S.todayEntry = selectToday(S.poems);
    return fetchBody(S.todayEntry);
  }).then(body => {
    S.poemBody    = body;
    S.poemLoading = false;
    render();
  }).catch(e => {
    S.poemError   = e.message;
    S.poemLoading = false;
    render();
  });
}

function loadRandomPoem() {
  S.poemLoading = true; S.poemError = null; S.poemBody = null;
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
    S.poemBody    = body;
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
    if (S.poemBody) {
      S.favoriteBodies[tid] = S.poemBody;
      localStorage.setItem(`fb_${tid}`, S.poemBody);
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
      <button class="icon-btn back-btn" onclick="closeAuthor()" title="Назад">&#8592;</button>
      <span class="spacer"></span>`;
  } else if (tab === 'authors') {
    bar.innerHTML = `
      <span class="spacer"></span>
      <button class="icon-btn ${searchActive ? 'active' : ''}" onclick="toggleAuthorSearch()" title="Пошук">&#128269;</button>
      <button class="icon-btn ${afActive ? 'active' : ''}" onclick="openAuthorFilter()" title="Фільтр">&#8801;</button>`;
  } else if (tab === 'random') {
    bar.innerHTML = `
      <span class="spacer"></span>
      <button class="icon-btn ${rfActive ? 'active' : ''}" onclick="openRandomFilter()" title="Фільтр">&#8801;</button>
      <button class="icon-btn" onclick="openSettings()" title="Налаштування">&#9881;</button>`;
  } else {
    bar.innerHTML = `
      <span class="spacer"></span>
      <button class="icon-btn" onclick="openSettings()" title="Налаштування">&#9881;</button>`;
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
  if (!entry || !S.poemBody) return `<div class="center-state"><div class="spinner"></div></div>`;

  const isFav  = S.favorites.has(entry.tid);
  const heart  = isFav ? SVG.heartOn : SVG.heartOff;
  const hClass = isFav ? 'fav-btn active' : 'fav-btn';

  let html = `<div class="poem-view">
    <div class="poem-title-row">
      <h1 class="poem-title">${esc(entry.title)}</h1>
      <button class="${hClass}" onclick="toggleFavorite(${entry.tid})" title="${isFav ? 'Видалити з вибраних' : 'Додати до вибраних'}">${heart}</button>
    </div>
    <span class="poem-author" onclick="showAuthorByName('${esc(entry.author)}')">${esc(entry.author)}</span>
    <pre class="poem-body">${esc(S.poemBody)}</pre>`;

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
  const bioHtml = S.selectedAuthorBio === null
    ? `<div class="spinner" style="margin:8px 0"></div>`
    : S.selectedAuthorBio
      ? `<p class="author-bio">${esc(S.selectedAuthorBio)}</p>`
      : '';

  return `
    <div class="author-header">
      <h2 class="author-name">${esc(a.name)}</h2>
      ${bioHtml}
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
  // re-render list without scrolling away
  document.getElementById('content').innerHTML =
    S.selectedAuthor ? renderAuthorDetail() : renderAuthorList();
  renderTopBar();
}

// ── Dialogs ─────────────────────────────────────────────────────────────────────
function openSettings() {
  const d = document.getElementById('settings-dialog');
  document.getElementById('font-size-input').value   = S.settings.fontSize;
  document.getElementById('font-size-val').textContent = S.settings.fontSize;
  document.querySelectorAll('[name="theme"]').forEach(r => r.checked = r.value === S.settings.theme);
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

// ── Init ────────────────────────────────────────────────────────────────────────
loadPersisted();
wireDialogs();
render();
loadTodayPoem();
