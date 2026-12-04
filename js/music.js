// ==========================================================================
// 3. BACKGROUND MUSIC PLAYER (LISTEN-ONLY FOR USERS — OWNER ADDS VIA music/)
// ==========================================================================
const musicState = {
  tracks: [], // { id, title, url }
  currentIdx: -1,
  isPlaying: false,
  isMuted: false,
  loopMode: 'all', // 'all' | 'one'
  volume: 0.65,
  popoverOpen: false,
  audio: null,
};

function fmtAudioTime(sec) {
  if (!isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function cleanTrackTitle(filename) {
  try {
    filename = decodeURIComponent(filename);
  } catch {
    // keep original
  }
  return String(filename || 'Track')
    .replace(/\.(mp3|wav|ogg|m4a|flac)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
}

function initMusicPlayer() {
  musicState.audio = new Audio();
  musicState.audio.preload = 'metadata';
  musicState.audio.volume = musicState.volume;
  musicState.audio.muted = musicState.isMuted;

  // Sequential auto-play when current track ends
  musicState.audio.addEventListener('ended', () => {
    if (musicState.loopMode === 'one') {
      musicState.audio.currentTime = 0;
      musicState.audio.play().catch(() => {});
    } else {
      playNextTrack(true);
    }
  });

  musicState.audio.addEventListener('timeupdate', updateMusicProgressUI);
  musicState.audio.addEventListener('loadedmetadata', updateMusicProgressUI);
  musicState.audio.addEventListener('play', () => {
    musicState.isPlaying = true;
    renderMusicUI();
  });
  musicState.audio.addEventListener('pause', () => {
    musicState.isPlaying = false;
    renderMusicUI();
  });
  musicState.audio.addEventListener('error', () => {
    if (musicState.isPlaying) {
      musicState.isPlaying = false;
      renderMusicUI();
      showToast('Không phát được file nhạc này — kiểm tra lại thư mục music/');
    }
  });

  // Load ONLY owner-configured tracks from js/media-config.js
  // Always pin "Đưa nhau đi trốn" at index 0, and shuffle all remaining tracks on each visit
  const normalizeForMatch = (str) =>
    String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase();

  const localCfg = Array.isArray(window.LOCAL_MUSIC_FILES) ? window.LOCAL_MUSIC_FILES : [];
  const rawTracks = localCfg
    .filter((item) => item && typeof item.file === 'string' && item.file.trim())
    .map((item) => ({
      title: item.title || cleanTrackTitle(item.file.split('/').pop()),
      url: item.file,
    }));

  const pinnedTracks = [];
  const otherTracks = [];
  rawTracks.forEach((t) => {
    const normTitle = normalizeForMatch(t.title);
    const normFile = normalizeForMatch(decodeURIComponent(t.url || ''));
    if (normTitle.includes('dua nhau di tron') || normFile.includes('dua nhau di tron')) {
      pinnedTracks.push(t);
    } else {
      otherTracks.push(t);
    }
  });

  // Fisher-Yates shuffle for all non-pinned tracks
  for (let i = otherTracks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [otherTracks[i], otherTracks[j]] = [otherTracks[j], otherTracks[i]];
  }

  musicState.tracks = [...pinnedTracks, ...otherTracks].map((t, idx) => ({
    id: `local_${idx}`,
    title: t.title,
    url: t.url,
  }));

  if (musicState.tracks.length > 0) {
    musicState.currentIdx = 0;
    musicState.audio.src = musicState.tracks[0].url;
    musicState.audio.autoplay = true;
    tryAutoPlayMusic();
  }

  // Close popover when clicking outside
  document.addEventListener('click', (e) => {
    if (!musicState.popoverOpen) return;
    const pop = document.getElementById('musicPopover');
    const btn = document.getElementById('musicToggleBtn');
    if (pop && !pop.contains(e.target) && (!btn || !btn.contains(e.target))) {
      toggleMusicPopover(false);
    }
  });

  renderMusicUI();
}


let userStoppedMusic = false;

function tryAutoPlayMusic() {
  if (!musicState.audio || musicState.tracks.length === 0 || userStoppedMusic || musicState.isMuted) return;
  const playPromise = musicState.audio.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {
      // Browser blocked unmuted autoplay before first interaction -> unlock on very first user gesture
      const unlock = () => {
        ['pointerdown', 'keydown', 'touchstart', 'click'].forEach((ev) => window.removeEventListener(ev, unlock));
        if (!userStoppedMusic && !musicState.isMuted && !musicState.isPlaying && musicState.tracks.length > 0) {
          musicState.audio.play().catch(() => {});
        }
      };
      ['pointerdown', 'keydown', 'touchstart', 'click'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));
    });
  }
}

function selectTrack(idx, autoPlay = true) {
  if (idx < 0 || idx >= musicState.tracks.length) return;
  musicState.currentIdx = idx;
  musicState.audio.src = musicState.tracks[idx].url;
  musicState.audio.load();
  if (autoPlay) {
    if (musicState.isMuted) {
      musicState.isMuted = false;
      musicState.audio.muted = false;
    }
    musicState.audio.play().catch(() => {
      showToast('Nhấn nút Play để bắt đầu nghe nhạc');
    });
  }
  renderMusicUI();
}

function toggleMusicPlay() {
  if (musicState.tracks.length === 0) {
    toggleMusicPopover(true);
    showToast('Chưa có bài nhạc nền trong danh sách');
    return;
  }
  if (musicState.currentIdx < 0) {
    selectTrack(0, true);
    return;
  }
  if (musicState.isPlaying) {
    userStoppedMusic = true;
    musicState.audio.pause();
  } else {
    userStoppedMusic = false;
    if (musicState.isMuted) {
      musicState.isMuted = false;
      musicState.audio.muted = false;
    }
    musicState.audio.play().catch(() => {
      showToast('Không thể phát file nhạc này');
    });
  }
}

function toggleMusicMute() {
  if (!musicState.audio) return;
  musicState.isMuted = !musicState.isMuted;
  musicState.audio.muted = musicState.isMuted;
  renderMusicUI();
  showToast(musicState.isMuted ? 'Đã tắt tiếng nhạc nền' : 'Đã bật lại tiếng nhạc nền');
}

function playNextTrack(autoPlay = true) {
  if (musicState.tracks.length === 0) return;
  const next = (musicState.currentIdx + 1) % musicState.tracks.length;
  selectTrack(next, autoPlay);
}

function playPrevTrack() {
  if (musicState.tracks.length === 0) return;
  const prev = (musicState.currentIdx - 1 + musicState.tracks.length) % musicState.tracks.length;
  selectTrack(prev, true);
}

function toggleLoopMode() {
  musicState.loopMode = musicState.loopMode === 'all' ? 'one' : 'all';
  renderMusicUI();
  showToast(musicState.loopMode === 'one' ? 'Chế độ: Lặp lại 1 bài' : 'Chế độ: Phát tuần tự toàn bộ danh sách');
}

function setMusicVolume(val) {
  musicState.volume = Math.max(0, Math.min(1, Number(val)));
  if (musicState.audio) {
    musicState.audio.volume = musicState.volume;
    if (musicState.volume > 0 && musicState.isMuted) {
      musicState.isMuted = false;
      musicState.audio.muted = false;
      renderMusicUI();
    }
  }
}

function seekMusic(pct) {
  if (!musicState.audio || !isFinite(musicState.audio.duration)) return;
  musicState.audio.currentTime = (Number(pct) / 100) * musicState.audio.duration;
}

function toggleMusicPopover(force) {
  musicState.popoverOpen = typeof force === 'boolean' ? force : !musicState.popoverOpen;
  const pop = document.getElementById('musicPopover');
  if (!pop) return;
  if (musicState.popoverOpen) pop.classList.remove('hidden-pop');
  else pop.classList.add('hidden-pop');
}

function updateMusicProgressUI() {
  const cur = musicState.audio ? musicState.audio.currentTime : 0;
  const dur = musicState.audio ? musicState.audio.duration : 0;
  const slider = document.getElementById('musicSeekSlider');
  const curEl = document.getElementById('musicCurTime');
  const durEl = document.getElementById('musicDurTime');
  if (slider && isFinite(dur) && dur > 0) {
    slider.value = String(Math.round((cur / dur) * 100));
  } else if (slider) {
    slider.value = '0';
  }
  if (curEl) curEl.textContent = fmtAudioTime(cur);
  if (durEl) durEl.textContent = fmtAudioTime(dur);
}

function renderMusicUI() {
  const track = musicState.tracks[musicState.currentIdx] || null;
  const playingAudible = musicState.isPlaying && !musicState.isMuted;

  const eq = document.getElementById('musicHeaderEq');
  if (eq) {
    eq.classList.toggle('eq-paused', !playingAudible);
  }
  const badge = document.getElementById('musicTrackCountBadge');
  if (badge) {
    badge.textContent = String(musicState.tracks.length);
    badge.classList.toggle('hidden', musicState.tracks.length === 0);
  }
  const hdrTitle = document.getElementById('musicHeaderLabel');
  if (hdrTitle) {
    if (musicState.isMuted) hdrTitle.textContent = 'Đang tắt';
    else hdrTitle.textContent = track && musicState.isPlaying ? track.title : 'Nhạc';
  }

  const titleEl = document.getElementById('musicNowTitle');
  const subEl = document.getElementById('musicNowSub');
  if (titleEl) titleEl.textContent = track ? track.title : 'Chưa có bài nhạc nền';
  if (subEl) {
    subEl.textContent = track
      ? `Bài ${musicState.currentIdx + 1} / ${musicState.tracks.length} · ${musicState.isMuted ? 'Đã tắt tiếng' : musicState.loopMode === 'one' ? 'Lặp 1 bài' : 'Phát theo thứ tự'}`
      : 'Chưa có file nhạc trong thư mục music/';
  }

  const playIcon = document.getElementById('musicPlayIcon');
  if (playIcon) {
    playIcon.innerHTML = musicState.isPlaying
      ? '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>'
      : '<polygon points="6 4 20 12 6 20 6 4"/>';
  }

  const muteBtn = document.getElementById('musicMuteBtn');
  if (muteBtn) {
    muteBtn.className = musicState.isMuted
      ? 'w-7 h-7 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 flex items-center justify-center transition shrink-0'
      : 'w-7 h-7 rounded-lg surface-soft text-sub hover:text-main flex items-center justify-center transition shrink-0';
    muteBtn.title = musicState.isMuted ? 'Bật tiếng' : 'Tắt tiếng';
    muteBtn.innerHTML = musicState.isMuted
      ? '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
      : '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
  }

  const loopBtn = document.getElementById('musicLoopBtn');
  if (loopBtn) {
    loopBtn.textContent = musicState.loopMode === 'one' ? '1' : '∞';
    loopBtn.title = musicState.loopMode === 'one' ? 'Đang lặp 1 bài' : 'Đang phát tuần tự lặp danh sách';
  }

  const listEl = document.getElementById('musicPlaylistItems');
  if (!listEl) return;
  if (musicState.tracks.length === 0) {
    listEl.innerHTML = `<div class="text-[11px] text-dim text-center py-5 px-2 italic">Danh sách nhạc nền hiện đang trống.</div>`;
    return;
  }

  listEl.innerHTML = musicState.tracks.map((t, i) => {
    const active = i === musicState.currentIdx;
    return `
      <div class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition cursor-pointer ${
        active ? 'bg-sky-500/14 border-sky-400/45' : 'surface-soft surface-soft-hover'
      }" onclick="selectTrack(${i}, true)">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="tabular text-[10px] font-bold w-4 text-center shrink-0 ${active ? 'text-sky-400' : 'text-dim'}">${active && playingAudible ? '▶' : i + 1}</span>
          <div class="text-xs font-semibold truncate ${active ? 'text-sky-400' : 'text-main'}">${escapeHtml(t.title)}</div>
        </div>
        ${active ? '<span class="text-[9px] px-1.5 py-0.5 rounded-md bg-sky-500/20 text-sky-400 font-bold shrink-0">Đang chọn</span>' : ''}
      </div>
    `;
  }).join('');
}
