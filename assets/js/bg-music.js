/**
 * ============================================================================
 * BACKGROUND MUSIC AUTO-PLAY + SEAMLESS FADE IN / FADE OUT LOOPING
 * File Audio: bg/bg.mp3
 * ============================================================================
 */

const BG_MUSIC_SRC = 'bg/bg.mp3';
const BG_MUSIC_MAX_VOL = 0.45; // Volume maksimal (0.0 - 1.0)
const BG_MUSIC_FADE_SEC = 2.5; // Durasi fade-in & fade-out dalam detik

let bgMusicState = {
  audio: null,
  enabled: localStorage.getItem('cikmed_bg_music_enabled') !== '0', // Default ON
  isPlaying: false,
  targetVol: BG_MUSIC_MAX_VOL,
  rafId: null
};

function initBgMusic() {
  if (bgMusicState.audio) return;

  const audio = new Audio(BG_MUSIC_SRC);
  audio.preload = 'auto';
  audio.volume = 0;
  bgMusicState.audio = audio;

  // Seamless loop dengan fade-out menjelang akhir lagu & fade-in saat mengulang
  const monitorLoopFade = () => {
    if (bgMusicState.audio && !bgMusicState.audio.paused && bgMusicState.enabled) {
      const a = bgMusicState.audio;
      const dur = a.duration;
      const cur = a.currentTime;

      if (Number.isFinite(dur) && dur > BG_MUSIC_FADE_SEC * 2) {
        const remaining = dur - cur;

        if (cur < BG_MUSIC_FADE_SEC) {
          // Fase Fade-In di awal lagu
          const ratio = Math.min(1, cur / BG_MUSIC_FADE_SEC);
          a.volume = +(ratio * bgMusicState.targetVol).toFixed(3);
        } else if (remaining <= BG_MUSIC_FADE_SEC) {
          // Fase Fade-Out menjelang akhir lagu
          const ratio = Math.max(0, remaining / BG_MUSIC_FADE_SEC);
          a.volume = +(ratio * bgMusicState.targetVol).toFixed(3);

          // Ulang mulus tepat sebelum menyentuh 0 agar tidak ada jeda hening
          if (remaining <= 0.12) {
            a.currentTime = 0;
            a.volume = 0;
          }
        } else {
          // Volume normal di tengah lagu
          if (Math.abs(a.volume - bgMusicState.targetVol) > 0.02) {
            a.volume = bgMusicState.targetVol;
          }
        }
      }
    }
    bgMusicState.rafId = requestAnimationFrame(monitorLoopFade);
  };

  bgMusicState.rafId = requestAnimationFrame(monitorLoopFade);

  // Fallback jika browser memicu event ended
  audio.addEventListener('ended', () => {
    if (!bgMusicState.enabled) return;
    audio.currentTime = 0;
    audio.volume = 0;
    audio.play().catch(() => {});
  });

  updateBgMusicButtonUi();

  if (bgMusicState.enabled) {
    tryAutoPlayBgMusic();
  }
}

function tryAutoPlayBgMusic() {
  const a = bgMusicState.audio;
  if (!a || !bgMusicState.enabled) return;

  a.volume = 0;
  const playPromise = a.play();

  if (playPromise !== undefined) {
    playPromise
      .then(() => {
        bgMusicState.isPlaying = true;
        updateBgMusicButtonUi();
        removeInteractionUnlockers();
      })
      .catch(() => {
        // Kebijakan autoplay browser modern: langsung putar halus pada sentuhan/klik/scroll pertama
        bgMusicState.isPlaying = false;
        updateBgMusicButtonUi();
        attachInteractionUnlockers();
      });
  }
}

function fadeOutAndPauseBgMusic(durationMs = 900) {
  const a = bgMusicState.audio;
  if (!a || a.paused) {
    bgMusicState.isPlaying = false;
    updateBgMusicButtonUi();
    return;
  }

  const startVol = a.volume;
  const startTime = performance.now();

  const step = (now) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    a.volume = +(startVol * (1 - progress)).toFixed(3);

    if (progress < 1 && !bgMusicState.enabled) {
      requestAnimationFrame(step);
    } else if (!bgMusicState.enabled) {
      a.pause();
      a.volume = 0;
      bgMusicState.isPlaying = false;
      updateBgMusicButtonUi();
    }
  };

  requestAnimationFrame(step);
}

function toggleBgMusic() {
  bgMusicState.enabled = !bgMusicState.enabled;
  localStorage.setItem('cikmed_bg_music_enabled', bgMusicState.enabled ? '1' : '0');
  updateBgMusicButtonUi();

  if (bgMusicState.enabled) {
    tryAutoPlayBgMusic();
    if (typeof showToast === 'function') {
      showToast('Musik latar diaktifkan.', 'teal');
    }
  } else {
    fadeOutAndPauseBgMusic(900);
    if (typeof showToast === 'function') {
      showToast('Musik latar dimatikan (fade out).', 'slate');
    }
  }
}

function updateBgMusicButtonUi() {
  const btn = document.getElementById('btn-bg-music');
  const icon = document.getElementById('icon-bg-music');
  if (!btn) return;

  if (bgMusicState.enabled) {
    btn.classList.remove('sec-btn');
    btn.style.backgroundColor = '#14b8a6';
    btn.style.color = '#ffffff';
    btn.title = 'Musik Latar Aktif (Klik untuk Matikan)';
    if (icon) icon.textContent = '🎵';
  } else {
    btn.classList.add('sec-btn');
    btn.style.backgroundColor = '';
    btn.style.color = '';
    btn.title = 'Musik Latar Mati (Klik untuk Putar)';
    if (icon) icon.textContent = '🔇';
  }
}

function onFirstUserGesture() {
  if (bgMusicState.enabled && bgMusicState.audio && bgMusicState.audio.paused) {
    tryAutoPlayBgMusic();
  }
}

function attachInteractionUnlockers() {
  ['pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
    window.addEventListener(evt, onFirstUserGesture, { once: true, passive: true });
  });
}

function removeInteractionUnlockers() {
  ['pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
    window.removeEventListener(evt, onFirstUserGesture);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBgMusic);
} else {
  initBgMusic();
}