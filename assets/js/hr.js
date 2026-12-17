let hrState = {
  qrModalOpen: false,
  qrSessionToken: '',
  qrPollingTimer: null,
  mobileTtdMode: null,
  viewMode: 'form', // 'form' | 'hrd'
  selectedForm: '',
  ttdCanvas: null,
  ttdCtx: null,
  isDrawing: false,
  hasSignature: false,
  submitting: false,
  lastResult: null,
  // State TTD HRD
  hrdTtdCanvas: null,
  hrdTtdCtx: null,
  hrdIsDrawing: false,
  hrdHasSignature: false,
  hrdQrMode: false,
  // State Dashboard HRD
  allRecords: [],
  loadingDashboard: false,
  dashboardError: '',
  filterFormType: 'all',
  filterJenisCuti: 'all',
  filterUnit: 'all',
  filterStatus: 'all',
  filterTglDari: '',
  filterTglSampai: '',
  filterKeyword: '',
  selectedDetailRecord: null,
  updatingStatusId: '',
  deletingRecordId: '',
  deleteModalRecord: null,
  deleteAuthInput: '',
  detailAuthRecord: null,
  detailAuthInput: ''
};

const HR_UNITS = [
  'Front Office', 'Kasir/adm', 'Farmasi', 'Gudang Farmasi', 'Laboratorium',
  'PIPP', 'Poliklinik', 'VK', 'OK', 'Radiologi', 'Rekam Medis', 'CSSD',
  'IGD', 'Ranap As-syifa', 'Ranap Ar-rahman', 'Ruang Intensif', 'Ruang KBBL',
  'Staff IT', 'Staff PPI', 'Staff MUTU', 'Staff Kesling', 'Staff Keuangan', 'Staff Casemix'
];

const HR_FORM_OPTIONS = [
  { value: 'cuti_pegawai', sheet: 'Cuti_Pegawai', label: '1. Izin Cuti Pegawai', short: 'Cuti Pegawai', badge: 'bg-sky-500/15 text-sky-700 border-sky-500/30' },
  { value: 'cuti_dokter', sheet: 'Cuti_Dokter', label: '2. Izin Cuti Dokter', short: 'Cuti Dokter', badge: 'bg-indigo-500/15 text-indigo-700 border-indigo-500/30' },
  { value: 'telat_pegawai', sheet: 'Telat_Pegawai', label: '3. Izin Terlambat Pegawai', short: 'Telat Pegawai', badge: 'bg-amber-500/15 text-amber-700 border-amber-500/30' },
  { value: 'telat_dokter', sheet: 'Telat_Dokter', label: '4. Izin Terlambat Dokter', short: 'Telat Dokter', badge: 'bg-orange-500/15 text-orange-700 border-orange-500/30' },
  { value: 'jadwal_dokter', sheet: 'Jadwal_Dokter', label: '5. Pengajuan Perubahan Jadwal Praktek Dokter', short: 'Jadwal Dokter', badge: 'bg-purple-500/15 text-purple-700 border-purple-500/30' },
  { value: 'resign_pegawai', sheet: 'Resign_Pegawai', label: '6. Pengunduran Diri / Resign Pegawai', short: 'Resign Pegawai', badge: 'bg-rose-500/15 text-rose-700 border-rose-500/30' },
  { value: 'resign_dokter', sheet: 'Resign_Dokter', label: '7. Pengunduran Diri / Resign Dokter', short: 'Resign Dokter', badge: 'bg-red-500/15 text-red-700 border-red-500/30' }
];

const HR_JENIS_CUTI_LIST = [
  'Cuti Tahunan',
  'Cuti Sakit',
  'Cuti Melahirkan',
  'Cuti Alasan Penting'
];

// Bersihkan sisa sandi lama dari sessionStorage jika sebelumnya sempat tersimpan
try { sessionStorage.removeItem('cikmed_hrd_pin'); } catch (e) {}

function openHrWorkspace(modeOrForm = 'form') {
  if (modeOrForm === 'hrd' || modeOrForm === 'dashboard') {
    hrState.viewMode = 'hrd';
  } else {
    hrState.viewMode = 'form';
    hrState.selectedForm = modeOrForm === 'form' ? '' : modeOrForm;
  }
  hrState.lastResult = null;
  selectSection('hr-workspace');
}

function switchHrViewMode(mode) {
  hrState.viewMode = mode;
  renderHrWorkspace();
}

function selectHrForm(val) {
  hrState.selectedForm = val;
  hrState.lastResult = null;
  renderHrWorkspace();
}

function escapeHrHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeHrDateIso(rawVal) {
  if (!rawVal) return '';
  const str = String(rawVal).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${String(dmyMatch[2]).padStart(2, '0')}-${String(dmyMatch[1]).padStart(2, '0')}`;
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const dd = String(parsed.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return '';
}

function formatHrDateDisplay(rawVal) {
  const iso = normalizeHrDateIso(rawVal);
  if (!iso) return rawVal ? String(rawVal) : '-';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function parseHrTimestampSortKey(tsStr) {
  if (!tsStr) return 0;
  const m = String(tsStr).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/);
  if (m) {
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5]), Number(m[6])).getTime();
  }
  const t = Date.parse(tsStr);
  return isNaN(t) ? 0 : t;
}

function mapSheetRowToHrRecord(row, sheetName) {
  const formMeta = HR_FORM_OPTIONS.find(f => f.sheet === sheetName) || {
    value: sheetName.toLowerCase(),
    sheet: sheetName,
    label: sheetName,
    short: sheetName,
    badge: 'bg-slate-500/15 text-slate-700 border-slate-500/30'
  };

  const namaPemohon = row['Nama Pegawai'] || row['Nama Dokter'] || '-';
  const unitAtauPoli = row['Unit / Bagian'] || row['Poliklinik / Spesialis'] || '-';
  const noHp = row['No. WhatsApp'] || '-';
  const timestamp = row['Timestamp'] || '';
  const tglPengajuanIso = normalizeHrDateIso(timestamp);
  const jenisCuti = row['Jenis Cuti'] || (sheetName === 'Cuti_Dokter' ? 'Cuti Dokter' : '-');
  const status = row['Status'] || 'Menunggu Approval';
  const pdfUrl = (row['Link PDF'] && row['Link PDF'] !== '-') ? row['Link PDF'] : '';
  const lampiranUrl = (row['Lampiran Berkas'] && row['Lampiran Berkas'] !== '-') ? row['Lampiran Berkas'] : '';

  let tglMulaiIso = '';
  let periodeText = '-';
  let alasan = '-';
  let keteranganTambahan = '-';

  if (sheetName === 'Cuti_Pegawai') {
    const m = row['Tanggal Mulai'] || '';
    const s = row['Tanggal Selesai'] || '';
    const hr = row['Total Hari'] || '';
    tglMulaiIso = normalizeHrDateIso(m);
    periodeText = `${formatHrDateDisplay(m)} s/d ${formatHrDateDisplay(s)}${hr ? ` (${hr} hr)` : ''}`;
    alasan = row['Alasan Cuti'] || '-';
    keteranganTambahan = row['Pegawai Pengganti'] ? `Pengganti: ${row['Pegawai Pengganti']}` : '-';
  } else if (sheetName === 'Cuti_Dokter') {
    const m = row['Tanggal Mulai Cuti'] || '';
    const s = row['Tanggal Selesai Cuti'] || '';
    tglMulaiIso = normalizeHrDateIso(m);
    periodeText = `${formatHrDateDisplay(m)} s/d ${formatHrDateDisplay(s)}`;
    alasan = row['Alasan / Keperluan'] || '-';
    const pengganti = row['Dokter Pengganti'] || '-';
    const pasien = row['Tindakan Pasien Terjadwal'] || '';
    keteranganTambahan = `Pengganti: ${pengganti}${pasien ? ` • Pasien: ${pasien}` : ''}`;
  } else if (sheetName === 'Telat_Pegawai') {
    const tgl = row['Tanggal Kejadian'] || '';
    tglMulaiIso = normalizeHrDateIso(tgl);
    periodeText = `${formatHrDateDisplay(tgl)} (${row['Shift Kerja'] || '-'} | ${row['Jam Seharusnya'] || '?'} → ${row['Jam Aktual Tiba'] || '?'})`;
    alasan = row['Alasan Keterlambatan'] || '-';
  } else if (sheetName === 'Telat_Dokter') {
    const tgl = row['Tanggal Praktek'] || '';
    tglMulaiIso = normalizeHrDateIso(tgl);
    periodeText = `${formatHrDateDisplay(tgl)} (${row['Jam Praktek Seharusnya'] || '?'} → Est. ${row['Estimasi Jam Tiba'] || '?'})`;
    alasan = row['Alasan Keterlambatan'] || '-';
    keteranganTambahan = row['Instruksi ke Front Office / Poli'] ? `Instruksi FO: ${row['Instruksi ke Front Office / Poli']}` : '-';
  } else if (sheetName === 'Jadwal_Dokter') {
    const tgl = row['Tanggal Mulai Berlaku'] || '';
    tglMulaiIso = normalizeHrDateIso(tgl);
    periodeText = `Mulai ${formatHrDateDisplay(tgl)} (${row['Jenis Perubahan'] || '-'})`;
    alasan = row['Alasan Perubahan'] || '-';
    keteranganTambahan = `${row['Hari & Jam Lama'] || '-'} ➔ ${row['Hari & Jam Baru'] || '-'}`;
  } else if (sheetName === 'Resign_Pegawai') {
    const tgl = row['Tanggal Efektif Resign'] || '';
    tglMulaiIso = normalizeHrDateIso(tgl);
    periodeText = `Efektif: ${formatHrDateDisplay(tgl)}`;
    alasan = row['Alasan Pengunduran Diri'] || '-';
    keteranganTambahan = row['Serah Terima Pekerjaan / Aset'] ? `Serah Terima: ${row['Serah Terima Pekerjaan / Aset']}` : '-';
  } else if (sheetName === 'Resign_Dokter') {
    const tgl = row['Tanggal Efektif Berhenti Praktek'] || '';
    tglMulaiIso = normalizeHrDateIso(tgl);
    periodeText = `Efektif: ${formatHrDateDisplay(tgl)}`;
    alasan = row['Alasan Pengunduran Diri'] || '-';
    keteranganTambahan = row['Penanganan Pasien / Serah Terima Medis'] ? `Medis: ${row['Penanganan Pasien / Serah Terima Medis']}` : '-';
  }

  return {
    uid: `${sheetName}_${row._rowIndex}`,
    sheetName,
    rowIndex: Number(row._rowIndex),
    raw: row,
    jenisForm: formMeta.value,
    formMeta,
    namaPemohon,
    noHp,
    unitAtauPoli,
    jenisCuti,
    timestamp,
    sortTs: parseHrTimestampSortKey(timestamp),
    tglPengajuanIso,
    tglMulaiIso,
    periodeText,
    alasan,
    keteranganTambahan,
    status,
    pdfUrl,
    lampiranUrl
  };
}

async function fetchHrDashboardData(showSuccessToast = false) {
  if (typeof HR_API_URL === 'undefined' || !HR_API_URL || HR_API_URL.includes('TEMPEL_URL')) {
    hrState.dashboardError = 'HR_API_URL di assets/js/config.js belum diisi.';
    renderHrWorkspace();
    return;
  }

  hrState.loadingDashboard = true;
  hrState.dashboardError = '';
  renderHrWorkspace();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(`${HR_API_URL}?action=getAll&t=${Date.now()}`, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch (e) {
      throw new Error('Respon Apps Script bukan JSON valid. Pastikan Web App HR sudah di-deploy ke New Version dengan akses "Anyone".');
    }

    if (!json || json.success === false) {
      throw new Error(json?.error || 'Gagal membaca data dari Apps Script.');
    }

    const grouped = json.data || {};
    const combined = [];

    if (Array.isArray(grouped)) {
      grouped.forEach((r, idx) => combined.push(mapSheetRowToHrRecord(r, r._sheetName || 'Cuti_Pegawai', idx)));
    } else {
      Object.keys(grouped).forEach(sheetName => {
        const rows = Array.isArray(grouped[sheetName]) ? grouped[sheetName] : [];
        rows.forEach(r => combined.push(mapSheetRowToHrRecord(r, sheetName)));
      });
    }

    combined.sort((a, b) => b.sortTs - a.sortTs);
    hrState.allRecords = combined;

    if (showSuccessToast) {
      showToast(`Data HRD berhasil dimuat (${combined.length} pengajuan).`, 'teal');
    }
  } catch (err) {
    clearTimeout(timeoutId);
    hrState.dashboardError = err.name === 'AbortError'
      ? 'Waktu koneksi habis (timeout 15 detik). Periksa URL HR_API_URL atau koneksi internet.'
      : 'Gagal memuat data HRD: ' + err.message;
  } finally {
    hrState.loadingDashboard = false;
    renderHrWorkspace();
  }
}

function openHrDeleteModal(uid) {
  const rec = hrState.allRecords.find(r => r.uid === uid);
  if (!rec) return;
  hrState.deleteModalRecord = rec;
  hrState.deleteAuthInput = '';
  renderHrWorkspace();
  setTimeout(() => {
    const inp = document.getElementById('hr-delete-auth-input');
    if (inp) inp.focus();
  }, 30);
}

function closeHrDeleteModal() {
  if (hrState.deletingRecordId) return;
  hrState.deleteModalRecord = null;
  hrState.deleteAuthInput = '';
  renderHrWorkspace();
}

async function confirmDeleteHrRecord(event) {
  if (event) event.preventDefault();
  const rec = hrState.deleteModalRecord;
  if (!rec) return;

  const inp = document.getElementById('hr-delete-auth-input');
  const kode = (inp ? inp.value : hrState.deleteAuthInput).trim();

  if (!kode) {
    showToast('Masukkan sandi HRD terlebih dahulu.', 'rose');
    if (inp) inp.focus();
    return;
  }

  if (kode !== 'hrd2026') {
    showToast('Sandi HRD salah! Gunakan sandi otorisasi HRD.', 'rose');
    hrState.deleteAuthInput = '';
    if (inp) {
      inp.value = '';
      inp.focus();
    }
    return;
  }

  hrState.deletingRecordId = rec.uid;
  renderHrWorkspace();

  try {
    const res = await fetch(HR_API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'deleteRow',
        pin: kode,
        authCode: kode,
        sheetName: rec.sheetName,
        rowIndex: Number(rec.rowIndex)
      })
    });
    const json = await res.json();
    if (!json || json.success === false) {
      throw new Error(json?.error || 'Gagal menghapus data.');
    }

    if (hrState.selectedDetailRecord && hrState.selectedDetailRecord.uid === rec.uid) {
      hrState.selectedDetailRecord = null;
    }
    hrState.deleteModalRecord = null;
    hrState.deleteAuthInput = '';

    showToast(json.message || `Data "${rec.namaPemohon}" berhasil dihapus.`, 'rose');
    await fetchHrDashboardData(false);
  } catch (err) {
    showToast('Gagal menghapus data: ' + err.message, 'rose');
  } finally {
    hrState.deletingRecordId = '';
    renderHrWorkspace();
  }
}

function getFilteredHrRecords() {
  return hrState.allRecords.filter(rec => {
    if (hrState.filterFormType !== 'all') {
      if (hrState.filterFormType === 'telat_all') {
        if (!rec.jenisForm.startsWith('telat_')) return false;
      } else if (hrState.filterFormType === 'resign_all') {
        if (!rec.jenisForm.startsWith('resign_')) return false;
      } else if (rec.jenisForm !== hrState.filterFormType) {
        return false;
      }
    }

    if (hrState.filterJenisCuti !== 'all') {
      if (rec.jenisCuti.toLowerCase() !== hrState.filterJenisCuti.toLowerCase()) return false;
    }

    if (hrState.filterUnit !== 'all') {
      if (rec.unitAtauPoli.toLowerCase() !== hrState.filterUnit.toLowerCase()) return false;
    }

    if (hrState.filterStatus !== 'all') {
      if (rec.status.toLowerCase() !== hrState.filterStatus.toLowerCase()) return false;
    }

    const refDate = rec.tglPengajuanIso || rec.tglMulaiIso;
    if (hrState.filterTglDari && (!refDate || refDate < hrState.filterTglDari)) return false;
    if (hrState.filterTglSampai && (!refDate || refDate > hrState.filterTglSampai)) return false;

    if (hrState.filterKeyword) {
      const kw = hrState.filterKeyword.toLowerCase();
      const hay = `${rec.namaPemohon} ${rec.unitAtauPoli} ${rec.formMeta.short} ${rec.jenisCuti} ${rec.alasan} ${rec.keteranganTambahan}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
}

function updateHrFilter(key, val) {
  hrState[key] = val;
  renderHrWorkspace();
}

function resetHrDashboardFilters() {
  hrState.filterFormType = 'all';
  hrState.filterJenisCuti = 'all';
  hrState.filterUnit = 'all';
  hrState.filterStatus = 'all';
  hrState.filterTglDari = '';
  hrState.filterTglSampai = '';
  hrState.filterKeyword = '';
  renderHrWorkspace();
}

function openHrRecordDetailModal(uid) {
  const rec = hrState.allRecords.find(r => r.uid === uid);
  if (!rec) return;

  hrState.detailAuthRecord = rec;
  hrState.detailAuthInput = '';
  renderHrWorkspace();
  setTimeout(() => {
    const inp = document.getElementById('hr-detail-auth-input');
    if (inp) inp.focus();
  }, 30);
}

function closeHrDetailAuthModal() {
  hrState.detailAuthRecord = null;
  hrState.detailAuthInput = '';
  renderHrWorkspace();
}

function confirmOpenHrDetail(event) {
  if (event) event.preventDefault();
  const rec = hrState.detailAuthRecord;
  if (!rec) return;

  const inp = document.getElementById('hr-detail-auth-input');
  const kode = (inp ? inp.value : hrState.detailAuthInput).trim();

  if (!kode) {
    showToast('Masukkan sandi HRD terlebih dahulu.', 'rose');
    if (inp) inp.focus();
    return;
  }

  if (kode !== 'hrd2026') {
    showToast('Sandi HRD salah! Akses detail & update status hanya untuk HRD.', 'rose');
    hrState.detailAuthInput = '';
    if (inp) {
      inp.value = '';
      inp.focus();
    }
    return;
  }

  hrState.detailAuthInput = '';
  hrState.detailAuthRecord = null;
  hrState.selectedDetailRecord = rec;
  hrState.hrdHasSignature = false;
  renderHrWorkspace();
  setTimeout(initHrdCanvas, 40);
}

function closeHrRecordDetailModal() {
  hrState.selectedDetailRecord = null;
  hrState.detailAuthInput = '';
  hrState.deleteAuthInput = '';
  hrState.hrdHasSignature = false;
  renderHrWorkspace();
}

function getHrStatusBadgeClass(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('setuju') || s.includes('approve')) return 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30';
  if (s.includes('tolak')) return 'bg-rose-500/15 text-rose-700 border-rose-500/30';
  if (s.includes('catat')) return 'bg-sky-500/15 text-sky-700 border-sky-500/30';
  return 'bg-amber-500/15 text-amber-700 border-amber-500/30';
}

function printHrDashboardRekap() {
  const filtered = getFilteredHrRecords();
  if (filtered.length === 0) {
    alert('Tidak ada data pengajuan HRD pada filter saat ini untuk dicetak.');
    return;
  }

  const periodeLabel = (hrState.filterTglDari || hrState.filterTglSampai)
    ? `${hrState.filterTglDari ? formatHrDateDisplay(hrState.filterTglDari) : 'Awal'} s/d ${hrState.filterTglSampai ? formatHrDateDisplay(hrState.filterTglSampai) : 'Sekarang'}`
    : 'Semua Periode';

  const rowsHtml = filtered.map((r, i) => `
    <tr>
      <td style="border:1px solid #333; padding:5px 6px; text-align:center;">${i + 1}</td>
      <td style="border:1px solid #333; padding:5px 6px;">${escapeHrHtml(formatHrDateDisplay(r.tglPengajuanIso || r.tglMulaiIso))}</td>
      <td style="border:1px solid #333; padding:5px 6px;"><strong>${escapeHrHtml(r.namaPemohon)}</strong><br><span style="font-size:10pt;">${escapeHrHtml(r.unitAtauPoli)}</span></td>
      <td style="border:1px solid #333; padding:5px 6px;">${escapeHrHtml(r.formMeta.short)}${r.jenisCuti && r.jenisCuti !== '-' ? `<br><em>(${escapeHrHtml(r.jenisCuti)})</em>` : ''}</td>
      <td style="border:1px solid #333; padding:5px 6px;">${escapeHrHtml(r.periodeText)}</td>
      <td style="border:1px solid #333; padding:5px 6px;">${escapeHrHtml(r.alasan)}</td>
      <td style="border:1px solid #333; padding:5px 6px; text-align:center;">${escapeHrHtml(r.status)}</td>
    </tr>
  `).join('');

  const bodyHtml = `
    <div style="text-align:center; font-weight:bold; font-size:13pt; text-decoration:underline; margin:4px 0 8px 0;">
      REKAPITULASI PENGAJUAN IZIN, CUTI &amp; KEPEGAWAIAN HRD
    </div>
    <div style="font-size:11pt; margin-bottom:8px;">
      <strong>Periode Filter:</strong> ${escapeHrHtml(periodeLabel)} &nbsp;|&nbsp;
      <strong>Total Data:</strong> ${filtered.length} Pengajuan
    </div>
    <table style="width:100%; border-collapse:collapse; font-size:10pt;">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="border:1px solid #333; padding:6px; width:4%;">No</th>
          <th style="border:1px solid #333; padding:6px; width:12%;">Tgl Ajuan</th>
          <th style="border:1px solid #333; padding:6px; width:20%;">Nama &amp; Unit/Poli</th>
          <th style="border:1px solid #333; padding:6px; width:18%;">Jenis Pengajuan</th>
          <th style="border:1px solid #333; padding:6px; width:18%;">Tanggal / Waktu</th>
          <th style="border:1px solid #333; padding:6px; width:18%;">Alasan</th>
          <th style="border:1px solid #333; padding:6px; width:10%;">Status</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  if (typeof printPortalDocumentWithKop === 'function') {
    printPortalDocumentWithKop('Rekapitulasi Pengajuan HRD - RS Cikarang Medika', bodyHtml);
  } else {
    window.print();
  }
}

function renderHrDashboardHtml() {
  const all = hrState.allRecords;
  const filtered = getFilteredHrRecords();

  const countByStatus = (keyword) => all.filter(r => (r.status || '').toLowerCase().includes(keyword)).length;
  const countPending = countByStatus('menunggu');
  const countDisetujui = countByStatus('setuju');
  const countDitolak = countByStatus('tolak');
  const countTercatat = countByStatus('catat');

  const tableRowsHtml = hrState.loadingDashboard
    ? `<tr><td colspan="6" class="text-center py-10 text-xs" style="color: var(--text-muted)"><div class="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>Memuat data dari 7 sheet HR &amp; Pelayanan Medis...</td></tr>`
    : hrState.dashboardError
      ? `<tr><td colspan="6" class="text-center py-8 text-xs text-rose-600 font-semibold">${escapeHrHtml(hrState.dashboardError)}</td></tr>`
      : filtered.length === 0
        ? `<tr><td colspan="6" class="text-center py-10 text-xs" style="color: var(--text-muted)">Tidak ada data pengajuan yang sesuai dengan filter.</td></tr>`
        : filtered.map(rec => {
          return `
            <tr class="hover:bg-slate-500/5 transition-colors">
              <td class="px-3.5 py-3 align-top whitespace-nowrap">
                <p class="font-bold" style="color: var(--text-primary)">${escapeHrHtml(formatHrDateDisplay(rec.tglPengajuanIso || rec.tglMulaiIso))}</p>
                <span class="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${rec.formMeta.badge}">${escapeHrHtml(rec.formMeta.short)}</span>
              </td>
              <td class="px-3.5 py-3 align-top">
                <p class="font-bold" style="color: var(--text-primary)">${escapeHrHtml(rec.namaPemohon)}</p>
                <p class="text-[11px] font-semibold" style="color: var(--text-accent)">${escapeHrHtml(rec.unitAtauPoli)}</p>
                <p class="text-[10px]" style="color: var(--text-muted)">WA: ${escapeHrHtml(rec.noHp)}</p>
              </td>
              <td class="px-3.5 py-3 align-top">
                ${rec.jenisCuti && rec.jenisCuti !== '-'
                  ? `<span class="inline-block px-2 py-0.5 rounded-lg bg-teal-500/15 text-teal-700 text-[11px] font-bold mb-1">${escapeHrHtml(rec.jenisCuti)}</span>`
                  : ''}
                <p class="text-xs font-semibold" style="color: var(--text-primary)">${escapeHrHtml(rec.periodeText)}</p>
              </td>
              <td class="px-3.5 py-3 align-top max-w-xs">
                <p class="text-xs line-clamp-2" style="color: var(--text-secondary)">${escapeHrHtml(rec.alasan)}</p>
                ${rec.keteranganTambahan && rec.keteranganTambahan !== '-'
                  ? `<p class="text-[10px] mt-0.5 line-clamp-1" style="color: var(--text-muted)">${escapeHrHtml(rec.keteranganTambahan)}</p>`
                  : ''}
              </td>
              <td class="px-3.5 py-3 align-top whitespace-nowrap">
                <span class="inline-flex items-center px-3 py-1 rounded-full border text-[11px] font-bold ${getHrStatusBadgeClass(rec.status)}">
                  ${escapeHrHtml(rec.status)}
                </span>
              </td>
              <td class="px-3.5 py-3 align-top text-center whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  ${rec.pdfUrl
                    ? `<a href="${escapeHrHtml(rec.pdfUrl)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700" title="Buka PDF Pengajuan">PDF</a>`
                    : `<span class="px-2 py-1 rounded-lg bg-slate-500/10 text-[10px]" style="color: var(--text-muted)">No PDF</span>`}
                  ${rec.lampiranUrl
                    ? `<a href="${escapeHrHtml(rec.lampiranUrl)}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-bold hover:bg-sky-700" title="Lihat Lampiran">Lampiran</a>`
                    : ''}
                  <button type="button" onclick="openHrRecordDetailModal('${rec.uid}')" class="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold hover:bg-slate-700" title="Buka Detail & Update Status (Sandi HRD)">Detail</button>
                  <button type="button" ${hrState.deletingRecordId === rec.uid ? 'disabled' : ''} onclick="openHrDeleteModal('${rec.uid}')"
                    class="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-600 border border-rose-500/30 hover:bg-rose-600 hover:text-white text-[11px] font-bold transition disabled:opacity-50" title="Hapus Data (Sandi HRD)">
                    ${hrState.deletingRecordId === rec.uid ? '...' : 'Hapus'}
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');

  const detailAuthRec = hrState.detailAuthRecord;
  const detailAuthModalHtml = detailAuthRec ? `
    <div class="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4" onclick="if(event.target===this) closeHrDetailAuthModal()">
      <form onsubmit="confirmOpenHrDetail(event)" class="bg-white text-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-2xl bg-slate-900/10 text-slate-800 flex items-center justify-center shrink-0">
              <i data-lucide="lock" class="w-4 h-4"></i>
            </div>
            <div>
              <h4 class="text-sm font-bold text-slate-900">Akses Detail &amp; Update Status</h4>
              <p class="text-[11px] text-slate-500">Khusus HRD untuk melihat detail &amp; mengubah status</p>
            </div>
          </div>
          <button type="button" onclick="closeHrDetailAuthModal()" class="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold">✕</button>
        </div>

        <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
          <p class="font-bold text-slate-800">${escapeHrHtml(detailAuthRec.namaPemohon)} <span class="font-normal text-slate-500">(${escapeHrHtml(detailAuthRec.formMeta.short)})</span></p>
          <p class="text-[11px] text-slate-600">${escapeHrHtml(detailAuthRec.unitAtauPoli)} • ${escapeHrHtml(detailAuthRec.periodeText)}</p>
        </div>

        <div>
          <label for="hr-detail-auth-input" class="block text-xs font-bold text-slate-700 mb-1.5">Sandi Otorisasi HRD *</label>
          <input type="password" id="hr-detail-auth-input" required autocomplete="off"
            value="${escapeHrHtml(hrState.detailAuthInput)}"
            oninput="hrState.detailAuthInput = this.value"
            placeholder="Masukkan sandi HRD"
            class="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-800" />
        </div>

        <div class="pt-1 flex items-center justify-end gap-2">
          <button type="button" onclick="closeHrDetailAuthModal()" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="unlock" class="w-3.5 h-3.5"></i>
            <span>Buka Detail</span>
          </button>
        </div>
      </form>
    </div>
  ` : '';

  const detailRec = hrState.selectedDetailRecord;
  const detailModalHtml = detailRec ? `
    <div class="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4" onclick="if(event.target===this) closeHrRecordDetailModal()">
      <div class="bg-white text-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-3 border-b pb-3">
          <div>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${detailRec.formMeta.badge}">${escapeHrHtml(detailRec.formMeta.label)}</span>
            <h4 class="text-base font-bold mt-1.5">${escapeHrHtml(detailRec.namaPemohon)}</h4>
            <p class="text-xs text-slate-500">${escapeHrHtml(detailRec.unitAtauPoli)} • WA: ${escapeHrHtml(detailRec.noHp)}</p>
          </div>
          <button type="button" onclick="closeHrRecordDetailModal()" class="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold">✕</button>
        </div>

        <div class="space-y-2 text-xs">
          ${Object.entries(detailRec.raw)
            .filter(([k, v]) => {
              if (k.startsWith('_')) return false;
              if (k === 'Link PDF' || k === 'Lampiran Berkas' || k === 'Nama HRD') return false;
              const s = String(v || '');
              if (s.includes('drive.google.com') || s.startsWith('data:image/')) return false;
              if (k === 'Alasan Penolakan' && !s.trim()) return false;
              return true;
            })
            .map(([k, v]) => `
              <div class="flex justify-between gap-4 py-1.5 border-b border-slate-100">
                <span class="text-slate-500 shrink-0">${escapeHrHtml(k)}:</span>
                <span class="font-semibold text-right text-slate-800 whitespace-pre-wrap">${escapeHrHtml(v || '-')}</span>
              </div>
            `).join('')}
        </div>

        <!-- Bagian TTD HRD -->
        <div class="pt-3 border-t border-slate-200 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <label class="text-xs font-bold text-slate-800">Tanda Tangan HRD (Wajib saat Disetujui/Ditolak)</label>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="openHrQrTtdModal('hrd')" class="px-2.5 py-1 rounded-xl bg-sky-600 text-white text-[11px] font-bold hover:bg-sky-700 cursor-pointer">
                QR TTD HP
              </button>
              <button type="button" onclick="clearHrdSignature()" class="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-rose-600 text-[11px] font-bold cursor-pointer">
                Hapus
              </button>
            </div>
          </div>
          <input type="text" id="hrd-approver-name" placeholder="Nama Pejabat / Staff HRD (opsional)"
            class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-slate-800" />
          <canvas id="hrd-ttd-canvas" class="w-full h-[140px] rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 block touch-none cursor-crosshair"></canvas>
        </div>

        <div class="pt-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-xs font-bold text-slate-600">Status:</span>
            <select id="hrd-detail-status-select"
              class="px-2.5 py-1.5 rounded-xl border text-xs font-bold ${getHrStatusBadgeClass(detailRec.status)}">
              <option value="Menunggu Approval" ${detailRec.status === 'Menunggu Approval' ? 'selected' : ''}>Menunggu Approval</option>
              <option value="Disetujui" ${detailRec.status === 'Disetujui' ? 'selected' : ''}>Disetujui</option>
              <option value="Ditolak" ${detailRec.status === 'Ditolak' ? 'selected' : ''}>Ditolak</option>
              <option value="Tercatat" ${detailRec.status === 'Tercatat' ? 'selected' : ''}>Tercatat</option>
            </select>
            <button type="button" ${hrState.updatingStatusId === detailRec.uid ? 'disabled' : ''} onclick="saveHrdApprovalWithTtd('${detailRec.uid}')"
              class="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50">
              ${hrState.updatingStatusId === detailRec.uid ? 'Menyimpan...' : 'Simpan & Update PDF'}
            </button>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="openHrDeleteModal('${detailRec.uid}')" class="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-600 border border-rose-500/30 hover:bg-rose-600 hover:text-white text-xs font-bold transition">🗑️ Hapus</button>
            ${detailRec.pdfUrl ? `<a href="${escapeHrHtml(detailRec.pdfUrl)}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">📄 Buka PDF</a>` : `<span class="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold">PDF Belum Ada</span>`}
            <button type="button" onclick="closeHrRecordDetailModal()" class="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold">Tutup</button>
          </div>
        </div>
      </div>
    </div>
  ` : '';

  const delRec = hrState.deleteModalRecord;
  const isDeleting = delRec && hrState.deletingRecordId === delRec.uid;
  const deleteModalHtml = delRec ? `
    <div class="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4" onclick="if(event.target===this) closeHrDeleteModal()">
      <form onsubmit="confirmDeleteHrRecord(event)" class="bg-white text-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-2xl bg-rose-500/15 text-rose-600 flex items-center justify-center shrink-0">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </div>
            <div>
              <h4 class="text-sm font-bold text-slate-900">Hapus Data Pengajuan HRD</h4>
              <p class="text-[11px] text-slate-500">Tindakan ini menghapus baris permanen di Google Sheets</p>
            </div>
          </div>
          <button type="button" onclick="closeHrDeleteModal()" ${isDeleting ? 'disabled' : ''} class="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold">✕</button>
        </div>

        <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-xs space-y-1">
          <p class="font-bold text-rose-800">${escapeHrHtml(delRec.namaPemohon)} <span class="font-normal text-rose-600">(${escapeHrHtml(delRec.formMeta.short)})</span></p>
          <p class="text-[11px] text-rose-700">${escapeHrHtml(delRec.unitAtauPoli)} • ${escapeHrHtml(delRec.periodeText)}</p>
        </div>

        <div>
          <label for="hr-delete-auth-input" class="block text-xs font-bold text-slate-700 mb-1.5">Sandi Otorisasi HRD *</label>
          <input type="password" id="hr-delete-auth-input" required autocomplete="off"
            value="${escapeHrHtml(hrState.deleteAuthInput)}"
            oninput="hrState.deleteAuthInput = this.value"
            placeholder="Masukkan sandi HRD"
            class="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500" />
        </div>

        <div class="pt-1 flex items-center justify-end gap-2">
          <button type="button" onclick="closeHrDeleteModal()" ${isDeleting ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Batal</button>
          <button type="submit" ${isDeleting ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            <span>${isDeleting ? 'Menghapus...' : 'Hapus Permanen'}</span>
          </button>
        </div>
      </form>
    </div>
  ` : '';

  return `
    <div class="space-y-6">
      <!-- KPI Cards Ringkasan Status -->
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div onclick="updateHrFilter('filterStatus', 'all')" class="cursor-pointer glass-card rounded-2xl p-3.5 border ${hrState.filterStatus === 'all' ? 'border-slate-900 ring-2 ring-slate-900/20' : ''}">
          <p class="text-[11px] font-bold" style="color: var(--text-muted)">Total Semua</p>
          <p class="text-2xl font-extrabold mt-1" style="color: var(--text-primary)">${all.length}</p>
        </div>
        <div onclick="updateHrFilter('filterStatus', hrState.filterStatus === 'Menunggu Approval' ? 'all' : 'Menunggu Approval')" class="cursor-pointer glass-card rounded-2xl p-3.5 border ${hrState.filterStatus === 'Menunggu Approval' ? 'border-amber-600 ring-2 ring-amber-500/25' : ''}">
          <p class="text-[11px] font-bold text-amber-600">Menunggu Approval</p>
          <p class="text-2xl font-extrabold mt-1" style="color: var(--text-primary)">${countPending}</p>
        </div>
        <div onclick="updateHrFilter('filterStatus', hrState.filterStatus === 'Disetujui' ? 'all' : 'Disetujui')" class="cursor-pointer glass-card rounded-2xl p-3.5 border ${hrState.filterStatus === 'Disetujui' ? 'border-emerald-600 ring-2 ring-emerald-500/25' : ''}">
          <p class="text-[11px] font-bold text-emerald-600">Disetujui</p>
          <p class="text-2xl font-extrabold mt-1" style="color: var(--text-primary)">${countDisetujui}</p>
        </div>
        <div onclick="updateHrFilter('filterStatus', hrState.filterStatus === 'Ditolak' ? 'all' : 'Ditolak')" class="cursor-pointer glass-card rounded-2xl p-3.5 border ${hrState.filterStatus === 'Ditolak' ? 'border-rose-600 ring-2 ring-rose-500/25' : ''}">
          <p class="text-[11px] font-bold text-rose-600">Ditolak</p>
          <p class="text-2xl font-extrabold mt-1" style="color: var(--text-primary)">${countDitolak}</p>
        </div>
        <div onclick="updateHrFilter('filterStatus', hrState.filterStatus === 'Tercatat' ? 'all' : 'Tercatat')" class="cursor-pointer glass-card rounded-2xl p-3.5 border ${hrState.filterStatus === 'Tercatat' ? 'border-sky-600 ring-2 ring-sky-500/25' : ''}">
          <p class="text-[11px] font-bold text-sky-600">Tercatat</p>
          <p class="text-2xl font-extrabold mt-1" style="color: var(--text-primary)">${countTercatat}</p>
        </div>
      </div>

      <!-- Panel Filter & Tabel Rekap -->
      <div class="glass-card no-lift rounded-3xl p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-3 card-divider">
          <div>
            <h3 class="text-base font-bold" style="color: var(--text-primary)">Dashboard Monitoring Pengajuan HRD &amp; Pelayanan Medis</h3>
            <p class="text-xs" style="color: var(--text-muted)">Menampilkan <b>${filtered.length}</b> dari <b>${all.length}</b> total data pengajuan</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="fetchHrDashboardData(true)" class="ios-btn sec-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
              <span>Refresh Data</span>
            </button>
            <button type="button" onclick="printHrDashboardRekap()" class="ios-btn px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 flex items-center gap-1.5 shadow-md">
              <i data-lucide="printer" class="w-3.5 h-3.5"></i>
              <span>Print Rekap</span>
            </button>
          </div>
        </div>

        <!-- Bar Filter -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Jenis Formulir</label>
            <select onchange="updateHrFilter('filterFormType', this.value)" class="form-input w-full px-3 py-2 rounded-xl text-xs font-semibold">
              <option value="all" ${hrState.filterFormType === 'all' ? 'selected' : ''}>Semua Jenis Formulir</option>
              <option value="telat_all" ${hrState.filterFormType === 'telat_all' ? 'selected' : ''}>Semua Izin Terlambat</option>
              <option value="resign_all" ${hrState.filterFormType === 'resign_all' ? 'selected' : ''}>Semua Resign</option>
              ${HR_FORM_OPTIONS.map(o => `<option value="${o.value}" ${hrState.filterFormType === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Jenis Cuti</label>
            <select onchange="updateHrFilter('filterJenisCuti', this.value)" class="form-input w-full px-3 py-2 rounded-xl text-xs font-semibold">
              <option value="all" ${hrState.filterJenisCuti === 'all' ? 'selected' : ''}>Semua Jenis Cuti</option>
              ${HR_JENIS_CUTI_LIST.map(jc => `<option value="${jc}" ${hrState.filterJenisCuti === jc ? 'selected' : ''}>${jc}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Unit / Bagian</label>
            <select onchange="updateHrFilter('filterUnit', this.value)" class="form-input w-full px-3 py-2 rounded-xl text-xs font-semibold">
              <option value="all" ${hrState.filterUnit === 'all' ? 'selected' : ''}>Semua Unit / Poli</option>
              ${HR_UNITS.map(u => `<option value="${u}" ${hrState.filterUnit === u ? 'selected' : ''}>${u}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Status Approval</label>
            <select onchange="updateHrFilter('filterStatus', this.value)" class="form-input w-full px-3 py-2 rounded-xl text-xs font-semibold">
              <option value="all" ${hrState.filterStatus === 'all' ? 'selected' : ''}>Semua Status</option>
              <option value="Menunggu Approval" ${hrState.filterStatus === 'Menunggu Approval' ? 'selected' : ''}>Menunggu Approval</option>
              <option value="Disetujui" ${hrState.filterStatus === 'Disetujui' ? 'selected' : ''}>Disetujui</option>
              <option value="Ditolak" ${hrState.filterStatus === 'Ditolak' ? 'selected' : ''}>Ditolak</option>
              <option value="Tercatat" ${hrState.filterStatus === 'Tercatat' ? 'selected' : ''}>Tercatat</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Dari Tgl Pengajuan</label>
            <input type="date" value="${hrState.filterTglDari}" onchange="updateHrFilter('filterTglDari', this.value)" class="form-input w-full px-3 py-2 rounded-xl text-xs">
          </div>
          <div>
            <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Sampai Tgl Pengajuan</label>
            <input type="date" value="${hrState.filterTglSampai}" onchange="updateHrFilter('filterTglSampai', this.value)" class="form-input w-full px-3 py-2 rounded-xl text-xs">
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="relative flex-1 min-w-[220px]">
            <input type="text" value="${escapeHrHtml(hrState.filterKeyword)}" oninput="updateHrFilter('filterKeyword', this.value)"
              placeholder="Cari nama pegawai/dokter, unit/poli, atau alasan..."
              class="form-input w-full pl-3.5 pr-8 py-2 rounded-xl text-xs">
          </div>
          <button type="button" onclick="resetHrDashboardFilters()" class="ios-btn sec-btn px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600">
            Reset Filter
          </button>
        </div>

        <!-- Tabel Data (Mode Scroll dengan Sticky Header Solid) -->
        <div class="overflow-auto max-h-[460px] rounded-2xl border relative" style="border-color: var(--card-divider)">
          <table class="w-full text-xs">
            <thead class="sticky top-0 z-10 bg-slate-100 shadow-sm">
              <tr class="border-b" style="border-color: var(--card-divider)">
                <th class="text-left px-3.5 py-3 font-bold text-slate-700">Tgl Ajuan &amp; Jenis</th>
                <th class="text-left px-3.5 py-3 font-bold text-slate-700">Pemohon &amp; Unit</th>
                <th class="text-left px-3.5 py-3 font-bold text-slate-700">Kategori Cuti &amp; Periode</th>
                <th class="text-left px-3.5 py-3 font-bold text-slate-700">Alasan / Keterangan</th>
                <th class="text-left px-3.5 py-3 font-bold text-slate-700">Status</th>
                <th class="text-center px-3.5 py-3 font-bold text-slate-700">Dokumen &amp; Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y" style="border-color: var(--card-divider)">
              ${tableRowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    ${detailAuthModalHtml}
    ${detailModalHtml}
    ${deleteModalHtml}
  `;
}

// ============================================================================
// SINKRONISASI TTD VIA SCAN QR HP (PEMOHON & HRD)
// ============================================================================
function checkHrMobileTtdParam() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('hr_ttd_token');
  if (!token) return false;

  hrState.mobileTtdMode = {
    token: token,
    nama: params.get('nama') || 'Pemohon',
    unit: params.get('unit') || '-',
    formLabel: params.get('form') || 'Pengajuan HR',
    keterangan: params.get('ket') || '-',
    submitted: false
  };
  return true;
}

function openHrQrTtdModal(target = 'pemohon') {
  hrState.hrdQrMode = (target === 'hrd');

  let nama = 'Pemohon';
  let unit = '-';
  let formLabel = 'Pengajuan HR';
  let alasan = '-';

  if (target === 'hrd') {
    const rec = hrState.selectedDetailRecord;
    if (!rec) return;
    nama = `HRD (Approval: ${rec.namaPemohon})`;
    unit = rec.unitAtauPoli || '-';
    formLabel = rec.formMeta ? rec.formMeta.label : 'Approval HRD';
    alasan = rec.alasan || '-';
  } else {
    if (!hrState.selectedForm) {
      alert('Pilih jenis formulir terlebih dahulu.');
      return;
    }
    const formEl = document.querySelector('#workspace-container form') || document.querySelector('form');
    const fd = formEl ? new FormData(formEl) : new FormData();
    nama = (fd.get('nama') || fd.get('namaDokter') || 'Pemohon').toString().trim();
    unit = (fd.get('unit') || fd.get('spesialis') || '-').toString().trim();
    alasan = (fd.get('alasan') || '-').toString().trim();
    const meta = HR_FORM_OPTIONS.find(o => o.value === hrState.selectedForm);
    formLabel = meta ? meta.label : 'Pengajuan HR';
  }

  const token = (target === 'hrd' ? 'HRD' : 'HR') + Date.now().toString(36).toUpperCase();
  hrState.qrSessionToken = token;
  hrState.qrModalOpen = true;

  const basePath = window.location.pathname.replace(/\/[^\/]*$/, '/');
  hrState.qrScanUrl = `${window.location.origin}${basePath}ttd.html#${token}`;

  fetch(HR_API_URL, {
    method: 'POST',
    body: JSON.stringify({
      action: 'initTtdSession',
      token: token,
      meta: { nama, unit, formLabel, keterangan: alasan }
    })
  }).catch(() => {});

  renderHrQrModalOverlay();
  startHrTtdPolling(token, target);
}

function startHrTtdPolling(token, target = 'pemohon') {
  if (hrState.qrPollingTimer) clearInterval(hrState.qrPollingTimer);

  hrState.qrPollingTimer = setInterval(async () => {
    if (!hrState.qrModalOpen || hrState.qrSessionToken !== token) {
      clearInterval(hrState.qrPollingTimer);
      return;
    }
    try {
      const res = await fetch(`${HR_API_URL}?action=getTtd&token=${encodeURIComponent(token)}&t=${Date.now()}`);
      const json = await res.json();
      if (json && json.success && json.found && json.ttdDataUrl) {
        clearInterval(hrState.qrPollingTimer);
        hrState.qrPollingTimer = null;
        if (target === 'hrd') {
          applyRemoteTtdToHrdCanvas(json.ttdDataUrl);
        } else {
          applyRemoteTtdToCanvas(json.ttdDataUrl);
        }
        closeHrQrTtdModal();
        if (typeof playSoftChime === 'function') playSoftChime();
        if (typeof showToast === 'function') showToast(`Tanda tangan ${target === 'hrd' ? 'HRD' : 'pemohon'} dari HP berhasil masuk!`, 'teal');
      }
    } catch (e) {}
  }, 2500);
}

function initHrdCanvas() {
  const canvas = document.getElementById('hrd-ttd-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width > 0 ? rect.width : 420;
  canvas.height = 140;

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  hrState.hrdTtdCanvas = canvas;
  hrState.hrdTtdCtx = ctx;
  hrState.hrdIsDrawing = false;
  hrState.hrdHasSignature = false;

  const getPos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.onpointerdown = (e) => {
    hrState.hrdIsDrawing = true;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };
  canvas.onpointermove = (e) => {
    if (!hrState.hrdIsDrawing) return;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    hrState.hrdHasSignature = true;
  };
  window.addEventListener('pointerup', () => {
    if (!hrState.hrdIsDrawing) return;
    hrState.hrdIsDrawing = false;
    ctx.closePath();
  });
}

function clearHrdSignature() {
  if (!hrState.hrdTtdCanvas || !hrState.hrdTtdCtx) return;
  hrState.hrdTtdCtx.clearRect(0, 0, hrState.hrdTtdCanvas.width, hrState.hrdTtdCanvas.height);
  hrState.hrdHasSignature = false;
}

function applyRemoteTtdToHrdCanvas(dataUrl) {
  const canvas = document.getElementById('hrd-ttd-canvas') || hrState.hrdTtdCanvas;
  if (!canvas) return;
  if (canvas.width === 0) {
    canvas.width = canvas.offsetWidth || 420;
    canvas.height = 140;
  }
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const ratio = Math.min(canvas.width / img.width, canvas.height / img.height);
    const w = img.width * ratio;
    const h = img.height * ratio;
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    hrState.hrdTtdCanvas = canvas;
    hrState.hrdTtdCtx = ctx;
    hrState.hrdHasSignature = true;
  };
  img.src = dataUrl;
}

async function getKopSuratBase64() {
  try {
    const res = await fetch('bg/kop_surat.png');
    if (!res.ok) return '';
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result || '');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

async function saveHrdApprovalWithTtd(uid) {
  const rec = hrState.allRecords.find(r => r.uid === uid);
  if (!rec) return;

  const sel = document.getElementById('hrd-detail-status-select');
  const newStatus = sel ? sel.value : rec.status;
  const namaHrdEl = document.getElementById('hrd-approver-name');
  const namaHrd = namaHrdEl ? namaHrdEl.value.trim() : '';

  if ((newStatus === 'Disetujui' || newStatus === 'Ditolak') && !hrState.hrdHasSignature) {
    showToast('Silakan bubuhkan Tanda Tangan HRD (langsung atau via Scan QR HP) terlebih dahulu.', 'rose');
    return;
  }

  hrState.updatingStatusId = uid;
  renderHrWorkspace();

  try {
    const ttdHrdDataUrl = (hrState.hrdHasSignature && hrState.hrdTtdCanvas)
      ? hrState.hrdTtdCanvas.toDataURL('image/png')
      : '';

    const kopSuratDataUrl = await getKopSuratBase64();
    const res = await fetch(HR_API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'updateStatus',
        sheetName: rec.sheetName,
        rowIndex: rec.rowIndex,
        newStatus: newStatus,
        namaHrd: namaHrd || 'HRD RS Cikarang Medika',
        ttdHrdDataUrl: ttdHrdDataUrl,
        kopSuratDataUrl: kopSuratDataUrl
      })
    });
    const json = await res.json();
    if (!json || json.success === false) {
      throw new Error(json?.error || 'Gagal menyimpan approval HRD.');
    }

    rec.status = newStatus;
    rec.raw['Status'] = newStatus;
    if (json.pdfUrl) {
      rec.pdfUrl = json.pdfUrl;
      rec.raw['Link PDF'] = json.pdfUrl;
    }
    if (hrState.selectedDetailRecord && hrState.selectedDetailRecord.uid === uid) {
      hrState.selectedDetailRecord.status = newStatus;
      if (json.pdfUrl) hrState.selectedDetailRecord.pdfUrl = json.pdfUrl;
    }
    showToast(`Status & TTD HRD tersimpan${json.pdfUrl ? ' — PDF diperbarui!' : '.'}`, 'teal');
  } catch (err) {
    showToast('Gagal update: ' + err.message, 'rose');
  } finally {
    hrState.updatingStatusId = '';
    renderHrWorkspace();
    setTimeout(initHrdCanvas, 40);
  }
}

function applyRemoteTtdToCanvas(dataUrl) {
  const canvas = document.getElementById('hr-ttd-canvas') || hrState.ttdCanvas;
  if (!canvas) {
    alert('Kotak canvas TTD tidak ditemukan. Silakan tekan Ctrl+Shift+R untuk memuat ulang halaman.');
    return;
  }
  if (canvas.width === 0) {
    canvas.width = canvas.offsetWidth || 640;
    canvas.height = 170;
  }
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const ratio = Math.min(canvas.width / img.width, canvas.height / img.height);
    const w = img.width * ratio;
    const h = img.height * ratio;
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    hrState.ttdCanvas = canvas;
    hrState.ttdCtx = ctx;
    hrState.hasSignature = true;
  };
  img.src = dataUrl;
}

function closeHrQrTtdModal() {
  hrState.qrModalOpen = false;
  if (hrState.qrPollingTimer) {
    clearInterval(hrState.qrPollingTimer);
    hrState.qrPollingTimer = null;
  }
  const existing = document.getElementById('hr-qr-modal-overlay');
  if (existing) existing.remove();
}

function renderHrQrModalOverlay() {
  const old = document.getElementById('hr-qr-modal-overlay');
  if (old) old.remove();

  const isLocalhost = ['127.0.0.1', 'localhost'].includes(window.location.hostname);
  const qrImgApi = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&ecc=M&margin=12&data=${encodeURIComponent(hrState.qrScanUrl)}`;

  const div = document.createElement('div');
  div.id = 'hr-qr-modal-overlay';
  div.className = 'fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4';
  div.onclick = (e) => { if (e.target === div) closeHrQrTtdModal(); };
  div.innerHTML = `
    <div class="bg-white text-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
      <div class="flex items-center justify-between border-b border-slate-100 pb-3 text-left">
        <div>
          <h4 class="text-sm font-bold text-slate-900">Scan QR untuk Tanda Tangan di HP</h4>
          <p class="text-[11px] text-slate-500">Arahkan kamera HP / Google Lens ke kode QR di bawah</p>
        </div>
        <button type="button" onclick="closeHrQrTtdModal()" class="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold">✕</button>
      </div>
      ${isLocalhost ? `
        <div class="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-left text-[11px] text-amber-800">
          ⚠️ <b>Info Pengujian Lokal:</b> Anda membuka portal via <code>127.0.0.1</code>. Agar HP bisa membuka halaman ini, akses portal di PC lewat <b>IP WiFi PC</b> (misal <code>http://192.168.1.x:5500</code>) atau domain hosting portal.
        </div>
      ` : ''}
      <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 inline-block mx-auto">
        <img src="${qrImgApi}" alt="QR TTD HP" class="w-56 h-56 mx-auto rounded-xl bg-white" />
      </div>
      <div class="flex items-center justify-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 py-2.5 px-4 rounded-2xl">
        <div class="w-4 h-4 border-2 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
        <span>Menunggu tanda tangan dari HP secara otomatis...</span>
      </div>
      <div class="flex items-center justify-between gap-2 pt-1">
        <a href="${escapeHrHtml(hrState.qrScanUrl)}" target="_blank" class="text-[11px] font-bold text-slate-500 hover:text-sky-600 underline">Buka Link Simulasi</a>
        <button type="button" onclick="closeHrQrTtdModal()" class="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold">Tutup</button>
      </div>
    </div>
  `;
  document.body.appendChild(div);
}

function renderMobileTtdScreen() {
  const info = hrState.mobileTtdMode;
  document.body.innerHTML = `
    <div class="min-h-screen bg-slate-100 text-slate-900 p-4 flex flex-col justify-between">
      <div class="max-w-md w-full mx-auto bg-white rounded-3xl shadow-xl p-5 space-y-4">
        <div class="flex items-center gap-3 border-b border-slate-100 pb-3">
          <div class="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0">TTD</div>
          <div>
            <h1 class="text-sm font-bold text-slate-900">Tanda Tangan Digital</h1>
            <p class="text-[11px] text-slate-500">RS Cikarang Medika • Sinkronisasi ke PC</p>
          </div>
        </div>
        <div class="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200/80 text-xs space-y-1.5">
          <div class="flex justify-between gap-2"><span class="text-slate-500">Formulir:</span><span class="font-bold text-sky-800 text-right">${escapeHrHtml(info.formLabel)}</span></div>
          <div class="flex justify-between gap-2"><span class="text-slate-500">Nama:</span><span class="font-bold text-slate-900 text-right">${escapeHrHtml(info.nama)}</span></div>
          <div class="flex justify-between gap-2"><span class="text-slate-500">Unit / Poli:</span><span class="font-semibold text-slate-800 text-right">${escapeHrHtml(info.unit)}</span></div>
          <div class="pt-1 border-t border-sky-200/60">
            <span class="text-slate-500 block">Keterangan / Alasan:</span>
            <p class="font-semibold text-slate-800 mt-0.5">${escapeHrHtml(info.keterangan)}</p>
          </div>
        </div>
        ${info.submitted ? `
          <div class="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
            <p class="text-2xl">✅</p>
            <p class="text-sm font-bold text-emerald-800">Tanda Tangan Berhasil Terkirim!</p>
            <p class="text-xs text-emerald-700">Silakan cek layar PC/Laptop Anda—tanda tangan sudah otomatis terisi.</p>
          </div>
        ` : `
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-xs font-bold text-slate-700">Silakan Tanda Tangan di Kotak Ini *</span>
              <button type="button" onclick="clearHrSignature()" class="px-2.5 py-1 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-bold">Hapus Ulang</button>
            </div>
            <canvas id="hr-ttd-canvas" class="w-full h-[220px] rounded-2xl border-2 border-dashed border-sky-400 bg-white block touch-none cursor-crosshair"></canvas>
            <p class="text-[11px] text-slate-400 mt-1 text-center">Gunakan jari Anda untuk tanda tangan di dalam kotak di atas</p>
          </div>
          <button type="button" id="btn-send-mobile-ttd" onclick="submitMobileTtdToPc()"
            class="w-full py-3.5 px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-lg shadow-sky-600/25">
            Simpan &amp; Kirim TTD ke PC
          </button>
        `}
      </div>
    </div>
  `;
  if (!info.submitted) {
    setTimeout(() => {
      initHrCanvas();
      const c = document.getElementById('hr-ttd-canvas');
      if (c) c.height = 220;
    }, 40);
  }
}

async function submitMobileTtdToPc() {
  if (!hrState.hasSignature || !hrState.ttdCanvas) {
    alert('Silakan bubuhkan tanda tangan terlebih dahulu di kotak putih.');
    return;
  }
  const btn = document.getElementById('btn-send-mobile-ttd');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Mengirim TTD ke PC...';
  }
  try {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 480;
    tempCanvas.height = 170;
    tempCanvas.getContext('2d').drawImage(hrState.ttdCanvas, 0, 0, 480, 170);

    const res = await fetch(HR_API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'saveTtd',
        token: hrState.mobileTtdMode.token,
        ttdDataUrl: tempCanvas.toDataURL('image/png')
      })
    });
    const json = await res.json();
    if (!json || json.success === false) throw new Error(json?.error || 'Gagal mengirim TTD.');

    hrState.mobileTtdMode.submitted = true;
    renderMobileTtdScreen();
  } catch (err) {
    alert('Gagal mengirim TTD: ' + err.message);
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Simpan & Kirim TTD ke PC';
    }
  }
}

if (checkHrMobileTtdParam()) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderMobileTtdScreen);
  } else {
    renderMobileTtdScreen();
  }
}

// ============================================================================
// FORM PENGAJUAN HR (MODE 'form') & RENDER WORKSPACE UTAMA
// ============================================================================
function initHrCanvas() {
  const canvas = document.getElementById('hr-ttd-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width > 0 ? rect.width : 640;
  canvas.height = 170;

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  hrState.ttdCanvas = canvas;
  hrState.ttdCtx = ctx;
  hrState.isDrawing = false;
  hrState.hasSignature = false;

  const getPos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.onpointerdown = (e) => {
    hrState.isDrawing = true;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };
  canvas.onpointermove = (e) => {
    if (!hrState.isDrawing) return;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    hrState.hasSignature = true;
  };
  window.onpointerup = () => {
    if (!hrState.isDrawing) return;
    hrState.isDrawing = false;
    ctx.closePath();
  };
}

function clearHrSignature() {
  if (!hrState.ttdCanvas || !hrState.ttdCtx) return;
  hrState.ttdCtx.clearRect(0, 0, hrState.ttdCanvas.width, hrState.ttdCanvas.height);
  hrState.hasSignature = false;
}

function checkHrJenisCuti() {
  const sel = document.getElementById('hr-jenis-cuti');
  const info = document.getElementById('hr-info-lampiran');
  if (!sel || !info) return;
  if (sel.value === 'Cuti Sakit') {
    info.className = 'text-xs font-bold text-rose-600 mt-1.5';
    info.textContent = '⚠️ Pengajuan Cuti Sakit: wajib/dianjurkan melampirkan foto atau scan surat keterangan dokter (maks. 5 MB).';
  } else {
    info.className = 'text-xs mt-1.5';
    info.style.color = 'var(--text-muted)';
    info.textContent = 'Opsional jika ada berkas pendukung (JPG, PNG, PDF, maks. 5 MB).';
  }
}

function readHrFileBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result || '';
      const parts = res.split(',');
      resolve({
        base64: parts.length > 1 ? parts[1] : '',
        mimeType: file.type || 'application/octet-stream',
        name: file.name
      });
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

function getHrUnitSelectHtml() {
  return `<select name="unit" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold">
    <option value="" selected disabled>-- Pilih Unit / Bagian --</option>
    ${HR_UNITS.map(u => `<option value="${u}">${u}</option>`).join('')}
  </select>`;
}

function getHrFormFieldsHtml(type) {
  if (type === 'cuti_pegawai') {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Lengkap Pegawai *</label><input type="text" name="nama" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">No. WhatsApp Aktif *</label><input type="tel" name="noHp" placeholder="08..." required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Unit / Bagian *</label>${getHrUnitSelectHtml()}</div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Jenis Cuti *</label>
          <select name="jenisCuti" id="hr-jenis-cuti" onchange="checkHrJenisCuti()" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold">
            <option value="Cuti Tahunan">Cuti Tahunan</option>
            <option value="Cuti Sakit">Cuti Sakit (Lampirkan Surat Dokter ke HR)</option>
            <option value="Cuti Melahirkan">Cuti Melahirkan</option>
            <option value="Cuti Alasan Penting">Cuti Alasan Penting (Menikah/Duka)</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Mulai *</label><input type="date" name="tglMulai" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Selesai *</label><input type="date" name="tglSelesai" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Total Hari Kerja *</label><input type="number" name="totalHari" min="1" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
      </div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Alasan / Keterangan Cuti *</label><textarea name="alasan" rows="2" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea></div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Pegawai Pengganti / Delegasi Tugas *</label><input type="text" name="pengganti" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>`;
  }
  if (type === 'cuti_dokter') {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Lengkap & Gelar Dokter *</label><input type="text" name="namaDokter" placeholder="dr. Nama Lengkap, Sp...." required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">No. WhatsApp Aktif *</label><input type="tel" name="noHp" placeholder="08..." required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Poliklinik / Spesialisasi *</label><input type="text" name="spesialis" placeholder="Contoh: Poli Anak / Umum" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Dokter Pengganti (Jika Ada)</label><input type="text" name="dokterPengganti" placeholder="Kosongkan jika poli tutup sementara" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Mulai Cuti *</label><input type="date" name="tglMulai" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Selesai Cuti *</label><input type="date" name="tglSelesai" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Penanganan Pasien Terjadwal *</label>
          <select name="infoPasien" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold">
            <option value="Dialihkan ke Dokter Pengganti">Dialihkan ke Dokter Pengganti</option>
            <option value="Reschedule oleh Front Office">Reschedule oleh Front Office / Pendaftaran</option>
            <option value="Belum Ada Pasien Terjadwal">Belum Ada Pasien Terjadwal</option>
          </select>
        </div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Alasan / Keperluan Cuti *</label><input type="text" name="alasan" placeholder="Contoh: Simposium / Keperluan Keluarga" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
      </div>`;
  }
  if (type === 'telat_pegawai') {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Lengkap Pegawai *</label><input type="text" name="nama" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">No. WhatsApp Aktif *</label><input type="tel" name="noHp" placeholder="08..." required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Unit / Bagian *</label>${getHrUnitSelectHtml()}</div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Kejadian *</label><input type="date" name="tglKejadian" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Shift Kerja *</label>
          <select name="shift" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold">
            <option value="Pagi">Shift Pagi</option>
            <option value="Siang">Shift Siang</option>
            <option value="Malam">Shift Malam</option>
            <option value="Non-Shift / Office">Non-Shift / Office</option>
          </select>
        </div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Jam Masuk Seharusnya *</label><input type="time" name="jamSeharusnya" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Jam Tiba / Estimasi *</label><input type="time" name="jamAktual" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
      </div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Alasan Keterlambatan *</label><textarea name="alasan" rows="2" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea></div>`;
  }
  if (type === 'telat_dokter') {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Lengkap & Gelar Dokter *</label><input type="text" name="namaDokter" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">No. WhatsApp Aktif *</label><input type="tel" name="noHp" placeholder="08..." required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Poliklinik / Spesialisasi *</label><input type="text" name="spesialis" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Praktek *</label><input type="date" name="tglPraktek" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Jam Mulai Praktek Seharusnya *</label><input type="time" name="jamSeharusnya" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Estimasi Jam Tiba di RS *</label><input type="time" name="estimasiTiba" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
      </div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Alasan Keterlambatan *</label><input type="text" name="alasan" placeholder="Contoh: Tindakan operasi di RS lain / Macet" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Instruksi untuk Front Office / Perawat Poli *</label><textarea name="instruksiFO" rows="2" placeholder="Contoh: Mohon pasien diinformasikan menunggu 30 menit / registrasi tetap dibuka" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea></div>`;
  }
  if (type === 'jadwal_dokter') {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Lengkap & Gelar Dokter *</label><input type="text" name="namaDokter" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">No. WhatsApp Aktif *</label><input type="tel" name="noHp" placeholder="08..." required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Poliklinik / Spesialisasi *</label><input type="text" name="spesialis" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Sifat Perubahan Jadwal *</label>
          <select name="jenisPerubahan" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold">
            <option value="Permanen (Update Jadwal Tetap)">Permanen (Update Jadwal Tetap)</option>
            <option value="Sementara (Hanya Tanggal Tertentu)">Sementara (Hanya Tanggal Tertentu)</option>
            <option value="Penambahan Jam Praktek">Penambahan Jam Praktek</option>
          </select>
        </div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Hari & Jam Praktek Lama *</label><input type="text" name="jadwalLama" placeholder="Contoh: Senin & Rabu, 09.00 - 12.00" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Hari & Jam Praktek Baru *</label><input type="text" name="jadwalBaru" placeholder="Contoh: Selasa & Kamis, 13.00 - 16.00" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Mulai Berlaku Tanggal *</label><input type="date" name="tglBerlaku" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
      </div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Alasan Perubahan Jadwal *</label><textarea name="alasan" rows="2" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea></div>`;
  }
  if (type === 'resign_pegawai') {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Lengkap Pegawai *</label><input type="text" name="nama" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">No. WhatsApp Aktif *</label><input type="tel" name="noHp" placeholder="08..." required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Unit / Bagian *</label>${getHrUnitSelectHtml()}</div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Efektif Resign (Hari Terakhir Kerja) *</label><input type="date" name="tglEfektif" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
      </div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Alasan Pengunduran Diri *</label><textarea name="alasan" rows="2" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea></div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Keterangan Serah Terima Pekerjaan / Aset RS *</label><textarea name="serahTerima" rows="2" placeholder="Contoh: Berkas/akun/inventaris sudah diserahkan ke atasan/unit" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea></div>`;
  }
  if (type === 'resign_dokter') {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Lengkap & Gelar Dokter *</label><input type="text" name="namaDokter" placeholder="dr. Nama Lengkap, Sp...." required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">No. WhatsApp Aktif *</label><input type="tel" name="noHp" placeholder="08..." required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Poliklinik / Spesialisasi *</label><input type="text" name="spesialis" placeholder="Contoh: Poli Anak / Umum" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
        <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Efektif Berhenti Praktek *</label><input type="date" name="tglEfektif" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></div>
      </div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Alasan Pengunduran Diri *</label><textarea name="alasan" rows="2" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea></div>
      <div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Penanganan Pasien Terjadwal / Serah Terima Medis *</label><textarea name="serahTerimaMedis" rows="2" placeholder="Contoh: Pengalihan pasien kontrol & rekap medis dikoordinasikan dengan Yanmed/Poli" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea></div>`;
  }
  return '';
}

function renderHrWorkspace() {
  const activeSec = typeof currentSection !== 'undefined' ? currentSection : '';
  if (activeSec && activeSec !== 'hr-workspace') {
    return;
  }

  const isHrd = hrState.viewMode === 'hrd';

  const navHtml = `
    <div class="relative z-20 flex flex-wrap items-center justify-between gap-3 mb-6">
      <button type="button" onclick="selectSection('sdm')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
        <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
        <span>Kembali ke SDM &amp; Sekretariat</span>
      </button>

      <div class="relative z-20 inline-flex items-center p-1 rounded-2xl theme-switcher border" style="border-color: var(--card-divider)">
        <button type="button" onclick="switchHrViewMode('form')"
          class="cursor-pointer px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${!isHrd ? 'bg-sky-600 text-white shadow' : ''}"
          style="${!isHrd ? '' : 'color: var(--text-secondary)'}">
          <i data-lucide="file-signature" class="w-3.5 h-3.5"></i>
          <span>Isi Form Pengajuan</span>
        </button>
        <button type="button" onclick="switchHrViewMode('hrd')"
          class="cursor-pointer px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${isHrd ? 'bg-slate-900 text-white shadow' : ''}"
          style="${isHrd ? '' : 'color: var(--text-secondary)'}">
          <i data-lucide="shield-check" class="w-3.5 h-3.5 ${isHrd ? 'text-sky-400' : ''}"></i>
          <span>Dashboard Data HRD</span>
        </button>
      </div>
    </div>`;

  if (isHrd) {
    workspaceEl.innerHTML = `${navHtml}${renderHrDashboardHtml()}`;
    if (typeof lucide !== 'undefined') lucide.createIcons();
    if (hrState.allRecords.length === 0 && !hrState.loadingDashboard && !hrState.dashboardError) {
      fetchHrDashboardData(false);
    }
    return;
  }

  const selectedMeta = HR_FORM_OPTIONS.find(o => o.value === hrState.selectedForm);

  const resultAlertHtml = hrState.lastResult ? `
    <div class="mb-6 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-xs space-y-2.5">
      <p class="font-bold text-emerald-700 text-sm">✅ ${hrState.lastResult.message}</p>
      <div class="flex flex-wrap items-center gap-2">
        ${hrState.lastResult.blobUrl ? `<a href="${hrState.lastResult.blobUrl}" download="${hrState.lastResult.pdfFileName}" class="ios-btn px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-1.5"><i data-lucide="download" class="w-3.5 h-3.5"></i><span>Unduh Ulang PDF</span></a>` : ''}
        ${hrState.lastResult.pdfUrl ? `<a href="${hrState.lastResult.pdfUrl}" target="_blank" rel="noopener noreferrer" class="ios-btn sec-btn px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5"><i data-lucide="file-text" class="w-3.5 h-3.5 text-emerald-600"></i><span>Buka PDF di Drive</span></a>` : ''}
        ${hrState.lastResult.lampiranUrl && hrState.lastResult.lampiranUrl !== '-' ? `<a href="${hrState.lastResult.lampiranUrl}" target="_blank" rel="noopener noreferrer" class="ios-btn sec-btn px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5"><i data-lucide="paperclip" class="w-3.5 h-3.5 text-sky-600"></i><span>Buka Lampiran di Drive</span></a>` : ''}
      </div>
    </div>` : '';

  const formBodyHtml = !selectedMeta ? `
    <div class="p-8 rounded-2xl border border-dashed border-slate-400/40 text-center">
      <p class="text-xs font-semibold" style="color: var(--text-muted)">Silakan pilih salah satu dari 7 jenis formulir pengajuan HR & Pelayanan Medis di atas.</p>
    </div>` : `
    <form onsubmit="submitHrForm(event)" class="space-y-4">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-sky-500/15 text-sky-700 text-xs font-bold">
        <i data-lucide="file-signature" class="w-3.5 h-3.5"></i>
        <span>Formulir: ${selectedMeta.label}</span>
      </div>

      ${getHrFormFieldsHtml(selectedMeta.value)}

      <div class="pt-4 mt-4 border-t border-dashed border-slate-400/40 space-y-4">
        <div>
          <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Lampiran Berkas / Surat Dokter (JPG, PNG, PDF • Maks. 5 MB)</label>
          <input type="file" id="hr-file-lampiran" accept="image/jpeg,image/png,application/pdf" class="form-input w-full px-3.5 py-2 rounded-2xl text-xs">
          <p id="hr-info-lampiran" class="text-xs mt-1.5" style="color: var(--text-muted)">Opsional jika ada berkas pendukung (JPG, PNG, PDF, maks. 5 MB).</p>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5 gap-2">
            <label class="block text-xs font-bold" style="color: var(--text-primary)">Tanda Tangan Pemohon *</label>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="openHrQrTtdModal('pemohon')" class="ios-btn px-2.5 py-1 rounded-xl bg-sky-600 text-white text-[11px] font-bold hover:bg-sky-700 flex items-center gap-1 shadow-sm cursor-pointer">
                <i data-lucide="qr-code" class="w-3 h-3"></i>
                <span>Scan QR TTD di HP</span>
              </button>
              <button type="button" onclick="clearHrSignature()" class="ios-btn sec-btn px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                <i data-lucide="eraser" class="w-3 h-3 text-rose-500"></i>
                <span>Hapus TTD</span>
              </button>
            </div>
          </div>
          <canvas id="hr-ttd-canvas" class="w-full h-[170px] rounded-2xl border border-slate-300 bg-white block touch-none cursor-crosshair"></canvas>
          <p class="text-[11px] mt-1" style="color: var(--text-muted)">Gunakan jari di layar HP atau mouse untuk tanda tangan di dalam kotak putih di atas.</p>
        </div>
      </div>

      <div class="pt-2 flex justify-end">
        <button type="submit" id="btn-submit-hr" class="ios-btn w-full sm:w-auto px-6 py-3 rounded-2xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 shadow-lg shadow-sky-600/25 flex items-center justify-center gap-2">
          <i data-lucide="send" class="w-4 h-4"></i>
          <span>Kirim Pengajuan & Buat PDF</span>
        </button>
      </div>
    </form>`;

  workspaceEl.innerHTML = `
    ${navHtml}
    <div class="glass-card no-lift rounded-3xl p-6 max-w-3xl mx-auto">
      <div class="flex items-center gap-3 mb-5 pb-4 card-divider">
        <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
          <i data-lucide="briefcase-medical" class="w-5 h-5"></i>
        </div>
        <div>
          <h3 class="text-base font-bold" style="color: var(--text-primary)">Portal Pengajuan HR & Pelayanan Medis</h3>
          <p class="text-xs" style="color: var(--text-muted)">Cuti, Izin Terlambat, Perubahan Jadwal Dokter, dan Pengunduran Diri</p>
        </div>
      </div>

      ${resultAlertHtml}

      <div class="mb-5">
        <label class="block text-xs font-bold mb-1.5" style="color: var(--text-accent)">Pilih Jenis Formulir Pengajuan *</label>
        <select onchange="selectHrForm(this.value)" class="form-input w-full px-4 py-3 rounded-2xl text-sm font-bold">
          <option value="" ${!hrState.selectedForm ? 'selected' : ''} disabled>-- Pilih Salah Satu Formulir --</option>
          ${HR_FORM_OPTIONS.map(o => `<option value="${o.value}" ${hrState.selectedForm === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}
        </select>
      </div>

      ${formBodyHtml}
    </div>`;

  if (typeof lucide !== 'undefined') lucide.createIcons();
  if (selectedMeta) {
    setTimeout(() => {
      initHrCanvas();
      checkHrJenisCuti();
    }, 30);
  }
}

async function submitHrForm(event) {
  event.preventDefault();

  if (!HR_API_URL || HR_API_URL.includes('TEMPEL_URL')) {
    alert('URL Web App Apps Script HR belum diisi pada HR_API_URL di file assets/js/config.js.');
    return;
  }

  if (!hrState.hasSignature) {
    alert('Silakan isi Tanda Tangan Pemohon terlebih dahulu sebelum mengirim.');
    return;
  }

  const fileInput = document.getElementById('hr-file-lampiran');
  const fileDipilih = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
  if (fileDipilih && fileDipilih.size > 5 * 1024 * 1024) {
    alert('Ukuran berkas lampiran melebihi 5 MB. Silakan pilih berkas yang lebih kecil.');
    return;
  }

  const form = event.target;
  const btn = document.getElementById('btn-submit-hr');
  btn.disabled = true;
  btn.innerHTML = '<span>Menyimpan & Membuat PDF...</span>';

  const ttdSmallCanvas = document.createElement('canvas');
  ttdSmallCanvas.width = 360;
  ttdSmallCanvas.height = 120;
  ttdSmallCanvas.getContext('2d').drawImage(hrState.ttdCanvas, 0, 0, 360, 120);

  const payload = {
    jenisForm: hrState.selectedForm,
    ttdDataUrl: ttdSmallCanvas.toDataURL('image/png'),
    lampiranBase64: '',
    lampiranMimeType: '',
    lampiranName: ''
  };

  new FormData(form).forEach((val, key) => {
    payload[key] = val;
  });

  if (fileDipilih) {
    try {
      const fObj = await readHrFileBase64(fileDipilih);
      payload.lampiranBase64 = fObj.base64;
      payload.lampiranMimeType = fObj.mimeType;
      payload.lampiranName = fObj.name;
    } catch (e) {
      btn.disabled = false;
      btn.innerHTML = '<span>Kirim Pengajuan & Buat PDF</span>';
      alert('Gagal membaca berkas lampiran.');
      return;
    }
  }

  payload.kopSuratDataUrl = await getKopSuratBase64();

  try {
    const res = await fetch(HR_API_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success === false) {
      throw new Error(data.error || 'Gagal memproses pengajuan.');
    }

    let blobUrl = '';
    if (data.pdfBase64) {
      const byteChars = atob(data.pdfBase64);
      const byteNums = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) byteNums[i] = byteChars.charCodeAt(i);
      const pdfBlob = new Blob([new Uint8Array(byteNums)], { type: 'application/pdf' });
      blobUrl = URL.createObjectURL(pdfBlob);

      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = data.pdfFileName || 'Pengajuan_HR.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    hrState.allRecords = [];

    playSoftChime();
    showToast(data.message || 'Pengajuan berhasil dikirim & PDF dibuat!', 'teal');
    hrState.lastResult = {
      message: data.message || 'Pengajuan berhasil disimpan dan PDF telah dibuat.',
      pdfFileName: data.pdfFileName || 'Pengajuan_HR.pdf',
      pdfUrl: data.pdfUrl || '',
      lampiranUrl: data.lampiranUrl || '-',
      blobUrl: blobUrl
    };
    renderHrWorkspace();
  } catch (err) {
    alert('Terjadi kesalahan: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<span>Kirim Pengajuan & Buat PDF</span>';
    }
  }
}