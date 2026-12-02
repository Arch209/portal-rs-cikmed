let hrState = {
  selectedForm: '',
  ttdCanvas: null,
  ttdCtx: null,
  isDrawing: false,
  hasSignature: false,
  submitting: false,
  lastResult: null
};

const HR_UNITS = [
  'Front Office', 'Kasir/adm', 'Farmasi', 'Gudang Farmasi', 'Laboratorium',
  'PIPP', 'Poliklinik', 'VK', 'OK', 'Radiologi', 'Rekam Medis', 'CSSD',
  'IGD', 'Ranap As-syifa', 'Ranap Ar-rahman', 'Ruang Intensif', 'Ruang KBBL',
  'Staff IT', 'Staff PPI', 'Staff MUTU', 'Staff Kesling', 'Staff Keuangan', 'Staff Casemix'
];

const HR_FORM_OPTIONS = [
  { value: 'cuti_pegawai', label: '1. Izin Cuti Pegawai' },
  { value: 'cuti_dokter', label: '2. Izin Cuti Dokter' },
  { value: 'telat_pegawai', label: '3. Izin Terlambat Pegawai' },
  { value: 'telat_dokter', label: '4. Izin Terlambat Dokter' },
  { value: 'jadwal_dokter', label: '5. Pengajuan Perubahan Jadwal Praktek Dokter' },
  { value: 'resign_pegawai', label: '6. Pengunduran Diri / Resign Pegawai' },
  { value: 'resign_dokter', label: '7. Pengunduran Diri / Resign Dokter' }
];

function openHrWorkspace(formType = '') {
  hrState.selectedForm = formType;
  hrState.lastResult = null;
  selectSection('hr-workspace');
}

function selectHrForm(val) {
  hrState.selectedForm = val;
  hrState.lastResult = null;
  renderHrWorkspace();
}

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
  const selectedMeta = HR_FORM_OPTIONS.find(o => o.value === hrState.selectedForm);

  const navHtml = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <button onclick="selectSection('sdm')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
        <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
        <span>Kembali ke SDM & Sekretariat</span>
      </button>
      <span class="text-xs font-semibold px-3 py-1.5 rounded-2xl theme-switcher" style="color: var(--text-muted)">
        Auto-Generate PDF & Google Drive
      </span>
    </div>`;

  const resultAlertHtml = hrState.lastResult ? `
    <div class="mb-6 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-xs space-y-2.5">
      <p class="font-bold text-emerald-700 text-sm">✅ ${hrState.lastResult.message}</p>
      <div class="flex flex-wrap items-center gap-2">
        ${hrState.lastResult.blobUrl ? `<a href="${hrState.lastResult.blobUrl}" download="${hrState.lastResult.pdfFileName}" class="ios-btn px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-1.5"><i data-lucide="download" class="w-3.5 h-3.5"></i><span>Unduh Ulang PDF</span></a>` : ''}
        ${hrState.lastResult.pdfUrl ? `<a href="${hrState.lastResult.pdfUrl}" target="_blank" class="ios-btn sec-btn px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5"><i data-lucide="file-text" class="w-3.5 h-3.5 text-emerald-600"></i><span>Buka PDF di Drive</span></a>` : ''}
        ${hrState.lastResult.lampiranUrl && hrState.lastResult.lampiranUrl !== '-' ? `<a href="${hrState.lastResult.lampiranUrl}" target="_blank" class="ios-btn sec-btn px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5"><i data-lucide="paperclip" class="w-3.5 h-3.5 text-sky-600"></i><span>Buka Lampiran di Drive</span></a>` : ''}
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
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-bold" style="color: var(--text-primary)">Tanda Tangan Pemohon *</label>
            <button type="button" onclick="clearHrSignature()" class="ios-btn sec-btn px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1">
              <i data-lucide="eraser" class="w-3 h-3 text-rose-500"></i>
              <span>Hapus TTD</span>
            </button>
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

  lucide.createIcons();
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

  const payload = {
    jenisForm: hrState.selectedForm,
    ttdDataUrl: hrState.ttdCanvas.toDataURL('image/png'),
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