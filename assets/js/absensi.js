// ============================================================================
// MODUL REKAP ABSENSI KARYAWAN (SDM) - RS CIKARANG MEDIKA
// Terhubung ke Google Drive API (Apps Script) & Pengaturan Server
// Terintegrasi langsung di Portal RS (Tanpa Popup / Iframe)
// ============================================================================

const ABSENSI_API_URL = 'https://script.google.com/macros/s/AKfycbxS8ibHyYs513J3wrg7WmDOBA4-Z_pQPR0ThuuWsKChx-MIx0Brb31ZBFIdGhKZ6KXM8w/exec';
const ABSENSI_DRIVE_FOLDER_URL = '#'; // Ganti dengan URL Folder Google Drive Scanlog IT

const ABSENSI_TOLERANSI = 0;

let absensiState = {
    importedFiles: [],
  allRawFiles: [],       // <--- Simpan semua raw HTML dari Drive di memori
  selectedFileIds: [],   // <--- Daftar ID file yang dicentang user
  dataLoadedFromPicker: false, // <--- Penanda apakah user sudah klik "Tampilkan"
  tab: 'rekap', // 'rekap' | 'periode' | 'pengaturan'
  masterDB: {},
  karuData: JSON.parse(localStorage.getItem('karuData_v2')) || {},
  unitHours: JSON.parse(localStorage.getItem('unitHours_v2')) || {},
  karHours: JSON.parse(localStorage.getItem('karHours_v2')) || {},
  karuHours: JSON.parse(localStorage.getItem('karuHours_v2')) || {},
  importedFiles: [],
  lastFileSignature: '',
  syncedAt: 'Menghubungkan...',
  isSyncing: false,
  hasError: false,
  hasInitialSynced: false,
  // Filter Rekap
  selectedUnit: '',
  selectedName: '',
  mainStartDate: '',
  mainEndDate: '',
  // Filter Periode
  reportStartDate: '',
  reportEndDate: '',
  reportUnit: '',
  reportName: '',
  reportRows: [],
  reportGenerated: false
};

let absensiPollTimer = null;

function saveAbsensiSettingsLocal() {
  localStorage.setItem('karuData_v2', JSON.stringify(absensiState.karuData));
  localStorage.setItem('unitHours_v2', JSON.stringify(absensiState.unitHours));
  localStorage.setItem('karHours_v2', JSON.stringify(absensiState.karHours));
  localStorage.setItem('karuHours_v2', JSON.stringify(absensiState.karuHours));
}

async function syncAbsensiSettingsToServer() {
  if (!ABSENSI_API_URL) return;
  try {
    await fetch(ABSENSI_API_URL, {
      method: 'POST',
      body: JSON.stringify({
        type: 'save_settings',
        karuData: absensiState.karuData,
        unitHours: absensiState.unitHours,
        karHours: absensiState.karHours,
        karuHours: absensiState.karuHours
      })
    });
  } catch (e) {
    console.warn('Gagal sinkron pengaturan absensi ke server:', e);
  }
}

// ============================================================================
// HELPERS
// ============================================================================
function absClean(t) {
  return String(t || '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

function absFmt(m) {
  const a = Math.abs(m);
  const j = Math.floor(a / 60);
  const mn = a % 60;
  return (m < 0 ? '-' : '') + (j > 0 ? j + 'j ' : '') + mn + 'm';
}

function absGetAllUnits() {
  return [...new Set(Object.values(absensiState.masterDB).map(v => v.unit))].sort();
}

function absIsKaru(nama) {
  return Object.values(absensiState.karuData).some(arr => arr.includes(nama));
}

function absKaruUnit(nama) {
  for (const [unit, arr] of Object.entries(absensiState.karuData)) {
    if (arr.includes(nama)) return unit;
  }
  return null;
}

function absGetStdMins(nama, unit, tglStr) {
  let isSabtu = false;
  if (tglStr) {
    const p = tglStr.split('-');
    const d = new Date(p[2], p[1] - 1, p[0]);
    isSabtu = d.getDay() === 6;
  }

  // 1. PRIORITAS UTAMA: Custom per Karyawan (Override dari tab Karu & Jam Kerja)
  if (absensiState.karHours[nama] && absensiState.karHours[nama] > 0) {
    return absensiState.karHours[nama];
  }

  // 2. PRIORITAS KEDUA: Jam khusus Karu (jika terdaftar sebagai Karu)
  if (absIsKaru(nama)) {
    if (isSabtu) return 240; // Sabtu 4 jam (hapus baris ini jika Sabtu juga 8 jam)
    return absensiState.karuHours[nama] || 480;
  }

  // 3. PRIORITAS KETIGA: Override per Unit (opsional, jika diisi manual)
  if (absensiState.unitHours[unit] && absensiState.unitHours[unit] > 0) {
    return absensiState.unitHours[unit];
  }

  // 4. DEFAULT ALL KARYAWAN: 8 Jam (480 menit)
  return isSabtu ? 240 : 480; // Ganti jadi `return 480;` jika Sabtu juga mau 8 jam
}

function absGetLabel(nama, unit, tglStr) {
  const m = absGetStdMins(nama, unit, tglStr);
  if (absIsKaru(nama)) {
    let isSabtu = false;
    if (tglStr) {
      const p = tglStr.split('-');
      isSabtu = new Date(p[2], p[1] - 1, p[0]).getDay() === 6;
    }
    return isSabtu ? 'Karu (Sabtu 4j)' : `Karu (${m / 60}j)`;
  }
  if (m === 720) return '12 Jam';
  return m % 60 === 0 ? `${m / 60}j` : absFmt(m);
}

function absHitung(msk, plg, stdMins) {
  if (!plg || plg === '-') return { ks: 'Belum Scan', ls: '0m', k: 0, l: 0 };
  const toM = s => {
    const p = s.split(':');
    return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
  };
  let d = toM(plg) - toM(msk);
  if (d < 0) d += 1440;
  if (Math.abs(d - stdMins) <= ABSENSI_TOLERANSI) d = stdMins;
  const l = d > stdMins ? d - stdMins : 0;
  const k = d < stdMins ? stdMins - d : 0;
  return { ks: k > 0 ? absFmt(k) : '0m', ls: l > 0 ? absFmt(l) : '0m', k, l };
}

function absGetDateRange(customStart, customEnd) {
  const allDates = [];
  Object.values(absensiState.masterDB).forEach(u => {
    Object.keys(u.logs).forEach(t => allDates.push(t));
  });
  if (allDates.length === 0) return [];

  const parseDate = (str) => {
    const p = str.split('-');
    return new Date(p[2], p[1] - 1, p[0]);
  };
  allDates.sort((a, b) => parseDate(a) - parseDate(b));

  let start = customStart ? new Date(customStart) : parseDate(allDates[0]);
  let end = customEnd ? new Date(customEnd) : parseDate(allDates[allDates.length - 1]);

  const result = [];
  const current = new Date(start);
  while (current <= end) {
    const dd = String(current.getDate()).padStart(2, '0');
    const mm = String(current.getMonth() + 1).padStart(2, '0');
    const yyyy = current.getFullYear();
    result.push(`${dd}-${mm}-${yyyy}`);
    current.setDate(current.getDate() + 1);
  }
  return result;
}

// ============================================================================
// PARSER & SYNC GOOGLE DRIVE
// ============================================================================
function parseAbsensiHtmlFiles(rawFiles) {
  const nextDB = {};
  rawFiles.forEach(fileObj => {
    const doc = new DOMParser().parseFromString(fileObj.html, 'text/html');
    doc.querySelectorAll('tr').forEach(row => {
      const cols = row.querySelectorAll('td');
      if (cols.length < 7) return;
      const tgl = absClean(cols[1].innerText);
      const jam = absClean(cols[2].innerText).substring(0, 5);
      const nama = absClean(cols[5].innerText);
      const unit = absClean(cols[6].innerText);

      if (!nama || nama === 'Nama') return;
      if (!nextDB[nama]) nextDB[nama] = { unit, logs: {} };
      if (!nextDB[nama].logs[tgl]) nextDB[nama].logs[tgl] = [];
      if (!nextDB[nama].logs[tgl].includes(jam)) {
        nextDB[nama].logs[tgl].push(jam);
      }
    });
  });
  absensiState.masterDB = nextDB;
}

async function fetchAbsensiDrive(isManual = false) {
  if (!ABSENSI_API_URL) return;
  absensiState.isSyncing = true;
  if (isManual) renderAbsensiWorkspace();

  try {
    const res = await fetch(`${ABSENSI_API_URL}?action=sync&t=${Date.now()}`);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Gagal membaca folder Drive');

    const signature = (data.files || []).map(f => `${f.id}:${f.lastUpdatedMs}`).join('|') + JSON.stringify(data.settings || {});

    if (data.settings) {
      if (Object.keys(data.settings.karuData || {}).length > 0) absensiState.karuData = data.settings.karuData;
      if (Object.keys(data.settings.unitHours || {}).length > 0) absensiState.unitHours = data.settings.unitHours;
      if (Object.keys(data.settings.karHours || {}).length > 0) absensiState.karHours = data.settings.karHours;
      if (Object.keys(data.settings.karuHours || {}).length > 0) absensiState.karuHours = data.settings.karuHours;
      saveAbsensiSettingsLocal();
    }

    absensiState.importedFiles = data.files || [];
    absensiState.syncedAt = data.syncedAt || new Date().toLocaleTimeString('id-ID');
    absensiState.hasError = false;
    absensiState.hasInitialSynced = true;

    if (signature !== absensiState.lastFileSignature) {
      absensiState.lastFileSignature = signature;
      absensiState.allRawFiles = data.rawFiles || [];

      // Jika user sudah pernah memilih file & masih ada file yg cocok, update datanya
      if (absensiState.dataLoadedFromPicker && absensiState.selectedFileIds.length > 0) {
        const filteredRaw = absensiState.allRawFiles.filter(f =>
          absensiState.selectedFileIds.includes(String(f.id || f.name))
        );
        parseAbsensiHtmlFiles(filteredRaw);
      }
    }

    if (isManual && typeof showToast === 'function') {
      showToast(`Sinkron berhasil (${absensiState.importedFiles.length} file HTML)`, 'emerald');
    }
  } catch (err) {
    absensiState.hasError = true;
    absensiState.syncedAt = 'Gagal terhubung ke Drive';
    if (isManual && typeof showToast === 'function') {
      showToast('Gagal sinkron Absensi: ' + err.message, 'rose');
    }
  } finally {
    absensiState.isSyncing = false;
    renderAbsensiWorkspace();
  }
}

function toggleAbsensiFileSelection(fileKey) {
  const idx = absensiState.selectedFileIds.indexOf(fileKey);
  if (idx >= 0) {
    absensiState.selectedFileIds.splice(idx, 1);
  } else {
    absensiState.selectedFileIds.push(fileKey);
  }
  renderAbsensiWorkspace();
}

function toggleAllAbsensiFiles(selectAll) {
  if (selectAll) {
    absensiState.selectedFileIds = absensiState.importedFiles.map(f => String(f.id || f.name));
  } else {
    absensiState.selectedFileIds = [];
  }
  renderAbsensiWorkspace();
}

function applySelectedAbsensiFiles() {
  if (absensiState.selectedFileIds.length === 0) {
    if (typeof showToast === 'function') showToast('Centang minimal 1 file scanlog terlebih dahulu!', 'amber');
    else alert('Centang minimal 1 file scanlog terlebih dahulu!');
    return;
  }

  const chosenRaw = absensiState.allRawFiles.filter(f =>
    absensiState.selectedFileIds.includes(String(f.id || f.name))
  );

  // Fallback jika rawFiles tidak memiliki properti id (cocokkan berdasarkan nama file)
  const finalRaw = chosenRaw.length > 0
    ? chosenRaw
    : absensiState.allRawFiles.filter((f, idx) => {
        const meta = absensiState.importedFiles[idx];
        return meta && absensiState.selectedFileIds.includes(String(meta.id || meta.name));
      });

  parseAbsensiHtmlFiles(finalRaw);
  absensiState.dataLoadedFromPicker = true;
  absensiState.selectedUnit = '';
  absensiState.selectedName = '';
  renderAbsensiWorkspace();

  if (typeof showToast === 'function') {
    showToast(`Menampilkan data dari ${absensiState.selectedFileIds.length} file terpilih.`, 'emerald');
  }
}

// ============================================================================
// ENTRY POINT DARI PORTAL RS
// ============================================================================
function openAbsensiWorkspace(defaultTab = 'rekap') {
  absensiState.tab = defaultTab;
  if (typeof selectSection === 'function' && currentSection !== 'absensi-workspace') {
    selectSection('absensi-workspace');
  } else {
    renderAbsensiWorkspace();
  }
  fetchAbsensiDrive(false);

  if (absensiPollTimer) clearInterval(absensiPollTimer);
  absensiPollTimer = setInterval(() => {
    if (!document.hidden && typeof currentSection !== 'undefined' && currentSection === 'absensi-workspace') {
      fetchAbsensiDrive(false);
    } else if (typeof currentSection !== 'undefined' && currentSection !== 'absensi-workspace') {
      clearInterval(absensiPollTimer);
      absensiPollTimer = null;
    }
  }, 30000);
}

function switchAbsensiTab(tabName) {
  absensiState.tab = tabName;
  renderAbsensiWorkspace();
}

// ============================================================================
// RENDER UTAMA
// ============================================================================
function renderAbsensiWorkspace() {
  const container = document.getElementById('workspace-container');
  if (!container) return;

  if (!absensiState.hasInitialSynced && !absensiState.isSyncing) {
    fetchAbsensiDrive(false);
  }

  const t = absensiState.tab;
  const totalKaryawan = Object.keys(absensiState.masterDB).length;
  const totalFile = absensiState.importedFiles.length;

  const headerHtml = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div class="inline-flex p-1.5 rounded-2xl theme-switcher shadow-sm gap-1">
        <button type="button" onclick="switchAbsensiTab('rekap')"
          class="ios-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${t === 'rekap' ? 'bg-slate-900 text-white shadow-md' : ''}"
          style="${t !== 'rekap' ? 'color: var(--text-secondary)' : ''}">
          <i data-lucide="fingerprint" class="w-4 h-4 ${t === 'rekap' ? 'text-emerald-400' : 'text-emerald-600'}"></i>
          <span>Rekap Harian (${totalKaryawan})</span>
        </button>
        <button type="button" onclick="switchAbsensiTab('periode')"
          class="ios-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${t === 'periode' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25' : ''}"
          style="${t !== 'periode' ? 'color: var(--text-secondary)' : ''}">
          <i data-lucide="calendar-range" class="w-4 h-4"></i>
          <span>Laporan Periode (HRD)</span>
        </button>
        <button type="button" onclick="switchAbsensiTab('pengaturan')"
          class="ios-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${t === 'pengaturan' ? 'bg-amber-600 text-white shadow-md shadow-amber-600/25' : ''}"
          style="${t !== 'pengaturan' ? 'color: var(--text-secondary)' : ''}">
          <i data-lucide="settings-2" class="w-4 h-4"></i>
          <span>Karu & Jam Kerja</span>
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="px-3 py-1.5 rounded-xl bg-slate-500/10 text-[11px] font-semibold flex items-center gap-1.5" style="color: var(--text-secondary)">
          <span class="w-2 h-2 rounded-full ${absensiState.hasError ? 'bg-rose-500' : 'bg-emerald-500 animate-pulse'}"></span>
          <span>${totalFile} File • ${absensiState.syncedAt}</span>
        </div>
        <button type="button" onclick="fetchAbsensiDrive(true)"
          class="ios-btn sec-btn px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5 ${absensiState.isSyncing ? 'animate-spin text-amber-600' : 'text-sky-600'}"></i>
          <span>Sync</span>
        </button>
        <button type="button" onclick="openAbsensiFlappyModal()"
          class="ios-btn sec-btn px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 text-amber-600">
          <i data-lucide="gamepad-2" class="w-3.5 h-3.5"></i>
          <span class="hidden sm:inline">Game</span>
        </button>
        <button type="button" onclick="selectSection('sdm')"
          class="ios-btn sec-btn px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5">
          <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
          <span>Kembali</span>
        </button>
      </div>
    </div>
  `;

  let bodyHtml = '';
  if (!absensiState.hasInitialSynced && absensiState.isSyncing && totalKaryawan === 0) {
    bodyHtml = `
      <div class="glass-card no-lift rounded-3xl p-12 text-center space-y-3">
        <div class="inline-block w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
        <p class="text-sm font-extrabold" style="color: var(--text-primary)">Memuat Data Scanlog dari Google Drive...</p>
        <p class="text-xs" style="color: var(--text-muted)">Membaca file HTML absensi terbaru dari folder IT.</p>
      </div>
    `;
  } else if (t === 'rekap') {
    bodyHtml = renderAbsensiFilePickerHtml() + (absensiState.dataLoadedFromPicker ? renderAbsensiRekapHtml() : '');
  } else if (t === 'periode') {
    bodyHtml = renderAbsensiFilePickerHtml() + (absensiState.dataLoadedFromPicker ? renderAbsensiPeriodeHtml() : '');
  } else {
    bodyHtml = renderAbsensiPengaturanHtml();
  }

  container.innerHTML = headerHtml + bodyHtml;
  if (typeof lucide !== 'undefined') lucide.createIcons({ root: container });
}

// ============================================================================
// TAB 1: REKAP HARIAN
// ============================================================================
function renderAbsensiRekapHtml() {
  const units = absGetAllUnits();
  const names = Object.keys(absensiState.masterDB).sort().filter(n =>
    !absensiState.selectedUnit || absensiState.masterDB[n].unit === absensiState.selectedUnit
  );

  const unitOpts = units.map(u => `<option value="${u}" ${absensiState.selectedUnit === u ? 'selected' : ''}>${u}</option>`).join('');
  const nameOpts = names.map(n => `<option value="${n}" ${absensiState.selectedName === n ? 'selected' : ''}>${n}</option>`).join('');

  const fullDateRange = absGetDateRange(absensiState.mainStartDate, absensiState.mainEndDate);

  let infoStripHtml = '';
  let tableRowsHtml = '';

  if (absensiState.selectedName && absensiState.masterDB[absensiState.selectedName]) {
    const nama = absensiState.selectedName;
    const u = absensiState.masterDB[nama];
    const isK = absIsKaru(nama);
    let totalHadir = 0;
    fullDateRange.forEach(t => { if (u.logs[t] && u.logs[t].length > 0) totalHadir++; });

    infoStripHtml = `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <div class="p-3 rounded-2xl bg-slate-500/10">
          <p class="text-[10px] font-bold uppercase" style="color: var(--text-muted)">Unit Kerja</p>
          <p class="text-xs font-extrabold mt-0.5" style="color: var(--text-primary)">${u.unit}</p>
        </div>
        <div class="p-3 rounded-2xl bg-slate-500/10">
          <p class="text-[10px] font-bold uppercase" style="color: var(--text-muted)">Aturan Jam</p>
          <p class="text-xs font-extrabold text-sky-600 mt-0.5">${absGetLabel(nama, u.unit, fullDateRange[0])}</p>
        </div>
        <div class="p-3 rounded-2xl bg-slate-500/10">
          <p class="text-[10px] font-bold uppercase" style="color: var(--text-muted)">Kehadiran</p>
          <p class="text-xs font-extrabold text-emerald-600 mt-0.5">${totalHadir} Hari</p>
        </div>
        <div class="p-3 rounded-2xl bg-slate-500/10">
          <p class="text-[10px] font-bold uppercase" style="color: var(--text-muted)">Status Jabatan</p>
          <p class="text-xs font-extrabold mt-0.5 ${isK ? 'text-orange-600' : ''}" style="${!isK ? 'color: var(--text-primary)' : ''}">
            ${isK ? `✦ KARU ${absKaruUnit(nama) || u.unit}` : 'Staf'}
          </p>
        </div>
      </div>
    `;

    tableRowsHtml = fullDateRange.map(t => {
      const hari = new Date(t.split('-').reverse().join('-')).toLocaleDateString('id-ID', { weekday: 'long' });
      const isSabtu = hari === 'Sabtu';
      const std = absGetStdMins(nama, u.unit, t);
      const stdLabel = std % 60 === 0 ? `${std / 60}j` : absFmt(std);

      if (u.logs[t] && u.logs[t].length > 0) {
        const lgs = u.logs[t].slice().sort();
        const m = lgs[0];
        const p = lgs.length > 1 ? lgs[lgs.length - 1] : '-';
        const r = absHitung(m, p, std);
        return `
          <tr class="text-center text-xs hover:bg-slate-500/5">
            <td class="px-4 py-2.5 text-left font-semibold" style="color: var(--text-primary)">
              <span class="${isSabtu ? 'text-orange-600' : 'text-sky-600'} font-extrabold">${hari}</span>, ${t}
            </td>
            <td class="px-3 py-2.5 font-bold text-emerald-600">${m}</td>
            <td class="px-3 py-2.5 font-bold text-sky-600">${p}</td>
            <td class="px-3 py-2.5"><span class="px-2 py-0.5 rounded-lg bg-sky-500/10 text-sky-700 font-bold text-[10px]">${stdLabel}</span></td>
            <td class="px-3 py-2.5 font-bold text-rose-600 bg-rose-500/5">${r.ks}</td>
            <td class="px-3 py-2.5 font-bold text-emerald-700 bg-emerald-500/5">${r.ls}</td>
          </tr>
        `;
      }
      return `
        <tr class="text-center text-xs italic opacity-70 bg-slate-500/5">
          <td class="px-4 py-2.5 text-left font-semibold" style="color: var(--text-secondary)">
            <span class="${isSabtu ? 'text-orange-500' : ''}">${hari}</span>, ${t}
          </td>
          <td class="px-3 py-2.5">—</td>
          <td class="px-3 py-2.5">—</td>
          <td class="px-3 py-2.5"><span class="px-2 py-0.5 rounded-lg bg-slate-500/10 font-bold text-[10px]">${stdLabel}</span></td>
          <td class="px-3 py-2.5 font-bold text-rose-500 text-[10px] uppercase">Mangkir / Libur</td>
          <td class="px-3 py-2.5">0m</td>
        </tr>
      `;
    }).join('');
  } else if (absensiState.selectedUnit) {
    const unit = absensiState.selectedUnit;
    const allInUnit = Object.keys(absensiState.masterDB)
      .filter(n => absensiState.masterDB[n].unit === unit)
      .sort((a, b) => (absIsKaru(a) ? 0 : 1) - (absIsKaru(b) ? 0 : 1) || a.localeCompare(b));

    tableRowsHtml = allInUnit.map(nama => {
      const u = absensiState.masterDB[nama];
      const isK = absIsKaru(nama);
      const jamStd = absGetStdMins(nama, unit, fullDateRange[0]);
      const jamLabel = jamStd % 60 === 0 ? `${jamStd / 60}j` : absFmt(jamStd);
      const groupHead = `
        <tr class="bg-slate-800 text-white text-[10px] font-extrabold uppercase tracking-wider">
          <td colspan="6" class="px-4 py-2">
            <span>${nama}</span>
            ${isK ? '<span class="ml-2 px-2 py-0.5 rounded bg-orange-500 text-white text-[9px]">✦ KARU</span>' : ''}
            <span class="ml-2 px-2 py-0.5 rounded bg-white/15 text-sky-200 text-[9px]">${jamLabel}/hari</span>
          </td>
        </tr>
      `;
      const rows = fullDateRange.map(t => {
        const hari = new Date(t.split('-').reverse().join('-')).toLocaleDateString('id-ID', { weekday: 'long' });
        const isSabtu = hari === 'Sabtu';
        const std = absGetStdMins(nama, unit, t);
        const stdHere = std % 60 === 0 ? `${std / 60}j` : absFmt(std);

        if (u.logs[t] && u.logs[t].length > 0) {
          const lgs = u.logs[t].slice().sort();
          const m = lgs[0];
          const p = lgs.length > 1 ? lgs[lgs.length - 1] : '-';
          const r = absHitung(m, p, std);
          return `
            <tr class="text-center text-xs hover:bg-slate-500/5">
              <td class="px-6 py-2 text-left font-semibold" style="color: var(--text-primary)">
                <span class="${isSabtu ? 'text-orange-600' : 'text-slate-500'} font-bold">${hari}</span>, ${t}
              </td>
              <td class="px-3 py-2 font-bold text-emerald-600">${m}</td>
              <td class="px-3 py-2 font-bold text-sky-600">${p}</td>
              <td class="px-3 py-2"><span class="px-2 py-0.5 rounded-lg bg-sky-500/10 text-sky-700 font-bold text-[10px]">${stdHere}</span></td>
              <td class="px-3 py-2 font-bold text-rose-600 bg-rose-500/5">${r.ks}</td>
              <td class="px-3 py-2 font-bold text-emerald-700 bg-emerald-500/5">${r.ls}</td>
            </tr>
          `;
        }
        return `
          <tr class="text-center text-xs italic opacity-65 bg-slate-500/5">
            <td class="px-6 py-2 text-left font-semibold">${hari}, ${t}</td>
            <td class="px-3 py-2">—</td>
            <td class="px-3 py-2">—</td>
            <td class="px-3 py-2"><span class="px-2 py-0.5 rounded-lg bg-slate-500/10 font-bold text-[10px]">${stdHere}</span></td>
            <td class="px-3 py-2 font-bold text-rose-500 text-[10px]">Mangkir / Libur</td>
            <td class="px-3 py-2">0m</td>
          </tr>
        `;
      }).join('');
      return groupHead + rows;
    }).join('');
  } else {
    tableRowsHtml = `
      <tr>
        <td colspan="6" class="p-10 text-center text-xs" style="color: var(--text-muted)">
          Pilih <b>Unit</b> atau <b>Karyawan</b> di atas untuk menampilkan detail jam masuk, pulang, kurang, dan lembur.
        </td>
      </tr>
    `;
  }

  return `
    <div class="glass-card no-lift rounded-3xl p-5 space-y-4">
      <div class="flex flex-wrap items-end gap-3">
        <div class="flex-1 min-w-[160px]">
          <label class="block text-[10px] font-bold uppercase mb-1" style="color: var(--text-muted)">Filter Unit</label>
          <select onchange="absensiState.selectedUnit=this.value; absensiState.selectedName=''; renderAbsensiWorkspace();"
            class="form-input w-full px-3 py-2 rounded-xl text-xs font-semibold">
            <option value="">— Semua Unit —</option>
            ${unitOpts}
          </select>
        </div>
        <div class="flex-1 min-w-[180px]">
          <label class="block text-[10px] font-bold uppercase mb-1" style="color: var(--text-muted)">Pilih Karyawan</label>
          <select onchange="absensiState.selectedName=this.value; renderAbsensiWorkspace();"
            class="form-input w-full px-3 py-2 rounded-xl text-xs font-semibold">
            <option value="">— Pilih Karyawan —</option>
            ${nameOpts}
          </select>
        </div>
        <div class="flex items-center gap-1.5">
          <div>
            <label class="block text-[10px] font-bold uppercase mb-1" style="color: var(--text-muted)">Dari</label>
            <input type="date" value="${absensiState.mainStartDate}" onchange="absensiState.mainStartDate=this.value; renderAbsensiWorkspace();"
              class="form-input px-2.5 py-2 rounded-xl text-xs font-semibold" />
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase mb-1" style="color: var(--text-muted)">Sampai</label>
            <input type="date" value="${absensiState.mainEndDate}" onchange="absensiState.mainEndDate=this.value; renderAbsensiWorkspace();"
              class="form-input px-2.5 py-2 rounded-xl text-xs font-semibold" />
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="exportAbsensiAction('excel')"
            class="ios-btn px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm">
            <i data-lucide="file-spreadsheet" class="w-3.5 h-3.5"></i>
            <span>Excel</span>
          </button>
          <button type="button" onclick="exportAbsensiAction('pdf')"
            class="ios-btn px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm">
            <i data-lucide="file-text" class="w-3.5 h-3.5"></i>
            <span>PDF</span>
          </button>
        </div>
      </div>

      ${infoStripHtml}

      <div class="overflow-x-auto overflow-y-auto max-h-[520px] rounded-2xl border" style="border-color: var(--table-border)">
        <table class="w-full text-left border-collapse" style="min-width: 680px;">
          <thead class="sticky top-0 z-10 backdrop-blur-md bg-slate-900 text-white text-[10px] font-extrabold uppercase tracking-wider">
            <tr>
              <th class="px-4 py-3 text-left">Karyawan / Tanggal</th>
              <th class="px-3 py-3 text-center">Masuk</th>
              <th class="px-3 py-3 text-center">Pulang</th>
              <th class="px-3 py-3 text-center">Jam Std</th>
              <th class="px-3 py-3 text-center bg-rose-900">Kurang</th>
              <th class="px-3 py-3 text-center bg-emerald-900">Lembur</th>
            </tr>
          </thead>
          <tbody class="divide-y" style="border-color: var(--table-border)">
            ${tableRowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderAbsensiFilePickerHtml() {
  const files = absensiState.importedFiles;
  const selCount = absensiState.selectedFileIds.length;

  const listHtml = files.length
    ? files.map(f => {
        const key = String(f.id || f.name);
        const checked = absensiState.selectedFileIds.includes(key);
        return `
          <label class="flex items-center justify-between gap-3 p-3 rounded-2xl border cursor-pointer transition
            ${checked ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-slate-500/5 border-slate-400/20 hover:bg-slate-500/10'}">
            <div class="flex items-center gap-3 min-w-0">
              <input type="checkbox" ${checked ? 'checked' : ''}
                onchange="toggleAbsensiFileSelection('${key.replace(/'/g, "\\'")}')"
                class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 shrink-0" />
              <div class="min-w-0">
                <p class="text-xs font-bold truncate" style="color: var(--text-primary)">📄 ${f.name}</p>
                <p class="text-[10px]" style="color: var(--text-muted)">Diperbarui: ${f.date || '-'}</p>
              </div>
            </div>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0
              ${checked ? 'bg-emerald-600 text-white' : 'bg-slate-500/10'}"
              style="${!checked ? 'color: var(--text-muted)' : ''}">
              ${checked ? 'Dipilih' : 'Pilih'}
            </span>
          </label>
        `;
      }).join('')
    : `<div class="p-6 text-center text-xs italic" style="color: var(--text-muted)">
        ${absensiState.isSyncing ? 'Sedang memindai folder Google Drive...' : 'Tidak ada file .html ditemukan di folder Google Drive.'}
      </div>`;

  return `
    <div class="glass-card no-lift rounded-3xl p-5 mb-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style="border-color: var(--card-divider)">
        <div>
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
            1. Pilih File Scanlog Google Drive (${files.length} Berkas Ditemukan)
          </h4>
          <p class="text-[11px] mt-0.5" style="color: var(--text-muted)">
            Centang 1 atau lebih file HTML yang ingin digabung & ditampilkan agar loading lebih cepat.
          </p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="toggleAllAbsensiFiles(true)"
            class="ios-btn sec-btn px-3 py-1.5 rounded-xl text-[11px] font-bold">Pilih Semua</button>
          <button type="button" onclick="toggleAllAbsensiFiles(false)"
            class="ios-btn sec-btn px-3 py-1.5 rounded-xl text-[11px] font-bold">Reset</button>
          <button type="button" onclick="applySelectedAbsensiFiles()"
            class="ios-btn px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5">
            <i data-lucide="play" class="w-3.5 h-3.5"></i>
            <span>Tampilkan (${selCount})</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
        ${listHtml}
      </div>
    </div>
  `;
}

// ============================================================================
// TAB 2: LAPORAN AKUMULASI PERIODE (HRD)
// ============================================================================
function renderAbsensiPeriodeHtml() {
  const units = absGetAllUnits();
  const names = Object.keys(absensiState.masterDB).sort().filter(n =>
    !absensiState.reportUnit || absensiState.masterDB[n].unit === absensiState.reportUnit
  );

  const unitOpts = units.map(u => `<option value="${u}" ${absensiState.reportUnit === u ? 'selected' : ''}>${u}</option>`).join('');
  const nameOpts = names.map(n => `<option value="${n}" ${absensiState.reportName === n ? 'selected' : ''}>${n}</option>`).join('');

  let rowsHtml = '';
  if (!absensiState.reportGenerated) {
    rowsHtml = `<tr><td colspan="8" class="p-8 text-center text-xs" style="color: var(--text-muted)">Pilih rentang tanggal lalu klik <b>Generate Laporan</b>.</td></tr>`;
  } else if (absensiState.reportRows.length === 0) {
    rowsHtml = `<tr><td colspan="8" class="p-8 text-center text-xs" style="color: var(--text-muted)">Tidak ada data pada periode tersebut.</td></tr>`;
  } else {
    let lastUnit = '';
    rowsHtml = absensiState.reportRows.map(row => {
      let head = '';
      if (row.unit !== lastUnit) {
        lastUnit = row.unit;
        head = `<tr class="bg-slate-500/10"><td colspan="8" class="px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider" style="color: var(--text-secondary)">${row.unit}</td></tr>`;
      }
      const net = row.tl - row.tk;
      const stdM = absGetStdMins(row.nama, row.unit, null);
      const stdLabel = stdM % 60 === 0 ? `${stdM / 60}j` : absFmt(stdM);
      return `${head}
        <tr class="text-center text-xs hover:bg-slate-500/5">
          <td class="px-4 py-2.5 text-left font-bold" style="color: var(--text-primary)">${row.nama} ${row.isKaru ? '<span class="text-orange-600">✦</span>' : ''}</td>
          <td class="px-2 py-2.5 text-[10px] uppercase font-bold" style="color: var(--text-muted)">${row.unit}</td>
          <td class="px-2 py-2.5">${row.isKaru ? '<span class="px-2 py-0.5 rounded bg-orange-500/15 text-orange-700 font-bold text-[10px]">Karu</span>' : '—'}</td>
          <td class="px-2 py-2.5"><span class="px-2 py-0.5 rounded bg-sky-500/10 text-sky-700 font-bold text-[10px]">${stdLabel}</span></td>
          <td class="px-2 py-2.5 font-semibold">${row.hadir} Hari</td>
          <td class="px-2 py-2.5 font-bold text-rose-600">${absFmt(row.tk)}</td>
          <td class="px-2 py-2.5 font-bold text-emerald-600">${absFmt(row.tl)}</td>
          <td class="px-3 py-2.5 font-extrabold bg-indigo-500/10 ${net >= 0 ? 'text-indigo-600' : 'text-orange-600'}">${absFmt(net)}</td>
        </tr>
      `;
    }).join('');
  }

  return `
    <div class="glass-card no-lift rounded-3xl p-5 space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input type="date" value="${absensiState.reportStartDate}" onchange="absensiState.reportStartDate=this.value" class="form-input px-3 py-2 rounded-xl text-xs font-semibold" />
        <input type="date" value="${absensiState.reportEndDate}" onchange="absensiState.reportEndDate=this.value" class="form-input px-3 py-2 rounded-xl text-xs font-semibold" />
        <select onchange="absensiState.reportUnit=this.value; absensiState.reportName=''; renderAbsensiWorkspace();" class="form-input px-3 py-2 rounded-xl text-xs font-semibold">
          <option value="">— Semua Unit —</option>
          ${unitOpts}
        </select>
        <select onchange="absensiState.reportName=this.value" class="form-input px-3 py-2 rounded-xl text-xs font-semibold">
          <option value="">— Semua Karyawan —</option>
          ${nameOpts}
        </select>
        <button type="button" onclick="generateAbsensiPeriodReport()"
          class="ios-btn px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20">
          Generate Laporan
        </button>
      </div>

      <div class="overflow-x-auto overflow-y-auto max-h-[520px] rounded-2xl border" style="border-color: var(--table-border)">
        <table class="w-full text-left border-collapse" style="min-width: 700px;">
          <thead class="sticky top-0 z-10 backdrop-blur-md bg-indigo-600 text-white text-[10px] font-extrabold uppercase tracking-wider text-center">
            <tr>
              <th class="px-4 py-3 text-left">Nama Karyawan</th>
              <th class="px-2 py-3">Unit</th>
              <th class="px-2 py-3">Karu</th>
              <th class="px-2 py-3">Jam Std</th>
              <th class="px-2 py-3">Hadir</th>
              <th class="px-2 py-3">Kurang</th>
              <th class="px-2 py-3">Lembur</th>
              <th class="px-3 py-3 bg-indigo-800">Net Lembur</th>
            </tr>
          </thead>
          <tbody class="divide-y" style="border-color: var(--table-border)">
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function generateAbsensiPeriodReport() {
  const s = absensiState.reportStartDate;
  const e = absensiState.reportEndDate;
  if (!s || !e) {
    if (typeof showToast === 'function') showToast('Pilih tanggal awal dan akhir dulu!', 'amber');
    else alert('Pilih tanggal awal dan akhir dulu!');
    return;
  }
  const dS = new Date(s);
  const dE = new Date(e);
  const rows = [];

  Object.keys(absensiState.masterDB).sort().forEach(nama => {
    const u = absensiState.masterDB[nama];
    if (absensiState.reportUnit && u.unit !== absensiState.reportUnit) return;
    if (absensiState.reportName && nama !== absensiState.reportName) return;

    let tk = 0, tl = 0, hadir = 0;
    Object.keys(u.logs).forEach(t => {
      const [dd, mm, yy] = t.split('-').map(Number);
      const ld = new Date(yy, mm - 1, dd);
      if (ld >= dS && ld <= dE) {
        hadir++;
        const lgs = u.logs[t].slice().sort();
        const std = absGetStdMins(nama, u.unit, t);
        const r = absHitung(lgs[0], lgs.length > 1 ? lgs[lgs.length - 1] : null, std);
        tk += r.k;
        tl += r.l;
      }
    });
    if (hadir > 0) {
      rows.push({ nama, unit: u.unit, tk, tl, hadir, isKaru: absIsKaru(nama) });
    }
  });

  rows.sort((a, b) => a.unit.localeCompare(b.unit) || (a.isKaru ? 0 : 1) - (b.isKaru ? 0 : 1) || a.nama.localeCompare(b.nama));
  absensiState.reportRows = rows;
  absensiState.reportGenerated = true;
  renderAbsensiWorkspace();
}

// ============================================================================
// TAB 3: PENGATURAN KARU, JAM KERJA & FILE DRIVE
// ============================================================================
function renderAbsensiPengaturanHtml() {
  const units = absGetAllUnits();
  const allNames = Object.keys(absensiState.masterDB).sort();
  const karuNames = [...new Set(Object.values(absensiState.karuData).flat())].sort();

  const filesHtml = absensiState.importedFiles.length
    ? absensiState.importedFiles.map(f => `
      <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-sky-500/10 text-xs">
        <span class="font-semibold truncate" style="color: var(--text-primary)">📄 ${f.name}</span>
        <span class="text-[10px] shrink-0 ml-2" style="color: var(--text-muted)">${f.date}</span>
      </div>
    `).join('')
    : `<p class="text-xs italic" style="color: var(--text-muted)">Belum ada file .html di folder Google Drive.</p>`;

  const karuListHtml = Object.keys(absensiState.karuData).sort().map(unit => {
    const arr = absensiState.karuData[unit] || [];
    if (!arr.length) return '';
    return `
      <div class="p-3 rounded-xl bg-orange-500/10 border border-orange-500/25 space-y-2">
        <p class="text-[10px] font-extrabold uppercase text-orange-700">Unit: ${unit}</p>
        <div class="flex flex-wrap gap-1.5">
          ${arr.map((n, i) => `
            <span class="px-2.5 py-1 rounded-lg bg-white/80 text-orange-800 border border-orange-300 text-[11px] font-bold flex items-center gap-1.5">
              ✦ ${n}
              <button type="button" onclick="removeAbsensiKaru('${unit.replace(/'/g, "\\'")}', ${i})" class="text-rose-500 font-extrabold">×</button>
            </span>
          `).join('')}
        </div>
      </div>
    `;
  }).join('') || `<p class="text-xs italic" style="color: var(--text-muted)">Belum ada Karu ditambahkan.</p>`;

  const unitHoursHtml = units.map(unit => {
    const cur = absensiState.unitHours[unit] ? absensiState.unitHours[unit] / 60 : '';
    return `
      <div class="flex items-center justify-between gap-2 text-xs">
        <span class="font-semibold truncate" style="color: var(--text-primary)">${unit}</span>
        <input type="number" step="0.5" min="1" max="24" value="${cur}" placeholder="jam" data-unit="${unit}"
          class="abs-unit-hr form-input w-20 px-2 py-1 rounded-lg text-center text-xs font-bold" />
      </div>
    `;
  }).join('');

  const karuHoursHtml = karuNames.length ? karuNames.map(nama => {
    const cur = absensiState.karuHours[nama] !== undefined ? absensiState.karuHours[nama] / 60 : 8;
    return `
      <div class="flex items-center justify-between gap-2 text-xs">
        <span class="font-bold text-orange-700 truncate">✦ ${nama}</span>
        <input type="number" step="0.5" min="1" max="24" value="${cur}" data-nama="${nama}"
          class="abs-karu-hr form-input w-20 px-2 py-1 rounded-lg text-center text-xs font-bold" />
      </div>
    `;
  }).join('') : `<p class="text-xs italic" style="color: var(--text-muted)">Belum ada Karu.</p>`;

  const karHoursHtml = allNames.filter(n => !absIsKaru(n)).map(nama => {
    const cur = absensiState.karHours[nama] ? absensiState.karHours[nama] / 60 : '';
    return `
      <div class="flex items-center justify-between gap-2 text-xs">
        <span class="truncate" style="color: var(--text-secondary)">${nama} <span class="text-[10px] opacity-60">(${absensiState.masterDB[nama].unit})</span></span>
        <input type="number" step="0.5" min="1" max="24" value="${cur}" placeholder="—" data-nama="${nama}"
          class="abs-kar-hr form-input w-20 px-2 py-1 rounded-lg text-center text-xs font-bold" />
      </div>
    `;
  }).join('');

  return `
    <div class="space-y-5">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div class="glass-card no-lift rounded-3xl p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-sky-600">File Scanlog Google Drive</h4>
            ${ABSENSI_DRIVE_FOLDER_URL !== '#' ? `<a href="${ABSENSI_DRIVE_FOLDER_URL}" target="_blank" class="ios-btn sec-btn px-3 py-1.5 rounded-xl text-[11px] font-bold">Buka Folder</a>` : ''}
          </div>
          <div class="space-y-1.5 max-h-48 overflow-y-auto">${filesHtml}</div>
        </div>

        <div class="glass-card no-lift rounded-3xl p-5 space-y-3">
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-orange-600">Pengaturan Kepala Ruang (Karu)</h4>
          <div class="flex flex-wrap gap-2">
            <select id="abs-add-karu-name" class="form-input flex-1 min-w-[160px] px-3 py-2 rounded-xl text-xs font-semibold">
              <option value="">— Pilih Karyawan —</option>
              ${allNames.map(n => `<option value="${n}">${n} (${absensiState.masterDB[n].unit})</option>`).join('')}
            </select>
            <button type="button" onclick="addAbsensiKaru()" class="ios-btn px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold">+ Tambah Karu</button>
          </div>
          <div class="space-y-2 max-h-48 overflow-y-auto">${karuListHtml}</div>
        </div>
      </div>

      <div class="glass-card no-lift rounded-3xl p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-indigo-600">Kustomisasi Jam Kerja (Tersinkron Server)</h4>
          <button type="button" onclick="saveAbsensiHoursFromUI()" class="ios-btn px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">Simpan ke Server</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div class="p-4 rounded-2xl bg-slate-500/5 space-y-2">
            <p class="text-[10px] font-extrabold uppercase" style="color: var(--text-muted)">Default per Unit</p>
            <div class="space-y-2 max-h-60 overflow-y-auto pr-1">${unitHoursHtml}</div>
          </div>
          <div class="p-4 rounded-2xl bg-orange-500/5 border border-orange-500/20 space-y-2">
            <p class="text-[10px] font-extrabold uppercase text-orange-600">Jam Kerja Karu</p>
            <div class="space-y-2 max-h-60 overflow-y-auto pr-1">${karuHoursHtml}</div>
          </div>
          <div class="p-4 rounded-2xl bg-slate-500/5 space-y-2">
            <p class="text-[10px] font-extrabold uppercase" style="color: var(--text-muted)">Override Karyawan</p>
            <div class="space-y-2 max-h-60 overflow-y-auto pr-1">${karHoursHtml}</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function addAbsensiKaru() {
  const sel = document.getElementById('abs-add-karu-name');
  const nama = sel ? sel.value : '';
  if (!nama || !absensiState.masterDB[nama]) return;
  const unit = absensiState.masterDB[nama].unit || 'Umum';
  if (!absensiState.karuData[unit]) absensiState.karuData[unit] = [];
  if (!absensiState.karuData[unit].includes(nama)) {
    absensiState.karuData[unit].push(nama);
    if (!absensiState.karuHours[nama]) absensiState.karuHours[nama] = 480;
    saveAbsensiSettingsLocal();
    renderAbsensiWorkspace();
    await syncAbsensiSettingsToServer();
    if (typeof showToast === 'function') showToast(`${nama} ditambahkan sebagai Karu`, 'emerald');
  }
}

async function removeAbsensiKaru(unit, idx) {
  if (!absensiState.karuData[unit]) return;
  absensiState.karuData[unit].splice(idx, 1);
  if (absensiState.karuData[unit].length === 0) delete absensiState.karuData[unit];
  saveAbsensiSettingsLocal();
  renderAbsensiWorkspace();
  await syncAbsensiSettingsToServer();
}

async function saveAbsensiHoursFromUI() {
  document.querySelectorAll('.abs-unit-hr').forEach(el => {
    const unit = el.dataset.unit;
    const val = parseFloat(el.value);
    if (!isNaN(val) && val > 0) absensiState.unitHours[unit] = Math.round(val * 60);
    else delete absensiState.unitHours[unit];
  });
  document.querySelectorAll('.abs-karu-hr').forEach(el => {
    const nama = el.dataset.nama;
    const val = parseFloat(el.value);
    if (!isNaN(val) && val > 0) absensiState.karuHours[nama] = Math.round(val * 60);
    else absensiState.karuHours[nama] = 480;
  });
  document.querySelectorAll('.abs-kar-hr').forEach(el => {
    const nama = el.dataset.nama;
    const val = parseFloat(el.value);
    if (!isNaN(val) && val > 0) absensiState.karHours[nama] = Math.round(val * 60);
    else delete absensiState.karHours[nama];
  });
  saveAbsensiSettingsLocal();
  await syncAbsensiSettingsToServer();
  if (typeof showToast === 'function') showToast('Jam kerja disimpan & disinkronkan!', 'emerald');
  else alert('Jam kerja berhasil disimpan!');
}

// ============================================================================
// EXPORT EXCEL & PDF
// ============================================================================
function exportAbsensiAction(type) {
  if (!absensiState.selectedName && !absensiState.selectedUnit) {
    if (typeof showToast === 'function') showToast('Pilih Unit atau Karyawan dulu!', 'amber');
    else alert('Pilih Unit atau Karyawan dulu!');
    return;
  }
  const dateRange = absGetDateRange(absensiState.mainStartDate, absensiState.mainEndDate);
  if (!dateRange.length) return;

  const start = dateRange[0];
  const end = dateRange[dateRange.length - 1];
  const unitLabel = absensiState.selectedUnit || absensiState.masterDB[absensiState.selectedName]?.unit || '-';
  const filename = `Rekap_Absensi_${unitLabel.replace(/\s+/g, '_')}_(${start}_to_${end})`;

  let targetList = absensiState.selectedName
    ? [absensiState.selectedName]
    : Object.keys(absensiState.masterDB).filter(n => absensiState.masterDB[n].unit === absensiState.selectedUnit)
        .sort((a, b) => (absIsKaru(a) ? 0 : 1) - (absIsKaru(b) ? 0 : 1) || a.localeCompare(b));

  if (type === 'excel') {
    if (typeof XLSX === 'undefined') return alert('Library SheetJS (XLSX) belum dimuat.');
    const rawData = [['LAPORAN REKAP DATA ABSENSI KARYAWAN'], [`Unit Kerja: ${unitLabel}`], [`Periode: ${start} s/d ${end}`], []];
    targetList.forEach(nama => {
      const u = absensiState.masterDB[nama];
      rawData.push([`Nama Karyawan: ${nama}${absIsKaru(nama) ? ' (✦ KARU)' : ''}`]);
      rawData.push(['Hari / Tanggal', 'Masuk', 'Pulang', 'Jam Std', 'Kekurangan', 'Lembur']);
      dateRange.forEach(t => {
        const hari = new Date(t.split('-').reverse().join('-')).toLocaleDateString('id-ID', { weekday: 'long' });
        const std = absGetStdMins(nama, u.unit, t);
        const stdText = std % 60 === 0 ? `${std / 60}j` : absFmt(std);
        if (u.logs[t] && u.logs[t].length > 0) {
          const lgs = u.logs[t].slice().sort();
          const r = absHitung(lgs[0], lgs.length > 1 ? lgs[lgs.length - 1] : '-', std);
          rawData.push([`${hari}, ${t}`, lgs[0], lgs.length > 1 ? lgs[lgs.length - 1] : '-', stdText, r.ks, r.ls]);
        } else {
          rawData.push([`${hari}, ${t}`, '—', '—', stdText, 'Mangkir / Libur', '0m']);
        }
      });
      rawData.push([]);
    });
    const ws = XLSX.utils.aoa_to_sheet(rawData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Absensi');
    XLSX.writeFile(wb, `${filename}.xlsx`);
  } else if (type === 'pdf') {
    if (typeof html2pdf === 'undefined') return alert('Library html2pdf.js belum dimuat di index.html portal.');
    let area = document.getElementById('abs-pdf-render-area');
    if (!area) {
      area = document.createElement('div');
      area.id = 'abs-pdf-render-area';
      area.style.cssText = 'position:fixed; left:-9999px; top:0; width:190mm; background:#fff; color:#1e293b; font-family:Montserrat,sans-serif;';
      document.body.appendChild(area);
    }
    let html = `<div style="border-bottom:3px solid #10b981;padding-bottom:6px;margin-bottom:10px;">
      <h1 style="font-size:14px;font-weight:800;margin:0;text-transform:uppercase;">Laporan Rekap Absensi</h1>
      <div style="font-size:9px;color:#64748b;margin-top:4px;">UNIT: <b>${unitLabel}</b> | PERIODE: <b>${start} s/d ${end}</b></div>
    </div>`;
    targetList.forEach(nama => {
      const u = absensiState.masterDB[nama];
      html += `<div style="margin-bottom:10px;page-break-inside:avoid;">
        <div style="font-size:9px;font-weight:700;background:#f8fafc;border:1px solid #e2e8f0;padding:4px 8px;margin-bottom:3px;">${nama}${absIsKaru(nama) ? ' (✦ KARU)' : ''}</div>
        <table style="width:100%;border-collapse:collapse;font-size:8px;text-align:center;">
          <thead><tr style="background:#1e293b;color:#fff;">
            <th style="padding:4px;text-align:left;">Hari/Tgl</th><th>Masuk</th><th>Pulang</th><th>Std</th><th style="background:#7f1d1d;">Kurang</th><th style="background:#064e3b;">Lembur</th>
          </tr></thead><tbody>`;
      dateRange.forEach(t => {
        const hari = new Date(t.split('-').reverse().join('-')).toLocaleDateString('id-ID', { weekday: 'short' });
        const std = absGetStdMins(nama, u.unit, t);
        const stdText = std % 60 === 0 ? `${std / 60}j` : absFmt(std);
        if (u.logs[t] && u.logs[t].length > 0) {
          const lgs = u.logs[t].slice().sort();
          const r = absHitung(lgs[0], lgs.length > 1 ? lgs[lgs.length - 1] : '-', std);
          html += `<tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:3px;text-align:left;">${hari}, ${t}</td><td>${lgs[0]}</td><td>${lgs.length > 1 ? lgs[lgs.length - 1] : '-'}</td><td>${stdText}</td><td style="color:#dc2626;">${r.ks}</td><td style="color:#15803d;">${r.ls}</td></tr>`;
        } else {
          html += `<tr style="border-bottom:1px solid #e2e8f0;color:#94a3b8;font-style:italic;"><td style="padding:3px;text-align:left;">${hari}, ${t}</td><td>—</td><td>—</td><td>${stdText}</td><td>Libur/Mangkir</td><td>0m</td></tr>`;
        }
      });
      html += `</tbody></table></div>`;
    });
    area.innerHTML = html;
    html2pdf().set({
      margin: [5, 5, 5, 5],
      filename: `${filename}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(area).save().then(() => area.remove());
  }
}

// ============================================================================
// MINI GAME FLAPPY BIRD (MODAL BAWAAN PORTAL)
// ============================================================================
function openAbsensiFlappyModal() {
  const modal = document.getElementById('app-modal');
  const title = document.getElementById('modal-title');
  const body = document.getElementById('modal-body');
  const ext = document.getElementById('modal-ext-link');
  if (!modal || !body) return;
  modal.classList.remove('hidden');
  if (ext) ext.classList.add('hidden');
  if (title) title.textContent = 'Flappy Bird FLG';
  body.innerHTML = `<div class="p-5 flex flex-col items-center gap-3">
    <p class="text-xs font-semibold" style="color: var(--text-muted)">Klik canvas atau tekan [Spasi] untuk terbang</p>
    <canvas id="abs-flappy-canvas" width="320" height="380" class="rounded-2xl border border-slate-200 bg-sky-200 cursor-pointer shadow-inner"></canvas>
  </div>`;
  const canvas = document.getElementById('abs-flappy-canvas');
  const ctx = canvas.getContext('2d');
  let birdY = 150, vel = 0, score = 0, started = false, over = false, pipes = [], animId;
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (started && !over) {
      vel += 0.25; birdY += vel;
      if (!pipes.length || pipes[pipes.length - 1].x < canvas.width - 190) {
        const top = Math.floor(Math.random() * 160) + 30;
        pipes.push({ x: canvas.width, top, bottom: top + 140, passed: false });
      }
      pipes.forEach(p => {
        p.x -= 1.8;
        if (70 > p.x && 50 < p.x + 40 && (birdY - 10 < p.top || birdY + 10 > p.bottom)) over = true;
        if (!p.passed && p.x < 50) { score++; p.passed = true; }
      });
      if (birdY + 10 >= canvas.height || birdY - 10 <= 0) over = true;
    }
    ctx.fillStyle = '#10b981';
    pipes.forEach(p => { ctx.fillRect(p.x, 0, 40, p.top); ctx.fillRect(p.x, p.bottom, 40, canvas.height - p.bottom); });
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(60, birdY, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 16px sans-serif'; ctx.fillText(`Score: ${score}`, 14, 26);
    if (!over && started) animId = requestAnimationFrame(draw);
    else if (over) { ctx.fillStyle = '#ef4444'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('GAME OVER - Klik Ulang', 58, 190); }
  };
  const jump = () => { if (!started || over) { birdY = 150; vel = 0; score = 0; pipes = []; over = false; started = true; draw(); } vel = -4.5; };
  canvas.addEventListener('click', jump);
  draw();
}