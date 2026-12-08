/**
 * ============================================================================
 * BACKGROUND MUSIC AUTO-PLAY + SEAMLESS FADE IN / FADE OUT LOOPING + PLAY/PAUSE UI
 * File Audio: bg/bg.mp3
 * ============================================================================
 */

const BG_MUSIC_SRC = 'bg/bg.mp3';
const BG_MUSIC_MAX_VOL = 0.45;
const BG_MUSIC_FADE_SEC = 2.5;

let bgMusicState = {
  audio: null,
  enabled: localStorage.getItem('cikmed_bg_music_enabled') !== '0',
  isFadingOut: false,
  targetVol: BG_MUSIC_MAX_VOL,
  rafId: null,
  unlockBound: false
};

function initBgMusic() {
  if (bgMusicState.audio) return;

  const audio = new Audio(BG_MUSIC_SRC);
  audio.preload = 'auto';
  audio.volume = 0;
  bgMusicState.audio = audio;

  audio.addEventListener('play', () => {
    bgMusicState.isFadingOut = false;
    removeInteractionUnlockers();
    updateBgMusicButtonUi();
  });

  audio.addEventListener('pause', () => {
    updateBgMusicButtonUi();
  });

  const monitorLoopFade = () => {
    const a = bgMusicState.audio;
    if (a && !a.paused && bgMusicState.enabled && !bgMusicState.isFadingOut) {
      const dur = a.duration;
      const cur = a.currentTime;

      if (Number.isFinite(dur) && dur > BG_MUSIC_FADE_SEC * 2) {
        const remaining = dur - cur;

        if (cur < BG_MUSIC_FADE_SEC) {
          const ratio = Math.min(1, cur / BG_MUSIC_FADE_SEC);
          a.volume = +(ratio * bgMusicState.targetVol).toFixed(3);
        } else if (remaining <= BG_MUSIC_FADE_SEC) {
          const ratio = Math.max(0, remaining / BG_MUSIC_FADE_SEC);
          a.volume = +(ratio * bgMusicState.targetVol).toFixed(3);

          if (remaining <= 0.12) {
            a.currentTime = 0;
            a.volume = 0;
          }
        } else if (Math.abs(a.volume - bgMusicState.targetVol) > 0.02) {
          a.volume = bgMusicState.targetVol;
        }
      } else if (a.volume < bgMusicState.targetVol) {
        a.volume = Math.min(bgMusicState.targetVol, +(a.volume + 0.015).toFixed(3));
      }
    }
    bgMusicState.rafId = requestAnimationFrame(monitorLoopFade);
  };

  bgMusicState.rafId = requestAnimationFrame(monitorLoopFade);

  audio.addEventListener('ended', () => {
    if (!bgMusicState.enabled) return;
    audio.currentTime = 0;
    audio.volume = 0;
    audio.play().catch(() => {});
  });

  updateBgMusicButtonUi();

  if (bgMusicState.enabled) {
    attachInteractionUnlockers();
    tryAutoPlayBgMusic();
  }
}

function tryAutoPlayBgMusic() {
  const a = bgMusicState.audio;
  if (!a || !bgMusicState.enabled) return;

  bgMusicState.isFadingOut = false;
  if (a.currentTime < 0.2 || a.paused) {
    a.volume = 0;
  }

  const playPromise = a.play();
  if (playPromise !== undefined) {
    playPromise
      .then(() => {
        removeInteractionUnlockers();
        updateBgMusicButtonUi();
      })
      .catch(() => {
        // Jika browser menahan autoplay, biarkan listener interaksi tetap siap
        attachInteractionUnlockers();
        updateBgMusicButtonUi();
      });
  }
}

function fadeOutAndPauseBgMusic(durationMs = 800) {
  const a = bgMusicState.audio;
  if (!a || a.paused) {
    bgMusicState.isFadingOut = false;
    updateBgMusicButtonUi();
    return;
  }

  bgMusicState.isFadingOut = true;
  const startVol = a.volume;
  const startTime = performance.now();

  const step = (now) => {
    if (!bgMusicState.enabled) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      a.volume = +(startVol * (1 - progress)).toFixed(3);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        a.pause();
        a.volume = 0;
        bgMusicState.isFadingOut = false;
        updateBgMusicButtonUi();
      }
    }
  };

  requestAnimationFrame(step);
}

function toggleBgMusic() {
  const a = bgMusicState.audio;
  if (!a) {
    initBgMusic();
    return;
  }

  if (a.paused || !bgMusicState.enabled) {
    bgMusicState.enabled = true;
    localStorage.setItem('cikmed_bg_music_enabled', '1');
    tryAutoPlayBgMusic();
    if (typeof showToast === 'function') {
      showToast('Musik latar diputar (Play).', 'teal');
    }
  } else {
    bgMusicState.enabled = false;
    localStorage.setItem('cikmed_bg_music_enabled', '0');
    removeInteractionUnlockers();
    updateBgMusicButtonUi();
    fadeOutAndPauseBgMusic(800);
    if (typeof showToast === 'function') {
      showToast('Musik latar dijeda (Pause).', 'slate');
    }
  }
}

function updateBgMusicButtonUi() {
  const btn = document.getElementById('btn-bg-music');
  const icon = document.getElementById('icon-bg-music');
  const label = document.getElementById('label-bg-music');
  if (!btn) return;

  const isActuallyPlaying = Boolean(bgMusicState.audio && !bgMusicState.audio.paused && bgMusicState.enabled);

  if (isActuallyPlaying) {
    btn.classList.remove('sec-btn');
    btn.style.backgroundColor = '#14b8a6';
    btn.style.color = '#ffffff';
    btn.style.boxShadow = '0 6px 18px rgba(20, 184, 166, 0.35)';
    btn.title = 'Musik Sedang Diputar (Klik untuk Pause)';
    if (icon) icon.setAttribute('data-lucide', 'pause');
    if (label) label.textContent = 'Pause';
  } else {
    btn.classList.add('sec-btn');
    btn.style.backgroundColor = '';
    btn.style.color = '';
    btn.style.boxShadow = '';
    btn.title = 'Musik Dijeda (Klik untuk Play)';
    if (icon) icon.setAttribute('data-lucide', 'play');
    if (label) label.textContent = 'Play';
  }

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function onAnyUserGesture() {
  if (bgMusicState.enabled && bgMusicState.audio && bgMusicState.audio.paused) {
    tryAutoPlayBgMusic();
  }
}

function attachInteractionUnlockers() {
  if (bgMusicState.unlockBound) return;
  bgMusicState.unlockBound = true;
  // Tanpa { once: true } agar tetap mencoba ulang jika event pertama belum dianggap valid oleh browser
  ['click', 'pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
    document.addEventListener(evt, onAnyUserGesture, { capture: true, passive: true });
  });
}

function removeInteractionUnlockers() {
  if (!bgMusicState.unlockBound) return;
  bgMusicState.unlockBound = false;
  ['click', 'pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
    document.removeEventListener(evt, onAnyUserGesture, { capture: true });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBgMusic);
} else {
  initBgMusic();
}