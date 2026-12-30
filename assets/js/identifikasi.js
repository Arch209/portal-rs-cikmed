/**
 * MODUL KETEPATAN IDENTIFIKASI PASIEN (INM / SKP 1)
 * RS Cikarang Medika - Komite Mutu
 */

const IDENTIFIKASI_RUANGAN_LIST = [
  'RANAP Lt.2', 'RANAP Lt.3', 'IGD', 'LABORATORIUM', 'FARMASI',
  'ICU', 'BAYI SEHAT', 'RADIOLOGI', 'NICU', 'OK', 'KASIR', 'VK', 'REKAM MEDIS'
];

const IDENTIFIKASI_INDIKATOR = [
  {
    key: 'ind1',
    shortTitle: 'Label & Identitas Gelang',
    label: 'Gelang Identifikasi pasien dari : label identifikasi, nama pasien, tanggal lahir, no rekam medis',
    allowNa: false
  },
  {
    key: 'ind2',
    shortTitle: 'Pemasangan & Keterbacaan',
    label: 'Gelang identifikasi pasien terpasang secara tepat (sesuai jenis kelamin) dan tulisan terbaca jelas',
    allowNa: true
  },
  {
    key: 'ind3',
    shortTitle: 'Sebut Nama & Tgl Lahir',
    label: 'Petugas selalu meminta pasien untuk menyebutkan nama dan tanggal lahir',
    allowNa: false
  },
  {
    key: 'ind4',
    shortTitle: 'Cocok Visual Gelang vs RM',
    label: 'Petugas wajib melakukan pencocokan secara visual antara gelang identifikasi dengan rekam medis',
    allowNa: true
  },
  {
    key: 'ind5',
    shortTitle: 'Pemberian Obat/Terapi',
    label: 'Memberikan Obat/Terapi',
    allowNa: true
  },
  {
    key: 'ind6',
    shortTitle: 'Melakukan Tindakan',
    label: 'Melakukan tindakan ( OP, Pasang Infus, Dll. )',
    allowNa: true
  },
  {
    key: 'ind7',
    shortTitle: 'Pengambilan Specimen',
    label: 'Pengambilan Specimen ( Darah, Feces, Urin )',
    allowNa: true
  },
  {
    key: 'ind8',
    shortTitle: 'Mengantar Bayi',
    label: 'Mengantar Bayi',
    allowNa: true
  },
  {
    key: 'ind9',
    shortTitle: 'Transfusi Darah',
    label: 'Pemberian Transfusi Darah',
    allowNa: true
  },
  {
    key: 'ind10',
    shortTitle: 'Pemeriksaan Penunjang',
    label: 'Pemeriksaan Penunjang ( Lab, Radiologi )',
    allowNa: true
  }
];

let identifikasiState = {
  subTab: 'form', // 'form' | 'dashboard'
  loading: false,
  activeSheet: '',
  sheets: [],
  records: [],
  filterRuangan: 'ALL',
  chartUnitInstance: null,
  chartIndikatorInstance: null
};

function openIdentifikasiWorkspace(tab = 'form') {
  identifikasiState.subTab = tab;
  if (typeof selectSection === 'function' && currentSection !== 'identifikasi-workspace') {
    selectSection('identifikasi-workspace');
    return;
  }
  renderIdentifikasiWorkspace();
  if (tab === 'dashboard' && identifikasiState.records.length === 0) {
    fetchIdentifikasiData();
  }
}

function openIdentifikasiSpreadsheet() {
  modal.classList.remove('hidden');
  modalExtLink.classList.add('hidden');
  modalTitle.textContent = 'Akses Spreadsheet Identifikasi Pasien';

  modalBody.innerHTML = `<form onsubmit="confirmOpenIdentifikasiSpreadsheet(event)" class="p-5 sm:p-6 space-y-4">
    <div class="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs space-y-1">
      <p class="font-extrabold text-sky-700">Proteksi Spreadsheet</p>
      <p class="text-slate-700">Masukkan password Komite Mutu untuk membuka Spreadsheet <b>Identifikasi Pasien</b>.</p>
    </div>

    <div>
      <label for="identifikasi-sheet-password" class="block text-xs font-bold mb-1.5 text-slate-800">Password Komite Mutu *</label>
      <input
        type="password"
        id="identifikasi-sheet-password"
        required
        autocomplete="off"
        placeholder="Masukkan password..."
        class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold"
      />
    </div>

    <div class="pt-2 flex items-center justify-end gap-2.5">
      <button type="button" onclick="closeModal()" class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-semibold">Batal</button>
      <button type="submit" class="ios-btn px-5 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-600/25 flex items-center gap-1.5">
        <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        <span>Buka Spreadsheet</span>
      </button>
    </div>
  </form>`;

  if (typeof lucide !== 'undefined') lucide.createIcons({ root: modalBody });
  setTimeout(() => document.getElementById('identifikasi-sheet-password')?.focus(), 80);
}

function confirmOpenIdentifikasiSpreadsheet(e) {
  e.preventDefault();
  const pwInput = document.getElementById('identifikasi-sheet-password');
  const pass = pwInput ? pwInput.value.trim() : '';

  if (pass === 'mutu2026') {
    closeModal();
    window.open(IDENTIFIKASI_SPREADSHEET_URL, '_blank');
  } else {
    if (typeof showToast === 'function') {
      showToast('Password salah! Akses ke Spreadsheet ditolak.', 'rose');
    }
    if (pwInput) {
      pwInput.value = '';
      pwInput.focus();
    }
  }
}

async function fetchIdentifikasiData(sheetOverride = '') {
  if (typeof IDENTIFIKASI_API_URL === 'undefined' || !IDENTIFIKASI_API_URL || IDENTIFIKASI_API_URL.includes('GANTI_URL')) {
    if (typeof showToast === 'function') {
      showToast('IDENTIFIKASI_API_URL belum diisi di config.js', 'amber');
    }
    return;
  }

  identifikasiState.loading = true;
  renderIdentifikasiWorkspace();

  try {
    const targetSheet = sheetOverride || identifikasiState.activeSheet || '';
    const url = targetSheet
      ? `${IDENTIFIKASI_API_URL}?action=getData&sheet=${encodeURIComponent(targetSheet)}`
      : `${IDENTIFIKASI_API_URL}?action=getData`;

    const res = await fetch(url);
    const json = await res.json();

    if (json.success) {
      identifikasiState.activeSheet = json.activeSheet || '';
      identifikasiState.sheets = json.sheets || [];
      identifikasiState.records = json.records || [];
    } else {
      throw new Error(json.error || 'Gagal memuat data.');
    }
  } catch (err) {
    console.error('Error fetchIdentifikasiData:', err);
    if (typeof showToast === 'function') {
      showToast('Gagal mengambil data Identifikasi Pasien: ' + err.message, 'rose');
    }
  } finally {
    identifikasiState.loading = false;
    renderIdentifikasiWorkspace();
  }
}

function renderIdentifikasiWorkspace() {
  const target = (typeof workspaceEl !== 'undefined' && workspaceEl)
    ? workspaceEl
    : document.getElementById('workspace-container');
  if (!target) return;

  const sheetOptions = (identifikasiState.sheets.length ? identifikasiState.sheets : ['OKTOBER'])
    .map(s => `<option value="${s}" ${s === identifikasiState.activeSheet ? 'selected' : ''}>Bulan: ${s}</option>`)
    .join('');

  const topBar = `
    <div class="glass-card no-lift rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 mb-5">
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="selectSection('mutu-inm')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="arrow-left" class="w-4 h-4"></i>
          <span>Kembali</span>
        </button>

        <div class="flex items-center gap-1.5 bg-slate-500/10 p-1 rounded-2xl border border-slate-400/20">
          <button type="button" onclick="identifikasiState.subTab='form'; renderIdentifikasiWorkspace()"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${identifikasiState.subTab === 'form' ? 'bg-sky-600 text-white shadow-sm' : 'opacity-75 hover:opacity-100'}">
            Isi Pemantauan
          </button>
          <button type="button" onclick="identifikasiState.subTab='dashboard'; renderIdentifikasiWorkspace(); fetchIdentifikasiData()"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${identifikasiState.subTab === 'dashboard' ? 'bg-sky-600 text-white shadow-sm' : 'opacity-75 hover:opacity-100'}">
            Dashboard & Grafik
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        ${identifikasiState.subTab === 'dashboard' ? `
          <select onchange="fetchIdentifikasiData(this.value)" class="form-input px-3 py-2 rounded-2xl text-xs font-bold">
            ${sheetOptions}
          </select>
          <button type="button" onclick="fetchIdentifikasiData()" class="ios-btn sec-btn px-3 py-2 rounded-2xl text-xs font-bold flex items-center gap-1">
            <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
            <span>Sync</span>
          </button>
        ` : ''}
        <button type="button" onclick="openIdentifikasiSpreadsheet()"
          class="ios-btn px-3.5 py-2 rounded-2xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm">
          <i data-lucide="lock" class="w-3.5 h-3.5"></i>
          <span>Spreadsheet</span>
        </button>
      </div>
    </div>
  `;

  let bodyHtml = '';

  if (identifikasiState.subTab === 'form') {
    const ruanganOpts = IDENTIFIKASI_RUANGAN_LIST.map(r => `<option value="${r}">${r}</option>`).join('');
    const bulanNow = ['JANUARI','FEBRUARI','MARET','APRIL','MEI','JUNI','JULI','AGUSTUS','SEPTEMBER','OKTOBER','NOVEMBER','DESEMBER'][new Date().getMonth()];

    bodyHtml = `
      <form id="form-identifikasi" onsubmit="submitIdentifikasiForm(event)" class="max-w-3xl mx-auto space-y-4">
        <div class="glass-card no-lift rounded-3xl overflow-hidden border-t-8 border-t-sky-600 p-6">
          <h3 class="text-lg font-extrabold" style="color: var(--text-primary)">
            Form Pemantauan Pelaksanaan Ketepatan Identifikasi Pasien RS
          </h3>
          <p class="text-xs mt-1" style="color: var(--text-muted)">
            Data langsung tersimpan ke Google Spreadsheet (Tab <strong>${bulanNow}</strong>) dan dihitung otomatis persentase kepatuhannya.
          </p>
        </div>

        <div class="glass-card no-lift rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Petugas <span class="text-rose-500">*</span></label>
            <input type="text" name="namaPetugas" required placeholder="Masukkan nama petugas..." class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Ruangan <span class="text-rose-500">*</span></label>
            <select name="ruangan" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold">
              <option value="">-- Pilih Ruangan --</option>
              ${ruanganOpts}
            </select>
          </div>
        </div>

        <div class="space-y-3">
          ${IDENTIFIKASI_INDIKATOR.map((ind, idx) => `
            <div class="glass-card no-lift rounded-3xl p-5">
              <p class="text-xs sm:text-sm font-bold mb-3" style="color: var(--text-primary)">
                ${idx + 1}. ${ind.label} <span class="text-rose-500">*</span>
              </p>
              <div class="grid grid-cols-1 ${ind.allowNa ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-2.5">
                <label class="cursor-pointer">
                  <input type="radio" name="${ind.key}" value="YA" required class="peer hidden" />
                  <div class="py-2.5 px-3 rounded-2xl border border-slate-300/60 text-center text-xs font-bold peer-checked:bg-emerald-600 peer-checked:text-white peer-checked:border-emerald-600 transition">
                    YA
                  </div>
                </label>
                <label class="cursor-pointer">
                  <input type="radio" name="${ind.key}" value="TIDAK" required class="peer hidden" />
                  <div class="py-2.5 px-3 rounded-2xl border border-slate-300/60 text-center text-xs font-bold peer-checked:bg-rose-600 peer-checked:text-white peer-checked:border-rose-600 transition">
                    TIDAK
                  </div>
                </label>
                ${ind.allowNa ? `
                  <label class="cursor-pointer">
                    <input type="radio" name="${ind.key}" value="TIDAK ADA TINDAKAN" required class="peer hidden" />
                    <div class="py-2.5 px-3 rounded-2xl border border-slate-300/60 text-center text-xs font-bold peer-checked:bg-slate-600 peer-checked:text-white peer-checked:border-slate-600 transition">
                      TIDAK ADA TINDAKAN
                    </div>
                  </label>
                ` : ''}
              </div>
            </div>
          `).join('')}
        </div>

        <div class="glass-card no-lift rounded-3xl p-5 flex items-center justify-end gap-2.5">
          <button type="reset" class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-bold">Reset Form</button>
          <button type="submit" id="btn-submit-identifikasi" class="ios-btn px-6 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold shadow-lg shadow-sky-600/25 flex items-center gap-2">
            <i data-lucide="send" class="w-4 h-4"></i>
            <span>Kirim Pemantauan</span>
          </button>
        </div>
      </form>
    `;
  } else {
    const filteredRecords = identifikasiState.filterRuangan === 'ALL'
      ? identifikasiState.records
      : identifikasiState.records.filter(r => r.ruangan === identifikasiState.filterRuangan);

    const totalObs = filteredRecords.length;
    const avgKepatuhan = totalObs > 0
      ? (filteredRecords.reduce((acc, r) => acc + Number(r.persentase || 0), 0) / totalObs).toFixed(1)
      : '0.0';
    const count100 = filteredRecords.filter(r => Number(r.persentase) >= 100).length;
    const countBelow = filteredRecords.filter(r => Number(r.persentase) < 100).length;

    const filterOpts = `<option value="ALL" ${identifikasiState.filterRuangan === 'ALL' ? 'selected' : ''}>Semua Ruangan</option>` +
      IDENTIFIKASI_RUANGAN_LIST.map(r => `<option value="${r}" ${identifikasiState.filterRuangan === r ? 'selected' : ''}>${r}</option>`).join('');

    bodyHtml = `
      <div class="space-y-5">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div class="glass-card no-lift rounded-3xl p-5">
            <p class="text-[11px] font-bold uppercase" style="color: var(--text-muted)">Total Observasi</p>
            <p class="text-2xl font-extrabold mt-1 text-sky-600">${totalObs}</p>
            <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Tab: ${identifikasiState.activeSheet || '-'}</p>
          </div>
          <div class="glass-card no-lift rounded-3xl p-5">
            <p class="text-[11px] font-bold uppercase" style="color: var(--text-muted)">Rata-rata Kepatuhan</p>
            <p class="text-2xl font-extrabold mt-1 ${Number(avgKepatuhan) >= 90 ? 'text-emerald-600' : 'text-amber-600'}">${avgKepatuhan}%</p>
            <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Target INM: 100%</p>
          </div>
          <div class="glass-card no-lift rounded-3xl p-5">
            <p class="text-[11px] font-bold uppercase" style="color: var(--text-muted)">Patuh Penuh (100%)</p>
            <p class="text-2xl font-extrabold mt-1 text-emerald-600">${count100}</p>
            <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Observasi sempurna</p>
          </div>
          <div class="glass-card no-lift rounded-3xl p-5">
            <p class="text-[11px] font-bold uppercase" style="color: var(--text-muted)">Belum 100%</p>
            <p class="text-2xl font-extrabold mt-1 text-rose-600">${countBelow}</p>
            <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Perlu evaluasi</p>
          </div>
        </div>

        <div class="flex items-center justify-between gap-3">
          <h4 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--text-secondary)">
            Grafik Real-Time Kepatuhan Identifikasi Pasien
          </h4>
          <select onchange="identifikasiState.filterRuangan=this.value; renderIdentifikasiWorkspace()" class="form-input px-3 py-1.5 rounded-2xl text-xs font-bold">
            ${filterOpts}
          </select>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div class="glass-card no-lift rounded-3xl p-5">
            <h5 class="text-xs font-bold mb-3" style="color: var(--text-primary)">Kepatuhan per Ruangan (%)</h5>
            <div class="relative h-64">
              <canvas id="chart-identifikasi-unit"></canvas>
            </div>
          </div>
          <div class="glass-card no-lift rounded-3xl p-5">
            <h5 class="text-xs font-bold mb-3" style="color: var(--text-primary)">Kepatuhan per Indikator (%)</h5>
            <div class="relative h-64">
              <canvas id="chart-identifikasi-indikator"></canvas>
            </div>
          </div>
        </div>

        <div class="glass-card no-lift rounded-3xl p-5">
          <h5 class="text-xs font-bold mb-3" style="color: var(--text-primary)">Data Terbaru (${filteredRecords.length} Observasi)</h5>
          <div class="overflow-x-auto rounded-2xl border border-slate-200/60">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="bg-slate-500/10 text-[11px] font-bold" style="color: var(--text-secondary)">
                  <th class="py-2.5 px-3">Waktu</th>
                  <th class="py-2.5 px-3">Petugas</th>
                  <th class="py-2.5 px-3">Ruangan</th>
                  <th class="py-2.5 px-3 text-center">Kepatuhan</th>
                </tr>
              </thead>
              <tbody>
                ${filteredRecords.length === 0 ? `
                  <tr><td colspan="4" class="py-8 text-center text-xs" style="color: var(--text-muted)">
                    ${identifikasiState.loading ? 'Memuat data dari Google Sheets...' : 'Belum ada data untuk filter ini.'}
                  </td></tr>
                ` : filteredRecords.slice().reverse().slice(0, 30).map(r => `
                  <tr class="border-t border-slate-200/50">
                    <td class="py-2.5 px-3 whitespace-nowrap">${r.timestamp || '-'}</td>
                    <td class="py-2.5 px-3 font-semibold">${r.namaPetugas || '-'}</td>
                    <td class="py-2.5 px-3">${r.ruangan || '-'}</td>
                    <td class="py-2.5 px-3 text-center">
                      <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${Number(r.persentase) >= 100 ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-700'}">
                        ${r.persentase}%
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  target.innerHTML = topBar + bodyHtml;
  if (typeof lucide !== 'undefined') lucide.createIcons({ root: target });

  if (identifikasiState.subTab === 'dashboard') {
    setTimeout(renderIdentifikasiCharts, 50);
  }
}

function renderIdentifikasiCharts() {
  if (typeof Chart === 'undefined') return;

  const records = identifikasiState.records || [];
  const filtered = identifikasiState.filterRuangan === 'ALL'
    ? records
    : records.filter(r => r.ruangan === identifikasiState.filterRuangan);

  // 1. Chart per Ruangan
  const unitCanvas = document.getElementById('chart-identifikasi-unit');
  if (unitCanvas) {
    if (identifikasiState.chartUnitInstance) identifikasiState.chartUnitInstance.destroy();

    const unitMap = {};
    records.forEach(r => {
      if (!r.ruangan) return;
      if (!unitMap[r.ruangan]) unitMap[r.ruangan] = [];
      unitMap[r.ruangan].push(Number(r.persentase || 0));
    });

    const labels = Object.keys(unitMap);
    const values = labels.map(u => {
      const arr = unitMap[u];
      return Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));
    });

    identifikasiState.chartUnitInstance = new Chart(unitCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Kepatuhan (%)',
          data: values,
          backgroundColor: values.map(v => v >= 90 ? '#10b981' : '#f59e0b'),
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, max: 100 } },
        plugins: { legend: { display: false } }
      }
    });
  }

  // 2. Chart per Indikator
  const indCanvas = document.getElementById('chart-identifikasi-indikator');
  if (indCanvas) {
    if (identifikasiState.chartIndikatorInstance) identifikasiState.chartIndikatorInstance.destroy();

    const labels = IDENTIFIKASI_INDIKATOR.map(i => i.shortTitle);
    const values = IDENTIFIKASI_INDIKATOR.map(ind => {
      let ya = 0, total = 0;
      filtered.forEach(r => {
        const val = String(r[ind.key] || '').trim().toUpperCase();
        if (val === 'YA') { ya++; total++; }
        else if (val === 'TIDAK') { total++; }
      });
      return total > 0 ? Number(((ya / total) * 100).toFixed(1)) : 0;
    });

    identifikasiState.chartIndikatorInstance = new Chart(indCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Kepatuhan (%)',
          data: values,
          backgroundColor: '#0284c7',
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: { x: { beginAtZero: true, max: 100 } },
        plugins: { legend: { display: false } }
      }
    });
  }
}

async function submitIdentifikasiForm(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-submit-identifikasi');
  const form = e.target;
  const formData = new FormData(form);

  const payload = {
    namaPetugas: formData.get('namaPetugas'),
    ruangan: formData.get('ruangan')
  };
  IDENTIFIKASI_INDIKATOR.forEach(ind => {
    payload[ind.key] = formData.get(ind.key);
  });

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>Mengirim...</span>';
  }

  try {
    const res = await fetch(IDENTIFIKASI_API_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const json = await res.json();

    if (json.success) {
      if (typeof showToast === 'function') showToast(json.message, 'teal');
      form.reset();
      identifikasiState.activeSheet = json.sheetName;
      identifikasiState.records = [];
    } else {
      throw new Error(json.error || 'Gagal mengirim data.');
    }
  } catch (err) {
    alert('Gagal mengirim pemantauan: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="send" class="w-4 h-4"></i><span>Kirim Pemantauan</span>';
      if (typeof lucide !== 'undefined') lucide.createIcons({ root: btn });
    }
  }
}