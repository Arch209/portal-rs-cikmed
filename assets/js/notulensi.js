const NOTULEN_QR_FORM_URL = 'https://forms.gle/JnJ1eUxH9Z7Ls17G6';
const NOTULEN_CACHE_KEY = 'rscm_notulen_cache';

let notulenState = {
  allData: [],
  bahasanList: [],
  currentPreviewItem: null,
  qrPollTimer: null,
  activeSessionCode: '',
  qrRendered: false,
  isProgrammaticUpdate: false
};

function openNotulensiWorkspace() {
  selectSection('notulensi-workspace');
}

function escapeNotulenText(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\r?\n/g, '<br>');
}

function normalizeNotulenArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed;
    } catch (_) {}
  }
  return [];
}

function createNotulenSessionCode() {
  return 'MM-' + Math.random().toString(36).substring(2, 8).toUpperCase();
}

function formatIsoToDdMmYyyy(isoStr) {
  if (!isoStr) return '';
  const m = String(isoStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(isoStr);
}

function parseDdMmYyyyToIso(dmyStr) {
  if (!dmyStr) return '';
  const m = String(dmyStr).trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return '';
  const dd = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const yyyy = parseInt(m[3], 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return '';
  return `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}

function handleNotulenDateMask(inputEl, isFilter = false) {
  let digits = inputEl.value.replace(/\D/g, '').slice(0, 8);
  if (digits.length >= 5) {
    inputEl.value = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  } else if (digits.length >= 3) {
    inputEl.value = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  } else {
    inputEl.value = digits;
  }

  if (isFilter) {
    renderNotulenArsipTable();
  } else {
    saveNotulenBrowserCache();
    if (inputEl.value.length === 10) {
      handleNotulenTanggalChanged();
    }
  }
}

function syncNotulenNativePicker(pickerEl, textInputId, isFilter = false) {
  const textEl = document.getElementById(textInputId);
  if (!textEl || !pickerEl.value) return;
  textEl.value = formatIsoToDdMmYyyy(pickerEl.value);
  if (isFilter) {
    renderNotulenArsipTable();
  } else {
    saveNotulenBrowserCache();
    handleNotulenTanggalChanged();
  }
}

function ensureQrScriptLoaded(callback) {
  if (typeof QRCode !== 'undefined') {
    callback();
    return;
  }
  const existing = document.getElementById('qrcodejs-cdn');
  if (existing) {
    existing.addEventListener('load', callback);
    return;
  }
  const script = document.createElement('script');
  script.id = 'qrcodejs-cdn';
  script.src = 'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js';
  script.onload = callback;
  document.head.appendChild(script);
}

function renderNotulensiWorkspace() {
  if (notulenState.qrPollTimer) clearInterval(notulenState.qrPollTimer);
  notulenState.qrRendered = false;

  const kopUrl = new URL('bg/kop_surat.png', window.location.href).href;

  workspaceEl.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <button onclick="if(notulenState.qrPollTimer) clearInterval(notulenState.qrPollTimer); selectSection('sdm')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
        <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
        <span>Kembali ke SDM & Sekretariat</span>
      </button>
      <div class="flex items-center gap-2">
        <span id="notulen-save-status" class="text-xs font-bold text-emerald-600 opacity-0 transition-opacity">● Draft Tersimpan Lokal</span>
        <button type="button" onclick="confirmResetNotulenDraft()" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-bold text-rose-600 flex items-center gap-1.5" title="Kosongkan seluruh form dan draft lokal">
          <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
          <span>Reset Form</span>
        </button>
        <button onclick="fetchNotulenData()" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
          <span>Refresh Arsip</span>
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Form Input (Kiri) -->
      <div class="lg:col-span-6">
        <div class="glass-card no-lift rounded-3xl p-6">
          <div class="flex items-center gap-3 mb-4 pb-3 card-divider">
            <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-rose-500 text-white flex items-center justify-center shrink-0 shadow-md">
              <i data-lucide="notebook-pen" class="w-5 h-5"></i>
            </div>
            <div>
              <h3 class="text-base font-bold" id="notulen-form-title" style="color: var(--text-primary)">Buat Notulen Baru</h3>
              <p class="text-[11px]" style="color: var(--text-muted)">Sistem Notulensi Morning Meeting RS Cikarang Medika</p>
            </div>
          </div>

          <form id="notulenForm" onsubmit="submitNotulenForm(event)" class="space-y-4">
            <input type="hidden" id="notulenId">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Tanggal Meeting *</label>
                <div class="relative flex items-center">
                  <input type="text" id="notulen-tanggal" inputmode="numeric" maxlength="10" placeholder="HH/BB/TTTT" required
                    oninput="handleNotulenDateMask(this, false)"
                    class="form-input w-full pl-3 pr-8 py-2 rounded-xl text-xs font-semibold">
                  <button type="button" onclick="document.getElementById('notulen-tanggal-picker').showPicker()"
                    class="absolute right-2 p-1 rounded-lg hover:bg-slate-500/10" style="color: var(--text-secondary)" title="Pilih dari Kalender">
                    <i data-lucide="calendar" class="w-3.5 h-3.5"></i>
                  </button>
                  <input type="date" id="notulen-tanggal-picker" onchange="syncNotulenNativePicker(this, 'notulen-tanggal', false)"
                    class="sr-only" tabindex="-1">
                </div>
              </div>
              <div>
                <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Pemimpin Rapat *</label>
                <input type="text" id="notulen-pemimpin" placeholder="Nama lengkap pemimpin" required oninput="handleNotulenHeaderForQr()" class="form-input w-full px-3 py-2 rounded-xl text-xs">
              </div>
              <div>
                <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Notulis *</label>
                <input type="text" id="notulen-notulis" placeholder="Nama lengkap notulis" required oninput="saveNotulenBrowserCache()" class="form-input w-full px-3 py-2 rounded-xl text-xs">
              </div>
            </div>

            <!-- Tabel Peserta Hadir -->
            <div class="pt-2">
              <div class="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <label class="text-xs font-bold" style="color: var(--text-primary)">Daftar Peserta Hadir *</label>
                <div class="flex items-center gap-1.5">
                  <button type="button" id="btn-sync-absen" onclick="syncAbsenFromGoogleForm(true)" class="ios-btn sec-btn px-2.5 py-1 rounded-xl text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <i data-lucide="qr-code" class="w-3 h-3"></i>
                    <span>Sinkron Absen QR</span>
                  </button>
                  <button type="button" onclick="tambahBarisPesertaNotulen(''); saveNotulenBrowserCache();" class="ios-btn sec-btn px-2.5 py-1 rounded-xl text-[11px] font-bold text-sky-700">
                    + Tambah Peserta
                  </button>
                </div>
              </div>
              <div class="rounded-2xl border overflow-hidden" style="border-color: var(--card-divider)">
                <table class="w-full text-xs">
                  <thead class="bg-slate-500/10">
                    <tr>
                      <th class="text-left px-3 py-2 font-bold" style="color: var(--text-secondary)">Nama Peserta (Nama &amp; Unit)</th>
                      <th class="w-10 text-center py-2 font-bold" style="color: var(--text-secondary)">Aksi</th>
                    </tr>
                  </thead>
                  <tbody id="notulen-peserta-tbody" class="divide-y" style="border-color: var(--card-divider)"></tbody>
                </table>
              </div>
            </div>

            <!-- Form Input Poin Pembahasan -->
            <div class="p-4 rounded-2xl bg-slate-500/5 border space-y-3" style="border-color: var(--card-divider)" id="notulen-bahasan-card">
              <div class="flex items-center justify-between">
                <h6 class="text-xs font-bold" id="notulen-bahasan-form-title" style="color: var(--text-accent)">Input Poin Pembahasan</h6>
                <input type="hidden" id="notulen-edit-bahasan-idx" value="-1">
              </div>
              <div>
                <label class="block text-[11px] font-bold mb-1" style="color: var(--text-primary)">Topik Pembahasan *</label>
                <textarea id="notulen-input-pembahasan" rows="2" placeholder="Tuliskan topik pembahasan..." oninput="saveNotulenBrowserCache()" class="form-input w-full px-3 py-2 rounded-xl text-xs"></textarea>
              </div>
              <div>
                <label class="block text-[11px] font-bold mb-1" style="color: var(--text-secondary)">Tindak Lanjut / Action Plan *</label>
                <textarea id="notulen-input-tl" rows="2" placeholder="Tuliskan rencana tindak lanjut..." oninput="saveNotulenBrowserCache()" class="form-input w-full px-3 py-2 rounded-xl text-xs"></textarea>
              </div>
              <div>
                <label class="block text-[11px] font-bold mb-1 text-emerald-700">Konfirmasi / Verifikasi Unit Terkait *</label>
                <textarea id="notulen-input-verifikasi" rows="2" placeholder="Tuliskan status konfirmasi/verifikasi..." oninput="saveNotulenBrowserCache()" class="form-input w-full px-3 py-2 rounded-xl text-xs"></textarea>
              </div>
              <div class="flex gap-2">
                <button type="button" id="btn-push-bahasan" onclick="pushNotulenPembahasan()" class="ios-btn flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                  + Tambah ke Daftar Pembahasan
                </button>
                <button type="button" id="btn-cancel-edit-bahasan" onclick="resetNotulenBahasanInput()" class="ios-btn sec-btn px-3 py-2 rounded-xl text-xs font-bold hidden">
                  Batal Edit Poin
                </button>
              </div>
            </div>

            <div class="pt-1 space-y-2">
              <button type="submit" id="btn-save-notulen" class="ios-btn w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-rose-500 text-white text-xs font-bold shadow-lg flex items-center justify-center gap-2">
                <i data-lucide="save" class="w-4 h-4"></i>
                <span>Selesai / Simpan ke Arsip</span>
              </button>
              <button type="button" id="btn-cancel-notulen" onclick="resetNotulenFormCompletely()" class="ios-btn sec-btn w-full py-2.5 rounded-2xl text-xs font-bold hidden">
                Batal Edit
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Panel Kanan -->
      <div class="lg:col-span-6 space-y-6">
        <!-- Daftar Pembahasan Aktif -->
        <div class="glass-card no-lift rounded-3xl p-5 border border-sky-500/30">
          <div class="flex items-center justify-between mb-3">
            <h4 class="text-sm font-bold" style="color: var(--text-primary)">Daftar Pembahasan Rapat Ini</h4>
            <span id="notulen-counter-bahasan" class="px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[11px] font-bold">0 Poin</span>
          </div>
          <div id="notulen-bahasan-list" class="max-h-64 overflow-y-auto space-y-2.5 pr-1">
            <p class="text-xs italic text-center py-4" style="color: var(--text-muted)">Belum ada pembahasan ditambahkan. Ketik di sebelah kiri lalu klik tombol Tambah.</p>
          </div>
        </div>

        <!-- QR Code Absensi Peserta -->
        <div class="glass-card no-lift rounded-3xl p-5 border border-rose-500/30">
          <div class="flex items-center justify-between mb-2">
            <h4 class="text-sm font-bold text-rose-600 flex items-center gap-1.5">
              <i data-lucide="qr-code" class="w-4 h-4"></i>
              <span>QR Code Absensi Peserta</span>
            </h4>
            <span id="notulen-qr-badge" class="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-bold">0 Hadir</span>
          </div>
          <div id="notulen-qr-placeholder" class="text-xs italic py-2" style="color: var(--text-muted)">
            Isi <strong>Tanggal Meeting</strong> dan <strong>Pemimpin Rapat</strong> untuk memunculkan QR Code absen secara otomatis.
          </div>
          <div id="notulen-qr-active" class="hidden text-center pt-2">
            <div id="notulen-qr-canvas" class="inline-block p-2.5 bg-white rounded-2xl border shadow-sm mb-2"></div>
            <p class="text-xs font-semibold" style="color: var(--text-primary)">Silakan scan QR code ini dan isi kode sesi di bawahnya:</p>
            <p id="notulen-qr-session-text" class="text-sm font-extrabold text-sky-600 mt-0.5"></p>
          </div>
        </div>

        <!-- Arsip Riwayat Notulen -->
        <div class="glass-card no-lift rounded-3xl p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h4 class="text-sm font-bold" style="color: var(--text-primary)">Arsip Riwayat Notulen</h4>
            <div class="relative flex items-center">
              <input type="text" id="notulen-filter-tgl" inputmode="numeric" maxlength="10" placeholder="HH/BB/TTTT"
                oninput="handleNotulenDateMask(this, true)"
                class="form-input w-32 pl-2.5 pr-7 py-1 rounded-xl text-xs">
              <button type="button" onclick="document.getElementById('notulen-filter-picker').showPicker()"
                class="absolute right-1.5 p-0.5 rounded hover:bg-slate-500/10" style="color: var(--text-secondary)" title="Pilih Tanggal">
                <i data-lucide="calendar" class="w-3 h-3"></i>
              </button>
              <input type="date" id="notulen-filter-picker" onchange="syncNotulenNativePicker(this, 'notulen-filter-tgl', true)"
                class="sr-only" tabindex="-1">
            </div>
          </div>
          <div class="max-h-72 overflow-y-auto rounded-2xl border" style="border-color: var(--card-divider)">
            <table class="w-full text-xs">
              <thead class="bg-slate-500/10">
                <tr>
                  <th class="text-left px-3.5 py-2.5 font-bold" style="color: var(--text-secondary)">Tanggal Rapat</th>
                  <th class="text-center px-3 py-2.5 font-bold w-32" style="color: var(--text-secondary)">Aksi</th>
                </tr>
              </thead>
              <tbody id="notulen-arsip-tbody" class="divide-y" style="border-color: var(--card-divider)"></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Preview A4, Print & Save PDF -->
    <div id="notulen-preview-modal" class="fixed inset-0 z-50 hidden bg-slate-950/75 backdrop-blur-sm overflow-y-auto p-4 sm:p-6">
      <div class="max-w-5xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden text-slate-900">
        <div class="px-6 py-4 bg-slate-100 border-b flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-sm font-bold text-slate-800">Pratinjau Dokumen Notulensi (A4)</h4>
          <button onclick="closeNotulenPreview()" class="px-3 py-1 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-bold">✕ Tutup</button>
        </div>

        <div class="p-4 sm:p-6 bg-slate-200/70 overflow-x-auto">
          <div id="notulen-printable-a4" style="width:210mm; min-height:297mm; margin:0 auto; padding:5mm 2.5cm 2.5cm 4cm; background:#ffffff; color:#000000; font-family:'Times New Roman', Times, serif; font-size:12pt; line-height:1.4; box-sizing:border-box; box-shadow:0 4px 20px rgba(0,0,0,0.12);">
            <div style="width:100%; margin-bottom:4px; text-align:center;">
              <img id="notulen-kop-img" src="${kopUrl}" alt="Kop Surat RS Cikarang Medika" style="display:block; width:100%; height:auto;">
            </div>
            <div style="font-family:'Times New Roman', Times, serif; font-size:14pt; font-weight:bold; text-align:center; margin:4px 0 10px 0; text-decoration:underline;">
              NOTULENSI MORNING MEETING - RS CIKARANG MEDIKA
            </div>
            <table style="width:100%; border-collapse:collapse; table-layout:fixed; font-family:'Times New Roman', Times, serif; font-size:12pt;">
              <tr>
                <td style="width:28%; font-weight:bold; padding:5px 8px; vertical-align:top;">Hari / Tanggal</td>
                <td style="width:72%; padding:5px 8px; vertical-align:top; word-break:break-word;" id="np-tanggal"></td>
              </tr>
              <tr>
                <td style="width:28%; font-weight:bold; padding:5px 8px; vertical-align:top;">Pemimpin Rapat</td>
                <td style="width:72%; padding:5px 8px; vertical-align:top; word-break:break-word;" id="np-pemimpin"></td>
              </tr>
              <tr>
                <td style="width:28%; font-weight:bold; padding:5px 8px; vertical-align:top;">Notulis</td>
                <td style="width:72%; padding:5px 8px; vertical-align:top; word-break:break-word;" id="np-notulis"></td>
              </tr>
              <tr>
                <td style="width:28%; font-weight:bold; padding:5px 8px; vertical-align:top;">Peserta Hadir</td>
                <td style="width:72%; padding:5px 8px; vertical-align:top; word-break:break-word;" id="np-peserta"></td>
              </tr>
              <tr>
                <td style="width:28%; font-weight:bold; padding:5px 8px; vertical-align:top;">Pembahasan, Tindak Lanjut &amp; Verifikasi</td>
                <td style="width:72%; padding:5px 8px; vertical-align:top; word-break:break-word;" id="np-bahasan"></td>
              </tr>
            </table>
          </div>
        </div>

        <div class="px-6 py-4 bg-slate-100 border-t flex flex-wrap justify-end gap-2">
          <button type="button" onclick="closeNotulenPreview()" class="px-4 py-2 rounded-xl bg-slate-300 hover:bg-slate-400 text-xs font-bold">Tutup</button>
          <button type="button" onclick="printNotulenDirectPDF()" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">🖨️ Print</button>
          <button type="button" id="btn-save-notulen-laptop" onclick="saveNotulenPdfToLaptop()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">📥 Save ke Laptop</button>
          <button type="button" id="btn-save-notulen-drive" onclick="saveNotulenPdfToDrive()" class="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-rose-500 text-white text-xs font-bold">☁️ Save ke Google Drive</button>
        </div>
      </div>
    </div>`;

  lucide.createIcons();
  loadNotulenBrowserCache();
  fetchNotulenData();
}

function tambahBarisPesertaNotulen(nama = '') {
  const tbody = document.getElementById('notulen-peserta-tbody');
  if (!tbody) return;
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="px-3 py-1.5"><input type="text" class="form-input w-full px-2.5 py-1.5 rounded-lg text-xs notulen-peserta-nama" value="${nama.replace(/"/g, '&quot;')}" placeholder="Nama lengkap peserta (atau sinkron dari QR)" required oninput="saveNotulenBrowserCache()"></td>
    <td class="text-center"><button type="button" class="text-rose-500 hover:text-rose-700 font-bold text-xs px-2 py-1" onclick="this.closest('tr').remove(); saveNotulenBrowserCache();" title="Hapus baris">✕</button></td>`;
  tbody.appendChild(tr);
}

/**
 * Mengubah tanggal TANPA menghapus pemimpin, notulis, peserta, maupun daftar pembahasan yang sudah diketik
 */
function handleNotulenTanggalChanged() {
  if (notulenState.isProgrammaticUpdate) return;
  const newDate = document.getElementById('notulen-tanggal')?.value.trim() || '';
  const pemimpin = document.getElementById('notulen-pemimpin')?.value.trim() || '';

  if (newDate && pemimpin) {
    if (!notulenState.activeSessionCode) {
      notulenState.activeSessionCode = createNotulenSessionCode();
    }
    renderNotulenQrBox(notulenState.activeSessionCode);
    startNotulenAutoSyncAbsen();
  }

  saveNotulenBrowserCache();
}

function confirmResetNotulenDraft() {
  if (!confirm('Kosongkan seluruh isian form dan daftar pembahasan yang sedang diketik?')) return;
  resetNotulenFormCompletely();
}

function resetNotulenFormCompletely() {
  if (notulenState.qrPollTimer) clearInterval(notulenState.qrPollTimer);
  notulenState.activeSessionCode = '';
  notulenState.qrRendered = false;

  const qrActive = document.getElementById('notulen-qr-active');
  const qrPlace = document.getElementById('notulen-qr-placeholder');
  const qrBadge = document.getElementById('notulen-qr-badge');
  const qrSess = document.getElementById('notulen-qr-session-text');
  if (qrActive) qrActive.classList.add('hidden');
  if (qrPlace) qrPlace.classList.remove('hidden');
  if (qrBadge) qrBadge.textContent = '0 Hadir';
  if (qrSess) qrSess.textContent = '';

  localStorage.removeItem(NOTULEN_CACHE_KEY);

  notulenState.isProgrammaticUpdate = true;
  document.getElementById('notulenId').value = '';
  document.getElementById('notulen-tanggal').value = '';
  document.getElementById('notulen-pemimpin').value = '';
  document.getElementById('notulen-notulis').value = '';
  document.getElementById('notulen-peserta-tbody').innerHTML = '';
  notulenState.bahasanList = [];
  tambahBarisPesertaNotulen('');
  renderNotulenBahasanListUI();
  resetNotulenBahasanInput(false);
  document.getElementById('notulen-form-title').innerText = 'Buat Notulen Baru';
  document.getElementById('btn-save-notulen').innerHTML = '<i data-lucide="save" class="w-4 h-4"></i><span>Selesai / Simpan ke Arsip</span>';
  document.getElementById('btn-cancel-notulen').classList.add('hidden');
  lucide.createIcons();
  notulenState.isProgrammaticUpdate = false;
}

function handleNotulenHeaderForQr() {
  if (notulenState.isProgrammaticUpdate) return;
  saveNotulenBrowserCache();

  const tanggal = document.getElementById('notulen-tanggal').value.trim();
  const pemimpin = document.getElementById('notulen-pemimpin').value.trim();
  if (!tanggal || !pemimpin) return;

  if (!notulenState.activeSessionCode) {
    notulenState.activeSessionCode = createNotulenSessionCode();
  }
  saveNotulenBrowserCache();
  renderNotulenQrBox(notulenState.activeSessionCode);
  startNotulenAutoSyncAbsen();
}

function renderNotulenQrBox(sessionCode) {
  const placeholder = document.getElementById('notulen-qr-placeholder');
  const activeArea = document.getElementById('notulen-qr-active');
  const sessionText = document.getElementById('notulen-qr-session-text');
  if (!placeholder || !activeArea) return;

  placeholder.classList.add('hidden');
  activeArea.classList.remove('hidden');
  sessionText.textContent = `Kode Sesi: ${sessionCode}`;

  if (!notulenState.qrRendered) {
    ensureQrScriptLoaded(() => {
      const box = document.getElementById('notulen-qr-canvas');
      if (!box) return;
      box.innerHTML = '';
      new QRCode(box, {
        text: NOTULEN_QR_FORM_URL,
        width: 155,
        height: 155,
        correctLevel: QRCode.CorrectLevel.M
      });
      notulenState.qrRendered = true;
    });
  }
}

function startNotulenAutoSyncAbsen() {
  if (notulenState.qrPollTimer) clearInterval(notulenState.qrPollTimer);
  if (!notulenState.activeSessionCode) return;
  notulenState.qrPollTimer = setInterval(() => {
    if (notulenState.activeSessionCode && document.getElementById('notulen-qr-active')) {
      syncAbsenFromGoogleForm(false);
    }
  }, 6000);
}

async function syncAbsenFromGoogleForm(showAlertWhenEmpty = false) {
  if (typeof NOTULENSI_API_URL === 'undefined' || !NOTULENSI_API_URL || NOTULENSI_API_URL.includes('TEMPEL_URL')) {
    if (showAlertWhenEmpty) showToast('NOTULENSI_API_URL di config.js belum diisi!', 'rose');
    return;
  }

  const idVal = document.getElementById('notulenId')?.value;
  const code = notulenState.activeSessionCode || (idVal ? `MM-${idVal}` : '');
  if (!code) {
    if (showAlertWhenEmpty) alert('Isi Tanggal Meeting dan Pemimpin Rapat dulu untuk membuat Kode Sesi QR.');
    return;
  }

  const btn = document.getElementById('btn-sync-absen');
  if (btn) btn.disabled = true;

  try {
    const res = await fetch(`${NOTULENSI_API_URL}?action=getAbsen&code=${encodeURIComponent(code)}&t=${Date.now()}`);
    const data = await res.json();
    if (btn) btn.disabled = false;
    if (!data || !data.success) return;

    const incomingList = Array.isArray(data.peserta) ? data.peserta : [];
    const badge = document.getElementById('notulen-qr-badge');
    if (badge) badge.textContent = `${incomingList.length} Hadir`;

    if (incomingList.length === 0) {
      if (showAlertWhenEmpty) alert(`Belum ada peserta yang mengisi absen untuk Kode Sesi: ${code}`);
      return;
    }

    const existingInputs = Array.from(document.querySelectorAll('.notulen-peserta-nama'));
    const existingNames = existingInputs.map(inp => inp.value.trim()).filter(v => v !== '');

    if (existingNames.length === 0 && existingInputs.length === 1) {
      existingInputs[0].closest('tr').remove();
    }

    let addedCount = 0;
    incomingList.forEach(label => {
      if (!existingNames.includes(label)) {
        tambahBarisPesertaNotulen(label);
        existingNames.push(label);
        addedCount++;
      }
    });

    saveNotulenBrowserCache();
    if (showAlertWhenEmpty) {
      showToast(addedCount > 0 ? `${addedCount} peserta baru berhasil ditarik dari Google Form.` : 'Semua peserta dari Google Form sudah ada di daftar.', 'teal');
    }
  } catch (err) {
    if (btn) btn.disabled = false;
    if (showAlertWhenEmpty) alert('Gagal sinkron absen: ' + err.message);
  }
}

function pushNotulenPembahasan() {
  const pembahasan = document.getElementById('notulen-input-pembahasan').value.trim();
  const tindakLanjut = document.getElementById('notulen-input-tl').value.trim();
  const verifikasi = document.getElementById('notulen-input-verifikasi').value.trim();
  const editIndex = parseInt(document.getElementById('notulen-edit-bahasan-idx').value, 10);

  if (!pembahasan || !tindakLanjut || !verifikasi) {
    alert('Semua field pada poin pembahasan wajib diisi!');
    return;
  }

  if (editIndex === -1) {
    notulenState.bahasanList.push({ pembahasan, tindakLanjut, verifikasi });
  } else {
    notulenState.bahasanList[editIndex] = { pembahasan, tindakLanjut, verifikasi };
    resetNotulenBahasanInput(false);
  }

  document.getElementById('notulen-input-pembahasan').value = '';
  document.getElementById('notulen-input-tl').value = '';
  document.getElementById('notulen-input-verifikasi').value = '';

  renderNotulenBahasanListUI();
  saveNotulenBrowserCache();
}

function editNotulenBahasanItem(index) {
  const item = notulenState.bahasanList[index];
  if (!item) return;
  document.getElementById('notulen-input-pembahasan').value = item.pembahasan;
  document.getElementById('notulen-input-tl').value = item.tindakLanjut;
  document.getElementById('notulen-input-verifikasi').value = item.verifikasi;
  document.getElementById('notulen-edit-bahasan-idx').value = index;

  document.getElementById('notulen-bahasan-form-title').innerText = `Edit Poin Pembahasan #${index + 1}`;
  document.getElementById('btn-push-bahasan').innerText = 'Simpan Perubahan Poin';
  document.getElementById('btn-cancel-edit-bahasan').classList.remove('hidden');
  saveNotulenBrowserCache();
}

function resetNotulenBahasanInput(shouldSaveCache = true) {
  document.getElementById('notulen-input-pembahasan').value = '';
  document.getElementById('notulen-input-tl').value = '';
  document.getElementById('notulen-input-verifikasi').value = '';
  document.getElementById('notulen-edit-bahasan-idx').value = '-1';
  document.getElementById('notulen-bahasan-form-title').innerText = 'Input Poin Pembahasan';
  document.getElementById('btn-push-bahasan').innerText = '+ Tambah ke Daftar Pembahasan';
  document.getElementById('btn-cancel-edit-bahasan').classList.add('hidden');
  if (shouldSaveCache) saveNotulenBrowserCache();
}

function hapusNotulenBahasanItem(index) {
  notulenState.bahasanList.splice(index, 1);
  renderNotulenBahasanListUI();
  saveNotulenBrowserCache();
}

function renderNotulenBahasanListUI() {
  const container = document.getElementById('notulen-bahasan-list');
  const counter = document.getElementById('notulen-counter-bahasan');
  if (!container || !counter) return;

  counter.innerText = `${notulenState.bahasanList.length} Poin`;
  if (notulenState.bahasanList.length === 0) {
    container.innerHTML = `<p class="text-xs italic text-center py-4" style="color: var(--text-muted)">Belum ada pembahasan ditambahkan. Ketik di sebelah kiri lalu klik tombol Tambah.</p>`;
    return;
  }

  container.innerHTML = notulenState.bahasanList.map((item, idx) => `
    <div class="p-3 rounded-2xl bg-slate-500/5 border text-xs space-y-1" style="border-color: var(--card-divider)">
      <div class="flex items-center justify-between">
        <span class="font-bold text-sky-600">#${idx + 1}. Pembahasan</span>
        <div class="flex items-center gap-2">
          <button type="button" onclick="editNotulenBahasanItem(${idx})" class="text-amber-600 font-bold hover:underline">✏️ Edit</button>
          <button type="button" onclick="hapusNotulenBahasanItem(${idx})" class="text-rose-600 font-bold hover:underline">✕</button>
        </div>
      </div>
      <p style="color: var(--text-primary); white-space: pre-wrap;">${escapeNotulenText(item.pembahasan)}</p>
      <p style="color: var(--text-secondary)"><strong>TL:</strong> ${escapeNotulenText(item.tindakLanjut)}</p>
      <p class="text-emerald-700"><strong>Verifikasi:</strong> ${escapeNotulenText(item.verifikasi)}</p>
    </div>`).join('');
}

function saveNotulenBrowserCache() {
  const tanggal = document.getElementById('notulen-tanggal')?.value || '';
  const pemimpin = document.getElementById('notulen-pemimpin')?.value || '';
  const notulis = document.getElementById('notulen-notulis')?.value || '';
  const notulenId = document.getElementById('notulenId')?.value || '';

  const draftPembahasan = document.getElementById('notulen-input-pembahasan')?.value || '';
  const draftTl = document.getElementById('notulen-input-tl')?.value || '';
  const draftVerifikasi = document.getElementById('notulen-input-verifikasi')?.value || '';
  const editBahasanIdx = document.getElementById('notulen-edit-bahasan-idx')?.value || '-1';

  const pesertaList = Array.from(document.querySelectorAll('.notulen-peserta-nama'))
    .map(i => i.value.trim())
    .filter(v => v !== '');

  localStorage.setItem(NOTULEN_CACHE_KEY, JSON.stringify({
    notulenId,
    sessionCode: notulenState.activeSessionCode,
    tanggal,
    pemimpin,
    notulis,
    peserta: pesertaList,
    bahasan: notulenState.bahasanList,
    draftPembahasan,
    draftTl,
    draftVerifikasi,
    editBahasanIdx
  }));

  const status = document.getElementById('notulen-save-status');
  if (status) {
    status.classList.remove('opacity-0');
    clearTimeout(status._hideTimer);
    status._hideTimer = setTimeout(() => status.classList.add('opacity-0'), 1200);
  }
}

function loadNotulenBrowserCache() {
  const saved = localStorage.getItem(NOTULEN_CACHE_KEY);
  if (!saved) {
    tambahBarisPesertaNotulen('');
    return;
  }
  try {
    const cache = JSON.parse(saved);
    notulenState.isProgrammaticUpdate = true;
    document.getElementById('notulenId').value = cache.notulenId || '';
    document.getElementById('notulen-tanggal').value = formatIsoToDdMmYyyy(cache.tanggal || '');
    document.getElementById('notulen-pemimpin').value = cache.pemimpin || '';
    document.getElementById('notulen-notulis').value = cache.notulis || '';
    notulenState.activeSessionCode = cache.sessionCode || '';

    // Pulihkan draft poin pembahasan yang sedang diketik saat halaman terefresh
    document.getElementById('notulen-input-pembahasan').value = cache.draftPembahasan || '';
    document.getElementById('notulen-input-tl').value = cache.draftTl || '';
    document.getElementById('notulen-input-verifikasi').value = cache.draftVerifikasi || '';
    const idxEdit = parseInt(cache.editBahasanIdx ?? '-1', 10);
    document.getElementById('notulen-edit-bahasan-idx').value = String(idxEdit);
    if (idxEdit >= 0) {
      document.getElementById('notulen-bahasan-form-title').innerText = `Edit Poin Pembahasan #${idxEdit + 1}`;
      document.getElementById('btn-push-bahasan').innerText = 'Simpan Perubahan Poin';
      document.getElementById('btn-cancel-edit-bahasan').classList.remove('hidden');
    }

    if (cache.notulenId) {
      document.getElementById('notulen-form-title').innerText = 'Edit Arsip Notulen';
      document.getElementById('btn-save-notulen').innerHTML = '<i data-lucide="save" class="w-4 h-4"></i><span>Update Final Notulen</span>';
      document.getElementById('btn-cancel-notulen').classList.remove('hidden');
      lucide.createIcons();
    }

    document.getElementById('notulen-peserta-tbody').innerHTML = '';
    if (cache.peserta && cache.peserta.length > 0) {
      cache.peserta.forEach(p => tambahBarisPesertaNotulen(p));
    } else {
      tambahBarisPesertaNotulen('');
    }

    notulenState.bahasanList = normalizeNotulenArray(cache.bahasan);
    renderNotulenBahasanListUI();
    notulenState.isProgrammaticUpdate = false;

    if (cache.tanggal && cache.pemimpin && notulenState.activeSessionCode) {
      renderNotulenQrBox(notulenState.activeSessionCode);
      startNotulenAutoSyncAbsen();
    }
  } catch (_) {
    notulenState.isProgrammaticUpdate = false;
    tambahBarisPesertaNotulen('');
  }
}

async function fetchNotulenData() {
  if (typeof NOTULENSI_API_URL === 'undefined' || !NOTULENSI_API_URL || NOTULENSI_API_URL.includes('TEMPEL_URL')) {
    const tbody = document.getElementById('notulen-arsip-tbody');
    if (tbody) tbody.innerHTML = `<tr><td colspan="2" class="text-center py-4 text-xs text-rose-500 font-semibold">NOTULENSI_API_URL di config.js belum diisi.</td></tr>`;
    return;
  }

  try {
    const res = await fetch(`${NOTULENSI_API_URL}?action=getAll&t=${Date.now()}`);
    const json = await res.json();
    notulenState.allData = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
    renderNotulenArsipTable();
  } catch (err) {
    showToast('Gagal memuat arsip notulensi: ' + err.message, 'rose');
  }
}

function renderNotulenArsipTable() {
  const tbody = document.getElementById('notulen-arsip-tbody');
  if (!tbody) return;
  const filterInput = (document.getElementById('notulen-filter-tgl')?.value || '').trim();
  const filterTgl = filterInput.length === 10 ? parseDdMmYyyyToIso(filterInput) : '';

  const sorted = [...notulenState.allData].sort((a, b) => {
    const tglA = (a.tanggal || '').trim();
    const tglB = (b.tanggal || '').trim();
    if (!tglA && !tglB) return Number(b.id) - Number(a.id);
    if (!tglA) return 1;
    if (!tglB) return -1;
    if (tglA !== tglB) return tglB.localeCompare(tglA);
    return Number(b.id) - Number(a.id);
  });

  const filtered = filterTgl ? sorted.filter(item => (item.tanggal || '').trim() === filterTgl) : sorted;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="2" class="text-center py-6 text-xs" style="color: var(--text-muted)">${filterTgl ? 'Tidak ada arsip pada tanggal tersebut.' : 'Belum ada arsip notulen.'}</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(item => `
    <tr class="hover:bg-slate-500/5">
      <td class="px-3.5 py-2.5">
        <p class="font-bold" style="color: var(--text-primary)">${formatIsoToDdMmYyyy(item.tanggal) || 'Draft Tanpa Tanggal'}</p>
        <p class="text-[11px]" style="color: var(--text-muted)">Pemimpin: ${item.pemimpin || '-'}</p>
      </td>
      <td class="px-3 py-2.5 text-center space-x-1">
        <button type="button" onclick="previewNotulenData(${item.id})" class="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-bold hover:bg-sky-700">PDF</button>
        <button type="button" onclick="editNotulenData(${item.id})" class="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-bold hover:bg-amber-600">Edit</button>
      </td>
    </tr>`).join('');
}

async function submitNotulenForm(e) {
  e.preventDefault();
  if (typeof NOTULENSI_API_URL === 'undefined' || !NOTULENSI_API_URL || NOTULENSI_API_URL.includes('TEMPEL_URL')) {
    alert('NOTULENSI_API_URL di assets/js/config.js belum diisi!');
    return;
  }

  const tanggalIso = parseDdMmYyyyToIso(document.getElementById('notulen-tanggal').value);
  if (!tanggalIso) {
    alert('Format Tanggal Meeting harus HH/BB/TTTT (contoh: 01/12/2026)!');
    return;
  }

  const draftBahasan = document.getElementById('notulen-input-pembahasan').value.trim();
  const draftTL = document.getElementById('notulen-input-tl').value.trim();
  const draftVerif = document.getElementById('notulen-input-verifikasi').value.trim();
  const editIdx = parseInt(document.getElementById('notulen-edit-bahasan-idx').value, 10);

  if (draftBahasan || draftTL || draftVerif) {
    if (!draftBahasan || !draftTL || !draftVerif) {
      alert('Lengkapi Topik Pembahasan, Tindak Lanjut, dan Verifikasi pada poin yang sedang diketik.');
      return;
    }
    if (editIdx === -1) {
      notulenState.bahasanList.push({ pembahasan: draftBahasan, tindakLanjut: draftTL, verifikasi: draftVerif });
    } else {
      notulenState.bahasanList[editIdx] = { pembahasan: draftBahasan, tindakLanjut: draftTL, verifikasi: draftVerif };
    }
    resetNotulenBahasanInput(false);
    renderNotulenBahasanListUI();
  }

  const pesertaList = Array.from(document.querySelectorAll('.notulen-peserta-nama'))
    .map(i => i.value.trim())
    .filter(v => v !== '');

  if (pesertaList.length === 0) {
    alert('Mohon masukkan minimal 1 nama peserta hadir!');
    return;
  }
  if (notulenState.bahasanList.length === 0) {
    alert('Mohon tambahkan minimal 1 poin pembahasan ke daftar sebelah kanan!');
    return;
  }

  const idVal = document.getElementById('notulenId').value || String(Date.now());
  const existing = notulenState.allData.find(d => String(d.id) === String(idVal));

  const payload = {
    action: 'saveNotulen',
    id: Number(idVal),
    tanggal: tanggalIso,
    pemimpin: document.getElementById('notulen-pemimpin').value,
    Notulis: document.getElementById('notulen-notulis').value,
    peserta: pesertaList,
    bahasan: notulenState.bahasanList,
    kehadiran: existing ? normalizeNotulenArray(existing.kehadiran) : [],
    absenToken: notulenState.activeSessionCode || (existing ? (existing.absenToken || '') : ''),
    absenOpen: true
  };

  const btnSave = document.getElementById('btn-save-notulen');
  btnSave.disabled = true;
  btnSave.innerHTML = '<span>Menyimpan...</span>';

  try {
    const res = await fetch(NOTULENSI_API_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (json.success === false) throw new Error(json.error || 'Gagal menyimpan notulen');

    localStorage.removeItem(NOTULEN_CACHE_KEY);
    playSoftChime();
    showToast('Notulensi berhasil disimpan ke Arsip!', 'teal');
    resetNotulenFormCompletely();
    await fetchNotulenData();
  } catch (err) {
    alert('Gagal menyimpan: ' + err.message);
  } finally {
    btnSave.disabled = false;
    btnSave.innerHTML = '<i data-lucide="save" class="w-4 h-4"></i><span>Selesai / Simpan ke Arsip</span>';
    lucide.createIcons();
  }
}

function editNotulenData(id) {
  const item = notulenState.allData.find(d => String(d.id) === String(id));
  if (!item) return;

  notulenState.isProgrammaticUpdate = true;
  document.getElementById('notulenId').value = item.id;
  document.getElementById('notulen-tanggal').value = formatIsoToDdMmYyyy(item.tanggal || '');
  document.getElementById('notulen-pemimpin').value = item.pemimpin || '';
  document.getElementById('notulen-notulis').value = item.Notulis || '';

  document.getElementById('notulen-peserta-tbody').innerHTML = '';
  const pesertaArr = normalizeNotulenArray(item.peserta);
  if (pesertaArr.length > 0) {
    pesertaArr.forEach(p => tambahBarisPesertaNotulen(p));
  } else {
    tambahBarisPesertaNotulen('');
  }

  notulenState.bahasanList = [...normalizeNotulenArray(item.bahasan)];
  renderNotulenBahasanListUI();
  resetNotulenBahasanInput(false);
  notulenState.isProgrammaticUpdate = false;

  notulenState.activeSessionCode = item.absenToken || createNotulenSessionCode();
  saveNotulenBrowserCache();

  if (item.tanggal && item.pemimpin) {
    renderNotulenQrBox(notulenState.activeSessionCode);
    startNotulenAutoSyncAbsen();
  }

  document.getElementById('notulen-form-title').innerText = 'Edit Arsip Notulen';
  document.getElementById('btn-save-notulen').innerHTML = '<i data-lucide="save" class="w-4 h-4"></i><span>Update Final Notulen</span>';
  document.getElementById('btn-cancel-notulen').classList.remove('hidden');
  lucide.createIcons();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function previewNotulenData(id) {
  const item = notulenState.allData.find(d => String(d.id) === String(id));
  if (!item) return;

  const pesertaArr = normalizeNotulenArray(item.peserta);
  const bahasanArr = normalizeNotulenArray(item.bahasan);
  notulenState.currentPreviewItem = { ...item, peserta: pesertaArr, bahasan: bahasanArr };

  document.getElementById('np-tanggal').innerHTML = escapeNotulenText(formatIsoToDdMmYyyy(item.tanggal) || '-');
  document.getElementById('np-pemimpin').innerHTML = escapeNotulenText(item.pemimpin || '-');
  document.getElementById('np-notulis').innerHTML = escapeNotulenText(item.Notulis || '-');

  document.getElementById('np-peserta').innerHTML = pesertaArr.length > 0
    ? pesertaArr.map((p, i) => `<div>${i + 1}. ${escapeNotulenText(p)}</div>`).join('')
    : '<div>-</div>';

  document.getElementById('np-bahasan').innerHTML = bahasanArr.length > 0
    ? bahasanArr.map((b, idx) => `
        <div style="margin-bottom:8px;">
          <div style="margin-bottom:3px;"><strong>${idx + 1}. Pembahasan:</strong> ${escapeNotulenText(b.pembahasan || '-')}</div>
          <div style="margin-bottom:3px;"><strong>Tindak Lanjut:</strong> ${escapeNotulenText(b.tindakLanjut || '-')}</div>
          <div><strong>Konfirmasi / Verifikasi:</strong> ${escapeNotulenText(b.verifikasi || '-')}</div>
        </div>`).join('')
    : '<div>- Tidak ada data pembahasan -</div>';

  document.getElementById('notulen-preview-modal').classList.remove('hidden');
}

function closeNotulenPreview() {
  document.getElementById('notulen-preview-modal').classList.add('hidden');
}

function printNotulenDirectPDF() {
  const sheetClone = document.getElementById('notulen-printable-a4').cloneNode(true);
  const win = window.open('', '', 'height=800,width=900');
  win.document.write(`
    <html>
      <head>
        <title>Notulensi Morning Meeting</title>
        <style>
          @page { size: A4 portrait; margin: 5mm 2.5cm 2.5cm 4cm; }
          body { font-family: "Times New Roman", Times, serif; font-size: 12pt; line-height: 1.4; color: #000; margin: 0; padding: 0; }
          img { display: block; width: 100%; height: auto; }
        </style>
      </head>
      <body>${sheetClone.innerHTML}</body>
    </html>`);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); win.close(); }, 450);
}

async function saveNotulenPdfToLaptop() {
  const btn = document.getElementById('btn-save-notulen-laptop');
  const itemPayload = notulenState.currentPreviewItem;
  if (!itemPayload) return;

  const fileName = `Notulensi_${itemPayload.tanggal || 'notulen'}_${Date.now()}.pdf`;
  btn.disabled = true;
  btn.innerText = 'Membuat PDF...';

  try {
    const res = await fetch(NOTULENSI_API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'buildPdfBase64',
        item: itemPayload,
        fileName: fileName
      })
    });
    const pdfObj = await res.json();
    if (!pdfObj || !pdfObj.base64) throw new Error(pdfObj.error || 'Gagal membuat PDF');

    const binary = atob(pdfObj.base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const pdfBlob = new Blob([bytes], { type: 'application/pdf' });

    const blobUrl = URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    showToast('PDF berhasil diunduh ke laptop!', 'teal');
  } catch (err) {
    alert('Gagal menyimpan PDF ke laptop: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '📥 Save ke Laptop';
  }
}

async function saveNotulenPdfToDrive() {
  const btn = document.getElementById('btn-save-notulen-drive');
  const itemPayload = notulenState.currentPreviewItem;
  if (!itemPayload) return;

  const fileName = `Notulensi_${itemPayload.tanggal || 'notulen'}_${Date.now()}.pdf`;
  btn.disabled = true;
  btn.innerText = 'Menyimpan ke Drive...';

  try {
    const res = await fetch(NOTULENSI_API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'savePdfToDrive',
        item: itemPayload,
        fileName: fileName
      })
    });
    const json = await res.json();
    if (json && json.success) {
      playSoftChime();
      showToast('PDF Notulensi tersimpan di Google Drive!', 'teal');
      if (json.url) window.open(json.url, '_blank');
    } else {
      throw new Error(json.error || 'Gagal menyimpan ke Drive');
    }
  } catch (err) {
    alert('Gagal menyimpan ke Google Drive: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '☁️ Save ke Google Drive';
  }
}