// ==========================================================================
// 2. PHOTO SET / ALBUM VIEWER MODULE (AUTO CENTER-CROP + GRID & DETAIL VIEW)
// ==========================================================================
const SUPPORTED_IMG_REGEX = /\.(jpe?g|png|webp|wep|jfif|gif|avif|bmp)$/i;

function getPhotoExtLabel(filename) {
  const m = String(filename || '').match(SUPPORTED_IMG_REGEX);
  if (!m) return 'IMG';
  const ext = m[1].toUpperCase();
  if (ext === 'JPEG' || ext === 'JFIF') return 'JPG';
  if (ext === 'WEP') return 'WEBP';
  return ext;
}

function getPhotoDisplayName(filename) {
  let clean = String(filename || 'Ảnh địa điểm');
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // keep as-is
  }
  return clean.replace(SUPPORTED_IMG_REGEX, '').replace(/[_-]+/g, ' ').trim() || 'Ảnh địa điểm';
}

function getStopPhotos(stopId) {
  const localCfg =
    window.LOCAL_STOP_IMAGES && Array.isArray(window.LOCAL_STOP_IMAGES[stopId])
      ? window.LOCAL_STOP_IMAGES[stopId]
      : [];

  return localCfg
    .filter((u) => typeof u === 'string' && u.trim().length > 0)
    .map((u) => {
      const rawFile = u.split('/').pop() || '';
      let decodedFile = rawFile;
      try {
        decodedFile = decodeURIComponent(rawFile);
      } catch {
        // ignore
      }
      return {
        url: u,
        fileName: decodedFile,
        name: getPhotoDisplayName(decodedFile),
        ext: getPhotoExtLabel(decodedFile),
        source: 'local',
      };
    });
}

function hasStopPhotos(stopId) {
  return getStopPhotos(stopId).length > 0;
}

// ==========================================================================
// PHOTO ALBUM / LIGHTBOX STATE (GRID MODE + FULL DETAIL MODE + SWIPE + ZOOM)
// ==========================================================================
let albumState = {
  open: false,
  stopId: null,
  idx: 0,
  mode: 'detail', // 'grid' | 'detail'
  zoomed: false,
  touchStartX: null,
};

function openPhotoAlbum(stopId, idx = 0, mode = 'grid') {
  const stop = ALL_SPOTS.find((s) => s.id === stopId);
  if (!stop) return;
  const photos = getStopPhotos(stopId);
  if (!photos.length) {
    showToast('Chưa có ảnh cho địa điểm này');
    return;
  }
  albumState = {
    open: true,
    stopId,
    idx: Math.max(0, Math.min(idx, photos.length - 1)),
    mode: mode === 'detail' ? 'detail' : 'grid',
    zoomed: false,
    touchStartX: null,
  };
  renderPhotoAlbum();
}

// Keep backwards-compatible alias
function openLightbox(stopId, idx = 0) {
  openPhotoAlbum(stopId, idx, 'detail');
}

function setAlbumMode(mode) {
  if (!albumState.open) return;
  albumState.mode = mode === 'grid' ? 'grid' : 'detail';
  albumState.zoomed = false;
  renderPhotoAlbum();
}

function selectAlbumPhoto(idx, switchToDetail = true) {
  const photos = getStopPhotos(albumState.stopId);
  if (!photos.length) return;
  albumState.idx = Math.max(0, Math.min(idx, photos.length - 1));
  if (switchToDetail) albumState.mode = 'detail';
  albumState.zoomed = false;
  renderPhotoAlbum();
}

function stepLightbox(delta) {
  if (!albumState.open || !albumState.stopId) return;
  const photos = getStopPhotos(albumState.stopId);
  if (photos.length <= 1) return;
  albumState.idx = (albumState.idx + delta + photos.length) % photos.length;
  albumState.zoomed = false;
  renderPhotoAlbum();
}

function toggleAlbumZoom() {
  if (!albumState.open || albumState.mode !== 'detail') return;
  albumState.zoomed = !albumState.zoomed;
  const img = document.getElementById('lightboxImg');
  const btn = document.getElementById('albumZoomBtn');
  if (img) {
    img.classList.toggle('album-img-zoomed', albumState.zoomed);
  }
  if (btn) {
    btn.textContent = albumState.zoomed ? 'Thu gọn 1×' : 'Phóng to 2×';
  }
}

function onAlbumImageLoad(imgEl) {
  const dimEl = document.getElementById('albumPhotoDims');
  if (!dimEl || !imgEl) return;
  if (imgEl.naturalWidth && imgEl.naturalHeight) {
    dimEl.textContent = `${imgEl.naturalWidth} × ${imgEl.naturalHeight} px`;
    dimEl.classList.remove('hidden');
  } else {
    dimEl.classList.add('hidden');
  }
}

function onAlbumTouchStart(e) {
  if (e.touches && e.touches.length === 1) {
    albumState.touchStartX = e.touches[0].clientX;
  }
}

function onAlbumTouchEnd(e) {
  if (albumState.touchStartX === null || !e.changedTouches || !e.changedTouches.length) return;
  const dx = e.changedTouches[0].clientX - albumState.touchStartX;
  albumState.touchStartX = null;
  if (Math.abs(dx) > 45 && albumState.mode === 'detail') {
    stepLightbox(dx < 0 ? 1 : -1);
  }
}

function renderPhotoAlbum() {
  const modal = document.getElementById('lightboxModal');
  const stop = ALL_SPOTS.find((s) => s.id === albumState.stopId);
  const photos = getStopPhotos(albumState.stopId);
  if (!modal || !stop || !photos.length) return;

  const titleEl = document.getElementById('albumModalTitle');
  const subEl = document.getElementById('albumModalSub');
  const btnGrid = document.getElementById('albumModeGridBtn');
  const btnDetail = document.getElementById('albumModeDetailBtn');
  const gridView = document.getElementById('albumGridView');
  const detailView = document.getElementById('albumDetailView');

  if (titleEl) titleEl.textContent = stop.title;
  if (subEl) subEl.textContent = `${DAY_LABELS[stop.day] || ''} · ${photos.length} ảnh`;

  const isGrid = albumState.mode === 'grid';
  if (btnGrid) {
    btnGrid.className = isGrid
      ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-950 transition'
      : 'px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-300 hover:text-white transition';
  }
  if (btnDetail) {
    btnDetail.className = !isGrid
      ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-950 transition'
      : 'px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-300 hover:text-white transition';
  }

  if (isGrid) {
    if (gridView) {
      gridView.classList.remove('hidden');
      gridView.innerHTML = photos
        .map(
          (p, i) => `
          <button type="button" onclick="selectAlbumPhoto(${i}, true)" class="group relative rounded-2xl overflow-hidden bg-white/5 border ${
            i === albumState.idx ? 'border-sky-400 ring-1 ring-sky-400' : 'border-white/10 hover:border-white/30'
          } text-left transition">
            <div class="aspect-[4/3] w-full overflow-hidden bg-slate-900">
              <img src="${p.url}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="handleImgError(this, '${stop.id}')" class="w-full h-full photo-crop-center group-hover:scale-105 transition-transform duration-300" />
            </div>
            <div class="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-black/65 border border-white/15 tabular text-[10px] font-bold text-white">#${i + 1}</div>
            <div class="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/65 border border-white/15 tabular text-[9px] font-bold text-sky-300">${p.ext}</div>
            <div class="px-2.5 py-2 bg-black/45">
              <div class="text-[11px] font-semibold text-white truncate">${escapeHtml(p.name)}</div>
            </div>
          </button>
        `
        )
        .join('');
    }
    if (detailView) detailView.classList.add('hidden');
  } else {
    if (gridView) gridView.classList.add('hidden');
    if (detailView) detailView.classList.remove('hidden');

    const active = photos[albumState.idx];
    const img = document.getElementById('lightboxImg');
    const cap = document.getElementById('lightboxCaption');
    const extBadge = document.getElementById('albumPhotoExt');
    const dimEl = document.getElementById('albumPhotoDims');
    const zoomBtn = document.getElementById('albumZoomBtn');
    const filmstrip = document.getElementById('albumFilmstrip');

    if (img) {
      delete img.dataset.fallbackApplied;
      img.classList.remove('album-img-zoomed');
      img.onerror = () => handleImgError(img, albumState.stopId);
      img.onload = () => onAlbumImageLoad(img);
      img.src = active.url;
      img.alt = active.name;
    }
    if (cap) cap.textContent = `${albumState.idx + 1} / ${photos.length} · ${active.name}`;
    if (extBadge) extBadge.textContent = active.ext;
    if (dimEl) dimEl.classList.add('hidden');
    if (zoomBtn) zoomBtn.textContent = 'Phóng to 2×';

    if (filmstrip) {
      filmstrip.innerHTML = photos
        .map(
          (p, i) => `
          <button type="button" onclick="selectAlbumPhoto(${i}, true)" class="relative w-16 h-12 rounded-lg overflow-hidden border shrink-0 transition ${
            i === albumState.idx ? 'border-sky-400 ring-1 ring-sky-400 opacity-100 scale-105' : 'border-white/15 opacity-55 hover:opacity-100'
          }">
            <img src="${p.url}" alt="" onerror="handleImgError(this, '${stop.id}')" class="w-full h-full photo-crop-center" />
          </button>
        `
        )
        .join('');
    }
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeLightbox() {
  albumState.open = false;
  albumState.zoomed = false;
  const modal = document.getElementById('lightboxModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}
