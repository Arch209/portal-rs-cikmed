const MFK_API_URL = 'https://script.google.com/macros/s/AKfycbz0Jywh-DW0tjPN3ppdXRAMczLHr3DPjkcfqqCxZUTHfmYSwpYh2csk3fPNrngnlJS0CA/exec';
const KEBERSIHAN_API_URL = 'https://script.google.com/macros/s/AKfycbzNrmX8oDHvC3b1Nuk-T2ZIaxCi2L4UGygFzpNA8pEYrcAavi-XvGfeAdVutYTZ2MAl/exec';
const RANAP_API_URL = 'https://script.google.com/macros/s/AKfycbygG1h0hx85iG71Jlx0FlDZP_D2gSkpDDhL7DG9sKe2iF_P6VIPU3wkGFdlSwTT48r2hg/exec';
const REKRED_API_URL = 'https://script.google.com/macros/s/AKfycbyzE4U-rEsnih-7yDjHPrQ_mL7x5_lmWEUl83qKUOwPn_fl-_pXmhkpOL1obn4cxBtJOw/exec';
const HR_API_URL = 'https://script.google.com/macros/s/AKfycbwu4ft15LKeU0p8owAj5DxXfBb_G7NFaffifEPu-46fsrEDbXzJNm6UI-ChM7DseNH2ng/exec';
const NOTULENSI_API_URL = 'https://script.google.com/macros/s/AKfycbxaiiANiYyjnUPv702GipWo5DiU8oO2faolAmpR5O6SiphJHu8-uRNvk76kGrHyFIhe/exec';
const CASEMIX_API_URL = 'https://script.google.com/macros/s/AKfycbzMakq9yJTxxP4QzpRN3fdKXl4_vYdcy3F-FkQhdv3NeG38CkH4lxMuRTz_bc_6f2XkIA/exec';
const CASEMIX_PENDING_API_URL = 'https://script.google.com/macros/s/AKfycbwUUmP7HDj_FapamgfriI3FOZQWxUItwBAbNJcnMy0KWJL9as_U_Q8AYf3PR2DFhvMp/exec';
const IPCN_API_URL = 'https://script.google.com/macros/s/AKfycbynzkntliXZTr1enwp1I1Li68fTM5ImftO0j13H6nrIXhshuohd8ytBEivFen8WUH8p/exec';
const PERIZINAN_API_URL = 'https://script.google.com/macros/s/AKfycbzLI_kdHsYM4MIrWebVuGXuFCxSv-gEBJgNpavT8C8cFSmPbxTLlH47QngHGupHEP7B0g/exec';
const CP_SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/1behi8nbxwKaJ9Lz8SWetE5oVb1pnLM6ZaEapUOmq87A/edit?gid=1476709560#gid=1476709560';
const CP_PENUNJANG_MASTER_URL = 'https://docs.google.com/spreadsheets/d/1_oghWInVlWKy57KovLFMycVwoQlqxnZn2vojlL_Lg4U/edit?gid=1958436024#gid=1958436024';
const CP_API_URL = 'https://script.google.com/macros/s/AKfycbwL62Z7KtLYfTta2FhiYlGzUHOR2qps7m6KtKhYLZroWRU0exxeDV-kdBfH38IbMc8c/exec';
const BUDAYA_KESELAMATAN_SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/1BExYMr5fXLB7P-vqOzvuFyTpuVc3ZdFjMlfqvKOoUxw/edit?usp=sharing';
const BUDAYA_KESELAMATAN_API_URL = 'https://script.google.com/macros/s/AKfycbyAPJyA6LinNfdvsEO2j0DYi9-ROUM6cDZ5LkHtFg_7pwo4EP94_sXpJHA7vKYMGy2oDA/exec';
const RISK_REGISTER_API_URL = 'https://script.google.com/macros/s/AKfycbxwN8M7y4iq7w91hVGUtcvT-0WvUsxYimigf5t9jZf71hx-0BKgr5imXz4ZzeaUxRIf/exec';
const MED_EQUIP_RISK_API_URL = 'https://script.google.com/macros/s/AKfycbx3K0HbKBQXo3NUebbqynM6y5mbjTf5TekDG6UGgNxbCokEkr30ldfeBbhvz9joWCfZVQ/exec';
const IDENTIFIKASI_API_URL = 'https://script.google.com/macros/s/AKfycbxsZ3gl97l7e-bVQCJ8IVJYvsDhP192TE3KdiWz6A4QZabx7kCkRi2ooAo7Ag3KE3zwYQ/exec';
const IDENTIFIKASI_SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/1xaiFr4Lc7xM0pyG1q-Pu5uGsIaZYuVXTHHhUsR2IoBk/edit?gid=0#gid=0';

// ============================================================================
// KONFIGURASI FOLDER GOOGLE DRIVE PERIZINAN & LEGALITAS (3 LAMAN TERPISAH)
// ============================================================================
const PERIZINAN_FOLDER_IDS = {
  'izin-rs': '1erFZBK9ngOdHZGDKYY52Dw2eiSKPw5aP',
  'str-sip': '1X8hsQAMLOpnXHvceKHho-JZ2TdNGTv3q',
  'kalibrasi': '1up-7edBAerklSPI1zLHPPcHx4pWFV-X2'
};

const KEBERSIHAN_TEMPLATE = [
  { area: 'Lantai', items: ['Bersih', 'Kering', 'Tidak licin', 'Bebas debu/sampah', 'Sudut ruangan (plint) tidak berkerak'] },
  { area: 'Dinding & Plafon', items: ['Bebas noda', 'Percikan darah/cairan', 'Sarang laba-laba', 'Tidak berjamur'] },
  { area: 'Pintu, Kusen & Kaca', items: ['Bebas debu', 'Sidik jari', 'Noda'] },
  { area: 'Jendela & Tirai / Blinds', items: ['Kaca bersih', 'Kusen bebas debu', 'Tirai pembatasan bersih', 'Tidak robek/bernoda'] },
  { area: 'AC / Ventilasi / Exhaust', items: ['Kisi-kisi bebas debu', 'Tebal (filter tidak kotor tebal)', 'Tidak menetes air', 'Sirkulasi udara baik'] },
  { area: 'Furnitur & Permukaan', items: ['Meja Bersih', 'Barang menumpuk', 'Kursi Bersih', 'Lemari Bersih', 'Sakelar Lampu Bersih'] },
  { area: 'Tempat Sampah', items: ['Medis : Kuning', 'Non-Medis : Hitam', 'Tertutup rapat', 'Plastik rapih', 'Pemilahan sampah tepat'] },
  { area: 'Toilet / Kamar Mandi', items: ['Kloset', 'Wastafel', 'Lantai Bersih', 'Dinding tidak berkerak', 'Kering', 'Tidak berbau', 'Sabun cuci tangan terisi penuh', 'Tissue terisi penuh'] },
  { area: 'Fasilitas Kebersihan Tangan', items: ['Handrub berbasis Alkohol tersedia', 'Tidak kedaluwarsa'] }
];

const UNIT_LIST = [
  'IGD', 'Pos Security', 'Pendaftaran', 'Farmasi', 'Laboratorium',
  'Kasir / Administrasi Ranap', 'PIPP', 'RADIOLOGI', 'Poli Jantung',
  'NS Poliklinik', 'Poli Kandungan', 'Poli Mata', 'Poli Bedah',
  'Poli Anak', 'Poli THT-KL', 'Poli Paru', 'Poli Saraf',
  'Poli Penyakit Dalam', 'VK/Kamar Bersalin', 'OK/Bedah', 'CSSD',
  'Gizi', 'Musholla', 'TPS', 'Rekam Medis', 'IT',
  'An-Nisa', 'Asy-Syifa', 'Ar-Rahman', 'ICU', 'HCU', 'PICU', 'ICU ISOLASI', 'NICU',
  'Perinatologi', 'Bayi Sehat', 'Gedung B'
];

const KATEGORI_PENYEBAB_LIST = [
  'Usia Pakai / Korosi', 'Kurang Pemeliharaan', 'Human Error / Overload',
  'Instalasi / Kelistrikan', 'Cacat Produk', 'Kerusakan Berat / Afkir', 'Lainnya'
];

const STATUS_LIST = ['Menunggu', 'Proses', 'Selesai', 'Rekomendasi Ganti'];

const JENIS_FASILITAS_DETAIL = [
  { nama: 'BANGUNAN', cakupan: 'Lantai, dinding, atap, air, kaca, pipa, rel hordeng, dan sejenisnya.' },
  { nama: 'PENDINGIN', cakupan: 'AC, kipas, exhaust fan, kulkas/freezer, AHU.' },
  { nama: 'TELEKOMUNIKASI', cakupan: 'PABX, kabel jaringan, pesawat telepon, speaker, amplifier, mic, HT/pager.' },
  { nama: 'ELEKTRIKAL', cakupan: 'Penerangan, panel listrik (LVMDP > MDP > SDP > Panel Pembagi), grounding, genset.' },
  { nama: 'MEKANIKAL', cakupan: 'Pompa, troli, lift.' },
  { nama: 'FURNITURE AND MEUBELAIR', cakupan: 'Kursi, meja, lemari, sofa, bed pasien.' }
];
const JENIS_FASILITAS_LIST = JENIS_FASILITAS_DETAIL.map(item => item.nama);

const APPS_DATA = [
  {
    id: 'kerusakan',
    title: 'Laporan Kerusakan Fasilitas',
    subtitle: 'Bagian Umum & IPSRS (Standar MFK)',
    category: 'fasilitas',
    badge: 'Sistem Tiket & Dashboard',
    badgeColor: 'bg-rose-500/10 text-rose-500 border-rose-500/25',
    icon: 'wrench',
    iconBg: 'bg-gradient-to-br from-rose-400 to-pink-500',
    description: 'Form pelaporan kerusakan unit tervalidasi, dashboard tracking status real-time, & panel tindak lanjut Bagian Umum.',
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1X_B7sb21MCYw4zTs8vX9pcxoe_hDyiFKNzlJHxIJv3E/edit?gid=159580129#gid=159580129',
    isMfkApp: true
  },
  {
    id: 'mfk-risk-register',
    category: 'fasilitas',
    title: 'Risk Register K3 & Kecelakaan Kerja',
    subtitle: 'Manajemen Risiko Fasilitas & Keselamatan Kerja (K3RS)',
    description: 'Pelaporan insiden kecelakaan kerja & identifikasi potensi bahaya RS (25 kategori), matriks skor D × P, mitigasi, dan dashboard pemantauan.',
    icon: 'alert-triangle',
    iconBg: 'bg-gradient-to-tr from-amber-500 to-rose-600',
    badge: 'Form & Dashboard MFK',
    badgeColor: 'bg-amber-500/15 text-amber-700 border-amber-500/30',
    isRiskRegisterApp: true
  },
  {
    id: 'risk-register-alat-medis',
    title: 'Risk Register Alat Medis (MFK)',
    subtitle: 'Manajemen Risiko Peralatan Medis & IPSRS',
    description: 'Identifikasi potensi bahaya alat medis, penilaian grading risiko, jadwal kalibrasi/mitigasi, dan dashboard pemantauan unit.',
    category: 'fasilitas',
    icon: 'activity',
    iconBg: 'bg-rose-600',
    badge: 'Form & Dashboard MFK',
    badgeColor: 'bg-rose-500/10 text-rose-600 border-rose-500/25',
    isRiskMedisApp: true,
    sheetUrl: 'https://docs.google.com/spreadsheets/d/GANTI_ID_SHEET_RISK_MEDIS_ANDA/edit'
  },
  {
    id: 'kebersihan-jumat',
    title: 'Supervisi Kebersihan & Lingkungan (Jumat Keliling)',
    subtitle: 'Bagian Umum, PPI & Manajemen RS',
    category: 'fasilitas',
    badge: 'Ceklis & Laporan Print',
    badgeColor: 'bg-teal-500/10 text-teal-600 border-teal-500/25',
    icon: 'sparkles',
    iconBg: 'bg-gradient-to-br from-emerald-400 to-teal-600',
    description: 'Ceklis keliling mingguan setiap hari Jumat (9 area, 40 indikator kebersihan unit) dengan skor otomatis & cetak laporan A4.',
    sheetUrl: 'https://docs.google.com/spreadsheets/d/GANTI_ID_SPREADSHEET_KEBERSIHAN_ANDA',
    isKebersihanApp: true
  },

  // ==================== INDIKATOR MUTU NASIONAL (INM) ====================
  {
    id: 'identifikasi',
    title: 'Identifikasi Pasien',
    subtitle: 'INM • Keselamatan Pasien (SKP 1)',
    category: 'mutu',
    subCategory: 'inm',
    isIdentifikasiApp: 'true',
    badge: 'Google Form & Rekap',
    badgeColor: 'bg-sky-500/10 text-sky-500 border-sky-500/25',
    icon: 'user-check',
    iconBg: 'bg-gradient-to-br from-sky-400 to-blue-500',
    description: 'Pemantauan kepatuhan pemasangan gelang identitas & verifikasi sebelum pemberian obat/tindakan.',
    formUrl: 'https://forms.gle/7FGsbt5C9CYseciYA',
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1MoUD67iViyXAs9pdTyRVnzmIjTzrSorgIKPA0ywgOqA/edit?usp=drive_link'
  },
  {
    id: 'supervisi-ipcn',
    category: 'mutu',
    subCategory: 'inm',
    isIpcnApp: true,
    title: 'APD (Supervisi APD & IPCN)',
    subtitle: 'INM • Komite PPI • Monitoring Kepatuhan Unit',
    description: 'Input observasi kepatuhan APD ruangan oleh IPCN/IPCLN dan pantau persentase kepatuhan per unit secara real-time.',
    badge: 'PPI / IPCN',
    badgeColor: 'bg-teal-500/15 text-teal-600 border-teal-500/30',
    icon: 'shield-check',
    iconBg: 'bg-gradient-to-br from-teal-500 to-emerald-600'
  },
  {
    id: 'cuci-tangan',
    title: 'Cuci Tangan',
    subtitle: 'INM • Kepatuhan Kebersihan Tangan (Hand Hygiene)',
    category: 'mutu',
    subCategory: 'inm',
    badge: 'Segera Hadir',
    badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/25',
    icon: 'droplets',
    iconBg: 'bg-gradient-to-br from-cyan-400 to-sky-500',
    description: 'Pemantauan kepatuhan 5 momen cuci tangan tenaga kesehatan di seluruh unit.',
    sheetUrl: '#'
  },
  {
    id: 'jatuh',
    title: 'Resiko Jatuh',
    subtitle: 'INM • Keselamatan Pasien (SKP 6)',
    category: 'mutu',
    subCategory: 'inm',
    badge: 'Google Form & Rekap',
    badgeColor: 'bg-amber-500/10 text-amber-500 border-amber-500/25',
    icon: 'shield-alert',
    iconBg: 'bg-gradient-to-br from-amber-400 to-orange-500',
    description: 'Audit gelang kuning, tanda tempat tidur, posisi bed terendah/kunci roda, dan edukasi BRM.',
    formUrl: 'https://forms.gle/qgd22m53xmGfkocm7',
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1d3w6tKj_t4YFmWgTB7G_IIFcyKxfmsAXWnzx18aJBl0/edit?usp=drive_link'
  },
  {
    id: 'clinical-pathway',
    category: 'mutu',
    subCategory: 'inm',
    isCpApp: true,
    title: 'CP (Clinical Pathway)',
    subtitle: 'INM • Evaluasi Berkas Casemix',
    description: 'Hitung persentase kepatuhan CP rawat inap dari berkas Casemix terhadap standar CP di Google Spreadsheet.',
    badge: 'Mutu & CP',
    badgeColor: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30',
    icon: 'file-check-2',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    sheetUrl: CP_SPREADSHEET_URL
  },
  {
    id: 'kepuasan-visit-dokter',
    title: 'Kepuasan Visit Dokter',
    subtitle: 'INM • Kepatuhan Waktu Visite Dokter',
    category: 'mutu',
    subCategory: 'inm',
    badge: 'Segera Hadir',
    badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/25',
    icon: 'stethoscope',
    iconBg: 'bg-gradient-to-br from-indigo-400 to-blue-500',
    description: 'Pemantauan ketepatan waktu visite dokter spesialis / DPJP.',
    sheetUrl: '#'
  },
  {
    id: 'nilai-kritis-lab',
    title: 'Hasil Nilai Kritis Laboratorium',
    subtitle: 'INM • Pelaporan Hasil Kritis Lab',
    category: 'mutu',
    subCategory: 'inm',
    badge: 'Segera Hadir',
    badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/25',
    icon: 'flask-conical',
    iconBg: 'bg-gradient-to-br from-rose-400 to-red-500',
    description: 'Monitoring kecepatan pelaporan hasil nilai kritis laboratorium (< 30 menit).',
    sheetUrl: '#'
  },
  {
    id: 'kepatuhan-fornas',
    title: 'Kepatuhan Penggunaan Fornas',
    subtitle: 'INM • Formularium Nasional',
    category: 'mutu',
    subCategory: 'inm',
    badge: 'Segera Hadir',
    badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/25',
    icon: 'pill',
    iconBg: 'bg-gradient-to-br from-emerald-400 to-green-600',
    description: 'Pemantauan kepatuhan peresepan obat sesuai Formularium Nasional.',
    sheetUrl: '#'
  },
  {
    id: 'penundaan-operasi-elektif',
    title: 'Penundaan Operasi Elektif',
    subtitle: 'INM • Instalasi Bedah (OK)',
    category: 'mutu',
    subCategory: 'inm',
    badge: 'Segera Hadir',
    badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/25',
    icon: 'clock-alert',
    iconBg: 'bg-gradient-to-br from-orange-400 to-amber-600',
    description: 'Pencatatan dan evaluasi penundaan jadwal operasi elektif.',
    sheetUrl: '#'
  },
  {
    id: 'sc-emergency',
    title: 'Waktu Tanggap SC Emergency',
    subtitle: 'INM • Operasi Seksio Sesarea Emergensi',
    category: 'mutu',
    subCategory: 'inm',
    badge: 'Segera Hadir',
    badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/25',
    icon: 'siren',
    iconBg: 'bg-gradient-to-br from-pink-500 to-rose-600',
    description: 'Pemantauan waktu tanggap tindakan SC emergensi (target ≤ 30 menit).',
    sheetUrl: '#'
  },
  {
    id: 'waktu-tunggu-rajal',
    title: 'Waktu Tunggu Rawat Jalan',
    subtitle: 'INM • Pelayanan Poliklinik',
    category: 'mutu',
    subCategory: 'inm',
    badge: 'Segera Hadir',
    badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/25',
    icon: 'hourglass',
    iconBg: 'bg-gradient-to-br from-sky-400 to-indigo-500',
    description: 'Pemantauan durasi tunggu pasien rawat jalan sejak daftar hingga diperiksa dokter.',
    sheetUrl: '#'
  },
  {
    id: 'waktu-tanggap-komplain',
    title: 'Waktu Tanggap Komplain',
    subtitle: 'INM • Penanganan Keluhan Pasien',
    category: 'mutu',
    subCategory: 'inm',
    badge: 'Segera Hadir',
    badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/25',
    icon: 'message-square-warning',
    iconBg: 'bg-gradient-to-br from-violet-400 to-purple-600',
    description: 'Monitoring kecepatan dan ketepatan tindak lanjut komplain pasien/keluarga.',
    sheetUrl: '#'
  },
  {
    id: 'budaya-keselamatan',
    category: 'mutu',
    subCategory: 'inm',
    isBudayaApp: true,
    title: 'Survey Kepuasan Pasien / Budaya Keselamatan',
    subtitle: 'INM • Komite Mutu • Kuesioner 12 Dimensi',
    description: 'Pengisian kuesioner budaya keselamatan pasien (skala 1–5) dan rekapitulasi skor otomatis per bulan/tahun.',
    badge: 'Mutu & Budaya',
    badgeColor: 'bg-teal-500/15 text-teal-600 border-teal-500/30',
    icon: 'heart-handshake',
    iconBg: 'bg-gradient-to-br from-teal-500 to-cyan-600',
    sheetUrl: BUDAYA_KESELAMATAN_SPREADSHEET_URL
  },

  // ==================== PELAYANAN, SDM & CASEMIX ====================
  {
    id: 'ranap2026',
    title: 'Laporan Pasien Rawat Inap 2026',
    subtitle: 'Monitoring Bed & Sensus Harian Ranap',
    category: 'pelayanan',
    badge: 'Dashboard Real-Time',
    badgeColor: 'bg-cyan-500/10 text-cyan-600 border-cyan-500/25',
    icon: 'bed-double',
    iconBg: 'bg-gradient-to-br from-cyan-400 to-teal-500',
    description: 'Pemantauan okupansi kamar Lantai 1–3, ICU/HCU/Perina, waiting list IGD, titip kamar, dan diagnosa pasien.',
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1Y-L3_amRTEIB1O4bs1ykiIau9yk_RqG8SH5jGXq9Ygg/edit?gid=279254776#gid=279254776',
    isRanapApp: true
  },
  {
    id: 'monitor-tt',
    title: 'Monitoring Tempat Tidur (Bed Display)',
    subtitle: 'Dashboard Ketersediaan Kamar Real-Time',
    category: 'pelayanan',
    badge: 'Web App Aktif',
    badgeColor: 'bg-teal-500/10 text-teal-600 border-teal-500/25',
    icon: 'monitor',
    iconBg: 'bg-gradient-to-br from-teal-400 to-sky-500',
    description: 'Tampilan live ketersediaan tempat tidur per kelas perawatan (VIP, Kelas I–III, ICU/HCU, Isolasi, Bersalin) RS Cikarang Medika.',
    webUrl: 'https://monitor-tt-rs.vercel.app/',
    sheetUrl: null
  },
  {
    id: 'hr-modul',
    title: 'Pengajuan HR & Pelayanan Medis',
    subtitle: 'Cuti, Izin Telat, Jadwal Dokter & Resign',
    category: 'sdm',
    badge: '7 Formulir & Auto-PDF',
    badgeColor: 'bg-sky-500/10 text-sky-600 border-sky-500/25',
    icon: 'briefcase-medical',
    iconBg: 'bg-gradient-to-br from-sky-500 to-indigo-600',
    description: 'Pengajuan cuti, izin terlambat pegawai/dokter, perubahan jadwal praktek, dan resign lengkap dengan TTD digital & auto-PDF.',
    isHrApp: true
  },
  {
    id: 'absensi',
    title: 'Data Absensi Karyawan',
    subtitle: 'Integrasi Fingerprint & Kehadiran',
    category: 'sdm',
    badge: 'Web App Aktif',
    badgeColor: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/25',
    icon: 'fingerprint',
    iconBg: 'bg-gradient-to-br from-indigo-400 to-violet-500',
    description: 'Monitoring log kehadiran fingerprint karyawan dan rekapitulasi shift RS Cikarang Medika.',
    webUrl: 'https://absensi-karyawan-rs.vercel.app/',
    sheetUrl: null
  },
  {
    id: 'notulensi',
    category: 'sdm',
    title: 'Notulensi Morning Meeting',
    subtitle: 'Notulensi Rapat Koordinasi & QR Absen',
    description: 'Pencatatan pembahasan rapat internal, tindak lanjut, verifikasi unit, absensi peserta via QR Code Google Form, serta cetak PDF ber-kop surat resmi.',
    badge: 'Notulen & QR Absen',
    badgeColor: 'bg-sky-500/15 text-sky-600 border-sky-500/25',
    icon: 'notebook-pen',
    iconBg: 'bg-gradient-to-br from-blue-600 to-rose-500',
    isNotulenApp: true
  },
  {
    id: 'casemix-bpjs',
    title: 'Laporan Klaim & Pending BPJS',
    subtitle: 'Pengajuan, Terklaim, Pending Tahap 1–5 & Dispute',
    category: 'casemix',
    badge: 'Dashboard & Tahap 1–5',
    badgeColor: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/25',
    icon: 'file-badge-2',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    description: 'Rekap pengajuan klaim BPJS Rawat Jalan & Rawat Inap, progres pencairan Tahap 1–5, dan log rincian kasus pending.',
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1PSjDWwdVgfQ3JTiKpFObcxFQdyATE0KR55w3zvZetG8/edit?gid=0#gid=0',
    isCasemixApp: true
  },
  {
    id: 'casemix-obat-kronis',
    title: 'Klaim Obat Kronis',
    subtitle: 'Pengajuan Obat Kronis JKN (VClaim / Apotek)',
    category: 'casemix',
    badge: 'Segera Hadir / Siap Integrasi',
    badgeColor: 'bg-sky-500/15 text-sky-600 border-sky-500/25',
    icon: 'pill',
    iconBg: 'bg-gradient-to-br from-sky-500 to-cyan-600',
    description: 'Monitoring pengajuan klaim obat kronis pasien JKN, verifikasi resep, dan status pencairan tagihan.',
    sheetUrl: '#'
  },
  {
    id: 'casemix-jamkesda',
    title: 'Klaim Jamkesda / Jaminan Daerah',
    subtitle: 'Penagihan Pasien Jamkesda & Jampersal',
    category: 'casemix',
    badge: 'Segera Hadir / Siap Integrasi',
    badgeColor: 'bg-amber-500/15 text-amber-600 border-amber-500/25',
    icon: 'landmark',
    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600',
    description: 'Rekapitulasi berkas penagihan Jamkesda Kabupaten Bekasi, status verifikasi Dinkes, dan realisasi pembayaran.',
    sheetUrl: '#'
  }
];

const DOCUMENTS_DATA = [
  {
    id: 'kred-2026',
    title: 'Berkas Re-Kredensialing BPJS 2026',
    subtitle: 'Self-Assessment, Profil RS & Tindak Lanjut',
    section: 'kredensialing',
    sourceType: 'Google Drive / Server Lokal',
    badgeColor: 'bg-amber-500/10 text-amber-600 border-amber-500/25',
    icon: 'folder-check',
    iconBg: 'bg-gradient-to-br from-amber-400 to-orange-500',
    description: 'Kumpulan dokumen pemenuhan rekomendasi re-kredensialing tahun 2026, daftar sarana prasarana, dan SDM.',
    pathInfo: 'https://drive.google.com/drive/folders/1bSSmQm1zK4C9IkH1IvBOuFCC2fBeUrz0?usp=sharing',
    docUrl: 'https://drive.google.com/drive/folders/1bSSmQm1zK4C9IkH1IvBOuFCC2fBeUrz0?usp=sharing',
    isRekredApp: true
  },
  {
    id: 'kred-2025',
    title: 'Arsip Kredensialing Tahun 2025',
    subtitle: 'Riwayat Penilaian & PKS BPJS Kesehatan',
    section: 'kredensialing',
    sourceType: 'Arsip Tahunan',
    badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/25',
    icon: 'archive',
    iconBg: 'bg-gradient-to-br from-slate-500 to-slate-700',
    description: 'Dokumen historis kredensialing tahun sebelumnya beserta Berita Acara Kesepakatan.',
    pathInfo: '\\\\SERVER-RS\\Arsip_Manajemen\\Kredensialing\\2025',
    docUrl: '#'
  },
  {
    id: 'kred-nakes',
    title: 'Kredensialing & SPK/RKK Nakes',
    subtitle: 'Komite Medik, Keperawatan & Nakes Lain',
    section: 'kredensialing',
    sourceType: 'Server Lokal RS',
    badgeColor: 'bg-teal-500/10 text-teal-600 border-teal-500/25',
    icon: 'user-cog',
    iconBg: 'bg-gradient-to-br from-teal-400 to-emerald-500',
    description: 'Surat Penugasan Klinis (SPK) dan Rincian Kewenangan Klinis (RKK) dokter spesialis, umum, dan perawat.',
    pathInfo: '\\\\SERVER-RS\\Komite_Medik\\SPK_RKK',
    docUrl: '#'
  },
  {
    id: 'akr-regulasi',
    title: 'Regulasi, Pedoman & Panduan RS',
    subtitle: 'Standar Akreditasi Kemenkes (STARKES)',
    section: 'akreditasi',
    sourceType: 'Google Drive & Lokal',
    badgeColor: 'bg-sky-500/10 text-sky-600 border-sky-500/25',
    icon: 'book-marked',
    iconBg: 'bg-gradient-to-br from-sky-400 to-indigo-500',
    description: 'SK Direktur, Kebijakan Pelayanan, Pedoman Pengorganisasian, dan Panduan tiap Pokja Akreditasi.',
    pathInfo: '\\\\SERVER-RS\\Akreditasi\\Regulasi_SK',
    docUrl: '#'
  },
  {
    id: 'akr-spo',
    title: 'Bank SPO Seluruh Unit Pelayanan',
    subtitle: 'Standar Prosedur Operasional Terkendali',
    section: 'akreditasi',
    sourceType: 'Server Lokal RS',
    badgeColor: 'bg-blue-500/10 text-blue-600 border-blue-500/25',
    icon: 'file-spreadsheet',
    iconBg: 'bg-gradient-to-br from-blue-500 to-cyan-500',
    description: 'Dokumen SPO Medis, Keperawatan, Penunjang, IT/SIMRS, dan Manajemen Fasilitas.',
    pathInfo: '\\\\SERVER-RS\\Akreditasi\\SPO_Terkendali',
    docUrl: '#'
  },
  {
    id: 'izin-rs',
    title: 'Izin Operasional & Sertifikat Standar RS',
    subtitle: 'OSS RBA, Dinas Kesehatan & Kemenkes',
    section: 'perizinan',
    sourceType: 'Dokumen Vital',
    badgeColor: 'bg-purple-500/10 text-purple-600 border-purple-500/25',
    icon: 'shield',
    iconBg: 'bg-gradient-to-br from-purple-500 to-fuchsia-500',
    description: 'NIB, Izin Operasional RS Cikarang Medika, Izin IPAL/Limbah B3, dan Sertifikat Laik Fungsi (SLF).',
    pathInfo: `https://drive.google.com/drive/folders/${PERIZINAN_FOLDER_IDS['izin-rs']}`,
    docUrl: `https://drive.google.com/drive/folders/${PERIZINAN_FOLDER_IDS['izin-rs']}`,
    isPerizinanApp: true,
    perizinanKey: 'izin-rs'
  },
  {
    id: 'izin-sip',
    title: 'Database STR & SIP Tenaga Kesehatan',
    subtitle: 'Monitoring Masa Berlaku Izin Praktik',
    section: 'perizinan',
    sourceType: 'SDM & Legal',
    badgeColor: 'bg-rose-500/10 text-rose-600 border-rose-500/25',
    icon: 'id-card',
    iconBg: 'bg-gradient-to-br from-rose-400 to-red-500',
    description: 'Arsip scan STR seumur hidup, SIP Dokter/Perawat/Bidan/Apoteker, dan pengingat masa berlaku.',
    pathInfo: `https://drive.google.com/drive/folders/${PERIZINAN_FOLDER_IDS['str-sip']}`,
    docUrl: `https://drive.google.com/drive/folders/${PERIZINAN_FOLDER_IDS['str-sip']}`,
    isPerizinanApp: true,
    perizinanKey: 'str-sip'
  },
  {
    id: 'izin-kalibrasi',
    title: 'Sertifikat Kalibrasi & Izin Alat Medis',
    subtitle: 'BPFK, Uji Kesesuaian Radiologi & MFK',
    section: 'perizinan',
    sourceType: 'IPSRS / MFK',
    badgeColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/25',
    icon: 'activity',
    iconBg: 'bg-gradient-to-br from-emerald-400 to-green-600',
    description: 'Sertifikat kalibrasi alkes tahunan, izin BAPETEN pesawat X-Ray, dan inspeksi K3.',
    pathInfo: `https://drive.google.com/drive/folders/${PERIZINAN_FOLDER_IDS['kalibrasi']}`,
    docUrl: `https://drive.google.com/drive/folders/${PERIZINAN_FOLDER_IDS['kalibrasi']}`,
    isPerizinanApp: true,
    perizinanKey: 'kalibrasi'
  },
  {
    id: 'nas-utama',
    title: 'File Server Utama RS (Intranet NAS)',
    subtitle: 'Akses Langsung Direktori Berkas (Via Radmin VPN)',
    section: 'server-lokal',
    sourceType: 'Radmin VPN (26.x.x.x)',
    badgeColor: 'bg-teal-500/10 text-teal-600 border-teal-500/25',
    icon: 'hard-drive',
    iconBg: 'bg-gradient-to-br from-teal-500 to-cyan-600',
    description: 'Repositori terpusat dokumen scan berkapasitas besar RS Cikarang Medika. Wajib mengaktifkan Radmin VPN sebelum membuka.',
    pathInfo: 'https://files.kandangserver.my.id',
    docUrl: 'https://files.kandangserver.my.id',
    requiresRadmin: true
  }
];

const SECTION_META = {
  'dashboard-utama': {
    title: 'Dashboard Eksekutif RS',
    badge: 'Command Center • Real-Time',
    desc: 'Ringkasan operasional fasilitas, manajemen risiko K3 & alat medis, kepatuhan mutu, serta legalitas RS Cikarang Medika.',
    type: 'dashboard-utama'
  },
  'all-apps': {
    badge: 'Operasional & Pelaporan Unit',
    title: 'Semua Aplikasi & Formulir',
    desc: 'Akses cepat pelaporan mutu, pemeliharaan fasilitas (MFK), sensus ranap, absensi, dan notulensi.',
    type: 'apps',
    cat: 'all'
  },
  'mutu': {
    badge: 'Komite Mutu & Keselamatan Pasien',
    title: 'Mutu & Keselamatan Pasien',
    desc: 'Pilih kategori Indikator Mutu Nasional (INM) atau Indikator Mutu Prioritas (IMP).',
    type: 'apps',
    cat: 'mutu'
  },
  'mutu-inm': {
    badge: 'Komite Mutu • Indikator Mutu Nasional',
    title: 'Indikator Mutu Nasional (INM)',
    desc: '13 indikator nasional mutu pelayanan RS Cikarang Medika 2026.',
    type: 'apps',
    cat: 'mutu',
    subCat: 'inm'
  },
  'identifikasi-workspace': {
    badge: 'INM • Sasaran Keselamatan Pasien (SKP 1)',
    title: 'Ketepatan Identifikasi Pasien',
    desc: 'Form pemantauan web langsung, dashboard grafik real-time, dan arsip Spreadsheet terproteksi password.',
    type: 'identifikasi-workspace'
  },
  'mutu-imp': {
    badge: 'Komite Mutu • Indikator Mutu Prioritas',
    title: 'Indikator Mutu Prioritas (IMP)',
    desc: 'Sub-modul indikator mutu prioritas RS (masih dalam penyusunan).',
    type: 'apps',
    cat: 'mutu',
    subCat: 'imp'
  },
  'ipcn-workspace': {
    type: 'ipcn-workspace',
    badge: 'PPI & MFK • IPCN Terpadu',
    title: 'Supervisi APD & IPCN Terpadu',
    desc: 'Formulir observasi kepatuhan APD, fasilitas kebersihan tangan, pengelolaan limbah, dan rekap hasil supervisi per unit.'
  },
  'cp-workspace': {
    type: 'cp-workspace',
    badge: 'Komite Mutu • Audit Kepatuhan Clinical Pathway',
    title: 'Audit Kepatuhan Clinical Pathway (CP)',
    desc: 'Unggah berkas pasien rawat inap dari Casemix untuk pencocokan otomatis terhadap referensi CP di Google Spreadsheet.'
  },
  'budaya-workspace': {
    type: 'budaya-workspace',
    badge: 'Komite Mutu • Survey Budaya Keselamatan 12 Dimensi',
    title: 'Survey Budaya Keselamatan Pasien',
    desc: 'Pengisian kuesioner 12 dimensi budaya keselamatan pasien & rekapitulasi otomatis ke Google Spreadsheet per bulan/tahun.'
  },
  'absensi-workspace': {
    title: 'Data Absensi Karyawan',
    badge: 'Sumber Daya Manusia & Tata Usaha',
    desc: 'Rekap kehadiran fingerprint, lembur, kekurangan jam kerja, dan pengaturan shift/Karu.',
    type: 'absensi-workspace'
  },
  'fasilitas': {
    badge: 'Manajemen Fasilitas & Keselamatan',
    title: 'Fasilitas & IPSRS (MFK)',
    desc: 'Pelaporan kerusakan sarana prasarana dan pemantauan respon perbaikan unit.',
    type: 'apps',
    cat: 'fasilitas'
  },
  'risk-register-workspace': {
    title: 'Risk Register K3 & Kecelakaan Kerja',
    badge: 'Manajemen Fasilitas & Keselamatan',
    desc: 'Pelaporan insiden kecelakaan kerja & identifikasi potensi bahaya RS (25 kategori), matriks skor D × P, dan mitigasi.',
    type: 'risk-register-workspace'
  },
  'med-equip-risk-workspace': {
    title: 'Risk Register Alat Medis (MFK 7.3)',
    badge: 'Manajemen Fasilitas & Keselamatan',
    desc: 'Identifikasi risiko peralatan medis, penilaian grading bahaya, & rencana mitigasi Elektromedis/UPSRS.',
    type: 'med-equip-risk-workspace'
  },
  'mfk-workspace': {
    badge: 'FRM/UMUM/MFK/001 • Sistem Tiket & Monitoring',
    title: 'Laporan Kerusakan Fasilitas RS',
    desc: 'Formulir pelaporan unit, dashboard pemantauan status real-time, dan panel tindak lanjut Bagian Umum.',
    type: 'mfk-workspace'
  },
  'kebersihan-workspace': {
    badge: 'Supervisi Mingguan (Jumat Bersih) • MFK & PPI',
    title: 'Ceklis Supervisi Kebersihan Unit',
    desc: 'Pemantauan keliling Manajemen & Bagian Umum setiap hari Jumat beserta cetak laporan resmi.',
    type: 'kebersihan-workspace'
  },
  'pelayanan': {
    badge: 'Pelayanan Medis & Keperawatan',
    title: 'Pelayanan & Rawat Inap',
    desc: 'Pemantauan ketersediaan tempat tidur (bed monitoring) dan sensus harian pasien rawat inap.',
    type: 'apps',
    cat: 'pelayanan'
  },
  'sdm': {
    badge: 'Sumber Daya Manusia & Tata Usaha',
    title: 'SDM & Sekretariat',
    desc: 'Log kehadiran fingerprint karyawan dan dokumentasi notulensi rapat koordinasi manajemen.',
    type: 'apps',
    cat: 'sdm'
  },
  'notulensi-workspace': {
    badge: 'SDM & Sekretariat • QR Absen & PDF Ber-Kop',
    title: 'Notulensi Morning Meeting',
    desc: 'Pencatatan pembahasan rapat, tindak lanjut, verifikasi unit, absensi QR Code, dan arsip dokumen A4 resmi.',
    type: 'notulensi-workspace'
  },
  'hr-workspace': {
    badge: 'HRD & Pelayanan Medis • Auto-PDF & TTD Digital',
    title: 'Portal Pengajuan HR & Pelayanan Medis',
    desc: 'Formulir cuti, izin terlambat, perubahan jadwal dokter, dan pengunduran diri terintegrasi Google Drive.',
    type: 'hr-workspace'
  },
  'kredensialing': {
    badge: 'Arsip Penjaminan & BPJS',
    title: 'Berkas Kredensialing Tahunan',
    desc: 'Dokumen self-assessment, tindak lanjut rekomendasi re-kredensialing, dan SPK/RKK tenaga klinis.',
    type: 'docs',
    docSection: 'kredensialing'
  },
  'akreditasi': {
    badge: 'Standar Akreditasi Rumah Sakit',
    title: 'Dokumen Akreditasi & SPO',
    desc: 'Kumpulan regulasi, SK Direktur, pedoman kerja, dan SPO terkendali seluruh unit pelayanan.',
    type: 'docs',
    docSection: 'akreditasi'
  },
  'perizinan': {
    badge: 'Legalitas & Kepatuhan Regulasi',
    title: 'Perizinan & Legalitas RS',
    desc: 'Izin operasional rumah sakit, sertifikat standar, STR/SIP tenaga kesehatan, dan kalibrasi alat.',
    type: 'docs',
    docSection: 'perizinan'
  },
  'perizinan-workspace': {
    badge: 'Google Drive Explorer • Real-Time Sync',
    title: 'Perizinan & Legalitas RS',
    desc: 'Navigasi langsung direktori dokumen perizinan & legalitas RS Cikarang Medika.',
    type: 'perizinan-workspace'
  },
  'server-lokal': {
    badge: 'Integrasi Jaringan Lokal (LAN/NAS)',
    title: 'Repositori Server Lokal RS',
    desc: 'Direktori penyimpanan berkas scan berkapasitas besar yang tersimpan di server lokal RS Cikarang Medika.',
    type: 'nas-embed',
    docSection: 'server-lokal'
  },
  'rekred-workspace': {
    badge: 'Google Drive Explorer • Real-Time Sync',
    title: 'Berkas Re-Kredensialing BPJS 2026',
    desc: 'Navigasi langsung seluruh folder dan dokumen persyaratan Re-Kredensialing BPJS Kesehatan 2026.',
    type: 'rekred-workspace'
  },
  'ranap-workspace': {
    badge: 'Sensus Harian & Okupansi Tempat Tidur • Real-Time',
    title: 'Dashboard Pasien Rawat Inap Real-Time',
    desc: 'Data live total pasien dirawat, sisa bed per ruangan, dan pasien waiting list IGD dari Spreadsheet Ranap 2026.',
    type: 'ranap-workspace'
  },
  'casemix': {
    badge: 'Unit Casemix, JKN & Penjaminan',
    title: 'Casemix & Jaminan Kesehatan',
    desc: 'Dashboard & pelaporan klaim BPJS Reguler (Tahap 1–5), Obat Kronis, Jamkesda, serta monitoring pending.',
    type: 'apps',
    cat: 'casemix'
  },
  'casemix-workspace': {
    badge: 'Unit Casemix • Laporan Klaim BPJS (Tahap 1–5)',
    title: 'Dashboard & Laporan Klaim BPJS',
    desc: 'Rekapitulasi pengajuan klaim, persetujuan INA-CBG, monitoring pending Tahap 1–5, dan log tindak lanjut SEP.',
    type: 'casemix-workspace'
  }
};