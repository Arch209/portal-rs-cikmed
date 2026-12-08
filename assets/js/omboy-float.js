/**
 * ============================================================================
 * TEMA OM BOY - FLOATING BOUNCY MASCOTS + AUTO REMOVE BACKGROUND
 * RS CIKARANG MEDIKA PORTAL
 * ============================================================================
 */

const OM_BOY_ASSETS = [
  'bg/tema om boy/doraemon1.jpg',
  'bg/tema om boy/doraemon2.png',
  'bg/tema om boy/doraemon3.jpg',
  'bg/tema om boy/hamtaro1.png',
  'bg/tema om boy/hamtaro2.png',
  'bg/tema om boy/hamtaro3.png',
  'bg/tema om boy/hamtaro4.jpg',
  'bg/tema om boy/nobita1.jpg',
  'bg/tema om boy/nobita2.png',
  'bg/tema om boy/nobita3.jpg'
];

let omBoyState = {
  active: localStorage.getItem('cikmed_tema_om_boy') === '1',
  animFrameId: null,
  layerEl: null,
  sprites: [],
  pointer: { x: -9999, y: -9999, vx: 0, vy: 0, lastX: -9999, lastY: -9999 },
  cachedTransparentUrls: {}
};

/**
 * Menghapus background luar (putih / warna solid tepi) menggunakan flood-fill dari 4 sudut
 * agar bagian putih di dalam mata/badan karakter tetap utuh.
 */
function removeOuterBackgroundToDataUrl(imgElement, tolerance = 42) {
  return new Promise((resolve) => {
    try {
      const maxDim = 180;
      const scale = Math.min(1, maxDim / Math.max(imgElement.naturalWidth || 1, imgElement.naturalHeight || 1));
      const w = Math.max(1, Math.round((imgElement.naturalWidth || 120) * scale));
      const h = Math.max(1, Math.round((imgElement.naturalHeight || 120) * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgElement, 0, 0, w, h);

      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;

      const getPixel = (x, y) => {
        const idx = (y * w + x) * 4;
        return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
      };

      const corners = [
        getPixel(0, 0),
        getPixel(w - 1, 0),
        getPixel(0, h - 1),
        getPixel(w - 1, h - 1)
      ];

      // Jika sudut sudah transparan, langsung kembalikan hasil canvas
      if (corners.some(c => c[3] < 30)) {
        resolve(canvas.toDataURL('image/png'));
        return;
      }

      const bgColor = corners[0];
      const visited = new Uint8Array(w * h);
      const queue = [];

      const isBgMatch = (idx) => {
        const a = data[idx + 3];
        if (a < 30) return true;
        const dr = Math.abs(data[idx] - bgColor[0]);
        const dg = Math.abs(data[idx + 1] - bgColor[1]);
        const db = Math.abs(data[idx + 2] - bgColor[2]);
        const isNearWhite = data[idx] > 235 && data[idx + 1] > 235 && data[idx + 2] > 235;
        return (dr <= tolerance && dg <= tolerance && db <= tolerance) || isNearWhite;
      };

      const pushIfValid = (x, y) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const pos = y * w + x;
        if (visited[pos]) return;
        visited[pos] = 1;
        const idx = pos * 4;
        if (isBgMatch(idx)) {
          queue.push(pos);
        }
      };

      // Mulai flood-fill dari seluruh tepi luar kanvas
      for (let x = 0; x < w; x++) {
        pushIfValid(x, 0);
        pushIfValid(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        pushIfValid(0, y);
        pushIfValid(w - 1, y);
      }

      let head = 0;
      while (head < queue.length) {
        const pos = queue[head++];
        const x = pos % w;
        const y = (pos - x) / w;
        const idx = pos * 4;

        data[idx + 3] = 0; // Buat transparan

        pushIfValid(x + 1, y);
        pushIfValid(x - 1, y);
        pushIfValid(x, y + 1);
        pushIfValid(x, y - 1);
      }

      // Feathering halus pada tepi piksel agar tidak bergerigi
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const pos = y * w + x;
          const idx = pos * 4;
          if (data[idx + 3] > 0) {
            const leftAlpha = data[(pos - 1) * 4 + 3];
            const rightAlpha = data[(pos + 1) * 4 + 3];
            const upAlpha = data[(pos - w) * 4 + 3];
            const downAlpha = data[(pos + w) * 4 + 3];
            if (leftAlpha === 0 || rightAlpha === 0 || upAlpha === 0 || downAlpha === 0) {
              data[idx + 3] = Math.round(data[idx + 3] * 0.55);
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    } catch (err) {
      resolve(imgElement.src);
    }
  });
}

function loadTransparentMascot(src) {
  if (omBoyState.cachedTransparentUrls[src]) {
    return Promise.resolve(omBoyState.cachedTransparentUrls[src]);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = async () => {
      const cleanUrl = await removeOuterBackgroundToDataUrl(img);
      omBoyState.cachedTransparentUrls[src] = cleanUrl;
      resolve(cleanUrl);
    };
    img.onerror = () => resolve(null);
    img.src = encodeURI(src);
  });
}

function updateOmBoyButtonUi() {
  const btn = document.getElementById('btn-tema-om-boy');
  if (!btn) return;
  if (omBoyState.active) {
    btn.classList.remove('sec-btn');
    btn.style.backgroundColor = '#38bdf8';
    btn.style.color = '#0f172a';
    btn.style.boxShadow = '0 6px 18px rgba(56, 189, 248, 0.35)';
  } else {
    btn.classList.add('sec-btn');
    btn.style.backgroundColor = '';
    btn.style.color = '';
    btn.style.boxShadow = '';
  }
}

async function startOmBoyMascots() {
  if (omBoyState.layerEl) return;

  const layer = document.createElement('div');
  layer.id = 'om-boy-floating-layer';
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9990;overflow:hidden;';
  document.body.appendChild(layer);
  omBoyState.layerEl = layer;

  const loadedUrls = (await Promise.all(OM_BOY_ASSETS.map(loadTransparentMascot))).filter(Boolean);
  if (!omBoyState.active || !omBoyState.layerEl) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  omBoyState.sprites = loadedUrls.map((cleanUrl, i) => {
    const size = 66 + (i % 3) * 12; // 66px - 90px
    const el = document.createElement('img');
    el.src = cleanUrl;
    el.alt = 'Mascot Tema Om Boy';
    el.style.cssText = `
      position: absolute;
      left: 0;
      top: 0;
      width: ${size}px;
      height: ${size}px;
      object-fit: contain;
      user-select: none;
      pointer-events: none;
      will-change: transform;
      filter: drop-shadow(0 8px 14px rgba(15, 23, 42, 0.22));
    `;
    layer.appendChild(el);

    const angle = (Math.PI * 2 * i) / loadedUrls.length;
    const baseSpeed = 0.65 + (i % 4) * 0.18;

    return {
      el,
      size,
      radius: size * 0.44,
      x: Math.max(size, Math.min(vw - size, (vw / (loadedUrls.length + 1)) * (i + 1))),
      y: Math.max(size, Math.min(vh - size, 110 + ((i * 97) % Math.max(200, vh - 200)))),
      vx: Math.cos(angle) * baseSpeed,
      vy: Math.sin(angle) * baseSpeed,
      rot: (i % 2 === 0 ? 1 : -1) * 6,
      vRot: (i % 2 === 0 ? 0.35 : -0.35),
      squash: 0,
      cooldown: 0
    };
  });

  const tick = () => {
    if (!omBoyState.active) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const px = omBoyState.pointer.x;
    const py = omBoyState.pointer.y;

    for (let i = 0; i < omBoyState.sprites.length; i++) {
      const s = omBoyState.sprites[i];
      if (s.cooldown > 0) s.cooldown--;

      // 1. Cek senggolan dengan kursor / sentuhan jari
      const dx = s.x - px;
      const dy = s.y - py;
      const dist = Math.hypot(dx, dy);
      const hitRadius = s.radius + 36;

      if (dist < hitRadius && dist > 0.01) {
        const nx = dx / dist;
        const ny = dy / dist;
        const cursorBoost = Math.min(9, Math.hypot(omBoyState.pointer.vx, omBoyState.pointer.vy) * 0.35);
        const bounceForce = 6.5 + cursorBoost;

        s.vx = nx * bounceForce;
        s.vy = ny * bounceForce;
        s.vRot = (nx > 0 ? 1 : -1) * (4 + Math.random() * 4);
        s.squash = 1; // Picu animasi memantul kenyal
        s.x += nx * (hitRadius - dist + 2);
        s.y += ny * (hitRadius - dist + 2);
      }

      // 2. Pantulan antar sesama karakter jika bertabrakan
      for (let j = i + 1; j < omBoyState.sprites.length; j++) {
        const other = omBoyState.sprites[j];
        const odx = s.x - other.x;
        const ody = s.y - other.y;
        const odist = Math.hypot(odx, ody);
        const minDist = s.radius + other.radius;

        if (odist < minDist && odist > 0.01) {
          const onx = odx / odist;
          const ony = ody / odist;
          const overlap = (minDist - odist) * 0.5;

          s.x += onx * overlap;
          s.y += ony * overlap;
          other.x -= onx * overlap;
          other.y -= ony * overlap;

          const tempVx = s.vx;
          const tempVy = s.vy;
          s.vx = other.vx * 1.05 + onx * 1.2;
          s.vy = other.vy * 1.05 + ony * 1.2;
          other.vx = tempVx * 1.05 - onx * 1.2;
          other.vy = tempVy * 1.05 - ony * 1.2;

          s.squash = Math.max(s.squash, 0.55);
          other.squash = Math.max(other.squash, 0.55);
        }
      }

      // 3. Gerak melayang + redaman bertahap kembali ke kecepatan santai
      s.x += s.vx;
      s.y += s.vy;
      s.rot += s.vRot;

      const speed = Math.hypot(s.vx, s.vy);
      if (speed > 1.15) {
        s.vx *= 0.965;
        s.vy *= 0.965;
      } else if (speed < 0.45) {
        s.vx *= 1.02;
        s.vy *= 1.02;
      }
      s.vRot *= 0.96;
      s.squash *= 0.88;

      // 4. Pantulan tepi layar (kiri, kanan, atas, bawah)
      const half = s.size * 0.5;
      if (s.x < half) {
        s.x = half;
        s.vx = Math.abs(s.vx) * 1.08;
        s.squash = 0.7;
      } else if (s.x > width - half) {
        s.x = width - half;
        s.vx = -Math.abs(s.vx) * 1.08;
        s.squash = 0.7;
      }

      if (s.y < half) {
        s.y = half;
        s.vy = Math.abs(s.vy) * 1.08;
        s.squash = 0.7;
      } else if (s.y > height - half) {
        s.y = height - half;
        s.vy = -Math.abs(s.vy) * 1.08;
        s.squash = 0.7;
      }

      // 5. Render posisi & efek memantul kenyal
      const scaleX = 1 + Math.sin(s.squash * Math.PI) * 0.24;
      const scaleY = 1 - Math.sin(s.squash * Math.PI) * 0.18;
      const tx = s.x - half;
      const ty = s.y - half;

      s.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${s.rot.toFixed(1)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
    }

    omBoyState.pointer.vx *= 0.7;
    omBoyState.pointer.vy *= 0.7;
    omBoyState.animFrameId = requestAnimationFrame(tick);
  };

  omBoyState.animFrameId = requestAnimationFrame(tick);
}

function stopOmBoyMascots() {
  if (omBoyState.animFrameId) {
    cancelAnimationFrame(omBoyState.animFrameId);
    omBoyState.animFrameId = null;
  }
  if (omBoyState.layerEl) {
    omBoyState.layerEl.remove();
    omBoyState.layerEl = null;
  }
  omBoyState.sprites = [];
}

function toggleTemaOmBoy() {
  omBoyState.active = !omBoyState.active;
  localStorage.setItem('cikmed_tema_om_boy', omBoyState.active ? '1' : '0');
  updateOmBoyButtonUi();

  if (omBoyState.active) {
    startOmBoyMascots();
    if (typeof showToast === 'function') {
      showToast('Tema Om Boy aktif! Coba senggol ikon melayang dengan kursor.', 'teal');
    }
  } else {
    stopOmBoyMascots();
    if (typeof showToast === 'function') {
      showToast('Karakter melayang Tema Om Boy dinonaktifkan.', 'slate');
    }
  }
}

window.addEventListener('mousemove', (e) => {
  if (omBoyState.pointer.lastX !== -9999) {
    omBoyState.pointer.vx = e.clientX - omBoyState.pointer.lastX;
    omBoyState.pointer.vy = e.clientY - omBoyState.pointer.lastY;
  }
  omBoyState.pointer.x = e.clientX;
  omBoyState.pointer.y = e.clientY;
  omBoyState.pointer.lastX = e.clientX;
  omBoyState.pointer.lastY = e.clientY;
}, { passive: true });

window.addEventListener('touchmove', (e) => {
  const t = e.touches[0];
  if (!t) return;
  omBoyState.pointer.x = t.clientX;
  omBoyState.pointer.y = t.clientY;
}, { passive: true });

window.addEventListener('mouseleave', () => {
  omBoyState.pointer.x = -9999;
  omBoyState.pointer.y = -9999;
});

document.addEventListener('DOMContentLoaded', () => {
  updateOmBoyButtonUi();
  if (omBoyState.active) {
    startOmBoyMascots();
  }
});