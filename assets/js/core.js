const MFK_API_URL = 'https://script.google.com/macros/s/AKfycbw5YQtXJYxlsEhxAVBbzurlyVB-CuODuJHUmBETCknfVjHM_DrHqimpa77P9MCG5XAH3g/exec';
const KEBERSIHAN_API_URL = 'https://script.google.com/macros/s/AKfycbzNrmX8oDHvC3b1Nuk-T2ZIaxCi2L4UGygFzpNA8pEYrcAavi-XvGfeAdVutYTZ2MAl/exec';
const RANAP_API_URL = 'https://script.google.com/macros/s/AKfycbygG1h0hx85iG71Jlx0FlDZP_D2gSkpDDhL7DG9sKe2iF_P6VIPU3wkGFdlSwTT48r2hg/exec';
const REKRED_API_URL = 'https://script.google.com/macros/s/AKfycbyzE4U-rEsnih-7yDjHPrQ_mL7x5_lmWEUl83qKUOwPn_fl-_pXmhkpOL1obn4cxBtJOw/exec';
const HR_API_URL = 'https://script.google.com/macros/s/AKfycbwu4ft15LKeU0p8owAj5DxXfBb_G7NFaffifEPu-46fsrEDbXzJNm6UI-ChM7DseNH2ng/exec';
const NOTULENSI_API_URL = 'https://script.google.com/macros/s/AKfycbxaiiANiYyjnUPv702GipWo5DiU8oO2faolAmpR5O6SiphJHu8-uRNvk76kGrHyFIhe/exec';
const CASEMIX_API_URL = 'https://script.google.com/macros/s/AKfycbzMakq9yJTxxP4QzpRN3fdKXl4_vYdcy3F-FkQhdv3NeG38CkH4lxMuRTz_bc_6f2XkIA/exec';
const CASEMIX_PENDING_API_URL = 'https://script.google.com/macros/s/AKfycbwUUmP7HDj_FapamgfriI3FOZQWxUItwBAbNJcnMy0KWJL9as_U_Q8AYf3PR2DFhvMp/exec';
const IPCN_API_URL = 'https://script.google.com/macros/s/AKfycbynzkntliXZTr1enwp1I1Li68fTM5ImftO0j13H6nrIXhshuohd8ytBEivFen8WUH8p/exec';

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
  {
    id: 'identifikasi',
    title: 'Ketepatan Identifikasi Pasien',
    subtitle: 'Indikator Keselamatan Pasien (SKP 1)',
    category: 'mutu',
    badge: 'Google Form & Rekap',
    badgeColor: 'bg-sky-500/10 text-sky-500 border-sky-500/25',
    icon: 'user-check',
    iconBg: 'bg-gradient-to-br from-sky-400 to-blue-500',
    description: 'Pemantauan kepatuhan pemasangan gelang identitas & verifikasi sebelum pemberian obat/tindakan.',
    formUrl: 'https://forms.gle/7FGsbt5C9CYseciYA',
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1MoUD67iViyXAs9pdTyRVnzmIjTzrSorgIKPA0ywgOqA/edit?usp=drive_link'
  },
  {
    id: 'jatuh',
    title: 'Pasien Risiko Jatuh Tinggi',
    subtitle: 'Indikator Keselamatan Pasien (SKP 6)',
    category: 'mutu',
    badge: 'Google Form & Rekap',
    badgeColor: 'bg-amber-500/10 text-amber-500 border-amber-500/25',
    icon: 'shield-alert',
    iconBg: 'bg-gradient-to-br from-amber-400 to-orange-500',
    description: 'Audit gelang kuning, tanda tempat tidur, posisi bed terendah/kunci roda, dan edukasi BRM.',
    formUrl: 'https://forms.gle/qgd22m53xmGfkocm7',
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1d3w6tKj_t4YFmWgTB7G_IIFcyKxfmsAXWnzx18aJBl0/edit?usp=drive_link'
  },
  {
    id: 'indikator',
    title: 'Indikator Mutu Prioritas RS',
    subtitle: 'Komite Mutu & Akreditasi 2026',
    category: 'mutu',
    badge: 'Google Spreadsheet',
    badgeColor: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
    icon: 'bar-chart-3',
    iconBg: 'bg-gradient-to-br from-emerald-400 to-teal-500',
    description: 'Input Numerator & Denominator harian unit (VK-PONEK, OK, Lab, Ranap, ICU-HCU) standar 2026.',
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1CiGTQg8VXfaDvw1Sc3xP5Rqy1Puksvcjo85hapXOtZ8/edit?gid=0#gid=0',
    formUrl: null
  },
  {
    id: 'supervisi-ipcn',
    category: 'mutu',
    isIpcnApp: true,
    title: 'Supervisi APD & IPCN Terpadu',
    subtitle: 'Komite PPI • Monitoring Kepatuhan Unit',
    description: 'Input observasi supervisi ruangan oleh IPCN/IPCLN dan pantau persentase kepatuhan per unit secara real-time.',
    badge: 'PPI / IPCN',
    badgeColor: 'bg-teal-500/15 text-teal-600 border-teal-500/30',
    icon: 'shield-check',
    iconBg: 'bg-gradient-to-br from-teal-500 to-emerald-600'
  },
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
    pathInfo: '\\\\SERVER-RS\\Legal_Perizinan\\Izin_RS',
    docUrl: '#'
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
    pathInfo: '\\\\SERVER-RS\\SDM\\STR_SIP_Nakes',
    docUrl: '#'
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
    pathInfo: '\\\\SERVER-RS\\IPSRS\\Kalibrasi_Alkes',
    docUrl: '#'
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
    pathInfo: 'http://26.101.65.134/login?redirect=/files/',
    docUrl: 'http://26.101.65.134/login?redirect=/files/',
    requiresRadmin: true
  }
];

const SECTION_META = {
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
    desc: 'Pemantauan indikator sasaran keselamatan pasien (SKP), supervisi PPI/IPCN, dan indikator mutu prioritas RS 2026.',
    type: 'apps',
    cat: 'mutu'
  },
  'ipcn-workspace': {
    type: 'ipcn-workspace',
    badge: 'Mutu & PPI • IPCN Terpadu',
    title: 'Supervisi APD & IPCN Terpadu',
    desc: 'Formulir observasi kepatuhan APD, fasilitas kebersihan tangan, pengelolaan limbah, dan rekap hasil supervisi per unit.'
  },
  'fasilitas': {
    badge: 'Manajemen Fasilitas & Keselamatan',
    title: 'Fasilitas & IPSRS (MFK)',
    desc: 'Pelaporan kerusakan sarana prasarana dan pemantauan respon perbaikan unit.',
    type: 'apps',
    cat: 'fasilitas'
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

const workspaceEl = document.getElementById('workspace-container');
const searchInput = document.getElementById('search-input');
const modal = document.getElementById('app-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalExtLink = document.getElementById('modal-ext-link');
let currentSection = 'all-apps';

function setTheme(themeName) {
  document.documentElement.setAttribute('data-theme', themeName);
  localStorage.setItem('cikmed_launcher_theme', themeName);
  document.querySelectorAll('[data-theme-btn]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.themeBtn === themeName);
  });
}

function loadLiquidWallpaper() {
  const candidates = ['/bg/bg.jpg', '/bg/bg.png', '/bg/bg.webp', '/bg/bg.jpeg'];
  function tryNext(index) {
    if (index >= candidates.length) return;
    const img = new Image();
    img.onload = () => {
      const bgValue = `linear-gradient(rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.22)), url('${candidates[index]}')`;
      document.documentElement.style.setProperty('--liquid-wallpaper', bgValue);
      const orbs = document.querySelector('.liquid-orbs');
      if (orbs) orbs.style.display = 'none';
    };
    img.onerror = () => tryNext(index + 1);
    img.src = candidates[index];
  }
  tryNext(0);
}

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
          <p class="text-xs font-bold text-white">Aktifkan Notifikasi & Suara Bel MFK</p>
          <p class="text-[11px] text-slate-300 mt-0.5 leading-relaxed">Izinkan notifikasi browser agar komputer ini otomatis berbunyi saat ada laporan kerusakan baru masuk.</p>
        </div>
      </div>
      <div class="flex items-center justify-end gap-2 pt-1">
        <button type="button" id="btn-dismiss-notif" class="px-3 py-1.5 rounded-xl text-[11px] font-semibold text-slate-300 hover:bg-white/10">Nanti Saja</button>
        <button type="button" id="btn-allow-notif" class="px-4 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-[11px] font-extrabold shadow-md">Izinkan Notifikasi</button>
      </div>
    `;

    container.appendChild(banner);
    if (typeof lucide !== 'undefined') lucide.createIcons();

    document.getElementById('btn-dismiss-notif').onclick = () => banner.remove();

    document.getElementById('btn-allow-notif').onclick = async () => {
      unlockPortalAudio();
      const permission = await Notification.requestPermission();
      banner.remove();

      if (permission === 'granted') {
        playSoftChime();
        new Notification('Notifikasi MFK RS Cikarang Medika Aktif', {
          body: 'Komputer ini akan otomatis berbunyi saat ada tiket kerusakan baru.',
          icon: '/bg/kop_surat.png',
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
    const isFresh = (Date.now() - raw.ts) < 25000; // Berlaku 25 detik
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
      return incomingDelta; // Bukan kiriman PC ini -> bunyikan semua
    }
    const remainingOther = Math.max(0, incomingDelta - raw.count);
    localStorage.removeItem(key);
    return remainingOther; // Jika 0 berarti murni kiriman PC ini sendiri -> hening
  } catch (e) {
    return incomingDelta;
  }
}

function notifyIncomingPortalEvent({ moduleKey, incomingDelta, title, detailText, onClickAction }) {
  // Hitung berapa data baru yang benar-benar berasal dari PC/HP orang lain
  const externalCount = consumeSelfSubmission(moduleKey, incomingDelta);
  if (externalCount <= 0) return;

  // Cegah suara double jika PC membuka lebih dari 1 tab portal
  const now = Date.now();
  const lastPlayed = Number(localStorage.getItem('cikmed_last_audio_ts') || 0);
  if (now - lastPlayed >= 3500) {
    localStorage.setItem('cikmed_last_audio_ts', String(now));
    playSoftChime();
  }

  // Munculkan Toast di dalam web
  showToast(`${title}: ${detailText}`, 'rose');

  // Munculkan Banner Push Notification Windows/HP (silent: true agar suara tunggal dari MP3)
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const notif = new Notification(title, {
        body: detailText,
        icon: '/bg/kop_surat.png',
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

window.addEventListener('DOMContentLoaded', initPushNotificationPrompt);

function showToast(msg, color = 'teal') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  const badgeBg = color === 'rose' ? 'bg-rose-500' : 'bg-teal-600';
  toast.className = 'pointer-events-auto bg-white/95 backdrop-blur-xl border border-slate-200 shadow-2xl rounded-2xl p-3.5 flex items-center gap-3 text-slate-800 modal-animate';
  toast.innerHTML = `<span class="w-2.5 h-2.5 rounded-full ${badgeBg} shrink-0"></span><p class="text-xs font-semibold leading-snug">${msg}</p>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

function toggleSidebar(open) {
  const sidebar = document.getElementById('main-sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (open) {
    sidebar.classList.remove('-translate-x-full');
    backdrop.classList.remove('hidden');
  } else {
    sidebar.classList.add('-translate-x-full');
    backdrop.classList.add('hidden');
  }
}

function selectSection(sectionKey) {
  currentSection = sectionKey;
  const meta = SECTION_META[sectionKey];

  const activeNavKey = (sectionKey === 'mfk-workspace' || sectionKey === 'kebersihan-workspace')
    ? 'fasilitas'
    : (sectionKey === 'ipcn-workspace' ? 'mutu'
    : (sectionKey === 'ranap-workspace' ? 'pelayanan'
    : (sectionKey === 'casemix-workspace' ? 'casemix'
    : (sectionKey === 'rekred-workspace' ? 'kredensialing'
    : ((sectionKey === 'hr-workspace' || sectionKey === 'notulensi-workspace') ? 'sdm' : sectionKey)))));
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.classList.toggle('active', el.dataset.nav === activeNavKey);
  });

  document.getElementById('breadcrumb-current').textContent = meta.title;
  document.getElementById('section-badge').textContent = meta.badge;
  document.getElementById('section-title').textContent = meta.title;
  document.getElementById('section-desc').textContent = meta.desc;
  document.getElementById('global-search-wrapper').style.display =
    (sectionKey === 'mfk-workspace' || sectionKey === 'kebersihan-workspace' || sectionKey === 'ipcn-workspace' || sectionKey === 'ranap-workspace' || sectionKey === 'casemix-workspace' || sectionKey === 'rekred-workspace' || sectionKey === 'hr-workspace' || sectionKey === 'notulensi-workspace' || sectionKey === 'server-lokal') ? 'none' : 'block';
  toggleSidebar(false);

  renderContent();
}

function copyServerPath(pathText) {
  navigator.clipboard.writeText(pathText);
  showToast(`Path server disalin: ${pathText}`, 'teal');
}

function checkRadminConnection(baseUrl = 'http://26.101.65.134', timeoutMs = 3000) {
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
    await checkRadminConnection('http://26.101.65.134', 3000);
    showToast('Radmin VPN terhubung! Membuka File Server RS...', 'teal');
    window.open(targetUrl, '_blank');
  } catch (err) {
    showRadminWarningModal(targetUrl);
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = originalHtml;
      lucide.createIcons();
    }
  }
}

function showRadminWarningModal(targetUrl) {
  modal.classList.remove('hidden');
  modalExtLink.href = targetUrl;
  modalExtLink.classList.remove('hidden');
  modalTitle.textContent = 'Koneksi Server Lokal Gagal (No Connection)';
  modalBody.innerHTML = `<div class="p-7 bg-white text-center"><div class="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4 shadow-inner"><i data-lucide="wifi-off" class="w-7 h-7"></i></div><h4 class="text-base font-bold text-slate-800">Radmin VPN Belum Nyala atau Tidak Terhubung</h4><p class="text-xs text-slate-500 max-w-md mx-auto mt-1.5 leading-relaxed">Server berkas berada di jaringan privat <b>26.101.65.134</b> dan tidak dapat dijangkau dari koneksi internet biasa.</p><div class="mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-left max-w-md mx-auto space-y-2 text-xs text-slate-700"><p class="font-bold text-slate-800">Langkah Mengatasi:</p><p>1. Pastikan aplikasi <b>Radmin VPN</b> di komputer/laptop sudah dibuka dan tombol power dalam kondisi <b>ON (Biru/Aktif)</b>.</p><p>2. Pastikan status jaringan RS Cikarang Medika di Radmin VPN sudah <b>Online</b>.</p><p>3. Periksa kembali koneksi internet (Wi-Fi / LAN) komputer Anda.</p></div><div class="mt-6 flex items-center justify-center gap-2.5"><button onclick="closeModal()" class="ios-btn sec-btn px-4 py-2.5 rounded-xl text-xs font-semibold">Tutup</button><button onclick="closeModal(); openRadminServer('${targetUrl}')" class="ios-btn px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 flex items-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i><span>Coba Hubungkan Lagi</span></button></div></div>`;
  lucide.createIcons();
}

function renderContent() {
  updateSidebarAppCounts();
  const keyword = searchInput.value.toLowerCase();
  const meta = SECTION_META[currentSection];

  if (meta.type === 'mfk-workspace') {
    renderMfkWorkspace();
    return;
  }
  if (meta.type === 'ipcn-workspace') {
    renderIpcnWorkspace();
    return;
  }
  if (meta.type === 'hr-workspace') {
    renderHrWorkspace();
    return;
  }
  if (meta.type === 'notulensi-workspace') {
    renderNotulensiWorkspace();
    return;
  }
  if (meta.type === 'kebersihan-workspace') {
    renderKebersihanWorkspace();
    return;
  }
  if (meta.type === 'nas-embed') {
    renderNasWorkspace();
    return;
  }
  if (meta.type === 'ranap-workspace') {
    renderRanapWorkspace();
    return;
  }
  if (meta.type === 'rekred-workspace') {
    renderRekredWorkspace();
    return;
  }
  if (meta.type === 'casemix-workspace') {
    renderCasemixWorkspace(workspaceEl);
    return;
  }

  if (meta.type === 'apps') {
    const filtered = APPS_DATA.filter(app => {
      const matchCat = meta.cat === 'all' || app.category === meta.cat;
      const matchText = app.title.toLowerCase().includes(keyword) ||
                        app.subtitle.toLowerCase().includes(keyword) ||
                        app.description.toLowerCase().includes(keyword);
      return matchCat && matchText;
    });

    const cardsHtml = filtered.map((app, index) => {
      let actionButtons = '';

      if (app.isMfkApp) {
        const pendingCount = mfkState.stats.menunggu || 0;
        const pendingBadge = pendingCount > 0 ? `<span class="ml-1 px-1.5 py-0.5 rounded-full bg-white/25 text-[10px] font-bold">${pendingCount} Baru</span>` : '';
        actionButtons = `<button onclick="openMfkWorkspace('form-unit')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 flex items-center justify-center gap-1.5 shadow-md shadow-rose-600/25"><i data-lucide="plus-circle" class="w-3.5 h-3.5"></i><span>Lapor Rusak</span></button><button onclick="openMfkWorkspace('dashboard')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1 shadow-md"><i data-lucide="activity" class="w-3.5 h-3.5 text-teal-400"></i><span>Dashboard</span>${pendingBadge}</button>`;
      } else if (app.isKebersihanApp) {
        actionButtons = `<button onclick="openKebersihanWorkspace('form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i><span>Isi Ceklis Jumat</span></button><button onclick="openKebersihanWorkspace('riwayat')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="printer" class="w-3.5 h-3.5 text-emerald-400"></i><span>Riwayat & Print</span></button>`;
      } else if (app.isIpcnApp) {
        actionButtons = `<button onclick="openIpcnWorkspace('form')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i><span>Isi Supervisi</span></button><button onclick="openIpcnWorkspace('dashboard')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-md"><i data-lucide="bar-chart-2" class="w-3.5 h-3.5 text-teal-400"></i><span>Dashboard</span></button>`;
      } else if (app.isRanapApp) {
        actionButtons = `<button onclick="openRanapWorkspace()" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 flex items-center justify-center gap-1.5 shadow-md shadow-cyan-600/25"><i data-lucide="activity" class="w-3.5 h-3.5"></i><span>Dashboard Ranap</span></button><a href="${app.sheetUrl}" target="_blank" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center" title="Buka Spreadsheet Asli"><i data-lucide="table" class="w-3.5 h-3.5 text-emerald-500"></i></a>`;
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

      return `<div style="animation-delay: ${index * 45}ms" class="card-animate glass-card rounded-3xl p-5 flex flex-col justify-between"><div><div class="flex items-start justify-between gap-3 mb-4"><div class="app-icon-box w-12 h-12 rounded-2xl ${app.iconBg} text-white flex items-center justify-center shrink-0"><i data-lucide="${app.icon}" class="w-6 h-6"></i></div><span class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${app.badgeColor}">${app.badge}</span></div><h3 class="text-base font-bold leading-snug" style="color: var(--text-primary)">${app.title}</h3><p class="text-xs font-medium mt-0.5" style="color: var(--text-accent)">${app.subtitle}</p><p class="text-xs mt-2.5 leading-relaxed" style="color: var(--text-muted)">${app.description}</p></div><div class="mt-5 pt-4 card-divider flex items-center gap-2">${actionButtons}</div></div>`;
    }).join('');

    workspaceEl.innerHTML = `<div id="content-grid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">${cardsHtml}</div>`;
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
      } else if (doc.requiresRadmin) {
        actionBtnHtml = `<button onclick="openRadminServer('${doc.docUrl}', this)" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="globe" class="w-3.5 h-3.5"></i><span>Buka File Server</span></button><button onclick="copyServerPath('${escapedPath}')" title="Salin Alamat URL" class="ios-btn sec-btn py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center"><i data-lucide="copy" class="w-3.5 h-3.5"></i></button>`;
      } else if (hasLink) {
        actionBtnHtml = `<a href="${doc.docUrl}" target="_blank" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/20"><i data-lucide="folder-open" class="w-3.5 h-3.5"></i><span>Buka Direktori</span></a>`;
      } else {
        actionBtnHtml = `<button onclick="copyServerPath('${escapedPath}')" class="ios-btn flex-1 py-2.5 px-3 rounded-xl bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700 flex items-center justify-center gap-1.5 shadow-sm"><i data-lucide="hard-drive" class="w-3.5 h-3.5"></i><span>Salin Path Lokal</span></button>`;
      }

      return `<div style="animation-delay: ${index * 45}ms" class="card-animate glass-card rounded-3xl p-5 flex flex-col justify-between"><div><div class="flex items-start justify-between gap-3 mb-4"><div class="app-icon-box w-12 h-12 rounded-2xl ${doc.iconBg} text-white flex items-center justify-center shrink-0"><i data-lucide="${doc.icon}" class="w-6 h-6"></i></div><span class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${doc.badgeColor}">${doc.sourceType}</span></div><h3 class="text-base font-bold leading-snug" style="color: var(--text-primary)">${doc.title}</h3><p class="text-xs font-medium mt-0.5" style="color: var(--text-accent)">${doc.subtitle}</p><p class="text-xs mt-2.5 leading-relaxed" style="color: var(--text-muted)">${doc.description}</p><div class="mt-3 px-2.5 py-1.5 rounded-xl bg-slate-500/10 border border-slate-400/20 flex items-center justify-between gap-2"><code class="text-[10px] truncate font-mono" style="color: var(--text-secondary)">${doc.pathInfo}</code><button onclick="copyServerPath('${escapedPath}')" title="Salin Alamat" class="shrink-0 p-1 rounded-lg hover:bg-slate-400/20" style="color: var(--text-primary)"><i data-lucide="copy" class="w-3 h-3"></i></button></div></div><div class="mt-4 pt-4 card-divider flex items-center gap-2">${actionBtnHtml}</div></div>`;
    }).join('');

    workspaceEl.innerHTML = `<div id="content-grid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">${docsHtml}</div>`;
  }

  lucide.createIcons();
}

function updateSidebarAppCounts() {
  if (typeof APPS_DATA === 'undefined') return;

  const setCount = (elId, total) => {
    const el = document.getElementById(elId);
    if (el) el.textContent = total;
  };

  setCount('count-all', APPS_DATA.length);
  setCount('count-mutu', APPS_DATA.filter(app => app.category === 'mutu').length);
  setCount('count-pelayanan', APPS_DATA.filter(app => app.category === 'pelayanan').length);
  setCount('count-sdm', APPS_DATA.filter(app => app.category === 'sdm').length);
  setCount('count-casemix', APPS_DATA.filter(app => app.category === 'casemix').length);
}

async function renderNasWorkspace() {
  const targetUrl = 'http://26.101.65.134/login?redirect=/files/';

  workspaceEl.innerHTML = `<div class="glass-card no-lift rounded-3xl p-10 text-center max-w-xl mx-auto"><div class="w-12 h-12 rounded-2xl bg-teal-500/15 text-teal-600 flex items-center justify-center mx-auto mb-3 animate-pulse"><i data-lucide="wifi" class="w-6 h-6"></i></div><h3 class="text-base font-bold" style="color: var(--text-primary)">Menghubungkan ke File Server RS...</h3><p class="text-xs mt-1" style="color: var(--text-muted)">Memeriksa koneksi jaringan Radmin VPN (26.101.65.134)...</p></div>`;
  lucide.createIcons();

  try {
    await checkRadminConnection('http://26.101.65.134', 3000);

    workspaceEl.innerHTML = `<div class="glass-card no-lift rounded-3xl p-8 text-center max-w-xl mx-auto">
      <div class="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto mb-4">
        <i data-lucide="hard-drive" class="w-7 h-7"></i>
      </div>
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 text-xs font-bold mb-3">
        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>Radmin VPN Terhubung (26.101.65.134)</span>
      </div>
      <h3 class="text-lg font-bold" style="color: var(--text-primary)">File Server Utama RS Siap Diakses</h3>
      <p class="text-xs mt-1.5 leading-relaxed" style="color: var(--text-muted)">
        Demi keamanan sesi token <b>FileBrowser Quantum</b>, halaman login dibuka pada tab browser penuh agar cookie autentikasi tidak diblokir oleh kebijakan iframe.
      </p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <a href="${targetUrl}" target="_blank" class="ios-btn px-6 py-3 rounded-2xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 flex items-center gap-2 shadow-lg shadow-teal-600/25">
          <i data-lucide="external-link" class="w-4 h-4"></i>
          <span>Buka FileBrowser Quantum Sekarang</span>
        </a>
        <button onclick="copyServerPath('${targetUrl}')" class="ios-btn sec-btn px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
          <span>Salin URL</span>
        </button>
      </div>
    </div>`;
  } catch (err) {
    workspaceEl.innerHTML = `<div class="glass-card no-lift rounded-3xl p-8 text-center max-w-xl mx-auto"><div class="w-14 h-14 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto mb-4"><i data-lucide="wifi-off" class="w-7 h-7"></i></div><h3 class="text-lg font-bold" style="color: var(--text-primary)">Radmin VPN Belum Nyala atau Tidak Terhubung</h3><p class="text-xs mt-1.5 leading-relaxed" style="color: var(--text-muted)">Direktori berkas berada di IP privat <b>26.101.65.134</b> dan tidak dapat dimuat tanpa koneksi Radmin VPN yang aktif.</p><div class="mt-5 p-4 rounded-2xl bg-slate-500/10 border border-slate-400/20 text-left space-y-2 text-xs" style="color: var(--text-secondary)"><p class="font-bold" style="color: var(--text-primary)">Langkah Mengatasi:</p><p>1. Buka aplikasi <b>Radmin VPN</b> di komputer Anda, lalu klik tombol <b>Power (ON)</b> hingga berwarna biru.</p><p>2. Pastikan jaringan <b>RS Cikarang Medika</b> di daftar Radmin berstatus <b>Online</b>.</p><p>3. Pastikan koneksi internet (Wi-Fi / LAN) komputer Anda aktif, lalu klik tombol di bawah.</p></div><div class="mt-6 flex flex-wrap items-center justify-center gap-2.5"><button onclick="renderNasWorkspace()" class="ios-btn px-5 py-2.5 rounded-2xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 flex items-center gap-1.5 shadow-md shadow-teal-600/25"><i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i><span>Cek Koneksi & Muat Ulang</span></button><a href="${targetUrl}" target="_blank" class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5"><span>Paksa Buka Tab Baru</span><i data-lucide="external-link" class="w-3.5 h-3.5"></i></a></div></div>`;
  }

  lucide.createIcons();
}

function getKopSuratHtml() {
  const kopUrl = new URL('bg/kop_surat.png', window.location.href).href;
  return `<div style="width:100%; text-align:center; margin-bottom:10px;"><img src="${kopUrl}" alt="Kop Surat RS Cikarang Medika" style="width:100%; max-height:155px; object-fit:contain; display:block; margin:0 auto;"></div>`;
}

searchInput.addEventListener('input', renderContent);

function openAppAction(appId, mode) {
  const app = APPS_DATA.find(a => a.id === appId);
  if (!app) return;

  modal.classList.remove('hidden');
  modalTitle.textContent = app.title;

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
  lucide.createIcons();
}

function closeModal() {
  modal.classList.add('hidden');
  modalBody.innerHTML = '';
}

function updateClock() {
  const now = new Date();
  const options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
  document.querySelector('#live-clock span').textContent = now.toLocaleDateString('id-ID', options) + ' WIB';
}