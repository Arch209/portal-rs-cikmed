// ============================================================================
// MODUL RISK REGISTER K3 & KECELAKAAN KERJA (MFK) - RS CIKARANG MEDIKA
// Terhubung ke Google Sheets: K3 Risk Register 2026 (Tab: Laporan K3 Risk)
// Mendukung Auto-Detect Mitigasi RTL (Sebab + Akibat), Filter Bulan & Audit Trail
// ============================================================================

const RISK_REGISTER_CACHE_KEY = 'cikmed_mfk_risk_register_cache_v2';
const RISK_REGISTER_DELETE_PW = 'mfk2026';

function getRiskRegisterApiUrl() {
  return (typeof RISK_REGISTER_API_URL !== 'undefined' && RISK_REGISTER_API_URL && !RISK_REGISTER_API_URL.includes('PASTE_URL'))
    ? RISK_REGISTER_API_URL.trim()
    : '';
}

function getCurrentWibTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function formatIsoToWib(val) {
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

function formatRiskDateOnly(val) {
  if (!val) return '-';
  const formatted = formatIsoToWib(val);
  return formatted.split(' ')[0] || formatted;
}

// Referensi 25 Kategori Risiko sesuai Tab "Master Referensi"
const RISK_CATEGORIES_REF = [
  {
    no: 1, group: 'Umum & Keselamatan', name: 'Pasien',
    examples: ['Jatuh dari tempat tidur / kamar mandi / kursi roda', 'Terjebak di dalam lift', 'Terkunci di kamar mandi', 'Keluar dari area perawatan tanpa izin', 'Kehilangan barang berharga'],
    defaultMitigasi: '- Lakukan SPO penanganan pasien jatuh / pengamanan pasien.\n- Laporkan dalam kejadian kecelakaan.\n- Investigasi sederhana maksimal 1 minggu.'
  },
  {
    no: 2, group: 'Umum & Keselamatan', name: 'Pengunjung',
    examples: ['Jatuh / terpeleset lantai licin / terbentur pintu masuk', 'Terjebak dalam lift', 'Kehilangan barang berharga saat kunjungan', 'Terjepit pintu masuk utama RS', 'Insiden area RS (laka parkir, keributan, material renovasi)'],
    defaultMitigasi: '- Pengamanan korban/pelaku oleh petugas RS & tindakan sesuai SPO K3RS.\n- Pelacakan CCTV & investigasi sederhana maks. 1 minggu.'
  },
  {
    no: 3, group: 'Kecelakaan Kerja (K3)', name: 'Staf RS',
    examples: ['Tertusuk benda tajam (jarum/ampul)', 'Terkontaminasi cairan tubuh / B3', 'Paparan radiasi', 'Terinfeksi penyakit menular', 'Tertimpa material renovasi', 'Tersengat arus listrik', 'Luka bakar', 'Jatuh dari tangga / terpeleset lantai licin', 'Kecelakaan kerja pengemudi ambulans / pelaksana umum'],
    defaultMitigasi: '- Lakukan pertolongan pertama & dekontaminasi sesuai MSDS/SPO pajanan.\n- Investigasi sederhana maks. 2 minggu & penilaian dampak bahaya oleh manajer.'
  },
  {
    no: 4, group: 'Umum & Keselamatan', name: 'Sistem Keamanan Publik',
    examples: ['Pencurian barang berharga (ruang perawatan, parkir, locker, admin)', 'Penculikan anak/bayi', 'Keributan / perkelahian / pengerahan massa'],
    defaultMitigasi: '- Pengamanan oleh security tanpa kontak fisik berlebih.\n- Pelacakan CCTV, tindakan sesuai SPO K3RS, & koordinasi pihak berwajib bila perlu.'
  },
  {
    no: 5, group: 'Umum & Keselamatan', name: 'Badan Independen / Penyewa Lahan',
    examples: ['Kecelakaan akibat benda tajam / luka bakar di area tenant', 'Penyakit akibat kebersihan kurang terjaga', 'Pelanggaran larangan merokok', 'Kebakaran di area penyewa lahan'],
    defaultMitigasi: '- Teguran & sanksi kepada penyewa lahan sesuai ketentuan.\n- Jalankan SPO penanggulangan kebakaran & evakuasi bila terjadi insiden.'
  },
  {
    no: 6, group: 'Infrastruktur / Fasilitas', name: 'Bangunan',
    examples: ['Atap/plafon runtuh karena bocor', 'Kompartemen isolasi asap/api (pressurized fan) tidak berfungsi', 'Tersandung lantai keramik tidak rata/mengelupas', 'Bahaya pekerjaan sipil/renovasi ruangan', 'Pintu keluar darurat (fire exit) terhalang/tidak berfungsi', 'Gagalnya pengoperasian alat medis akibat kelistrikan'],
    defaultMitigasi: '- Pasang tanda pengaman/rambu peringatan.\n- Ronde keselamatan tim MFK (K3RS, ME, Sarpras) & nyalakan genset bila daya padam.'
  },
  {
    no: 7, group: 'Infrastruktur / Fasilitas', name: 'Sistem Kelistrikan',
    examples: ['Terganggunya sistem komunikasi internal RS', 'Terganggunya transportasi vertikal (Lift)', 'Terganggunya sistem CCTV'],
    defaultMitigasi: '- Gunakan komunikasi nirkabel darurat sementara & lakukan evakuasi lift sesuai SPO.'
  },
  {
    no: 8, group: 'Infrastruktur / Fasilitas', name: 'Tempat Penyimpanan Gas Medis & Sentral',
    examples: ['Ledakan tabung/sentral gas medis', 'Kebocoran gas medis bertekanan'],
    defaultMitigasi: '- Jalankan SPO penanganan kebocoran gas medis & isolasi area segera.'
  },
  {
    no: 9, group: 'Infrastruktur / Fasilitas', name: 'Gudang Penyimpanan Barang Umum / Obat / B3',
    examples: ['Kebakaran gudang akibat tumpukan kardus/bahan mudah terbakar', 'Kontaminasi / tumpahan bahan B3'],
    defaultMitigasi: '- Penanganan sesuai SPO bahan mudah terbakar/MSDS & pembilasan mata/kulit jika terpapar.'
  },
  {
    no: 10, group: 'Infrastruktur / Fasilitas', name: 'Tempat Penyimpanan Sementara Sampah B3 (TPS)',
    examples: ['Infeksi petugas pengangkut', 'Tertusuk benda tajam limbah medis', 'Kebakaran TPS', 'Kontaminasi B3 cair', 'Pencemaran udara'],
    defaultMitigasi: '- Dekontaminasi tumpahan B3 cair & investigasi sederhana maksimal 1–2 minggu.'
  },
  {
    no: 11, group: 'Infrastruktur / Fasilitas', name: 'Area IPAL',
    examples: ['Tersengat listrik pompa/panel IPAL', 'Terpeleset / paparan limbah cair'],
    defaultMitigasi: '- Putuskan aliran listrik utama saat darurat & lakukan investigasi maksimal 2 minggu.'
  },
  {
    no: 12, group: 'Infrastruktur / Fasilitas', name: 'Area Bengkel & Ruang Teknik',
    examples: ['Bahaya pengelasan bagi mata & pernapasan', 'Luka terkena benda tajam/gerinda', 'Kebakaran bengkel', 'Sengatan listrik'],
    defaultMitigasi: '- Pertolongan pertama cedera kerja & investigasi rutin maksimal 1 minggu.'
  },
  {
    no: 13, group: 'Infrastruktur / Fasilitas', name: 'Area Trafo Tegangan Menengah',
    examples: ['Ledakan trafo', 'Kebakaran ruang trafo', 'Sengatan listrik tegangan menengah'],
    defaultMitigasi: '- Jalankan SPO penanganan kebakaran listrik & batasi akses hanya petugas berwenang.'
  },
  {
    no: 14, group: 'Infrastruktur / Fasilitas', name: 'Linen / Laundry',
    examples: ['Kebakaran ruang linen', 'Terpeleset / jatuh dari tangga laundry', 'Paparan cairan infeksius linen kotor'],
    defaultMitigasi: '- Pastikan prosedur aman saat serah terima linen dengan pihak ke-3.'
  },
  {
    no: 15, group: 'Infrastruktur / Fasilitas', name: 'Area Panel-panel dan AVR',
    examples: ['Ledakan panel/AVR', 'Kebakaran panel listrik', 'Sengatan listrik'],
    defaultMitigasi: '- Jalankan SPO penanganan kebakaran listrik & investigasi maksimal 1 minggu.'
  },
  {
    no: 16, group: 'Infrastruktur / Fasilitas', name: 'UPS (Uninterruptible Power Supply) di Ruangan',
    examples: ['Ledakan baterai UPS', 'Kebakaran unit UPS', 'Sengatan listrik'],
    defaultMitigasi: '- Isolasi daya unit UPS bermasalah & lakukan tindakan sesuai SPO kebakaran.'
  },
  {
    no: 17, group: 'Infrastruktur / Fasilitas', name: 'Instalasi Gizi / Dapur',
    examples: ['Kebakaran kompor/tabung gas dapur', 'Gangguan hama serangga & tikus', 'Sengatan listrik peralatan dapur', 'Luka bakar / tersayat pisau dapur'],
    defaultMitigasi: '- Pemantauan alat masak rutin, pembuangan sampah terjadwal, & larangan bercanda di area dapur.'
  },
  {
    no: 18, group: 'Infrastruktur / Fasilitas', name: 'Ruang Genset, Jalur Kabel & Instalasi Listrik',
    examples: ['Ledakan tangki/ruang genset', 'Kebakaran jalur kabel plafon', 'Kebocoran/tumpahan solar'],
    defaultMitigasi: '- Pemeriksaan rutin kebocoran solar & penanganan kebakaran sesuai SPO.'
  },
  {
    no: 19, group: 'Instalasi / Unit Pelayanan', name: 'Instalasi Bedah Sentral (IBS)',
    examples: ['Kebakaran ruang operasi dekat sumber oksigen/anestesi', 'Luka terkena benda tajam bedah', 'Kontaminasi cairan tubuh', 'Sengatan listrik alat bedah'],
    defaultMitigasi: '- Jauhkan alat terbakar dari outlet O2/mesin anestesi & evakuasi pasien horizontal/vertikal.'
  },
  {
    no: 20, group: 'Instalasi / Unit Pelayanan', name: 'CSSD',
    examples: ['Ledakan autoklaf/mesin sterilisasi', 'Kebakaran ruang CSSD', 'Luka bakar uap panas'],
    defaultMitigasi: '- Investigasi sederhana maksimal 1–2 minggu & penanganan darurat sesuai SPO.'
  },
  {
    no: 21, group: 'Instalasi / Unit Pelayanan', name: 'IGD',
    examples: ['Kontaminasi darah/cairan pasien', 'Tertusuk benda tajam (jarum/ampul)'],
    defaultMitigasi: '- Pembilasan segera bila terpapar & ikuti alur profilaksis pasca pajanan (PPP).'
  },
  {
    no: 22, group: 'Instalasi / Unit Pelayanan', name: 'Radiologi',
    examples: ['Paparan radiasi berlebih', 'Sengatan listrik pesawat X-Ray', 'Ledakan tabung/komponen', 'Kontaminasi bahan kimia/kontras', 'Kebakaran'],
    defaultMitigasi: '- Monitoring dosis radiasi berkala & investigasi insiden maksimal 2 minggu.'
  },
  {
    no: 23, group: 'Instalasi / Unit Pelayanan', name: 'Fisioterapi',
    examples: ['Paparan radiasi alat terapi (SWD/MWD/Ultrasound)', 'Kebakaran peralatan elektroterapi'],
    defaultMitigasi: '- Hentikan pemakaian alat jika overheat & lakukan tindakan sesuai SPO.'
  },
  {
    no: 24, group: 'Instalasi / Unit Pelayanan', name: 'Laboratorium',
    examples: ['Kontaminasi spesimen infeksius/reagen', 'Tertusuk benda tajam (spuit/lancet/pecahan kaca)'],
    defaultMitigasi: '- Spill kit penanganan tumpahan infeksius & alur pajanan benda tajam K3RS.'
  },
  {
    no: 25, group: 'Instalasi / Unit Pelayanan', name: 'Farmasi',
    examples: ['Kontaminasi obat sitostatika/B3 cair', 'Tertusuk benda tajam saat peracikan'],
    defaultMitigasi: '- Dekontaminasi tumpahan obat & pelaporan insiden K3RS maksimal 2 minggu.'
  }
];

// ============================================================================
// RULES PENCOCOKAN OTOMATIS MITIGASI RTL BERDASARKAN AKIBAT + SEBAB
// ============================================================================
const RISK_MITIGATION_RULES = [
  {
    id: 'benda-tajam',
    label: 'Pajanan Benda Tajam / Jarum / Ampul',
    katNo: 3,
    keywords: ['tusuk', 'jarum', 'ampul', 'spuit', 'lancet', 'pisau', 'sayat', 'pecahan kaca', 'benda tajam', 'recapping'],
    mitigasi: '- Cuci luka tusukan dengan air mengalir & sabun antiseptik (jangan dipencet).\n- Lapor segera ke Tim PPI & K3RS dalam 1×24 jam untuk skrining & alur Profilaksis Pasca Pajanan (PPP).\n- Investigasi sederhana akar penyebab maksimal 2 minggu.'
  },
  {
    id: 'tumpahan-b3',
    label: 'Tumpahan / Kontaminasi B3 & Cairan Tubuh',
    katNo: 9,
    keywords: ['tumpah', 'cairan tubuh', 'darah', 'b3', 'reagen', 'kimia', 'kontras', 'sitostatika', 'terpercik', 'kontaminasi', 'limbah'],
    mitigasi: '- Lakukan pembilasan segera di air mengalir / eye washer minimal 15 menit jika mengenai mata/kulit.\n- Isolasi area tumpahan & bersihkan menggunakan Spill Kit sesuai SPO & MSDS.\n- Laporkan ke K3RS & lakukan investigasi maksimal 2 minggu.'
  },
  {
    id: 'listrik-ups',
    label: 'Sengatan Listrik / Korsleting / UPS / Panel',
    katNo: 16,
    keywords: ['listrik', 'setrum', 'sengat', 'korslet', 'kabel', 'stop kontak', 'ups', 'panel', 'avr', 'genset', 'trafo', 'grounding'],
    mitigasi: '- Putuskan sumber aliran listrik / MCB utama sebelum menolong korban.\n- Lakukan pemeriksaan medis/EKG korban di IGD & amankan perangkat bermasalah.\n- Ronde keselamatan Tim MFK & investigasi maksimal 1 minggu.'
  },
  {
    id: 'terpeleset-jatuh',
    label: 'Terpeleset / Tersandung / Jatuh',
    katNo: 3,
    keywords: ['peleset', 'licin', 'jatuh', 'sandung', 'tangga', 'lantai basah', 'keramik', 'kamar mandi', 'tempat tidur', 'kursi roda'],
    mitigasi: '- Lakukan pertolongan pertama & evaluasi cedera fisik korban di IGD.\n- Keringkan area licin / pasang pembatas fisik pada lantai rusak.\n- Lakukan investigasi sederhana K3RS maksimal 1–2 minggu.'
  },
  {
    id: 'luka-bakar-api',
    label: 'Luka Bakar / Uap Panas / Percikan Api',
    katNo: 17,
    keywords: ['bakar', 'panas', 'uap', 'api', 'asap', 'kompor', 'autoklaf', 'sterilisasi', 'las', 'kebakaran', 'apar'],
    mitigasi: '- Dinginkan area luka bakar dengan air mengalir suhu ruang minimal 15–20 menit (hindari es/pasta gigi).\n- Hentikan sumber panas / aktifkan kode merah bila timbul api.\n- Rujuk korban ke IGD & lakukan investigasi K3RS.'
  },
  {
    id: 'radiasi',
    label: 'Paparan Radiasi / Alat Terapi',
    katNo: 22,
    keywords: ['radiasi', 'x-ray', 'xray', 'rontgen', 'ct scan', 'apron timbal', 'tld', 'swd', 'mwd'],
    mitigasi: '- Hentikan paparan segera & evaluasi dosis TLD badge petugas oleh PPR (Petugas Proteksi Radiasi).\n- Lakukan pemeriksaan kesehatan petugas terpapar & investigasi maksimal 2 minggu.'
  },
  {
    id: 'gas-medis',
    label: 'Kebocoran / Tekanan Gas Medis (O2)',
    katNo: 8,
    keywords: ['gas medis', 'oksigen', 'o2', 'tabung', 'regulator', 'sentral gas', 'meledak', 'bocor gas'],
    mitigasi: '- Tutup katup utama tabung/jalur gas medis & buka ventilasi ruangan segera.\n- Evakuasi pasien/staf menjauh dari area kebocoran sesuai SPO K3RS.'
  },
  {
    id: 'material-renovasi',
    label: 'Tertimpa Material / Bahaya Renovasi',
    katNo: 6,
    keywords: ['timpa', 'material', 'plafon', 'atap', 'renovasi', 'sipil', 'runtuh', 'jatuhan'],
    mitigasi: '- Evakuasi korban ke tempat aman & lakukan penanganan medis segera.\n- Pasang barikade pengaman area & hentikan sementara pekerjaan hingga aman.'
  },
  {
    id: 'laka-ambulans',
    label: 'Kecelakaan Transportasi / Pengemudi RS',
    katNo: 3,
    keywords: ['ambulans', 'kendaraan', 'mobil', 'motor', 'tabrak', 'laka', 'pengemudi', 'parkir', 'sopir'],
    mitigasi: '- Amankan korban & hubungi tim medis IGD/ambulans cadangan bila membawa pasien.\n- Koordinasi dengan security/kepolisian & laporkan insiden ke Komite K3RS.'
  }
];

function autoDetectRiskMitigation(akibatText = '', sebabText = '') {
  const combined = `${akibatText} ${sebabText}`.toLowerCase().trim();
  if (!combined) {
    const defCat = RISK_CATEGORIES_REF.find(c => c.no === 3) || RISK_CATEGORIES_REF[0];
    return {
      matchedLabel: 'Standar Kecelakaan Kerja Staf RS',
      katNo: defCat.no,
      mitigasi: defCat.defaultMitigasi
    };
  }

  let bestRule = null;
  let bestScore = 0;

  RISK_MITIGATION_RULES.forEach(rule => {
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
    return {
      matchedLabel: bestRule.label,
      katNo: bestRule.katNo,
      mitigasi: bestRule.mitigasi
    };
  }

  for (const cat of RISK_CATEGORIES_REF) {
    const foundEx = cat.examples.some(ex => {
      const words = ex.toLowerCase().split(/[\s\/\(\)]+/).filter(w => w.length > 4);
      return words.some(w => combined.includes(w));
    });
    if (foundEx) {
      return {
        matchedLabel: `Kategori ${cat.name}`,
        katNo: cat.no,
        mitigasi: cat.defaultMitigasi
      };
    }
  }

  const fallbackCat = RISK_CATEGORIES_REF.find(c => c.no === 3) || RISK_CATEGORIES_REF[0];
  return {
    matchedLabel: 'Kecelakaan Kerja Umum (K3RS)',
    katNo: fallbackCat.no,
    mitigasi: fallbackCat.defaultMitigasi
  };
}

function loadCachedRiskRecords() {
  try {
    const cached = localStorage.getItem(RISK_REGISTER_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) return parsed.map(normalizeRiskRecord);
    }
  } catch (e) {}
  return [];
}

let riskRegisterState = {
  tab: 'dashboard',
  records: loadCachedRiskRecords(),
  hasInitialSynced: false,
  isLoading: false,
  isSubmitting: false,
  filterBulan: 'ALL',
  filterKriteria: 'ALL',
  filterKategori: 'ALL',
  filterJenis: 'ALL',
  searchQuery: '',
  selectedDetailId: null,
  autoMitigationDirty: false
};

function normalizeRiskRecord(rec) {
  const createdTs = formatIsoToWib(rec.createdAt || rec.timestamp || rec.tanggal) || getCurrentWibTimestamp();
  const cleanTanggal = formatRiskDateOnly(rec.tanggal);
  let logs = [];
  if (Array.isArray(rec.historyLog)) {
    logs = rec.historyLog.map(h => ({
      ...h,
      waktu: formatIsoToWib(h.waktu) || createdTs
    }));
  } else if (typeof rec.historyLog === 'string' && rec.historyLog.trim().startsWith('[')) {
    try {
      logs = JSON.parse(rec.historyLog).map(h => ({
        ...h,
        waktu: formatIsoToWib(h.waktu) || createdTs
      }));
    } catch (e) {
      logs = [];
    }
  }

  if (!logs.length) {
    logs = [
      {
        waktu: createdTs,
        status: rec.statusTindakLanjut || 'Menunggu Investigasi K3RS',
        catatan: `Laporan dicatat oleh ${rec.namaPelapor || 'Petugas'} (${rec.lokasi || rec.unitPelapor || 'Unit'})`,
        petugas: rec.namaPelapor || 'Pelapor Unit'
      }
    ];
  }

  const cleanUpdated = formatIsoToWib(rec.updatedAt) || logs[logs.length - 1].waktu || createdTs;
  const cleanClosed = rec.statusTindakLanjut === 'Selesai / Terkendali'
    ? (formatIsoToWib(rec.closedAt) || logs[logs.length - 1].waktu || createdTs)
    : '';

  return {
    ...rec,
    tanggal: cleanTanggal,
    createdAt: createdTs,
    updatedAt: cleanUpdated,
    closedAt: cleanClosed,
    historyLog: logs
  };
}

function extractRiskYearMonth(dateStr) {
  if (!dateStr) return '';
  const clean = String(dateStr).trim().split(' ')[0];
  const isoMatch = clean.match(/^(\d{4})-(\d{1,2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}`;
  const dmyMatch = clean.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmyMatch) return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}`;
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  return '';
}

function formatRiskMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  const bulanNama = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const idx = parseInt(m, 10) - 1;
  return (bulanNama[idx] ? `${bulanNama[idx]} ${y}` : ym);
}

function evaluateRiskCriteria(d, p, isSevereHazard = false) {
  const dampak = Number(d) || 1;
  const prob = Number(p) || 1;
  const skor = dampak * prob;

  if (skor >= 15 || (dampak === 5 && isSevereHazard)) {
    return {
      skor,
      kriteria: 'EKSTREME',
      badgeClass: 'bg-rose-600 text-white border-rose-700',
      actionGuide: 'Tindakan darurat segera! Hentikan aktivitas berisiko, isolasi area, lapor Direktur & Komite K3RS/MFK dalam 1×24 jam, lakukan RCA.'
    };
  }
  if (skor >= 10 || (dampak >= 4 && prob >= 2) || (dampak === 5 && prob === 1)) {
    return {
      skor,
      kriteria: 'TINGGI',
      badgeClass: 'bg-orange-500 text-white border-orange-600',
      actionGuide: 'Perlu perhatian manajemen puncak & Ka. Instalasi/Umum. Investigasi sederhana maks. 2 minggu & perbaikan pengendalian segera.'
    };
  }
  if (skor >= 5 || (dampak >= 3 && prob >= 2)) {
    return {
      skor,
      kriteria: 'SEDANG',
      badgeClass: 'bg-amber-400 text-slate-950 border-amber-500',
      actionGuide: 'Kelola dengan prosedur rutin & pemantauan berkala. Investigasi sederhana maks. 1–2 minggu oleh penanggung jawab unit.'
    };
  }
  return {
    skor,
    kriteria: 'RENDAH',
    badgeClass: 'bg-emerald-500 text-white border-emerald-600',
    actionGuide: 'Risiko dapat diterima. Diselesaikan dengan prosedur rutin & investigasi sederhana paling lama 1 minggu.'
  };
}

// ============================================================================
// SINKRONISASI DATA DENGAN GOOGLE SHEETS ("Laporan K3 Risk")
// ============================================================================
async function syncRiskRegisterFromSheet(silent = false) {
  const apiUrl = getRiskRegisterApiUrl();
  riskRegisterState.hasInitialSynced = true;

  if (!apiUrl) {
    riskRegisterState.records = loadCachedRiskRecords();
    renderRiskRegisterWorkspace();
    return;
  }

  riskRegisterState.isLoading = true;
  if (!silent || riskRegisterState.records.length === 0) {
    renderRiskRegisterWorkspace();
  }

  try {
    const res = await fetch(`${apiUrl}?action=getAll&t=${Date.now()}`);
    const json = await res.json();
    if (json.status === 'ok' && Array.isArray(json.data)) {
      riskRegisterState.records = json.data.map(normalizeRiskRecord);
      localStorage.setItem(RISK_REGISTER_CACHE_KEY, JSON.stringify(riskRegisterState.records));
    }
  } catch (err) {
    if (riskRegisterState.records.length === 0) {
      riskRegisterState.records = loadCachedRiskRecords();
    }
  } finally {
    riskRegisterState.isLoading = false;
    renderRiskRegisterWorkspace();
  }
}

function openRiskRegisterWorkspace(defaultTab = 'dashboard') {
  riskRegisterState.tab = defaultTab;
  if (typeof selectSection === 'function' && currentSection !== 'risk-register-workspace') {
    selectSection('risk-register-workspace');
  } else {
    renderRiskRegisterWorkspace();
  }
  syncRiskRegisterFromSheet(true);
}

function switchRiskRegisterTab(tabName) {
  const prevScrollY = window.scrollY;
  riskRegisterState.tab = tabName;
  if (tabName === 'form') {
    riskRegisterState.autoMitigationDirty = false;
  }
  renderRiskRegisterWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });
}

function handleRiskSearchInput(val) {
  const prevScrollY = window.scrollY;
  riskRegisterState.searchQuery = val;
  renderRiskRegisterWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });

  const inp = document.getElementById('rr-search-input');
  if (inp) {
    inp.focus();
    const len = inp.value.length;
    inp.setSelectionRange(len, len);
  }
}

function toggleRiskKpiFilter(type, value) {
  const prevScrollY = window.scrollY;
  if (type === 'ALL') {
    riskRegisterState.filterKriteria = 'ALL';
    riskRegisterState.filterJenis = 'ALL';
  } else if (type === 'JENIS') {
    riskRegisterState.filterKriteria = 'ALL';
    riskRegisterState.filterJenis = (riskRegisterState.filterJenis === value) ? 'ALL' : value;
  } else if (type === 'KRITERIA') {
    riskRegisterState.filterJenis = 'ALL';
    riskRegisterState.filterKriteria = (riskRegisterState.filterKriteria === value) ? 'ALL' : value;
  }
  renderRiskRegisterWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });
}

// ============================================================================
// RENDER WORKSPACE UTAMA
// ============================================================================
function renderRiskRegisterWorkspace() {
  const container = document.getElementById('workspace-container');
  if (!container) return;

  if (!riskRegisterState.hasInitialSynced && !riskRegisterState.isLoading) {
    syncRiskRegisterFromSheet(true);
  }

  const isForm = riskRegisterState.tab === 'form';
  const totalCount = riskRegisterState.records.length;

  const headerTabsHtml = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div class="inline-flex p-1.5 rounded-2xl theme-switcher shadow-sm gap-1">
        <button type="button" onclick="switchRiskRegisterTab('dashboard')"
          class="ios-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${!isForm ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30 ring-1 ring-teal-400/50' : ''}"
          style="${isForm ? 'color: var(--text-secondary)' : ''}">
          <i data-lucide="shield-alert" class="w-4 h-4 ${!isForm ? 'text-white' : 'text-teal-500'}"></i>
          <span>Dashboard Risk Register (${totalCount})</span>
        </button>
        <button type="button" onclick="switchRiskRegisterTab('form')"
          class="ios-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${isForm ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30 ring-1 ring-amber-400/50' : ''}"
          style="${!isForm ? 'color: var(--text-secondary)' : ''}">
          <i data-lucide="file-plus-2" class="w-4 h-4 ${isForm ? 'text-white' : 'text-amber-500'}"></i>
          <span>Form Input Kecelakaan Kerja (K3)</span>
        </button>
      </div>

      <div class="flex items-center gap-2">
        <button type="button" onclick="syncRiskRegisterFromSheet(false)" title="Refresh dari Google Sheets"
          class="ios-btn sec-btn px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5 ${riskRegisterState.isLoading ? 'animate-spin text-amber-600' : 'text-sky-600'}"></i>
          <span>Sync</span>
        </button>
        <button type="button" onclick="exportRiskRegisterExcel()"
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

  container.innerHTML = headerTabsHtml + (isForm ? renderRiskRegisterFormHtml() : renderRiskRegisterDashboardHtml());

  if (isForm) {
    bindRiskFormEvents();
  }
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ root: container });
  }
}

// ============================================================================
// FORM PENGISIAN KEJADIAN KECELAKAAN KERJA (K3) - TERSTRUKTUR PER BAGIAN
// ============================================================================
function renderRiskRegisterFormHtml() {
  const today = new Date().toISOString().split('T')[0];
  const stafRef = RISK_CATEGORIES_REF.find(c => c.no === 3) || RISK_CATEGORIES_REF[0];

  const exampleChipsHtml = stafRef.examples.map(ex => `
    <button type="button" onclick="applyRiskExampleChip('${ex.replace(/'/g, "\\'")}')"
      class="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-slate-500/10 hover:bg-amber-500/20 border border-slate-400/30 transition"
      style="color: var(--text-secondary)">
      + ${ex}
    </button>
  `).join('');

  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form id="form-risk-register" class="lg:col-span-8 glass-card no-lift rounded-3xl p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-4" style="border-color: var(--card-divider)">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-amber-600">Formulir MFK & K3RS</span>
              <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-600">🚨 Otomatis: Kecelakaan Kerja (K3)</span>
            </div>
            <h3 class="text-lg font-extrabold mt-0.5" style="color: var(--text-primary)">Input Kejadian Kecelakaan Kerja</h3>
          </div>
          <span class="text-xs font-bold px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 border border-amber-500/30">FRM/MFK/K3-01</span>
        </div>

        <!-- BAGIAN 1: IDENTITAS PELAPOR & WAKTU KEJADIAN -->
        <div class="p-4 rounded-2xl bg-slate-500/5 border-2 border-slate-400/30 space-y-3">
          <div class="flex items-center justify-between border-b border-slate-400/20 pb-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-sky-700">1. Identitas Pelapor, Lokasi & Waktu</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700">Wajib Diisi</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Nama Pelapor / Korban *</label>
              <input type="text" id="rr-pelapor" required placeholder="Contoh: Ns. Rina / Ahmad..." class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
            </div>
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Lokasi Kejadian *</label>
              <input type="text" id="rr-lokasi" required placeholder="Contoh: Ruang IGD, Tangga Lt. 2..." class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
            </div>
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Tanggal Kejadian *</label>
              <input type="date" id="rr-tanggal" value="${today}" required class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
            </div>
          </div>
        </div>

        <!-- BAGIAN 2: AKIBAT / URAIAN KEJADIAN KECELAKAAN KERJA -->
        <div class="p-4 rounded-2xl bg-slate-500/5 border-2 border-slate-400/30 space-y-3">
          <div class="flex items-center justify-between border-b border-slate-400/20 pb-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-rose-700">2. Akibat / Uraian Kejadian Kecelakaan Kerja *</span>
            <span class="text-[10px] font-semibold" style="color: var(--text-muted)">Apa insiden/cedera yang terjadi?</span>
          </div>

          <input type="text" id="rr-judul" required placeholder="Pilih contoh cepat di bawah atau ketik uraian kejadian kecelakaan kerja..." class="form-input w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold" />

          <div class="pt-2 border-t border-dashed border-slate-400/25">
            <span class="text-[10px] font-bold block mb-1.5" style="color: var(--text-muted)">Contoh Kejadian Umum Staf RS (Klik untuk mengisi cepat):</span>
            <div id="rr-example-chips" class="flex flex-wrap gap-1.5">
              ${exampleChipsHtml}
            </div>
          </div>
        </div>

        <!-- BAGIAN 3: PENYEBAB / KRONOLOGI SINGKAT BAHAYA -->
        <div class="p-4 rounded-2xl bg-slate-500/5 border-2 border-slate-400/30 space-y-2.5">
          <div class="flex items-center justify-between border-b border-slate-400/20 pb-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-indigo-700">3. Penyebab / Kronologi Singkat Bahaya *</span>
            <span class="text-[10px] font-semibold" style="color: var(--text-muted)">Bagaimana & mengapa bisa terjadi?</span>
          </div>

          <textarea id="rr-kronologi" rows="2" required placeholder="Jelaskan penyebab kecelakaan, alat/bahan yang terlibat, atau kondisi lokasi saat kejadian..." class="form-input w-full px-3.5 py-2.5 rounded-xl text-xs"></textarea>
        </div>

        <!-- BAGIAN 4: PENILAIAN MATRIKS RISIKO -->
        <div class="p-4 rounded-2xl bg-slate-500/10 border-2 border-slate-400/30 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-400/20 pb-2.5">
            <span class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--text-primary)">4. Penilaian Matriks Risiko (Skor = D × P)</span>
            <div id="rr-live-score-badge" class="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-400 text-slate-950">
              Skor: 8 — SEDANG
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Dampak / Severity (D) [1–5] *</label>
              <select id="rr-dampak" class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold">
                <option value="1">1 — Tidak Signifikan (Tidak ada cedera)</option>
                <option value="2" selected>2 — Minor (Cedera ringan / P3K di tempat)</option>
                <option value="3">3 — Moderat (Perlu perawatan medis / rawat jalan)</option>
                <option value="4">4 — Mayor (Cedera berat / kerusakan alat vital)</option>
                <option value="5">5 — Katastropik (Kematian / ledakan / kebakaran besar)</option>
              </select>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Probability / Kemungkinan (P) [1–5] *</label>
              <select id="rr-prob" class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold">
                <option value="1">1 — Sangat Jarang (> 5 tahun sekali)</option>
                <option value="2">2 — Jarang (2–5 tahun sekali)</option>
                <option value="3">3 — Mungkin (1–2 tahun sekali)</option>
                <option value="4" selected>4 — Sering (Beberapa kali setahun)</option>
                <option value="5">5 — Sangat Sering (Tiap bulan / minggu)</option>
              </select>
            </div>
          </div>

          <div class="pt-2 border-t border-slate-400/20">
            <label class="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer" style="color: var(--text-secondary)">
              <input type="checkbox" id="rr-severe-hazard" class="rounded text-rose-600 focus:ring-rose-500" />
              <span>Tandai jika termasuk bahaya fatal/katastropik (Ledakan, Kebakaran, Sengatan Listrik Tegangan Menengah)</span>
            </label>
          </div>
        </div>

        <!-- BAGIAN 5: PANDUAN MITIGASI & TINDAK LANJUT (RTL) -->
        <div class="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 pb-3">
            <div class="flex items-center gap-2.5">
              <span class="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <i data-lucide="shield-check" class="w-4 h-4"></i>
              </span>
              <div>
                <span class="text-xs font-extrabold uppercase tracking-wide text-amber-700 block">5. Panduan Mitigasi & Tindak Lanjut (RTL) *</span>
                <span id="rr-auto-mitigasi-source" class="text-[11px] font-semibold" style="color: var(--text-secondary)">Terdeteksi Otomatis: Standar Kecelakaan Kerja Staf RS</span>
              </div>
            </div>
            <button type="button" onclick="triggerAutoMitigationSync(true)"
              class="ios-btn text-[11px] font-bold px-3 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition shadow-xs">
              Perbarui Otomatis
            </button>
          </div>

          <div>
            <textarea id="rr-mitigasi" rows="4" required oninput="riskRegisterState.autoMitigationDirty=true"
              class="form-input w-full px-3.5 py-2.5 rounded-xl text-xs leading-relaxed font-semibold"></textarea>
          </div>
        </div>

        <!-- BAGIAN 6: STATUS & PENANGGUNG JAWAB (PIC) -->
        <div class="p-4 rounded-2xl bg-slate-500/5 border-2 border-slate-400/30 space-y-3">
          <div class="border-b border-slate-400/20 pb-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-teal-700">6. Status & Penanggung Jawab Tindak Lanjut</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Status Awal Tindak Lanjut</label>
              <select id="rr-status" class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold">
                <option value="Menunggu Investigasi K3RS">Menunggu Investigasi K3RS</option>
                <option value="Dalam Proses Investigasi">Dalam Proses Investigasi</option>
                <option value="Dalam Proses Mitigasi">Dalam Proses Mitigasi</option>
                <option value="Dalam Pemantauan Berkala">Dalam Pemantauan Berkala</option>
                <option value="Selesai / Terkendali">Selesai / Terkendali</option>
              </select>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-500/5 border border-slate-400/25">
              <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">PIC Unit Tindak Lanjut</label>
              <input type="text" id="rr-pic" value="Tim K3RS & Bagian Umum (MFK)" class="form-input w-full px-3 py-2 rounded-lg text-xs font-semibold" />
            </div>
          </div>
        </div>

        <div class="pt-3 flex items-center justify-end gap-3 border-t" style="border-color: var(--card-divider)">
          <button type="button" onclick="switchRiskRegisterTab('dashboard')" class="ios-btn sec-btn px-4 py-2.5 rounded-xl text-xs font-semibold">Batal</button>
          <button type="submit" id="btn-submit-rr" class="ios-btn px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-amber-600/25">
            <i data-lucide="save" class="w-4 h-4"></i>
            <span>Simpan ke Spreadsheet MFK</span>
          </button>
        </div>
      </form>

      <div class="lg:col-span-4 space-y-5">
        <div class="glass-card no-lift rounded-3xl p-5 space-y-3">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
              <i data-lucide="info" class="w-5 h-5"></i>
            </div>
            <div>
              <h4 class="text-sm font-extrabold" style="color: var(--text-primary)">Panduan Skor & Kriteria</h4>
              <p class="text-[11px]" style="color: var(--text-muted)">Rumus: Skor (S) = Dampak (D) × Probability (P)</p>
            </div>
          </div>

          <div class="space-y-2 text-xs">
            <div class="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25">
              <span class="font-extrabold text-rose-700">EKSTREME (Skor 15–25 / D=5 Fatal):</span>
              <p class="text-[11px] mt-0.5" style="color: var(--text-secondary)">Tindakan darurat segera, isolasi lokasi, lapor Direktur & Komite K3RS/MFK, wajib RCA.</p>
            </div>
            <div class="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/25">
              <span class="font-extrabold text-orange-700">TINGGI (Skor 8–12 / D≥4):</span>
              <p class="text-[11px] mt-0.5" style="color: var(--text-secondary)">Perhatian pimpinan klinis/manajer. Investigasi sederhana maks. 2 minggu & kendalikan segera.</p>
            </div>
            <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25">
              <span class="font-extrabold text-amber-800">SEDANG (Skor 5–9):</span>
              <p class="text-[11px] mt-0.5" style="color: var(--text-secondary)">Kelola lewat prosedur rutin & pemantauan unit. Investigasi sederhana 1–2 minggu.</p>
            </div>
            <div class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
              <span class="font-extrabold text-emerald-700">RENDAH (Skor 1–4):</span>
              <p class="text-[11px] mt-0.5" style="color: var(--text-secondary)">Diselesaikan dengan prosedur rutin & investigasi sederhana maksimal 1 minggu.</p>
            </div>
          </div>
        </div>

        <div class="glass-card no-lift rounded-3xl p-5 space-y-2.5">
          <h4 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--text-accent)">Alur Pelaporan K3RS</h4>
          <ol class="text-xs space-y-2 list-decimal list-inside" style="color: var(--text-secondary)">
            <li>Lakukan pertolongan pertama / evakuasi korban sesuai panduan <b>Mitigasi RTL</b> di samping.</li>
            <li>Amankan area (pasang rambu lantai licin / isolasi listrik / APAR).</li>
            <li>Input kejadian pada formulir ini maksimal <b>1×24 jam</b>.</li>
            <li>Update status investigasi/mitigasi langsung di <b>Dashboard Risk Register</b> agar setiap perubahan waktu tercatat otomatis.</li>
          </ol>
        </div>
      </div>
    </div>
  `;
}

function triggerAutoMitigationSync(forceReset = false) {
  if (forceReset) {
    riskRegisterState.autoMitigationDirty = false;
  }
  if (riskRegisterState.autoMitigationDirty) return;

  const judulEl = document.getElementById('rr-judul');
  const kronologiEl = document.getElementById('rr-kronologi');
  const mitEl = document.getElementById('rr-mitigasi');
  const srcLabel = document.getElementById('rr-auto-mitigasi-source');

  const detected = autoDetectRiskMitigation(
    judulEl ? judulEl.value : '',
    kronologiEl ? kronologiEl.value : ''
  );

  if (mitEl) mitEl.value = detected.mitigasi;
  if (srcLabel) {
    srcLabel.textContent = `Terdeteksi Otomatis: ${detected.matchedLabel}`;
  }
  return detected;
}

function applyRiskExampleChip(exampleText) {
  const judulEl = document.getElementById('rr-judul');
  if (judulEl) {
    judulEl.value = exampleText;
  }
  triggerAutoMitigationSync(true);
}

function bindRiskFormEvents() {
  const judulEl = document.getElementById('rr-judul');
  const kronologiEl = document.getElementById('rr-kronologi');
  const dampakSelect = document.getElementById('rr-dampak');
  const probSelect = document.getElementById('rr-prob');
  const severeCheck = document.getElementById('rr-severe-hazard');
  const formEl = document.getElementById('form-risk-register');

  // Inisialisasi mitigasi awal
  triggerAutoMitigationSync(true);

  // Dengarkan perubahan pada Akibat (judul) dan Penyebab (kronologi)
  [judulEl, kronologiEl].forEach(el => {
    if (el) {
      el.addEventListener('input', () => triggerAutoMitigationSync(false));
    }
  });

  const updateLiveScore = () => {
    const res = evaluateRiskCriteria(dampakSelect.value, probSelect.value, severeCheck.checked);
    const badge = document.getElementById('rr-live-score-badge');
    if (badge) {
      badge.className = `px-3 py-1 rounded-full text-xs font-extrabold border ${res.badgeClass}`;
      badge.textContent = `Skor: ${res.skor} — ${res.kriteria}`;
    }
  };

  [dampakSelect, probSelect, severeCheck].forEach(el => {
    if (el) el.addEventListener('change', updateLiveScore);
  });
  updateLiveScore();

  if (formEl) {
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (riskRegisterState.isSubmitting) return;

      const btn = document.getElementById('btn-submit-rr');
      riskRegisterState.isSubmitting = true;
      if (btn) btn.innerHTML = '<span>Menyimpan...</span>';

      const judulVal = document.getElementById('rr-judul').value.trim();
      const kronologiVal = document.getElementById('rr-kronologi').value.trim();
      const detected = autoDetectRiskMitigation(judulVal, kronologiVal);
      const katObj = RISK_CATEGORIES_REF.find(c => c.no === detected.katNo) || RISK_CATEGORIES_REF[2];
      const evalRes = evaluateRiskCriteria(dampakSelect.value, probSelect.value, severeCheck.checked);
      const nowWib = getCurrentWibTimestamp();
      const pelaporVal = document.getElementById('rr-pelapor').value.trim();
      const lokasiVal = document.getElementById('rr-lokasi').value.trim();
      const initStatus = document.getElementById('rr-status').value;

      const newRecord = normalizeRiskRecord({
        id: 'RR-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-4),
        timestamp: nowWib,
        createdAt: nowWib,
        updatedAt: nowWib,
        closedAt: initStatus === 'Selesai / Terkendali' ? nowWib : '',
        tanggal: formatRiskDateOnly(document.getElementById('rr-tanggal').value),
        jenisLaporan: 'Kejadian Kecelakaan Kerja (K3)',
        unitPelapor: lokasiVal,
        namaPelapor: pelaporVal,
        kategoriFull: `${katObj.no}. ${katObj.name}`,
        lokasi: lokasiVal,
        judulRisiko: judulVal,
        kronologi: kronologiVal,
        dampak: Number(dampakSelect.value),
        probabilitas: Number(probSelect.value),
        skor: evalRes.skor,
        kriteria: evalRes.kriteria,
        rekomendasi: '-',
        mitigasi: document.getElementById('rr-mitigasi').value.trim(),
        statusTindakLanjut: initStatus,
        picUnit: document.getElementById('rr-pic').value.trim(),
        historyLog: [
          {
            waktu: nowWib,
            status: initStatus,
            catatan: `Laporan kecelakaan kerja di ${lokasiVal} dicatat oleh ${pelaporVal}`,
            petugas: pelaporVal
          }
        ]
      });

      try {
        const apiUrl = getRiskRegisterApiUrl();
        if (apiUrl) {
          await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'add', data: newRecord })
          });
        }
        riskRegisterState.records.unshift(newRecord);
        localStorage.setItem(RISK_REGISTER_CACHE_KEY, JSON.stringify(riskRegisterState.records));
        riskRegisterState.selectedDetailId = newRecord.id;

        if (typeof showToast === 'function') {
          showToast(`Kejadian K3 (${evalRes.kriteria}) tersimpan pada ${nowWib}!`, 'teal');
        }
        switchRiskRegisterTab('dashboard');
      } catch (err) {
        alert('Gagal mengirim data ke Spreadsheet: ' + err.message);
      } finally {
        riskRegisterState.isSubmitting = false;
      }
    });
  }
}

// ============================================================================
// FILTER & HELPER EXPORT
// ============================================================================
function getFilteredRiskRecords() {
  return riskRegisterState.records.filter(r => {
    const matchBulan = riskRegisterState.filterBulan === 'ALL' || extractRiskYearMonth(r.tanggal) === riskRegisterState.filterBulan;
    const matchKrit = riskRegisterState.filterKriteria === 'ALL' || r.kriteria === riskRegisterState.filterKriteria;
    const matchKat = riskRegisterState.filterKategori === 'ALL' || (r.kategoriFull || '').startsWith(`${riskRegisterState.filterKategori}.`);
    const matchJenis = riskRegisterState.filterJenis === 'ALL' || (r.jenisLaporan || '').toLowerCase().includes(riskRegisterState.filterJenis.toLowerCase());
    const q = riskRegisterState.searchQuery.toLowerCase();
    const matchQ = !q ||
      (r.judulRisiko || '').toLowerCase().includes(q) ||
      (r.unitPelapor || '').toLowerCase().includes(q) ||
      (r.namaPelapor || '').toLowerCase().includes(q) ||
      (r.kategoriFull || '').toLowerCase().includes(q) ||
      (r.lokasi || '').toLowerCase().includes(q);
    return matchBulan && matchKrit && matchKat && matchJenis && matchQ;
  });
}

// ============================================================================
// DASHBOARD RISK REGISTER + PANEL KETERANGAN DETAIL & TIMELINE HISTORIS
// ============================================================================
function renderRiskRegisterDashboardHtml() {
  const records = riskRegisterState.records;

  const currentYm = new Date().toISOString().slice(0, 7);
  const monthSet = new Set([currentYm]);
  records.forEach(r => {
    const ym = extractRiskYearMonth(r.tanggal);
    if (ym) monthSet.add(ym);
  });
  const availableMonths = Array.from(monthSet).sort().reverse();

  const monthFilterOptions = availableMonths.map(ym =>
    `<option value="${ym}" ${riskRegisterState.filterBulan === ym ? 'selected' : ''}>${formatRiskMonthLabel(ym)}</option>`
  ).join('');

  const monthScopedRecords = riskRegisterState.filterBulan === 'ALL'
    ? records
    : records.filter(r => extractRiskYearMonth(r.tanggal) === riskRegisterState.filterBulan);

  const countTotal = monthScopedRecords.length;
  const countEkstreme = monthScopedRecords.filter(r => r.kriteria === 'EKSTREME').length;
  const countTinggi = monthScopedRecords.filter(r => r.kriteria === 'TINGGI').length;
  const countSedang = monthScopedRecords.filter(r => r.kriteria === 'SEDANG').length;
  const countRendah = monthScopedRecords.filter(r => r.kriteria === 'RENDAH').length;
  const countKecelakaan = monthScopedRecords.filter(r => (r.jenisLaporan || '').includes('Kecelakaan')).length;

  const filtered = getFilteredRiskRecords();
  const activeDetail = filtered.find(r => r.id === riskRegisterState.selectedDetailId) || filtered[0] || null;

  const katFilterOptions = RISK_CATEGORIES_REF.map(c =>
    `<option value="${c.no}" ${String(riskRegisterState.filterKategori) === String(c.no) ? 'selected' : ''}>${c.no}. ${c.name}</option>`
  ).join('');

  const periodeLabel = riskRegisterState.filterBulan === 'ALL'
    ? 'Semua Periode'
    : formatRiskMonthLabel(riskRegisterState.filterBulan);

  const isAllAct     = riskRegisterState.filterKriteria === 'ALL' && riskRegisterState.filterJenis === 'ALL';
  const isK3Act      = riskRegisterState.filterJenis === 'Kecelakaan';
  const isEkstremAct = riskRegisterState.filterKriteria === 'EKSTREME';
  const isTinggiAct  = riskRegisterState.filterKriteria === 'TINGGI';
  const isSedangAct  = riskRegisterState.filterKriteria === 'SEDANG';
  const isRendahAct  = riskRegisterState.filterKriteria === 'RENDAH';

  const rowsHtml = filtered.length ? filtered.map((r, idx) => {
    const evalStyle = evaluateRiskCriteria(r.dampak, r.probabilitas, r.kriteria === 'EKSTREME');
    const isSelected = activeDetail && activeDetail.id === r.id;
    const isClosed = r.statusTindakLanjut === 'Selesai / Terkendali';
    const timeMeta = isClosed && r.closedAt
      ? `Selesai: ${r.closedAt}`
      : `Update: ${r.updatedAt || r.createdAt}`;

    return `
      <tr onclick="selectRiskDetail('${r.id}')"
        class="cursor-pointer transition ${isSelected ? 'bg-teal-500/10' : 'hover:bg-slate-500/5'}">
        <td class="px-2.5 py-3 text-xs font-bold text-center" style="color: var(--text-muted)">${idx + 1}</td>
        <td class="px-2.5 py-3 text-xs whitespace-nowrap">
          <div class="font-bold" style="color: var(--text-primary)">${r.tanggal}</div>
          <div class="text-[11px] font-bold text-amber-600">${r.namaPelapor || '-'}</div>
          <div class="text-[10px] font-semibold" style="color: var(--text-secondary)">Lokasi: ${r.lokasi || r.unitPelapor || '-'}</div>
        </td>
        <td class="px-2.5 py-3 text-xs min-w-[180px]">
          <span class="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-500/10 mb-1" style="color: var(--text-secondary)">
            ${r.kategoriFull}
          </span>
          <div class="font-bold leading-snug" style="color: var(--text-primary)">${r.judulRisiko}</div>
          <div class="text-[11px] mt-0.5 line-clamp-1" style="color: var(--text-muted)">Penyebab: ${r.kronologi || '-'}</div>
        </td>
        <td class="px-2.5 py-3 text-xs text-center font-extrabold whitespace-nowrap" style="color: var(--text-primary)">
          ${r.dampak} × ${r.probabilitas} = <span class="text-sm">${r.skor}</span>
        </td>
        <td class="px-2.5 py-3 text-center whitespace-nowrap">
          <span class="text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${evalStyle.badgeClass}">
            ${r.kriteria}
          </span>
        </td>
        <td class="px-2.5 py-3 text-xs min-w-[165px]" onclick="event.stopPropagation()">
          <select onchange="updateRiskStatus('${r.id}', this.value)"
            class="form-input px-2 py-1 rounded-lg text-[11px] font-semibold w-full">
            <option value="Menunggu Investigasi K3RS" ${r.statusTindakLanjut === 'Menunggu Investigasi K3RS' ? 'selected' : ''}>Menunggu Investigasi K3RS</option>
            <option value="Dalam Proses Investigasi" ${r.statusTindakLanjut === 'Dalam Proses Investigasi' ? 'selected' : ''}>Dalam Proses Investigasi</option>
            <option value="Dalam Proses Mitigasi" ${r.statusTindakLanjut === 'Dalam Proses Mitigasi' ? 'selected' : ''}>Dalam Proses Mitigasi</option>
            <option value="Dalam Pemantauan Berkala" ${r.statusTindakLanjut === 'Dalam Pemantauan Berkala' ? 'selected' : ''}>Dalam Pemantauan Berkala</option>
            <option value="Selesai / Terkendali" ${r.statusTindakLanjut === 'Selesai / Terkendali' ? 'selected' : ''}>Selesai / Terkendali</option>
          </select>
          <div class="text-[10px] mt-1 leading-tight ${isClosed ? 'text-emerald-600 font-bold' : ''}" style="${!isClosed ? 'color: var(--text-muted)' : ''}">
            ${timeMeta} • ${(r.historyLog || []).length} log
          </div>
        </td>
        <td class="px-2.5 py-3 text-center whitespace-nowrap" onclick="event.stopPropagation()">
          <div class="inline-flex items-center gap-1">
            <button type="button" onclick="selectRiskDetail('${r.id}')" title="Lihat Detail & Riwayat Waktu"
              class="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 hover:bg-sky-500/25">
              <i data-lucide="eye" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" onclick="promptDeleteRiskRegister('${r.id}')" title="Hapus Data (Password MFK)"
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
        ${riskRegisterState.isLoading
          ? 'Memuat data dari Google Sheets...'
          : (records.length > 0
              ? `Tidak ada data Risk Register untuk filter <b>${periodeLabel}</b>. Ubah pilihan bulan atau klik <b>Form Input Kecelakaan Kerja (K3)</b>.`
              : 'Belum ada data di tab Laporan K3 Risk. Klik <b>Form Input Kecelakaan Kerja (K3)</b> untuk mulai mengisi.')}
      </td>
    </tr>
  `;

  let detailPanelHtml = '';
  if (activeDetail) {
    const dEval = evaluateRiskCriteria(activeDetail.dampak, activeDetail.probabilitas, activeDetail.kriteria === 'EKSTREME');
    const historyItems = (activeDetail.historyLog || []).slice().reverse().map((h, i) => `
      <div class="relative pl-4 pb-3 border-l-2 ${i === 0 ? 'border-teal-500' : 'border-slate-400/40'} last:pb-0">
        <span class="absolute -left-[5px] top-1 w-2 h-2 rounded-full ${i === 0 ? 'bg-teal-500' : 'bg-slate-400'}"></span>
        <div class="flex flex-wrap items-center justify-between gap-1">
          <span class="text-[11px] font-extrabold" style="color: var(--text-primary)">${h.status}</span>
          <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-500/15" style="color: var(--text-secondary)">${h.waktu}</span>
        </div>
        ${h.catatan ? `<p class="text-[11px] mt-0.5 leading-snug" style="color: var(--text-secondary)">${h.catatan}</p>` : ''}
        <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Oleh: ${h.petugas || 'Tim K3RS / MFK'}</p>
      </div>
    `).join('');

    detailPanelHtml = `
      <div class="glass-card no-lift rounded-3xl p-5 space-y-4 border-2 border-teal-500/30">
        <div class="flex items-start justify-between gap-3 border-b pb-3" style="border-color: var(--card-divider)">
          <div>
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-600">Keterangan Detail & Audit Trail MFK</span>
            <h4 class="text-sm font-extrabold mt-0.5 leading-snug" style="color: var(--text-primary)">${activeDetail.judulRisiko}</h4>
            <p class="text-[11px] mt-0.5" style="color: var(--text-muted)">ID: <b>${activeDetail.id}</b> • ${activeDetail.jenisLaporan}</p>
          </div>
          <span class="text-[11px] font-extrabold px-3 py-1 rounded-full border shrink-0 ${dEval.badgeClass}">
            ${activeDetail.kriteria} (Skor ${activeDetail.skor})
          </span>
        </div>

        <div class="grid grid-cols-3 gap-2 text-[11px]">
          <div class="p-2.5 rounded-xl bg-slate-500/10">
            <span class="text-[10px] block mb-0.5" style="color: var(--text-muted)">Waktu Lapor</span>
            <span class="font-bold font-mono leading-tight block" style="color: var(--text-primary)">${activeDetail.createdAt}</span>
          </div>
          <div class="p-2.5 rounded-xl bg-slate-500/10">
            <span class="text-[10px] block mb-0.5" style="color: var(--text-muted)">Update Terakhir</span>
            <span class="font-bold font-mono leading-tight block" style="color: var(--text-primary)">${activeDetail.updatedAt}</span>
          </div>
          <div class="p-2.5 rounded-xl ${activeDetail.closedAt ? 'bg-emerald-500/15 border border-emerald-500/30' : 'bg-slate-500/10'}">
            <span class="text-[10px] block mb-0.5" style="color: var(--text-muted)">Waktu Selesai</span>
            <span class="font-bold font-mono leading-tight block ${activeDetail.closedAt ? 'text-emerald-600' : ''}" style="${!activeDetail.closedAt ? 'color: var(--text-primary)' : ''}">
              ${activeDetail.closedAt || 'Belum Selesai'}
            </span>
          </div>
        </div>

        <div class="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 space-y-2.5">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-sky-600 block">
            Update Progres / Tutup Laporan (Tercatat Otomatis)
          </span>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select id="rr-detail-status" class="form-input px-2.5 py-2 rounded-xl text-xs font-semibold">
              <option value="Menunggu Investigasi K3RS" ${activeDetail.statusTindakLanjut === 'Menunggu Investigasi K3RS' ? 'selected' : ''}>Menunggu Investigasi K3RS</option>
              <option value="Dalam Proses Investigasi" ${activeDetail.statusTindakLanjut === 'Dalam Proses Investigasi' ? 'selected' : ''}>Dalam Proses Investigasi</option>
              <option value="Dalam Proses Mitigasi" ${activeDetail.statusTindakLanjut === 'Dalam Proses Mitigasi' ? 'selected' : ''}>Dalam Proses Mitigasi</option>
              <option value="Dalam Pemantauan Berkala" ${activeDetail.statusTindakLanjut === 'Dalam Pemantauan Berkala' ? 'selected' : ''}>Dalam Pemantauan Berkala</option>
              <option value="Selesai / Terkendali" ${activeDetail.statusTindakLanjut === 'Selesai / Terkendali' ? 'selected' : ''}>Selesai / Terkendali</option>
            </select>
            <input type="text" id="rr-detail-petugas" placeholder="Nama petugas update (opsional)"
              class="form-input px-2.5 py-2 rounded-xl text-xs" />
          </div>
          <textarea id="rr-detail-note" rows="2"
            placeholder="Catatan hasil investigasi, tindakan mitigasi yang sudah dilakukan, atau alasan selesai..."
            class="form-input w-full px-3 py-2 rounded-xl text-xs"></textarea>
          <button type="button" onclick="submitRiskProgressUpdate('${activeDetail.id}')"
            class="ios-btn w-full py-2 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/20">
            <i data-lucide="clock" class="w-3.5 h-3.5"></i>
            <span>Simpan Update Progres & Rekam Timestamp</span>
          </button>
        </div>

        <div class="p-3 rounded-2xl bg-slate-500/10 space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color: var(--text-accent)">
              Riwayat Waktu Tindak Lanjut (${(activeDetail.historyLog || []).length} Tahap)
            </span>
          </div>
          <div class="max-h-48 overflow-y-auto pr-1 space-y-1">
            ${historyItems}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5 text-xs">
          <div class="p-2.5 rounded-xl bg-slate-500/10">
            <span class="text-[10px] block" style="color: var(--text-muted)">Pelapor / Korban</span>
            <span class="font-bold" style="color: var(--text-primary)">${activeDetail.namaPelapor || '-'}</span>
          </div>
          <div class="p-2.5 rounded-xl bg-slate-500/10">
            <span class="text-[10px] block" style="color: var(--text-muted)">Lokasi & Tanggal</span>
            <span class="font-bold" style="color: var(--text-primary)">${activeDetail.lokasi || activeDetail.unitPelapor || '-'} • ${activeDetail.tanggal}</span>
          </div>
        </div>

        ${activeDetail.kronologi && activeDetail.kronologi !== '-' ? `
          <div class="p-3 rounded-2xl bg-slate-500/10 text-xs">
            <span class="text-[10px] font-extrabold uppercase tracking-wider block mb-1" style="color: var(--text-accent)">Penyebab / Kronologi Bahaya</span>
            <p class="leading-relaxed" style="color: var(--text-secondary)">${activeDetail.kronologi}</p>
          </div>
        ` : ''}

        <div class="p-3.5 rounded-2xl bg-amber-500/15 border-2 border-amber-500/40 text-xs">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block mb-1">Mitigasi & Tindak Lanjut (RTL)</span>
          <pre class="whitespace-pre-wrap font-sans leading-relaxed font-medium" style="color: var(--text-primary)">${activeDetail.mitigasi}</pre>
        </div>

        <div class="p-3 rounded-2xl bg-slate-900 text-white text-xs space-y-1">
          <span class="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">Standar Waktu Investigasi & Keputusan Manajemen</span>
          <p class="text-[11px] text-slate-200 leading-relaxed">${dEval.actionGuide}</p>
        </div>
      </div>
    `;
  } else {
    detailPanelHtml = `
      <div class="glass-card no-lift rounded-3xl p-6 text-center space-y-2">
        <p class="text-xs font-bold" style="color: var(--text-primary)">Keterangan Detail Belum Tersedia</p>
        <p class="text-[11px]" style="color: var(--text-muted)">Tambahkan laporan kejadian kecelakaan kerja pertama untuk melihat rincian mitigasi RTL dan riwayat waktu tindak lanjut di panel ini.</p>
      </div>
    `;
  }

  return `
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-6">
      <button type="button" onclick="toggleRiskKpiFilter('ALL', 'ALL')" class="ios-btn glass-card text-left rounded-2xl p-4 transition-all cursor-pointer ${isAllAct ? 'ring-2 ring-teal-600 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-bold" style="color: var(--text-muted)">Total Register</p>
          ${isAllAct ? '<span class="w-2.5 h-2.5 rounded-full bg-teal-600 ring-4 ring-teal-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1" style="color: var(--text-primary)">${countTotal}</p>
        <p class="text-[10px] text-teal-600 font-semibold mt-0.5">${periodeLabel}</p>
      </button>
      <button type="button" onclick="toggleRiskKpiFilter('JENIS', 'Kecelakaan')" class="ios-btn glass-card text-left rounded-2xl p-4 transition-all cursor-pointer ${isK3Act ? 'ring-2 ring-rose-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-bold" style="color: var(--text-muted)">Insiden Kecelakaan K3</p>
          ${isK3Act ? '<span class="w-2.5 h-2.5 rounded-full bg-rose-500 ring-4 ring-rose-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-rose-600">${countKecelakaan}</p>
        <p class="text-[10px] font-semibold mt-0.5" style="color: var(--text-muted)">Laporan Kejadian</p>
      </button>
      <button type="button" onclick="toggleRiskKpiFilter('KRITERIA', 'EKSTREME')" class="ios-btn glass-card text-left rounded-2xl p-4 border-l-4 border-l-rose-600 transition-all cursor-pointer ${isEkstremAct ? 'ring-2 ring-rose-600 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-bold text-rose-600">EKSTREME</p>
          ${isEkstremAct ? '<span class="w-2.5 h-2.5 rounded-full bg-rose-600 ring-4 ring-rose-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-rose-600">${countEkstreme}</p>
        <p class="text-[10px] font-semibold mt-0.5" style="color: var(--text-muted)">Wajib RCA / Segera</p>
      </button>
      <button type="button" onclick="toggleRiskKpiFilter('KRITERIA', 'TINGGI')" class="ios-btn glass-card text-left rounded-2xl p-4 border-l-4 border-l-orange-500 transition-all cursor-pointer ${isTinggiAct ? 'ring-2 ring-orange-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-bold text-orange-600">TINGGI</p>
          ${isTinggiAct ? '<span class="w-2.5 h-2.5 rounded-full bg-orange-500 ring-4 ring-orange-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-orange-600">${countTinggi}</p>
        <p class="text-[10px] font-semibold mt-0.5" style="color: var(--text-muted)">Investigasi ≤ 2 Mgg</p>
      </button>
      <button type="button" onclick="toggleRiskKpiFilter('KRITERIA', 'SEDANG')" class="ios-btn glass-card text-left rounded-2xl p-4 border-l-4 border-l-amber-400 transition-all cursor-pointer ${isSedangAct ? 'ring-2 ring-amber-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-bold text-amber-700">SEDANG</p>
          ${isSedangAct ? '<span class="w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-amber-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-amber-600">${countSedang}</p>
        <p class="text-[10px] font-semibold mt-0.5" style="color: var(--text-muted)">Pemantauan Unit</p>
      </button>
      <button type="button" onclick="toggleRiskKpiFilter('KRITERIA', 'RENDAH')" class="ios-btn glass-card text-left rounded-2xl p-4 border-l-4 border-l-emerald-500 transition-all cursor-pointer ${isRendahAct ? 'ring-2 ring-emerald-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-bold text-emerald-600">RENDAH</p>
          ${isRendahAct ? '<span class="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-emerald-600">${countRendah}</p>
        <p class="text-[10px] font-semibold mt-0.5" style="color: var(--text-muted)">Investigasi ≤ 1 Mgg</p>
      </button>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6 items-start">
      <div class="xl:col-span-2 glass-card no-lift rounded-3xl p-5">  
        <div>
          <div class="flex flex-wrap items-center gap-2.5 mb-4">
            <input id="rr-search-input" type="text" value="${riskRegisterState.searchQuery}"
              oninput="handleRiskSearchInput(this.value)"
              placeholder="Cari kejadian, pelapor, lokasi, atau penyebab..."
              class="form-input flex-1 min-w-[160px] px-3.5 py-2 rounded-xl text-xs" />

            <select onchange="const y=window.scrollY; riskRegisterState.filterBulan = this.value; renderRiskRegisterWorkspace(); window.scrollTo({top:y,behavior:'instant'});"
              title="Filter berdasarkan Bulan Kejadian"
              class="form-input px-3 py-2 rounded-xl text-xs font-semibold">
              <option value="ALL" ${riskRegisterState.filterBulan === 'ALL' ? 'selected' : ''}>Semua Bulan</option>
              ${monthFilterOptions}
            </select>

            <select onchange="const y=window.scrollY; riskRegisterState.filterKategori = this.value; renderRiskRegisterWorkspace(); window.scrollTo({top:y,behavior:'instant'});"
              class="form-input px-3 py-2 rounded-xl text-xs font-semibold max-w-[190px]">
              <option value="ALL">Semua Kategori (1–25)</option>
              ${katFilterOptions}
            </select>

            <select onchange="const y=window.scrollY; riskRegisterState.filterKriteria = this.value; renderRiskRegisterWorkspace(); window.scrollTo({top:y,behavior:'instant'});"
              class="form-input px-3 py-2 rounded-xl text-xs font-semibold">
              <option value="ALL" ${riskRegisterState.filterKriteria === 'ALL' ? 'selected' : ''}>Semua Kriteria</option>
              <option value="EKSTREME" ${riskRegisterState.filterKriteria === 'EKSTREME' ? 'selected' : ''}>EKSTREME</option>
              <option value="TINGGI" ${riskRegisterState.filterKriteria === 'TINGGI' ? 'selected' : ''}>TINGGI</option>
              <option value="SEDANG" ${riskRegisterState.filterKriteria === 'SEDANG' ? 'selected' : ''}>SEDANG</option>
              <option value="RENDAH" ${riskRegisterState.filterKriteria === 'RENDAH' ? 'selected' : ''}>RENDAH</option>
            </select>
          </div>

          <div class="overflow-x-auto overflow-y-auto max-h-[540px] rounded-2xl border" style="border-color: var(--table-border)">
            <table class="spreadsheet-table text-left w-full">
              <thead class="sticky top-0 z-10 backdrop-blur-md bg-slate-100/95 text-[11px] font-extrabold uppercase" style="color: var(--text-secondary)">
                <tr>
                  <th class="px-2.5 py-2.5 text-center w-9">No</th>
                  <th class="px-2.5 py-2.5">Tanggal / Pelapor / Lokasi</th>
                  <th class="px-2.5 py-2.5">Kategori & Uraian Kecelakaan</th>
                  <th class="px-2.5 py-2.5 text-center">Skor</th>
                  <th class="px-2.5 py-2.5 text-center">Kriteria</th>
                  <th class="px-2.5 py-2.5">Status & Waktu</th>
                  <th class="px-2.5 py-2.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y" style="border-color: var(--table-border)">
                ${rowsHtml}
              </tbody>
            </table>
          </div>
        </div>

        <p class="text-[11px] mt-3" style="color: var(--text-muted)">
          • Klik baris tabel atau ikon mata untuk membaca <b>Keterangan Detail, Mitigasi RTL & Riwayat Waktu Tindak Lanjut</b>. Penghapusan baris membutuhkan password admin MFK.
        </p>
      </div>

      <div>
        ${detailPanelHtml}
      </div>
    </div>

    <div class="glass-card no-lift rounded-3xl p-5">
      <div class="flex items-center gap-2 mb-3">
        <i data-lucide="book-open" class="w-4 h-4 text-teal-600"></i>
        <h4 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--text-primary)">
          Keterangan & Informasi Referensi Dashboard Risk Register (MFK / K3RS)
        </h4>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs" style="color: var(--text-secondary)">
        <div class="p-3.5 rounded-2xl bg-slate-500/10 space-y-1">
          <p class="font-extrabold" style="color: var(--text-primary)">1. Parameter Penilaian (D × P)</p>
          <p class="text-[11px] leading-relaxed">
            <b>Dampak (D)</b>: Tingkat keparahan akibat risiko (1 = Tidak Signifikan s/d 5 = Katastropik).<br>
            <b>Probability (P)</b>: Frekuensi kemungkinan kejadian (1 = Sangat Jarang s/d 5 = Sangat Sering).<br>
            <b>Skor (S)</b>: Hasil perkalian <code>D × P</code> yang menentukan level tindakan.
          </p>
        </div>
        <div class="p-3.5 rounded-2xl bg-slate-500/10 space-y-1">
          <p class="font-extrabold" style="color: var(--text-primary)">2. Auto-Deteksi Mitigasi RTL</p>
          <p class="text-[11px] leading-relaxed">
            Sistem membaca otomatis kombinasi <b>Akibat (Uraian Kecelakaan)</b> dan <b>Penyebab (Kronologi Bahaya)</b> untuk menampilkan tindakan mitigasi RTL standar K3RS.
          </p>
        </div>
        <div class="p-3.5 rounded-2xl bg-slate-500/10 space-y-1">
          <p class="font-extrabold" style="color: var(--text-primary)">3. Audit Trail & SLA Penyelesaian</p>
          <p class="text-[11px] leading-relaxed">
            Setiap perubahan tahap (Investigasi → Mitigasi → Pemantauan → Selesai) otomatis merekam <b>timestamp</b> dan catatan petugas tanpa membuat laporan ganda.
          </p>
        </div>
      </div>
    </div>
  `;
}

function selectRiskDetail(id) {
  const prevScrollY = window.scrollY;
  riskRegisterState.selectedDetailId = id;
  renderRiskRegisterWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });
}

function submitRiskProgressUpdate(id) {
  const statusEl = document.getElementById('rr-detail-status');
  const noteEl = document.getElementById('rr-detail-note');
  const petugasEl = document.getElementById('rr-detail-petugas');
  if (!statusEl) return;

  const newStatus = statusEl.value;
  const catatan = noteEl ? noteEl.value.trim() : '';
  const petugas = petugasEl ? petugasEl.value.trim() : '';

  updateRiskStatus(id, newStatus, catatan, petugas);
}

async function updateRiskStatus(id, newStatus, catatan = '', petugas = '') {
  const prevScrollY = window.scrollY;
  const item = riskRegisterState.records.find(r => r.id === id);
  if (!item) return;

  const nowWib = getCurrentWibTimestamp();
  const actor = petugas || item.picUnit || 'Tim K3RS & MFK';
  const logCatatan = catatan || `Status diperbarui menjadi "${newStatus}"`;

  item.statusTindakLanjut = newStatus;
  item.updatedAt = nowWib;
  if (newStatus === 'Selesai / Terkendali') {
    item.closedAt = nowWib;
  } else {
    item.closedAt = '';
  }

  if (!Array.isArray(item.historyLog)) item.historyLog = [];
  item.historyLog.push({
    waktu: nowWib,
    status: newStatus,
    catatan: logCatatan,
    petugas: actor
  });

  riskRegisterState.selectedDetailId = id;
  localStorage.setItem(RISK_REGISTER_CACHE_KEY, JSON.stringify(riskRegisterState.records));
  renderRiskRegisterWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });

  const apiUrl = getRiskRegisterApiUrl();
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
    showToast(`Progres ${item.id} (${newStatus}) tercatat pada ${nowWib}`, 'teal');
  }
}

function closeRiskDeleteModal() {
  const modalEl = document.getElementById('rr-delete-confirm-modal');
  if (modalEl) modalEl.remove();
}

function promptDeleteRiskRegister(id) {
  const item = riskRegisterState.records.find(r => r.id === id);
  if (!item) return;

  closeRiskDeleteModal();

  const overlay = document.createElement('div');
  overlay.id = 'rr-delete-confirm-modal';
  overlay.className = 'fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in';
  overlay.innerHTML = `
    <div onclick="event.stopPropagation()"
      class="glass-card no-lift w-full max-w-md rounded-3xl p-6 shadow-2xl border border-rose-500/30 space-y-4">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-rose-500/15 text-rose-600 flex items-center justify-center shrink-0">
            <i data-lucide="shield-alert" class="w-5 h-5"></i>
          </div>
          <div>
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">Konfirmasi Penghapusan Data</span>
            <h4 class="text-sm font-extrabold" style="color: var(--text-primary)">Hapus Data Risk Register?</h4>
          </div>
        </div>
        <button type="button" onclick="closeRiskDeleteModal()"
          class="p-1.5 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 transition" style="color: var(--text-secondary)">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>

      <div class="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs space-y-1">
        <p class="font-bold" style="color: var(--text-primary)">"${item.judulRisiko}"</p>
        <p class="text-[11px]" style="color: var(--text-secondary)">ID: <b>${item.id}</b> • Pelapor: ${item.namaPelapor || '-'} (${item.lokasi || item.unitPelapor || '-'})</p>
      </div>

      <form id="rr-delete-modal-form" class="space-y-3">
        <div>
          <label for="rr-delete-pw-input" class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">
            Masukkan Password Admin MFK *
          </label>
          <div class="relative">
            <input type="password" id="rr-delete-pw-input" required autocomplete="off"
              placeholder="Ketik password admin MFK..."
              class="form-input w-full pl-3.5 pr-10 py-2.5 rounded-2xl text-xs font-semibold" />
            <button type="button" onclick="const inp=document.getElementById('rr-delete-pw-input'); inp.type = inp.type==='password' ? 'text' : 'password';"
              title="Tampilkan / Sembunyikan Password"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg opacity-70 hover:opacity-100" style="color: var(--text-secondary)">
              <i data-lucide="eye" class="w-4 h-4"></i>
            </button>
          </div>
          <p id="rr-delete-pw-error" class="hidden text-[11px] font-bold text-rose-600 mt-1.5">
            Password Admin MFK salah! Silakan periksa kembali.
          </p>
        </div>

        <div class="pt-2 flex items-center justify-end gap-2 border-t" style="border-color: var(--card-divider)">
          <button type="button" onclick="closeRiskDeleteModal()"
            class="ios-btn sec-btn px-4 py-2 rounded-2xl text-xs font-semibold">
            Batal
          </button>
          <button type="submit"
            class="ios-btn px-4 py-2 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-rose-600/25">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            <span>Hapus Permanen</span>
          </button>
        </div>
      </form>
    </div>
  `;

  overlay.addEventListener('click', closeRiskDeleteModal);
  document.body.appendChild(overlay);
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ root: overlay });
  }

  const pwInput = document.getElementById('rr-delete-pw-input');
  const errText = document.getElementById('rr-delete-pw-error');
  const formEl = document.getElementById('rr-delete-modal-form');

  if (pwInput) {
    setTimeout(() => pwInput.focus(), 50);
    pwInput.addEventListener('input', () => {
      if (errText) errText.classList.add('hidden');
      pwInput.classList.remove('border-rose-500');
    });
  }

  const onEsc = (ev) => {
    if (ev.key === 'Escape') {
      closeRiskDeleteModal();
      document.removeEventListener('keydown', onEsc);
    }
  };
  document.addEventListener('keydown', onEsc);

  if (formEl) {
    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const enteredPw = (pwInput ? pwInput.value : '').trim();

      if (enteredPw !== RISK_REGISTER_DELETE_PW) {
        if (errText) errText.classList.remove('hidden');
        if (pwInput) {
          pwInput.classList.add('border-rose-500');
          pwInput.focus();
          pwInput.select();
        }
        return;
      }

      document.removeEventListener('keydown', onEsc);
      closeRiskDeleteModal();

      const prevScrollY = window.scrollY;
      riskRegisterState.records = riskRegisterState.records.filter(r => r.id !== id);
      if (riskRegisterState.selectedDetailId === id) riskRegisterState.selectedDetailId = null;
      localStorage.setItem(RISK_REGISTER_CACHE_KEY, JSON.stringify(riskRegisterState.records));
      renderRiskRegisterWorkspace();
      window.scrollTo({ top: prevScrollY, behavior: 'instant' });

      const apiUrl = getRiskRegisterApiUrl();
      if (apiUrl) {
        fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'delete', id, password: enteredPw })
        }).catch(() => {});
      }

      if (typeof showToast === 'function') {
        showToast(`Data Risk Register (${item.id}) dihapus dari Spreadsheet.`, 'teal');
      }
    });
  }
}

function exportRiskRegisterExcel() {
  if (typeof XLSX === 'undefined') {
    alert('Library SheetJS (XLSX) belum siap.');
    return;
  }
  const sourceRecords = getFilteredRiskRecords();
  const rows = sourceRecords.map((r, i) => {
    const riwayatStr = (r.historyLog || [])
      .map(h => `[${h.waktu}] ${h.status}${h.catatan ? ' - ' + h.catatan : ''} (${h.petugas || '-'})`)
      .join('\n');

    return {
      'No': i + 1,
      'ID Register': r.id,
      'Waktu Lapor (Timestamp)': r.createdAt || r.timestamp || '-',
      'Tanggal Kejadian': r.tanggal,
      'Jenis Pencatatan': r.jenisLaporan,
      'Unit Pelapor': r.unitPelapor,
      'Nama Pelapor Korban': r.namaPelapor,
      'Kategori Risiko': r.kategoriFull,
      'Lokasi Spesifik': r.lokasi,
      'Uraian Kejadian Risiko': r.judulRisiko,
      'Kronologi Singkat': r.kronologi || '-',
      'Dampak (D)': r.dampak,
      'Probability (P)': r.probabilitas,
      'Skor (S)': r.skor,
      'Kriteria Risiko': r.kriteria,
      'Mitigasi Tindak Lanjut (RTL)': r.mitigasi,
      'Status Tindak Lanjut': r.statusTindakLanjut,
      'Waktu Update Terakhir': r.updatedAt || '-',
      'Waktu Selesai (Closed)': r.closedAt || 'Belum Selesai',
      'PIC Unit': r.picUnit,
      'Riwayat Historical Tindak Lanjut': riwayatStr
    };
  });
  const suffix = riskRegisterState.filterBulan === 'ALL' ? new Date().toISOString().slice(0, 10) : riskRegisterState.filterBulan;
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan K3 Risk');
  XLSX.writeFile(wb, `K3_Risk_Register_RSCikmed_${suffix}.xlsx`);
}