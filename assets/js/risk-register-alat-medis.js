// ============================================================================
// MODUL RISK REGISTER ALAT MEDIS (MFK 7.3) - RS CIKARANG MEDIKA
// Terhubung ke Google Sheets: Risk Register Alat Medis (Tab: Risk Register Alat Medis)
// ============================================================================

const MED_EQUIP_RISK_CACHE_KEY = 'cikmed_mfk_med_equip_risk_cache_v1';
const MED_EQUIP_RISK_DELETE_PW = 'mfk2026';

function getMedEquipRiskApiUrl() {
  return (typeof MED_EQUIP_RISK_API_URL !== 'undefined' && MED_EQUIP_RISK_API_URL && !MED_EQUIP_RISK_API_URL.includes('PASTE_'))
    ? MED_EQUIP_RISK_API_URL.trim()
    : '';
}

function getMedEquipWibTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function formatMedEquipIsoToWib(val) {
  if (!val) return '';
  const str = String(val).trim();
  const dmyMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}:\d{2}))?/);
  if (dmyMatch) {
    const base = `${dmyMatch[1].padStart(2, '0')}/${dmyMatch[2].padStart(2, '0')}/${dmyMatch[3]}`;
    return dmyMatch[4] ? `${base} ${dmyMatch[4]}` : base;
  }
  const isoDateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDateOnly) {
    return `${isoDateOnly[3]}/${isoDateOnly[2]}/${isoDateOnly[1]}`;
  }
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    const pad = (n) => String(n).padStart(2, '0');
    const datePart = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    const timePart = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    return timePart === '00:00' ? datePart : `${datePart} ${timePart}`;
  }
  return str;
}

function formatMedEquipDateOnly(val) {
  if (!val) return '-';
  const formatted = formatMedEquipIsoToWib(val);
  return formatted.split(' ')[0] || formatted;
}

// 6 Kategori Risiko Peralatan Medis sesuai Excel MFK 7.3
const MED_EQUIP_CATEGORIES = [
  {
    no: 1,
    code: '1. Kerusakan / Kegagalan Fungsi Alat',
    title: 'Kerusakan / Kegagalan Fungsi Alat',
    defaultPic: 'UPSRS / Elektromedis & Kepala Ruangan',
    examples: [
      'Ventilator / Defibrillator mendadak berhenti beroperasi saat dipakai pasien',
      'Syringe Pump / Infusion Pump error atau macet saat pemberian obat',
      'Alat medis vital melewati batas usia pakai (obsolete) / komponen aus'
    ],
    defaultPengendalian: 'Kalibrasi dan uji fungsi berkala, jadwal Preventive Maintenance (PPM) bulanan, serta penyediaan alat cadangan (backup unit) di unit kritis (ICU/OK).',
    defaultMitigasi: 'Penggantian segera dengan alat cadangan (backup) dan bantuan tim medis darurat / UPSRS.'
  },
  {
    no: 2,
    code: '2. Kesalahan Hasil / Inakurasi',
    title: 'Kesalahan Hasil / Inakurasi',
    defaultPic: 'Petugas Laboratorium / Elektromedis',
    examples: [
      'Monitor Pasien / Anesthesia Machine memberikan pembacaan parameter tidak akurat',
      'Timbangan bayi / alat ukur diagnostik menyimpang dari standar',
      'Sensor / probe kotor atau rusak akibat fluktuasi tegangan listrik'
    ],
    defaultPengendalian: 'Kalibrasi tahunan oleh BPFK/Lembaga Penguji Terakreditasi & kalibrasi mandiri/uji harian (daily check) oleh operator sebelum alat digunakan.',
    defaultMitigasi: 'Lakukan pengecekan ulang dan kalibrasi alat ukur secara berkala menggunakan standar acuan yang tersertifikasi.'
  },
  {
    no: 3,
    code: '3. Human Error / Kesalahan Pengoperasian',
    title: 'Human Error / Kesalahan Pengoperasian',
    defaultPic: 'Bidang Keperawatan / Diklat RS',
    examples: [
      'Staf medis salah mengatur parameter atau dosis pada alat medis kompleks',
      'Staf baru belum terlatih mengoperasikan alat medis terbaru (user error)',
      'Kerusakan unit alat karena tidak tersedia SPO singkat di dekat alat'
    ],
    defaultPengendalian: 'Wajib pelatihan & sertifikasi kompetensi pengoperasian alat medis bagi perawat/staf baru, serta menempelkan SPO singkat pengoperasian di dekat alat.',
    defaultMitigasi: 'Memeriksa ulang (double check) pengaturan parameter atau dosis obat sebelum aktivasi alat & refreshment training.'
  },
  {
    no: 4,
    code: '4. Risiko Keselamatan Fisik & Listrik',
    title: 'Risiko Keselamatan Fisik & Listrik',
    defaultPic: 'Elektromedis & Tim K3RS',
    examples: [
      'Pasien / staf tersengat listrik (electrical shock) dari alat medis',
      'Luka bakar pada kulit pasien akibat kebocoran arus / grounding buruk pada ESU',
      'Kabel alat medis terkelupas atau pemasangan neutral pad ESU tidak sempurna'
    ],
    defaultPengendalian: 'Pengecekan keselamatan listrik (electrical safety inspection) berkala, pemasangan GFCI di area basah/kritis, dan penarikan kabel rusak segera.',
    defaultMitigasi: 'Matikan sekring atau cabut kabel utama jika aman, tarik unit dari pelayanan, dan lakukan pemeriksaan medis korban.'
  },
  {
    no: 5,
    code: '5. Kegagalan Sumber Daya Penunjang',
    title: 'Kegagalan Sumber Daya Penunjang',
    defaultPic: 'UPSRS / Bagian Teknisi Listrik & Gas Medis',
    examples: [
      'Alat life support mati mendadak saat pemadaman listrik PLN (UPS/Genset gagal)',
      'Pasokan oksigen sentral / tekanan gas medis terputus tanpa terdeteksi'
    ],
    defaultPengendalian: 'Penggunaan UPS khusus untuk alat medis vital serta pengujian berkala pada Genset dan Alarm Tekanan Oksigen Sentral.',
    defaultMitigasi: 'Gunakan panel ATS/AMF agar genset menyala otomatis < 15–20 detik setelah pemadaman & siapkan tabung oksigen cadangan.'
  },
  {
    no: 6,
    code: '6. Keterlambatan Penanganan Kerusakan',
    title: 'Keterlambatan Penanganan Kerusakan',
    defaultPic: 'Logistik / Pengadaan & Elektromedis',
    examples: [
      'Alat medis rusak menumpuk tanpa kepastian jadwal perbaikan',
      'Ketersediaan suku cadang (sparepart) terbatas atau inden/impor lama'
    ],
    defaultPengendalian: 'Sistem pelaporan kerusakan berbasis aplikasi/online dan perjanjian kerjasama (Service Level Agreement / SLA) dengan vendor penyedia alat.',
    defaultMitigasi: 'Catat ulang seluruh kondisi fisik dan lokasi alat ke dalam sistem manajemen aset digital rumah sakit & eskalasi pengadaan.'
  }
];

// Rules Auto-Deteksi Pengendalian & Mitigasi Alat Medis
const MED_EQUIP_RULES = [
  {
    katNo: 1,
    label: 'Kegagalan Fungsi Alat Medis Vital',
    keywords: ['mati', 'berhenti', 'macet', 'rusak', 'ventilator', 'defibrillator', 'syringe', 'infusion', 'obsolete', 'aus', 'ppm', 'gagal fungsi'],
    pengendalian: 'Kalibrasi dan uji fungsi berkala secara teratur, jadwal Preventive Maintenance (PPM) bulanan, serta penyediaan alat cadangan (backup unit) di unit kritis (ICU/OK).',
    mitigasi: 'Penggantian dengan alat cadangan (backup) dan bantuan tim medis darurat / teknisi elektromedis.'
  },
  {
    katNo: 2,
    label: 'Inakurasi Pembacaan Parameter / Kalibrasi',
    keywords: ['akurat', 'inakurasi', 'kalibrasi', 'sensor', 'probe', 'monitor', 'timbangan', 'anesthesia', 'bacaan', 'menyimpang', 'bpfk'],
    pengendalian: 'Kalibrasi tahunan oleh BPFK/Lembaga Penguji Terakreditasi & kalibrasi mandiri/uji harian (daily check) oleh operator sebelum alat digunakan.',
    mitigasi: 'Lakukan pengecekan dan kalibrasi alat ukur secara berkala menggunakan standar acuan yang tersertifikasi.'
  },
  {
    katNo: 3,
    label: 'Human Error / Kesalahan Setting Operator',
    keywords: ['human error', 'salah', 'parameter', 'operator', 'perawat', 'dokter', 'latih', 'training', 'spo', 'setting', 'dosis'],
    pengendalian: 'Wajib pelatihan dan sertifikasi kompetensi pengoperasian alat medis bagi perawat/staf baru serta menempelkan SPO singkat pengoperasian di dekat alat.',
    mitigasi: 'Memeriksa ulang (double check) pengaturan parameter atau dosis obat sebelum aktivasi alat.'
  },
  {
    katNo: 4,
    label: 'Keselamatan Fisik, Arus Bocor & Listrik ESU',
    keywords: ['listrik', 'setrum', 'sengat', 'grounding', 'esu', 'electrocautery', 'cauter', 'bakar', 'kabel', 'kelupas', 'gfci', 'pad'],
    pengendalian: 'Pengecekan keselamatan listrik (electrical safety inspection) secara berkala, penggunaan GFCI di area basah/kritis, dan penarikan kabel rusak segera.',
    mitigasi: 'Matikan sekring atau cabut kabel utama jika aman, isolasi alat bermasalah, dan tangani cedera pasien/staf.'
  },
  {
    katNo: 5,
    label: 'Kegagalan Listrik PLN / UPS / Gas Medis O2',
    keywords: ['pln', 'padam', 'genset', 'ups', 'oksigen', 'o2', 'gas medis', 'sentral', 'tekanan', 'manifold', 'life support'],
    pengendalian: 'Penggunaan UPS khusus untuk alat medis vital serta pengujian berkala pada Genset dan Alarm Tekanan Oksigen Sentral.',
    mitigasi: 'Gunakan panel Automatic Transfer Switch (ATS) dan AMF agar genset menyala otomatis dalam waktu < 15–20 detik setelah pemadaman.'
  },
  {
    katNo: 6,
    label: 'Keterlambatan Perbaikan & Sparepart Alat',
    keywords: ['sparepart', 'suku cadang', 'lambat', 'menumpuk', 'vendor', 'sla', 'inden', 'impor', 'pengadaan', 'perbaikan'],
    pengendalian: 'Sistem pelaporan kerusakan berbasis aplikasi/online dan perjanjian kerjasama (Service Level Agreement / SLA) dengan vendor penyedia alat.',
    mitigasi: 'Catat ulang seluruh kondisi fisik dan lokasi alat ke dalam sistem manajemen aset digital rumah sakit.'
  }
];

function autoDetectMedEquipMitigation(risikoText = '', penyebabText = '', selectedKatNo = '') {
  const combined = `${risikoText} ${penyebabText}`.toLowerCase().trim();

  if (selectedKatNo) {
    const chosen = MED_EQUIP_CATEGORIES.find(c => String(c.no) === String(selectedKatNo));
    if (chosen && !combined) {
      return {
        matchedLabel: chosen.code,
        katNo: chosen.no,
        pengendalianAwal: chosen.defaultPengendalian,
        mitigasi: chosen.defaultMitigasi,
        picUnit: chosen.defaultPic
      };
    }
  }

  let bestRule = null;
  let bestScore = 0;

  MED_EQUIP_RULES.forEach(rule => {
    let score = 0;
    rule.keywords.forEach(kw => {
      if (combined.includes(kw)) {
        score += kw.includes(' ') ? 2 : 1;
      }
    });
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  });

  if (bestRule) {
    const cat = MED_EQUIP_CATEGORIES.find(c => c.no === bestRule.katNo) || MED_EQUIP_CATEGORIES[0];
    return {
      matchedLabel: bestRule.label,
      katNo: cat.no,
      pengendalianAwal: bestRule.pengendalian,
      mitigasi: bestRule.mitigasi,
      picUnit: cat.defaultPic
    };
  }

  const fallback = MED_EQUIP_CATEGORIES.find(c => String(c.no) === String(selectedKatNo)) || MED_EQUIP_CATEGORIES[0];
  return {
    matchedLabel: fallback.code,
    katNo: fallback.no,
    pengendalianAwal: fallback.defaultPengendalian,
    mitigasi: fallback.defaultMitigasi,
    picUnit: fallback.defaultPic
  };
}

// Grading sesuai Excel MFK 7.3: Low, Moderat, High, Ekstrim
function evaluateMedEquipGrading(d, p) {
  const dampak = Number(d) || 1;
  const prob = Number(p) || 1;
  const skor = dampak * prob;

  if (skor >= 10 || dampak === 5) {
    return {
      skor,
      grading: 'Ekstrim',
      badgeClass: 'bg-rose-600 text-white border-rose-700',
      actionGuide: 'Risiko Ekstrim (Skor ≥ 10 atau Dampak Katastropik D=5): Wajib backup alat kritis segera, kalibrasi/inspeksi ketat, dan eskalasi ke Komite MFK & Direktur.'
    };
  }
  if (skor >= 6 || (dampak === 4 && prob >= 1)) {
    return {
      skor,
      grading: 'High',
      badgeClass: 'bg-orange-500 text-white border-orange-600',
      actionGuide: 'Risiko Tinggi (High): Prioritaskan Preventive Maintenance (PPM), sertifikasi operator, dan verifikasi keselamatan listrik berkala.'
    };
  }
  if (skor >= 3) {
    return {
      skor,
      grading: 'Moderat',
      badgeClass: 'bg-amber-400 text-slate-950 border-amber-500',
      actionGuide: 'Risiko Moderat: Kelola melalui jadwal kalibrasi rutin, SLA vendor, dan pemantauan berkala oleh UPSRS / Elektromedis.'
    };
  }
  return {
    skor,
    grading: 'Low',
    badgeClass: 'bg-emerald-500 text-white border-emerald-600',
    actionGuide: 'Risiko Rendah (Low): Pastikan SPO singkat tertempel di dekat alat medis dan lakukan pemeriksaan harian operator.'
  };
}

function loadCachedMedEquipRecords() {
  try {
    const cached = localStorage.getItem(MED_EQUIP_RISK_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) return parsed.map(normalizeMedEquipRecord);
    }
  } catch (e) {}
  return [];
}

let medEquipRiskState = {
  tab: 'dashboard',
  records: loadCachedMedEquipRecords(),
  hasInitialSynced: false,
  isLoading: false,
  isSubmitting: false,
  filterBulan: 'ALL',
  filterGrading: 'ALL',
  filterKategori: 'ALL',
  searchQuery: '',
  selectedDetailId: null,
  autoMitigationDirty: false
};

function normalizeMedEquipRecord(rec) {
  const createdTs = formatMedEquipIsoToWib(rec.createdAt || rec.tanggal) || getMedEquipWibTimestamp();
  const cleanTanggal = formatMedEquipDateOnly(rec.tanggal);
  let logs = [];

  if (Array.isArray(rec.historyLog)) {
    logs = rec.historyLog.map(h => ({ ...h, waktu: formatMedEquipIsoToWib(h.waktu) || createdTs }));
  } else if (typeof rec.historyLog === 'string' && rec.historyLog.trim().startsWith('[')) {
    try {
      logs = JSON.parse(rec.historyLog).map(h => ({ ...h, waktu: formatMedEquipIsoToWib(h.waktu) || createdTs }));
    } catch (e) {
      logs = [];
    }
  }

  if (!logs.length) {
    logs = [{
      waktu: createdTs,
      status: rec.statusTindakLanjut || 'Dalam Pemantauan Berkala',
      catatan: `Register risiko alat medis (${rec.namaAlat || 'Alat Medis'}) dicatat`,
      petugas: rec.picUnit || 'Tim MFK & Elektromedis'
    }];
  }

  const evalRes = evaluateMedEquipGrading(rec.dampak, rec.probabilitas);
  const cleanUpdated = formatMedEquipIsoToWib(rec.updatedAt) || logs[logs.length - 1].waktu || createdTs;
  const cleanClosed = rec.statusTindakLanjut === 'Selesai / Terkendali'
    ? (formatMedEquipIsoToWib(rec.closedAt) || logs[logs.length - 1].waktu || createdTs)
    : '';

  return {
    ...rec,
    tanggal: cleanTanggal,
    createdAt: createdTs,
    updatedAt: cleanUpdated,
    closedAt: cleanClosed,
    skor: Number(rec.skor) || evalRes.skor,
    grading: rec.grading || evalRes.grading,
    historyLog: logs
  };
}

function extractMedEquipYearMonth(dateStr) {
  if (!dateStr) return '';
  const clean = String(dateStr).trim().split(' ')[0];
  const isoMatch = clean.match(/^(\d{4})-(\d{1,2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}`;
  const dmyMatch = clean.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmyMatch) return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}`;
  return '';
}

function formatMedEquipMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  const bulanNama = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const idx = parseInt(m, 10) - 1;
  return bulanNama[idx] ? `${bulanNama[idx]} ${y}` : ym;
}

// ============================================================================
// SINKRONISASI GOOGLE SHEETS ("Risk Register Alat Medis")
// ============================================================================
async function syncMedEquipRiskFromSheet(silent = false) {
  const apiUrl = getMedEquipRiskApiUrl();
  medEquipRiskState.hasInitialSynced = true;

  if (!apiUrl) {
    medEquipRiskState.records = loadCachedMedEquipRecords();
    renderMedEquipRiskWorkspace();
    return;
  }

  medEquipRiskState.isLoading = true;
  if (!silent || medEquipRiskState.records.length === 0) {
    renderMedEquipRiskWorkspace();
  }

  try {
    const res = await fetch(`${apiUrl}?action=getAll&t=${Date.now()}`);
    const json = await res.json();
    if (json.status === 'ok' && Array.isArray(json.data)) {
      medEquipRiskState.records = json.data.map(normalizeMedEquipRecord);
      localStorage.setItem(MED_EQUIP_RISK_CACHE_KEY, JSON.stringify(medEquipRiskState.records));
    }
  } catch (err) {
    if (medEquipRiskState.records.length === 0) {
      medEquipRiskState.records = loadCachedMedEquipRecords();
    }
  } finally {
    medEquipRiskState.isLoading = false;
    renderMedEquipRiskWorkspace();
  }
}

function openMedEquipRiskWorkspace(defaultTab = 'dashboard') {
  medEquipRiskState.tab = defaultTab;
  if (typeof selectSection === 'function' && currentSection !== 'med-equip-risk-workspace') {
    selectSection('med-equip-risk-workspace');
  } else {
    renderMedEquipRiskWorkspace();
  }
  syncMedEquipRiskFromSheet(true);
}

function switchMedEquipRiskTab(tabName) {
  const prevScrollY = window.scrollY;
  medEquipRiskState.tab = tabName;
  if (tabName === 'form') {
    medEquipRiskState.autoMitigationDirty = false;
  }
  renderMedEquipRiskWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });
}

function handleMedEquipSearchInput(val) {
  const prevScrollY = window.scrollY;
  medEquipRiskState.searchQuery = val;
  renderMedEquipRiskWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });

  const inp = document.getElementById('mer-search-input');
  if (inp) {
    inp.focus();
    const len = inp.value.length;
    inp.setSelectionRange(len, len);
  }
}

function toggleMedEquipKpiFilter(gradingValue) {
  const prevScrollY = window.scrollY;
  if (gradingValue === 'ALL') {
    medEquipRiskState.filterGrading = 'ALL';
  } else {
    medEquipRiskState.filterGrading = (medEquipRiskState.filterGrading === gradingValue) ? 'ALL' : gradingValue;
  }
  renderMedEquipRiskWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });
}

// ============================================================================
// RENDER WORKSPACE UTAMA
// ============================================================================
function renderMedEquipRiskWorkspace() {
  const container = document.getElementById('workspace-container');
  if (!container) return;

  if (!medEquipRiskState.hasInitialSynced && !medEquipRiskState.isLoading) {
    syncMedEquipRiskFromSheet(true);
  }

  const isForm = medEquipRiskState.tab === 'form';
  const totalCount = medEquipRiskState.records.length;

  const headerTabsHtml = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div class="inline-flex p-1.5 rounded-2xl theme-switcher shadow-sm gap-1">
        <button type="button" onclick="switchMedEquipRiskTab('dashboard')"
          class="ios-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${!isForm ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30 ring-1 ring-teal-400/50' : ''}"
          style="${isForm ? 'color: var(--text-secondary)' : ''}">
          <i data-lucide="activity" class="w-4 h-4 ${!isForm ? 'text-white' : 'text-teal-500'}"></i>
          <span>Dashboard Risiko Alat Medis (${totalCount})</span>
        </button>
        <button type="button" onclick="switchMedEquipRiskTab('form')"
          class="ios-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${isForm ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/30 ring-1 ring-sky-400/50' : ''}"
          style="${!isForm ? 'color: var(--text-secondary)' : ''}">
          <i data-lucide="plus-circle" class="w-4 h-4 ${isForm ? 'text-white' : 'text-sky-500'}"></i>
          <span>Form Input Risk Register Alat Medis</span>
        </button>
      </div>

      <div class="flex items-center gap-2">
        <button type="button" onclick="syncMedEquipRiskFromSheet(false)" title="Sync dengan Google Sheets"
          class="ios-btn sec-btn px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5 ${medEquipRiskState.isLoading ? 'animate-spin text-sky-600' : 'text-teal-600'}"></i>
          <span>Sync</span>
        </button>
        <button type="button" onclick="exportMedEquipRiskExcel()"
          class="ios-btn sec-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm">
          <i data-lucide="file-spreadsheet" class="w-4 h-4 text-emerald-600"></i>
          <span>Export Excel</span>
        </button>
        <button type="button" onclick="selectSection('fasilitas')"
          class="ios-btn sec-btn px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5">
          <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
          <span>Kembali</span>
        </button>
      </div>
    </div>
  `;

  container.innerHTML = headerTabsHtml + (isForm ? renderMedEquipRiskFormHtml() : renderMedEquipRiskDashboardHtml());

  if (isForm) {
    bindMedEquipFormEvents();
  }
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ root: container });
  }
}

// ============================================================================
// FORM INPUT RISK REGISTER ALAT MEDIS (6 BAGIAN JELAS)
// ============================================================================
function renderMedEquipRiskFormHtml() {
  const today = new Date().toISOString().split('T')[0];

  const katOptionsHtml = MED_EQUIP_CATEGORIES.map(c =>
    `<option value="${c.no}">${c.code}</option>`
  ).join('');

  const quickExamplesHtml = MED_EQUIP_CATEGORIES.flatMap(c =>
    c.examples.slice(0, 2).map(ex => `
      <button type="button" onclick="applyMedEquipExample(${c.no}, '${ex.replace(/'/g, "\\'")}')"
        class="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-slate-500/10 hover:bg-sky-500/20 border border-slate-400/30 transition text-left"
        style="color: var(--text-secondary)">
        + ${ex}
      </button>
    `)
  ).join('');

  return `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form id="form-med-equip-risk" class="lg:col-span-2 glass-card no-lift rounded-3xl p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-4" style="border-color: var(--card-divider)">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-sky-600">Standar Akreditasi MFK 7.3</span>
              <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-teal-500/15 text-teal-700">Elektromedis & UPSRS</span>
            </div>
            <h3 class="text-lg font-extrabold mt-0.5" style="color: var(--text-primary)">Input Risk Register Peralatan Medis</h3>
          </div>
          <span class="text-xs font-bold px-3 py-1 rounded-full bg-sky-500/15 text-sky-700 border border-sky-500/30">MFK 7.3</span>
        </div>

        <!-- BAGIAN 1: IDENTITAS ALAT MEDIS & UNIT -->
        <div class="p-4 rounded-2xl bg-slate-500/5 border-2 border-slate-400/30 space-y-3">
          <div class="flex items-center justify-between border-b border-slate-400/20 pb-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-sky-700">1. Identitas Alat Medis, Unit & Tanggal</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700">Wajib Diisi</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Nama / Jenis Alat Medis *</label>
              <input type="text" id="mer-nama-alat" required placeholder="Contoh: Ventilator, Monitor Pasien, ESU..." class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
            </div>
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Unit / Ruangan Penempatan *</label>
              <input type="text" id="mer-unit" required placeholder="Contoh: ICU, IGD, Kamar Operasi..." class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
            </div>
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Tanggal Identifikasi *</label>
              <input type="date" id="mer-tanggal" value="${today}" required class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
            </div>
          </div>
        </div>

        <!-- BAGIAN 2: KATEGORI & POTENSI RISIKO UTAMA -->
        <div class="p-4 rounded-2xl bg-slate-500/5 border-2 border-slate-400/30 space-y-3">
          <div class="flex items-center justify-between border-b border-slate-400/20 pb-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-rose-700">2. Kategori & Risiko Alat Medis *</span>
            <span class="text-[10px] font-semibold" style="color: var(--text-muted)">6 Kategori MFK 7.3</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Kategori Risiko (1–6) *</label>
              <select id="mer-kategori" class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold">
                ${katOptionsHtml}
              </select>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Deskripsi Bahaya / Dampak Klinis *</label>
              <input type="text" id="mer-bahaya" required placeholder="Contoh: Pasien memburuk mendadak / salah dosis..." class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
            </div>
          </div>

          <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
            <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Risiko Utama (Apa yang bisa terjadi pada alat?) *</label>
            <input type="text" id="mer-risiko" required placeholder="Pilih contoh cepat di bawah atau ketik risiko alat medis..." class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
          </div>

          <div class="pt-2 border-t border-dashed border-slate-400/25">
            <span class="text-[10px] font-bold block mb-1.5" style="color: var(--text-muted)">Contoh Risiko dari Master MFK 7.3 (Klik untuk mengisi cepat):</span>
            <div class="flex flex-wrap gap-1.5">
              ${quickExamplesHtml}
            </div>
          </div>
        </div>

        <!-- BAGIAN 3: PENYEBAB (ROOT CAUSE) -->
        <div class="p-4 rounded-2xl bg-slate-500/5 border-2 border-slate-400/30 space-y-2.5">
          <div class="flex items-center justify-between border-b border-slate-400/20 pb-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-indigo-700">3. Penyebab (Root Cause) *</span>
            <span class="text-[10px] font-semibold" style="color: var(--text-muted)">Akar masalah teknis / SDM / fasilitas</span>
          </div>

          <textarea id="mer-penyebab" rows="2" required placeholder="Contoh: Kurangnya pemeliharaan berkala (PPM), alat belum dikalibrasi, sensor kotor, user error..." class="form-input w-full px-3.5 py-2.5 rounded-xl text-xs"></textarea>
        </div>

        <!-- BAGIAN 4: PENILAIAN SKOR & GRADING RISIKO -->
        <div class="p-4 rounded-2xl bg-slate-500/10 border-2 border-slate-400/30 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-400/20 pb-2.5">
            <span class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--text-primary)">4. Penilaian Matriks & Grading Risiko (D × P)</span>
            <div id="mer-live-grading-badge" class="px-3 py-1 rounded-full text-xs font-extrabold border bg-rose-600 text-white border-rose-700">
              Skor: 5 — Ekstrim
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Dampak / Severity (D) [1–5] *</label>
              <select id="mer-dampak" class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold">
                <option value="1">1 — Tidak Signifikan</option>
                <option value="2">2 — Minor (Kerusakan ringan / bisa ditunda)</option>
                <option value="3">3 — Moderat (Hambatan pelayanan / butuh backup)</option>
                <option value="4">4 — Mayor (Cedera pasien/staf / kerusakan alat vital)</option>
                <option value="5" selected>5 — Katastropik (Sentinel event / kematian / kebakaran)</option>
              </select>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Probability / Kemungkinan (P) [1–5] *</label>
              <select id="mer-prob" class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold">
                <option value="1" selected>1 — Sangat Jarang</option>
                <option value="2">2 — Jarang</option>
                <option value="3">3 — Mungkin</option>
                <option value="4">4 — Sering</option>
                <option value="5">5 — Sangat Sering</option>
              </select>
            </div>
          </div>
        </div>

        <!-- BAGIAN 5: PENGENDALIAN RUTIN & MITIGASI PENCEGAHAN -->
        <div class="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 pb-3">
            <div class="flex items-center gap-2.5">
              <span class="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                <i data-lucide="wrench" class="w-4 h-4"></i>
              </span>
              <div>
                <span class="text-xs font-extrabold uppercase tracking-wide text-amber-800 block">5. Pengendalian Rutin & Upaya Mitigasi *</span>
                <span id="mer-auto-source" class="text-[11px] font-semibold" style="color: var(--text-secondary)">Terdeteksi Otomatis sesuai Kategori MFK 7.3</span>
              </div>
            </div>
            <button type="button" onclick="triggerMedEquipAutoSync(true)"
              class="ios-btn text-[11px] font-bold px-3 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition">
              Perbarui Otomatis
            </button>
          </div>

          <div class="grid grid-cols-1 gap-3">
            <div>
              <label class="block text-[11px] font-bold mb-1 text-amber-900">Pengendalian Awal / Rutin (Kalibrasi, PPM, SPO, Diklat) *</label>
              <textarea id="mer-pengendalian-awal" rows="2" required oninput="medEquipRiskState.autoMitigationDirty=true"
                class="form-input w-full px-3.5 py-2 rounded-xl text-xs leading-relaxed font-semibold"></textarea>
            </div>
            <div>
              <label class="block text-[11px] font-bold mb-1 text-amber-900">Upaya Pengendalian & Pencegahan (Mitigasi Darurat / RTL) *</label>
              <textarea id="mer-mitigasi" rows="2" required oninput="medEquipRiskState.autoMitigationDirty=true"
                class="form-input w-full px-3.5 py-2 rounded-xl text-xs leading-relaxed font-semibold"></textarea>
            </div>
          </div>
        </div>

        <!-- BAGIAN 6: PENANGGUNG JAWAB (PIC) & STATUS -->
        <div class="p-4 rounded-2xl bg-slate-500/5 border-2 border-slate-400/30 space-y-3">
          <div class="border-b border-slate-400/20 pb-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-teal-700">6. Penanggung Jawab (PIC) & Status Pemantauan</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Penanggung Jawab (PIC) *</label>
              <input type="text" id="mer-pic" value="UPSRS / Elektromedis & Kepala Ruangan" required class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
            </div>
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Status Tindak Lanjut</label>
              <select id="mer-status" class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold">
                <option value="Dalam Pemantauan Berkala">Dalam Pemantauan Berkala</option>
                <option value="Dalam Proses Kalibrasi / PPM">Dalam Proses Kalibrasi / PPM</option>
                <option value="Menunggu Sparepart / Vendor">Menunggu Sparepart / Vendor</option>
                <option value="Pelatihan / Sosialisasi SPO">Pelatihan / Sosialisasi SPO</option>
                <option value="Selesai / Terkendali">Selesai / Terkendali</option>
              </select>
            </div>
          </div>
        </div>

        <div class="pt-3 flex items-center justify-end gap-3 border-t" style="border-color: var(--card-divider)">
          <button type="button" onclick="switchMedEquipRiskTab('dashboard')" class="ios-btn sec-btn px-4 py-2.5 rounded-xl text-xs font-semibold">Batal</button>
          <button type="submit" id="btn-submit-mer" class="ios-btn px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-sky-600/25">
            <i data-lucide="save" class="w-4 h-4"></i>
            <span>Simpan ke Spreadsheet Alat Medis</span>
          </button>
        </div>
      </form>

      <div class="space-y-5">
        <div class="glass-card no-lift rounded-3xl p-5 space-y-3">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 flex items-center justify-center">
              <i data-lucide="sliders" class="w-5 h-5"></i>
            </div>
            <div>
              <h4 class="text-sm font-extrabold" style="color: var(--text-primary)">Grading Risiko MFK 7.3</h4>
              <p class="text-[11px]" style="color: var(--text-muted)">Sesuai Tabel Matriks Alat Medis RS</p>
            </div>
          </div>

          <div class="space-y-2 text-xs">
            <div class="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25">
              <span class="font-extrabold text-rose-700">Ekstrim (Skor ≥ 10 atau D = 5):</span>
              <p class="text-[11px] mt-0.5" style="color: var(--text-secondary)">Alat life support / potensi sentinel event. Wajib backup unit & uji berkala ketat.</p>
            </div>
            <div class="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/25">
              <span class="font-extrabold text-orange-700">High (Skor 6–9 atau D = 4):</span>
              <p class="text-[11px] mt-0.5" style="color: var(--text-secondary)">Prioritas PPM, sertifikasi kompetensi staf, dan electrical safety inspection.</p>
            </div>
            <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25">
              <span class="font-extrabold text-amber-800">Moderat (Skor 3–5):</span>
              <p class="text-[11px] mt-0.5" style="color: var(--text-secondary)">Kalibrasi rutin, pengujian alarm gas medis, dan SLA perbaikan vendor.</p>
            </div>
            <div class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
              <span class="font-extrabold text-emerald-700">Low (Skor 1–2):</span>
              <p class="text-[11px] mt-0.5" style="color: var(--text-secondary)">Tempelkan SPO singkat pengoperasian di dekat alat & daily check operator.</p>
            </div>
          </div>
        </div>

        <div class="glass-card no-lift rounded-3xl p-5 space-y-2.5">
          <h4 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--text-accent)">4 Pilar Pengelolaan MFK 7.3</h4>
          <ol class="text-xs space-y-2 list-decimal list-inside" style="color: var(--text-secondary)">
            <li><b>Pemetaan Inventarisasi:</b> Grouping alat berdasarkan risiko (High, Medium, Low Risk).</li>
            <li><b>Maintenance Management:</b> Logbook pemeliharaan, kalibrasi BPFK, & riwayat perbaikan.</li>
            <li><b>Refreshment Training:</b> Pelatihan berkala operator oleh vendor maupun elektromedis internal.</li>
            <li><b>Walkthrough Audit K3RS & KPRS:</b> Cek fisik, label kalibrasi aktif, dan kesiapan alat standby.</li>
          </ol>
        </div>
      </div>
    </div>
  `;
}

function triggerMedEquipAutoSync(forceReset = false) {
  if (forceReset) medEquipRiskState.autoMitigationDirty = false;
  if (medEquipRiskState.autoMitigationDirty) return;

  const katEl = document.getElementById('mer-kategori');
  const risikoEl = document.getElementById('mer-risiko');
  const penyebabEl = document.getElementById('mer-penyebab');
  const pengAwalEl = document.getElementById('mer-pengendalian-awal');
  const mitEl = document.getElementById('mer-mitigasi');
  const picEl = document.getElementById('mer-pic');
  const srcLabel = document.getElementById('mer-auto-source');

  const detected = autoDetectMedEquipMitigation(
    risikoEl ? risikoEl.value : '',
    penyebabEl ? penyebabEl.value : '',
    katEl ? katEl.value : '1'
  );

  if (pengAwalEl) pengAwalEl.value = detected.pengendalianAwal;
  if (mitEl) mitEl.value = detected.mitigasi;
  if (picEl && forceReset) picEl.value = detected.picUnit;
  if (srcLabel) srcLabel.textContent = `Terdeteksi Otomatis: ${detected.matchedLabel}`;
}

function applyMedEquipExample(katNo, exampleText) {
  const katEl = document.getElementById('mer-kategori');
  const risikoEl = document.getElementById('mer-risiko');
  if (katEl) katEl.value = String(katNo);
  if (risikoEl) risikoEl.value = exampleText;
  triggerMedEquipAutoSync(true);
}

function bindMedEquipFormEvents() {
  const katEl = document.getElementById('mer-kategori');
  const risikoEl = document.getElementById('mer-risiko');
  const penyebabEl = document.getElementById('mer-penyebab');
  const dampakEl = document.getElementById('mer-dampak');
  const probEl = document.getElementById('mer-prob');
  const formEl = document.getElementById('form-med-equip-risk');

  triggerMedEquipAutoSync(true);

  if (katEl) katEl.addEventListener('change', () => triggerMedEquipAutoSync(true));
  [risikoEl, penyebabEl].forEach(el => {
    if (el) el.addEventListener('input', () => triggerMedEquipAutoSync(false));
  });

  const updateGradingBadge = () => {
    const res = evaluateMedEquipGrading(dampakEl.value, probEl.value);
    const badge = document.getElementById('mer-live-grading-badge');
    if (badge) {
      badge.className = `px-3 py-1 rounded-full text-xs font-extrabold border ${res.badgeClass}`;
      badge.textContent = `Skor: ${res.skor} — ${res.grading}`;
    }
  };

  [dampakEl, probEl].forEach(el => {
    if (el) el.addEventListener('change', updateGradingBadge);
  });
  updateGradingBadge();

  if (formEl) {
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (medEquipRiskState.isSubmitting) return;

      const btn = document.getElementById('btn-submit-mer');
      medEquipRiskState.isSubmitting = true;
      if (btn) btn.innerHTML = '<span>Menyimpan...</span>';

      const katObj = MED_EQUIP_CATEGORIES.find(c => String(c.no) === String(katEl.value)) || MED_EQUIP_CATEGORIES[0];
      const evalRes = evaluateMedEquipGrading(dampakEl.value, probEl.value);
      const nowWib = getMedEquipWibTimestamp();
      const namaAlatVal = document.getElementById('mer-nama-alat').value.trim();
      const unitVal = document.getElementById('mer-unit').value.trim();
      const picVal = document.getElementById('mer-pic').value.trim();
      const initStatus = document.getElementById('mer-status').value;

      const newRecord = normalizeMedEquipRecord({
        id: 'AM-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-4),
        createdAt: nowWib,
        updatedAt: nowWib,
        closedAt: initStatus === 'Selesai / Terkendali' ? nowWib : '',
        tanggal: formatMedEquipDateOnly(document.getElementById('mer-tanggal').value),
        unitAlat: unitVal,
        namaAlat: namaAlatVal,
        kategoriRisiko: katObj.code,
        risikoUtama: risikoEl.value.trim(),
        deskripsiBahaya: document.getElementById('mer-bahaya').value.trim(),
        penyebab: penyebabEl.value.trim(),
        dampak: Number(dampakEl.value),
        probabilitas: Number(probEl.value),
        skor: evalRes.skor,
        grading: evalRes.grading,
        pengendalianAwal: document.getElementById('mer-pengendalian-awal').value.trim(),
        mitigasi: document.getElementById('mer-mitigasi').value.trim(),
        picUnit: picVal,
        statusTindakLanjut: initStatus,
        historyLog: [{
          waktu: nowWib,
          status: initStatus,
          catatan: `Register risiko alat ${namaAlatVal} (${unitVal}) ditambahkan`,
          petugas: picVal
        }]
      });

      try {
        const apiUrl = getMedEquipRiskApiUrl();
        if (apiUrl) {
          await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'add', data: newRecord })
          });
        }
        medEquipRiskState.records.unshift(newRecord);
        localStorage.setItem(MED_EQUIP_RISK_CACHE_KEY, JSON.stringify(medEquipRiskState.records));
        medEquipRiskState.selectedDetailId = newRecord.id;

        if (typeof showToast === 'function') {
          showToast(`Risk Register Alat Medis (${evalRes.grading}) tersimpan!`, 'teal');
        }
        switchMedEquipRiskTab('dashboard');
      } catch (err) {
        alert('Gagal menyimpan ke Spreadsheet: ' + err.message);
      } finally {
        medEquipRiskState.isSubmitting = false;
      }
    });
  }
}

// ============================================================================
// FILTER & DASHBOARD RISK REGISTER ALAT MEDIS
// ============================================================================
function getFilteredMedEquipRecords() {
  return medEquipRiskState.records.filter(r => {
    const matchBulan = medEquipRiskState.filterBulan === 'ALL' || extractMedEquipYearMonth(r.tanggal) === medEquipRiskState.filterBulan;
    const matchGrading = medEquipRiskState.filterGrading === 'ALL' || (r.grading || '').toLowerCase() === medEquipRiskState.filterGrading.toLowerCase();
    const matchKat = medEquipRiskState.filterKategori === 'ALL' || (r.kategoriRisiko || '').startsWith(`${medEquipRiskState.filterKategori}.`);
    const q = medEquipRiskState.searchQuery.toLowerCase();
    const matchQ = !q ||
      (r.namaAlat || '').toLowerCase().includes(q) ||
      (r.unitAlat || '').toLowerCase().includes(q) ||
      (r.risikoUtama || '').toLowerCase().includes(q) ||
      (r.deskripsiBahaya || '').toLowerCase().includes(q) ||
      (r.penyebab || '').toLowerCase().includes(q) ||
      (r.picUnit || '').toLowerCase().includes(q);
    return matchBulan && matchGrading && matchKat && matchQ;
  });
}

function renderMedEquipRiskDashboardHtml() {
  const records = medEquipRiskState.records;

  const monthSet = new Set();
  records.forEach(r => {
    const ym = extractMedEquipYearMonth(r.tanggal);
    if (ym) monthSet.add(ym);
  });
  const availableMonths = Array.from(monthSet).sort().reverse();
  const monthFilterOptions = availableMonths.map(ym =>
    `<option value="${ym}" ${medEquipRiskState.filterBulan === ym ? 'selected' : ''}>${formatMedEquipMonthLabel(ym)}</option>`
  ).join('');

  const scoped = medEquipRiskState.filterBulan === 'ALL'
    ? records
    : records.filter(r => extractMedEquipYearMonth(r.tanggal) === medEquipRiskState.filterBulan);

  const countTotal = scoped.length;
  const countEkstrim = scoped.filter(r => (r.grading || '').toLowerCase() === 'ekstrim').length;
  const countHigh = scoped.filter(r => (r.grading || '').toLowerCase() === 'high').length;
  const countModerat = scoped.filter(r => (r.grading || '').toLowerCase() === 'moderat').length;
  const countLow = scoped.filter(r => (r.grading || '').toLowerCase() === 'low').length;

  const filtered = getFilteredMedEquipRecords();
  const activeDetail = filtered.find(r => r.id === medEquipRiskState.selectedDetailId) || filtered[0] || null;

  const katFilterOptions = MED_EQUIP_CATEGORIES.map(c =>
    `<option value="${c.no}" ${String(medEquipRiskState.filterKategori) === String(c.no) ? 'selected' : ''}>${c.code}</option>`
  ).join('');

  const isAllAct     = medEquipRiskState.filterGrading === 'ALL';
  const isEkstrimAct = medEquipRiskState.filterGrading === 'Ekstrim';
  const isHighAct    = medEquipRiskState.filterGrading === 'High';
  const isModeratAct = medEquipRiskState.filterGrading === 'Moderat';
  const isLowAct     = medEquipRiskState.filterGrading === 'Low';

  const rowsHtml = filtered.length ? filtered.map((r, idx) => {
    const evalStyle = evaluateMedEquipGrading(r.dampak, r.probabilitas);
    const isSelected = activeDetail && activeDetail.id === r.id;
    const isClosed = r.statusTindakLanjut === 'Selesai / Terkendali';

    return `
      <tr onclick="selectMedEquipDetail('${r.id}')"
        class="cursor-pointer transition ${isSelected ? 'bg-sky-500/10' : 'hover:bg-slate-500/5'}">
        <td class="px-2.5 py-3 text-xs font-bold text-center" style="color: var(--text-muted)">${idx + 1}</td>
        <td class="px-2.5 py-3 text-xs min-w-[145px]">
          <div class="font-bold text-sky-700">${r.namaAlat || '-'}</div>
          <div class="text-[11px] font-semibold" style="color: var(--text-secondary)">Unit: ${r.unitAlat || '-'}</div>
          <div class="text-[10px]" style="color: var(--text-muted)">${r.tanggal}</div>
        </td>
        <td class="px-2.5 py-3 text-xs min-w-[200px]">
          <span class="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-500/10 mb-1" style="color: var(--text-secondary)">
            ${r.kategoriRisiko}
          </span>
          <div class="font-bold leading-snug" style="color: var(--text-primary)">${r.risikoUtama}</div>
          <div class="text-[11px] mt-0.5 line-clamp-1" style="color: var(--text-muted)">Penyebab: ${r.penyebab || '-'}</div>
        </td>
        <td class="px-2.5 py-3 text-xs text-center font-extrabold whitespace-nowrap" style="color: var(--text-primary)">
          ${r.dampak} × ${r.probabilitas} = <span class="text-sm">${r.skor}</span>
        </td>
        <td class="px-2.5 py-3 text-center whitespace-nowrap">
          <span class="text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${evalStyle.badgeClass}">
            ${r.grading}
          </span>
        </td>
        <td class="px-2.5 py-3 text-xs min-w-[165px]" onclick="event.stopPropagation()">
          <select onchange="updateMedEquipRiskStatus('${r.id}', this.value)"
            class="form-input px-2 py-1 rounded-lg text-[11px] font-semibold w-full">
            <option value="Dalam Pemantauan Berkala" ${r.statusTindakLanjut === 'Dalam Pemantauan Berkala' ? 'selected' : ''}>Dalam Pemantauan Berkala</option>
            <option value="Dalam Proses Kalibrasi / PPM" ${r.statusTindakLanjut === 'Dalam Proses Kalibrasi / PPM' ? 'selected' : ''}>Dalam Proses Kalibrasi / PPM</option>
            <option value="Menunggu Sparepart / Vendor" ${r.statusTindakLanjut === 'Menunggu Sparepart / Vendor' ? 'selected' : ''}>Menunggu Sparepart / Vendor</option>
            <option value="Pelatihan / Sosialisasi SPO" ${r.statusTindakLanjut === 'Pelatihan / Sosialisasi SPO' ? 'selected' : ''}>Pelatihan / Sosialisasi SPO</option>
            <option value="Selesai / Terkendali" ${r.statusTindakLanjut === 'Selesai / Terkendali' ? 'selected' : ''}>Selesai / Terkendali</option>
          </select>
          <div class="text-[10px] mt-1 leading-tight ${isClosed ? 'text-emerald-600 font-bold' : ''}" style="${!isClosed ? 'color: var(--text-muted)' : ''}">
            ${isClosed && r.closedAt ? `Selesai: ${r.closedAt}` : `Update: ${r.updatedAt}`}
          </div>
        </td>
        <td class="px-2.5 py-3 text-center whitespace-nowrap" onclick="event.stopPropagation()">
          <div class="inline-flex items-center gap-1">
            <button type="button" onclick="selectMedEquipDetail('${r.id}')" title="Lihat Detail & Mitigasi"
              class="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 hover:bg-sky-500/25">
              <i data-lucide="eye" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" onclick="promptDeleteMedEquipRisk('${r.id}')" title="Hapus Data (Password MFK)"
              class="p-1.5 rounded-lg bg-rose-500/15 text-rose-600 hover:bg-rose-500/25">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('') : `
    <tr>
      <td colspan="7" class="p-8 text-center text-xs" style="color: var(--text-muted)">
        ${medEquipRiskState.isLoading
          ? 'Memuat data Risk Register Alat Medis dari Google Sheets...'
          : 'Tidak ada data yang cocok dengan filter saat ini. Klik <b>Sync</b> untuk memuat 13 data master dari Spreadsheet.'}
      </td>
    </tr>
  `;

  let detailPanelHtml = '';
  if (activeDetail) {
    const dEval = evaluateMedEquipGrading(activeDetail.dampak, activeDetail.probabilitas);
    const historyItems = (activeDetail.historyLog || []).slice().reverse().map((h, i) => `
      <div class="relative pl-4 pb-3 border-l-2 ${i === 0 ? 'border-sky-500' : 'border-slate-400/40'} last:pb-0">
        <span class="absolute -left-[5px] top-1 w-2 h-2 rounded-full ${i === 0 ? 'bg-sky-500' : 'bg-slate-400'}"></span>
        <div class="flex flex-wrap items-center justify-between gap-1">
          <span class="text-[11px] font-extrabold" style="color: var(--text-primary)">${h.status}</span>
          <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-500/15" style="color: var(--text-secondary)">${h.waktu}</span>
        </div>
        ${h.catatan ? `<p class="text-[11px] mt-0.5 leading-snug" style="color: var(--text-secondary)">${h.catatan}</p>` : ''}
        <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">PIC: ${h.petugas || 'Tim MFK & Elektromedis'}</p>
      </div>
    `).join('');

    detailPanelHtml = `
      <div class="glass-card no-lift rounded-3xl p-5 space-y-4 border-2 border-sky-500/30">
        <div class="flex items-start justify-between gap-3 border-b pb-3" style="border-color: var(--card-divider)">
          <div>
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-sky-600">Detail Risiko Alat Medis (MFK 7.3)</span>
            <h4 class="text-sm font-extrabold mt-0.5 leading-snug" style="color: var(--text-primary)">${activeDetail.risikoUtama}</h4>
            <p class="text-[11px] mt-0.5" style="color: var(--text-muted)">ID: <b>${activeDetail.id}</b> • ${activeDetail.namaAlat}</p>
          </div>
          <span class="text-[11px] font-extrabold px-3 py-1 rounded-full border shrink-0 ${dEval.badgeClass}">
            ${activeDetail.grading} (Skor ${activeDetail.skor})
          </span>
        </div>

        <div class="grid grid-cols-2 gap-2.5 text-xs">
          <div class="p-2.5 rounded-xl bg-slate-500/10">
            <span class="text-[10px] block" style="color: var(--text-muted)">Unit / Penempatan</span>
            <span class="font-bold" style="color: var(--text-primary)">${activeDetail.unitAlat || '-'}</span>
          </div>
          <div class="p-2.5 rounded-xl bg-slate-500/10">
            <span class="text-[10px] block" style="color: var(--text-muted)">Penanggung Jawab (PIC)</span>
            <span class="font-bold" style="color: var(--text-primary)">${activeDetail.picUnit || '-'}</span>
          </div>
        </div>

        <div class="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs space-y-1.5">
          <div>
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 block">Deskripsi Bahaya / Dampak Klinis</span>
            <p class="font-bold" style="color: var(--text-primary)">${activeDetail.deskripsiBahaya || '-'}</p>
          </div>
          <div class="pt-1 border-t border-rose-500/15">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 block">Penyebab (Root Cause)</span>
            <p style="color: var(--text-secondary)">${activeDetail.penyebab || '-'}</p>
          </div>
        </div>

        <div class="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/25 text-xs">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-sky-700 block mb-1">Pengendalian Awal / Rutin (Kalibrasi & PPM)</span>
          <p class="leading-relaxed font-medium" style="color: var(--text-primary)">${activeDetail.pengendalianAwal || '-'}</p>
        </div>

        <div class="p-3.5 rounded-2xl bg-amber-500/15 border-2 border-amber-500/40 text-xs">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block mb-1">Upaya Pengendalian & Pencegahan (Mitigasi)</span>
          <p class="leading-relaxed font-medium" style="color: var(--text-primary)">${activeDetail.mitigasi || '-'}</p>
        </div>

        <div class="p-3.5 rounded-2xl bg-slate-500/10 space-y-2">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700 block">Update Progres Kalibrasi / Perbaikan</span>
          <select id="mer-detail-status" class="form-input w-full px-2.5 py-2 rounded-xl text-xs font-semibold">
            <option value="Dalam Pemantauan Berkala" ${activeDetail.statusTindakLanjut === 'Dalam Pemantauan Berkala' ? 'selected' : ''}>Dalam Pemantauan Berkala</option>
            <option value="Dalam Proses Kalibrasi / PPM" ${activeDetail.statusTindakLanjut === 'Dalam Proses Kalibrasi / PPM' ? 'selected' : ''}>Dalam Proses Kalibrasi / PPM</option>
            <option value="Menunggu Sparepart / Vendor" ${activeDetail.statusTindakLanjut === 'Menunggu Sparepart / Vendor' ? 'selected' : ''}>Menunggu Sparepart / Vendor</option>
            <option value="Pelatihan / Sosialisasi SPO" ${activeDetail.statusTindakLanjut === 'Pelatihan / Sosialisasi SPO' ? 'selected' : ''}>Pelatihan / Sosialisasi SPO</option>
            <option value="Selesai / Terkendali" ${activeDetail.statusTindakLanjut === 'Selesai / Terkendali' ? 'selected' : ''}>Selesai / Terkendali</option>
          </select>
          <textarea id="mer-detail-note" rows="2" placeholder="Catatan hasil kalibrasi, nomor sertifikat BPFK, atau jadwal vendor..." class="form-input w-full px-3 py-2 rounded-xl text-xs"></textarea>
          <button type="button" onclick="submitMedEquipProgressUpdate('${activeDetail.id}')"
            class="ios-btn w-full py-2 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5">
            <i data-lucide="clock" class="w-3.5 h-3.5"></i>
            <span>Simpan Update & Rekam Waktu</span>
          </button>
        </div>

        <div class="p-3 rounded-2xl bg-slate-500/10 space-y-2">
          <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color: var(--text-accent)">
            Riwayat Pemantauan (${(activeDetail.historyLog || []).length} Log)
          </span>
          <div class="max-h-40 overflow-y-auto pr-1 space-y-1">
            ${historyItems}
          </div>
        </div>
      </div>
    `;
  } else {
    detailPanelHtml = `
      <div class="glass-card no-lift rounded-3xl p-6 text-center space-y-2">
        <p class="text-xs font-bold" style="color: var(--text-primary)">Detail Risiko Alat Medis</p>
        <p class="text-[11px]" style="color: var(--text-muted)">Klik tombol <b>Sync</b> di kanan atas untuk memuat 13 data master MFK 7.3 dari Google Sheets Anda.</p>
      </div>
    `;
  }

  return `
    <div class="grid grid-cols-2 sm:grid-cols-5 gap-3.5 mb-6">
      <button type="button" onclick="toggleMedEquipKpiFilter('ALL')" class="ios-btn glass-card text-left rounded-2xl p-4 transition-all cursor-pointer ${isAllAct ? 'ring-2 ring-teal-600 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <p class="text-[11px] font-bold" style="color: var(--text-muted)">Total Item Risiko</p>
        <p class="text-2xl font-extrabold mt-1" style="color: var(--text-primary)">${countTotal}</p>
        <p class="text-[10px] text-teal-600 font-semibold mt-0.5">MFK 7.3 Alat Medis</p>
      </button>
      <button type="button" onclick="toggleMedEquipKpiFilter('Ekstrim')" class="ios-btn glass-card text-left rounded-2xl p-4 border-l-4 border-l-rose-600 transition-all cursor-pointer ${isEkstrimAct ? 'ring-2 ring-rose-600 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <p class="text-[11px] font-bold text-rose-600">EKSTRIM</p>
        <p class="text-2xl font-extrabold mt-1 text-rose-600">${countEkstrim}</p>
        <p class="text-[10px] font-semibold mt-0.5" style="color: var(--text-muted)">Skor ≥ 10 / D = 5</p>
      </button>
      <button type="button" onclick="toggleMedEquipKpiFilter('High')" class="ios-btn glass-card text-left rounded-2xl p-4 border-l-4 border-l-orange-500 transition-all cursor-pointer ${isHighAct ? 'ring-2 ring-orange-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <p class="text-[11px] font-bold text-orange-600">HIGH</p>
        <p class="text-2xl font-extrabold mt-1 text-orange-600">${countHigh}</p>
        <p class="text-[10px] font-semibold mt-0.5" style="color: var(--text-muted)">Prioritas PPM / Diklat</p>
      </button>
      <button type="button" onclick="toggleMedEquipKpiFilter('Moderat')" class="ios-btn glass-card text-left rounded-2xl p-4 border-l-4 border-l-amber-400 transition-all cursor-pointer ${isModeratAct ? 'ring-2 ring-amber-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <p class="text-[11px] font-bold text-amber-700">MODERAT</p>
        <p class="text-2xl font-extrabold mt-1 text-amber-600">${countModerat}</p>
        <p class="text-[10px] font-semibold mt-0.5" style="color: var(--text-muted)">Kalibrasi & SLA</p>
      </button>
      <button type="button" onclick="toggleMedEquipKpiFilter('Low')" class="ios-btn glass-card text-left rounded-2xl p-4 border-l-4 border-l-emerald-500 transition-all cursor-pointer ${isLowAct ? 'ring-2 ring-emerald-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <p class="text-[11px] font-bold text-emerald-600">LOW</p>
        <p class="text-2xl font-extrabold mt-1 text-emerald-600">${countLow}</p>
        <p class="text-[10px] font-semibold mt-0.5" style="color: var(--text-muted)">SPO & Daily Check</p>
      </button>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div class="xl:col-span-2 glass-card no-lift rounded-3xl p-5 flex flex-col justify-between">
        <div>
          <div class="flex flex-wrap items-center gap-2.5 mb-4">
            <input id="mer-search-input" type="text" value="${medEquipRiskState.searchQuery}"
              oninput="handleMedEquipSearchInput(this.value)"
              placeholder="Cari nama alat (Ventilator, ESU...), unit, risiko, atau PIC..."
              class="form-input flex-1 min-w-[170px] px-3.5 py-2 rounded-xl text-xs" />

            <select onchange="const y=window.scrollY; medEquipRiskState.filterKategori = this.value; renderMedEquipRiskWorkspace(); window.scrollTo({top:y,behavior:'instant'});"
              class="form-input px-3 py-2 rounded-xl text-xs font-semibold max-w-[200px]">
              <option value="ALL">Semua Kategori (1–6)</option>
              ${katFilterOptions}
            </select>

            <select onchange="const y=window.scrollY; medEquipRiskState.filterGrading = this.value; renderMedEquipRiskWorkspace(); window.scrollTo({top:y,behavior:'instant'});"
              class="form-input px-3 py-2 rounded-xl text-xs font-semibold">
              <option value="ALL" ${medEquipRiskState.filterGrading === 'ALL' ? 'selected' : ''}>Semua Grading</option>
              <option value="Ekstrim" ${medEquipRiskState.filterGrading === 'Ekstrim' ? 'selected' : ''}>Ekstrim</option>
              <option value="High" ${medEquipRiskState.filterGrading === 'High' ? 'selected' : ''}>High</option>
              <option value="Moderat" ${medEquipRiskState.filterGrading === 'Moderat' ? 'selected' : ''}>Moderat</option>
              <option value="Low" ${medEquipRiskState.filterGrading === 'Low' ? 'selected' : ''}>Low</option>
            </select>
          </div>

          <div class="overflow-x-auto rounded-2xl border" style="border-color: var(--table-border)">
            <table class="spreadsheet-table text-left w-full">
              <thead class="bg-slate-500/10 text-[11px] font-extrabold uppercase" style="color: var(--text-secondary)">
                <tr>
                  <th class="px-2.5 py-2.5 text-center w-9">No</th>
                  <th class="px-2.5 py-2.5">Alat Medis & Unit</th>
                  <th class="px-2.5 py-2.5">Kategori, Risiko & Penyebab</th>
                  <th class="px-2.5 py-2.5 text-center">Skor</th>
                  <th class="px-2.5 py-2.5 text-center">Grading</th>
                  <th class="px-2.5 py-2.5">Status Pemantauan</th>
                  <th class="px-2.5 py-2.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y" style="border-color: var(--table-border)">
                ${rowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div>
        ${detailPanelHtml}
      </div>
    </div>
  `;
}

function selectMedEquipDetail(id) {
  const prevScrollY = window.scrollY;
  medEquipRiskState.selectedDetailId = id;
  renderMedEquipRiskWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });
}

function submitMedEquipProgressUpdate(id) {
  const statusEl = document.getElementById('mer-detail-status');
  const noteEl = document.getElementById('mer-detail-note');
  if (!statusEl) return;
  updateMedEquipRiskStatus(id, statusEl.value, noteEl ? noteEl.value.trim() : '');
}

async function updateMedEquipRiskStatus(id, newStatus, catatan = '') {
  const prevScrollY = window.scrollY;
  const item = medEquipRiskState.records.find(r => r.id === id);
  if (!item) return;

  const nowWib = getMedEquipWibTimestamp();
  item.statusTindakLanjut = newStatus;
  item.updatedAt = nowWib;
  item.closedAt = (newStatus === 'Selesai / Terkendali') ? nowWib : '';

  if (!Array.isArray(item.historyLog)) item.historyLog = [];
  item.historyLog.push({
    waktu: nowWib,
    status: newStatus,
    catatan: catatan || `Status pemantauan diubah menjadi "${newStatus}"`,
    petugas: item.picUnit || 'Tim MFK & Elektromedis'
  });

  medEquipRiskState.selectedDetailId = id;
  localStorage.setItem(MED_EQUIP_RISK_CACHE_KEY, JSON.stringify(medEquipRiskState.records));
  renderMedEquipRiskWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });

  const apiUrl = getMedEquipRiskApiUrl();
  if (apiUrl) {
    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'updateStatus',
        id,
        statusTindakLanjut: newStatus,
        updatedAt: item.updatedAt,
        closedAt: item.closedAt,
        historyLog: item.historyLog
      })
    }).catch(() => {});
  }

  if (typeof showToast === 'function') {
    showToast(`Status ${item.id} (${newStatus}) diperbarui!`, 'teal');
  }
}

function promptDeleteMedEquipRisk(id) {
  const item = medEquipRiskState.records.find(r => r.id === id);
  if (!item) return;

  const pw = prompt(`Hapus item "${item.namaAlat}" (${item.id})?\nMasukkan Password Admin MFK:`);
  if (pw === null) return;
  if (pw.trim() !== MED_EQUIP_RISK_DELETE_PW) {
    alert('Password Admin MFK salah!');
    return;
  }

  const prevScrollY = window.scrollY;
  medEquipRiskState.records = medEquipRiskState.records.filter(r => r.id !== id);
  if (medEquipRiskState.selectedDetailId === id) medEquipRiskState.selectedDetailId = null;
  localStorage.setItem(MED_EQUIP_RISK_CACHE_KEY, JSON.stringify(medEquipRiskState.records));
  renderMedEquipRiskWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });

  const apiUrl = getMedEquipRiskApiUrl();
  if (apiUrl) {
    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'delete', id, password: pw.trim() })
    }).catch(() => {});
  }

  if (typeof showToast === 'function') {
    showToast(`Data ${item.id} dihapus dari Spreadsheet Alat Medis.`, 'teal');
  }
}

function exportMedEquipRiskExcel() {
  if (typeof XLSX === 'undefined') {
    alert('Library SheetJS (XLSX) belum siap.');
    return;
  }
  const rows = getFilteredMedEquipRecords().map((r, i) => ({
    'No': i + 1,
    'ID Register': r.id,
    'Tanggal Identifikasi': r.tanggal,
    'Unit / Ruangan Alat': r.unitAlat,
    'Nama Alat Medis': r.namaAlat,
    'Kategori Risiko': r.kategoriRisiko,
    'Risiko': r.risikoUtama,
    'Deskripsi Risiko / Bahaya': r.deskripsiBahaya,
    'Penyebab (Root Cause)': r.penyebab,
    'D': r.dampak,
    'P': r.probabilitas,
    'Skor': r.skor,
    'Grading': r.grading,
    'Tingkat Risiko (Awal) / Pengendalian Rutin': r.pengendalianAwal,
    'Upaya Pengendalian & Pencegahan (Mitigasi)': r.mitigasi,
    'Penanggung Jawab': r.picUnit,
    'Status Tindak Lanjut': r.statusTindakLanjut,
    'Update Terakhir': r.updatedAt
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Risk Register Alat Medis');
  XLSX.writeFile(wb, `MFK_7.3_Risk_Register_Alat_Medis_${new Date().toISOString().slice(0, 10)}.xlsx`);
}