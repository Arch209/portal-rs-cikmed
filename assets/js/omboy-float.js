/**
 * ============================================================================
 * TEMA OM BOY - FLOATING BOUNCY MASCOTS + MULTI-SEED AUTO REMOVE BACKGROUND
 * RS CIKARANG MEDIKA PORTAL (DEFAULT ON)
 * ============================================================================
 */

const OM_BOY_ASSETS = [
  'bg/tema-om-boy/doraemon1.jpg',
  'bg/tema-om-boy/doraemon2.png',
  'bg/tema-om-boy/doraemon3.jpg',
  'bg/tema-om-boy/hamtaro1.png',
  'bg/tema-om-boy/hamtaro2.png',
  'bg/tema-om-boy/hamtaro3.png',
  'bg/tema-om-boy/hamtaro4.jpg',
  'bg/tema-om-boy/nobita1.jpg',
  'bg/tema-om-boy/nobita2.png',
  'bg/tema-om-boy/nobita3.jpg'
];

let omBoyState = {
  // Migrasi versi v3: paksa default menyala ('1') sekali jika belum di-set di versi v3
  active: (() => {
    if (!localStorage.getItem('cikmed_tema_om_boy_v3')) {
      localStorage.setItem('cikmed_tema_om_boy', '1');
      localStorage.setItem('cikmed_tema_om_boy_v3', '1');
    }
    return localStorage.getItem('cikmed_tema_om_boy') !== '0';
  })(),
  animFrameId: null,
  layerEl: null,
  sprites: [],
  pointer: { x: -9999, y: -9999, vx: 0, vy: 0, lastX: -9999, lastY: -9999 },
  cachedTransparentUrls: {}
};

/**
 * Menghapus background luar (putih, kuning, maupun hijau rumput bergradasi)
 * menggunakan Multi-Seed Edge Flood-Fill dari seluruh piksel pinggir gambar.
 */
function removeOuterBackgroundToDataUrl(imgElement) {
  return new Promise((resolve) => {
    try {
      const maxDim = 200;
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

      // Cek apakah gambar sudah punya kanal alpha transparan bawaan
      let transparentEdgeCount = 0;
      for (let x = 0; x < w; x++) {
        if (data[x * 4 + 3] < 30) transparentEdgeCount++;
        if (data[((h - 1) * w + x) * 4 + 3] < 30) transparentEdgeCount++;
      }
      if (transparentEdgeCount > w * 0.3) {
        resolve(canvas.toDataURL('image/png'));
        return;
      }

      // Kumpulkan sampel warna dari seluruh tepi luar (atas, bawah, kiri, kanan)
      const borderSeeds = [];
      const addSeed = (x, y) => {
        const idx = (y * w + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        // Simpan warna unik (jarak RGB > 18) agar hemat pengecekan
        const exists = borderSeeds.some(s =>
          Math.hypot(r - s[0], g - s[1], b - s[2]) < 18
        );
        if (!exists) borderSeeds.push([r, g, b]);
      };

      for (let x = 0; x < w; x += 2) {
        addSeed(x, 0);
        addSeed(x, h - 1);
      }
      for (let y = 0; y < h; y += 2) {
        addSeed(0, y);
        addSeed(w - 1, y);
      }

      const visited = new Uint8Array(w * h);
      const queue = [];

      // Cek apakah piksel cocok dengan salah satu warna tepi atau gradasi tetangganya
      const isBgPixel = (idx, refR, refG, refB) => {
        const a = data[idx + 3];
        if (a < 30) return true;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];

        // 1. Dekat dengan warna piksel tetangga sebelumnya (mengikuti gradasi halus)
        const stepDist = Math.hypot(r - refR, g - refG, b - refB);
        if (stepDist <= 26) {
          // Pastikan masih dalam radius warna latar tepi (toleransi 78)
          const matchSeed = borderSeeds.some(s => Math.hypot(r - s[0], g - s[1], b - s[2]) <= 78);
          if (matchSeed) return true;
        }

        // 2. Cocok langsung dengan sampel tepi luar (toleransi 62)
        return borderSeeds.some(s => Math.hypot(r - s[0], g - s[1], b - s[2]) <= 62);
      };

      const pushPixel = (x, y, refR, refG, refB) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const pos = y * w + x;
        if (visited[pos]) return;
        visited[pos] = 1;
        const idx = pos * 4;
        if (isBgPixel(idx, refR, refG, refB)) {
          queue.push(pos);
        }
      };

      // Mulai flood-fill dari seluruh perimeter tepi luar
      for (let x = 0; x < w; x++) {
        const iTop = x * 4;
        pushPixel(x, 0, data[iTop], data[iTop + 1], data[iTop + 2]);
        const iBot = ((h - 1) * w + x) * 4;
        pushPixel(x, h - 1, data[iBot], data[iBot + 1], data[iBot + 2]);
      }
      for (let y = 0; y < h; y++) {
        const iLeft = (y * w) * 4;
        pushPixel(0, y, data[iLeft], data[iLeft + 1], data[iLeft + 2]);
        const iRight = (y * w + (w - 1)) * 4;
        pushPixel(w - 1, y, data[iRight], data[iRight + 1], data[iRight + 2]);
      }

      let head = 0;
      while (head < queue.length) {
        const pos = queue[head++];
        const x = pos % w;
        const y = (pos - x) / w;
        const idx = pos * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];

        data[idx + 3] = 0; // Hapus background menjadi transparan

        pushPixel(x + 1, y, r, g, b);
        pushPixel(x - 1, y, r, g, b);
        pushPixel(x, y + 1, r, g, b);
        pushPixel(x, y - 1, r, g, b);
      }

      // Haluskan tepi objek (anti-aliasing feathering 1px)
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const pos = y * w + x;
          const idx = pos * 4;
          if (data[idx + 3] > 0) {
            const emptyNeighbors =
              (data[(pos - 1) * 4 + 3] === 0 ? 1 : 0) +
              (data[(pos + 1) * 4 + 3] === 0 ? 1 : 0) +
              (data[(pos - w) * 4 + 3] === 0 ? 1 : 0) +
              (data[(pos + w) * 4 + 3] === 0 ? 1 : 0);
            if (emptyNeighbors >= 2) {
              data[idx + 3] = 0;
            } else if (emptyNeighbors === 1) {
              data[idx + 3] = Math.round(data[idx + 3] * 0.45);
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

function tryLoadSingleImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = encodeURI(url);
  });
}

async function loadTransparentMascot(src) {
  if (omBoyState.cachedTransparentUrls[src]) {
    return omBoyState.cachedTransparentUrls[src];
  }

  // Buat kandidat fallback ekstensi otomatis (.png <-> .jpg / huruf besar)
  const base = src.replace(/\.(png|jpg|jpeg)$/i, '');
  const extMatch = src.match(/\.(png|jpg|jpeg)$/i);
  const origExt = extMatch ? extMatch[0] : '.png';
  const candidates = Array.from(new Set([
    src,
    `${base}.png`,
    `${base}.jpg`,
    `${base}.PNG`,
    `${base}.JPG`,
    `${base}${origExt.toLowerCase()}`
  ]));

  let loadedImg = null;
  for (const candidate of candidates) {
    loadedImg = await tryLoadSingleImage(candidate);
    if (loadedImg) break;
  }

  if (!loadedImg) {
    console.warn('[Tema Om Boy] Gagal memuat aset (cek apakah sudah ter-push ke GitHub):', src);
    return null;
  }

  const cleanUrl = await removeOuterBackgroundToDataUrl(loadedImg);
  omBoyState.cachedTransparentUrls[src] = cleanUrl;
  return cleanUrl;
}

async function startOmBoyMascots() {
  if (omBoyState.layerEl) return;

  const layer = document.createElement('div');
  layer.id = 'om-boy-floating-layer';
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9990;overflow:hidden;';
  document.body.appendChild(layer);
  omBoyState.layerEl = layer;

  const totalAssets = OM_BOY_ASSETS.length;

  // Render setiap karakter langsung begitu selesai dimuat & dihapus background-nya
  OM_BOY_ASSETS.forEach(async (assetPath, i) => {
    const cleanUrl = await loadTransparentMascot(assetPath);
    if (!cleanUrl || !omBoyState.active || !omBoyState.layerEl) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 640;
    const size = isMobile ? (52 + (i % 3) * 8) : (66 + (i % 3) * 12);

    const el = document.createElement('img');
    el.src = cleanUrl;
    el.alt = `Mascot Om Boy ${i + 1}`;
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

    // Sebar posisi awal secara acak merata di seluruh area layar (aman untuk HP & Desktop)
    const cols = isMobile ? 2 : 5;
    const rows = Math.ceil(totalAssets / cols);
    const colIdx = i % cols;
    const rowIdx = Math.floor(i / cols);

    const cellW = Math.max(size, (vw - size * 1.5) / cols);
    const cellH = Math.max(size, (vh - 140) / rows);

    const startX = Math.max(size * 0.6, Math.min(vw - size * 0.6, size * 0.75 + colIdx * cellW + (Math.random() * 24 - 12)));
    const startY = Math.max(80, Math.min(vh - size * 0.6, 90 + rowIdx * cellH + (Math.random() * 24 - 12)));

    const angle = (Math.PI * 2 * i) / totalAssets + Math.random() * 0.5;
    const baseSpeed = 0.65 + (i % 4) * 0.18;

    omBoyState.sprites.push({
      el,
      size,
      radius: size * 0.44,
      x: startX,
      y: startY,
      vx: Math.cos(angle) * baseSpeed,
      vy: Math.sin(angle) * baseSpeed,
      rot: (i % 2 === 0 ? 1 : -1) * 6,
      vRot: (i % 2 === 0 ? 0.35 : -0.35),
      squash: 0.6,
      cooldown: 0
    });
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
        s.squash = 1;
        s.x += nx * (hitRadius - dist + 2);
        s.y += ny * (hitRadius - dist + 2);
      }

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
    const size = 66 + (i % 3) * 12;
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
        s.squash = 1;
        s.x += nx * (hitRadius - dist + 2);
        s.y += ny * (hitRadius - dist + 2);
      }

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

function initOmBoyMascots() {
  updateOmBoyButtonUi();
  if (omBoyState.active) {
    startOmBoyMascots();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initOmBoyMascots);
} else {
  initOmBoyMascots();
}