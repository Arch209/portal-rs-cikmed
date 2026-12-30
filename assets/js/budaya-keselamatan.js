/**
 * MODUL SURVEY BUDAYA KESELAMATAN PASIEN (12 DIMENSI)
 * RS Cikarang Medika - Komite Mutu & Keselamatan Pasien
 */

const BUDAYA_JABATAN_LIST = [
  'Dokter Spesialis / DPJP',
  'Dokter Umum / IGD',
  'Perawat / Bidan',
  'Apoteker / Tenaga Teknis Kefarmasian (TTK)',
  'Analis Laboratorium / Radiografer',
  'Perekam Medis / Pendaftaran / Kasir',
  'Nutrisionis / Gizi',
  'Staf Manajemen / Administrasi / IT',
  'Penunjang Umum / IPSRS / Security / CS'
];

const BUDAYA_DIMENSI_QUESTIONS = [
  {
    key: 'q4', col: 'E', field: 'dimensi4_pimpinanUnit',
    title: 'Tindakan pimpinan unit dalam mempromosikan/mendukung keselamatan',
    shortTitle: '1. Tindakan Pimpinan Unit',
    desc: 'Menunjukkan sejauh mana tindakan para pimpinan di Rumah Sakit (kepala urusan/kepala instalasi) dalam mempromosikan/mendukung keselamatan pasien.'
  },
  {
    key: 'q5', col: 'F', field: 'dimensi5_pembelajaran',
    title: 'Pembelajaran organisasi dan perbaikan berkelanjutan',
    shortTitle: '2. Pembelajaran Organisasi',
    desc: 'Menunjukkan sejauh mana staf di Rumah Sakit mau belajar secara terus-menerus demi peningkatan kinerja dan mencegah insiden keselamatan pasien.'
  },
  {
    key: 'q6', col: 'G', field: 'dimensi6_kerjasamaUnit',
    title: 'Kerjasama dalam satu unit',
    shortTitle: '3. Kerjasama Dalam Unit',
    desc: 'Menunjukkan sejauh mana anggota dari suatu unit kerja/instalasi di RS Cikarang Medika kompak dan bekerjasama dalam satu unit sebagai satu kesatuan tim.'
  },
  {
    key: 'q7', col: 'H', field: 'dimensi7_komunikasiTerbuka',
    title: 'Komunikasi terbuka',
    shortTitle: '4. Komunikasi Terbuka',
    desc: 'Menunjukkan sejauh mana keterbukaan antar staf dan pimpinan unit kerja (kains/kaur) juga kepada pimpinan lain di RS Cikarang Medika.'
  },
  {
    key: 'q8', col: 'I', field: 'dimensi8_umpanBalik',
    title: 'Umpan balik dan komunikasi tentang kesalahan',
    shortTitle: '5. Umpan Balik Insiden',
    desc: 'Menunjukkan sejauh mana umpan balik (feedback) diberikan oleh para pimpinan atas insiden keselamatan pasien yang telah terjadi.'
  },
  {
    key: 'q9', col: 'J', field: 'dimensi9_responTidakMenghukum',
    title: 'Respon tidak menghukum terhadap kesalahan',
    shortTitle: '6. Respon Tidak Menghukum',
    desc: 'Menunjukkan sejauh mana pengakuan atas kesalahan tidak ditanggapi dengan hukuman, sehingga pelapor tidak merasa dipojokkan.'
  },
  {
    key: 'q10', col: 'K', field: 'dimensi10_staffing',
    title: 'Staffing (Kecukupan Staf)',
    shortTitle: '7. Kecukupan Staf (Staffing)',
    desc: 'Menunjukkan sejauh mana Rumah Sakit menyediakan staf/SDM yang kompeten dan melakukan pengelolaan SDM yang efektif.'
  },
  {
    key: 'q11', col: 'L', field: 'dimensi11_dukunganManajemen',
    title: 'Dukungan manajemen terhadap keselamatan pasien',
    shortTitle: '8. Dukungan Manajemen RS',
    desc: 'Menunjukkan sejauh mana manajemen RS memberikan dukungan terhadap penciptaan budaya keselamatan dan menempatkan keselamatan pasien sebagai prioritas utama.'
  },
  {
    key: 'q12', col: 'M', field: 'dimensi12_kerjasamaAntarUnit',
    title: 'Kerjasama antar unit',
    shortTitle: '9. Kerjasama Antar Unit',
    desc: 'Menunjukkan sejauh mana kekompakan dan kerjasama antar unit kerja/instalasi dalam berkoordinasi memberikan pelayanan terbaik bagi pasien.'
  },
  {
    key: 'q13', col: 'N', field: 'dimensi13_handoffs',
    title: 'Handoffs dan transisi pasien',
    shortTitle: '10. Handoffs & Transisi',
    desc: 'Menunjukkan sejauh mana pergantian shift dan perpindahan pasien antar unit berjalan lancar tanpa ada informasi penting yang hilang.'
  },
  {
    key: 'q14', col: 'O', field: 'dimensi14_persepsiKeselamatan',
    title: 'Persepsi keseluruhan terhadap keselamatan',
    shortTitle: '11. Persepsi Keselamatan',
    desc: 'Menunjukkan sejauh mana seluruh staf memahami regulasi/SPO/sistem keselamatan pasien yang ditetapkan di RS Cikarang Medika.'
  },
  {
    key: 'q15', col: 'P', field: 'dimensi15_frekuensiPelaporan',
    title: 'Frekuensi pelaporan kejadian (IKP)',
    shortTitle: '12. Frekuensi Pelaporan IKP',
    desc: 'Menunjukkan seberapa sering staf melaporkan insiden keselamatan pasien (KTD, KNC, KTC) maupun kondisi berpotensi cedera (KPC).'
  }
];

const BUDAYA_SKALA_LABELS = [
  { val: '1', label: '1 - Sangat Tidak Setuju / Tidak Pernah' },
  { val: '2', label: '2 - Tidak Setuju / Jarang' },
  { val: '3', label: '3 - Netral / Kadang-kadang' },
  { val: '4', label: '4 - Setuju / Sering' },
  { val: '5', label: '5 - Sangat Setuju / Selalu' }
];

let budayaState = {
  activeTab: 'form',
  selectedPeriode: 'SEPTEMBER 2026',
  periodes: [
    'SEPTEMBER 2026', 'OKTOBER 2026', 'NOVEMBER 2026', 'DESEMBER 2026',
    'JANUARI 2027', 'FEBRUARI 2027', 'MARET 2027', 'APRIL 2027',
    'MEI 2027', 'JUNI 2027', 'JULI 2027', 'AGUSTUS 2027',
    'SEPTEMBER 2027', 'OKTOBER 2027', 'NOVEMBER 2027', 'DESEMBER 2027'
  ],
  records: [],
  lastSummary: null
};

function openBudayaWorkspace(defaultTab = 'form') {
  budayaState.activeTab = defaultTab;
  if (typeof selectSection === 'function' && currentSection !== 'budaya-workspace') {
    selectSection('budaya-workspace');
    return;
  }
  renderBudayaWorkspace();
}

function renderBudayaWorkspace() {
  if (!workspaceEl) return;

  const units = (typeof UNIT_LIST !== 'undefined' && Array.isArray(UNIT_LIST))
    ? UNIT_LIST
    : ['IGD', 'Farmasi', 'Laboratorium', 'RADIOLOGI', 'Rekam Medis'];

  const periodeOptions = budayaState.periodes.map(p =>
    `<option value="${p}" ${p === budayaState.selectedPeriode ? 'selected' : ''}>${p}</option>`
  ).join('');

  const unitOptions = units.map(u => `<option value="${u}">${u}</option>`).join('');
  const jabatanOptions = BUDAYA_JABATAN_LIST.map(j => `<option value="${j}">${j}</option>`).join('');
  const skalaOptions = BUDAYA_SKALA_LABELS.map(s => `<option value="${s.val}">${s.label}</option>`).join('');

  workspaceEl.innerHTML = `
    <div class="space-y-6">
      <!-- Top Action Bar -->
      <div class="glass-card no-lift rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="selectSection('mutu')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
            <span>Kembali</span>
          </button>

          <div class="flex items-center gap-1.5 bg-slate-500/10 p-1 rounded-2xl border border-slate-400/20">
            <button type="button" onclick="switchBudayaTab('form')"
              class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${budayaState.activeTab === 'form' ? 'bg-teal-600 text-white shadow-sm' : 'opacity-75 hover:opacity-100'}">
              Isi Survey
            </button>
            <button type="button" onclick="switchBudayaTab('rekap')"
              class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${budayaState.activeTab === 'rekap' ? 'bg-teal-600 text-white shadow-sm' : 'opacity-75 hover:opacity-100'}">
              Dashboard & Laporan
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1.5">
            <label class="text-[11px] font-bold" style="color: var(--text-muted)">Periode:</label>
            <select onchange="changeBudayaPeriode(this.value)"
              class="px-3 py-2 rounded-2xl text-xs font-bold border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500">
              ${periodeOptions}
            </select>
          </div>
          <button type="button" onclick="promptTambahPeriodeBudaya()" title="Buat tab bulan/tahun baru di Spreadsheet"
            class="ios-btn px-3 py-2 rounded-2xl text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 flex items-center gap-1">
            <i data-lucide="calendar-plus" class="w-3.5 h-3.5"></i>
            <span>+ Bulan</span>
          </button>
          <button type="button" onclick="openBudayaSpreadsheet()" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
            <i data-lucide="lock" class="w-3.5 h-3.5 text-emerald-500"></i>
            <span>Sheet</span>
          </button>
        </div>
      </div>

      ${budayaState.activeTab === 'form' ? `
      <!-- FORM PENGISIAN SURVEY -->
      <form id="form-budaya-keselamatan" onsubmit="submitBudayaSurvey(event)" class="max-w-3xl mx-auto space-y-5">
        <div class="glass-card no-lift rounded-3xl overflow-hidden border-t-8 border-t-teal-600 p-6">
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-teal-500/15 text-teal-600">
              Tab Aktif: ${budayaState.selectedPeriode}
            </span>
            <span class="text-[11px] font-semibold" style="color: var(--text-muted)">Skala Penilaian 1 – 5</span>
          </div>
          <h3 class="text-xl font-extrabold" style="color: var(--text-primary)">
            Kuesioner Budaya Keselamatan Pasien
          </h3>
          <p class="text-xs mt-1.5 leading-relaxed" style="color: var(--text-muted)">
            Isi profil unit dan penilaian 12 dimensi keselamatan pasien secara objektif. Hasil langsung masuk ke tab <strong>${budayaState.selectedPeriode}</strong>.
          </p>
        </div>

        <div class="glass-card no-lift rounded-3xl p-6 space-y-4">
          <h4 class="text-sm font-extrabold flex items-center gap-2" style="color: var(--text-primary)">
            <span class="w-6 h-6 rounded-lg bg-teal-600 text-white text-xs flex items-center justify-center">A</span>
            <span>Identitas Responden</span>
          </h4>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">1. Unit Kerja <span class="text-rose-500">*</span></label>
              <select name="unitKerja" required class="w-full px-3.5 py-2.5 rounded-2xl text-xs font-semibold border border-slate-200 bg-white text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none">
                <option value="">-- Pilih Unit Kerja --</option>
                ${unitOptions}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">2. Posisi / Jabatan <span class="text-rose-500">*</span></label>
              <select name="posisiJabatan" required class="w-full px-3.5 py-2.5 rounded-2xl text-xs font-semibold border border-slate-200 bg-white text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none">
                <option value="">-- Pilih Jabatan --</option>
                ${jabatanOptions}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">3. Kontak Langsung Pasien <span class="text-rose-500">*</span></label>
              <select name="kontakPasien" required class="w-full px-3.5 py-2.5 rounded-2xl text-xs font-semibold border border-slate-200 bg-white text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none">
                <option value="">-- Pilih Jawaban --</option>
                <option value="Ya, kontak langsung dengan pasien">Ya, kontak langsung dengan pasien</option>
                <option value="Tidak, tidak kontak langsung dengan pasien">Tidak, tidak kontak langsung dengan pasien</option>
              </select>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          ${BUDAYA_DIMENSI_QUESTIONS.map((item, idx) => `
            <div class="glass-card no-lift rounded-3xl p-5">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="space-y-1 max-w-xl">
                  <h5 class="text-xs sm:text-sm font-bold" style="color: var(--text-primary)">
                    ${idx + 1}. ${item.title} <span class="text-rose-500">*</span>
                  </h5>
                  <p class="text-xs leading-relaxed" style="color: var(--text-muted)">${item.desc}</p>
                </div>
                <div class="sm:w-64 shrink-0">
                  <select name="${item.key}" required
                    class="w-full px-3.5 py-2.5 rounded-2xl text-xs font-bold border border-slate-200 bg-white text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none">
                    <option value="">-- Pilih Skor (1-5) --</option>
                    ${skalaOptions}
                  </select>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="glass-card no-lift rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
          <button type="reset" class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-bold">Reset</button>
          <button type="submit" id="btn-submit-budaya"
            class="ios-btn px-6 py-3 rounded-2xl text-xs font-extrabold bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-600/25 flex items-center gap-2">
            <i data-lucide="send" class="w-4 h-4"></i>
            <span>Kirim Survey (${budayaState.selectedPeriode})</span>
          </button>
        </div>
      </form>
      ` : `
      <!-- DASHBOARD RINGKAS & LAPORAN -->
      <div id="budaya-rekap-content" class="space-y-5">
        <div class="glass-card no-lift rounded-3xl p-8 text-center text-xs" style="color: var(--text-muted)">
          Memuat data pengukuran budaya dari tab <strong>${budayaState.selectedPeriode}</strong>...
        </div>
      </div>
      `}
    </div>
  `;

  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ root: workspaceEl });
  }

  if (budayaState.activeTab === 'rekap') {
    loadBudayaRekapData();
  }
}

function switchBudayaTab(tab) {
  budayaState.activeTab = tab;
  renderBudayaWorkspace();
}

function changeBudayaPeriode(periode) {
  budayaState.selectedPeriode = periode;
  renderBudayaWorkspace();
}

function getKategoriBudayaInfo(persenPositif) {
  if (persenPositif >= 80) {
    return { label: 'Budaya Baik', badgeCls: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30', printBg: '#dcfce7', printColor: '#166534' };
  }
  if (persenPositif >= 50) {
    return { label: 'Budaya Sedang', badgeCls: 'bg-amber-500/15 text-amber-700 border-amber-500/30', printBg: '#fef08a', printColor: '#854d0e' };
  }
  return { label: 'Budaya Lemah', badgeCls: 'bg-rose-500/15 text-rose-700 border-rose-500/30', printBg: '#fecaca', printColor: '#991b1b' };
}

function parseSkorBudaya(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') return 0;
  const num = Number(String(rawVal).trim().charAt(0));
  return (!isNaN(num) && num >= 1 && num <= 5) ? num : 0;
}

function fetchAppsScriptJsonp(url) {
  return new Promise((resolve, reject) => {
    const cbName = 'budaya_cb_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    const script = document.createElement('script');
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error('Timeout mengambil data dari Google Apps Script.'));
    }, 10000);

    function cleanup() {
      clearTimeout(timeout);
      delete window[cbName];
      if (script.parentNode) script.parentNode.removeChild(script);
    }

    window[cbName] = (data) => {
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      cleanup();
      reject(new Error('Gagal terhubung ke Apps Script. Pastikan akses Web App disetel ke "Siapa saja (Anyone)".'));
    };

    const sep = url.includes('?') ? '&' : '?';
    script.src = `${url}${sep}callback=${cbName}`;
    document.body.appendChild(script);
  });
}

async function loadBudayaRekapData() {
  const target = document.getElementById('budaya-rekap-content');
  if (!target) return;

  const endpoint = `${BUDAYA_KESELAMATAN_API_URL}?action=getData&sheet=${encodeURIComponent(budayaState.selectedPeriode)}`;

  try {
    let json;
    try {
      const res = await fetch(endpoint);
      json = await res.json();
    } catch (fetchErr) {
      json = await fetchAppsScriptJsonp(endpoint);
    }

    if (json.status === 'error') throw new Error(json.message);

    const rows = json.data || [];
    budayaState.records = rows;

    let totalPositifAll = 0;
    let totalNegatifAll = 0;
    let totalNetralAll = 0;
    let totalJawabanAll = 0;

    const dimensiStats = BUDAYA_DIMENSI_QUESTIONS.map((q, idx) => {
      const vals = rows.map(r => parseSkorBudaya(r[q.field])).filter(v => v > 0);
      const positif = vals.filter(v => v >= 4).length; // Skor 4 & 5
      const negatif = vals.filter(v => v <= 2).length; // Skor 1 & 2
      const netral  = vals.filter(v => v === 3).length; // Skor 3
      const total   = vals.length;
      const persenPositif = total > 0 ? Number(((positif / total) * 100).toFixed(1)) : 0;
      const kategori = getKategoriBudayaInfo(persenPositif);

      totalPositifAll += positif;
      totalNegatifAll += negatif;
      totalNetralAll  += netral;
      totalJawabanAll += total;

      return {
        no: idx + 1,
        ...q,
        positif,
        negatif,
        netral,
        total,
        persenPositif,
        kategori
      };
    });

    const overallPositifPct = totalJawabanAll > 0 ? Number(((totalPositifAll / totalJawabanAll) * 100).toFixed(2)) : 0;
    const overallNegatifPct = totalJawabanAll > 0 ? Number(((totalNegatifAll / totalJawabanAll) * 100).toFixed(2)) : 0;
    const overallNetralPct  = totalJawabanAll > 0 ? Number(((totalNetralAll / totalJawabanAll) * 100).toFixed(2)) : 0;
    const overallKategori   = getKategoriBudayaInfo(overallPositifPct);

    // Urutkan untuk mencari dimensi tertinggi & 3 dimensi terendah (prioritas tindak lanjut)
    const sortedByScore = [...dimensiStats].sort((a, b) => b.persenPositif - a.persenPositif);
    const topDimensi = sortedByScore[0];
    const bottomThree = [...dimensiStats]
      .sort((a, b) => a.persenPositif - b.persenPositif)
      .slice(0, 3);

    budayaState.lastSummary = {
      periode: budayaState.selectedPeriode,
      totalResponden: rows.length,
      dimensiStats,
      totalPositifAll,
      totalNegatifAll,
      totalNetralAll,
      totalJawabanAll,
      overallPositifPct,
      overallNegatifPct,
      overallNetralPct,
      overallKategori,
      topDimensi,
      bottomThree
    };

    target.innerHTML = `
      <!-- 4 KPI RINGKAS -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="glass-card no-lift rounded-3xl p-5">
          <p class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">Total Responden</p>
          <p class="text-2xl font-extrabold mt-1 text-teal-600">${rows.length} <span class="text-xs font-semibold">Staf</span></p>
          <p class="text-[11px] mt-1" style="color: var(--text-muted)">Periode ${budayaState.selectedPeriode}</p>
        </div>

        <div class="glass-card no-lift rounded-3xl p-5">
          <p class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">Respon Positif Rata-Rata</p>
          <div class="flex items-center gap-2 mt-1">
            <p class="text-2xl font-extrabold text-sky-600">${overallPositifPct}%</p>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${overallKategori.badgeCls}">${overallKategori.label}</span>
          </div>
          <p class="text-[11px] mt-1" style="color: var(--text-muted)">Netral ${overallNetralPct}% • Negatif ${overallNegatifPct}%</p>
        </div>

        <div class="glass-card no-lift rounded-3xl p-5">
          <p class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">Dimensi Tertinggi</p>
          <p class="text-xs font-extrabold mt-1.5 line-clamp-1" style="color: var(--text-primary)">${rows.length ? topDimensi.shortTitle : '-'}</p>
          <p class="text-sm font-extrabold text-emerald-600 mt-0.5">${rows.length ? topDimensi.persenPositif + '% Positif' : 'Belum ada data'}</p>
        </div>

        <div class="glass-card no-lift rounded-3xl p-5">
          <p class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">Prioritas Perbaikan</p>
          <p class="text-xs font-extrabold mt-1.5 line-clamp-1" style="color: var(--text-primary)">${rows.length ? bottomThree[0].shortTitle : '-'}</p>
          <p class="text-sm font-extrabold text-amber-600 mt-0.5">${rows.length ? bottomThree[0].persenPositif + '% Positif' : 'Belum ada data'}</p>
        </div>
      </div>

      <!-- TABEL RINGKAS 12 DIMENSI + TOMBOL CETAK LAPORAN RESMI -->
      <div class="glass-card no-lift rounded-3xl p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 class="text-sm sm:text-base font-extrabold" style="color: var(--text-primary)">
              Rekapitulasi 12 Dimensi Budaya Keselamatan (${budayaState.selectedPeriode})
            </h4>
            <p class="text-xs" style="color: var(--text-muted)">
              Respon Positif = Skor 4–5 • Netral = Skor 3 • Negatif = Skor 1–2
            </p>
          </div>

          <div class="flex items-center gap-2">
            <button type="button" onclick="loadBudayaRekapData()" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
              <span>Refresh</span>
            </button>
            <button type="button" onclick="printLaporanBudayaKeselamatan()"
              class="ios-btn px-4 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-md">
              <i data-lucide="printer" class="w-3.5 h-3.5 text-teal-400"></i>
              <span>Cetak Laporan / PDF</span>
            </button>
          </div>
        </div>

        <div class="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/90">
          <table class="w-full text-left border-collapse text-xs text-slate-800">
            <thead>
              <tr class="bg-slate-100/90 border-b border-slate-200 text-[11px] font-extrabold text-slate-700">
                <th class="py-3 px-3 w-8 text-center">No</th>
                <th class="py-3 px-3">Dimensi Budaya Keselamatan</th>
                <th class="py-3 px-2.5 text-center text-emerald-700">Positif</th>
                <th class="py-3 px-2.5 text-center text-rose-700">Negatif</th>
                <th class="py-3 px-2.5 text-center text-slate-600">Netral</th>
                <th class="py-3 px-2.5 text-center">Total</th>
                <th class="py-3 px-3 text-center">% Positif</th>
                <th class="py-3 px-3 text-center">Kategori</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${dimensiStats.map(d => `
                <tr class="hover:bg-slate-50/80 transition">
                  <td class="py-2.5 px-3 text-center font-bold text-slate-500">${d.no}</td>
                  <td class="py-2.5 px-3">
                    <p class="font-bold text-slate-800">${d.title}</p>
                    <p class="text-[11px] text-slate-500 line-clamp-1">${d.desc}</p>
                  </td>
                  <td class="py-2.5 px-2.5 text-center font-bold text-emerald-600">${d.positif}</td>
                  <td class="py-2.5 px-2.5 text-center font-bold text-rose-600">${d.negatif}</td>
                  <td class="py-2.5 px-2.5 text-center font-semibold text-slate-600">${d.netral}</td>
                  <td class="py-2.5 px-2.5 text-center font-bold">${d.total}</td>
                  <td class="py-2.5 px-3 text-center font-extrabold text-slate-900">${d.persenPositif}%</td>
                  <td class="py-2.5 px-3 text-center">
                    <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${d.kategori.badgeCls}">
                      ${d.kategori.label}
                    </span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr class="bg-slate-100 font-extrabold border-t-2 border-slate-300 text-slate-900">
                <td colspan="2" class="py-3 px-3 text-right">TOTAL / RATA-RATA KESELURUHAN</td>
                <td class="py-3 px-2.5 text-center text-emerald-700">${totalPositifAll}</td>
                <td class="py-3 px-2.5 text-center text-rose-700">${totalNegatifAll}</td>
                <td class="py-3 px-2.5 text-center text-slate-700">${totalNetralAll}</td>
                <td class="py-3 px-2.5 text-center">${totalJawabanAll}</td>
                <td class="py-3 px-3 text-center">${overallPositifPct}%</td>
                <td class="py-3 px-3 text-center">
                  <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${overallKategori.badgeCls}">
                    ${overallKategori.label}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <!-- KESIMPULAN & RENCANA TINDAK LANJUT RINGKAS -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="glass-card no-lift rounded-3xl p-5 space-y-2.5">
          <h5 class="text-xs font-extrabold uppercase tracking-wider text-amber-600">Kesimpulan (3 Dimensi Prioritas)</h5>
          ${rows.length === 0 ? `<p class="text-xs" style="color: var(--text-muted)">Belum ada data responden pada periode ini.</p>` : `
            <ul class="space-y-2 text-xs" style="color: var(--text-primary)">
              ${bottomThree.map(b => `
                <li class="p-2.5 rounded-2xl bg-slate-500/5 border border-slate-400/15">
                  <span class="font-bold">${b.title} (${b.persenPositif}%)</span>
                  <p class="text-[11px] mt-0.5" style="color: var(--text-muted)">${b.desc}</p>
                </li>
              `).join('')}
            </ul>
          `}
        </div>

        <div class="glass-card no-lift rounded-3xl p-5 space-y-2.5">
          <h5 class="text-xs font-extrabold uppercase tracking-wider text-teal-600">Rencana Tindak Lanjut Komite Mutu</h5>
          <ul class="space-y-1.5 text-xs list-disc pl-4 leading-relaxed" style="color: var(--text-primary)">
            <li>Melaksanakan rapat rutin & sosialisasi keterbukaan komunikasi antara staf dan kepala unit (Kaur/Kains).</li>
            <li>Mengadakan <em>safety huddle</em> / apel singkat 5 menit setiap pergantian shift untuk membahas potensi risiko keselamatan pasien.</li>
            <li>Memberikan umpan balik positif & non-punitive atas setiap laporan insiden agar staf tidak takut melapor.</li>
            <li>Menyederhanakan alur pelaporan IKP dan melatih staf mengenali kategori kejadian (KPC, KTC, KNC, KTD).</li>
          </ul>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') {
      lucide.createIcons({ root: target });
    }
  } catch (err) {
    target.innerHTML = `<div class="glass-card no-lift rounded-3xl p-6 text-xs text-rose-600 font-semibold">${err.message}</div>`;
  }
}

/**
 * CETAK LAPORAN RESMI A4 (TANPA COVER DEPAN, LANGSUNG KOP SURAT + TABEL + TTD KETUA KOMITE MUTU)
 */
function printLaporanBudayaKeselamatan() {
  const s = budayaState.lastSummary;
  if (!s) {
    showToast('Data laporan belum dimuat.', 'rose');
    return;
  }

  const kopHtml = (typeof getKopSuratHtml === 'function')
    ? getKopSuratHtml()
    : '<h2 style="text-align:center;margin:0;">RS CIKARANG MEDIKA</h2><hr/>';

  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  const rowsHtml = s.dimensiStats.map(d => `
    <tr>
      <td style="border:1px solid #000; padding:6px; vertical-align:top;"><strong>${d.no}. ${d.title}</strong></td>
      <td style="border:1px solid #000; padding:6px; vertical-align:top;">${d.desc}</td>
      <td style="border:1px solid #000; padding:6px; text-align:center;">${d.positif}</td>
      <td style="border:1px solid #000; padding:6px; text-align:center;">${d.negatif}</td>
      <td style="border:1px solid #000; padding:6px; text-align:center;">${d.netral}</td>
      <td style="border:1px solid #000; padding:6px; text-align:center;">${d.total}</td>
      <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:bold; background:${d.kategori.printBg}; color:${d.kategori.printColor};">${d.persenPositif}%</td>
      <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:bold;">${d.kategori.label}</td>
    </tr>
  `).join('');

  const kesimpulanHtml = s.totalResponden > 0
    ? s.bottomThree.map(b => `<li><strong>${b.title} (${b.persenPositif}%):</strong> ${b.desc}</li>`).join('')
    : '<li>Belum terdapat data responden pada periode pengukuran ini.</li>';

  const printWin = window.open('', '_blank', 'width=1000,height=800');
  printWin.document.write(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8" />
      <title>Laporan Budaya Keselamatan Pasien - ${s.periode}</title>
      <style>
        @page { size: A4 portrait; margin: 14mm 14mm 16mm 14mm; }
        body { font-family: Arial, Helvetica, sans-serif; font-size: 10pt; color: #000; line-height: 1.4; }
        .doc-title { text-align: center; font-weight: bold; font-size: 11.5pt; margin: 8px 0 2px 0; text-transform: uppercase; }
        .doc-sub { text-align: center; font-weight: bold; font-size: 10.5pt; margin: 0 0 12px 0; text-transform: uppercase; }
        table { width: 100%; border-collapse: collapse; font-size: 9pt; }
        th { border: 1px solid #000; background: #f1f5f9; padding: 6px 4px; text-align: center; font-weight: bold; }
        .meta-box td { border: 1px solid #000; padding: 6px 8px; font-weight: bold; background: #f8fafc; font-size: 9.5pt; }
        .section-head { font-weight: bold; margin-top: 14px; margin-bottom: 4px; font-size: 10pt; }
        ul { margin: 4px 0 8px 18px; padding: 0; font-size: 9.5pt; }
        li { margin-bottom: 3px; }
        .ttd-wrap { margin-top: 24px; width: 100%; display: flex; justify-content: flex-end; page-break-inside: avoid; }
        .ttd-box { width: 250px; text-align: center; font-size: 10pt; }
        .ttd-space { height: 64px; }
      </style>
    </head>
    <body>
      ${kopHtml}

      <div class="doc-title">LAPORAN PENGUKURAN BUDAYA KESELAMATAN PASIEN DI RUMAH SAKIT CIKARANG MEDIKA</div>
      <div class="doc-sub">PERIODE ${s.periode}</div>

      <table>
        <tr class="meta-box">
          <td colspan="8">
            JUMLAH RESPONDEN: ${s.totalResponden} ORANG &nbsp;|&nbsp; METODE: KUESIONER DIGITAL PORTAL MUTU RS (12 DIMENSI)
          </td>
        </tr>
        <thead>
          <tr>
            <th style="width:18%;">DIMENSI</th>
            <th style="width:28%;">KETERANGAN DIMENSI</th>
            <th style="width:8%;">RESPON POSITIF</th>
            <th style="width:8%;">RESPON NEGATIF</th>
            <th style="width:8%;">JAWABAN NETRAL</th>
            <th style="width:9%;">JUMLAH JAWABAN</th>
            <th style="width:10%;">PERSENTASE POSITIF</th>
            <th style="width:11%;">KATEGORI BUDAYA</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr style="font-weight:bold; background:#f1f5f9;">
            <td colspan="2" style="border:1px solid #000; padding:6px;">Total</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${s.totalPositifAll}</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${s.totalNegatifAll}</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${s.totalNetralAll}</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${s.totalJawabanAll}</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">-</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">-</td>
          </tr>
          <tr style="font-weight:bold; background:#e2e8f0;">
            <td colspan="2" style="border:1px solid #000; padding:6px;">Persentase Keseluruhan</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${s.overallPositifPct}%</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${s.overallNegatifPct}%</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${s.overallNetralPct}%</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">100%</td>
            <td style="border:1px solid #000; padding:6px; text-align:center; background:${s.overallKategori.printBg}; color:${s.overallKategori.printColor};">${s.overallPositifPct}%</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${s.overallKategori.label}</td>
          </tr>
        </tbody>
      </table>

      <div class="section-head">Kesimpulan:</div>
      <p style="margin:0 0 4px 0; font-size:9.5pt;">
        Berdasarkan hasil pengukuran budaya keselamatan pasien di RS Cikarang Medika periode <strong>${s.periode}</strong> (${s.totalResponden} responden), diperoleh capaian respon positif sebesar <strong>${s.overallPositifPct}% (${s.overallKategori.label})</strong> dengan 3 dimensi prioritas yang perlu ditingkatkan:
      </p>
      <ul>${kesimpulanHtml}</ul>

      <div class="section-head">Rencana Tindak Lanjut:</div>
      <ul>
        <li>Mengadakan rapat koordinasi rutin unit untuk memperkuat budaya komunikasi terbuka antara staf pelaksana dan pimpinan unit (Kaur/Kains).</li>
        <li>Melaksanakan <em>safety huddle</em> atau pengarahan singkat 5 menit sebelum pelayanan untuk membahas isu keselamatan pasien di unit.</li>
        <li>Memberikan umpan balik positif serta pendekatan <em>non-punitive</em> atas setiap laporan insiden agar staf tidak ragu melapor.</li>
        <li>Menyederhanakan alur pelaporan insiden melalui Portal RS Cikarang Medika dan melatih staf mengenali kategori kejadian (KPC, KTC, KNC, KTD).</li>
        <li>Melibatkan Kepala Ruangan / Supervisor unit secara aktif untuk memotivasi kepatuhan keselamatan pasien.</li>
      </ul>

      <div class="ttd-wrap">
        <div class="ttd-box">
          <div>Bekasi, ${tanggalCetak}</div>
          <div>Disusun Oleh,</div>
          <div><strong>Ketua Komite Mutu</strong></div>
          <div class="ttd-space"></div>
          <div><strong><u>dr. Harry Simatupang</u></strong></div>
        </div>
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() { window.print(); }, 400);
        };
      </script>
    </body>
    </html>
  `);
  printWin.document.close();
}

async function promptTambahPeriodeBudaya() {
  const input = prompt('Masukkan nama tab Bulan & Tahun baru (contoh: JANUARI 2028):');
  if (!input || !input.trim()) return;
  const namaTab = input.trim().toUpperCase();

  if (!budayaState.periodes.includes(namaTab)) {
    budayaState.periodes.push(namaTab);
  }
  budayaState.selectedPeriode = namaTab;
  renderBudayaWorkspace();

  try {
    showToast(`Membuat tab ${namaTab} di Google Sheets...`, 'teal');
    const json = await fetchAppsScriptJsonp(`${BUDAYA_KESELAMATAN_API_URL}?action=createSheet&sheet=${encodeURIComponent(namaTab)}`);
    if (json.status === 'success') {
      showToast(`Tab ${namaTab} berhasil dibuat otomatis!`, 'teal');
    }
  } catch (err) {
    console.error(err);
  }
}

async function submitBudayaSurvey(e) {
  e.preventDefault();
  const form = e.target;
  const btn = document.getElementById('btn-submit-budaya');
  const formData = new FormData(form);

  const payload = {
    sheetName: budayaState.selectedPeriode,
    unitKerja: formData.get('unitKerja'),
    posisiJabatan: formData.get('posisiJabatan'),
    kontakPasien: formData.get('kontakPasien')
  };

  BUDAYA_DIMENSI_QUESTIONS.forEach(q => {
    payload[q.key] = Number(formData.get(q.key));
  });

  try {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>Menyimpan ke Spreadsheet...</span>';
    }

    await fetch(BUDAYA_KESELAMATAN_API_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });

    showToast(`Survey berhasil disimpan ke tab ${budayaState.selectedPeriode}!`, 'teal');
    form.reset();
  } catch (err) {
    console.error(err);
    showToast('Gagal kirim: ' + err.message, 'rose');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i data-lucide="send" class="w-4 h-4"></i><span>Kirim Survey (${budayaState.selectedPeriode})</span>`;
      if (typeof lucide !== 'undefined') lucide.createIcons({ root: btn });
    }
  }
}

function openBudayaSpreadsheet() {
  modal.classList.remove('hidden');
  modalExtLink.classList.add('hidden');
  modalTitle.textContent = 'Akses Spreadsheet Budaya Keselamatan';

  modalBody.innerHTML = `<form onsubmit="confirmOpenBudayaSpreadsheet(event)" class="p-5 sm:p-6 space-y-4">
    <div class="p-4 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-xs space-y-1">
      <p class="font-extrabold text-teal-700">Proteksi Spreadsheet</p>
      <p class="text-slate-700">Masukkan password Komite Mutu untuk membuka Spreadsheet <b>Survey Budaya Keselamatan</b>.</p>
    </div>

    <div>
      <label for="budaya-sheet-password" class="block text-xs font-bold mb-1.5 text-slate-800">Password Komite Mutu *</label>
      <input
        type="password"
        id="budaya-sheet-password"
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
  setTimeout(() => document.getElementById('budaya-sheet-password')?.focus(), 80);
}

function confirmOpenBudayaSpreadsheet(e) {
  e.preventDefault();
  const pwInput = document.getElementById('budaya-sheet-password');
  const pass = pwInput ? pwInput.value.trim() : '';

  if (pass === 'mutu2026') {
    closeModal();
    window.open(BUDAYA_KESELAMATAN_SPREADSHEET_URL, '_blank');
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