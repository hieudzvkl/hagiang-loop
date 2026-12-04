// ==========================================================================
// 6. JOURNEY TOOLS: GPS, SEGMENT MEASURER, CHECK-IN, TIME SCRUBBER & HAZARDS
// ==========================================================================
const STORAGE_KEY_CHECKED = 'hg_3n2d_checked_v1';

const journeyState = {
  // 1. Live GPS
  gpsActive: false,
  gpsWatchId: null,
  gpsLat: null,
  gpsLng: null,
  gpsAcc: null,
  // 2. Segment Measure (A -> B)
  measureOpen: false,
  measureA: 't6-km0',
  measureB: 't6-lolo',
  // 3. Time Scrubber
  scrubOpen: false,
  scrubDay: 'thu6',
  scrubMins: 9 * 60, // 09:00
  scrubPlaying: false,
  scrubTimer: null,
};

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ==========================================================================
// FEATURE 1: LIVE GPS LOCATION ON LOOP MAP
// ==========================================================================
function toggleGpsTracking() {
  if (journeyState.gpsActive) {
    stopGpsTracking();
    return;
  }
  if (!navigator.geolocation) {
    showToast('Trình duyệt không hỗ trợ định vị GPS');
    return;
  }
  journeyState.gpsActive = true;
  updateGpsButtonUI();
  showToast('Đang tìm vị trí GPS...');

  journeyState.gpsWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      journeyState.gpsLat = pos.coords.latitude;
      journeyState.gpsLng = pos.coords.longitude;
      journeyState.gpsAcc = pos.coords.accuracy;
      renderGpsLayer();
      updateGpsStatusBanner();
    },
    (err) => {
      stopGpsTracking();
      if (err.code === 1) showToast('Bạn chưa cấp quyền vị trí GPS');
      else showToast('Không lấy được tín hiệu GPS');
    },
    { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
  );
}

function stopGpsTracking() {
  journeyState.gpsActive = false;
  if (journeyState.gpsWatchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(journeyState.gpsWatchId);
    journeyState.gpsWatchId = null;
  }
  journeyState.gpsLat = null;
  journeyState.gpsLng = null;
  const lyr = document.getElementById('layerGps');
  if (lyr) lyr.innerHTML = '';
  const pill = document.getElementById('gpsStatusPill');
  if (pill) pill.classList.add('hidden');
  updateGpsButtonUI();
}

function updateGpsButtonUI() {
  const activeCls = 'px-2 py-1 rounded-lg font-semibold text-left transition bg-sky-500/20 text-sky-400 border border-sky-400/35';
  const idleCls = 'px-2 py-1 rounded-lg font-semibold text-left transition surface-soft text-dim hover:text-main';
  const btn = document.getElementById('btnGpsTool');
  if (btn) btn.className = journeyState.gpsActive ? activeCls : idleCls;
  const mob = document.getElementById('mobBtnGps');
  if (mob) {
    mob.className = journeyState.gpsActive
      ? 'glass-panel rounded-2xl px-2.5 py-2.5 text-xs font-bold text-sky-400 border-sky-400/40 active:scale-95 transition'
      : 'glass-panel rounded-2xl px-2.5 py-2.5 text-xs font-bold text-sub active:scale-95 transition';
  }
}

function isGpsInsideLoop() {
  if (journeyState.gpsLat === null) return false;
  const b = BOUNDS.loop;
  return (
    journeyState.gpsLat >= b.minLat &&
    journeyState.gpsLat <= b.maxLat &&
    journeyState.gpsLng >= b.minLng &&
    journeyState.gpsLng <= b.maxLng
  );
}

function panToGps() {
  if (!journeyState.gpsActive || journeyState.gpsLat === null) return;
  if (isGpsInsideLoop()) {
    focusOnLatLng(journeyState.gpsLat, journeyState.gpsLng, 3.0);
  } else {
    focusOnLatLng(22.8235, 104.9835, 2.2);
    showToast('Vị trí hiện tại ngoài vùng Loop — đã đưa về TP. Hà Giang');
  }
}

function updateGpsStatusBanner() {
  const pill = document.getElementById('gpsStatusPill');
  const txt = document.getElementById('gpsStatusText');
  if (!pill || !txt || journeyState.gpsLat === null) return;

  const loopStops = STOPS.filter((s) => !s.optional && s.lat >= 22.45);
  const nextStop =
    loopStops.find((s) => !state.checkedIds.has(s.id) && !state.skippedIds.has(s.id)) || loopStops[0];
  const distKm = haversineKm(journeyState.gpsLat, journeyState.gpsLng, nextStop.lat, nextStop.lng);
  const shortName = nextStop.title.split('—')[0].split('(')[0].trim();

  if (isGpsInsideLoop()) {
    txt.textContent = `GPS · Cách ${shortName} ~${distKm.toFixed(1)} km`;
  } else {
    const toHG = haversineKm(journeyState.gpsLat, journeyState.gpsLng, 22.8235, 104.9835);
    txt.textContent = `GPS ngoài Loop · Cách TP. Hà Giang ~${Math.round(toHG)} km`;
  }
  pill.classList.remove('hidden');
}

function renderGpsLayer() {
  const lyr = document.getElementById('layerGps');
  if (!lyr) return;
  lyr.innerHTML = '';
  if (!journeyState.gpsActive || !isGpsInsideLoop()) return;

  const p = project(journeyState.gpsLat, journeyState.gpsLng);
  const inv = (1 / Math.pow(state.cam.scale, 0.98)).toFixed(4);
  const g = svgEl('g', {
    class: 'zoom-keep',
    'data-x': p.x.toFixed(1),
    'data-y': p.y.toFixed(1),
    transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${inv})`,
  });
  g.appendChild(svgEl('circle', { r: 16, fill: '#38bdf8', opacity: 0.22, class: 'marker-pulse' }));
  g.appendChild(svgEl('circle', { r: 9.5, fill: '#38bdf8', opacity: 0.28 }));
  g.appendChild(svgEl('circle', { r: 5.5, fill: '#0284c7', stroke: '#ffffff', 'stroke-width': 2.2 }));
  lyr.appendChild(g);
  if (typeof refreshZoomKeepCache === 'function') refreshZoomKeepCache();
}

// ==========================================================================
// FEATURE 2: QUICK SEGMENT MEASURER (A -> B)
// ==========================================================================
function getMeasurableStops() {
  return STOPS.filter((s) => s.lat >= 22.45);
}

function populateMeasureSelects() {
  const selA = document.getElementById('measureSelA');
  const selB = document.getElementById('measureSelB');
  if (!selA || !selB) return;
  const stops = getMeasurableStops();
  const optsHtml = stops
    .map((s) => `<option value="${s.id}">${DAY_LABELS[s.day]} · ${escapeHtml(s.title.split('—')[0].trim())}</option>`)
    .join('');
  selA.innerHTML = optsHtml;
  selB.innerHTML = optsHtml;
  selA.value = journeyState.measureA;
  selB.value = journeyState.measureB;
}

function toggleMeasurePanel(force) {
  journeyState.measureOpen = typeof force === 'boolean' ? force : !journeyState.measureOpen;
  const panel = document.getElementById('measurePanel');
  const btn = document.getElementById('btnMeasureTool');
  const activeCls = 'px-2 py-1 rounded-lg font-semibold text-left transition bg-amber-500/20 text-amber-400 border border-amber-400/35';
  const idleCls = 'px-2 py-1 rounded-lg font-semibold text-left transition surface-soft text-dim hover:text-main';

  if (btn) btn.className = journeyState.measureOpen ? activeCls : idleCls;
  if (panel) panel.classList.toggle('hidden-pop', !journeyState.measureOpen);

  if (journeyState.measureOpen) {
    if (journeyState.scrubOpen) toggleTimeScrubber(false);
    populateMeasureSelects();
    updateMeasureCalculation(true);
  } else {
    const lyr = document.getElementById('layerMeasure');
    if (lyr) lyr.innerHTML = '';
  }
}

function onMeasureSelectChange() {
  const selA = document.getElementById('measureSelA');
  const selB = document.getElementById('measureSelB');
  if (selA) journeyState.measureA = selA.value;
  if (selB) journeyState.measureB = selB.value;
  updateMeasureCalculation(true);
}

function swapMeasurePoints() {
  const tmp = journeyState.measureA;
  journeyState.measureA = journeyState.measureB;
  journeyState.measureB = tmp;
  populateMeasureSelects();
  updateMeasureCalculation(true);
}

function updateMeasureCalculation(shouldFrame = false) {
  const stops = getMeasurableStops();
  const idxA = stops.findIndex((s) => s.id === journeyState.measureA);
  const idxB = stops.findIndex((s) => s.id === journeyState.measureB);
  const resBox = document.getElementById('measureResultBox');
  if (idxA === -1 || idxB === -1 || !resBox) return;

  const stopA = stops[idxA];
  const stopB = stops[idxB];
  const lo = Math.min(idxA, idxB);
  const hi = Math.max(idxA, idxB);
  const segStops = stops.slice(lo, hi + 1);

  let totalKm = 0;
  let totalMins = 0;
  for (let i = lo + 1; i <= hi; i++) {
    if (!stops[i].optional) {
      totalKm += stops[i].km;
      totalMins += stops[i].mins;
    }
  }
  if (totalKm === 0 && stopA.id !== stopB.id) {
    const straight = haversineKm(stopA.lat, stopA.lng, stopB.lat, stopB.lng);
    totalKm = Math.max(1, Math.round(straight * 1.48));
    totalMins = Math.max(5, Math.round(totalKm * 2.1));
  }

  const dElev = stopB.elev - stopA.elev;
  const elevSign = dElev > 0 ? `+${dElev.toLocaleString()}m` : `${dElev.toLocaleString()}m`;
  const hh = Math.floor(totalMins / 60);
  const mm = totalMins % 60;
  const timeStr = hh > 0 ? `${hh}h${mm > 0 ? `${mm}p` : ''}` : `${mm}p`;

  // Find nearest fuel stations to the midpoint or along bounding box of A..B
  const minLat = Math.min(stopA.lat, stopB.lat) - 0.04;
  const maxLat = Math.max(stopA.lat, stopB.lat) + 0.04;
  const minLng = Math.min(stopA.lng, stopB.lng) - 0.04;
  const maxLng = Math.max(stopA.lng, stopB.lng) + 0.04;
  const fuels = MICRO_POIS.filter(
    (p) => p.icon === 'fuel' && p.lat >= minLat && p.lat <= maxLat && p.lng >= minLng && p.lng <= maxLng
  );
  const fuelNames = fuels.length
    ? fuels.slice(0, 3).map((f) => f.name.replace('Xăng ', '')).join(', ')
    : 'Không có trạm xăng giữa đoạn này';

  resBox.innerHTML = `
    <div class="grid grid-cols-3 gap-1.5 text-center">
      <div class="p-2 rounded-xl surface-soft">
        <div class="text-[9px] text-dim">Quãng đường</div>
        <div class="tabular text-xs font-bold text-amber-400 mt-0.5">${totalKm} km</div>
      </div>
      <div class="p-2 rounded-xl surface-soft">
        <div class="text-[9px] text-dim">Thời gian chạy</div>
        <div class="tabular text-xs font-bold text-main mt-0.5">~${timeStr}</div>
      </div>
      <div class="p-2 rounded-xl surface-soft">
        <div class="text-[9px] text-dim">Chênh độ cao</div>
        <div class="tabular text-xs font-bold ${dElev >= 0 ? 'text-emerald-400' : 'text-sky-400'} mt-0.5">${elevSign}</div>
      </div>
    </div>
    <div class="text-[10.5px] text-sub pt-1.5 flex items-start gap-1.5">
      <span class="text-sky-400 shrink-0 mt-0.5">${iconSvg('fuel', 'w-3.5 h-3.5')}</span>
      <span><strong class="text-main">Trạm xăng dọc chặng:</strong> ${escapeHtml(fuelNames)}</span>
    </div>
  `;

  renderMeasureLayer(segStops);

  if (shouldFrame && segStops.length >= 2) {
    const mid = segStops[Math.floor(segStops.length / 2)];
    const spanLat = Math.max(0.08, Math.abs(stopA.lat - stopB.lat));
    const spanLng = Math.max(0.08, Math.abs(stopA.lng - stopB.lng));
    const targetScale = Math.max(1.2, Math.min(3.5, 0.55 / Math.max(spanLat, spanLng)));
    const pm = project(mid.lat, mid.lng);
    animateCameraTo(SVG_W / 2 - pm.x * targetScale, SVG_H / 2 - pm.y * targetScale, targetScale, 440);
  }
}

function renderMeasureLayer(segStops) {
  const lyr = document.getElementById('layerMeasure');
  if (!lyr) return;
  lyr.innerHTML = '';
  if (!journeyState.measureOpen) return;

  if (!segStops) {
    const stops = getMeasurableStops();
    const a = stops.findIndex((s) => s.id === journeyState.measureA);
    const b = stops.findIndex((s) => s.id === journeyState.measureB);
    if (a === -1 || b === -1) return;
    segStops = stops.slice(Math.min(a, b), Math.max(a, b) + 1);
  }
  if (segStops.length < 2) return;

  const pts = segStops.map((s) => [s.lat, s.lng]);
  const d = smoothPathD(pts, 0.25);

  lyr.appendChild(
    svgEl('path', {
      d,
      fill: 'none',
      stroke: '#f59e0b',
      'stroke-width': 9,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: 0.28,
      'vector-effect': 'non-scaling-stroke',
    })
  );
  lyr.appendChild(
    svgEl('path', {
      d,
      fill: 'none',
      stroke: '#fbbf24',
      'stroke-width': 3.6,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'stroke-dasharray': '10 6',
      class: 'flow-active',
      'vector-effect': 'non-scaling-stroke',
    })
  );

  // Endpoint rings A & B
  [
    { stop: segStops[0], lbl: 'A' },
    { stop: segStops[segStops.length - 1], lbl: 'B' },
  ].forEach(({ stop, lbl }) => {
    const p = project(stop.lat, stop.lng);
    const inv = (1 / Math.pow(state.cam.scale, 0.98)).toFixed(4);
    const g = svgEl('g', {
      class: 'zoom-keep',
      'data-x': p.x.toFixed(1),
      'data-y': p.y.toFixed(1),
      transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${inv})`,
    });
    g.appendChild(svgEl('circle', { r: 12, fill: '#f59e0b', stroke: '#ffffff', 'stroke-width': 2 }));
    g.appendChild(
      svgEl(
        'text',
        { x: 0, y: 3.5, 'text-anchor': 'middle', fill: '#090d13', 'font-size': 10, 'font-weight': 800 },
        lbl
      )
    );
    lyr.appendChild(g);
  });
  if (typeof refreshZoomKeepCache === 'function') refreshZoomKeepCache();
}

// ==========================================================================
// FEATURE 3: TRIP PROGRESS / CHECK-IN ("ĐÁNH DẤU ĐÃ ĐI QUA")
// ==========================================================================
function toggleCheckInStop(id) {
  if (state.checkedIds.has(id)) {
    state.checkedIds.delete(id);
    showToast('Đã bỏ đánh dấu check-in');
  } else {
    state.checkedIds.add(id);
    state.skippedIds.delete(id);
    showToast('Đã check-in điểm dừng ✓');
  }
  saveStorage(STORAGE_KEY_CHECKED, Array.from(state.checkedIds));
  renderMap();
  renderSidebar();
  if (state.selectedId) renderDrawer();
  updateTripProgressUI();
  if (journeyState.gpsActive) updateGpsStatusBanner();
}

function resetCheckIns() {
  state.checkedIds.clear();
  saveStorage(STORAGE_KEY_CHECKED, []);
  renderMap();
  renderSidebar();
  if (state.selectedId) renderDrawer();
  updateTripProgressUI();
  showToast('Đã đặt lại tiến độ check-in');
}

function updateTripProgressUI() {
  const coreStops = STOPS.filter((s) => !s.optional);
  const doneCount = coreStops.filter((s) => state.checkedIds.has(s.id)).length;
  const pct = coreStops.length ? Math.round((doneCount / coreStops.length) * 100) : 0;

  const txt = document.getElementById('tripProgressText');
  const bar = document.getElementById('tripProgressBar');
  const rst = document.getElementById('btnResetCheckins');
  if (txt) txt.textContent = `${doneCount}/${coreStops.length} (${pct}%)`;
  if (bar) bar.style.width = `${pct}%`;
  if (rst) rst.classList.toggle('hidden', doneCount === 0);
}

// ==========================================================================
// FEATURE 4: TIME SCRUBBER (06:00 -> 18:30 WITH DAYLIGHT LIGHTING SHIFT)
// ==========================================================================
function toggleTimeScrubber(force) {
  journeyState.scrubOpen = typeof force === 'boolean' ? force : !journeyState.scrubOpen;
  const bar = document.getElementById('timeScrubberBar');
  const btn = document.getElementById('btnScrubTool');
  const activeCls = 'px-2 py-1 rounded-lg font-semibold text-left transition bg-sky-500/20 text-sky-400 border border-sky-400/35';
  const idleCls = 'px-2 py-1 rounded-lg font-semibold text-left transition surface-soft text-dim hover:text-main';

  if (btn) btn.className = journeyState.scrubOpen ? activeCls : idleCls;
  if (bar) bar.classList.toggle('hidden-pop', !journeyState.scrubOpen);

  if (journeyState.scrubOpen) {
    if (journeyState.measureOpen) toggleMeasurePanel(false);
    if (state.simRunning) stopSimulation();
    const activeDay = ['thu6', 'thu7', 'chunhat'].includes(state.day) ? state.day : journeyState.scrubDay;
    setScrubDay(activeDay);
  } else {
    stopScrubPlay();
    applyTimeLighting(null);
    const lyr = document.getElementById('layerSim');
    if (lyr) lyr.innerHTML = '';
  }
}

function setScrubDay(day) {
  journeyState.scrubDay = day;
  ['thu6', 'thu7', 'chunhat'].forEach((d) => {
    const b = document.getElementById(`scrubDay_${d}`);
    if (b) {
      b.className =
        d === day
          ? 'px-2 py-0.5 rounded-md text-[10px] font-bold pill-active'
          : 'px-2 py-0.5 rounded-md text-[10px] font-semibold pill-idle';
    }
  });
  setScrubMinutes(journeyState.scrubMins);
}

function setScrubMinutes(mins) {
  journeyState.scrubMins = Math.max(360, Math.min(1110, Number(mins))); // 06:00 -> 18:30
  const slider = document.getElementById('timeScrubSlider');
  if (slider) slider.value = String(journeyState.scrubMins);
  const badge = document.getElementById('timeScrubClock');
  if (badge) badge.textContent = fmtMinutes(journeyState.scrubMins);

  applyTimeLighting(journeyState.scrubMins);
  renderScrubMarker();
}

function toggleScrubPlay() {
  if (journeyState.scrubPlaying) {
    stopScrubPlay();
    return;
  }
  journeyState.scrubPlaying = true;
  const ico = document.getElementById('scrubPlayIcon');
  if (ico) ico.innerHTML = '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>';
  if (journeyState.scrubMins >= 1110) journeyState.scrubMins = 360;

  journeyState.scrubTimer = setInterval(() => {
    if (journeyState.scrubMins >= 1110) {
      stopScrubPlay();
      return;
    }
    setScrubMinutes(journeyState.scrubMins + 5);
  }, 160);
}

function stopScrubPlay() {
  journeyState.scrubPlaying = false;
  if (journeyState.scrubTimer) {
    clearInterval(journeyState.scrubTimer);
    journeyState.scrubTimer = null;
  }
  const ico = document.getElementById('scrubPlayIcon');
  if (ico) ico.innerHTML = '<polygon points="6 4 20 12 6 20 6 4"/>';
}

function applyTimeLighting(mins) {
  const ov = document.getElementById('mapLightingOverlay');
  const tag = document.getElementById('timeScrubPhase');
  if (!ov) return;
  if (mins === null) {
    ov.style.background = 'transparent';
    return;
  }
  if (mins < 440) {
    // 06:00 - 07:20: Dawn misty amber
    ov.style.background = 'linear-gradient(180deg, rgba(251,146,60,0.16) 0%, rgba(56,189,248,0.08) 100%)';
    if (tag) tag.textContent = 'Bình minh · Sương sớm';
  } else if (mins < 945) {
    // 07:20 - 15:45: Clear daylight
    ov.style.background = 'transparent';
    if (tag) tag.textContent = 'Ban ngày · Tầm nhìn tốt';
  } else if (mins < 1035) {
    // 15:45 - 17:15: Golden sunset
    ov.style.background = 'linear-gradient(180deg, rgba(245,158,11,0.18) 0%, rgba(234,88,12,0.12) 100%)';
    if (tag) tag.textContent = 'Hoàng hôn · Sắp tối';
  } else {
    // 17:15+: Night / Dusk
    ov.style.background = 'rgba(6, 12, 28, 0.42)';
    if (tag) tag.textContent = 'Sau 17:15 · Trời tối';
  }
}

function renderScrubMarker() {
  const lyr = document.getElementById('layerSim');
  const locEl = document.getElementById('timeScrubLocation');
  if (!lyr) return;
  lyr.innerHTML = '';
  if (!journeyState.scrubOpen) return;

  const dayStops = STOPS.filter(
    (s) => s.day === journeyState.scrubDay && !s.optional && s.lat >= 22.45 && parseStartMinutes(s.time) !== null
  ).map((s) => ({ stop: s, t: parseStartMinutes(s.time) + effDelay(s) }));

  if (dayStops.length === 0) return;

  const now = journeyState.scrubMins;
  let lat = dayStops[0].stop.lat;
  let lng = dayStops[0].stop.lng;
  let statusText = dayStops[0].stop.title.split('—')[0].trim();

  if (now <= dayStops[0].t) {
    statusText = `Chuẩn bị tại ${statusText}`;
  } else if (now >= dayStops[dayStops.length - 1].t) {
    const last = dayStops[dayStops.length - 1].stop;
    lat = last.lat;
    lng = last.lng;
    statusText = `Đã tới ${last.title.split('—')[0].trim()}`;
  } else {
    for (let i = 0; i < dayStops.length - 1; i++) {
      const a = dayStops[i];
      const b = dayStops[i + 1];
      if (now >= a.t && now <= b.t) {
        const ratio = b.t > a.t ? (now - a.t) / (b.t - a.t) : 0;
        // Follow the real selected Sunday return polyline (Opt 1 / Opt 2 / Opt 3) instead of a straight line!
        if (a.stop.id === 'cn-ride' && b.stop.id === 'cn-ali-return' && ROUTES[state.returnOpt]) {
          const rPts = ROUTES[state.returnOpt];
          const fIdx = ratio * (rPts.length - 1);
          const idx0 = Math.min(rPts.length - 2, Math.floor(fIdx));
          const localT = fIdx - idx0;
          lat = rPts[idx0][0] + (rPts[idx0 + 1][0] - rPts[idx0][0]) * localT;
          lng = rPts[idx0][1] + (rPts[idx0 + 1][1] - rPts[idx0][1]) * localT;
        } else {
          lat = a.stop.lat + (b.stop.lat - a.stop.lat) * ratio;
          lng = a.stop.lng + (b.stop.lng - a.stop.lng) * ratio;
        }
        statusText =
          ratio < 0.12
            ? a.stop.title.split('—')[0].trim()
            : `Đang chạy → ${b.stop.title.split('—')[0].trim()}`;
        break;
      }
    }
  }

  if (locEl) locEl.textContent = statusText;

  const p = project(lat, lng);
  const inv = (1 / Math.pow(state.cam.scale, 0.98)).toFixed(4);
  const isNight = now >= 1035;
  const ringCol = isNight ? '#f87171' : '#38bdf8';

  const g = svgEl('g', {
    class: 'zoom-keep',
    'data-x': p.x.toFixed(1),
    'data-y': p.y.toFixed(1),
    transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${inv})`,
  });
  g.appendChild(svgEl('circle', { r: 16, fill: ringCol, opacity: 0.22, class: 'marker-pulse' }));
  g.appendChild(svgEl('circle', { r: 10.5, fill: '#090d13', stroke: ringCol, 'stroke-width': 2 }));
  const ico = svgEl('svg', {
    x: -6,
    y: -6,
    width: 12,
    height: 12,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: '#ffffff',
    'stroke-width': 2.2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  });
  ico.innerHTML = ICONS.moto;
  g.appendChild(ico);
  lyr.appendChild(g);
  if (typeof refreshZoomKeepCache === 'function') refreshZoomKeepCache();
}

// ==========================================================================
// FEATURE 5: PASS HAZARD LAYER (HAIRPINS, FOG ZONES, MANDATORY FUEL)
// ==========================================================================
function renderHazardsLayer() {
  const lyr = document.getElementById('layerHazards');
  if (!lyr) return;
  lyr.innerHTML = '';
  if (!state.layers.hazards || typeof PASS_HAZARDS === 'undefined') return;

  const styles = {
    hairpin: { bg: '#dc2626', stroke: '#fecaca', glyph: '!' },
    fog: { bg: '#6366f1', stroke: '#c7d2fe', glyph: '☁' },
    fuel: { bg: '#0284c7', stroke: '#bae6fd', glyph: '⛽' },
  };

  PASS_HAZARDS.forEach((hz) => {
    const p = project(hz.lat, hz.lng);
    const st = styles[hz.kind] || styles.hairpin;
    const g = svgEl('g', {
      class: 'map-node zoom-keep',
      'data-x': p.x.toFixed(1),
      'data-y': p.y.toFixed(1),
    });

    if (hz.kind === 'hairpin') {
      g.appendChild(
        svgEl('polygon', {
          points: '0,-10 9.5,7.5 -9.5,7.5',
          fill: st.bg,
          stroke: '#ffffff',
          'stroke-width': 1.3,
          'stroke-linejoin': 'round',
        })
      );
      g.appendChild(
        svgEl('text', { x: 0, y: 4.5, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 9, 'font-weight': 900 }, '!')
      );
    } else if (hz.kind === 'fog') {
      g.appendChild(svgEl('circle', { r: 9.2, fill: st.bg, stroke: '#ffffff', 'stroke-width': 1.2, opacity: 0.94 }));
      g.appendChild(
        svgEl('path', {
          d: 'M-4.5,-1 H4.5 M-3.5,2 H3.5 M-2.5,-4 H2.5',
          stroke: '#ffffff',
          'stroke-width': 1.4,
          'stroke-linecap': 'round',
        })
      );
    } else {
      g.appendChild(svgEl('circle', { r: 9.4, fill: st.bg, stroke: '#ffffff', 'stroke-width': 1.3 }));
      const ico = svgEl('svg', {
        x: -5.2,
        y: -5.2,
        width: 10.4,
        height: 10.4,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: '#ffffff',
        'stroke-width': 2.1,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      });
      ico.innerHTML = ICONS.fuel;
      g.appendChild(ico);
    }

    g.addEventListener('pointerenter', (e) => showMapTip(e, hz.title, hz.detail));
    g.addEventListener('pointermove', moveMapTip);
    g.addEventListener('pointerleave', hideMapTip);
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      showToast(`${hz.title}: ${hz.detail}`);
    });
    lyr.appendChild(g);
  });
  if (typeof refreshZoomKeepCache === 'function') refreshZoomKeepCache();
}
