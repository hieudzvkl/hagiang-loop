// ==========================================================================
// 5. CORE APPLICATION STATE, DRAWER, CHECKLIST, EXPENSE SPLITTER & BOOTSTRAP
// ==========================================================================
const STORAGE_KEY_CHK = 'hg_3n2d_checklist_v3';
const STORAGE_KEY_SPLIT = 'hg_3n2d_split_v3';
const STORAGE_KEY_THEME = 'hg_3n2d_theme_v1';
const STORAGE_KEY_MAPSTYLE = 'hg_3n2d_mapstyle_v1';

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota errors
  }
}


function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const state = {
  theme: loadStorage(STORAGE_KEY_THEME, 'dark'),
  mapStyle: loadStorage(STORAGE_KEY_MAPSTYLE, 'relief'),
  tab: 'map',
  scope: 'loop',
  day: 'all',
  returnOpt: 'opt1',
  compareReturn: true,
  showOptional: true,
  delayMins: 0,
  skippedIds: new Set(),
  checkedIds: new Set(loadStorage('hg_3n2d_checked_v1', [])),
  selectedId: null,
  drawerPhotoIdx: 0,
  sidebarOpen: window.innerWidth >= 768,
  sidebarSearch: '',
  toolsExpanded: true,
  layers: { terrain: true, passes: true, pois: true, landmarks3d: true, hazards: false },
  cam: { tx: 0, ty: 0, scale: 1 },
  simRunning: false,
  simRaf: null,
  simProgress: 0,
  chkFilter: 'all',
  checklist: loadStorage(STORAGE_KEY_CHK, DEFAULT_CHECKLIST),
  split: loadStorage(STORAGE_KEY_SPLIT, { members: [], expenses: [] }),
  clearSplitArmed: false,
};

function applyTheme() {
  const html = document.documentElement;
  const sun = document.getElementById('themeIconSun');
  const moon = document.getElementById('themeIconMoon');
  if (state.theme === 'light') {
    html.classList.remove('dark');
    html.classList.add('light');
    if (sun) sun.classList.remove('hidden');
    if (moon) moon.classList.add('hidden');
  } else {
    html.classList.remove('light');
    html.classList.add('dark');
    if (sun) sun.classList.add('hidden');
    if (moon) moon.classList.remove('hidden');
  }
  renderMap();
}


function updateMapStyleButtons() {
  const bR = document.getElementById('styleBtnRelief');
  const bS = document.getElementById('styleBtnSat');
  const activeCls = 'px-2 py-1 rounded-lg font-bold text-left transition bg-sky-500/20 text-sky-400 border border-sky-400/35';
  const idleCls = 'px-2 py-1 rounded-lg font-bold text-left transition surface-soft text-dim hover:text-main';
  if (bR) bR.className = state.mapStyle === 'relief' ? activeCls : idleCls;
  if (bS) bS.className = state.mapStyle === 'satellite' ? activeCls : idleCls;
}

function setMapStyle(style) {
  state.mapStyle = style === 'satellite' ? 'satellite' : 'relief';
  saveStorage(STORAGE_KEY_MAPSTYLE, state.mapStyle);
  updateMapStyleButtons();
  renderMap();
  showToast(state.mapStyle === 'satellite' ? 'Bản đồ Vệ tinh' : 'Bản đồ Địa hình');
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveStorage(STORAGE_KEY_THEME, state.theme);
  updateMapStyleButtons();
  applyTheme();
  showToast(state.theme === 'light' ? 'Giao diện Sáng' : 'Giao diện Tối');
}

let mobileToolsOpen = false;

function toggleMobileTools(force) {
  mobileToolsOpen = typeof force === 'boolean' ? force : !mobileToolsOpen;
  const pop = document.getElementById('mobileToolsPopover');
  if (pop) pop.classList.toggle('hidden-pop', !mobileToolsOpen);
  if (mobileToolsOpen && window.innerWidth < 768) {
    if (state.selectedId) closeDrawer();
  }
}

function toggleMapLayer(key) {
  state.layers[key] = !state.layers[key];
  const mapIds = { terrain: 'lyrBtnTerrain', passes: 'lyrBtnPasses', pois: 'lyrBtnPois', landmarks3d: 'lyrBtn3d', hazards: 'lyrBtnHazards' };
  const mobIds = { terrain: 'mobLyrTerrain', passes: 'mobLyrPasses', pois: 'mobLyrPois', hazards: 'mobLyrHazards' };
  const btn = document.getElementById(mapIds[key]);
  if (btn) {
    btn.className = state.layers[key]
      ? 'px-2 py-1 rounded-lg font-semibold text-left transition bg-blue-500/15 text-blue-500 border border-blue-500/30'
      : 'px-2 py-1 rounded-lg font-semibold text-left transition surface-soft text-dim hover:text-main';
  }
  const mBtn = document.getElementById(mobIds[key]);
  if (mBtn) {
    mBtn.className = state.layers[key]
      ? 'py-1.5 px-2 rounded-xl bg-blue-500/15 text-blue-500 border border-blue-500/30 font-semibold text-center'
      : 'py-1.5 px-2 rounded-xl surface-soft font-semibold text-dim text-center';
  }
  if (key === 'landmarks3d') {
    const mob3d = document.getElementById('mobBtn3D');
    if (mob3d) {
      mob3d.className = state.layers.landmarks3d
        ? 'glass-panel rounded-2xl px-2.5 py-2.5 text-xs font-bold text-blue-500 active:scale-95 transition'
        : 'glass-panel rounded-2xl px-2.5 py-2.5 text-xs font-bold text-dim active:scale-95 transition';
    }
  }
  renderMap();
}

// ==========================================================================
// TIME, DELAY & UTILITY HELPERS
// ==========================================================================
function parseStartMinutes(timeStr) {
  const m = String(timeStr).match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function fmtMinutes(total) {
  const norm = ((total % 1440) + 1440) % 1440;
  const hh = String(Math.floor(norm / 60)).padStart(2, '0');
  const mm = String(norm % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function effDelay(stop) {
  if (!stop || stop.optional || state.delayMins === 0 || stop.day === 'thu5') return 0;
  const sameDay = STOPS.filter((s) => s.day === stop.day);
  let saved = 0;
  for (const s of sameDay) {
    if (s.id === stop.id) break;
    if (state.skippedIds.has(s.id)) saved += Math.max(20, Math.round(s.mins * 0.6));
  }
  return Math.max(0, state.delayMins - saved);
}

function shiftTime(timeStr, delayMins) {
  if (!delayMins) return timeStr;
  return String(timeStr).replace(/(\d{1,2}):(\d{2})/g, (_, h, m) => {
    return fmtMinutes(parseInt(h, 10) * 60 + parseInt(m, 10) + delayMins);
  });
}

function isSunsetRisk(stop, delayMins) {
  if (stop.day === 'thu5' || stop.id === 't7-phoco' || stop.id === 'cn-mydinh-end') return false;
  const base = parseStartMinutes(stop.time);
  if (base === null) return false;
  const actual = base + delayMins;
  return actual >= 17 * 60 + 15 && actual < 22 * 60;
}

function fmtVnd(n) {
  return `${Math.round(n || 0).toLocaleString('vi-VN')} ₫`;
}

let toastTimer = null;
function showToast(msg) {
  const box = document.getElementById('toastBox');
  const txt = document.getElementById('toastMsg');
  if (!box || !txt) return;
  txt.textContent = msg;
  box.classList.remove('opacity-0');
  box.classList.add('opacity-100');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    box.classList.remove('opacity-100');
    box.classList.add('opacity-0');
  }, 2400);
}

function fallbackPhotoDataUri(title) {
  const safeTitle = String(title || 'Hà Giang').replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#111827"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><path d="M0 360 L160 220 L290 290 L470 150 L640 270 L800 190 L800 450 L0 450 Z" fill="#0f172a" opacity="0.85"/><path d="M0 390 L210 270 L390 340 L570 220 L800 320 L800 450 L0 450 Z" fill="#1e3a5f" opacity="0.45"/><text x="400" y="210" text-anchor="middle" fill="#e2e8f0" font-family="sans-serif" font-size="24" font-weight="700">${safeTitle}</text><text x="400" y="242" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="14">Hà Giang Loop · 3N2Đ</text></svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg).replace(/'/g, '%27');
}

function handleImgError(imgEl, stopId) {
  if (imgEl.dataset.fallbackApplied) return;
  imgEl.dataset.fallbackApplied = '1';
  const stop = ALL_SPOTS.find((s) => s.id === stopId);
  imgEl.src = fallbackPhotoDataUri(stop ? stop.title : 'Hà Giang');
}

// ==========================================================================
// SIDEBAR ITINERARY & DETAIL DRAWER (WITH DRAG & DROP PHOTO UPDATER)
// ==========================================================================
function toggleSidebarTools() {
  state.toolsExpanded = !state.toolsExpanded;
  const body = document.getElementById('sidebarToolsBody');
  const chev = document.getElementById('sidebarToolsChevron');
  if (body) body.classList.toggle('is-collapsed', !state.toolsExpanded);
  if (chev) chev.style.transform = state.toolsExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
}

function setSidebarSearch(q) {
  state.sidebarSearch = (q || '').trim().toLowerCase();
  renderSidebar();
}

function stepDrawerPhoto(stopId, delta) {
  const photos = getStopPhotos(stopId);
  if (!photos.length) return;
  state.drawerPhotoIdx = (state.drawerPhotoIdx + delta + photos.length) % photos.length;
  renderDrawer();
}

function renderSidebar() {
  const box = document.getElementById('stopsList');
  if (!box) return;
  const list = STOPS.filter((s) => {
    const dayOk = state.day === 'all' || s.day === state.day;
    if (!dayOk) return false;
    if (!state.sidebarSearch) return true;
    return s.title.toLowerCase().includes(state.sidebarSearch) || s.note.toLowerCase().includes(state.sidebarSearch);
  });

  const cnRide = STOPS.find((s) => s.id === 'cn-ride');
  if (cnRide) {
    const opt = RETURN_OPTS[state.returnOpt];
    cnRide.subtitle = `${opt.title} (${opt.km}km · ${opt.duration})`;
    cnRide.km = opt.km;
    cnRide.mins = opt.id === 'opt1' ? 270 : 360;
  }

  let totalKm = 0;
  let totalMins = 0;
  let sunsetCount = 0;
  list.forEach((s) => {
    if (!state.skippedIds.has(s.id) && !s.optional) {
      totalKm += s.km;
      totalMins += s.mins;
      if (isSunsetRisk(s, effDelay(s))) sunsetCount += 1;
    }
  });

  document.getElementById('statStops').textContent = String(list.length);
  document.getElementById('statKm').textContent = `${totalKm} km`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  document.getElementById('statTime').textContent = `${h}h${m > 0 ? `${m}p` : ''}`;

  const alertBox = document.getElementById('delayAlertBox');
  if (sunsetCount > 0) {
    alertBox.classList.remove('hidden');
    document.getElementById('delayAlertText').textContent = `${sunsetCount} mốc rơi sau 17:15 (trời tối)!`;
  } else {
    alertBox.classList.add('hidden');
  }

  const resetBtn = document.getElementById('btnResetSkips');
  if (state.skippedIds.size > 0) resetBtn.classList.remove('hidden');
  else resetBtn.classList.add('hidden');

  if (list.length === 0) {
    box.innerHTML = `<div class="p-6 text-center text-xs text-dim italic">Không tìm thấy địa điểm phù hợp.</div>`;
    return;
  }

  const dayColors = { thu5: 'bg-sky-500/15 text-sky-400', thu6: 'bg-blue-500/15 text-blue-400', thu7: 'bg-cyan-500/15 text-cyan-400', chunhat: 'bg-emerald-500/15 text-emerald-400' };

  box.innerHTML = list.map((s) => {
    const sel = state.selectedId === s.id;
    const skip = state.skippedIds.has(s.id);
    const chk = state.checkedIds.has(s.id);
    const d = effDelay(s);
    const risk = !skip && !chk && isSunsetRisk(s, d);
    return `
      <div class="timeline-item pl-7">
        <div class="timeline-line"></div>
        <span class="absolute left-[6px] top-3.5 w-4 h-4 rounded-full border-2 flex items-center justify-center text-[8px] font-bold text-white transition ${
          chk ? 'bg-emerald-500 border-emerald-200' : sel ? 'bg-sky-400 border-white scale-110 shadow' : risk ? 'bg-red-500 border-red-200' : skip ? 'bg-zinc-600 border-zinc-400' : 'bg-blue-500/80 border-slate-900'
        }">${chk ? '✓' : ''}</span>
        <div onclick="selectStop('${s.id}', true)" class="cursor-pointer rounded-2xl p-2.5 border transition ${
          sel ? 'bg-sky-500/14 border-sky-400/50 shadow-sm' : risk ? 'bg-red-500/[0.08] border-red-500/40' : skip ? 'bg-transparent border-theme opacity-45' : 'surface-soft surface-soft-hover'
        }">
          <div class="flex items-center justify-between gap-1.5">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="tabular text-[11px] font-bold ${risk ? 'text-red-400' : 'text-main'}">${shiftTime(s.time, d)}</span>
              <span class="px-1.5 py-0.5 rounded-md text-[9px] font-bold ${dayColors[s.day] || 'surface-soft text-sub'}">${DAY_LABELS[s.day]}</span>
              ${s.optional ? `<span class="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-400 font-semibold">Tùy chọn</span>` : ''}
              ${chk ? `<span class="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-bold">Đã đến ✓</span>` : ''}
              ${risk ? `<span class="text-[9px] px-1.5 py-0.5 rounded-md bg-red-500/20 text-red-400 font-bold">Sau 17:15</span>` : ''}
            </div>
            <span class="tabular text-[10px] text-dim shrink-0">${s.elev}m</span>
          </div>
          <div class="flex items-center gap-1.5 mt-1">
            <span class="text-sky-400 shrink-0">${iconSvg(s.icon || 'pin', 'w-3.5 h-3.5')}</span>
            <div class="text-xs font-bold truncate ${skip ? 'line-through text-dim' : 'text-main'}">${s.title}</div>
          </div>
          <div class="text-[11px] text-sub mt-0.5 line-clamp-2 leading-relaxed">${s.note}</div>
          ${s.km > 0 ? `<div class="tabular text-[10px] text-dim mt-1.5 pt-1.5 border-t border-theme flex items-center justify-between"><span class="flex items-center gap-1">${iconSvg('route', 'w-3 h-3 text-sky-400/80')}${s.km} km · ~${s.mins}p</span><span class="text-amber-400/90 font-semibold">★ ${s.rating.toFixed(1)}</span></div>` : ''}
        </div>
      </div>
    `;
  }).join('');
}


function buildStopMapsLinks(stop) {
  const q = stop.mapsQuery || stop.title;
  const searchUrl = stop.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  const gpsUrl = `https://www.google.com/maps/search/?api=1&query=${stop.lat.toFixed(5)},${stop.lng.toFixed(5)}`;
  let dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}&travelmode=driving`;

  // Route-leg stops: keep exact place link as primary if mapsUrl is provided, plus turn-by-turn Directions
  if (stop.id === 't7-checkout') {
    dirUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('Lô Lô Chải, Lũng Cú, Đồng Văn, Hà Giang')}&destination=${encodeURIComponent('Khách sạn Trường Anh 1, Thị trấn Đồng Văn, Hà Giang')}&travelmode=driving`;
    return { primaryUrl: searchUrl, dirUrl, gpsUrl, primaryLabel: 'Mở Maps ↗' };
  }
  if (stop.id === 't7-return-dv') {
    dirUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('Bến thuyền Sông Nho Quế, Mèo Vạc, Hà Giang')}&destination=${encodeURIComponent('Phố cổ Đồng Văn, Thị trấn Đồng Văn, Hà Giang')}&waypoints=${encodeURIComponent('Đèo Mã Pì Lèng, Pải Lủng, Mèo Vạc, Hà Giang')}&travelmode=driving`;
    return { primaryUrl: dirUrl, dirUrl, gpsUrl, primaryLabel: 'Lộ trình Maps ↗' };
  }
  if (stop.id === 'cn-ride') {
    const wpByOpt = {
      opt1: 'Thị trấn Yên Minh, Hà Giang|Cổng Trời Quản Bạ, Hà Giang',
      opt2: 'Thị trấn Mèo Vạc, Hà Giang|Du Già, Yên Minh, Hà Giang',
      opt3: 'Thị trấn Mèo Vạc, Hà Giang|Thị trấn Pác Miầu, Bảo Lâm, Cao Bằng|Thị trấn Yên Phú, Bắc Mê, Hà Giang',
    };
    const wps = wpByOpt[state.returnOpt] || wpByOpt.opt1;
    dirUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('Thị trấn Đồng Văn, Hà Giang')}&destination=${encodeURIComponent('TP. Hà Giang, Hà Giang')}&waypoints=${encodeURIComponent(wps)}&travelmode=driving`;
    return { primaryUrl: dirUrl, dirUrl, gpsUrl, primaryLabel: `Lộ trình ${state.returnOpt.toUpperCase()} ↗` };
  }

  return { primaryUrl: searchUrl, dirUrl, gpsUrl, primaryLabel: 'Mở Maps ↗' };
}

function renderDrawer() {
  const drawer = document.getElementById('detailDrawer');
  const content = document.getElementById('drawerContent');
  const stop = ALL_SPOTS.find((s) => s.id === state.selectedId);

  if (!stop) {
    drawer.classList.add('detail-drawer-closed');
    return;
  }

  drawer.classList.remove('detail-drawer-closed');
  const photos = getStopPhotos(stop.id);
  const hasPhotos = photos.length > 0;
  const activeIdx = hasPhotos ? Math.min(state.drawerPhotoIdx, photos.length - 1) : 0;
  const activePhoto = hasPhotos ? photos[activeIdx] : null;
  const isSkipped = state.skippedIds.has(stop.id);
  const isItinerary = STOPS.some((s) => s.id === stop.id);
  const d = effDelay(stop);
  const mapsLinks = buildStopMapsLinks(stop);

  const heroHtml = hasPhotos
    ? `
      <div class="relative group">
        <img id="drawerHeroImg" src="${activePhoto.url}" alt="${escapeHtml(stop.title)}" onerror="handleImgError(this, '${stop.id}')" onclick="openPhotoAlbum('${stop.id}', ${activeIdx}, 'detail')" class="w-full h-52 sm:h-56 photo-crop-center cursor-zoom-in bg-[#0e1319]" />
        <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/35 pointer-events-none"></div>
        ${photos.length > 1 ? `
          <button type="button" onclick="event.stopPropagation(); stepDrawerPhoto('${stop.id}', -1)" class="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition" title="Ảnh trước">‹</button>
          <button type="button" onclick="event.stopPropagation(); stepDrawerPhoto('${stop.id}', 1)" class="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition" title="Ảnh sau">›</button>
        ` : ''}
        <button type="button" onclick="event.stopPropagation(); openPhotoAlbum('${stop.id}', ${activeIdx}, 'grid')" class="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-[10px] font-semibold text-white flex items-center gap-1 transition" title="Xem toàn bộ ảnh của địa điểm này">
          <svg class="w-3 h-3 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          <span class="tabular">${activeIdx + 1}/${photos.length}</span>
        </button>
        <button type="button" onclick="closeDrawer()" class="absolute top-3 right-3 w-8 h-8 rounded-xl bg-black/60 hover:bg-black/80 border border-white/20 flex items-center justify-center text-white" title="Đóng">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
        <div class="absolute bottom-3 left-3.5 right-14">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-black/65 border border-white/15 tabular text-[10px] font-semibold text-white">${DAY_LABELS[stop.day] || ''} · ${shiftTime(stop.time, d)}</span>
            ${stop.optional ? '<span class="px-2 py-0.5 rounded-md bg-amber-500/25 border border-amber-400/50 text-[10px] font-semibold text-amber-200">Không ghé / Tùy chọn</span>' : ''}
          </div>
          <h3 class="text-base font-extrabold text-white mt-1.5 leading-snug drop-shadow">${escapeHtml(stop.title)}</h3>
        </div>
      </div>
    `
    : `
      <div class="relative h-44 bg-gradient-to-br from-slate-900 via-slate-800/90 to-sky-950/80 flex flex-col items-center justify-center px-5 text-center border-b border-theme">
        <button type="button" onclick="closeDrawer()" class="absolute top-3 right-3 w-8 h-8 rounded-xl bg-black/45 hover:bg-black/70 border border-white/15 flex items-center justify-center text-white" title="Đóng">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
        <div class="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-sky-300 mb-2">
          ${iconSvg(stop.icon || 'camera', 'w-5 h-5')}
        </div>
        <div class="text-[11px] font-semibold text-slate-300">Chưa có ảnh cho địa điểm này</div>
        <div class="text-[10px] text-slate-400 mt-0.5">Mã thư mục ảnh: <span class="tabular text-sky-300">${stop.id}</span></div>
        <div class="absolute bottom-2.5 left-3.5 right-3.5 text-left">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-black/50 border border-white/15 tabular text-[10px] font-semibold text-white">${DAY_LABELS[stop.day] || ''} · ${shiftTime(stop.time, d)}</span>
            ${stop.optional ? '<span class="px-2 py-0.5 rounded-md bg-amber-500/25 border border-amber-400/50 text-[10px] font-semibold text-amber-200">Tùy chọn</span>' : ''}
          </div>
          <h3 class="text-sm font-extrabold text-white mt-1 truncate">${escapeHtml(stop.title)}</h3>
        </div>
      </div>
    `;

  content.innerHTML = `
    ${heroHtml}

    <div class="p-4 space-y-3.5 text-xs">
      ${hasPhotos ? `
        <div class="space-y-2">
          <div class="flex items-center gap-2 overflow-x-auto custom-scroll pb-1">
            ${photos.map((p, idx) => `
              <button type="button" onclick="setDrawerPhoto('${stop.id}', ${idx})" ondblclick="openPhotoAlbum('${stop.id}', ${idx}, 'detail')" class="relative w-14 h-10 rounded-lg overflow-hidden border shrink-0 transition ${idx === activeIdx ? 'border-sky-400 ring-1 ring-sky-400' : 'border-theme opacity-65 hover:opacity-100'}">
                <img src="${p.url}" alt="" onerror="handleImgError(this, '${stop.id}')" class="w-full h-full photo-crop-center" />
              </button>
            `).join('')}
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="openPhotoAlbum('${stop.id}', ${activeIdx}, 'grid')" class="flex-1 py-1.5 px-2.5 rounded-xl surface-soft surface-soft-hover text-[11px] font-semibold text-main flex items-center justify-center gap-1.5 transition">
              <svg class="w-3.5 h-3.5 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              <span>Xem chi tiết bộ ảnh (${photos.length})</span>
            </button>
            <button type="button" onclick="openPhotoAlbum('${stop.id}', ${activeIdx}, 'detail')" class="py-1.5 px-3 rounded-xl surface-soft surface-soft-hover text-[11px] font-semibold text-sub hover:text-main transition">Phóng to</button>
          </div>
        </div>
      ` : ''}

      <!-- Google Maps Rating & Quick Navigation -->
      <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl surface-soft">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="text-amber-400 font-bold text-sm tabular">★ ${stop.rating.toFixed(1)}</span>
          <span class="text-sub text-[11px] truncate">(${stop.reviewsCount})</span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <a href="${mapsLinks.primaryUrl}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-[11px] font-semibold text-sky-400 transition">${mapsLinks.primaryLabel}</a>
          ${mapsLinks.primaryUrl !== mapsLinks.dirUrl ? `<a href="${mapsLinks.dirUrl}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-[11px] font-semibold text-emerald-400 transition">Chỉ đường ↗</a>` : ''}
        </div>
      </div>

      ${stop.id === 'cn-ride' ? `
        <!-- Quick 3 Return Route Switcher -->
        <div class="p-3 rounded-xl surface-soft space-y-2">
          <div class="text-[10px] font-bold uppercase tracking-wider text-sub">Chọn nhanh 1 trong 3 cung về TP. Hà Giang</div>
          <div class="grid grid-cols-1 gap-1.5">
            ${['opt1', 'opt2', 'opt3'].map((k) => {
              const o = RETURN_OPTS[k];
              const act = state.returnOpt === k;
              const borderCol = k === 'opt1' ? 'border-emerald-500/60 bg-emerald-500/12' : k === 'opt2' ? 'border-amber-500/60 bg-amber-500/12' : 'border-purple-500/60 bg-purple-500/12';
              const dotCol = k === 'opt1' ? 'bg-emerald-500' : k === 'opt2' ? 'bg-amber-500' : 'bg-purple-500';
              return `
                <button type="button" onclick="selectReturnOpt('${k}')" class="w-full text-left p-2 rounded-xl border transition ${act ? borderCol : 'border-theme surface-soft surface-soft-hover'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="flex items-center gap-1.5 font-bold text-main text-[11px]"><span class="w-2 h-2 rounded-full ${dotCol}"></span>${o.title}</span>
                    <span class="tabular text-[10px] font-bold text-sub">${o.km}km · ${o.duration}</span>
                  </div>
                  <div class="text-[10px] text-dim mt-0.5 pl-3.5">${o.desc}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <!-- User Note -->
      <div class="p-3 rounded-xl bg-sky-500/[0.08] border border-sky-400/25">
        <div class="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1">Ghi chú của nhóm</div>
        <p class="text-xs text-main leading-relaxed">${escapeHtml(stop.note)}</p>
      </div>

      ${(() => {
        const info = (typeof STOP_DETAILS !== 'undefined' && STOP_DETAILS[stop.id]) ? STOP_DETAILS[stop.id] : null;
        if (!info) return '';
        const firstPhone = info.phone ? info.phone.replace(/[^0-9+]/g, ' ').trim().split(/\s+/)[0] : '';
        return `
          <!-- Overview & Real-World Info -->
          <div class="p-3 rounded-xl surface-soft space-y-2.5">
            <div class="text-[10px] font-bold uppercase tracking-wider text-sub">Thông tin địa điểm</div>
            <p class="text-[11.5px] text-main leading-relaxed">${escapeHtml(info.overview)}</p>
            <div class="space-y-1.5 pt-2 border-t border-theme text-[11px]">
              ${info.address ? `<div class="flex items-start gap-2"><span class="text-sky-400 shrink-0 mt-0.5">${iconSvg('pin', 'w-3.5 h-3.5')}</span><span class="text-sub"><strong class="text-main">Địa chỉ:</strong> ${escapeHtml(info.address)}</span></div>` : ''}
              ${info.hours ? `<div class="flex items-start gap-2"><span class="text-emerald-400 shrink-0 mt-0.5">${iconSvg('compass', 'w-3.5 h-3.5')}</span><span class="text-sub"><strong class="text-main">Giờ hoạt động:</strong> ${escapeHtml(info.hours)}</span></div>` : ''}
              ${info.phone ? `<div class="flex items-center justify-between gap-2 pt-0.5"><span class="text-sub"><strong class="text-main">Liên hệ:</strong> <span class="tabular text-sky-400 font-semibold">${escapeHtml(info.phone)}</span></span>${firstPhone ? `<a href="tel:${firstPhone}" class="px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 shrink-0">Gọi ngay</a>` : ''}</div>` : ''}
            </div>
          </div>

          ${info.highlights && info.highlights.length ? `
            <div class="p-3 rounded-xl surface-soft space-y-1.5">
              <div class="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Trải nghiệm & Gợi ý</div>
              <ul class="space-y-1.5 text-[11px] text-main list-none p-0 m-0">
                ${info.highlights.map((h) => `<li class="flex items-start gap-2"><span class="text-emerald-400 font-bold mt-0.5">•</span><span class="leading-relaxed">${escapeHtml(h)}</span></li>`).join('')}
              </ul>
            </div>
          ` : ''}

          ${info.tips ? `
            <div class="p-3 rounded-xl bg-amber-500/[0.08] border border-amber-400/25">
              <div class="text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-1">Kinh nghiệm & Lưu ý</div>
              <p class="text-[11px] text-main leading-relaxed">${escapeHtml(info.tips)}</p>
            </div>
          ` : ''}
        `;
      })()}

      <!-- Technical Telemetry -->
      <div class="grid grid-cols-2 gap-2">
        <div class="p-2.5 rounded-xl surface-soft">
          <div class="flex items-center gap-1.5 text-[10px] text-dim">${iconSvg('route', 'w-3 h-3 text-sky-400')}<span>Quãng đường chặng</span></div>
          <div class="tabular font-semibold text-main mt-0.5">${stop.km > 0 ? `${stop.km} km · ~${stop.mins}p` : 'Điểm xuất phát'}</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft">
          <div class="flex items-center gap-1.5 text-[10px] text-dim">${iconSvg('mountain', 'w-3 h-3 text-emerald-400')}<span>Độ cao địa hình</span></div>
          <div class="tabular font-semibold text-main mt-0.5">${stop.elev.toLocaleString()} m</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft">
          <div class="flex items-center gap-1.5 text-[10px] text-dim">${iconSvg('ticket', 'w-3 h-3 text-amber-400')}<span>Chi phí tham khảo</span></div>
          <div class="font-medium text-main mt-0.5">${escapeHtml(stop.ticket)}</div>
        </div>
        <a href="${mapsLinks.gpsUrl}" target="_blank" rel="noopener noreferrer" class="block p-2.5 rounded-xl surface-soft surface-soft-hover transition" title="Mở đúng tọa độ GPS trên Google Maps">
          <div class="flex items-center justify-between text-[10px] text-dim">
            <span class="flex items-center gap-1.5">${iconSvg('compass', 'w-3 h-3 text-purple-400')}<span>Tọa độ GPS</span></span>
            <span class="text-sky-400">↗</span>
          </div>
          <div class="tabular text-[11px] text-sub mt-0.5">${stop.lat.toFixed(4)}, ${stop.lng.toFixed(4)}</div>
        </a>
      </div>

      ${isItinerary ? `
        <div class="grid grid-cols-2 gap-2 pt-1">
          <button type="button" onclick="toggleCheckInStop('${stop.id}')" class="py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${
            state.checkedIds.has(stop.id)
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-400 hover:bg-emerald-500/30'
              : 'bg-sky-500/15 border-sky-400/35 text-sky-400 hover:bg-sky-500/25'
          }">
            ${state.checkedIds.has(stop.id) ? 'Đã check-in ✓' : 'Đánh dấu đã đến'}
          </button>
          <button type="button" onclick="toggleSkipStop('${stop.id}')" class="py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${
            isSkipped ? 'bg-amber-500/15 border-amber-500/35 text-amber-400 hover:bg-amber-500/25' : 'surface-soft text-sub hover:bg-red-500/15 hover:border-red-500/35 hover:text-red-400'
          }">
            ${isSkipped ? 'Khôi phục mốc' : 'Bỏ qua điểm'}
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

function setDrawerPhoto(stopId, idx) {
  if (state.selectedId !== stopId) state.selectedId = stopId;
  state.drawerPhotoIdx = idx;
  renderDrawer();
}

// ==========================================================================
// NAVIGATION, SIDEBAR & ROUTE CONTROLS
// ==========================================================================
function selectStop(id, panToStop = false) {
  const stop = ALL_SPOTS.find((s) => s.id === id);
  if (!stop) return;
  state.selectedId = id;
  state.drawerPhotoIdx = 0;

  if (id === 'cn-ride') {
    state.compareReturn = true;
    const chk = document.getElementById('chkCompareReturn');
    if (chk) chk.checked = true;
  }

  renderMap();
  renderSidebar();
  renderDrawer();

  if (panToStop) {
    if (id === 'cn-ride') {
      // Frame all 3 return routes (Đồng Văn -> TP. Hà Giang via QL4C / Du Già / Cao Bằng)
      const p = project(23.03, 105.24);
      const s = 1.25;
      animateCameraTo(SVG_W / 2 - p.x * s, SVG_H / 2 - p.y * s, s, 460);
    } else if (stop.lat >= 22.45) {
      focusOnLatLng(stop.lat, stop.lng, 2.2);
    }
  }
  if (window.innerWidth < 768) {
    toggleSidebar(false);
    toggleMobileTools(false);
    if (typeof journeyState !== 'undefined' && journeyState.scrubOpen) toggleTimeScrubber(false);
  }
}

function closeDrawer() {
  state.selectedId = null;
  renderDrawer();
  renderMap();
  renderSidebar();
}

function toggleSidebar(force) {
  state.sidebarOpen = typeof force === 'boolean' ? force : !state.sidebarOpen;
  const el = document.getElementById('itinerarySidebar');
  const bd = document.getElementById('sidebarBackdrop');
  if (state.sidebarOpen) {
    if (window.innerWidth < 768) {
      if (state.selectedId) closeDrawer();
      toggleMobileTools(false);
    }
    el.classList.remove('-translate-x-[120%]');
    if (bd && window.innerWidth < 768) bd.classList.remove('hidden');
  } else {
    el.classList.add('-translate-x-[120%]');
    if (bd) bd.classList.add('hidden');
  }
}

function setDay(day) {
  state.day = day;
  ['all', 'thu5', 'thu6', 'thu7', 'chunhat'].forEach((d) => {
    const btn = document.getElementById(`dayBtn_${d}`);
    btn.className = d === day
      ? 'py-1.5 rounded-lg text-[10px] font-semibold transition pill-active'
      : 'py-1.5 rounded-lg text-[10px] font-semibold transition pill-idle';
  });
  if (state.simRunning) stopSimulation();
  renderMap();
  renderSidebar();
}

function selectReturnOpt(optKey) {
  state.returnOpt = optKey;
  const styles = {
    opt1: { active: 'border-emerald-500/50 bg-emerald-500/10', idle: 'border-theme surface-soft hover:border-emerald-500/40' },
    opt2: { active: 'border-amber-500/50 bg-amber-500/10', idle: 'border-theme surface-soft hover:border-amber-500/40' },
    opt3: { active: 'border-purple-500/50 bg-purple-500/10', idle: 'border-theme surface-soft hover:border-purple-500/40' },
  };
  ['opt1', 'opt2', 'opt3'].forEach((k) => {
    const btn = document.getElementById(`retBtnOpt${k.slice(-1)}`);
    btn.className = `px-2 py-1.5 rounded-xl border text-left transition ${k === optKey ? styles[k].active : styles[k].idle}`;
  });
  renderMap();
  renderSidebar();
  if (state.selectedId === 'cn-ride') renderDrawer();
  showToast(`Đã chọn ${RETURN_OPTS[optKey].title}`);
}

function toggleCompareReturn(val) {
  state.compareReturn = val;
  renderMap();
}

function toggleShowOptional(val) {
  state.showOptional = val;
  renderMap();
}

function setDelay(mins) {
  state.delayMins = mins;
  const badge = document.getElementById('delayValueBadge');
  badge.textContent = `+${mins} phút`;
  badge.className = mins >= 60 ? 'tabular font-semibold text-red-400' : mins > 0 ? 'tabular font-semibold text-amber-400' : 'tabular font-semibold text-blue-400';
  renderSidebar();
  if (state.selectedId) renderDrawer();
}

function applySmartSkip() {
  const candidates = STOPS.filter((s) => s.lowPriority && (state.day === 'all' || s.day === state.day));
  let count = 0;
  candidates.forEach((c) => {
    if (!state.skippedIds.has(c.id)) {
      state.skippedIds.add(c.id);
      count += 1;
    }
  });
  renderMap();
  renderSidebar();
  if (state.selectedId) renderDrawer();
  showToast(count > 0 ? `Đã gợi ý bỏ ${count} điểm phụ để kịp về trước trời tối` : 'Các điểm phụ đã được bỏ hết');
}

function toggleSkipStop(id) {
  if (state.skippedIds.has(id)) state.skippedIds.delete(id);
  else state.skippedIds.add(id);
  renderMap();
  renderSidebar();
  renderDrawer();
}

function resetSkips() {
  state.skippedIds.clear();
  renderMap();
  renderSidebar();
  if (state.selectedId) renderDrawer();
  showToast('Đã khôi phục tất cả điểm dừng');
}

function switchMainTab(tab) {
  state.tab = tab;
  toggleMusicPopover(false);
  toggleMobileTools(false);
  if (tab !== 'map' && state.simRunning) stopSimulation();
  if (tab !== 'map' && typeof toggleTimeScrubber === 'function' && journeyState.scrubOpen) toggleTimeScrubber(false);
  if (tab !== 'map' && typeof toggleMeasurePanel === 'function' && journeyState.measureOpen) toggleMeasurePanel(false);
  ['map', 'gear', 'split', 'guide'].forEach((t) => {
    const v = document.getElementById(`view${t.charAt(0).toUpperCase() + t.slice(1)}`);
    const b = document.getElementById(`tabBtn${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (!v || !b) return;
    if (t === tab) {
      v.classList.remove('hidden');
      v.classList.remove('view-enter');
      void v.offsetWidth;
      v.classList.add('view-enter');
      b.className = 'px-2 sm:px-3 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-semibold transition flex items-center gap-1 sm:gap-1.5 pill-active';
    } else {
      v.classList.add('hidden');
      b.className = 'px-2 sm:px-3 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-semibold transition flex items-center gap-1 sm:gap-1.5 pill-idle';
    }
  });
  if (tab === 'gear') renderChecklist();
  if (tab === 'split') renderSplit();
  if (tab !== 'map') window.scrollTo({ top: 0, behavior: 'instant' });
}

// ==========================================================================
// PACKING CHECKLIST
// ==========================================================================
function setChkFilter(f) {
  state.chkFilter = f;
  document.getElementById('chkFilterAll').className = f === 'all'
    ? 'px-3.5 py-2 rounded-xl text-xs font-semibold pill-active'
    : 'px-3.5 py-2 rounded-xl text-xs font-semibold surface-soft pill-idle';
  document.getElementById('chkFilterTodo').className = f === 'todo'
    ? 'px-3.5 py-2 rounded-xl text-xs font-semibold pill-active'
    : 'px-3.5 py-2 rounded-xl text-xs font-semibold surface-soft pill-idle';
  renderChecklist();
}

function toggleGearItem(id) {
  const item = state.checklist.find((x) => x.id === id);
  if (!item) return;
  item.done = !item.done;
  saveStorage(STORAGE_KEY_CHK, state.checklist);
  renderChecklist();
}

function deleteGearItem(id) {
  state.checklist = state.checklist.filter((x) => x.id !== id);
  saveStorage(STORAGE_KEY_CHK, state.checklist);
  renderChecklist();
}

function addCustomGear(e) {
  e.preventDefault();
  const input = document.getElementById('newGearName');
  const cat = document.getElementById('newGearCat').value;
  const text = input.value.trim();
  if (!text) return;
  state.checklist.push({ id: `c_${Date.now()}`, cat, text, done: false });
  input.value = '';
  saveStorage(STORAGE_KEY_CHK, state.checklist);
  renderChecklist();
  showToast('Đã thêm món đồ vào checklist');
}

function renderChecklist() {
  const total = state.checklist.length;
  const done = state.checklist.filter((x) => x.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('chkProgressText').textContent = `${done} / ${total} (${pct}%)`;
  document.getElementById('chkProgressBar').style.width = `${pct}%`;

  const grid = document.getElementById('chkBentoGrid');
  grid.innerHTML = CHK_GROUPS.map((g) => {
    const items = state.checklist.filter((x) => x.cat === g.id && (state.chkFilter === 'all' || !x.done));
    const allInCat = state.checklist.filter((x) => x.cat === g.id);
    const doneInCat = allInCat.filter((x) => x.done).length;
    return `
      <div class="surface-card rounded-2xl p-4 flex flex-col">
        <div class="flex items-center justify-between pb-2 mb-2">
          <div class="flex items-center gap-2">
            <span class="w-7 h-7 rounded-xl bg-sky-500/12 border border-sky-500/25 flex items-center justify-center text-sky-400">${iconSvg(g.id, 'w-3.5 h-3.5')}</span>
            <h3 class="text-xs font-extrabold text-main">${g.title}</h3>
          </div>
          <span class="tabular text-[11px] font-bold ${doneInCat === allInCat.length && allInCat.length > 0 ? 'text-emerald-400' : 'text-dim'}">${doneInCat}/${allInCat.length}</span>
        </div>
        <div class="w-full h-1 rounded-full surface-soft overflow-hidden mb-3">
          <div class="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300" style="width:${allInCat.length ? Math.round((doneInCat / allInCat.length) * 100) : 0}%"></div>
        </div>
        <div class="space-y-2 flex-1">
          ${items.length === 0 ? `<div class="text-[11px] text-dim italic py-2">Đã chuẩn bị xong nhóm này!</div>` : items.map((item) => `
            <div class="group flex items-start justify-between gap-2 p-1.5 rounded-lg hover:bg-blue-500/[0.06] transition">
              <label class="flex items-start gap-2.5 cursor-pointer flex-1 select-none">
                <input type="checkbox" ${item.done ? 'checked' : ''} onchange="toggleGearItem('${item.id}')" class="mt-0.5 rounded border-theme bg-transparent text-blue-500" />
                <span class="text-xs leading-snug ${item.done ? 'line-through text-dim' : 'text-main'}">${escapeHtml(item.text)}</span>
              </label>
              <button type="button" onclick="deleteGearItem('${item.id}')" class="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 text-dim hover:text-red-500 text-xs px-1" title="Xóa">×</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
}

// ==========================================================================
// EXPENSE SPLITTER MATRIX
// ==========================================================================
function addMember(e) {
  e.preventDefault();
  const input = document.getElementById('memberNameInput');
  const name = input.value.trim();
  if (!name) return;
  const id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  state.split.members.push({ id, name });
  state.split.expenses.forEach((exp) => {
    if (!exp.participants.includes(id)) exp.participants.push(id);
  });
  input.value = '';
  saveStorage(STORAGE_KEY_SPLIT, state.split);
  renderSplit();
}

function removeMember(id) {
  state.split.members = state.split.members.filter((m) => m.id !== id);
  state.split.expenses.forEach((exp) => {
    exp.participants = exp.participants.filter((pid) => pid !== id);
    if (exp.payerId === id) exp.payerId = '';
  });
  saveStorage(STORAGE_KEY_SPLIT, state.split);
  renderSplit();
}

function addExpense(e) {
  e.preventDefault();
  const titleEl = document.getElementById('expTitleInput');
  const amtEl = document.getElementById('expAmountInput');
  const payerEl = document.getElementById('expPayerSelect');
  const title = titleEl.value.trim();
  const amount = Math.max(0, Number(amtEl.value) || 0);
  if (!title) {
    showToast('Hãy nhập tên hạng mục chi tiêu');
    return;
  }
  state.split.expenses.push({
    id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    amount,
    payerId: payerEl.value || '',
    participants: state.split.members.map((m) => m.id),
  });
  titleEl.value = '';
  amtEl.value = '';
  saveStorage(STORAGE_KEY_SPLIT, state.split);
  renderSplit();
}

function removeExpense(id) {
  state.split.expenses = state.split.expenses.filter((x) => x.id !== id);
  saveStorage(STORAGE_KEY_SPLIT, state.split);
  renderSplit();
}

function updateExpenseAmount(id, val) {
  const exp = state.split.expenses.find((x) => x.id === id);
  if (!exp) return;
  exp.amount = Math.max(0, Number(val) || 0);
  saveStorage(STORAGE_KEY_SPLIT, state.split);
  renderSplit();
}

function updateExpensePayer(id, payerId) {
  const exp = state.split.expenses.find((x) => x.id === id);
  if (!exp) return;
  exp.payerId = payerId;
  saveStorage(STORAGE_KEY_SPLIT, state.split);
  renderSplit();
}

function toggleParticipant(expId, memberId) {
  const exp = state.split.expenses.find((x) => x.id === expId);
  if (!exp) return;
  if (exp.participants.includes(memberId)) {
    exp.participants = exp.participants.filter((p) => p !== memberId);
  } else {
    exp.participants.push(memberId);
  }
  saveStorage(STORAGE_KEY_SPLIT, state.split);
  renderSplit();
}

function requestClearSplit() {
  const btn = document.getElementById('btnClearSplit');
  if (!state.clearSplitArmed) {
    state.clearSplitArmed = true;
    btn.textContent = 'Bấm lại để xác nhận xóa';
    setTimeout(() => {
      state.clearSplitArmed = false;
      if (btn) btn.textContent = 'Xóa bảng';
    }, 3500);
    return;
  }
  state.clearSplitArmed = false;
  btn.textContent = 'Xóa bảng';
  state.split = { members: [], expenses: [] };
  saveStorage(STORAGE_KEY_SPLIT, state.split);
  renderSplit();
  showToast('Đã xóa sạch bảng chia tiền');
}

function computeSettlement() {
  const { members, expenses } = state.split;
  const stats = {};
  members.forEach((m) => {
    stats[m.id] = { id: m.id, name: m.name, paid: 0, share: 0, net: 0 };
  });

  let grandTotal = 0;
  expenses.forEach((exp) => {
    grandTotal += exp.amount;
    if (exp.payerId && stats[exp.payerId]) stats[exp.payerId].paid += exp.amount;
    const validParts = exp.participants.filter((pid) => stats[pid]);
    if (validParts.length > 0) {
      const each = exp.amount / validParts.length;
      validParts.forEach((pid) => { stats[pid].share += each; });
    }
  });

  const debtors = [];
  const creditors = [];
  Object.values(stats).forEach((s) => {
    s.net = s.paid - s.share;
    if (s.net < -1) debtors.push({ name: s.name, amt: -s.net });
    else if (s.net > 1) creditors.push({ name: s.name, amt: s.net });
  });

  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);

  const transfers = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    if (pay > 1) transfers.push({ from: debtors[i].name, to: creditors[j].name, amount: pay });
    debtors[i].amt -= pay;
    creditors[j].amt -= pay;
    if (debtors[i].amt <= 1) i++;
    if (creditors[j].amt <= 1) j++;
  }

  return { grandTotal, stats, transfers };
}

function renderSplit() {
  const { members, expenses } = state.split;
  const { grandTotal, stats, transfers } = computeSettlement();

  document.getElementById('kpiTotal').textContent = fmtVnd(grandTotal);
  document.getElementById('kpiAvg').textContent = fmtVnd(members.length ? grandTotal / members.length : 0);
  document.getElementById('kpiMembers').textContent = String(members.length);
  document.getElementById('kpiTransfers').textContent = String(transfers.length);

  const payerSel = document.getElementById('expPayerSelect');
  const prevVal = payerSel.value;
  payerSel.innerHTML = `<option value="">Ai trả?</option>` + members.map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('');
  if (members.some((m) => m.id === prevVal)) payerSel.value = prevVal;

  const chipBox = document.getElementById('membersChipList');
  if (members.length === 0) {
    chipBox.innerHTML = `<span class="text-xs text-dim italic">Chưa có thành viên nào — nhập tên ở trên để bắt đầu.</span>`;
  } else {
    chipBox.innerHTML = members.map((m) => `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg surface-soft text-xs font-semibold text-main">
        <span>${escapeHtml(m.name)}</span>
        <button type="button" onclick="removeMember('${m.id}')" class="text-dim hover:text-red-500">×</button>
      </span>
    `).join('');
  }

  const wrap = document.getElementById('splitMatrixWrap');
  if (members.length === 0 && expenses.length === 0) {
    wrap.innerHTML = `<div class="p-8 text-center text-xs text-dim">Bảng đang trống. Thêm tên các anh em ở mục 1 và thêm các hạng mục chi tiêu ở mục 2.</div>`;
  } else {
    wrap.innerHTML = `
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="border-b border-theme surface-soft text-sub">
            <th class="py-2.5 px-3 font-semibold min-w-[130px]">Thành viên</th>
            <th class="py-2.5 px-3 font-semibold text-right min-w-[110px]">Phải trả</th>
            ${expenses.map((exp) => `
              <th class="py-2.5 px-3 font-semibold min-w-[145px] border-l border-theme">
                <div class="flex items-center justify-between gap-1 text-main">
                  <span class="truncate">${escapeHtml(exp.title)}</span>
                  <button type="button" onclick="removeExpense('${exp.id}')" class="text-dim hover:text-red-500 shrink-0" title="Xóa khoản">×</button>
                </div>
                <input type="number" min="0" step="1000" value="${exp.amount}" onchange="updateExpenseAmount('${exp.id}', this.value)" class="mt-1 w-full surface-input rounded-md px-1.5 py-0.5 tabular text-[11px] text-emerald-500 font-semibold" />
                <select onchange="updateExpensePayer('${exp.id}', this.value)" class="mt-1 w-full surface-input rounded-md px-1 py-0.5 text-[10px] text-sub">
                  <option value="">-- Người trả --</option>
                  ${members.map((m) => `<option value="${m.id}" ${exp.payerId === m.id ? 'selected' : ''}>${escapeHtml(m.name)} trả</option>`).join('')}
                </select>
              </th>
            `).join('')}
          </tr>
          <tr class="border-b border-theme bg-blue-500/[0.06] text-[11px]">
            <td class="py-2 px-3 font-semibold text-blue-500">Chia đều / người</td>
            <td class="py-2 px-3 text-right tabular font-bold text-main">${fmtVnd(grandTotal)}</td>
            ${expenses.map((exp) => {
              const cnt = exp.participants.filter((pid) => members.some((m) => m.id === pid)).length;
              const each = cnt > 0 ? exp.amount / cnt : 0;
              return `<td class="py-2 px-3 text-center tabular text-blue-500 font-semibold border-l border-theme">${fmtVnd(each)} <span class="text-dim">(${cnt})</span></td>`;
            }).join('')}
          </tr>
        </thead>
        <tbody>
          ${members.map((m) => `
            <tr class="border-b border-theme hover:bg-blue-500/[0.04]">
              <td class="py-2.5 px-3 font-semibold text-main">${escapeHtml(m.name)}</td>
              <td class="py-2.5 px-3 text-right tabular font-bold text-amber-500">${fmtVnd(stats[m.id]?.share || 0)}</td>
              ${expenses.map((exp) => {
                const checked = exp.participants.includes(m.id);
                return `
                  <td class="py-2.5 px-3 text-center border-l border-theme">
                    <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleParticipant('${exp.id}', '${m.id}')" class="w-4 h-4 rounded border-theme bg-transparent cursor-pointer" />
                  </td>
                `;
              }).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  const sumBox = document.getElementById('memberSummaryList');
  if (members.length === 0) {
    sumBox.innerHTML = `<div class="text-xs text-dim italic">Chưa có dữ liệu.</div>`;
  } else {
    sumBox.innerHTML = members.map((m) => {
      const s = stats[m.id];
      const netCls = s.net > 1 ? 'text-emerald-500' : s.net < -1 ? 'text-red-500' : 'text-sub';
      const netText = s.net > 1 ? `Nhận lại +${fmtVnd(s.net)}` : s.net < -1 ? `Cần đóng ${fmtVnd(-s.net)}` : 'Đã cân bằng';
      return `
        <div class="flex items-center justify-between p-2.5 rounded-xl surface-soft text-xs">
          <div>
            <div class="font-semibold text-main">${escapeHtml(m.name)}</div>
            <div class="text-[11px] text-dim">Đã ứng: <span class="tabular text-sub font-medium">${fmtVnd(s.paid)}</span> · Phần mình: <span class="tabular text-sub font-medium">${fmtVnd(s.share)}</span></div>
          </div>
          <div class="tabular font-bold ${netCls}">${netText}</div>
        </div>
      `;
    }).join('');
  }

  const trBox = document.getElementById('settlementTransfersList');
  if (transfers.length === 0) {
    trBox.innerHTML = `<div class="text-xs text-dim italic">Chưa có lượt chuyển khoản nào (hãy chọn "Ai trả" cho từng khoản chi).</div>`;
  } else {
    trBox.innerHTML = transfers.map((t) => `
      <div class="flex items-center justify-between p-2.5 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/25 text-xs">
        <div class="flex items-center gap-2">
          <span class="font-semibold text-main">${escapeHtml(t.from)}</span>
          <span class="text-emerald-500 font-bold">→</span>
          <span class="font-semibold text-main">${escapeHtml(t.to)}</span>
        </div>
        <span class="tabular font-bold text-emerald-500">${fmtVnd(t.amount)}</span>
      </div>
    `).join('');
  }
}

function exportSplitCsv() {
  const { members, expenses } = state.split;
  const { stats } = computeSettlement();
  if (members.length === 0 && expenses.length === 0) {
    showToast('Bảng chia tiền đang trống');
    return;
  }
  const header = ['Thanh vien', 'Tong phai tra', ...expenses.map((e) => e.title)];
  const rows = [
    header,
    ['Tong tien', '', ...expenses.map((e) => e.amount)],
    ...members.map((m) => [
      m.name,
      Math.round(stats[m.id]?.share || 0),
      ...expenses.map((e) => {
        if (!e.participants.includes(m.id)) return 0;
        const cnt = e.participants.filter((pid) => members.some((x) => x.id === pid)).length;
        return cnt ? Math.round(e.amount / cnt) : 0;
      }),
    ]),
  ];
  const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'chia-tien-ha-giang-3n2d.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Đã xuất file CSV chia tiền');
}

// ==========================================================================
// BOOTSTRAP
// ==========================================================================
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeLightbox();
    toggleMusicPopover(false);
    toggleMobileTools(false);
    if (typeof toggleMeasurePanel === 'function') toggleMeasurePanel(false);
    if (typeof toggleTimeScrubber === 'function') toggleTimeScrubber(false);
  } else if (albumState.open && albumState.mode === 'detail' && e.key === 'ArrowRight') {
    stepLightbox(1);
  } else if (albumState.open && albumState.mode === 'detail' && e.key === 'ArrowLeft') {
    stepLightbox(-1);
  } else if (albumState.open && (e.key === 'g' || e.key === 'G')) {
    setAlbumMode(albumState.mode === 'grid' ? 'detail' : 'grid');
  }
});

window.addEventListener('resize', () => {
  const bd = document.getElementById('sidebarBackdrop');
  if (bd && window.innerWidth >= 768) bd.classList.add('hidden');
});

window.addEventListener('DOMContentLoaded', () => {
  if (!state.sidebarOpen) {
    document.getElementById('itinerarySidebar').classList.add('-translate-x-[120%]');
  }
  initMapInteractions();
  initMusicPlayer();
  updateMapStyleButtons();
  applyTheme();
  renderSidebar();
  if (typeof updateTripProgressUI === 'function') updateTripProgressUI();
  renderChecklist();
  renderSplit();
});
