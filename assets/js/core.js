const workspaceEl = document.getElementById('workspace-container');
const searchInput = document.getElementById('search-input');
const modal = document.getElementById('app-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalExtLink = document.getElementById('modal-ext-link');
const LAST_SECTION_STORAGE_KEY = 'cikmed_last_section';
let currentSection = localStorage.getItem(LAST_SECTION_STORAGE_KEY) || 'dashboard-utama';

function setTheme(themeName) {
  const validTheme = ['light', 'dark', 'liquid', 'cikmed'].includes(themeName)
    ? themeName
    : 'light';
  document.documentElement.setAttribute('data-theme', validTheme);
  localStorage.setItem('cikmed_launcher_theme', validTheme);
  document.querySelectorAll('[data-theme-btn]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.themeBtn === validTheme);
  });
}

// ==========================================
// 1. LOAD LIQUID WALLPAPER
// ==========================================
function loadLiquidWallpaper() {
  const bgDiv = document.getElementById('liquid-wallpaper-bg');
  if (!bgDiv) return;

  const img = new Image();
  img.onload = () => {
    bgDiv.style.backgroundImage = "url('bg/bg.jpg')";
    bgDiv.classList.remove('opacity-0');
    bgDiv.classList.add('opacity-100');
  };
  img.onerror = () => {
    console.warn("Wallpaper bg/bg.jpg tidak ditemukan, menggunakan fallback gradient.");
  };
  img.src = 'bg/bg.jpg';
}

// ==========================================
// 2. MODULE LAZY-LOADER (ANTI KONFLIK)
// ==========================================
const loadedModuleScripts = new Set();

function loadModuleScript(src) {
  return new Promise((resolve, reject) => {
    if (loadedModuleScripts.has(src) || document.querySelector(`script[src*="${src}"]`)) {
      loadedModuleScripts.add(src);
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = `${src}?v=1.6`;
    script.onload = () => {
      loadedModuleScripts.add(src);
      resolve();
    };
    script.onerror = () => reject(new Error(`Gagal memuat modul: ${src}`));
    document.body.appendChild(script);
  });
}

// HANYA daftarkan modul yang TIDAK dimuat lewat tag <script> statis di index.html
const MODULE_LAZY_MAP = [
  { fn: 'openKebersihanWorkspace', src: 'assets/js/kebersihan.js' },
  { fn: 'openCpWorkspace',         src: 'assets/js/cp.js' },
  { fn: 'openRanapWorkspace',      src: 'assets/js/ranap.js' },
  { fn: 'openCasemixWorkspace',    src: 'assets/js/casemix.js' },
  { fn: 'openRekredWorkspace',     src: 'assets/js/rekred.js' },
  { fn: 'openPerizinanWorkspace',  src: 'assets/js/perizinan.js' },
  { fn: 'openNotulensiWorkspace',  src: 'assets/js/notulensi.js' }
];

MODULE_LAZY_MAP.forEach(({ fn, src }) => {
  window[fn] = async function (...args) {
    if (typeof showGlobalLoader === 'function') showGlobalLoader('Memuat modul...');
    try {
      await loadModuleScript(src);
      if (typeof hideGlobalLoader === 'function') hideGlobalLoader();
      if (typeof window[fn] === 'function' && !window[fn]._isLazyStub) {
        return window[fn](...args);
      }
    } catch (err) {
      if (typeof hideGlobalLoader === 'function') hideGlobalLoader();
      showToast('Gagal memuat modul. Periksa koneksi internet Anda.', 'rose');
      console.error(err);
    }
  };
  window[fn]._isLazyStub = true;
});

// ============================================================================
// SISTEM AUDIO NOTIFIKASI TUNGGAL (FILE MP3 DI assets/audio/ + FALLBACK)
// ============================================================================
let sharedAudioCtx = null;

function unlockPortalAudio() {
  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume();
    }
  } catch (e) {}
}

document.addEventListener('pointerdown', unlockPortalAudio, { once: false });
document.addEventListener('keydown', unlockPortalAudio, { once: false });

function playSoftChime() {
  try {
    const customAudio = new Audio('assets/audio/notif-mfk.mp3');
    customAudio.volume = 0.9;
    customAudio.play().catch(() => {
      playSynthBellChime();
    });
  } catch (e) {
    playSynthBellChime();
  }
}

function playSynthBellChime() {
  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume();
    }

    const notes = [
      { freq: 880, start: 0.00, duration: 0.25 },
      { freq: 1108.73, start: 0.18, duration: 0.28 },
      { freq: 1318.51, start: 0.36, duration: 0.55 }
    ];

    notes.forEach(n => {
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, sharedAudioCtx.currentTime + n.start);

      gain.gain.setValueAtTime(0.001, sharedAudioCtx.currentTime + n.start);
      gain.gain.linearRampToValueAtTime(0.32, sharedAudioCtx.currentTime + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, sharedAudioCtx.currentTime + n.start + n.duration);

      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(sharedAudioCtx.currentTime + n.start);
      osc.stop(sharedAudioCtx.currentTime + n.start + n.duration);
    });
  } catch (e) {}
}

// ============================================================================
// SISTEM IZIN PUSH NOTIFIKASI DESKTOP (ANTI-DOUBLE)
// ============================================================================
function initPushNotificationPrompt() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted' || Notification.permission === 'denied') return;

  setTimeout(() => {
    const container = document.getElementById('toast-container');
    if (!container || document.getElementById('notif-perm-banner')) return;

    const banner = document.createElement('div');
    banner.id = 'notif-perm-banner';
    banner.className = 'pointer-events-auto bg-slate-900 text-white border border-teal-500/40 shadow-2xl rounded-2xl p-4 flex flex-col gap-2.5 modal-animate max-w-sm';
    banner.innerHTML = `
      <div class="flex items-start gap-3">
        <div class="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0 mt-0.5">
          <i data-lucide="bell-ring" class="w-5 h-5"></i>
        </div>
        <div>
          <p class="text-xs font-bold text-white">Aktifkan Notifikasi & Suara Bel Portal</p>
          <p class="text-[11px] text-slate-300 mt-0.5 leading-relaxed">Izinkan notifikasi browser agar komputer ini otomatis berbunyi saat ada laporan baru masuk.</p>
        </div>
      </div>
      <div class="flex items-center justify-end gap-2 pt-1">
        <button type="button" id="btn-dismiss-notif" class="px-3 py-1.5 rounded-xl text-[11px] font-semibold text-slate-300 hover:bg-white/10">Nanti Saja</button>
        <button type="button" id="btn-allow-notif" class="px-4 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-[11px] font-extrabold shadow-md">Izinkan Notifikasi</button>
      </div>
    `;

    container.appendChild(banner);
    if (typeof lucide !== 'undefined') lucide.createIcons({ root: banner });

    document.getElementById('btn-dismiss-notif').onclick = () => banner.remove();

    document.getElementById('btn-allow-notif').onclick = async () => {
      unlockPortalAudio();
      const permission = await Notification.requestPermission();
      banner.remove();

      if (permission === 'granted') {
        playSoftChime();
        new Notification('Notifikasi Portal RS Cikarang Medika Aktif', {
          body: 'Komputer ini akan otomatis berbunyi saat ada laporan baru masuk.',
          icon: 'bg/kop_surat.png',
          silent: true
        });
        showToast('Izin notifikasi & suara bel aktif di PC ini!', 'teal');
      } else {
        showToast('Izin notifikasi ditolak browser. Aktifkan lewat ikon gembok di URL bar.', 'rose');
      }
    };
  }, 1500);
}

// ============================================================================
// UNIVERSAL INCOMING NOTIFICATION MANAGER (TANPA AKUN / PER-MODUL)
// ============================================================================
function markSelfSubmission(moduleKey, count = 1) {
  try {
    const key = `cikmed_self_sub_${moduleKey}`;
    const raw = JSON.parse(localStorage.getItem(key) || '{"count":0,"ts":0}');
    const isFresh = (Date.now() - raw.ts) < 25000;
    const nextCount = (isFresh ? raw.count : 0) + count;
    localStorage.setItem(key, JSON.stringify({ count: nextCount, ts: Date.now() }));
  } catch (e) {}
}

function consumeSelfSubmission(moduleKey, incomingDelta) {
  if (incomingDelta <= 0) return 0;
  try {
    const key = `cikmed_self_sub_${moduleKey}`;
    const raw = JSON.parse(localStorage.getItem(key) || '{"count":0,"ts":0}');
    if (!raw.count || (Date.now() - raw.ts) > 25000) {
      localStorage.removeItem(key);
      return incomingDelta;
    }
    const remainingOther = Math.max(0, incomingDelta - raw.count);
    localStorage.removeItem(key);
    return remainingOther;
  } catch (e) {
    return incomingDelta;
  }
}

function notifyIncomingPortalEvent({ moduleKey, incomingDelta, title, detailText, onClickAction }) {
  const externalCount = consumeSelfSubmission(moduleKey, incomingDelta);
  if (externalCount <= 0) return;

  const now = Date.now();
  const lastPlayed = Number(localStorage.getItem('cikmed_last_audio_ts') || 0);
  if (now - lastPlayed >= 3500) {
    localStorage.setItem('cikmed_last_audio_ts', String(now));
    playSoftChime();
  }

  showToast(`${title}: ${detailText}`, 'rose');

  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const notif = new Notification(title, {
        body: detailText,
        icon: 'bg/kop_surat.png',
        tag: `cikmed-${moduleKey}`,
        renotify: true,
        silent: true
      });
      notif.onclick = () => {
        window.focus();
        if (typeof onClickAction === 'function') onClickAction();
        notif.close();
      };
    } catch (e) {}
  }
}

window.addEventListener('DOMContentLoaded', () => {
  initPushNotificationPrompt();
  const savedSection = localStorage.getItem(LAST_SECTION_STORAGE_KEY);
  if (savedSection && typeof SECTION_META !== 'undefined' && SECTION_META[savedSection]) {
    selectSection(savedSection);
  } else {
    selectSection('dashboard-utama');
  }
});

function showToast(msg, color = 'teal') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  const badgeBg = color === 'rose' ? 'bg-rose-500' : (color === 'amber' ? 'bg-amber-500' : 'bg-teal-600');
  toast.className = 'pointer-events-auto bg-white/95 backdrop-blur-xl border border-slate-200 shadow-2xl rounded-2xl p-3.5 flex items-center gap-3 text-slate-800 modal-animate';
  toast.innerHTML = `<span class="w-2.5 h-2.5 rounded-full ${badgeBg} shrink-0"></span><p class="text-xs font-semibold leading-snug">${msg}</p>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

function toggleSidebar(open) {
  const sidebar = document.getElementById('main-sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (!sidebar || !backdrop) return;
  if (open) {
    sidebar.classList.remove('-translate-x-full');
    backdrop.classList.remove('hidden');
  } else {
    sidebar.classList.add('-translate-x-full');
    backdrop.classList.add('hidden');
  }
}

function selectSection(sectionKey) {
  if (typeof SECTION_META !== 'undefined' && !SECTION_META[sectionKey]) {
    sectionKey = 'all-apps';
  }
  currentSection = sectionKey;
  localStorage.setItem(LAST_SECTION_STORAGE_KEY, sectionKey);
  const meta = SECTION_META[sectionKey];

  const activeNavKey = (sectionKey === 'mfk-workspace' || sectionKey === 'kebersihan-workspace' || sectionKey === 'med-equip-risk-workspace' || sectionKey === 'risk-register-workspace')
    ? 'fasilitas'
    : ((sectionKey === 'ipcn-workspace' || sectionKey === 'cp-workspace' || sectionKey === 'budaya-workspace' || sectionKey === 'identifikasi-workspace' || sectionKey === 'mutu-inm' || sectionKey === 'mutu-imp') ? 'mutu'
    : (sectionKey === 'ranap-workspace' ? 'pelayanan'
    : (sectionKey === 'casemix-workspace' ? 'casemix'
    : (sectionKey === 'rekred-workspace' ? 'kredensialing'
    : ((sectionKey === 'hr-workspace' || sectionKey === 'notulensi-workspace' || sectionKey === 'absensi-workspace') ? 'sdm' : sectionKey)))));

  document.querySelectorAll('[data-nav]').forEach(el => {
    el.classList.toggle('active', el.dataset.nav === activeNavKey);
  });

  document.getElementById('breadcrumb-current').textContent = meta.title;
  document.getElementById('section-badge').textContent = meta.badge;
  document.getElementById('section-title').textContent = meta.title;
  document.getElementById('section-desc').textContent = meta.desc;

  const hideSearchSections = [
    'dashboard-utama',
    'mfk-workspace',
    'kebersihan-workspace',
    'med-equip-risk-workspace',
    'risk-register-workspace',
    'ipcn-workspace',
    'budaya-workspace',
    'identifikasi-workspace',
    'cp-workspace',
    'ranap-workspace',
    'casemix-workspace',
    'rekred-workspace',
    'perizinan-workspace',
    'hr-workspace',
    'notulensi-workspace',
    'absensi-workspace',
    'server-lokal'
  ];
  document.getElementById('global-search-wrapper').style.display =
    hideSearchSections.includes(sectionKey) ? 'none' : 'block';

  toggleSidebar(false);
  renderContent();
}

function copyServerPath(pathText) {
  navigator.clipboard.writeText(pathText);
  showToast(`Path server disalin: ${pathText}`, 'teal');
}

function checkRadminConnection(baseUrl = 'https://files.kandangserver.my.id', timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const img = new Image();
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      img.src = '';
      reject(new Error('timeout'));
    }, timeoutMs);

    const succeed = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(true);
    };

    img.onload = succeed;
    img.onerror = () => {
      succeed();
    };

    img.src = `${baseUrl}/favicon.ico?ping=${Date.now()}`;
  });
}

async function openRadminServer(targetUrl, btnEl) {
  const originalHtml = btnEl ? btnEl.innerHTML : '';
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.innerHTML = '<span>Mengecek Radmin VPN...</span>';
  }

  try {
    await checkRadminConnection('https://files.kandangserver.my.id', 3000);
    showToast('Database terhubung! Membuka File Server RS...', 'teal');
    window.open(targetUrl, '_blank');
  } catch (err) {
    showRadminWarningModal(targetUrl);
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = originalHtml;
      if (typeof lucide !== 'undefined') lucide.createIcons({ root: btnEl });
    }
  }
}

function showRadminWarningModal(targetUrl) {
  modal.classList.remove('hidden');
  modalExtLink.href = targetUrl;
  modalExtLink.classList.remove('hidden');
  modalTitle.textContent = 'Koneksi Server Lokal Gagal (No Connection)';
  modalBody.innerHTML = `<div class="p-7 bg-white text-center"><div class="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4 shadow-inner"><i data-lucide="wifi-off" class="w-7 h-7"></i></div><h4 class="text-base font-bold text-slate-800">Radmin VPN Belum Nyala atau Tidak Terhubung</h4><p class="text-xs text-slate-500 max-w-md mx-auto mt-1.5 leading-relaxed">Server berkas berada di jaringan privat <b>https://files.kandangserver.my.id</b> dan tidak dapat dijangkau dari koneksi internet biasa.</p><div class="mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-left max-w-md mx-auto space-y-2 text-xs text-slate-700"><p class="font-bold text-slate-800">Langkah Mengatasi:</p><p>1. Pastikan aplikasi <b>Radmin VPN</b> di komputer/laptop sudah dibuka dan tombol power dalam kondisi <b>ON (Biru/Aktif)</b>.</p><p>2. Pastikan status jaringan RS Cikarang Medika di Radmin VPN sudah <b>Online</b>.</p><p>3. Periksa kembali koneksi internet (Wi-Fi / LAN) komputer Anda.</p></div><div class="mt-6 flex items-center justify-center gap-2.5"><button onclick="closeModal()" class="ios-btn sec-btn px-4 py-2.5 rounded-xl text-xs font-semibold">Tutup</button><button onclick="closeModal(); openRadminServer('${targetUrl}')" class="ios-btn px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 flex items-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i><span>Coba Hubungkan Lagi</span></button></div></div>`;
  if (typeof lucide !== 'undefined') lucide.createIcons({ root: modalBody });
}

function renderContent() {
  updateSidebarAppCounts();
  const keyword = searchInput.value.toLowerCase();
  const meta = SECTION_META[currentSection];

  if (meta.type === 'mfk-workspace') {
    renderMfkWorkspace();
    return;
  }
  if (meta.type === 'dashboard-utama') {
    if (typeof renderDashboardUtama === 'function') renderDashboardUtama();
    return;
  }
  if (meta.type === 'med-equip-risk-workspace') {
    if (typeof renderMedEquipRiskWorkspace === 'function') renderMedEquipRiskWorkspace();
    else if (typeof openMedEquipRiskWorkspace === 'function') openMedEquipRiskWorkspace('dashboard');
    return;
  }
  if (meta.type === 'risk-medis-workspace') {
    if (typeof renderRiskMedisWorkspace === 'function') renderRiskMedisWorkspace();
    else if (typeof openRiskMedisWorkspace === 'function') openRiskMedisWorkspace('dashboard');
    return;
  }
  if (meta.type === 'ipcn-workspace') {
    if (typeof renderIpcnWorkspace === 'function') renderIpcnWorkspace();
    else openIpcnWorkspace('form');
    return;
  }
  if (meta.type === 'identifikasi-workspace') {
    if (typeof renderIdentifikasiWorkspace === 'function') renderIdentifikasiWorkspace();
    else if (typeof openIdentifikasiWorkspace === 'function') openIdentifikasiWorkspace('form');
    return;
  }
  if (meta.type === 'hr-workspace') {
    if (typeof renderHrWorkspace === 'function') renderHrWorkspace();
    else openHrWorkspace('form');
    return;
  }
  if (meta.type === 'risk-register-workspace') {
    if (typeof renderRiskRegisterWorkspace === 'function') renderRiskRegisterWorkspace();
    return;
  }
  if (meta.type === 'notulensi-workspace') {
    if (typeof renderNotulensiWorkspace === 'function') renderNotulensiWorkspace();
    else openNotulensiWorkspace();
    return;
  }
  if (meta.type === 'absensi-workspace') {
    if (typeof renderAbsensiWorkspace === 'function') renderAbsensiWorkspace();
    else if (typeof openAbsensiWorkspace === 'function') openAbsensiWorkspace('rekap');
    return;
  }
  if (meta.type === 'cp-workspace') {
    if (typeof renderCpWorkspace === 'function') renderCpWorkspace();
    else openCpWorkspace();
    return;
  }
  if (meta.type === 'kebersihan-workspace') {
    if (typeof renderKebersihanWorkspace === 'function') renderKebersihanWorkspace();
    else openKebersihanWorkspace('form');
    return;
  }
  if (meta.type === 'nas-embed') {
    renderNasWorkspace();
    return;
  }
  if (meta.type === 'ranap-workspace') {
    if (typeof renderRanapWorkspace === 'function') renderRanapWorkspace();
    else openRanapWorkspace();
    return;
  }
  if (meta.type === 'rekred-workspace') {
    if (typeof renderRekredWorkspace === 'function') renderRekredWorkspace();
    else openRekredWorkspace();
    return;
  }
  if (meta.type === 'perizinan-workspace') {
    if (typeof renderPerizinanWorkspace === 'function') renderPerizinanWorkspace();
    else openPerizinanWorkspace();
    return;
  }
  if (meta.type === 'casemix-workspace') {
    if (typeof renderCasemixWorkspace === 'function') renderCasemixWorkspace(workspaceEl);
    else openCasemixWorkspace();
    return;
  }
  if (meta.type === 'budaya-workspace') {
    if (typeof renderBudayaWorkspace === 'function') renderBudayaWorkspace();
    else openBudayaWorkspace('form');
    return;
  }

  // HALAMAN UTAMA MUTU: TAMPILKAN 2 KATEGORI SAJA (INM & IMP)
  if (currentSection === 'mutu') {
    const inmCount = APPS_DATA.filter(a => a.category === 'mutu' && a.subCategory === 'inm').length;
    const impCount = APPS_DATA.filter(a => a.category === 'mutu' && a.subCategory === 'imp').length;

    workspaceEl.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div onclick="selectSection('mutu-inm')" class="card-animate glass-card rounded-3xl p-6 cursor-pointer hover:scale-[1.01] transition flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-3 mb-4">
              <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shadow-md">
                <i data-lucide="award" class="w-7 h-7"></i>
              </div>
              <span class="text-xs font-bold px-3 py-1 rounded-full bg-teal-500/10 text-teal-600 border border-teal-500/25">
                ${inmCount} Sub-Modul
              </span>
            </div>
            <h3 class="text-lg font-extrabold" style="color: var(--text-primary)">Indikator Mutu Nasional (INM)</h3>
            <p class="text-xs mt-1.5 leading-relaxed" style="color: var(--text-muted)">
              Identifikasi Pasien, APD, Cuci Tangan, Resiko Jatuh, CP, Kepuasan Visit Dokter, Nilai Kritis Lab, Fornas, dan lainnya.
            </p>
          </div>
          <div class="mt-5 pt-4 card-divider flex items-center justify-between text-xs font-bold text-teal-600">
            <span>Buka Daftar Sub-Modul</span>
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          </div>
        </div>

        <div onclick="selectSection('mutu-imp')" class="card-animate glass-card rounded-3xl p-6 cursor-pointer hover:scale-[1.01] transition flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-3 mb-4">
              <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md">
                <i data-lucide="star" class="w-7 h-7"></i>
              </div>
              <span class="text-xs font-bold px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/25">
                ${impCount > 0 ? impCount + ' Sub-Modul' : 'Belum Ada Sub-Modul'}
              </span>
            </div>
            <h3 class="text-lg font-extrabold" style="color: var(--text-primary)">Indikator Mutu Prioritas (IMP)</h3>
            <p class="text-xs mt-1.5 leading-relaxed" style="color: var(--text-muted)">
              Kumpulan sub-modul indikator mutu prioritas RS Cikarang Medika (saat ini masih dikosongkan).
            </p>
          </div>
          <div class="mt-5 pt-4 card-divider flex items-center justify-between text-xs font-bold text-amber-600">
            <span>Buka Halaman IMP</span>
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          </div>
        </div>
      </div>
    `;
    if (typeof lucide !== 'undefined') lucide.createIcons({ root: workspaceEl });
    return;
  }

  if (meta.type === 'apps') {
    const filtered = APPS_DATA.filter(app => {
      const matchCat = meta.cat === 'all' || app.category === meta.cat;
      const matchSubCat = !meta.subCat || app.subCategory === meta.subCat;
      const matchText = app.title.toLowerCase().includes(keyword) ||
                        app.subtitle.toLowerCase().includes(keyword) ||
                        app.description.toLowerCase().includes(keyword);
      return matchCat && matchSubCat && matchText;
    });

    const backBar = (currentSection === 'mutu-inm' || currentSection === 'mutu-imp')
      ? `<div class="mb-5">
           <button onclick="selectSection('mutu')" class="ios-btn sec-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5">
             <i data-lucide="arrow-left" class="w-4 h-4"></i>
             <span>Kembali ke Mutu & Keselamatan</span>
           </button>
         </div>`
      : '';

    if (filtered.length === 0) {
      workspaceEl.innerHTML = `
        ${backBar}
        <div class="glass-card no-lift rounded-3xl p-10 text-center max-w-lg mx-auto">
          <div class="w-14 h-14 rounded-2xl bg-slate-500/10 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <i data-lucide="folder-open" class="w-7 h-7"></i>
          </div>
          <h3 class="text-base font-bold" style="color: var(--text-primary)">Belum Ada Sub-Modul</h3>
          <p class="text-xs mt-1" style="color: var(--text-muted)">Daftar sub-modul untuk kategori ini masih dikosongkan.</p>
        </div>
      `;
      if (typeof lucide !== 'undefined') lucide.createIcons({ root: workspaceEl });
      return;
    }

    const cardsHtml = filtered.map((app, index) => {
      let actionButtons = '';

      if (app.isMfkApp) {
        const pendingCount = (typeof mfkState !== 'undefined' && mfkState.stats?.menunggu) || 0;
        const pendingBadge = pendingCount > 0 ? `<span class="ml-1 px-1.5 py-0.5 rounded-full bg-white/25 text-[10px] font-bold">${pendingCount} Baru</span>` : '';
        actionButtons = `<button onclick="openMfkWorkspace('form-unit')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 flex items-center justify-center gap-1.5 shadow-md shadow-rose-600/25"><i data-lucide="plus-circle" class="w-3.5 h-3.5"></i><span>Lapor Rusak</span></button><button onclick="openMfkWorkspace('dashboard')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1 shadow-md"><i data-lucide="activity" class="w-3.5 h-3.5 text-teal-400"></i><span>Dashboard</span>${pendingBadge}</button>`;
      } else if (app.isRiskMedisApp) {
        actionButtons = `<button onclick="openMedEquipRiskWorkspace('form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 flex items-center justify-center gap-1.5 shadow-md shadow-rose-600/25"><i data-lucide="file-plus-2" class="w-3.5 h-3.5"></i><span>Input Risiko Alat</span></button><button onclick="openMedEquipRiskWorkspace('dashboard')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="activity" class="w-3.5 h-3.5 text-rose-400"></i><span>Dashboard</span></button>`;
      } else if (app.isKebersihanApp) {
        actionButtons = `<button onclick="openKebersihanWorkspace('form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i><span>Isi Ceklis Jumat</span></button><button onclick="openKebersihanWorkspace('riwayat')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="printer" class="w-3.5 h-3.5 text-emerald-400"></i><span>Riwayat & Print</span></button>`;
      } else if (app.isRiskRegisterApp) {
        actionButtons = `<button onclick="openRiskRegisterWorkspace('form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 flex items-center justify-center gap-1.5 shadow-md shadow-amber-600/25"><i data-lucide="file-plus-2" class="w-3.5 h-3.5"></i><span>Input K3 / Risiko</span></button><button onclick="openRiskRegisterWorkspace('dashboard')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="shield-alert" class="w-3.5 h-3.5 text-amber-400"></i><span>Dashboard</span></button>`;
      } else if (app.isIpcnApp) {
        actionButtons = `<button onclick="openIpcnWorkspace('form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i><span>Isi Supervisi</span></button><button onclick="openIpcnWorkspace('dashboard')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="bar-chart-2" class="w-3.5 h-3.5 text-teal-400"></i><span>Dashboard</span></button>`;
      } else if (app.isIdentifikasiApp) {
        actionButtons = `<button onclick="openIdentifikasiWorkspace('form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 flex items-center justify-center gap-1.5 shadow-md shadow-sky-600/25"><i data-lucide="file-edit" class="w-3.5 h-3.5"></i><span>Isi Indikator</span></button><button onclick="openIdentifikasiWorkspace('dashboard')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="bar-chart-2" class="w-3.5 h-3.5 text-sky-400"></i><span>Dashboard</span></button><button onclick="openIdentifikasiSpreadsheet()" title="Buka Spreadsheet (Password)" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center"><i data-lucide="lock" class="w-3.5 h-3.5 text-emerald-500"></i></button>`;
      } else if (app.isRanapApp) {
        actionButtons = `<button onclick="openRanapWorkspace()" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 flex items-center justify-center gap-1.5 shadow-md shadow-cyan-600/25"><i data-lucide="activity" class="w-3.5 h-3.5"></i><span>Dashboard Ranap</span></button><a href="${app.sheetUrl}" target="_blank" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center" title="Buka Spreadsheet Asli"><i data-lucide="table" class="w-3.5 h-3.5 text-emerald-500"></i></a>`;
      } else if (app.isCpApp) {
        actionButtons = `<button onclick="openCpWorkspace()" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/25"><i data-lucide="file-check-2" class="w-3.5 h-3.5"></i><span>Buka Audit CP</span></button><a href="${app.sheetUrl}" target="_blank" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center" title="Buka Google Spreadsheet CP"><i data-lucide="table" class="w-3.5 h-3.5 text-emerald-500"></i></a>`;
      } else if (app.isBudayaApp) {
        actionButtons = `<button onclick="openBudayaWorkspace('form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i><span>Isi Budaya</span></button><button onclick="openBudayaWorkspace('rekap')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="bar-chart-2" class="w-3.5 h-3.5 text-teal-400"></i><span>Dashboard</span></button>`;
      } else if (app.isCasemixApp) {
        actionButtons = `<button onclick="openCasemixWorkspace()" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/25"><i data-lucide="file-badge-2" class="w-3.5 h-3.5"></i><span>Dashboard & Input</span></button><a href="${app.sheetUrl}" target="_blank" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center" title="Buka Spreadsheet Klaim BPJS"><i data-lucide="table" class="w-3.5 h-3.5 text-emerald-500"></i></a>`;
      } else if (app.isHrApp) {
        actionButtons = `<button onclick="openHrWorkspace('form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 flex items-center justify-center gap-1.5 shadow-md shadow-sky-600/25"><i data-lucide="file-signature" class="w-3.5 h-3.5"></i><span>Isi Form HR</span></button><button onclick="openHrWorkspace('hrd')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="shield-check" class="w-3.5 h-3.5 text-sky-400"></i><span>Data HRD</span></button>`;
      } else if (app.id === 'notulensi' || app.isNotulenApp) {
        actionButtons = `<button onclick="openNotulensiWorkspace()" class="ios-btn w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="notebook-pen" class="w-3.5 h-3.5"></i><span>Buka Notulensi Meeting</span></button>`;
      } else if (app.webUrl) {
        actionButtons = `<button onclick="openAppAction('${app.id}', 'web')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/25"><i data-lucide="app-window" class="w-3.5 h-3.5"></i><span>Buka Aplikasi</span></button><a href="${app.webUrl}" target="_blank" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center" title="Buka di Tab Baru"><i data-lucide="external-link" class="w-3.5 h-3.5"></i></a>`;
      } else if (app.formUrl) {
        actionButtons = `<button onclick="openAppAction('${app.id}', 'form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="file-edit" class="w-3.5 h-3.5"></i><span>Isi Form</span></button><a href="${app.sheetUrl}" target="_blank" class="ios-btn sec-btn flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"><i data-lucide="table" class="w-3.5 h-3.5 text-emerald-500"></i><span>Spreadsheet</span></a>`;
      } else {
        actionButtons = `<a href="${app.sheetUrl}" target="_blank" class="ios-btn w-full py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/25"><i data-lucide="table" class="w-3.5 h-3.5"></i><span>Buka Spreadsheet</span><i data-lucide="external-link" class="w-3 h-3 opacity-80"></i></a>`;
      }

      return `<div style="animation-delay: ${index * 30}ms" class="card-animate glass-card rounded-3xl p-5 flex flex-col justify-between"><div><div class="flex items-start justify-between gap-3 mb-4"><div class="app-icon-box w-12 h-12 rounded-2xl ${app.iconBg} text-white flex items-center justify-center shrink-0"><i data-lucide="${app.icon}" class="w-6 h-6"></i></div><span class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${app.badgeColor}">${app.badge}</span></div><h3 class="text-base font-bold leading-snug" style="color: var(--text-primary)">${app.title}</h3><p class="text-xs font-medium mt-0.5" style="color: var(--text-accent)">${app.subtitle}</p><p class="text-xs mt-2.5 leading-relaxed" style="color: var(--text-muted)">${app.description}</p></div><div class="mt-5 pt-4 card-divider flex items-center gap-2">${actionButtons}</div></div>`;
    }).join('');

    workspaceEl.innerHTML = `${backBar}<div id="content-grid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">${cardsHtml}</div>`;
  } else {
    const filteredDocs = DOCUMENTS_DATA.filter(doc => {
      const matchSec = doc.section === meta.docSection;
      const matchText = doc.title.toLowerCase().includes(keyword) ||
                        doc.subtitle.toLowerCase().includes(keyword) ||
                        doc.description.toLowerCase().includes(keyword);
      return matchSec && matchText;
    });

    const docsHtml = filteredDocs.map((doc, index) => {
      const escapedPath = doc.pathInfo.replace(/\\/g, '\\\\');
      const hasLink = doc.docUrl && doc.docUrl !== '#';

      let actionBtnHtml = '';
      if (doc.isRekredApp) {
        actionBtnHtml = `<button onclick="openRekredWorkspace()" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/20"><i data-lucide="folder-open" class="w-3.5 h-3.5"></i><span>Buka Direktori</span></button><a href="${doc.docUrl}" target="_blank" title="Buka Langsung di Google Drive" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center"><i data-lucide="external-link" class="w-3.5 h-3.5 text-amber-500"></i></a>`;
      } else if (doc.isPerizinanApp) {
        actionBtnHtml = `<button onclick="openPerizinanWorkspace('${doc.perizinanKey}')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/20"><i data-lucide="folder-open" class="w-3.5 h-3.5"></i><span>Buka Direktori</span></button><a href="${doc.docUrl}" target="_blank" title="Buka Langsung di Google Drive" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center"><i data-lucide="external-link" class="w-3.5 h-3.5 text-amber-500"></i></a>`;
      } else if (doc.requiresRadmin) {
        actionBtnHtml = `<button onclick="openRadminServer('${doc.docUrl}', this)" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="globe" class="w-3.5 h-3.5"></i><span>Buka File Server</span></button><button onclick="copyServerPath('${escapedPath}')" title="Salin Alamat URL" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center"><i data-lucide="copy" class="w-3.5 h-3.5"></i></button>`;
      } else if (hasLink) {
        actionBtnHtml = `<a href="${doc.docUrl}" target="_blank" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/20"><i data-lucide="folder-open" class="w-3.5 h-3.5"></i><span>Buka Direktori</span></a>`;
      } else {
        actionBtnHtml = `<button onclick="copyServerPath('${escapedPath}')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700 flex items-center justify-center gap-1.5 shadow-sm"><i data-lucide="hard-drive" class="w-3.5 h-3.5"></i><span>Salin Path Lokal</span></button>`;
      }

      return `<div style="animation-delay: ${index * 30}ms" class="card-animate glass-card rounded-3xl p-5 flex flex-col justify-between"><div><div class="flex items-start justify-between gap-3 mb-4"><div class="app-icon-box w-12 h-12 rounded-2xl ${doc.iconBg} text-white flex items-center justify-center shrink-0"><i data-lucide="${doc.icon}" class="w-6 h-6"></i></div><span class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${doc.badgeColor}">${doc.sourceType}</span></div><h3 class="text-base font-bold leading-snug" style="color: var(--text-primary)">${doc.title}</h3><p class="text-xs font-medium mt-0.5" style="color: var(--text-accent)">${doc.subtitle}</p><p class="text-xs mt-2.5 leading-relaxed" style="color: var(--text-muted)">${doc.description}</p><div class="mt-3 px-2.5 py-1.5 rounded-xl bg-slate-500/10 border border-slate-400/20 flex items-center justify-between gap-2"><code class="text-[10px] truncate font-mono" style="color: var(--text-secondary)">${doc.pathInfo}</code><button onclick="copyServerPath('${escapedPath}')" title="Salin Alamat" class="shrink-0 p-1 rounded-lg hover:bg-slate-400/20" style="color: var(--text-primary)"><i data-lucide="copy" class="w-3 h-3"></i></button></div></div><div class="mt-4 pt-4 card-divider flex items-center gap-2">${actionBtnHtml}</div></div>`;
    }).join('');

    workspaceEl.innerHTML = `<div id="content-grid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">${docsHtml}</div>`;
  }

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

function updateSidebarAppCounts() {
  if (typeof APPS_DATA === 'undefined') return;

  const setCount = (elId, total) => {
    const el = document.getElementById(elId);
    if (el) el.textContent = total;
  };

  setCount('count-all', APPS_DATA.length);
  setCount('count-fasilitas', APPS_DATA.filter(app => app.category === 'fasilitas').length);
  setCount('count-mutu', 2); // 2 Kategori: INM & IMP
  setCount('count-pelayanan', APPS_DATA.filter(app => app.category === 'pelayanan').length);
  setCount('count-sdm', APPS_DATA.filter(app => app.category === 'sdm').length);
  setCount('count-casemix', APPS_DATA.filter(app => app.category === 'casemix').length);
}

async function renderNasWorkspace() {
  const targetUrl = 'https://files.kandangserver.my.id';

  workspaceEl.innerHTML = `<div class="glass-card no-lift rounded-3xl p-10 text-center max-w-xl mx-auto"><div class="w-12 h-12 rounded-2xl bg-teal-500/15 text-teal-600 flex items-center justify-center mx-auto mb-3 animate-pulse"><i data-lucide="wifi" class="w-6 h-6"></i></div><h3 class="text-base font-bold" style="color: var(--text-primary)">Menghubungkan ke File Server RS...</h3><p class="text-xs mt-1" style="color: var(--text-muted)">Memeriksa koneksi jaringan (https://files.kandangserver.my.id)...</p></div>`;
  if (typeof lucide !== 'undefined') lucide.createIcons({ root: workspaceEl });

  try {
    await checkRadminConnection('https://files.kandangserver.my.id', 3000);

    workspaceEl.innerHTML = `<div class="glass-card no-lift rounded-3xl p-8 text-center max-w-xl mx-auto">
      <div class="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto mb-4">
        <i data-lucide="hard-drive" class="w-7 h-7"></i>
      </div>
      <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 text-xs font-bold">
        <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
        Domain Publik Terhubung (files.kandangserver.my.id)
      </span>

      <div class="mt-5 flex flex-wrap items-center justify-center gap-3">
        <a href="https://files.kandangserver.my.id/files/" target="_blank" rel="noopener noreferrer"
          class="ios-btn px-5 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm">
          <i data-lucide="external-link" class="w-4 h-4"></i>
          <span>Buka FileBrowser Quantum Sekarang</span>
        </a>
        <button onclick="navigator.clipboard.writeText('https://files.kandangserver.my.id/files/'); showToast?.('URL FileBrowser disalin!', 'teal')"
          class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="copy" class="w-4 h-4"></i>
          <span>Salin URL</span>
        </button>
      </div>
    </div>`;
  } catch (err) {
    workspaceEl.innerHTML = `<div class="glass-card no-lift rounded-3xl p-8 text-center max-w-xl mx-auto"><div class="w-14 h-14 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto mb-4"><i data-lucide="wifi-off" class="w-7 h-7"></i></div><h3 class="text-lg font-bold" style="color: var(--text-primary)">Radmin VPN Belum Nyala atau Tidak Terhubung</h3><p class="text-xs mt-1.5 leading-relaxed" style="color: var(--text-muted)">Direktori berkas berada di IP privat <b>https://files.kandangserver.my.id/</b> dan tidak dapat dimuat tanpa koneksi Radmin VPN yang aktif.</p><div class="mt-5 p-4 rounded-2xl bg-slate-500/10 border border-slate-400/20 text-left space-y-2 text-xs" style="color: var(--text-secondary)"><p class="font-bold" style="color: var(--text-primary)">Langkah Mengatasi:</p><p>1. Buka aplikasi <b>Radmin VPN</b> di komputer Anda, lalu klik tombol <b>Power (ON)</b> hingga berwarna biru.</p><p>2. Pastikan jaringan <b>RS Cikarang Medika</b> di daftar Radmin berstatus <b>Online</b>.</p><p>3. Pastikan koneksi internet (Wi-Fi / LAN) komputer Anda aktif, lalu klik tombol di bawah.</p></div><div class="mt-6 flex flex-wrap items-center justify-center gap-2.5"><button onclick="renderNasWorkspace()" class="ios-btn px-5 py-2.5 rounded-2xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 flex items-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i><span>Cek Koneksi & Muat Ulang</span></button><a href="${targetUrl}" target="_blank" class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5"><span>Paksa Buka Tab Baru</span><i data-lucide="external-link" class="w-3.5 h-3.5"></i></a></div></div>`;
  }

  if (typeof lucide !== 'undefined') lucide.createIcons({ root: workspaceEl });
}

function getKopSuratHtml() {
  const kopUrl = new URL('bg/kop_surat.png', window.location.href).href;
  return `<div style="width:100%; text-align:center; margin-bottom:10px;"><img src="${kopUrl}" alt="Kop Surat RS Cikarang Medika" style="width:100%; max-height:155px; object-fit:contain; display:block; margin:0 auto;"></div>`;
}

let searchDebounceTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(renderContent, 200);
});

function openAppAction(appId, mode) {
  const app = APPS_DATA.find(a => a.id === appId);
  if (!app) return;

  // Langsung buka workspace Absensi di dalam portal (tanpa popup iframe)
  if (appId === 'absensi' || app.title.toLowerCase().includes('absensi')) {
    if (typeof openAbsensiWorkspace === 'function') {
      openAbsensiWorkspace('rekap');
      return;
    }
  }

  modal.classList.remove('hidden');
  modalTitle.textContent = app.title;
  // ... kode sisanya biarkan seperti semula

  if (mode === 'web' && app.webUrl) {
    modalExtLink.href = app.webUrl;
    modalExtLink.classList.remove('hidden');
    modalBody.innerHTML = `<iframe src="${app.webUrl}" class="w-full h-[75vh] border-0"></iframe>`;
  } else if (mode === 'form' && app.formUrl) {
    modalExtLink.href = app.formUrl;
    modalExtLink.classList.remove('hidden');
    modalBody.innerHTML = `<div class="p-6 text-center bg-white"><p class="text-sm text-slate-600 mb-4">Membuka Google Form <b>${app.title}</b>. Jika tidak muncul karena kebijakan browser, klik tombol <b>Buka Tab Baru</b> di kanan atas.</p><iframe src="${app.formUrl}" class="w-full h-[65vh] rounded-2xl border border-slate-200"></iframe></div>`;
  }
}

function openModal(type) {
  modal.classList.remove('hidden');
  modalExtLink.classList.add('hidden');
  if (type === 'notulensi') {
    openNotulensiWorkspace();
    closeModal();
  }
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeModal() {
  modal.classList.add('hidden');
  modalBody.innerHTML = '';
}

function updateClock() {
  const now = new Date();
  const options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
  const clockSpan = document.querySelector('#live-clock span');
  if (clockSpan) clockSpan.textContent = now.toLocaleDateString('id-ID', options) + ' WIB';
}

// ============================================================================
// TOGGLE MODE RINGAN / LESS ANIMASI
// ============================================================================
const REDUCE_MOTION_KEY = 'cikmed_reduce_motion';

function applyReduceMotionState(isReduced) {
  const htmlEl = document.documentElement;
  const btn = document.getElementById('btn-reduce-motion');
  const label = document.getElementById('label-reduce-motion');

  if (isReduced) {
    htmlEl.classList.add('reduce-motion');
    if (btn) {
      btn.classList.add('bg-amber-500', 'text-white', 'border-amber-500');
      btn.classList.remove('sec-btn');
    }
    if (label) label.textContent = 'Less Animasi: ON';
  } else {
    htmlEl.classList.remove('reduce-motion');
    if (btn) {
      btn.classList.remove('bg-amber-500', 'text-white', 'border-amber-500');
      btn.classList.add('sec-btn');
    }
    if (label) label.textContent = 'Less Animasi: OFF';
  }
}

function toggleReduceMotion() {
  const currentlyReduced = document.documentElement.classList.contains('reduce-motion');
  const nextState = !currentlyReduced;
  localStorage.setItem(REDUCE_MOTION_KEY, nextState ? '1' : '0');
  applyReduceMotionState(nextState);

  if (typeof showToast === 'function') {
    showToast(
      nextState ? 'Mode Ringan (Less Animasi) aktif — efek blur & gerak dimatikan.' : 'Animasi normal diaktifkan kembali.',
      nextState ? 'amber' : 'teal'
    );
  }
}

(function initReduceMotion() {
  const saved = localStorage.getItem(REDUCE_MOTION_KEY) === '1';
  if (saved) document.documentElement.classList.add('reduce-motion');
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => applyReduceMotionState(saved));
  } else {
    applyReduceMotionState(saved);
  }
})();

// ============================================================================
// SMOOTH WHEEL SCROLLING (INERSIA LEMBUT TANPA PATAH-PATAH DI DESKTOP)
// ============================================================================
(function initSmoothDesktopScroll() {
  if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;

  let currentScroll = window.scrollY || window.pageYOffset;
  let targetScroll = currentScroll;
  let isTicking = false;

  function hasScrollableParent(el) {
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') return true;
      const style = window.getComputedStyle(el);
      const overflowY = style.overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  function updateSmoothScroll() {
    const diff = targetScroll - currentScroll;
    currentScroll += diff * 0.14;

    if (Math.abs(diff) < 0.5) {
      currentScroll = targetScroll;
      window.scrollTo(0, Math.round(currentScroll));
      isTicking = false;
      return;
    }

    window.scrollTo(0, currentScroll);
    requestAnimationFrame(updateSmoothScroll);
  }

  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (hasScrollableParent(e.target)) return;

    e.preventDefault();

    if (!isTicking) {
      currentScroll = window.scrollY || window.pageYOffset;
      targetScroll = currentScroll;
    }

    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 32;
    else if (e.deltaMode === 2) delta *= window.innerHeight;

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    targetScroll = Math.max(0, Math.min(maxScroll, targetScroll + delta * 0.95));

    if (!isTicking) {
      isTicking = true;
      requestAnimationFrame(updateSmoothScroll);
    }
  }, { passive: false });

  window.addEventListener('scroll', () => {
    if (!isTicking) {
      currentScroll = window.scrollY || window.pageYOffset;
      targetScroll = currentScroll;
    }
  }, { passive: true });
})();

// ============================================================================
// SIDEBAR SLIDING PILL INDICATOR (Ala Admin Dashboard V40)
// ============================================================================
function syncSidebarPill() {
  const sidebar = document.querySelector('#main-sidebar');
  if (!sidebar) return;

  const activeBtn = sidebar.querySelector('.side-nav-item.active');
  const pill = sidebar.querySelector('.sidebar-sliding-pill');

  // Kalau sedang di Dashboard Utama (kartu logo aktif), sembunyikan kapsul menu
  if (!activeBtn || activeBtn.dataset.nav === 'dashboard-utama') {
    if (pill) pill.style.opacity = '0';
    return;
  }

  let activePill = pill;
  if (!activePill) {
    activePill = document.createElement('div');
    activePill.className = 'sidebar-sliding-pill';
    sidebar.querySelector('.overflow-y-auto')?.prepend(activePill);
  }

  const container = activeBtn.closest('.sidebar-card');
  if (!container) return;

  if (getComputedStyle(container).position === 'static') {
    container.style.position = 'relative';
  }
  if (activePill.parentElement !== container) {
    container.prepend(activePill);
  }

  activePill.style.transform = `translateY(${activeBtn.offsetTop}px)`;
  activePill.style.height = `${activeBtn.offsetHeight}px`;
  activePill.style.opacity = '1';
}

// Panggil di akhir selectSection() atau pantau perubahan DOM
const _origSelectSection = window.selectSection;
window.selectSection = function (sectionKey) {
  _origSelectSection(sectionKey);
  requestAnimationFrame(syncSidebarPill);
};

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(syncSidebarPill, 150);
});
window.addEventListener('resize', syncSidebarPill);