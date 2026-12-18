/**
 * MODUL CASEMIX - DASHBOARD PENDAPATAN & LAPORAN KLAIM BPJS (RS CIKARANG MEDIKA)
 * Sinkron 2 arah dengan Google Sheets LAPORAN KLAIM BPJS (Tahap 1 - Tahap 5 + TARIF RS + Info Tooltip)
 */

const casemixState = {
  year: '2026',
  availableYears: ['2026'],
  bulan: 'ALL',           // 'ALL' | 'JANUARI' .. 'DESEMBER'
  jenisRawat: 'ALL',      // 'ALL' | 'RAWAT JALAN' | 'RAWAT INAP'
  activeTab: 'dashboard', // 'dashboard' | 'matrix' | 'input' | 'pending-log'
  selectedStageView: 1,
  records: [],
  pendingCases: [],
  loading: false,
  lastSync: null
};

const CASEMIX_EDIT_PASSWORD = 'casemix2026';

function openCasemixPasswordModal(onSuccess) {
  if (sessionStorage.getItem('casemix_edit_unlocked') === '1') {
    if (typeof onSuccess === 'function') onSuccess();
    return;
  }

  const modal = document.getElementById('app-modal');
  const titleEl = document.getElementById('modal-title');
  const extLink = document.getElementById('modal-ext-link');
  const bodyEl = document.getElementById('modal-body');

  if (!modal || !bodyEl) return;

  if (titleEl) titleEl.textContent = 'Verifikasi Akses Edit Casemix';
  if (extLink) extLink.classList.add('hidden');

  bodyEl.innerHTML = `
    <form id="cmx-pwd-form" class="p-6 space-y-4 max-w-md mx-auto">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
          <i data-lucide="lock" class="w-5 h-5"></i>
        </div>
        <div>
          <h4 class="text-sm font-extrabold text-slate-800">Data Terkunci</h4>
          <p class="text-xs text-slate-500 mt-0.5 leading-relaxed">
            Masukkan password untuk membuka akses <b>Edit / Update</b> laporan klaim BPJS.
          </p>
        </div>
      </div>

      <div class="space-y-1.5">
        <label for="cmx-pwd-input" class="block text-xs font-bold text-slate-700">Password</label>
        <div class="relative">
          <input
            type="password"
            id="cmx-pwd-input"
            placeholder="Masukkan password..."
            autocomplete="off"
            required
            class="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="button"
            id="cmx-pwd-toggle"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            title="Tampilkan / Sembunyikan Password"
          >
            <i data-lucide="eye" class="w-4 h-4"></i>
          </button>
        </div>
        <p id="cmx-pwd-error" class="hidden text-[11px] font-bold text-rose-600 pt-0.5">
          Password salah! Silakan coba lagi.
        </p>
      </div>

      <div class="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onclick="closeModal()"
          class="ios-btn sec-btn px-4 py-2 rounded-xl text-xs font-bold"
        >
          Batal
        </button>
        <button
          type="submit"
          class="ios-btn px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm"
        >
          Buka Akses
        </button>
      </div>
    </form>
  `;

  modal.classList.remove('hidden');
  if (typeof lucide !== 'undefined') lucide.createIcons({ root: bodyEl });

  const inputEl = document.getElementById('cmx-pwd-input');
  const errEl = document.getElementById('cmx-pwd-error');
  const toggleBtn = document.getElementById('cmx-pwd-toggle');
  const formEl = document.getElementById('cmx-pwd-form');

  setTimeout(() => inputEl?.focus(), 60);

  if (toggleBtn && inputEl) {
    toggleBtn.onclick = () => {
      const isPwd = inputEl.type === 'password';
      inputEl.type = isPwd ? 'text' : 'password';
      toggleBtn.innerHTML = `<i data-lucide="${isPwd ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>`;
      if (typeof lucide !== 'undefined') lucide.createIcons({ root: toggleBtn });
      inputEl.focus();
    };
  }

  if (formEl) {
    formEl.onsubmit = (e) => {
      e.preventDefault();
      const val = (inputEl?.value || '').trim();
      if (val === CASEMIX_EDIT_PASSWORD) {
        sessionStorage.setItem('casemix_edit_unlocked', '1');
        closeModal();
        if (typeof showToast === 'function') showToast('Akses Edit Casemix dibuka.', 'teal');
        if (typeof onSuccess === 'function') onSuccess();
      } else {
        if (errEl) errEl.classList.remove('hidden');
        inputEl?.classList.add('border-rose-500', 'ring-1', 'ring-rose-500');
        inputEl?.select();
      }
    };
  }
}

const CASEMIX_MONTHS = [
  'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
  'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'
];

function openCasemixWorkspace() {
  selectSection('casemix-workspace');
}

function formatRpCasemix(num) {
  const n = Number(num || 0);
  const prefix = n < 0 ? '-Rp' : 'Rp';
  return prefix + Math.abs(Math.round(n)).toLocaleString('id-ID');
}

function formatShortRp(num) {
  const n = Number(num || 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e9) return sign + 'Rp' + (abs / 1e9).toFixed(2).replace('.', ',') + ' M';
  if (abs >= 1e6) return sign + 'Rp' + (abs / 1e6).toFixed(1).replace('.', ',') + ' Jt';
  return formatRpCasemix(n);
}

/**
 * Helper membuat tombol ikon info (i) dengan popup keterangan (Hover & Klik)
 */
function renderCmxInfoTooltip(title, desc, formula, example, align = 'center') {
  const posClass = align === 'right'
    ? 'right-0'
    : align === 'left'
      ? 'left-0'
      : 'left-1/2 -translate-x-1/2';

  return `
    <span class="relative inline-flex items-center group/tip" onclick="toggleCmxTooltip(event, this)">
      <button type="button" aria-label="Keterangan ${title}"
        class="w-4 h-4 rounded-full bg-slate-500/15 hover:bg-sky-500/25 text-slate-600 hover:text-sky-600 inline-flex items-center justify-center transition focus:outline-none">
        <i data-lucide="info" class="w-3 h-3"></i>
      </button>
      <div class="cmx-tooltip-box hidden group-hover/tip:block absolute bottom-full ${posClass} mb-2 w-72 sm:w-80 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-xl text-white border border-white/15 shadow-2xl z-50 text-left pointer-events-none">
        <div class="flex items-center gap-1.5 text-[11px] font-extrabold text-sky-400 mb-1">
          <i data-lucide="help-circle" class="w-3.5 h-3.5 shrink-0"></i>
          <span>${title}</span>
        </div>
        <p class="text-[11px] text-slate-200 leading-relaxed font-normal">${desc}</p>
        ${formula ? `
          <div class="mt-2 pt-2 border-t border-white/10 text-[10.5px]">
            <span class="text-slate-400 font-semibold block">Rumus:</span>
            <code class="text-emerald-300 font-mono">${formula}</code>
          </div>
        ` : ''}
        ${example ? `
          <div class="mt-1.5 text-[10.5px] text-amber-300 font-semibold">
            ${example}
          </div>
        ` : ''}
      </div>
    </span>
  `;
}

function toggleCmxTooltip(e, wrapperEl) {
  e.stopPropagation();
  const box = wrapperEl.querySelector('.cmx-tooltip-box');
  if (!box) return;
  const isShown = box.classList.contains('!block');
  document.querySelectorAll('.cmx-tooltip-box').forEach(el => el.classList.remove('!block'));
  if (!isShown) box.classList.add('!block');
}

document.addEventListener('click', () => {
  document.querySelectorAll('.cmx-tooltip-box').forEach(el => el.classList.remove('!block'));
});

async function fetchCasemixData(force = false) {
  if (typeof CASEMIX_API_URL === 'undefined' || !CASEMIX_API_URL || CASEMIX_API_URL.includes('PASTE_URL')) {
    renderCasemixBody();
    return;
  }
  if (casemixState.loading && !force) return;

  casemixState.loading = true;
  renderCasemixBody();

  try {
    const [resRecap, resCases] = await Promise.all([
      fetch(`${CASEMIX_API_URL}?action=getRecap&year=${encodeURIComponent(casemixState.year)}&t=${Date.now()}`),
      fetch(`${CASEMIX_API_URL}?action=getPendingCases&year=${encodeURIComponent(casemixState.year)}&t=${Date.now()}`)
    ]);

    const jsonRecap = await resRecap.json();
    const jsonCases = await resCases.json();

    if (jsonRecap && jsonRecap.success) {
      casemixState.records = jsonRecap.data || [];
      if (Array.isArray(jsonRecap.availableYears) && jsonRecap.availableYears.length) {
        casemixState.availableYears = jsonRecap.availableYears;
      }
    }
    if (jsonCases && jsonCases.success) {
      casemixState.pendingCases = jsonCases.cases || [];
    }

    casemixState.lastSync = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  } catch (err) {
    console.error('Gagal memuat data Casemix:', err);
    if (typeof showToast === 'function') {
      showToast('Gagal sinkronisasi data Casemix: ' + err.message, 'rose');
    }
  } finally {
    casemixState.loading = false;
    renderCasemixBody();
  }
}

function renderCasemixWorkspace(container = workspaceEl) {
  if (!container) return;

  container.innerHTML = `
    <div id="casemix-root" class="space-y-5">
      <!-- Bar Navigasi Atas -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <button onclick="selectSection('casemix')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
          <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
          <span>Kembali ke Casemix & JKN</span>
        </button>

        <div class="flex flex-wrap items-center gap-2">
          <select id="cmx-filter-year" onchange="changeCasemixYear(this.value)"
            class="form-input px-3 py-2 rounded-xl text-xs font-bold">
            ${casemixState.availableYears.map(y => `<option value="${y}" ${y === casemixState.year ? 'selected' : ''}>Tahun ${y}</option>`).join('')}
          </select>

          <select id="cmx-filter-bulan" onchange="changeCasemixFilter('bulan', this.value)"
            class="form-input px-3 py-2 rounded-xl text-xs font-bold">
            <option value="ALL" ${casemixState.bulan === 'ALL' ? 'selected' : ''}>Semua Bulan (YTD)</option>
            ${CASEMIX_MONTHS.map(m => `<option value="${m}" ${m === casemixState.bulan ? 'selected' : ''}>${m}</option>`).join('')}
          </select>

          <select id="cmx-filter-jenis" onchange="changeCasemixFilter('jenisRawat', this.value)"
            class="form-input px-3 py-2 rounded-xl text-xs font-bold">
            <option value="ALL" ${casemixState.jenisRawat === 'ALL' ? 'selected' : ''}>Semua Layanan (RJ + RI)</option>
            <option value="RAWAT JALAN" ${casemixState.jenisRawat === 'RAWAT JALAN' ? 'selected' : ''}>Rawat Jalan</option>
            <option value="RAWAT INAP" ${casemixState.jenisRawat === 'RAWAT INAP' ? 'selected' : ''}>Rawat Inap</option>
          </select>

          <button onclick="fetchCasemixData(true)" title="Refresh Data Spreadsheet"
            class="ios-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1.5 shadow-sm">
            <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
            <span>Sync Sheet</span>
          </button>
        </div>
      </div>

      <!-- Tab Switcher Utama -->
      <div class="glass-card no-lift rounded-3xl p-2.5 flex flex-wrap items-center gap-2">
        <button onclick="switchCasemixTab('dashboard')" data-cmx-tab="dashboard"
          class="cmx-tab-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition">
          <i data-lucide="layout-dashboard" class="w-4 h-4"></i>
          <span>Dashboard Pendapatan</span>
        </button>
        <button onclick="switchCasemixTab('matrix')" data-cmx-tab="matrix"
          class="cmx-tab-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition">
          <i data-lucide="table-2" class="w-4 h-4"></i>
          <span>Rekap Tahap 1–5</span>
        </button>
        <button onclick="switchCasemixTab('input')" data-cmx-tab="input"
          class="cmx-tab-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition">
          <i data-lucide="file-plus-2" class="w-4 h-4"></i>
          <span>Input / Update Tahap</span>
        </button>
        <button onclick="switchCasemixTab('pending-log')" data-cmx-tab="pending-log"
          class="cmx-tab-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition">
          <i data-lucide="alert-circle" class="w-4 h-4"></i>
          <span>Log Kasus Pending</span>
        </button>
        <button onclick="switchCasemixTab('upload')" data-cmx-tab="upload"
          class="cmx-tab-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition">
          <i data-lucide="upload-cloud" class="w-4 h-4"></i>
          <span>Upload Excel &amp; BAHV</span>
        </button>
      </div>

      <!-- Konten Dinamis -->
      <div id="casemix-body"></div>
    </div>
  `;

  if (typeof lucide !== 'undefined') lucide.createIcons();

  if (!casemixState.records.length && !casemixState.loading) {
    fetchCasemixData(true);
  } else {
    renderCasemixBody();
  }
}

function switchCasemixTab(tabName) {
  if (tabName === 'input') {
    openCasemixPasswordModal(() => {
      casemixState.activeTab = 'input';
      renderCasemixBody();
    });
    return;
  }
  casemixState.activeTab = tabName;
  renderCasemixBody();
}

function changeCasemixYear(newYear) {
  casemixState.year = newYear;
  fetchCasemixData(true);
}

function changeCasemixFilter(key, val) {
  casemixState[key] = val;
  renderCasemixBody();
}

function getFilteredCasemixRecords() {
  return (casemixState.records || []).filter(rec => {
    if (casemixState.bulan !== 'ALL' && rec.bulan !== casemixState.bulan) return false;
    if (casemixState.jenisRawat !== 'ALL' && rec.jenisRawat !== casemixState.jenisRawat) return false;
    return true;
  });
}

function renderCasemixBody() {
  document.querySelectorAll('.cmx-tab-btn').forEach(btn => {
    const isActive = btn.getAttribute('data-cmx-tab') === casemixState.activeTab;
    btn.className = isActive
      ? 'cmx-tab-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition bg-emerald-600 text-white shadow-md'
      : 'cmx-tab-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition hover:bg-emerald-500/10';
  });

  const body = document.getElementById('casemix-body');
  if (!body) return;

  if (typeof CASEMIX_API_URL === 'undefined' || !CASEMIX_API_URL || CASEMIX_API_URL.includes('PASTE_URL')) {
    body.innerHTML = `
      <div class="glass-card no-lift rounded-3xl p-8 text-center border border-rose-500/30 space-y-2">
        <p class="text-sm font-bold text-rose-600">CASEMIX_API_URL di assets/js/config.js belum diisi!</p>
        <p class="text-xs" style="color: var(--text-muted)">Tempelkan URL Web App Google Apps Script dari Spreadsheet LAPORAN KLAIM BPJS ke config.js terlebih dahulu.</p>
      </div>
    `;
    return;
  }

  if (casemixState.loading) {
    body.innerHTML = `
      <div class="glass-card no-lift rounded-3xl p-12 text-center space-y-3">
        <div class="inline-block w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p class="text-xs font-semibold" style="color: var(--text-secondary)">Menyinkronkan data pendapatan klaim BPJS Tahun ${casemixState.year}...</p>
      </div>
    `;
    return;
  }

  if (casemixState.activeTab === 'dashboard') {
    renderCasemixDashboardTab(body);
  } else if (casemixState.activeTab === 'matrix') {
    renderCasemixMatrixTab(body);
  } else if (casemixState.activeTab === 'input') {
    renderCasemixInputTab(body);
  } else if (casemixState.activeTab === 'pending-log') {
    renderCasemixPendingLogTab(body);
  } else if (casemixState.activeTab === 'upload') {
    body.innerHTML = `<div id="casemix-upload-root"></div>`;
    if (typeof renderCasemixUploadPanel === 'function') {
      renderCasemixUploadPanel('casemix-upload-root');
    } else {
      body.innerHTML = `<div class="glass-card no-lift rounded-3xl p-6 text-xs text-rose-600 font-bold">File assets/js/casemix-upload.js belum dimuat di index.html.</div>`;
    }
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

/**
 * Hitung ringkasan per bulan (RJ + RI + Tahap 1..5 + Tarif RS) untuk kebutuhan KPI & Laporan Direktur
 */
function summarizeMonthCasemix(monthName, jenisFilter = 'ALL') {
  const rows = (casemixState.records || []).filter(r =>
    r.bulan === monthName && (jenisFilter === 'ALL' || r.jenisRawat === jenisFilter)
  );

  let totalPelayanan = 0;
  let pasienKlaim = 0;
  let pengajuanAwal = 0;
  let tarifRsAwal = 0;
  let disetujuiTotal = 0;
  let disetujuiRj = 0;
  let disetujuiRi = 0;
  let pendingAktif = 0;
  let pendingRj = 0;
  let pendingRi = 0;
  let tidakLayakTotal = 0;

  rows.forEach(r => {
    totalPelayanan += Number(r.totalPasienPelayanan || 0);
    pasienKlaim += Number(r.stages?.[1]?.pasien || 0);
    pengajuanAwal += Number(r.stages?.[1]?.pengajuan || 0);
    tarifRsAwal += Number(r.stages?.[1]?.tarifRs || 0);

    let rowApproved = 0;
    for (let s = 1; s <= 5; s++) {
      rowApproved += Number(r.stages?.[s]?.disetujui || 0);
      tidakLayakTotal += Number(r.stages?.[s]?.tidakLayak || 0);
    }
    disetujuiTotal += rowApproved;
    if (r.jenisRawat === 'RAWAT JALAN') disetujuiRj += rowApproved;
    if (r.jenisRawat === 'RAWAT INAP') disetujuiRi += rowApproved;

    let rowPending = 0;
    for (let s = 5; s >= 1; s--) {
      const st = r.stages?.[s];
      if (st && (st.pengajuan > 0 || st.tarifRs > 0 || st.disetujui > 0 || st.pending > 0 || st.tidakLayak > 0)) {
        rowPending = Number(st.pending || 0);
        break;
      }
    }
    pendingAktif += rowPending;
    if (r.jenisRawat === 'RAWAT JALAN') pendingRj += rowPending;
    if (r.jenisRawat === 'RAWAT INAP') pendingRi += rowPending;
  });

  return {
    bulan: monthName,
    totalPelayanan,
    pasienKlaim,
    pengajuanAwal,
    tarifRsAwal,
    disetujuiTotal,
    disetujuiRj,
    disetujuiRi,
    pendingAktif,
    pendingRj,
    pendingRi,
    tidakLayakTotal,
    hasData: (pengajuanAwal > 0 || tarifRsAwal > 0 || disetujuiTotal > 0 || pendingAktif > 0)
  };
}

/**
 * TAB 1: DASHBOARD PENDAPATAN CASEMIX (DENGAN POPUP KETERANGAN LENGKAP)
 */
function renderCasemixDashboardTab(body) {
  const filtered = getFilteredCasemixRecords();

  const stageTotals = { 1: null, 2: null, 3: null, 4: null, 5: null };
  for (let s = 1; s <= 5; s++) {
    stageTotals[s] = { pasien: 0, pengajuan: 0, tarifRs: 0, disetujui: 0, pending: 0, tidakLayak: 0 };
  }

  let totalPelayanan = 0;
  let rjDisetujuiFilter = 0;
  let riDisetujuiFilter = 0;
  let rjPengajuanFilter = 0;
  let riPengajuanFilter = 0;
  let rjTarifRsFilter = 0;
  let riTarifRsFilter = 0;
  let rjPendingFilter = 0;
  let riPendingFilter = 0;

  filtered.forEach(rec => {
    totalPelayanan += Number(rec.totalPasienPelayanan || 0);
    const p1 = Number(rec.stages?.[1]?.pengajuan || 0);
    const t1 = Number(rec.stages?.[1]?.tarifRs || 0);
    if (rec.jenisRawat === 'RAWAT JALAN') {
      rjPengajuanFilter += p1;
      rjTarifRsFilter += t1;
    }
    if (rec.jenisRawat === 'RAWAT INAP') {
      riPengajuanFilter += p1;
      riTarifRsFilter += t1;
    }

    let recApproved = 0;
    for (let s = 1; s <= 5; s++) {
      const st = rec.stages?.[s] || {};
      stageTotals[s].pasien += Number(st.pasien || 0);
      stageTotals[s].pengajuan += Number(st.pengajuan || 0);
      stageTotals[s].tarifRs += Number(st.tarifRs || 0);
      stageTotals[s].disetujui += Number(st.disetujui || 0);
      stageTotals[s].pending += Number(st.pending || 0);
      stageTotals[s].tidakLayak += Number(st.tidakLayak || 0);
      recApproved += Number(st.disetujui || 0);
    }

    if (rec.jenisRawat === 'RAWAT JALAN') rjDisetujuiFilter += recApproved;
    if (rec.jenisRawat === 'RAWAT INAP') riDisetujuiFilter += recApproved;

    for (let s = 5; s >= 1; s--) {
      const st = rec.stages?.[s];
      if (st && (st.pengajuan > 0 || st.tarifRs > 0 || st.disetujui > 0 || st.pending > 0 || st.tidakLayak > 0)) {
        if (rec.jenisRawat === 'RAWAT JALAN') rjPendingFilter += Number(st.pending || 0);
        if (rec.jenisRawat === 'RAWAT INAP') riPendingFilter += Number(st.pending || 0);
        break;
      }
    }
  });

  const monthlySummaries = CASEMIX_MONTHS.map(m => summarizeMonthCasemix(m, casemixState.jenisRawat));
  const filledMonths = monthlySummaries.filter(m => m.hasData);

  const focusMonthObj = casemixState.bulan !== 'ALL'
    ? summarizeMonthCasemix(casemixState.bulan, casemixState.jenisRawat)
    : (filledMonths[filledMonths.length - 1] || monthlySummaries[0]);

  const focusIdx = CASEMIX_MONTHS.indexOf(focusMonthObj.bulan);
  const prevMonthObj = focusIdx > 0 ? monthlySummaries[focusIdx - 1] : null;

  const pengajuanAwal = stageTotals[1].pengajuan;
  const tarifRsAwal = stageTotals[1].tarifRs;
  const pasienDiajukanAwal = stageTotals[1].pasien;
  const disetujuiKumulatif = [1, 2, 3, 4, 5].reduce((acc, s) => acc + stageTotals[s].disetujui, 0);
  const tidakLayakKumulatif = [1, 2, 3, 4, 5].reduce((acc, s) => acc + stageTotals[s].tidakLayak, 0);
  const sisaPendingAktif = monthlySummaries
    .filter(m => casemixState.bulan === 'ALL' || m.bulan === casemixState.bulan)
    .reduce((acc, m) => acc + m.pendingAktif, 0);

  const pctApproval = pengajuanAwal > 0 ? ((disetujuiKumulatif / pengajuanAwal) * 100).toFixed(1) : '0.0';
  const pctPending = pengajuanAwal > 0 ? ((sisaPendingAktif / pengajuanAwal) * 100).toFixed(1) : '0.0';
  const pctTidakLayak = pengajuanAwal > 0 ? ((tidakLayakKumulatif / pengajuanAwal) * 100).toFixed(1) : '0.0';
  const pctSubmission = totalPelayanan > 0 ? ((pasienDiajukanAwal / totalPelayanan) * 100).toFixed(1) : '0.0';

  const rjPctCair = rjPengajuanFilter > 0 ? ((rjDisetujuiFilter / rjPengajuanFilter) * 100).toFixed(1) : '0.0';
  const riPctCair = riPengajuanFilter > 0 ? ((riDisetujuiFilter / riPengajuanFilter) * 100).toFixed(1) : '0.0';
  const focusPctCair = focusMonthObj.pengajuanAwal > 0
    ? ((focusMonthObj.disetujuiTotal / focusMonthObj.pengajuanAwal) * 100).toFixed(1)
    : '0.0';

  const selisihTarifRs = pengajuanAwal - tarifRsAwal;
  const isSurplusTarif = selisihTarifRs >= 0;
  const crrPengajuan = tarifRsAwal > 0 ? ((pengajuanAwal / tarifRsAwal) * 100).toFixed(1) : '0.0';
  const crrCair = tarifRsAwal > 0 ? ((disetujuiKumulatif / tarifRsAwal) * 100).toFixed(1) : '0.0';
  const barPctPengajuan = tarifRsAwal > 0 ? Math.min(100, (pengajuanAwal / tarifRsAwal) * 100) : 0;
  const barPctCair = tarifRsAwal > 0 ? Math.min(100, (disetujuiKumulatif / tarifRsAwal) * 100) : 0;

  const rjCrr = rjTarifRsFilter > 0 ? ((rjPengajuanFilter / rjTarifRsFilter) * 100).toFixed(1) : '0.0';
  const riCrr = riTarifRsFilter > 0 ? ((riPengajuanFilter / riTarifRsFilter) * 100).toFixed(1) : '0.0';

  const maxMonthlyVal = Math.max(...monthlySummaries.map(x => Math.max(x.pengajuanAwal, x.tarifRsAwal)), 1);
  const labelPeriode = casemixState.bulan === 'ALL' ? `Akumulasi Tahun ${casemixState.year}` : `Bulan ${casemixState.bulan} ${casemixState.year}`;

  // Kumpulan teks penjelasan popup untuk 7 titik yang dikotaki
  const tipTarifRs = renderCmxInfoTooltip(
    'Total Tarif RS (Billing Riil)',
    'Total seluruh biaya pelayanan riil rumah sakit berdasarkan tarif normal RS (tindakan, obat, penunjang, kamar, visite) sebelum dikonversi ke paket INA-CBGs.',
    'Σ Tarif RS (Tahap 1)',
    `Baseline Tagihan: ${formatRpCasemix(tarifRsAwal)} (100%)`,
    'left'
  );

  const tipPengajuanInacbg = renderCmxInfoTooltip(
    'Pengajuan INA-CBGs & Cover Rate',
    'Total nilai klaim paket INA-CBGs yang diajukan RS ke BPJS Kesehatan. Cover Rate menunjukkan seberapa besar tarif paket INA-CBGs menutup tagihan riil RS.',
    '(Pengajuan INA-CBGs ÷ Tarif RS) × 100%',
    `Hitungan: ${formatShortRp(pengajuanAwal)} ÷ ${formatShortRp(tarifRsAwal)} = ${crrPengajuan}%`,
    'center'
  );

  const tipRealisasiCair = renderCmxInfoTooltip(
    'Realisasi Disetujui (Cair)',
    'Total dana klaim yang sudah diverifikasi layak dan disetujui BPJS (akumulasi Tahap 1 s/d 5). Menampilkan rasio pencairan dari pengajuan sekaligus Cost Recovery terhadap Tarif RS.',
    'Disetujui ÷ Pengajuan | Disetujui ÷ Tarif RS',
    `${pctApproval}% dari Pengajuan • ${crrCair}% dari Tarif RS`,
    'center'
  );

  const tipSelisihTarif = renderCmxInfoTooltip(
    'Selisih Tarif Paket vs Billing RS',
    'Selisih antara nilai klaim paket INA-CBGs yang diajukan dengan total billing riil RS. Nilai minus (-) menandakan tarif paket INA-CBGs lebih kecil dari tarif umum RS (perlu kendali mutu & kendali biaya).',
    'Pengajuan INA-CBGs − Tarif RS',
    `${formatShortRp(pengajuanAwal)} − ${formatShortRp(tarifRsAwal)} = ${formatRpCasemix(selisihTarifRs)}`,
    'right'
  );

  const tipBarCairPengajuan = renderCmxInfoTooltip(
    'Rasio Cair vs Pengajuan',
    'Persentase klaim yang sudah disetujui/cair dibandingkan total nilai klaim INA-CBGs yang diajukan ke BPJS. Sisanya merupakan klaim yang masih berstatus Pending atau Tidak Layak.',
    '(Total Disetujui ÷ Pengajuan INA-CBGs) × 100%',
    `${formatShortRp(disetujuiKumulatif)} ÷ ${formatShortRp(pengajuanAwal)} = ${pctApproval}%`,
    'left'
  );

  const tipBarPengajuanTarif = renderCmxInfoTooltip(
    'Pengajuan INA-CBGs vs Tarif RS',
    'Persentase perbandingan nilai klaim paket INA-CBGs yang diajukan terhadap total billing riil RS (100%). Menggambarkan tingkat kecukupan tarif INA-CBGs dibanding tarif rumah sakit.',
    '(Pengajuan INA-CBGs ÷ Total Tarif RS) × 100%',
    `${formatShortRp(pengajuanAwal)} ÷ ${formatShortRp(tarifRsAwal)} = ${crrPengajuan}%`,
    'center'
  );

  const tipBarCrrRiil = renderCmxInfoTooltip(
    'Cost Recovery Rate (CRR Riil)',
    'Persentase dana riil yang benar-benar sudah cair/disetujui BPJS dibandingkan total biaya billing pelayanan RS. Angka ini akan terus naik seiring cairnya klaim Pending di Tahap 2–5.',
    '(Total Disetujui BPJS ÷ Total Tarif RS) × 100%',
    `${formatShortRp(disetujuiKumulatif)} ÷ ${formatShortRp(tarifRsAwal)} = ${crrCair}%`,
    'right'
  );

  body.innerHTML = `
    <!-- 1. 4 Kartu KPI Utama Pendapatan Klaim -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div class="glass-card no-lift rounded-3xl p-5 border-l-4 border-sky-500">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">Pengajuan INA-CBGs</span>
          <span class="p-2 rounded-xl bg-sky-500/15 text-sky-600"><i data-lucide="send" class="w-4 h-4"></i></span>
        </div>
        <div class="mt-2 text-xl font-extrabold" style="color: var(--text-primary)">${formatRpCasemix(pengajuanAwal)}</div>
        <div class="mt-1.5 text-[11px]" style="color: var(--text-secondary)">
          <b>${pasienDiajukanAwal.toLocaleString('id-ID')}</b> dari ${totalPelayanan.toLocaleString('id-ID')} pasien (${pctSubmission}%)
        </div>
      </div>

      <div class="glass-card no-lift rounded-3xl p-5 border-l-4 border-emerald-500">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">Pendapatan Terklaim (Cair)</span>
          <span class="p-2 rounded-xl bg-emerald-500/15 text-emerald-600"><i data-lucide="badge-dollar-sign" class="w-4 h-4"></i></span>
        </div>
        <div class="mt-2 text-xl font-extrabold text-emerald-600">${formatRpCasemix(disetujuiKumulatif)}</div>
        <div class="mt-1.5 text-[11px]" style="color: var(--text-secondary)">
          Cair vs Pengajuan: <b class="text-emerald-600">${pctApproval}%</b> • CRR: <b>${crrCair}%</b>
        </div>
      </div>

      <div class="glass-card no-lift rounded-3xl p-5 border-l-4 border-amber-500">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">Sisa Pending Berjalan</span>
          <span class="p-2 rounded-xl bg-amber-500/15 text-amber-600"><i data-lucide="clock" class="w-4 h-4"></i></span>
        </div>
        <div class="mt-2 text-xl font-extrabold text-amber-600">${formatRpCasemix(sisaPendingAktif)}</div>
        <div class="mt-1.5 text-[11px]" style="color: var(--text-secondary)">
          <b>${pctPending}%</b> dari total pengajuan (${labelPeriode})
        </div>
      </div>

      <div class="glass-card no-lift rounded-3xl p-5 border-l-4 border-rose-500">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">Tidak Layak / Selisih</span>
          <span class="p-2 rounded-xl bg-rose-500/15 text-rose-600"><i data-lucide="x-circle" class="w-4 h-4"></i></span>
        </div>
        <div class="mt-2 text-xl font-extrabold text-rose-600">${formatRpCasemix(tidakLayakKumulatif)}</div>
        <div class="mt-1.5 text-[11px]" style="color: var(--text-secondary)">
          Rejection Rate: <b class="text-rose-600">${pctTidakLayak}%</b>
        </div>
      </div>
    </div>

    <!-- 2. GRAFIK PENDAPATAN TERKLAIM VS PENDING (DIPINDAH KE ATAS) -->
    <div class="glass-card no-lift rounded-3xl p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-extrabold" style="color: var(--text-primary)">Grafik Pendapatan Terklaim vs Pending per Bulan (${casemixState.year})</h3>
          <p class="text-xs" style="color: var(--text-muted)">Klik batang bulan di bawah untuk melihat rincian spesifik bulan tersebut.</p>
        </div>
        <div class="flex items-center gap-3 text-[11px] font-bold" style="color: var(--text-secondary)">
          <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>Disetujui</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>Pending</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span>Tidak Layak</span>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-2 items-end h-52 pt-4 px-2 border-b" style="border-color: var(--card-divider)">
        ${monthlySummaries.map(item => {
          const hDisetujui = Math.round((item.disetujuiTotal / maxMonthlyVal) * 100);
          const hPending = Math.round((item.pendingAktif / maxMonthlyVal) * 100);
          const hTdkLayak = Math.round((item.tidakLayakTotal / maxMonthlyVal) * 100);
          const monthPctCair = item.pengajuanAwal > 0 ? ((item.disetujuiTotal / item.pengajuanAwal) * 100).toFixed(1) : '0.0';
          const isSelected = casemixState.bulan === item.bulan;
          return `
            <div onclick="changeCasemixFilter('bulan', '${isSelected ? 'ALL' : item.bulan}')"
              title="${item.bulan}: Tarif RS ${formatRpCasemix(item.tarifRsAwal)} | Pengajuan ${formatRpCasemix(item.pengajuanAwal)} | Terklaim ${formatRpCasemix(item.disetujuiTotal)} (${monthPctCair}%) | Pending ${formatRpCasemix(item.pendingAktif)}"
              class="cursor-pointer group flex flex-col items-center h-full justify-end">
              <div class="w-full max-w-[34px] flex flex-col-reverse rounded-t-xl overflow-hidden transition-transform group-hover:scale-105 ${isSelected ? 'ring-2 ring-emerald-500' : ''}" style="height: 85%;">
                <div style="height: ${hDisetujui}%" class="bg-emerald-500 w-full transition-all"></div>
                <div style="height: ${hPending}%" class="bg-amber-400 w-full transition-all"></div>
                <div style="height: ${hTdkLayak}%" class="bg-rose-500 w-full transition-all"></div>
              </div>
              <span class="mt-2 text-[10px] font-extrabold ${isSelected ? 'text-emerald-600' : ''}" style="${isSelected ? '' : 'color: var(--text-muted)'}">${item.bulan.slice(0, 3)}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- 3. PANEL ANALISIS: PERBANDINGAN TARIF RS (BILLING) VS PENGAJUAN INA-CBGS & CAIR -->
    <div class="glass-card no-lift rounded-3xl p-5 space-y-4 border-l-4 border-indigo-500 !overflow-visible">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Analisis Biaya Pelayanan vs Paket JKN (${labelPeriode})</span>
          <h3 class="text-sm font-extrabold" style="color: var(--text-primary)">Perbandingan Tarif RS (Billing Riil) vs Klaim INA-CBGs</h3>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[11px] font-semibold hidden sm:inline" style="color: var(--text-muted)">Arahkan/klik ikon <i data-lucide="info" class="w-3 h-3 inline"></i> untuk penjelasan</span>
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${isSurplusTarif ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-600'}">
            <i data-lucide="${isSurplusTarif ? 'trending-up' : 'trending-down'}" class="w-3.5 h-3.5"></i>
            <span>Selisih Paket (Pengajuan - Tarif RS): ${formatRpCasemix(selisihTarifRs)}</span>
          </span>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <!-- Kotak 1: Total Tarif RS -->
        <div class="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 relative">
          <div class="flex items-center justify-between gap-1">
            <span class="text-[11px] font-bold text-indigo-600">Total Tarif RS (Billing)</span>
            ${tipTarifRs}
          </div>
          <div class="text-base font-extrabold mt-0.5" style="color: var(--text-primary)">${formatRpCasemix(tarifRsAwal)}</div>
          <div class="text-[10.5px] mt-1" style="color: var(--text-muted)">Baseline 100% Tagihan RS</div>
        </div>

        <!-- Kotak 2: Pengajuan INA-CBGs -->
        <div class="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/20 relative">
          <div class="flex items-center justify-between gap-1">
            <span class="text-[11px] font-bold text-sky-600">Pengajuan INA-CBGs</span>
            ${tipPengajuanInacbg}
          </div>
          <div class="text-base font-extrabold mt-0.5 text-sky-600">${formatRpCasemix(pengajuanAwal)}</div>
          <div class="text-[10.5px] mt-1 font-semibold" style="color: var(--text-secondary)">Cover Rate: <b>${crrPengajuan}%</b> dari Tarif RS</div>
        </div>

        <!-- Kotak 3: Realisasi Disetujui (Cair) -->
        <div class="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 relative">
          <div class="flex items-center justify-between gap-1">
            <span class="text-[11px] font-bold text-emerald-600">Realisasi Disetujui (Cair)</span>
            ${tipRealisasiCair}
          </div>
          <div class="text-base font-extrabold mt-0.5 text-emerald-600">${formatRpCasemix(disetujuiKumulatif)}</div>
          <div class="text-[10.5px] mt-1 font-semibold" style="color: var(--text-secondary)">
            <b class="text-emerald-600">${pctApproval}%</b> dari Pengajuan • <b>${crrCair}%</b> Tarif RS
          </div>
        </div>

        <!-- Kotak 4: Selisih Tarif vs Pengajuan -->
        <div class="p-3.5 rounded-2xl bg-slate-500/10 border border-slate-400/20 relative">
          <div class="flex items-center justify-between gap-1">
            <span class="text-[11px] font-bold" style="color: var(--text-muted)">Selisih Tarif vs Pengajuan</span>
            ${tipSelisihTarif}
          </div>
          <div class="text-base font-extrabold mt-0.5 ${isSurplusTarif ? 'text-emerald-600' : 'text-rose-600'}">${formatRpCasemix(selisihTarifRs)}</div>
          <div class="text-[10.5px] mt-1" style="color: var(--text-muted)">${isSurplusTarif ? 'Tarif INA-CBGs di atas Billing RS' : 'Selisih negatif / efisiensi biaya RS'}</div>
        </div>
      </div>

      <!-- 3 Visual Progress Bar dengan Popup Keterangan -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t" style="border-color: var(--card-divider)">
        <div>
          <div class="flex justify-between items-center text-[11px] font-bold mb-1">
            <span class="inline-flex items-center gap-1" style="color: var(--text-secondary)">
              <span>Rasio Cair vs Pengajuan</span>
              ${tipBarCairPengajuan}
            </span>
            <span class="text-emerald-600">${pctApproval}%</span>
          </div>
          <div class="w-full h-2.5 rounded-full bg-slate-500/15 overflow-hidden">
            <div class="h-full rounded-full bg-emerald-500 transition-all duration-500" style="width: ${Math.min(100, Number(pctApproval))}%"></div>
          </div>
        </div>

        <div>
          <div class="flex justify-between items-center text-[11px] font-bold mb-1">
            <span class="inline-flex items-center gap-1" style="color: var(--text-secondary)">
              <span>Pengajuan INA-CBGs vs Tarif RS</span>
              ${tipBarPengajuanTarif}
            </span>
            <span class="text-sky-600">${crrPengajuan}%</span>
          </div>
          <div class="w-full h-2.5 rounded-full bg-slate-500/15 overflow-hidden">
            <div class="h-full rounded-full bg-sky-500 transition-all duration-500" style="width: ${barPctPengajuan}%"></div>
          </div>
        </div>

        <div>
          <div class="flex justify-between items-center text-[11px] font-bold mb-1">
            <span class="inline-flex items-center gap-1" style="color: var(--text-secondary)">
              <span>Cost Recovery Riil (Cair vs Tarif RS)</span>
              ${tipBarCrrRiil}
            </span>
            <span class="text-indigo-600">${crrCair}%</span>
          </div>
          <div class="w-full h-2.5 rounded-full bg-slate-500/15 overflow-hidden">
            <div class="h-full rounded-full bg-indigo-500 transition-all duration-500" style="width: ${barPctCair}%"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. Panel Rincian Cepat Untuk Laporan ke Direktur (Rawat Jalan vs Rawat Inap + Perbandingan Bulan Lalu) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div class="lg:col-span-7 glass-card no-lift rounded-3xl p-5 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-sm font-extrabold" style="color: var(--text-primary)">Rincian Pendapatan BPJS: Rawat Jalan vs Rawat Inap</h3>
            <p class="text-[11px]" style="color: var(--text-muted)">Periode: <b>${labelPeriode}</b></p>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 text-[11px] font-bold">Ringkasan Manajemen</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/20 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold text-sky-700 dark:text-sky-400">RAWAT JALAN (RJ)</span>
              <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 text-[10.5px] font-extrabold">Cair ${rjPctCair}%</span>
            </div>
            <div class="text-lg font-extrabold text-emerald-600">${formatRpCasemix(rjDisetujuiFilter)}</div>
            <div class="text-[11px] space-y-0.5" style="color: var(--text-secondary)">
              <div>Tarif RS (Billing): <b class="text-indigo-600">${formatRpCasemix(rjTarifRsFilter)}</b></div>
              <div>Pengajuan INA-CBGs: <b>${formatRpCasemix(rjPengajuanFilter)}</b> (${rjCrr}% Tarif RS)</div>
              <div>Pending Aktif: <b class="text-amber-600">${formatRpCasemix(rjPendingFilter)}</b></div>
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold text-indigo-700 dark:text-indigo-400">RAWAT INAP (RI)</span>
              <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 text-[10.5px] font-extrabold">Cair ${riPctCair}%</span>
            </div>
            <div class="text-lg font-extrabold text-emerald-600">${formatRpCasemix(riDisetujuiFilter)}</div>
            <div class="text-[11px] space-y-0.5" style="color: var(--text-secondary)">
              <div>Tarif RS (Billing): <b class="text-indigo-600">${formatRpCasemix(riTarifRsFilter)}</b></div>
              <div>Pengajuan INA-CBGs: <b>${formatRpCasemix(riPengajuanFilter)}</b> (${riCrr}% Tarif RS)</div>
              <div>Pending Aktif: <b class="text-amber-600">${formatRpCasemix(riPendingFilter)}</b></div>
            </div>
          </div>
        </div>
      </div>

      <div class="lg:col-span-5 glass-card no-lift rounded-3xl p-5 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-extrabold" style="color: var(--text-primary)">Sorotan Bulan ${focusMonthObj.bulan}</h3>
          <span class="text-[11px] font-bold text-sky-600">${focusMonthObj.pasienKlaim} Pasien Klaim</span>
        </div>

        <div class="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-1.5 text-xs">
          <div class="flex justify-between">
            <span style="color: var(--text-secondary)">Tarif RS (Billing):</span>
            <span class="font-bold text-indigo-600">${formatRpCasemix(focusMonthObj.tarifRsAwal)}</span>
          </div>
          <div class="flex justify-between">
            <span style="color: var(--text-secondary)">Pengajuan INA-CBGs:</span>
            <span class="font-bold" style="color: var(--text-primary)">${formatRpCasemix(focusMonthObj.pengajuanAwal)}</span>
          </div>
          <div class="flex justify-between text-emerald-600">
            <span>Sudah Disetujui (Cair):</span>
            <span class="font-extrabold">${formatRpCasemix(focusMonthObj.disetujuiTotal)} (${focusPctCair}%)</span>
          </div>
          <div class="flex justify-between text-amber-600">
            <span>Masih Pending:</span>
            <span class="font-bold">${formatRpCasemix(focusMonthObj.pendingAktif)}</span>
          </div>
          <div class="pt-1.5 mt-1.5 border-t border-emerald-500/20 text-[11px]" style="color: var(--text-secondary)">
            Rincian Cair: RJ <b>${formatShortRp(focusMonthObj.disetujuiRj)}</b> • RI <b>${formatShortRp(focusMonthObj.disetujuiRi)}</b>
          </div>
        </div>

        <div class="text-[11px] p-3 rounded-2xl bg-slate-500/10" style="color: var(--text-secondary)">
          ${prevMonthObj
            ? `Perbandingan dengan <b>${prevMonthObj.bulan}</b>: Terklaim <b>${formatRpCasemix(prevMonthObj.disetujuiTotal)}</b> (Tarif RS: ${formatShortRp(prevMonthObj.tarifRsAwal)} • Pending: ${formatShortRp(prevMonthObj.pendingAktif)}).`
            : `Belum ada bulan pembanding sebelumnya di tahun ${casemixState.year} (Bulan awal tahun berjalan).`
          }
        </div>
      </div>
    </div>

    <!-- 5. Progres Pencairan Tahap 1 sampai Tahap 5 -->
    <div class="glass-card no-lift rounded-3xl p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-extrabold" style="color: var(--text-primary)">Progres Verifikasi & Penyelesaian Pending (Tahap 1 → Tahap 5)</h3>
          <p class="text-xs" style="color: var(--text-muted)">Melacak persentase pencairan & perbandingan Tarif RS dari BA Tahap 1 hingga Tahap 5.</p>
        </div>
        ${casemixState.lastSync ? `<span class="text-[11px]" style="color: var(--text-muted)">Sinkron terakhir: ${casemixState.lastSync} WIB</span>` : ''}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-5 gap-3">
        ${[1, 2, 3, 4, 5].map(s => {
          const st = stageTotals[s];
          const isFilled = st.pengajuan > 0 || st.tarifRs > 0 || st.disetujui > 0 || st.pending > 0;
          const stagePctCair = st.pengajuan > 0 ? ((st.disetujui / st.pengajuan) * 100).toFixed(1) : '0.0';
          return `
            <div class="rounded-2xl p-4 border ${isFilled ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-slate-500/5 border-slate-400/20 opacity-60'} space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full ${isFilled ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/15 text-slate-500'}">TAHAP ${s}</span>
                <span class="text-[11px] font-bold" style="color: var(--text-secondary)">${st.pasien.toLocaleString('id-ID')} Pasien</span>
              </div>
              <div class="pt-1 space-y-1 text-[11px]">
                <div class="flex justify-between">
                  <span style="color: var(--text-muted)">Pengajuan:</span>
                  <span class="font-bold" style="color: var(--text-primary)">${formatShortRp(st.pengajuan)}</span>
                </div>
                <div class="flex justify-between text-indigo-600">
                  <span>Tarif RS:</span>
                  <span class="font-bold">${formatShortRp(st.tarifRs)}</span>
                </div>
                <div class="flex justify-between text-emerald-600">
                  <span>Disetujui:</span>
                  <span class="font-bold">${formatShortRp(st.disetujui)} (${stagePctCair}%)</span>
                </div>
                <div class="flex justify-between text-amber-600">
                  <span>Pending:</span>
                  <span class="font-bold">${formatShortRp(st.pending)}</span>
                </div>
                <div class="flex justify-between text-rose-600">
                  <span>Tdk Layak:</span>
                  <span class="font-bold">${formatShortRp(st.tidakLayak)}</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

/**
 * TAB 2: TABEL MATRIKS REKAP TAHAP 1 - TAHAP 5 (DENGAN KOLOM TARIF RS)
 */
/**
- TAB 2: TABEL MATRIKS REKAP TAHAP 1 - TAHAP 5 (DENGAN KOLOM TARIF RS)
 */
function renderCasemixMatrixTab(body) {
  const stg = casemixState.selectedStageView;

  const groupedByMonth = CASEMIX_MONTHS.map(m => {
    const rj = (casemixState.records || []).find(r => r.bulan === m && r.jenisRawat === 'RAWAT JALAN') || { totalPasienPelayanan: 0, stages: {} };
    const ri = (casemixState.records || []).find(r => r.bulan === m && r.jenisRawat === 'RAWAT INAP') || { totalPasienPelayanan: 0, stages: {} };
    return { bulan: m, rj, ri };
  });

  body.innerHTML = `
    <div class="glass-card no-lift rounded-3xl p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-sm font-extrabold" style="color: var(--text-primary)">Matriks Laporan Klaim BPJS Tahun ${casemixState.year} — Tahap ${stg}</h3>
          <p class="text-xs" style="color: var(--text-muted)">Pilih Tahap verifikasi atau klik Edit untuk memperbarui angka langsung ke Spreadsheet.</p>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          ${[1, 2, 3, 4, 5].map(s => `
            <button onclick="casemixState.selectedStageView = ${s}; renderCasemixBody();"
              class="px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${stg === s ? 'bg-sky-600 text-white' : 'sec-btn hover:bg-sky-500/15'}">
              Tahap ${s}
            </button>
          `).join('')}

          <button onclick="printCasemixRecap()"
            class="ml-2 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 flex items-center gap-1.5">
            <i data-lucide="printer" class="w-3.5 h-3.5"></i>
            <span>Print Rekap</span>
          </button>
        </div>
      </div>

      <div id="casemix-print-area" class="overflow-x-auto rounded-2xl border" style="border-color: var(--card-divider)">
        <table class="w-full text-xs border-collapse">
          <thead>
            <tr class="bg-sky-600 text-white">
              <th class="p-2.5 text-left align-middle whitespace-nowrap border-r border-sky-500">BULAN</th>
              <th class="p-2.5 text-left align-middle whitespace-nowrap border-r border-sky-500">JENIS RAWAT</th>
              <th class="p-2.5 text-right align-middle whitespace-nowrap border-r border-sky-500">JML PASIEN</th>
              <th class="p-2.5 text-right align-middle whitespace-nowrap border-r border-sky-500">PASIEN KLAIM (T${stg})</th>
              <th class="p-2.5 text-right align-middle whitespace-nowrap border-r border-sky-500">PENGAJUAN</th>
              <th class="p-2.5 text-right align-middle whitespace-nowrap border-r border-sky-500 bg-indigo-700/80">TARIF RS</th>
              <th class="p-2.5 text-right align-middle whitespace-nowrap border-r border-sky-500">DISETUJUI</th>
              <th class="p-2.5 text-right align-middle whitespace-nowrap border-r border-sky-500">PENDING</th>
              <th class="p-2.5 text-right align-middle whitespace-nowrap border-r border-sky-500">TIDAK LAYAK</th>
              <th class="p-2.5 text-center align-middle whitespace-nowrap">AKSI</th>
            </tr>
          </thead>
          <tbody>
            ${groupedByMonth.map(grp => {
              const sRj = grp.rj.stages?.[stg] || { pasien: 0, pengajuan: 0, tarifRs: 0, disetujui: 0, pending: 0, tidakLayak: 0 };
              const sRi = grp.ri.stages?.[stg] || { pasien: 0, pengajuan: 0, tarifRs: 0, disetujui: 0, pending: 0, tidakLayak: 0 };

              const totPel = Number(grp.rj.totalPasienPelayanan || 0) + Number(grp.ri.totalPasienPelayanan || 0);
              const totPasienKlaim = Number(sRj.pasien || 0) + Number(sRi.pasien || 0);
              const totPengajuan = Number(sRj.pengajuan || 0) + Number(sRi.pengajuan || 0);
              const totTarifRs = Number(sRj.tarifRs || 0) + Number(sRi.tarifRs || 0);
              const totDisetujui = Number(sRj.disetujui || 0) + Number(sRi.disetujui || 0);
              const totPending = Number(sRj.pending || 0) + Number(sRi.pending || 0);
              const totTdkLayak = Number(sRj.tidakLayak || 0) + Number(sRi.tidakLayak || 0);

              return `
                <tr class="border-t-2 border-slate-400">
                  <td rowspan="3" class="p-2.5 font-extrabold align-middle whitespace-nowrap border-r-2 border-b-2 border-slate-400 bg-slate-50" style="color: var(--text-primary)">${grp.bulan}</td>
                  <td class="p-2 font-semibold align-middle whitespace-nowrap border-b border-slate-200" style="color: var(--text-primary)">RAWAT JALAN</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap border-b border-slate-200">${Number(grp.rj.totalPasienPelayanan || 0).toLocaleString('id-ID')}</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap border-b border-slate-200">${Number(sRj.pasien || 0).toLocaleString('id-ID')}</td>
                  <td class="p-2 text-right font-semibold align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRj.pengajuan)}</td>
                  <td class="p-2 text-right font-semibold text-indigo-600 align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRj.tarifRs)}</td>
                  <td class="p-2 text-right text-emerald-600 font-semibold align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRj.disetujui)}</td>
                  <td class="p-2 text-right text-amber-600 font-semibold align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRj.pending)}</td>
                  <td class="p-2 text-right text-rose-600 font-semibold align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRj.tidakLayak)}</td>
                  <td class="p-2 text-center align-middle whitespace-nowrap border-b border-slate-200">
                    <button onclick="prefillCasemixInput('${grp.bulan}', 'RAWAT JALAN', ${stg})"
                      class="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-600 hover:bg-amber-500 hover:text-white font-bold text-[11px]">
                      Edit
                    </button>
                  </td>
                </tr>
                <tr>
                  <td class="p-2 font-semibold align-middle whitespace-nowrap border-b border-slate-200" style="color: var(--text-primary)">RAWAT INAP</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap border-b border-slate-200">${Number(grp.ri.totalPasienPelayanan || 0).toLocaleString('id-ID')}</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap border-b border-slate-200">${Number(sRi.pasien || 0).toLocaleString('id-ID')}</td>
                  <td class="p-2 text-right font-semibold align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRi.pengajuan)}</td>
                  <td class="p-2 text-right font-semibold text-indigo-600 align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRi.tarifRs)}</td>
                  <td class="p-2 text-right text-emerald-600 font-semibold align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRi.disetujui)}</td>
                  <td class="p-2 text-right text-amber-600 font-semibold align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRi.pending)}</td>
                  <td class="p-2 text-right text-rose-600 font-semibold align-middle whitespace-nowrap border-b border-slate-200">${formatRpCasemix(sRi.tidakLayak)}</td>
                  <td class="p-2 text-center align-middle whitespace-nowrap border-b border-slate-200">
                    <button onclick="prefillCasemixInput('${grp.bulan}', 'RAWAT INAP', ${stg})"
                      class="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-600 hover:bg-amber-500 hover:text-white font-bold text-[11px]">
                      Edit
                    </button>
                  </td>
                </tr>
                <tr class="bg-slate-200/70 font-extrabold border-b-2 border-slate-400">
                  <td class="p-2 align-middle whitespace-nowrap" style="color: var(--text-primary)">TOTAL ${grp.bulan}</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap">${totPel.toLocaleString('id-ID')}</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap">${totPasienKlaim.toLocaleString('id-ID')}</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap">${formatRpCasemix(totPengajuan)}</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap text-indigo-600">${formatRpCasemix(totTarifRs)}</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap text-emerald-600">${formatRpCasemix(totDisetujui)}</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap text-amber-600">${formatRpCasemix(totPending)}</td>
                  <td class="p-2 text-right align-middle whitespace-nowrap text-rose-600">${formatRpCasemix(totTdkLayak)}</td>
                  <td class="p-2 text-center align-middle whitespace-nowrap opacity-50">—</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function prefillCasemixInput(bulan, jenisRawat, tahap) {
  openCasemixPasswordModal(() => {
    casemixState.activeTab = 'input';
    renderCasemixBody();
    setTimeout(() => {
      const elBulan = document.getElementById('inp-cmx-bulan');
      const elJenis = document.getElementById('inp-cmx-jenis');
      const elTahap = document.getElementById('inp-cmx-tahap');
      if (elBulan) elBulan.value = bulan;
      if (elJenis) elJenis.value = jenisRawat;
      if (elTahap) elTahap.value = String(tahap);
      loadExistingStageToForm();
    }, 50);
  });
}

/**
 * TAB 3: FORM INPUT / UPDATE TAHAP KLAIM BPJS (TERMASUK TARIF RS)
 */
function renderCasemixInputTab(body) {
  body.innerHTML = `
    <div class="glass-card no-lift rounded-3xl p-6 max-w-3xl mx-auto space-y-5">
      <div>
        <h3 class="text-base font-extrabold" style="color: var(--text-primary)">Input / Update Rekap Klaim BPJS (${casemixState.year})</h3>
        <p class="text-xs" style="color: var(--text-muted)">Pilih Bulan, Jenis Rawat, dan Tahap (1–5). Data lama di Spreadsheet akan otomatis dimuat jika sudah pernah diisi.</p>
      </div>

      <form onsubmit="submitCasemixStageForm(event)" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Bulan Pelayanan *</label>
            <select id="inp-cmx-bulan" onchange="loadExistingStageToForm()" required class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
              ${CASEMIX_MONTHS.map(m => `<option value="${m}">${m}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Jenis Rawat *</label>
            <select id="inp-cmx-jenis" onchange="loadExistingStageToForm()" required class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
              <option value="RAWAT JALAN">RAWAT JALAN</option>
              <option value="RAWAT INAP">RAWAT INAP</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Tahap Pengajuan / BA *</label>
            <select id="inp-cmx-tahap" onchange="loadExistingStageToForm()" required class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
              <option value="1">TAHAP 1 (Pengajuan Awal)</option>
              <option value="2">TAHAP 2 (Susulan / Pending 1)</option>
              <option value="3">TAHAP 3 (Susulan / Pending 2)</option>
              <option value="4">TAHAP 4 (Susulan / Pending 3)</option>
              <option value="5">TAHAP 5 (Final / Dispute)</option>
            </select>
          </div>
        </div>

        <div id="inp-cmx-prev-hint" class="hidden p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-700 font-semibold"></div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Total Pasien Pelayanan (Kolom C)</label>
            <input type="number" id="inp-cmx-total-pelayanan" min="0" placeholder="Contoh: 440" class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
          </div>
          <div>
            <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Jumlah Pasien Diajukan Tahap Ini *</label>
            <input type="number" id="inp-cmx-pasien" min="0" required placeholder="Contoh: 427" class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Nominal Pengajuan INA-CBGs (Rp) *</label>
            <input type="number" id="inp-cmx-pengajuan" min="0" oninput="recalcCasemixBalance()" required placeholder="0" class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
          </div>
          <div>
            <label class="block text-xs font-bold mb-1 text-indigo-600">Nominal Tarif RS / Billing (Rp) *</label>
            <input type="number" id="inp-cmx-tarif-rs" min="0" oninput="recalcCasemixBalance()" required placeholder="0" class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
          </div>
          <div>
            <label class="block text-xs font-bold mb-1 text-emerald-600">Nominal Disetujui / Terklaim (Rp) *</label>
            <input type="number" id="inp-cmx-disetujui" min="0" oninput="recalcCasemixBalance()" required placeholder="0" class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
          </div>
          <div>
            <label class="block text-xs font-bold mb-1 text-amber-600">Nominal Pending (Rp) *</label>
            <input type="number" id="inp-cmx-pending" min="0" oninput="recalcCasemixBalance()" required placeholder="0" class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-bold mb-1 text-rose-600">Nominal Tidak Layak (Rp) *</label>
            <input type="number" id="inp-cmx-tidak-layak" min="0" oninput="recalcCasemixBalance()" required placeholder="0" class="form-input w-full px-3 py-2.5 rounded-xl text-xs font-bold">
          </div>
        </div>

        <div id="inp-cmx-tarif-diff-box" class="p-3 rounded-2xl bg-indigo-500/10 text-indigo-700 text-xs font-bold flex items-center justify-between">
          <span>Selisih Paket (Pengajuan INA-CBGs - Tarif RS):</span>
          <span id="inp-cmx-tarif-diff-val">Rp0 (0%)</span>
        </div>

        <div id="inp-cmx-balance-box" class="p-3 rounded-2xl bg-slate-500/10 text-xs font-bold flex items-center justify-between">
          <span>Validasi Selisih (Pengajuan - [Disetujui + Pending + Tidak Layak]):</span>
          <span id="inp-cmx-balance-val">Rp0 (Balance)</span>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="submit" id="btn-save-cmx-stage"
            class="ios-btn px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md">
            Simpan ke Spreadsheet (${casemixState.year})
          </button>
        </div>
      </form>
    </div>
  `;

  loadExistingStageToForm();
}

function loadExistingStageToForm() {
  const bulan = document.getElementById('inp-cmx-bulan')?.value;
  const jenis = document.getElementById('inp-cmx-jenis')?.value;
  const tahap = Number(document.getElementById('inp-cmx-tahap')?.value || 1);

  const rec = (casemixState.records || []).find(r => r.bulan === bulan && r.jenisRawat === jenis);
  const st = rec?.stages?.[tahap] || {};

  document.getElementById('inp-cmx-total-pelayanan').value = rec?.totalPasienPelayanan || '';
  document.getElementById('inp-cmx-pasien').value = st.pasien || '';
  document.getElementById('inp-cmx-pengajuan').value = st.pengajuan || '';
  document.getElementById('inp-cmx-tarif-rs').value = st.tarifRs || '';
  document.getElementById('inp-cmx-disetujui').value = st.disetujui || '';
  document.getElementById('inp-cmx-pending').value = st.pending || '';
  document.getElementById('inp-cmx-tidak-layak').value = st.tidakLayak || '';

  const hintBox = document.getElementById('inp-cmx-prev-hint');
  if (tahap > 1 && rec?.stages?.[tahap - 1]) {
    const prevPending = Number(rec.stages[tahap - 1].pending || 0);
    hintBox.classList.remove('hidden');
    hintBox.innerHTML = `Info Tahap Sebelumnya (Tahap ${tahap - 1}): Sisa Pending tercatat sebesar <b>${formatRpCasemix(prevPending)}</b>.`;
  } else {
    hintBox.classList.add('hidden');
  }

  recalcCasemixBalance();
}

function recalcCasemixBalance() {
  const pengajuan = Number(document.getElementById('inp-cmx-pengajuan')?.value || 0);
  const tarifRs = Number(document.getElementById('inp-cmx-tarif-rs')?.value || 0);
  const disetujui = Number(document.getElementById('inp-cmx-disetujui')?.value || 0);
  const pending = Number(document.getElementById('inp-cmx-pending')?.value || 0);
  const tdkLayak = Number(document.getElementById('inp-cmx-tidak-layak')?.value || 0);

  const tarifDiffBox = document.getElementById('inp-cmx-tarif-diff-box');
  const tarifDiffVal = document.getElementById('inp-cmx-tarif-diff-val');
  if (tarifDiffBox && tarifDiffVal) {
    const selisihTarif = pengajuan - tarifRs;
    const crrPct = tarifRs > 0 ? ((pengajuan / tarifRs) * 100).toFixed(1) : '0.0';
    tarifDiffVal.textContent = `${formatRpCasemix(selisihTarif)} (CRR: ${crrPct}%)`;
  }

  const diff = pengajuan - (disetujui + pending + tdkLayak);
  const box = document.getElementById('inp-cmx-balance-box');
  const valEl = document.getElementById('inp-cmx-balance-val');
  if (!box || !valEl) return;

  if (diff === 0) {
    box.className = 'p-3 rounded-2xl bg-emerald-500/15 text-emerald-700 text-xs font-bold flex items-center justify-between';
    valEl.textContent = 'Rp0 (Balance / Cocok)';
  } else {
    box.className = 'p-3 rounded-2xl bg-rose-500/15 text-rose-700 text-xs font-bold flex items-center justify-between';
    valEl.textContent = `Selisih ${formatRpCasemix(diff)} (Cek kembali angka!)`;
  }
}

async function submitCasemixStageForm(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-save-cmx-stage');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const payload = {
      action: 'saveStageData',
      year: casemixState.year,
      bulan: document.getElementById('inp-cmx-bulan').value,
      jenisRawat: document.getElementById('inp-cmx-jenis').value,
      tahap: Number(document.getElementById('inp-cmx-tahap').value),
      totalPasienPelayanan: document.getElementById('inp-cmx-total-pelayanan').value,
      pasien: Number(document.getElementById('inp-cmx-pasien').value || 0),
      pengajuan: Number(document.getElementById('inp-cmx-pengajuan').value || 0),
      tarifRs: Number(document.getElementById('inp-cmx-tarif-rs').value || 0),
      disetujui: Number(document.getElementById('inp-cmx-disetujui').value || 0),
      pending: Number(document.getElementById('inp-cmx-pending').value || 0),
      tidakLayak: Number(document.getElementById('inp-cmx-tidak-layak').value || 0)
    };

    const res = await fetch(CASEMIX_API_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!json || !json.success) throw new Error(json?.error || 'Gagal menyimpan data.');

    if (typeof playSoftChime === 'function') playSoftChime();
    if (typeof showToast === 'function') showToast(json.message || 'Tersimpan!', 'teal');
    casemixState.activeTab = 'dashboard';
    await fetchCasemixData(true);
  } catch (err) {
    alert('Error simpan Casemix: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = `Simpan ke Spreadsheet (${casemixState.year})`;
  }
}

/**
 * TAB 4: MONITORING KLAIM PENDING REAL-TIME (INTEGRASI MULTI-SPREADSHEET BULANAN)
 */
const DEFAULT_PENDING_SHEETS = [
  {
    id: 'aug-2026',
    label: 'Agustus 2026',
    url: 'https://docs.google.com/spreadsheets/d/1mse6G5HViRgaPrInZOqg-OkYTEtf0CVkDYDxW3GMk6M/edit?gid=61008749#gid=61008749'
  },
  {
    id: 'sep-2026',
    label: 'September 2026',
    url: 'https://docs.google.com/spreadsheets/d/1jWYGSnCJOmqfyv-5BVRi_JShRpO9gCypHzv-zrxmq7s/edit?gid=22621099#gid=22621099'
  },
  {
    id: 'oct-2026',
    label: 'Oktober 2026',
    url: 'https://docs.google.com/spreadsheets/d/17a0Q1QytqWrEThOgBzYeGZybJEcqrmfIsvDYlCpRNvM/edit?gid=2016872226#gid=2016872226'
  }
];

const pendingMonitorState = {
  sources: JSON.parse(localStorage.getItem('casemix_pending_links') || 'null') || DEFAULT_PENDING_SHEETS,
  activeSourceId: null,
  activeTabIndex: 0,
  searchQuery: '',
  statusFilter: 'ALL',
  loading: false,
  error: null,
  data: null
};

if (!pendingMonitorState.activeSourceId && pendingMonitorState.sources.length) {
  pendingMonitorState.activeSourceId = pendingMonitorState.sources[0].id;
}

function renderCasemixPendingLogTab(body) {
  const activeSrc = pendingMonitorState.sources.find(s => s.id === pendingMonitorState.activeSourceId) || pendingMonitorState.sources[0];

  body.innerHTML = `
    <div class="space-y-4">
      <div class="glass-card no-lift rounded-3xl p-5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-extrabold" style="color: var(--text-primary)">Sumber Spreadsheet Pending BPJS</h3>
            <p id="pnd-sync-info" class="text-[11px]" style="color: var(--text-muted)">Memuat status sinkronisasi...</p>
          </div>
          <div class="flex items-center gap-2">
            <a href="${activeSrc ? activeSrc.url : '#'}" target="_blank"
              class="ios-btn sec-btn px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
              <span>Buka Sheet</span>
            </a>
            <button onclick="fetchPendingMonitorData(true)"
              class="ios-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-700 flex items-center gap-1.5">
              <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
              <span>Refresh Pending</span>
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          ${pendingMonitorState.sources.map(src => {
            const isSel = src.id === pendingMonitorState.activeSourceId;
            return `
              <div class="inline-flex items-center rounded-full border transition ${isSel ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'sec-btn border-slate-300/40'}">
                <button onclick="selectPendingMonthSource('${src.id}')" class="px-3.5 py-1.5 text-xs font-bold">
                  ${src.label}
                </button>
                ${src.id.startsWith('custom-') ? `
                  <button onclick="removePendingMonthSource('${src.id}')" title="Hapus link ini"
                    class="pr-2.5 pl-1 text-xs opacity-75 hover:opacity-100">×</button>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <form onsubmit="addPendingSpreadsheetLink(event)" class="pt-3 border-t flex flex-wrap gap-2" style="border-color: var(--card-divider)">
          <input type="text" id="pnd-new-label" placeholder="Label Bulan (mis. November 2026)" required
            class="form-input px-3 py-2 rounded-xl text-xs font-semibold w-full sm:w-52" />
          <input type="url" id="pnd-new-url" placeholder="Tempel link Google Spreadsheet pendingan baru di sini..." required
            class="form-input px-3 py-2 rounded-xl text-xs flex-1 min-w-[220px]" />
          <button type="submit" class="ios-btn px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold">
            + Simpan Link Bulan
          </button>
        </form>
      </div>

      <div id="pnd-content-area"></div>
    </div>
  `;

  if (!pendingMonitorState.data && !pendingMonitorState.loading && !pendingMonitorState.error) {
    fetchPendingMonitorData(true);
  } else {
    renderPendingMonitorContent();
  }
}

function selectPendingMonthSource(id) {
  pendingMonitorState.activeSourceId = id;
  pendingMonitorState.activeTabIndex = 0;
  pendingMonitorState.data = null;
  pendingMonitorState.error = null;
  renderCasemixBody();
}

function addPendingSpreadsheetLink(e) {
  e.preventDefault();
  const label = document.getElementById('pnd-new-label')?.value.trim();
  const url = document.getElementById('pnd-new-url')?.value.trim();
  if (!label || !url) return;

  const newItem = { id: 'custom-' + Date.now(), label, url };
  pendingMonitorState.sources.push(newItem);
  localStorage.setItem('casemix_pending_links', JSON.stringify(pendingMonitorState.sources));

  if (typeof showToast === 'function') showToast(`Link ${label} disimpan!`, 'teal');
  selectPendingMonthSource(newItem.id);
}

function removePendingMonthSource(id) {
  if (!confirm('Hapus link bulan kustom ini dari daftar?')) return;
  pendingMonitorState.sources = pendingMonitorState.sources.filter(s => s.id !== id);
  localStorage.setItem('casemix_pending_links', JSON.stringify(pendingMonitorState.sources));
  if (pendingMonitorState.activeSourceId === id) {
    pendingMonitorState.activeSourceId = pendingMonitorState.sources[0]?.id || null;
    pendingMonitorState.data = null;
  }
  renderCasemixBody();
}

async function fetchPendingMonitorData(force = false) {
  const apiUrl = typeof CASEMIX_PENDING_API_URL !== 'undefined' ? CASEMIX_PENDING_API_URL : '';
  if (!apiUrl || apiUrl.includes('PASTE_DEPLOYMENT_ID')) {
    pendingMonitorState.error = 'CASEMIX_PENDING_API_URL di assets/js/config.js belum diisi.';
    renderPendingMonitorContent();
    return;
  }

  const src = pendingMonitorState.sources.find(s => s.id === pendingMonitorState.activeSourceId);
  if (!src) return;
  if (pendingMonitorState.loading && !force) return;

  pendingMonitorState.loading = true;
  pendingMonitorState.error = null;
  renderPendingMonitorContent();

  try {
    const res = await fetch(`${apiUrl}?action=fetch&url=${encodeURIComponent(src.url)}&t=${Date.now()}`);
    const json = await res.json();
    if (json.status !== 'ok') throw new Error(json.message || 'Gagal membaca spreadsheet');

    pendingMonitorState.data = json.data;
    pendingMonitorState.activeTabIndex = 0;
  } catch (err) {
    pendingMonitorState.error = err.message;
  } finally {
    pendingMonitorState.loading = false;
    renderPendingMonitorContent();
  }
}

function renderPendingMonitorContent() {
  const area = document.getElementById('pnd-content-area');
  const syncInfo = document.getElementById('pnd-sync-info');
  if (!area) return;

  if (pendingMonitorState.error) {
    if (syncInfo) syncInfo.textContent = 'Gagal sinkronisasi spreadsheet.';
    area.innerHTML = `
      <div class="glass-card no-lift rounded-3xl p-8 text-center border border-rose-500/30 space-y-2">
        <p class="text-xs font-bold text-rose-600">Error: ${pendingMonitorState.error}</p>
        <p class="text-[11px]" style="color: var(--text-muted)">Pastikan URL Apps Script CASEMIX_PENDING_API_URL di config.js sudah benar dan akses sheet terbuka.</p>
      </div>
    `;
    return;
  }

  if (pendingMonitorState.loading || !pendingMonitorState.data) {
    if (syncInfo) syncInfo.textContent = 'Menarik data real-time dari Google Spreadsheet...';
    area.innerHTML = `
      <div class="glass-card no-lift rounded-3xl p-10 text-center space-y-3">
        <div class="inline-block w-7 h-7 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
        <p class="text-xs font-semibold" style="color: var(--text-secondary)">Membaca tab RITL / RJTL & riwayat tanya-jawab BPJS...</p>
      </div>
    `;
    return;
  }

  const d = pendingMonitorState.data;
  if (syncInfo) {
    const waktu = d.lastSync ? new Date(d.lastSync).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-';
    syncInfo.innerHTML = `File: <b>${d.spreadsheetTitle}</b> • Terdeteksi <b>Tahap ${d.detectedStage}</b> • Sinkron: ${waktu} WIB`;
  }

  const isValidSepRow = (r) => {
    const nama = String(r.nama_pasien || '').trim();
    const inacbg = String(r.inacbg || '').trim();
    const tglMasuk = String(r.tgl_masuk || '').toLowerCase();
    if (tglMasuk.includes('rawat di igd') || tglMasuk.includes('rawat igd')) return false;
    return Boolean(nama || inacbg);
  };

  const tabs = d.tabs || [];
  const activeTab = tabs[pendingMonitorState.activeTabIndex] || { rows: [], sheetName: '-', tahap: d.detectedStage };
  const rows = (activeTab.rows || []).filter(isValidSepRow);

  const q = pendingMonitorState.searchQuery.toLowerCase();
  const st = pendingMonitorState.statusFilter;

  const filtered = rows.filter(r => {
    const matchStatus = st === 'ALL' || r.status_verifikasi === st;
    const hay = `${r.sep} ${r.nama_pasien} ${r.mrn} ${r.dpjp} ${r.inacbg} ${r.diaglist}`.toLowerCase();
    return matchStatus && hay.includes(q);
  });

  const jmlLayak = rows.filter(r => r.status_verifikasi === 'Layak').length;
  const totalTarif = rows.reduce((acc, r) => acc + Number(r.total_tarif || 0), 0);

  area.innerHTML = `
    <div class="space-y-4">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="glass-card no-lift rounded-2xl p-4 border-l-4 border-sky-500">
          <div class="text-[11px] font-bold uppercase" style="color: var(--text-muted)">Status & Total Tab</div>
          <div class="mt-1 text-lg font-extrabold" style="color: var(--text-primary)">${rows.length} SEP <span class="text-xs font-bold text-sky-600">(Tahap ${d.detectedStage})</span></div>
        </div>
        <div class="glass-card no-lift rounded-2xl p-4 border-l-4 border-emerald-500">
          <div class="text-[11px] font-bold uppercase" style="color: var(--text-muted)">Layak / Selesai</div>
          <div class="mt-1 text-lg font-extrabold text-emerald-600">${jmlLayak} SEP</div>
        </div>
        <div class="glass-card no-lift rounded-2xl p-4 border-l-4 border-rose-500">
          <div class="text-[11px] font-bold uppercase" style="color: var(--text-muted)">Masih Proses / Sanggah</div>
          <div class="mt-1 text-lg font-extrabold text-rose-600">${rows.length - jmlLayak} SEP</div>
        </div>
        <div class="glass-card no-lift rounded-2xl p-4 border-l-4 border-amber-500">
          <div class="text-[11px] font-bold uppercase" style="color: var(--text-muted)">Total Tarif INA-CBG</div>
          <div class="mt-1 text-lg font-extrabold" style="color: var(--text-primary)">${formatRpCasemix(totalTarif)}</div>
        </div>
      </div>

      <div class="glass-card no-lift rounded-3xl p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            ${tabs.map((t, idx) => {
              const validCount = (t.rows || []).filter(isValidSepRow).length;
              return `
                <button onclick="switchPendingSheetTab(${idx})"
                  class="px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${idx === pendingMonitorState.activeTabIndex ? 'bg-slate-900 text-white shadow-sm' : 'sec-btn hover:bg-slate-500/15'}">
                  ${t.sheetName} (${validCount}) • T${t.tahap}
                </button>
              `;
            }).join('')}
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <select onchange="pendingMonitorState.statusFilter = this.value; renderPendingMonitorContent();"
              class="form-input px-3 py-2 rounded-xl text-xs font-bold">
              <option value="ALL" ${st === 'ALL' ? 'selected' : ''}>Semua Status</option>
              <option value="Belum Dijawab RS" ${st === 'Belum Dijawab RS' ? 'selected' : ''}>Belum Dijawab RS</option>
              <option value="Proses / Sanggah" ${st === 'Proses / Sanggah' ? 'selected' : ''}>Proses / Sanggah</option>
              <option value="Layak" ${st === 'Layak' ? 'selected' : ''}>Layak</option>
            </select>
            <input type="text" value="${pendingMonitorState.searchQuery.replace(/"/g, '&quot;')}"
              oninput="pendingMonitorState.searchQuery = this.value; renderPendingMonitorContent();"
              placeholder="Cari SEP, Pasien, MRN, DPJP..."
              class="form-input px-3 py-2 rounded-xl text-xs min-w-[220px]" />
          </div>
        </div>

        <div class="overflow-x-auto rounded-2xl border" style="border-color: var(--card-divider)">
          <table class="w-full text-xs border-collapse">
            <thead>
              <tr class="border-b text-left bg-slate-500/5" style="border-color: var(--card-divider); color: var(--text-muted)">
                <th class="p-3">No</th>
                <th class="p-3">No. SEP & Pasien</th>
                <th class="p-3">Tgl & LOS</th>
                <th class="p-3">INA-CBG & Diagnosa</th>
                <th class="p-3 text-right">Tarif INA-CBG</th>
                <th class="p-3">DPJP</th>
                <th class="p-3">Ringkasan Konfirmasi</th>
                <th class="p-3">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y" style="border-color: var(--card-divider)">
              ${filtered.length ? filtered.map((r, i) => {
                const badgeCls = r.status_verifikasi === 'Layak'
                  ? 'bg-emerald-500/15 text-emerald-600'
                  : r.status_verifikasi === 'Belum Dijawab RS'
                    ? 'bg-rose-500/15 text-rose-600'
                    : 'bg-amber-500/15 text-amber-600';
                const diskusi = r.diskusi || [];
                const lastMsg = diskusi.length ? diskusi[diskusi.length - 1].teks : '-';
                const originalIdx = (activeTab.rows || []).indexOf(r);

                return `
                  <tr class="hover:bg-slate-500/5 transition">
                    <td onclick="openPendingDetailModal(${originalIdx})" title="Klik untuk lihat rincian konfirmasi"
                      class="p-3 font-semibold cursor-pointer hover:text-sky-600">
                      ${i + 1}
                    </td>
                    <td onclick="openPendingDetailModal(${originalIdx})" title="Klik untuk lihat rincian konfirmasi"
                      class="p-3 cursor-pointer group">
                      <div class="font-extrabold group-hover:text-sky-600 transition" style="color: var(--text-primary)">${r.nama_pasien || '-'}</div>
                      <div class="font-mono font-bold text-sky-600 underline decoration-sky-500/40 group-hover:decoration-sky-600">${r.sep || '-'}</div>
                      <div class="text-[11px]" style="color: var(--text-muted)">MRN: ${r.mrn || '-'} • Kls ${r.kelas_rawat || '-'}</div>
                    </td>
                    <td class="p-3 whitespace-nowrap">
                      <div>${r.tgl_masuk || '-'} s/d ${r.tgl_pulang || '-'}</div>
                      <span class="inline-block mt-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-600 font-bold text-[10px]">LOS: ${r.los || 0}</span>
                    </td>
                    <td class="p-3">
                      <div class="font-extrabold" style="color: var(--text-primary)">${r.inacbg || '-'}</div>
                      <div class="text-[11px]">ICD-10: ${r.diaglist || '-'}</div>
                      <div class="text-[11px]" style="color: var(--text-muted)">ICD-9: ${r.proclist || '-'}</div>
                    </td>
                    <td class="p-3 text-right font-extrabold whitespace-nowrap">${formatRpCasemix(r.total_tarif)}</td>
                    <td class="p-3 text-[11px]">${r.dpjp || '-'}</td>
                    <td onclick="openPendingDetailModal(${originalIdx})" title="Klik untuk lihat rincian konfirmasi"
                      class="p-3 max-w-[260px] cursor-pointer group">
                      <div class="truncate text-[11px] group-hover:text-sky-600 transition" style="color: var(--text-secondary)">${lastMsg || '-'}</div>
                      <div class="flex items-center gap-2 mt-1">
                        <span class="text-[10px] font-bold text-sky-600 group-hover:underline">Lihat detail (${diskusi.length})</span>
                        ${r.pic ? `<span class="text-[10px] font-bold text-emerald-600">• PIC: ${r.pic}</span>` : ''}
                      </div>
                    </td>
                    <td class="p-3 whitespace-nowrap">
                      <span class="px-2.5 py-1 rounded-full font-bold text-[11px] ${badgeCls}">${r.status_verifikasi || '-'}</span>
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="8" class="p-8 text-center" style="color: var(--text-muted)">Tidak ada data klaim pending yang cocok dengan filter.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function switchPendingSheetTab(idx) {
  pendingMonitorState.activeTabIndex = idx;
  renderPendingMonitorContent();
}

function openPendingDetailModal(rowIdx) {
  const tab = pendingMonitorState.data?.tabs?.[pendingMonitorState.activeTabIndex];
  const r = tab?.rows?.[rowIdx];
  if (!r) return;

  const modal = document.getElementById('app-modal');
  const titleEl = document.getElementById('modal-title');
  const extLink = document.getElementById('modal-ext-link');
  const bodyEl = document.getElementById('modal-body');

  if (!modal || !bodyEl) return;

  if (titleEl) titleEl.textContent = `${r.nama_pasien} (${r.sep})`;
  if (extLink) {
    const src = pendingMonitorState.sources.find(s => s.id === pendingMonitorState.activeSourceId);
    extLink.href = src ? src.url : '#';
  }

  const diskusi = r.diskusi || [];
  bodyEl.innerHTML = `
    <div class="p-6 space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white p-4 rounded-2xl border border-slate-200 text-xs">
        <div><span class="text-slate-400 block text-[10px] font-bold uppercase">MRN / No. Kartu</span><b>${r.mrn || '-'}</b><br/><span class="text-[11px] text-slate-500">${r.nokartu || '-'}</span></div>
        <div><span class="text-slate-400 block text-[10px] font-bold uppercase">INA-CBG</span><b>${r.inacbg || '-'}</b><br/><span class="text-[11px] text-slate-500">${r.deskripsi_inacbg || '-'}</span></div>
        <div><span class="text-slate-400 block text-[10px] font-bold uppercase">Diagnosa & Prosedur</span><b>${r.diaglist || '-'}</b><br/><span class="text-[11px] text-slate-500">${r.proclist || '-'}</span></div>
        <div><span class="text-slate-400 block text-[10px] font-bold uppercase">Tarif INA-CBG / RS</span><b class="text-emerald-600">${formatRpCasemix(r.total_tarif)}</b><br/><span class="text-[11px] text-slate-500">RS: ${r.tarif_rs ? formatRpCasemix(r.tarif_rs) : '-'}</span></div>
      </div>

      <div class="text-xs text-slate-600 px-1">
        <b>DPJP:</b> ${r.dpjp || '-'} • <b>Info:</b> ${r.algo || '-'} ${r.pic ? `• <b>PIC:</b> ${r.pic}` : ''}
      </div>

      <div class="space-y-3">
        ${diskusi.length ? diskusi.map((d, idx) => `
          <div class="p-4 rounded-2xl border text-xs leading-relaxed ${d.tipe === 'BPJS' ? 'bg-rose-50/80 border-rose-200' : 'bg-sky-50/80 border-sky-200'}">
            <div class="flex items-center justify-between mb-1.5 font-extrabold ${d.tipe === 'BPJS' ? 'text-rose-700' : 'text-sky-700'}">
              <span>${d.label}</span>
              <button onclick="copyPendingChatText(${rowIdx}, ${idx})"
                class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[10.5px] font-bold">
                Salin Teks
              </button>
            </div>
            <p class="whitespace-pre-wrap text-slate-800 m-0">${d.teks || '<em class="text-slate-400">(Belum diisi)</em>'}</p>
          </div>
        `).join('') : '<p class="text-xs text-slate-400 text-center py-6">Belum ada catatan konfirmasi BPJS / jawaban RS.</p>'}
      </div>
    </div>
  `;

  modal.classList.remove('hidden');
}

function copyPendingChatText(rowIdx, chatIdx) {
  const teks = pendingMonitorState.data?.tabs?.[pendingMonitorState.activeTabIndex]?.rows?.[rowIdx]?.diskusi?.[chatIdx]?.teks || '';
  navigator.clipboard.writeText(teks);
  if (typeof showToast === 'function') {
    showToast('Teks konfirmasi berhasil disalin!', 'teal');
  } else {
    alert('Teks berhasil disalin!');
  }
}

function printCasemixRecap() {
  const area = document.getElementById('casemix-print-area');
  if (!area) return;
  const win = window.open('', '_blank');
  win.document.write(`
    <html>
      <head>
        <title>Laporan Klaim BPJS ${casemixState.year} - RS Cikarang Medika</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 11px; padding: 20px; }
          h2 { margin: 0 0 4px 0; }
          p { margin: 0 0 12px 0; color: #555; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #999; padding: 6px 8px; }
          th { background: #1d4ed8; color: #fff; }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
        </style>
      </head>
      <body>
        <h2>LAPORAN PENGAJUAN & PENCAIRAN KLAIM BPJS TAHUN ${casemixState.year}</h2>
        <p>RS Cikarang Medika • Tahap ${casemixState.selectedStageView}</p>
        ${area.innerHTML}
        <script>window.onload = function() { window.print(); };</script>
      </body>
    </html>
  `);
  win.document.close();
}