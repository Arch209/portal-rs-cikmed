let mfkState = {
  loading: false,
  activeMonth: '',
  availableMonths: [],
  stats: { total: 0, menunggu: 0, proses: 0, selesai: 0, rekomendasiGanti: 0, kritis: 0 },
  tickets: [],
  lastKnownMenunggu: null,
  subTab: 'dashboard',
  filterUnit: 'ALL',
  filterStatus: 'ALL',
  filterUrgensi: 'ALL',
  searchQuery: '',
  selectedDashboardRow: null,
  umumFilterUrgensi: 'ALL',
  umumFilterStatus: 'BELUM',
  selectedTicketForUpdate: null,
  umumPinUnlocked: sessionStorage.getItem('cikmed_umum_pin') || '',
  draftPhotoBase64: '',
  suppressNextNotif: false
};

function getMfkSafeConstants() {
  return {
    unitList: (typeof UNIT_LIST !== 'undefined' && Array.isArray(UNIT_LIST)) ? UNIT_LIST : [],
    ruanganMfkList: (typeof RUANGAN_MFK_LIST !== 'undefined' && Array.isArray(RUANGAN_MFK_LIST)) ? RUANGAN_MFK_LIST : [],
    kategoriPenyebabList: (typeof KATEGORI_PENYEBAB_LIST !== 'undefined' && Array.isArray(KATEGORI_PENYEBAB_LIST)) ? KATEGORI_PENYEBAB_LIST : [],
    jenisFasilitasList: (typeof JENIS_FASILITAS_LIST !== 'undefined' && Array.isArray(JENIS_FASILITAS_LIST)) ? JENIS_FASILITAS_LIST : [],
    jenisFasilitasDetail: (typeof JENIS_FASILITAS_DETAIL !== 'undefined' && Array.isArray(JENIS_FASILITAS_DETAIL)) ? JENIS_FASILITAS_DETAIL : [],
    statusList: (typeof STATUS_LIST !== 'undefined' && Array.isArray(STATUS_LIST))
      ? STATUS_LIST
      : ['Menunggu', 'Proses', 'Rekomendasi Ganti', 'Selesai']
  };
}

function getMfkUnitAndRoomOptionsHtml(selectedVal = '', includeAllOption = false) {
  const { unitList, ruanganMfkList } = getMfkSafeConstants();

  let html = includeAllOption
    ? `<option value="ALL" ${selectedVal === 'ALL' ? 'selected' : ''}>Semua Unit / Lokasi</option>`
    : `<option value="">-- Pilih Unit / Lokasi Spesifik --</option>`;

  if (ruanganMfkList.length > 0) {
    html += `<optgroup label="Unit Kerja RS Cikmed">`;
    html += unitList.map(u => `<option value="${u}" ${selectedVal === u ? 'selected' : ''}>${u}</option>`).join('');
    html += `</optgroup><optgroup label="Ruangan / Lokasi Spesifik (MFK)">`;
    html += ruanganMfkList.map(r => {
      const nama = typeof r === 'string' ? r : (r.nama || '');
      const unitInduk = typeof r === 'object' && r.unit ? ` (${r.unit})` : '';
      return `<option value="${nama}" ${selectedVal === nama ? 'selected' : ''}>${nama}${unitInduk}</option>`;
    }).join('');
    html += `</optgroup>`;
  } else {
    html += unitList.map(u => `<option value="${u}" ${selectedVal === u ? 'selected' : ''}>${u}</option>`).join('');
  }

  return html;
}

async function fetchMfkTickets(showToastOnManual = false, monthOverride = '') {
  if (typeof MFK_API_URL === 'undefined' || !MFK_API_URL) {
    console.warn('MFK_API_URL belum didefinisikan.');
    if (typeof currentSection !== 'undefined' && currentSection === 'mfk-workspace' && mfkState.subTab === 'dashboard') {
      renderMfkWorkspace();
    }
    return;
  }

  try {
    mfkState.loading = true;
    const targetMonth = monthOverride || mfkState.activeMonth || '';
    const url = targetMonth ? `${MFK_API_URL}?month=${encodeURIComponent(targetMonth)}` : MFK_API_URL;

    const res = await fetch(url);
    const data = await res.json();

    if (data.success) {
      const prevMenunggu = mfkState.lastKnownMenunggu;
      const newMenunggu = data.stats?.menunggu || 0;

      mfkState.activeMonth = data.activeMonth || '';
      mfkState.availableMonths = data.availableMonths || [];
      mfkState.stats = data.stats || { total: 0, menunggu: 0, proses: 0, selesai: 0, rekomendasiGanti: 0, kritis: 0 };
      mfkState.tickets = data.tickets || [];
      mfkState.lastKnownMenunggu = newMenunggu;

      updateNotificationBadges();

      if (prevMenunggu !== null && newMenunggu > prevMenunggu) {
        const selisih = newMenunggu - prevMenunggu;
        const tiketTerbaru = mfkState.tickets.find(t => String(t.status).toLowerCase() === 'menunggu');
        const detailText = tiketTerbaru
          ? `Unit ${tiketTerbaru.unit}: ${tiketTerbaru.aset} (${tiketTerbaru.uraian})`
          : `Ada ${selisih} laporan kerusakan fasilitas baru menunggu respon Bagian Umum.`;

        if (typeof notifyIncomingPortalEvent === 'function') {
          notifyIncomingPortalEvent({
            moduleKey: 'mfk',
            incomingDelta: selisih,
            title: `Laporan Kerusakan Baru (${selisih} Tiket)`,
            detailText: detailText,
            onClickAction: () => openMfkWorkspace('dashboard')
          });
        }
      } else if (showToastOnManual && typeof showToast === 'function') {
        showToast(`Data periode ${data.activeMonth} berhasil diperbarui.`, 'teal');
      }

      // Jangan render ulang workspace saat user sedang mengetik di form-unit atau panel-umum
      const isEditingForm = mfkState.subTab === 'form-unit' || mfkState.subTab === 'panel-umum';
      if (typeof currentSection !== 'undefined' && currentSection === 'mfk-workspace') {
        if (!isEditingForm || showToastOnManual) {
          renderMfkWorkspace();
        }
      } else if (typeof SECTION_META !== 'undefined' && SECTION_META[currentSection]?.type === 'apps' && typeof renderContent === 'function') {
        renderContent();
      }
    }
  } catch (err) {
    console.error('Gagal mengambil data MFK:', err);
    const syncEl = document.getElementById('sync-status-text');
    if (syncEl) syncEl.textContent = 'Offline / Cek Koneksi API';
    if (typeof currentSection !== 'undefined' && currentSection === 'mfk-workspace' && mfkState.subTab === 'dashboard') {
      renderMfkWorkspace();
    }
  } finally {
    mfkState.loading = false;
  }
}

function updateNotificationBadges() {
  const count = mfkState.stats?.menunggu || 0;
  const sideBadge = document.getElementById('sidebar-mfk-badge');
  const bellBadge = document.getElementById('header-notif-badge');
  const notifList = document.getElementById('notif-list');

  if (sideBadge && bellBadge) {
    if (count > 0) {
      sideBadge.textContent = count;
      sideBadge.classList.remove('hidden');
      bellBadge.textContent = count;
      bellBadge.classList.remove('hidden');
    } else {
      sideBadge.classList.add('hidden');
      bellBadge.classList.add('hidden');
    }
  }

  if (!notifList) return;
  const pendingTickets = (mfkState.tickets || []).filter(t => String(t.status).toLowerCase() === 'menunggu');
  if (pendingTickets.length === 0) {
    notifList.innerHTML = `<div class="p-6 text-center"><p class="text-xs font-semibold text-slate-600">Tidak ada laporan baru yang menunggu</p><p class="text-[11px] text-slate-400 mt-0.5">Semua tiket bulan ${mfkState.activeMonth || 'ini'} sudah direspon.</p></div>`;
  } else {
    notifList.innerHTML = pendingTickets.slice(0, 8).map(t => `<div onclick="jumpToTicketResponse(${t.rowNumber})" class="p-3.5 hover:bg-slate-50 cursor-pointer transition flex items-start justify-between gap-2.5"><div class="min-w-0"><div class="flex items-center gap-1.5"><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">#${t.no}</span><span class="text-xs font-bold text-slate-800 truncate">${t.unit}</span>${Number(t.urgensi) === 3 ? '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-600">Urgensi 3</span>' : ''}</div><p class="text-xs font-medium text-slate-700 truncate mt-1">${t.aset}</p><p class="text-[11px] text-slate-500 line-clamp-1">${t.uraian}</p></div><span class="text-[10px] text-slate-400 shrink-0">${t.tanggalRusak}</span></div>`).join('');
  }
}

function toggleNotifDropdown() {
  const dd = document.getElementById('notif-dropdown');
  if (dd) dd.classList.toggle('hidden');
}

document.addEventListener('click', (e) => {
  const dd = document.getElementById('notif-dropdown');
  const btn = document.getElementById('notif-bell-btn');
  if (dd && btn && !dd.contains(e.target) && !btn.contains(e.target)) {
    dd.classList.add('hidden');
  }
});

function openMfkWorkspace(tabName = 'dashboard') {
  const dd = document.getElementById('notif-dropdown');
  if (dd) dd.classList.add('hidden');

  mfkState.subTab = tabName;
  if (typeof selectSection === 'function') {
    selectSection('mfk-workspace');
  }
  renderMfkWorkspace();

  if (mfkState.tickets.length === 0) {
    fetchMfkTickets(false);
  }
}

function jumpToTicketResponse(rowNumber) {
  const dd = document.getElementById('notif-dropdown');
  if (dd) dd.classList.add('hidden');

  const target = mfkState.tickets.find(t => t.rowNumber === rowNumber);
  if (target) {
    const isBelum = String(target.status).toLowerCase() === 'menunggu';
    mfkState.umumFilterStatus = isBelum ? 'BELUM' : 'SUDAH';
    mfkState.umumFilterUrgensi = 'ALL';
  }
  mfkState.selectedTicketForUpdate = rowNumber;
  openMfkWorkspace('panel-umum');
}

function selectMfkDashboardRow(rowNumber) {
  const prevScrollY = window.scrollY;
  mfkState.selectedDashboardRow = rowNumber;
  renderMfkWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });
}

function handleMfkSearchInput(val) {
  const prevScrollY = window.scrollY;
  mfkState.searchQuery = val;
  mfkState.selectedDashboardRow = null;
  renderMfkWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });

  const inp = document.getElementById('mfk-search-input');
  if (inp) {
    inp.focus();
    const len = inp.value.length;
    inp.setSelectionRange(len, len);
  }
}

function formatWaktuPemisah(str) {
  if (!str) return '';
  return String(str).trim().replace(/^(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d{1,2}:\d{2})$/, '$1 || $2');
}

function parseMfkTimelineSteps(ticket) {
  const steps = [];
  const raw = String(ticket.tindakLanjut || '').trim();

  if (raw && raw !== '-') {
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    lines.forEach(line => {
      const match = line.match(/^\[([^\]]+?)\s*•\s*([^\]]+?)\]\s*(.*)$/);
      if (match) {
        steps.push({
          waktu: match[1].trim(),
          status: match[2].trim(),
          catatan: match[3].trim() || '-'
        });
      } else {
        if (steps.length > 0 && !line.startsWith('[')) {
          steps[steps.length - 1].catatan += `\n${line}`;
        } else {
          steps.push({
            waktu: formatWaktuPemisah(ticket.waktuRespon || ticket.tanggalRusak) || '-',
            status: ticket.status || 'Update',
            catatan: line
          });
        }
      }
    });
  }

  steps.push({
    waktu: formatWaktuPemisah(ticket.tanggalRusak) || '-',
    status: 'Laporan Masuk (Unit)',
    catatan: `${ticket.uraian || '-'} (Unit: ${ticket.unit || '-'})`
  });

  return steps;
}

function handleMfkPhotoSelect(input) {
  const file = input.files?.[0];
  const previewWrap = document.getElementById('mfk-photo-preview-wrap');
  const previewImg = document.getElementById('mfk-photo-preview-img');
  if (!file) {
    mfkState.draftPhotoBase64 = '';
    if (previewWrap) previewWrap.classList.add('hidden');
    return;
  }

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 1024;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.75);
      mfkState.draftPhotoBase64 = compressedDataUrl;

      if (previewImg) previewImg.src = compressedDataUrl;
      if (previewWrap) previewWrap.classList.remove('hidden');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function clearMfkPhotoDraft() {
  mfkState.draftPhotoBase64 = '';
  const input = document.getElementById('mfk-foto');
  const previewWrap = document.getElementById('mfk-photo-preview-wrap');
  if (input) input.value = '';
  if (previewWrap) previewWrap.classList.add('hidden');
}

function openMfkPhotoModal(photoUrl, titleText) {
  if (!photoUrl) return;
  const targetModal = typeof modal !== 'undefined' && modal ? modal : document.getElementById('app-modal');
  const targetExt = typeof modalExtLink !== 'undefined' && modalExtLink ? modalExtLink : document.getElementById('modal-ext-link');
  const targetTitle = typeof modalTitle !== 'undefined' && modalTitle ? modalTitle : document.getElementById('modal-title');
  const targetBody = typeof modalBody !== 'undefined' && modalBody ? modalBody : document.getElementById('modal-body');

  if (!targetModal || !targetBody) {
    window.open(photoUrl, '_blank');
    return;
  }

  targetModal.classList.remove('hidden');
  if (targetExt) {
    targetExt.href = photoUrl;
    targetExt.classList.remove('hidden');
  }
  if (targetTitle) {
    targetTitle.textContent = titleText || 'Foto Bukti Kerusakan Fasilitas';
  }
  targetBody.innerHTML = `
    <div class="p-4 bg-slate-950 flex items-center justify-center min-h-[50vh]">
      <img src="${photoUrl}" alt="Foto Kerusakan" class="max-h-[75vh] w-auto rounded-2xl object-contain shadow-2xl" />
    </div>
  `;
}

function toggleMfkQuickFilter(type, value) {
  const prevScrollY = window.scrollY;
  if (type === 'ALL') {
    mfkState.filterStatus = 'ALL';
    mfkState.filterUrgensi = 'ALL';
  } else if (type === 'STATUS') {
    mfkState.filterUrgensi = 'ALL';
    mfkState.filterStatus = (mfkState.filterStatus === value) ? 'ALL' : value;
  } else if (type === 'URGENSI') {
    mfkState.filterStatus = 'ALL';
    mfkState.filterUrgensi = (String(mfkState.filterUrgensi) === String(value)) ? 'ALL' : String(value);
  }
  mfkState.selectedDashboardRow = null;
  renderMfkWorkspace();
  window.scrollTo({ top: prevScrollY, behavior: 'instant' });
}

function renderMfkWorkspace() {
  const targetWorkspace = (typeof workspaceEl !== 'undefined' && workspaceEl)
    ? workspaceEl
    : document.getElementById('workspace-container');
  if (!targetWorkspace) {
    console.error('Elemen #workspace-container tidak ditemukan.');
    return;
  }

  const {
    kategoriPenyebabList,
    jenisFasilitasList,
    jenisFasilitasDetail,
    statusList
  } = getMfkSafeConstants();

  const s = mfkState.stats || { total: 0, menunggu: 0, proses: 0, selesai: 0, rekomendasiGanti: 0, kritis: 0 };
  const monthOptions = (mfkState.availableMonths && mfkState.availableMonths.length ? mfkState.availableMonths : [mfkState.activeMonth || 'Des 2026'])
    .map(m => `<option value="${m}" ${m === mfkState.activeMonth ? 'selected' : ''}>Periode: ${m}</option>`)
    .join('');

  const subNavHtml = `
  <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
    <div class="flex flex-wrap items-center gap-2">
      <button onclick="mfkState.subTab='dashboard'; renderMfkWorkspace()" class="ios-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition ${mfkState.subTab === 'dashboard' ? 'bg-teal-600 text-white shadow-md shadow-teal-600/25' : 'sec-btn'}"><i data-lucide="layout-dashboard" class="w-3.5 h-3.5"></i><span>Dashboard Monitoring (${s.total || 0})</span></button>
      <button onclick="mfkState.subTab='form-unit'; renderMfkWorkspace()" class="ios-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition ${mfkState.subTab === 'form-unit' ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25' : 'sec-btn'}"><i data-lucide="plus-circle" class="w-3.5 h-3.5"></i><span>Buat Laporan Baru (Unit)</span></button>
      <button onclick="mfkState.subTab='panel-umum'; renderMfkWorkspace()" class="ios-btn px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition ${mfkState.subTab === 'panel-umum' ? 'bg-slate-900 text-white shadow-md' : 'sec-btn'}"><i data-lucide="shield-check" class="w-3.5 h-3.5"></i><span>Panel Tindak Lanjut Umum</span>${s.menunggu > 0 ? `<span class="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">${s.menunggu}</span>` : ''}</button>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <select onchange="fetchMfkTickets(true, this.value)" class="form-input px-3 py-2 rounded-2xl text-xs font-semibold shadow-sm focus:outline-none">${monthOptions}</select>
      <button onclick="fetchMfkTickets(true)" class="ios-btn sec-btn px-3 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5" title="Sinkronkan Data"><i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i><span>Sync</span></button>
      <button onclick="printMonthlyMfkReport()" class="ios-btn sec-btn px-3 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5" title="Cetak Laporan Bulanan MFK (A4)"><i data-lucide="printer" class="w-3.5 h-3.5 text-teal-600"></i><span>Cetak A4</span></button>
      <button type="button" onclick="openMfkSpreadsheet()" class="ios-btn sec-btn px-3 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5" title="Lihat Spreadsheet Asli"><i data-lucide="lock" class="w-3.5 h-3.5 text-emerald-600"></i><span class="hidden sm:inline">Sheet</span></button>
      <button onclick="selectSection('fasilitas')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5"><i data-lucide="arrow-left" class="w-3.5 h-3.5"></i><span>Kembali</span></button>
    </div>
  </div>`;

  let tabBodyHtml = '';

  if (mfkState.subTab === 'dashboard') {
    const q = (mfkState.searchQuery || '').toLowerCase().trim();
    const filteredTickets = (mfkState.tickets || [])
      .filter(t => {
        const matchUnit = mfkState.filterUnit === 'ALL' || String(t.unit || '').toLowerCase() === mfkState.filterUnit.toLowerCase();
        const matchStatus = mfkState.filterStatus === 'ALL' || String(t.status || '').toLowerCase() === mfkState.filterStatus.toLowerCase();
        const matchUrgensi = !mfkState.filterUrgensi || mfkState.filterUrgensi === 'ALL' || String(t.urgensi) === String(mfkState.filterUrgensi);
        const matchQuery = !q ||
          String(t.no || '').toLowerCase().includes(q) ||
          String(t.unit || '').toLowerCase().includes(q) ||
          String(t.aset || '').toLowerCase().includes(q) ||
          String(t.uraian || '').toLowerCase().includes(q) ||
          String(t.kategori || '').toLowerCase().includes(q);
        return matchUnit && matchStatus && matchUrgensi && matchQuery;
      })
      .sort((a, b) => Number(a.no) - Number(b.no));

    let activeTicket = filteredTickets.find(t => t.rowNumber === mfkState.selectedDashboardRow) || filteredTickets[0] || null;
    if (activeTicket) {
      mfkState.selectedDashboardRow = activeTicket.rowNumber;
    }

    const unitFilterOptions = getMfkUnitAndRoomOptionsHtml(mfkState.filterUnit, true);

    const isAllActive   = (mfkState.filterStatus === 'ALL' && (!mfkState.filterUrgensi || mfkState.filterUrgensi === 'ALL'));
    const isMenungguAct = (mfkState.filterStatus === 'Menunggu');
    const isProsesAct   = (mfkState.filterStatus === 'Proses');
    const isGantiAct    = (mfkState.filterStatus === 'Rekomendasi Ganti');
    const isSelesaiAct  = (mfkState.filterStatus === 'Selesai');
    const isKritisAct   = (String(mfkState.filterUrgensi) === '3');

    const kpiCardsHtml = `<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
      <button type="button" onclick="toggleMfkQuickFilter('ALL', 'ALL')" class="ios-btn glass-card text-left rounded-2xl p-4 transition-all cursor-pointer ${isAllActive ? 'ring-2 ring-teal-600 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-semibold" style="color: var(--text-muted)">Total Laporan</p>
          ${isAllActive ? '<span class="w-2.5 h-2.5 rounded-full bg-teal-600 ring-4 ring-teal-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1" style="color: var(--text-primary)">${s.total || 0}</p>
        <p class="text-[10px] font-semibold text-teal-600 mt-1">${mfkState.activeMonth || 'Periode Aktif'}</p>
      </button>

      <button type="button" onclick="toggleMfkQuickFilter('STATUS', 'Menunggu')" class="ios-btn glass-card text-left rounded-2xl p-4 transition-all cursor-pointer ${isMenungguAct ? 'ring-2 ring-amber-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-semibold text-amber-600">Menunggu Respon</p>
          ${isMenungguAct ? '<span class="w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-amber-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-amber-600">${s.menunggu || 0}</p>
        <p class="text-[10px] font-medium mt-1" style="color: var(--text-muted)">Antrean Awal Umum</p>
      </button>

      <button type="button" onclick="toggleMfkQuickFilter('STATUS', 'Proses')" class="ios-btn glass-card text-left rounded-2xl p-4 transition-all cursor-pointer ${isProsesAct ? 'ring-2 ring-sky-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-semibold text-sky-600">Sedang Diproses</p>
          ${isProsesAct ? '<span class="w-2.5 h-2.5 rounded-full bg-sky-500 ring-4 ring-sky-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-sky-600">${s.proses || 0}</p>
        <p class="text-[10px] font-medium mt-1" style="color: var(--text-muted)">Dalam Perbaikan</p>
      </button>

      <button type="button" onclick="toggleMfkQuickFilter('STATUS', 'Rekomendasi Ganti')" class="ios-btn glass-card text-left rounded-2xl p-4 transition-all cursor-pointer ${isGantiAct ? 'ring-2 ring-purple-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-semibold text-purple-600">Rekomendasi Ganti</p>
          ${isGantiAct ? '<span class="w-2.5 h-2.5 rounded-full bg-purple-500 ring-4 ring-purple-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-purple-600">${s.rekomendasiGanti || 0}</p>
        <p class="text-[10px] font-medium mt-1" style="color: var(--text-muted)">Pengajuan Pengadaan</p>
      </button>

      <button type="button" onclick="toggleMfkQuickFilter('STATUS', 'Selesai')" class="ios-btn glass-card text-left rounded-2xl p-4 transition-all cursor-pointer ${isSelesaiAct ? 'ring-2 ring-emerald-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-semibold text-emerald-600">Selesai Perbaikan</p>
          ${isSelesaiAct ? '<span class="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-emerald-600">${s.selesai || 0}</p>
        <p class="text-[10px] font-medium mt-1" style="color: var(--text-muted)">Tuntas &amp; Berfungsi</p>
      </button>

      <button type="button" onclick="toggleMfkQuickFilter('URGENSI', '3')" class="ios-btn glass-card text-left rounded-2xl p-4 transition-all cursor-pointer ${isKritisAct ? 'ring-2 ring-rose-500 shadow-md' : 'opacity-80 hover:opacity-100'}">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] font-semibold text-rose-600">Urgensi Kritis (3)</p>
          ${isKritisAct ? '<span class="w-2.5 h-2.5 rounded-full bg-rose-500 ring-4 ring-rose-500/20 shrink-0"></span>' : ''}
        </div>
        <p class="text-2xl font-extrabold mt-1 text-rose-600">${s.kritis || 0}</p>
        <p class="text-[10px] font-medium mt-1" style="color: var(--text-muted)">Prioritas Utama</p>
      </button>
    </div>`;

    const tableRowsHtml = filteredTickets.length === 0
      ? `<tr><td colspan="6" class="py-10 px-4 text-center"><p class="text-sm font-bold" style="color: var(--text-primary)">${mfkState.loading ? 'Memuat data laporan dari Google Sheets...' : 'Tidak ada laporan kerusakan yang cocok dengan filter'}</p><p class="text-xs mt-1" style="color: var(--text-muted)">Ubah filter atau klik "Buat Laporan Baru (Unit)" untuk menambah laporan.</p></td></tr>`
      : filteredTickets.map(t => {
          const isSelected = activeTicket && t.rowNumber === activeTicket.rowNumber;
          const stLower = String(t.status || '').toLowerCase();
          const statusPill = stLower === 'selesai'
            ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30'
            : stLower === 'proses'
              ? 'bg-sky-500/15 text-sky-600 border-sky-500/30'
              : stLower === 'rekomendasi ganti'
                ? 'bg-purple-500/15 text-purple-600 border-purple-500/30'
                : 'bg-amber-500/15 text-amber-600 border-amber-500/30';

          const urgPill = Number(t.urgensi) === 3
            ? 'bg-rose-600 text-white'
            : Number(t.urgensi) === 2
              ? 'bg-amber-400 text-slate-950'
              : 'bg-emerald-600 text-white';

          const urgLabel = Number(t.urgensi) === 3 ? 'KRITIS (3)' : Number(t.urgensi) === 2 ? 'SEDANG (2)' : 'RENDAH (1)';
          const timelineCount = parseMfkTimelineSteps(t).length;

          const dtParts = String(t.tanggalRusak || '').split(/\s*\|\|\s*|\s+/);
          const tglOnly = dtParts[0] || '-';
          const jamOnly = dtParts[1] || '-';

          let subStatusWaktu = `Input: ${formatWaktuPemisah(t.tanggalRusak)}`;
          if (stLower === 'selesai' && t.tanggalSelesai) {
            subStatusWaktu = `Selesai: ${formatWaktuPemisah(t.tanggalSelesai)} • ${timelineCount} log`;
          } else if (t.waktuRespon) {
            subStatusWaktu = `Respon: ${formatWaktuPemisah(t.waktuRespon)} • ${timelineCount} log`;
          }

          return `<tr onclick="selectMfkDashboardRow(${t.rowNumber})" class="cursor-pointer border-b border-slate-200/50 transition ${isSelected ? 'bg-teal-500/12' : 'hover:bg-slate-500/5'}">
            <td class="py-3.5 px-3 text-center font-bold text-xs whitespace-nowrap" style="color: var(--text-primary)">${t.no}</td>
            <td class="py-3.5 px-3 align-top whitespace-nowrap">
              <p class="text-xs font-extrabold" style="color: var(--text-primary)">${tglOnly}</p>
              <p class="text-[11px] font-bold text-teal-600 mt-0.5">${t.unit}</p>
              <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Jam: ${jamOnly}</p>
            </td>
            <td class="py-3.5 px-3 align-top">
              <div class="flex flex-wrap items-center gap-1 mb-1">
                ${t.jenisFasilitas ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-600">${t.jenisFasilitas}</span>` : ''}
                ${t.kategori && t.kategori !== '-' ? `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-500/10" style="color: var(--text-secondary)">${t.kategori}</span>` : ''}
              </div>
              <p class="text-xs font-extrabold leading-snug" style="color: var(--text-primary)">${t.aset}</p>
              <p class="text-[11px] line-clamp-1 mt-0.5" style="color: var(--text-secondary)">${t.uraian}</p>
            </td>
            <td class="py-3.5 px-3 text-center align-middle whitespace-nowrap">
              <span class="inline-block text-[10px] font-extrabold px-2.5 py-1 rounded-full ${urgPill}">${urgLabel}</span>
              ${t.tingkatKerusakan ? `<p class="text-[10px] font-semibold mt-1" style="color: var(--text-muted)">Rusak Tk. ${t.tingkatKerusakan}</p>` : ''}
            </td>
            <td class="py-3.5 px-3 align-middle">
              <span class="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusPill}">${t.status}</span>
              <p class="text-[10px] font-semibold text-teal-600 mt-1">${subStatusWaktu}</p>
            </td>
            <td class="py-3.5 px-3 text-center align-middle whitespace-nowrap" onclick="event.stopPropagation()">
              <div class="inline-flex items-center gap-1">
                <button type="button" onclick="selectMfkDashboardRow(${t.rowNumber})" title="Lihat Detail & Riwayat di Panel Kanan" class="p-1.5 rounded-xl ${isSelected ? 'bg-teal-600 text-white' : 'bg-sky-500/15 text-sky-600 hover:bg-sky-500/25'} transition"><i data-lucide="eye" class="w-3.5 h-3.5"></i></button>
                <button type="button" onclick="jumpToTicketResponse(${t.rowNumber})" title="Tindak Lanjuti / Update Status (Umum)" class="p-1.5 rounded-xl bg-slate-500/10 hover:bg-teal-600 hover:text-white transition" style="color: var(--text-primary)"><i data-lucide="edit-3" class="w-3.5 h-3.5"></i></button>
              </div>
            </td>
          </tr>`;
        }).join('');

    let rightDetailPanelHtml = '';
    if (!activeTicket) {
      rightDetailPanelHtml = `<div class="glass-card no-lift rounded-3xl p-6 text-center">
        <div class="w-12 h-12 rounded-2xl bg-slate-500/10 mx-auto flex items-center justify-center mb-3" style="color: var(--text-muted)"><i data-lucide="clipboard-list" class="w-6 h-6"></i></div>
        <p class="text-xs font-bold" style="color: var(--text-primary)">Belum Ada Laporan Dipilih</p>
        <p class="text-[11px] mt-1" style="color: var(--text-muted)">Klik salah satu baris laporan kerusakan di tabel sebelah kiri untuk melihat detail analisis dan riwayat tindak lanjutnya.</p>
      </div>`;
    } else {
      const urgPillRight = Number(activeTicket.urgensi) === 3
        ? 'bg-rose-600 text-white'
        : Number(activeTicket.urgensi) === 2
          ? 'bg-amber-400 text-slate-950'
          : 'bg-emerald-600 text-white';
      const urgTextRight = Number(activeTicket.urgensi) === 3 ? 'KRITIS (Urgensi 3)' : Number(activeTicket.urgensi) === 2 ? 'SEDANG (Urgensi 2)' : 'RENDAH (Urgensi 1)';

      const timelineSteps = parseMfkTimelineSteps(activeTicket);
      const safeRightUnit = String(activeTicket.unit || '').replace(/'/g, "\\'");
      const safeRightAset = String(activeTicket.aset || '').replace(/'/g, "\\'");

      const timelineHtml = timelineSteps.map((step, idx) => {
        const isLatest = idx === 0;
        const isSelesaiStep = String(step.status || '').toLowerCase().includes('selesai');
        const dotClass = isLatest || isSelesaiStep ? 'bg-teal-500 ring-4 ring-teal-500/20' : 'bg-slate-400';
        const lineClass = idx === timelineSteps.length - 1 ? 'hidden' : (isLatest ? 'bg-teal-500' : 'bg-slate-300/70');

        return `<div class="relative pl-5 pb-4 last:pb-0">
          <span class="absolute left-[4.5px] top-2 bottom-0 w-[2px] ${lineClass}"></span>
          <span class="absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full ${dotClass}"></span>
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <span class="text-xs font-extrabold" style="color: var(--text-primary)">${step.status}</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-500/12" style="color: var(--text-secondary)">${step.waktu}</span>
          </div>
          <p class="text-[11px] mt-1 leading-relaxed whitespace-pre-line" style="color: var(--text-secondary)">${step.catatan}</p>
        </div>`;
      }).join('');

      rightDetailPanelHtml = `<div class="space-y-4">
        <div class="glass-card no-lift rounded-3xl p-5">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-teal-600">KETERANGAN DETAIL &amp; AUDIT TRAIL MFK</p>
              <h3 class="text-base font-extrabold mt-1 leading-snug" style="color: var(--text-primary)">${activeTicket.aset}</h3>
              <p class="text-[11px] font-semibold mt-0.5" style="color: var(--text-muted)">Tiket #${activeTicket.no} &bull; Unit: <span class="font-bold text-teal-600">${activeTicket.unit}</span></p>
            </div>
            <span class="text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${urgPillRight}">${urgTextRight}</span>
          </div>

          <div class="mt-3 p-3 rounded-2xl bg-slate-500/8 text-xs space-y-1.5">
            <p><span class="font-bold" style="color: var(--text-primary)">Keluhan Unit:</span> <span style="color: var(--text-secondary)">${activeTicket.uraian || '-'}</span></p>
            <p><span class="font-bold" style="color: var(--text-primary)">Analisis Awal Umum:</span> <span style="color: var(--text-secondary)">${activeTicket.analisisAwal || '-'}</span></p>
            <div class="flex flex-wrap gap-1.5 pt-1">
              ${activeTicket.jenisFasilitas ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-600">${activeTicket.jenisFasilitas}</span>` : ''}
              ${activeTicket.kategori && activeTicket.kategori !== '-' ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700">${activeTicket.kategori}</span>` : ''}
              ${activeTicket.tingkatKerusakan ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-600">Tingkat Rusak: ${activeTicket.tingkatKerusakan}</span>` : ''}
            </div>
          </div>

          ${activeTicket.fotoUrl ? `<div class="mt-3">
            <button type="button" onclick="openMfkPhotoModal('${activeTicket.fotoUrl}', '#${activeTicket.no} • ${safeRightUnit} - ${safeRightAset}')" class="w-full py-2 px-3 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 text-xs font-bold flex items-center justify-center gap-1.5 transition">
              <i data-lucide="image" class="w-4 h-4"></i>
              <span>Lihat Foto Bukti Kerusakan</span>
            </button>
          </div>` : ''}

          <div class="grid grid-cols-3 gap-2 mt-3.5">
            <div class="p-2.5 rounded-2xl bg-slate-500/8">
              <p class="text-[10px] font-semibold" style="color: var(--text-muted)">Waktu Lapor</p>
              <p class="text-[11px] font-extrabold mt-0.5 leading-tight" style="color: var(--text-primary)">${formatWaktuPemisah(activeTicket.tanggalRusak) || '-'}</p>
            </div>
            <div class="p-2.5 rounded-2xl bg-slate-500/8">
              <p class="text-[10px] font-semibold" style="color: var(--text-muted)">Respon Awal</p>
              <p class="text-[11px] font-extrabold mt-0.5 leading-tight" style="color: var(--text-primary)">${activeTicket.waktuRespon ? formatWaktuPemisah(activeTicket.waktuRespon) : 'Belum direspon'}</p>
            </div>
            <div class="p-2.5 rounded-2xl ${String(activeTicket.status).toLowerCase() === 'selesai' ? 'bg-emerald-500/15' : 'bg-slate-500/8'}">
              <p class="text-[10px] font-semibold ${String(activeTicket.status).toLowerCase() === 'selesai' ? 'text-emerald-700' : ''}" style="${String(activeTicket.status).toLowerCase() === 'selesai' ? '' : 'color: var(--text-muted)'}">Waktu Selesai</p>
              <p class="text-[11px] font-extrabold mt-0.5 leading-tight ${String(activeTicket.status).toLowerCase() === 'selesai' ? 'text-emerald-700' : ''}" style="${String(activeTicket.status).toLowerCase() === 'selesai' ? '' : 'color: var(--text-primary)'}">${String(activeTicket.status).toLowerCase() === 'selesai' && activeTicket.tanggalSelesai ? `${formatWaktuPemisah(activeTicket.tanggalSelesai)} (${activeTicket.durasi || '-'})` : 'Proses'}</p>
            </div>
          </div>

          <div class="mt-3.5 pt-3 card-divider">
            <button type="button" onclick="jumpToTicketResponse(${activeTicket.rowNumber})" class="ios-btn w-full py-2.5 px-4 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-600/20 flex items-center justify-center gap-1.5 transition">
              <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
              <span>Update Progres / Tindak Lanjuti (#${activeTicket.no})</span>
            </button>
          </div>
        </div>

        <div class="glass-card no-lift rounded-3xl p-5">
          <div class="flex items-center justify-between mb-3">
            <p class="text-xs font-extrabold uppercase tracking-wider text-teal-600">RIWAYAT WAKTU TINDAK LANJUT (${timelineSteps.length} TAHAP)</p>
          </div>
          <div class="max-h-64 overflow-y-auto pr-1.5">
            ${timelineHtml}
          </div>
        </div>
      </div>`;
    }

    tabBodyHtml = `${kpiCardsHtml}
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div class="lg:col-span-8 glass-card no-lift rounded-3xl p-4 sm:p-5">
        <div class="flex flex-wrap items-center gap-2 mb-4">
          <div class="relative flex-1 min-w-[200px]">
            <input id="mfk-search-input" type="text" value="${mfkState.searchQuery || ''}" oninput="handleMfkSearchInput(this.value)" placeholder="Cari aset, keluhan, unit, atau #tiket..." class="form-input w-full pl-3.5 pr-3 py-2 rounded-2xl text-xs font-medium" />
          </div>
          <select onchange="mfkState.filterUnit=this.value; mfkState.selectedDashboardRow=null; renderMfkWorkspace()" class="form-input px-3 py-2 rounded-2xl text-xs font-semibold">
            ${unitFilterOptions}
          </select>
          <select onchange="mfkState.filterStatus=this.value; mfkState.selectedDashboardRow=null; renderMfkWorkspace()" class="form-input px-3 py-2 rounded-2xl text-xs font-semibold">
            <option value="ALL" ${mfkState.filterStatus === 'ALL' ? 'selected' : ''}>Semua Status</option>
            ${statusList.map(st => `<option value="${st}" ${mfkState.filterStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
          <select onchange="mfkState.filterUrgensi=this.value; mfkState.selectedDashboardRow=null; renderMfkWorkspace()" class="form-input px-3 py-2 rounded-2xl text-xs font-semibold">
            <option value="ALL" ${mfkState.filterUrgensi === 'ALL' ? 'selected' : ''}>Semua Urgensi</option>
            <option value="3" ${String(mfkState.filterUrgensi) === '3' ? 'selected' : ''}>Urgensi 3 (Kritis)</option>
            <option value="2" ${String(mfkState.filterUrgensi) === '2' ? 'selected' : ''}>Urgensi 2 (Sedang)</option>
            <option value="1" ${String(mfkState.filterUrgensi) === '1' ? 'selected' : ''}>Urgensi 1 (Rendah)</option>
          </select>
        </div>

        <div class="overflow-x-auto overflow-y-auto max-h-[540px] rounded-2xl border border-slate-200/60">
          <table class="w-full text-left border-collapse">
            <thead class="sticky top-0 z-10 backdrop-blur-md bg-slate-100/95">
              <tr class="text-[11px] font-extrabold uppercase tracking-wider border-b border-slate-200/70" style="color: var(--text-secondary)">
                <th class="py-3 px-3 text-center w-12">NO</th>
                <th class="py-3 px-3">TANGGAL / UNIT</th>
                <th class="py-3 px-3">ASET &amp; URAIAN KERUSAKAN</th>
                <th class="py-3 px-3 text-center">URGENSI</th>
                <th class="py-3 px-3">STATUS &amp; WAKTU</th>
                <th class="py-3 px-3 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHtml}
            </tbody>
          </table>
        </div>
      </div>

      <div class="lg:col-span-4">
        ${rightDetailPanelHtml}
      </div>
    </div>`;
  }

  if (mfkState.subTab === 'form-unit') {
    const todayIso = new Date().toISOString().split('T')[0];
    const jamSekarang = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    tabBodyHtml = `<div class="glass-card no-lift rounded-3xl p-6 max-w-2xl mx-auto"><div class="flex items-center gap-3 mb-5 pb-4 card-divider"><div class="w-10 h-10 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0"><i data-lucide="wrench" class="w-5 h-5"></i></div><div><h3 class="text-base font-bold" style="color: var(--text-primary)">Form Pelaporan Kerusakan Fasilitas (Unit)</h3><p class="text-xs" style="color: var(--text-muted)">Jam input otomatis tercatat (${jamSekarang} WIB) saat laporan dikirim.</p></div></div><form onsubmit="submitNewMfkReport(event)" class="space-y-4"><div class="grid grid-cols-1 sm:grid-cols-2 gap-4"><div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Unit / Lokasi Spesifik *</label><select id="mfk-unit" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm">${getMfkUnitAndRoomOptionsHtml('', false)}</select></div><div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Kerusakan (Jam Otomatis) *</label><input type="date" id="mfk-tanggal" value="${todayIso}" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm" /></div></div><div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Fasilitas / Aset (Kode Inventaris) *</label><input type="text" id="mfk-aset" required placeholder="Contoh: AC Split / UPS Krisbow / Wastafel" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm" /></div><div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tingkat Urgensi Pelayanan (Diisi Unit) *</label><div class="grid grid-cols-3 gap-2.5"><label class="cursor-pointer"><input type="radio" name="mfk-urgensi" value="1" class="peer hidden" /><div class="p-3 rounded-2xl border border-slate-300/60 text-center peer-checked:bg-emerald-600 peer-checked:text-white peer-checked:border-emerald-600 transition"><p class="text-xs font-bold">1 • Rendah</p><p class="text-[10px] opacity-80">Tidak mengganggu layanan, akan ditindak</p></div></label><label class="cursor-pointer"><input type="radio" name="mfk-urgensi" value="2" checked class="peer hidden" /><div class="p-3 rounded-2xl border border-slate-300/60 text-center peer-checked:bg-amber-500 peer-checked:text-slate-950 peer-checked:border-amber-500 transition"><p class="text-xs font-bold">2 • Sedang</p><p class="text-[10px] opacity-80">Perlu segera ditangani</p></div></label><label class="cursor-pointer"><input type="radio" name="mfk-urgensi" value="3" class="peer hidden" /><div class="p-3 rounded-2xl border border-slate-300/60 text-center peer-checked:bg-rose-600 peer-checked:text-white peer-checked:border-rose-600 transition"><p class="text-xs font-bold">3 • Kritis</p><p class="text-[10px] opacity-80">Menghambat layanan pasien</p></div></label></div></div><div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Uraian Detail Kerusakan *</label><textarea id="mfk-uraian" rows="3" required placeholder="Jelaskan gejala kerusakan secara jelas (misal: tidak dingin, bocor, mati total)..." class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea></div><div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Foto Kerusakan (Opsional • Membantu Teknisi Cek Kondisi)</label><input type="file" id="mfk-foto" accept="image/*" capture="environment" onchange="handleMfkPhotoSelect(this)" class="form-input w-full px-3.5 py-2 rounded-2xl text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-rose-500/15 file:text-rose-600 hover:file:bg-rose-500/25 cursor-pointer" /><div id="mfk-photo-preview-wrap" class="hidden mt-2.5 relative inline-block"><img id="mfk-photo-preview-img" src="" alt="Preview Foto" class="h-36 w-auto rounded-2xl border border-slate-300/60 object-cover shadow-sm" /><button type="button" onclick="clearMfkPhotoDraft()" title="Hapus Foto" class="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-600 text-white text-xs font-bold shadow-md flex items-center justify-center hover:bg-rose-700">×</button></div></div><div class="pt-2 flex items-center justify-end gap-2.5"><button type="button" onclick="clearMfkPhotoDraft(); mfkState.subTab='dashboard'; renderMfkWorkspace()" class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-semibold">Batal</button><button type="submit" id="btn-submit-mfk" class="ios-btn px-6 py-2.5 rounded-2xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shadow-lg shadow-rose-600/25 flex items-center gap-2"><i data-lucide="send" class="w-3.5 h-3.5"></i><span>Kirim Laporan Kerusakan</span></button></div></form></div>`;
  }

  if (mfkState.subTab === 'panel-umum') {
    const isBelum = (t) => String(t.status || '').toLowerCase() === 'menunggu';
    const countBelum = (mfkState.tickets || []).filter(t => isBelum(t)).length;
    const countSudah = (mfkState.tickets || []).filter(t => !isBelum(t)).length;

    const statusFilteredTickets = (mfkState.tickets || []).filter(t => {
      const f = mfkState.umumFilterStatus;
      if (f === 'BELUM') return isBelum(t);
      if (f === 'SUDAH') return !isBelum(t);
      if (f === 'ALL') return true;
      return String(t.status || '').toLowerCase() === f.toLowerCase();
    });

    const countU3 = statusFilteredTickets.filter(t => Number(t.urgensi) === 3).length;
    const countU2 = statusFilteredTickets.filter(t => Number(t.urgensi) === 2).length;
    const countU1 = statusFilteredTickets.filter(t => Number(t.urgensi) === 1).length;

    let umumTickets = statusFilteredTickets.filter(t => {
      if (mfkState.umumFilterUrgensi === 'ALL') return true;
      return Number(t.urgensi) === Number(mfkState.umumFilterUrgensi);
    });

    umumTickets = [...umumTickets].sort((a, b) => Number(b.urgensi) - Number(a.urgensi));

    let selectedTicket = umumTickets.find(t => t.rowNumber === mfkState.selectedTicketForUpdate) || umumTickets[0];
    if (selectedTicket) {
      mfkState.selectedTicketForUpdate = selectedTicket.rowNumber;
    }

    const getUrgensiMeta = (u) => {
      const val = Number(u);
      if (val === 3) return { label: 'Urgensi 3 • Kritis (Menghambat Layanan)', short: 'KRITIS', dot: 'bg-rose-500', badge: 'bg-rose-600 text-white', box: 'bg-rose-500/10 border-rose-500/30 text-rose-700' };
      if (val === 2) return { label: 'Urgensi 2 • Sedang (Perlu Segera Ditangani)', short: 'SEDANG', dot: 'bg-amber-400', badge: 'bg-amber-400 text-slate-950', box: 'bg-amber-500/10 border-amber-500/30 text-amber-800' };
      return { label: 'Urgensi 1 • Rendah (Tidak Mengganggu Layanan), akan ditindak', short: 'RENDAH', dot: 'bg-emerald-500', badge: 'bg-emerald-600 text-white', box: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800' };
    };

    const selUrgensiMeta = selectedTicket ? getUrgensiMeta(selectedTicket.urgensi) : null;

    const ticketCardsListHtml = umumTickets.length === 0
      ? `<div class="p-5 rounded-2xl bg-slate-500/10 text-center text-xs font-semibold" style="color: var(--text-secondary)">Tidak ada tiket pada filter ini.</div>`
      : umumTickets.map(t => {
          const uMeta = getUrgensiMeta(t.urgensi);
          const isSelected = selectedTicket && t.rowNumber === selectedTicket.rowNumber;
          const uTextClass = isSelected
            ? 'text-white'
            : Number(t.urgensi) === 3
              ? 'text-rose-600'
              : Number(t.urgensi) === 2
                ? 'text-amber-700'
                : 'text-emerald-700';

          return `<button type="button" onclick="mfkState.selectedTicketForUpdate=${t.rowNumber}; renderMfkWorkspace()" style="${isSelected ? '' : 'color: var(--text-primary);'}" class="w-full text-left p-3.5 rounded-2xl border transition flex flex-col gap-1.5 ${isSelected ? 'bg-slate-900 text-white border-slate-900 shadow-md' : 'sec-btn hover:border-teal-500/60'}"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-1.5 min-w-0"><span class="w-2.5 h-2.5 rounded-full shrink-0 ${uMeta.dot}"></span><span class="text-xs font-bold truncate">#${t.no} • ${t.unit}</span></div><span class="text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-500/15'}" style="${isSelected ? '' : 'color: var(--text-primary);'}">${t.status}</span></div><p class="text-xs font-extrabold truncate">${t.aset}</p><p class="text-[11px] font-medium line-clamp-2 leading-snug" style="${isSelected ? 'color: #f1f5f9;' : 'color: var(--text-secondary);'}">${t.uraian}</p><div class="flex items-center justify-between text-[11px] font-bold pt-1 mt-0.5 border-t ${isSelected ? 'border-white/15' : 'border-slate-300/50'}"><span class="${uTextClass}">${uMeta.short}</span><span style="${isSelected ? 'color: #e2e8f0;' : 'color: var(--text-secondary);'}">${formatWaktuPemisah(t.tanggalRusak)}</span></div></button>`;
        }).join('');

    const safeSelUnit = selectedTicket ? String(selectedTicket.unit || '').replace(/'/g, "\\'") : '';
    const safeSelAset = selectedTicket ? String(selectedTicket.aset || '').replace(/'/g, "\\'") : '';

    tabBodyHtml = `<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div class="lg:col-span-4 space-y-3">
        <div class="glass-card no-lift rounded-3xl p-4 space-y-2.5">
          <div class="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-500/10">
            <button type="button" onclick="mfkState.umumFilterStatus='BELUM'; mfkState.selectedTicketForUpdate=null; renderMfkWorkspace()" class="py-1.5 px-2 rounded-xl text-[11px] font-bold transition ${mfkState.umumFilterStatus === 'BELUM' ? 'bg-amber-500 text-slate-950 shadow-sm' : ''}">Belum (${countBelum})</button>
            <button type="button" onclick="mfkState.umumFilterStatus='SUDAH'; mfkState.selectedTicketForUpdate=null; renderMfkWorkspace()" class="py-1.5 px-2 rounded-xl text-[11px] font-bold transition ${mfkState.umumFilterStatus === 'SUDAH' ? 'bg-teal-600 text-white shadow-sm' : ''}">Sudah (${countSudah})</button>
            <button type="button" onclick="mfkState.umumFilterStatus='ALL'; mfkState.selectedTicketForUpdate=null; renderMfkWorkspace()" class="py-1.5 px-2 rounded-xl text-[11px] font-bold transition ${mfkState.umumFilterStatus === 'ALL' ? 'bg-slate-900 text-white shadow-sm' : ''}">Semua (${mfkState.tickets.length})</button>
          </div>
          <div class="space-y-1.5 pt-1">
            <button type="button" onclick="mfkState.umumFilterUrgensi='ALL'; mfkState.selectedTicketForUpdate=null; renderMfkWorkspace()" class="ios-btn w-full px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between border ${mfkState.umumFilterUrgensi === 'ALL' ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'sec-btn'}"><span>SEMUA</span><span class="px-2 py-0.5 rounded-lg text-[11px] ${mfkState.umumFilterUrgensi === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-500/15'}">${statusFilteredTickets.length}</span></button>
            <button type="button" onclick="mfkState.umumFilterUrgensi='3'; mfkState.selectedTicketForUpdate=null; renderMfkWorkspace()" class="ios-btn w-full px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between border ${mfkState.umumFilterUrgensi === '3' ? 'bg-rose-600 text-white border-rose-600 shadow-sm' : 'bg-rose-500/10 text-rose-600 border-rose-500/25'}"><span>KRITIS</span><span class="px-2 py-0.5 rounded-lg text-[11px] ${mfkState.umumFilterUrgensi === '3' ? 'bg-white/25 text-white' : 'bg-rose-500/20'}">${countU3}</span></button>
            <button type="button" onclick="mfkState.umumFilterUrgensi='2'; mfkState.selectedTicketForUpdate=null; renderMfkWorkspace()" class="ios-btn w-full px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between border ${mfkState.umumFilterUrgensi === '2' ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm' : 'bg-amber-500/10 text-amber-700 border-amber-500/25'}"><span>SEDANG</span><span class="px-2 py-0.5 rounded-lg text-[11px] ${mfkState.umumFilterUrgensi === '2' ? 'bg-black/15 text-slate-950' : 'bg-amber-500/20'}">${countU2}</span></button>
            <button type="button" onclick="mfkState.umumFilterUrgensi='1'; mfkState.selectedTicketForUpdate=null; renderMfkWorkspace()" class="ios-btn w-full px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between border ${mfkState.umumFilterUrgensi === '1' ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'}"><span>RENDAH</span><span class="px-2 py-0.5 rounded-lg text-[11px] ${mfkState.umumFilterUrgensi === '1' ? 'bg-white/25 text-white' : 'bg-emerald-500/20'}">${countU1}</span></button>
          </div>
        </div>
        <div class="glass-card no-lift rounded-3xl p-3.5">
          <div class="flex items-center justify-between px-1 mb-2.5">
            <span class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--text-primary)">Daftar Laporan (${umumTickets.length})</span>
            <span class="text-[11px] font-semibold" style="color: var(--text-secondary)">Klik untuk buka</span>
          </div>
          <div class="space-y-2.5 max-h-[58vh] overflow-y-auto pr-1">${ticketCardsListHtml}</div>
        </div>
      </div>

      <div class="lg:col-span-8 glass-card no-lift rounded-3xl p-6">
        <div class="flex items-center gap-3 mb-5 pb-4 card-divider">
          <div class="w-10 h-10 rounded-2xl bg-teal-500/15 text-teal-600 flex items-center justify-center shrink-0"><i data-lucide="shield-check" class="w-5 h-5"></i></div>
          <div>
            <h3 class="text-base font-bold" style="color: var(--text-primary)">Panel Tindak Lanjut Bagian Umum / IPSRS</h3>
            <p class="text-xs" style="color: var(--text-muted)">Jam respon & update otomatis tercatat saat tombol Simpan ditekan.</p>
          </div>
        </div>
        ${!selectedTicket ? `<div class="p-8 rounded-2xl bg-slate-500/10 text-center space-y-2"><p class="text-xs font-bold" style="color: var(--text-primary)">${mfkState.umumFilterStatus === 'BELUM' && countBelum === 0 ? 'Semua laporan di periode ini sudah ditindaklanjuti!' : `Tidak ada tiket yang sesuai filter di periode ${mfkState.activeMonth || 'ini'}.`}</p>${mfkState.umumFilterStatus === 'BELUM' && countSudah > 0 ? `<button type="button" onclick="mfkState.umumFilterStatus='SUDAH'; mfkState.umumFilterUrgensi='ALL'; renderMfkWorkspace()" class="ios-btn sec-btn px-3.5 py-1.5 rounded-xl text-xs font-semibold">Lihat ${countSudah} Tiket yang Sudah Ditindaklanjuti</button>` : ''}</div>` : `<form onsubmit="submitUmumResponse(event)" class="space-y-4">
          <div class="p-4 rounded-2xl border ${selUrgensiMeta.box} text-xs space-y-1.5">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-current/15">
              <span class="font-bold">#${selectedTicket.no} • Unit Pelapor: ${selectedTicket.unit} (Masuk: ${formatWaktuPemisah(selectedTicket.tanggalRusak)} WIB)</span>
              <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ${selUrgensiMeta.badge}">${selUrgensiMeta.label}</span>
            </div>
            <p><span class="font-bold">Aset:</span> ${selectedTicket.aset}${selectedTicket.kategori && selectedTicket.kategori !== '-' ? ` • <span class="font-bold">Kategori:</span> ${selectedTicket.kategori}` : ''}</p>
            <p><span class="font-bold">Keluhan Unit:</span> ${selectedTicket.uraian}</p>
            ${selectedTicket.fotoUrl ? `<div class="pt-1"><button type="button" onclick="openMfkPhotoModal('${selectedTicket.fotoUrl}', '#${selectedTicket.no} • ${safeSelUnit} - ${safeSelAset}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 hover:bg-white text-slate-800 border border-current/20 text-[11px] font-bold shadow-xs transition"><i data-lucide="image" class="w-3.5 h-3.5 text-sky-600"></i><span>Lihat Foto Kerusakan dari Unit</span></button></div>` : ''}
            ${selectedTicket.waktuRespon ? `<p><span class="font-bold">Respon Pertama Umum:</span> ${formatWaktuPemisah(selectedTicket.waktuRespon)} WIB</p>` : ''}
            ${selectedTicket.tindakLanjut && selectedTicket.tindakLanjut !== '-' ? `<div class="pt-1.5 mt-1 border-t border-current/15"><span class="font-bold block mb-0.5">Riwayat Tindak Lanjut Sebelumnya:</span><p class="whitespace-pre-line font-semibold opacity-95">${selectedTicket.tindakLanjut}</p></div>` : ''}
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Kategori Penyebab Kerusakan (Hasil Pengecekan Umum) *</label>
            <select id="umum-kategori" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold">
              <option value="">-- Pilih Kategori Penyebab --</option>
              ${kategoriPenyebabList.map(k => `<option value="${k}" ${selectedTicket.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Penyebab Kerusakan (Analisis Awal Teknisi/Umum) *</label>
            <textarea id="umum-analisis" rows="2" required placeholder="Contoh: Freon habis / kapasitor kompresor lemah..." class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm">${selectedTicket.analisisAwal === '-' ? '' : (selectedTicket.analisisAwal || '')}</textarea>
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Catatan Tindak Lanjut / Progres Terbaru *</label>
            <textarea id="umum-tindaklanjut" rows="2" required placeholder="Contoh: Pengajuan dana disetujui, kapasitor baru sudah dipasang & AC kembali dingin..." class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm"></textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div class="flex items-center gap-1.5 mb-1.5">
                <label for="umum-jenis-fasilitas" class="block text-xs font-bold" style="color: var(--text-primary)">Jenis Fasilitas Kerusakan *</label>
                <div class="relative group inline-flex items-center">
                  <button type="button" tabindex="0" aria-label="Panduan Jenis Fasilitas" class="w-4 h-4 rounded-full bg-amber-500 text-slate-950 hover:bg-amber-400 flex items-center justify-center text-[10px] font-extrabold transition cursor-help shadow-xs">!</button>
                  <div style="background-color: #0f172a; color: #f8fafc; border-color: #334155;" class="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 absolute left-0 bottom-full mb-2 w-72 sm:w-80 p-3.5 rounded-2xl shadow-2xl border z-50 text-[11px] leading-relaxed">
                    <p style="color: #5eead4; border-color: #334155;" class="font-extrabold mb-2 pb-1.5 border-b">Panduan Kategori Jenis Fasilitas:</p>
                    <div class="space-y-1.5">
                      ${jenisFasilitasDetail.map(d => `<div><span style="color: #fcd34d;" class="font-extrabold">${d.nama}:</span> <span style="color: #f1f5f9;">${d.cakupan}</span></div>`).join('')}
                    </div>
                  </div>
                </div>
              </div>
              <select id="umum-jenis-fasilitas" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold">
                <option value="">-- Pilih Jenis Fasilitas --</option>
                ${jenisFasilitasList.map(jf => `<option value="${jf}" ${selectedTicket.jenisFasilitas === jf ? 'selected' : ''}>${jf}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tingkat Kerusakan *</label>
              <select id="umum-tingkat" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm">
                <option value="1" ${Number(selectedTicket.tingkatKerusakan) === 1 ? 'selected' : ''}>1 • Ringan</option>
                <option value="2" ${Number(selectedTicket.tingkatKerusakan) === 2 ? 'selected' : ''}>2 • Sedang</option>
                <option value="3" ${Number(selectedTicket.tingkatKerusakan) === 3 ? 'selected' : ''}>3 • Berat</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Update Status *</label>
              <select id="umum-status" required class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-bold">
                ${statusList.map(st => `<option value="${st}" ${selectedTicket.status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">PIN Bagian Umum *</label>
              <input type="password" id="umum-pin" value="${mfkState.umumPinUnlocked}" required placeholder="Masukkan PIN" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm" />
            </div>
          </div>
          <div class="pt-2 flex flex-wrap items-center justify-between gap-2.5">
            <button type="button" id="btn-delete-umum" onclick="deleteUmumReport(${selectedTicket.rowNumber}, '${selectedTicket.no}', '${safeSelUnit}', '${safeSelAset}')" class="ios-btn px-4 py-2.5 rounded-2xl bg-rose-500/15 text-rose-600 border border-rose-500/30 hover:bg-rose-600 hover:text-white text-xs font-bold flex items-center gap-1.5 transition">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              <span>Hapus Laporan Dobel</span>
            </button>
            <button type="submit" id="btn-submit-umum" class="ios-btn px-6 py-2.5 rounded-2xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 shadow-lg shadow-teal-600/25 flex items-center gap-2">
              <i data-lucide="check-circle-2" class="w-4 h-4"></i>
              <span>Simpan Update Bagian Umum</span>
            </button>
          </div>
        </form>`}
      </div>
    </div>`;
  }

  targetWorkspace.innerHTML = subNavHtml + tabBodyHtml;
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

async function submitNewMfkReport(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-submit-mfk');
  btn.disabled = true;
  btn.innerHTML = '<span>Mengirim ke Google Sheets...</span>';

  const urgensiVal = document.querySelector('input[name="mfk-urgensi"]:checked')?.value || '2';
  const payload = {
    action: 'create',
    tanggalRusak: document.getElementById('mfk-tanggal').value,
    unit: document.getElementById('mfk-unit').value,
    aset: document.getElementById('mfk-aset').value,
    urgensi: Number(urgensiVal),
    uraian: document.getElementById('mfk-uraian').value,
    fotoBase64: mfkState.draftPhotoBase64 || ''
  };

  try {
    const res = await fetch(MFK_API_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      if (typeof showToast === 'function') showToast(data.message, 'teal');
      mfkState.draftPhotoBase64 = '';
      mfkState.suppressNextNotif = true;
      mfkState.subTab = 'dashboard';
      if (typeof markSelfSubmission === 'function') markSelfSubmission('mfk', 1);
      await fetchMfkTickets(false, data.month);
    } else {
      alert('Gagal mengirim laporan: ' + (data.error || 'Terjadi kesalahan'));
    }
  } catch (err) {
    alert('Koneksi gagal saat mengirim laporan: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<span>Kirim Laporan Kerusakan</span>';
    }
  }
}

async function submitUmumResponse(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-submit-umum');
  const pin = document.getElementById('umum-pin').value;

  btn.disabled = true;
  btn.innerHTML = '<span>Menyimpan...</span>';

  const payload = {
    action: 'update',
    pin: pin,
    month: mfkState.activeMonth,
    rowNumber: mfkState.selectedTicketForUpdate || mfkState.tickets[0]?.rowNumber,
    kategori: document.getElementById('umum-kategori').value,
    analisisAwal: document.getElementById('umum-analisis').value,
    tindakLanjut: document.getElementById('umum-tindaklanjut').value,
    jenisFasilitas: document.getElementById('umum-jenis-fasilitas').value,
    tingkatKerusakan: Number(document.getElementById('umum-tingkat').value),
    status: document.getElementById('umum-status').value
  };

  try {
    const res = await fetch(MFK_API_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      sessionStorage.setItem('cikmed_umum_pin', pin);
      mfkState.umumPinUnlocked = pin;
      if (typeof showToast === 'function') showToast(data.message, 'teal');
      mfkState.subTab = 'dashboard';
      await fetchMfkTickets(false);
    } else {
      alert(data.error || 'Gagal menyimpan update.');
    }
  } catch (err) {
    alert('Koneksi gagal: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<span>Simpan Update Bagian Umum</span>';
    }
  }
}

async function deleteUmumReport(rowNumber, ticketNo, unitName, asetName) {
  const pinInput = document.getElementById('umum-pin');
  const pin = pinInput ? pinInput.value.trim() : '';

  if (!pin) {
    alert('Masukkan PIN Bagian Umum terlebih dahulu sebelum menghapus laporan.');
    if (pinInput) pinInput.focus();
    return;
  }

  const yakin = confirm(`Yakin ingin menghapus permanen tiket #${ticketNo} (${unitName} - ${asetName}) karena laporan double?\n\nTindakan ini akan langsung menghapus baris data di Google Sheets.`);
  if (!yakin) return;

  const btn = document.getElementById('btn-delete-umum');
  const originalHtml = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span>Menghapus...</span>';

  try {
    const res = await fetch(MFK_API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'delete',
        pin: pin,
        month: mfkState.activeMonth,
        rowNumber: rowNumber
      })
    });
    const data = await res.json();

    if (data.success) {
      sessionStorage.setItem('cikmed_umum_pin', pin);
      mfkState.umumPinUnlocked = pin;
      mfkState.selectedTicketForUpdate = null;
      if (typeof showToast === 'function') showToast(data.message || `Tiket #${ticketNo} berhasil dihapus.`, 'rose');
      await fetchMfkTickets(false);
      renderMfkWorkspace();
    } else {
      alert(data.error || 'Gagal menghapus laporan.');
    }
  } catch (err) {
    alert('Koneksi gagal saat menghapus laporan: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }
}

function parseDurationToMinutes(durStr, startStr, endStr) {
  const parseDt = (s) => {
    if (!s) return null;
    const m = String(s).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[\s|]+(\d{1,2}):(\d{2}))?/);
    if (!m) return null;
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), m[4] ? Number(m[4]) : 0, m[5] ? Number(m[5]) : 0, 0);
  };

  const dStart = parseDt(startStr);
  const dEnd = parseDt(endStr);
  if (dStart && dEnd && dEnd.getTime() >= dStart.getTime()) {
    return Math.max(1, Math.floor((dEnd.getTime() - dStart.getTime()) / 60000));
  }

  if (!durStr) return null;
  const str = String(durStr).toLowerCase().trim();
  if (/^\d+(\.\d+)?$/.test(str)) {
    return Math.round(Number(str) * 24 * 60);
  }

  let totalMins = 0;
  const dayMatch = str.match(/(\d+)\s*hari/);
  const hourMatch = str.match(/(\d+)\s*jam/);
  const minMatch = str.match(/(\d+)\s*(?:mnt|menit)/);

  if (dayMatch) totalMins += Number(dayMatch[1]) * 24 * 60;
  if (hourMatch) totalMins += Number(hourMatch[1]) * 60;
  if (minMatch) totalMins += Number(minMatch[1]);

  return totalMins > 0 ? totalMins : null;
}

function formatMinutesToHuman(totalMins) {
  if (totalMins === null || isNaN(totalMins) || totalMins <= 0) return '-';
  const minsRounded = Math.round(totalMins);
  const days = Math.floor(minsRounded / (60 * 24));
  const hours = Math.floor((minsRounded % (60 * 24)) / 60);
  const mins = minsRounded % 60;

  if (days > 0) {
    return hours > 0 ? `${days} hari ${hours} jam` : `${days} hari`;
  }
  if (hours > 0) {
    return mins > 0 ? `${hours} jam ${mins} mnt` : `${hours} jam`;
  }
  return `${mins} menit`;
}

function printMonthlyMfkReport() {
  const tickets = mfkState.tickets || [];
  if (tickets.length === 0) {
    alert(`Belum ada data laporan kerusakan pada periode ${mfkState.activeMonth || 'ini'} untuk dicetak.`);
    return;
  }

  const { jenisFasilitasList, jenisFasilitasDetail } = getMfkSafeConstants();

  const bulanMap = {
    Jan: 'Januari', Feb: 'Februari', Mar: 'Maret', Apr: 'April',
    Mei: 'Mei', Jun: 'Juni', Jul: 'Juli', Agu: 'Agustus',
    Sep: 'September', Okt: 'Oktober', Nov: 'November', Des: 'Desember'
  };
  const periodParts = (mfkState.activeMonth || '').split(' ');
  const periodeFull = periodParts.length === 2
    ? `${bulanMap[periodParts[0]] || periodParts[0]} ${periodParts[1]}`
    : (mfkState.activeMonth || 'Bulan Berjalan');

  const tglCetak = new Date().toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric'
  });

  const sortedTickets = [...tickets].sort((a, b) => Number(a.no) - Number(b.no));

  const kategoriGroups = [
    ...jenisFasilitasDetail,
    { nama: 'BELUM DIKLASIFIKASI', cakupan: 'Laporan unit yang masih menunggu pengecekan & klasifikasi Bagian Umum.' }
  ];

  let grandTotal = 0, grandMenunggu = 0, grandProses = 0, grandGanti = 0, grandSelesai = 0;
  let grandU1 = 0, grandU2 = 0, grandU3 = 0;

  let allCompletedDurationsMins = [];
  let allResponseTimesMins = [];
  let selesaiUnder24h = 0;
  let selesaiOver24h = 0;

  sortedTickets.forEach(t => {
    const respMins = parseDurationToMinutes(null, t.tanggalRusak, t.waktuRespon);
    if (respMins !== null) allResponseTimesMins.push(respMins);

    if (String(t.status || '').toLowerCase() === 'selesai') {
      const solMins = parseDurationToMinutes(t.durasi, t.tanggalRusak, t.tanggalSelesai);
      if (solMins !== null) {
        allCompletedDurationsMins.push(solMins);
        if (solMins <= 24 * 60) selesaiUnder24h++;
        else selesaiOver24h++;
      }
    }
  });

  const summaryRowsHtml = kategoriGroups.map((kat, idx) => {
    const items = sortedTickets.filter(t => {
      const jf = (t.jenisFasilitas || '').trim().toUpperCase();
      if (kat.nama === 'BELUM DIKLASIFIKASI') {
        return !jf || !jenisFasilitasList.includes(jf);
      }
      return jf === kat.nama;
    });

    if (kat.nama === 'BELUM DIKLASIFIKASI' && items.length === 0) return '';

    const total = items.length;
    const menunggu = items.filter(t => String(t.status || '').toLowerCase() === 'menunggu').length;
    const proses = items.filter(t => String(t.status || '').toLowerCase() === 'proses').length;
    const ganti = items.filter(t => String(t.status || '').toLowerCase() === 'rekomendasi ganti').length;
    const selesaiItems = items.filter(t => String(t.status || '').toLowerCase() === 'selesai');
    const selesai = selesaiItems.length;
    const belumSelesai = menunggu + proses + ganti;

    const u1 = items.filter(t => Number(t.urgensi) === 1).length;
    const u2 = items.filter(t => Number(t.urgensi) === 2).length;
    const u3 = items.filter(t => Number(t.urgensi) === 3).length;

    const pembagiTotal = selesai + belumSelesai;
    const persenSelesai = pembagiTotal > 0 ? Math.round((selesai / pembagiTotal) * 100) : 0;

    const katDurations = selesaiItems
      .map(t => parseDurationToMinutes(t.durasi, t.tanggalRusak, t.tanggalSelesai))
      .filter(m => m !== null);
    const avgKatMins = katDurations.length > 0
      ? katDurations.reduce((acc, v) => acc + v, 0) / katDurations.length
      : null;
    const avgKatText = formatMinutesToHuman(avgKatMins);

    grandTotal += total;
    grandMenunggu += menunggu;
    grandProses += proses;
    grandGanti += ganti;
    grandSelesai += selesai;
    grandU1 += u1;
    grandU2 += u2;
    grandU3 += u3;

    const capaianCellHtml = pembagiTotal > 0
      ? `<span style="font-size:8pt; color:${persenSelesai === 100 ? '#047857' : '#0f172a'};">${persenSelesai}%</span><br><span style="font-size:6.5pt; font-weight:normal; color:#475569;">(${selesai}/${pembagiTotal})</span>`
      : '-';

    return `<tr>
      <td style="text-align:center;">${idx + 1}</td>
      <td><b>${kat.nama}</b><br><span style="font-size:6.7pt; color:#475569;">${kat.cakupan}</span></td>
      <td style="text-align:center; font-weight:bold; border-right: 2px solid #0f172a;">${total}</td>
      <td style="text-align:center; background:#fffafb;">${u3 > 0 ? `<b style="color:#b91c1c;">${u3}</b>` : '0'}</td>
      <td style="text-align:center; background:#fffafb;">${u2}</td>
      <td style="text-align:center; background:#fffafb; border-right: 2px solid #0f172a;">${u1}</td>
      <td style="text-align:center; background:#f8fafc;">${menunggu}</td>
      <td style="text-align:center; background:#f8fafc;">${proses}</td>
      <td style="text-align:center; background:#f8fafc;">${ganti}</td>
      <td style="text-align:center; background:#f0fdf4; font-weight:bold; color:#047857;">${selesai}</td>
      <td style="text-align:center; background:#f0fdf4; font-weight:bold;">${capaianCellHtml}</td>
      <td style="text-align:center; font-weight:bold; color:#0f172a;">${avgKatText}</td>
    </tr>`;
  }).join('');

  const grandBelumSelesai = grandMenunggu + grandProses + grandGanti;
  const grandPembagi = grandSelesai + grandBelumSelesai;
  const grandPersen = grandPembagi > 0 ? Math.round((grandSelesai / grandPembagi) * 100) : 0;

  const grandAvgSolMins = allCompletedDurationsMins.length > 0
    ? allCompletedDurationsMins.reduce((a, b) => a + b, 0) / allCompletedDurationsMins.length
    : null;
  const grandAvgRespMins = allResponseTimesMins.length > 0
    ? allResponseTimesMins.reduce((a, b) => a + b, 0) / allResponseTimesMins.length
    : null;

  const totalEvaluatedSelesai = selesaiUnder24h + selesaiOver24h;
  const pctUnder24h = totalEvaluatedSelesai > 0 ? Math.round((selesaiUnder24h / totalEvaluatedSelesai) * 100) : 0;
  const pctOver24h = totalEvaluatedSelesai > 0 ? (100 - pctUnder24h) : 0;

  const detailPerKategoriHtml = kategoriGroups.map(kat => {
    const items = sortedTickets.filter(t => {
      const jf = (t.jenisFasilitas || '').trim().toUpperCase();
      if (kat.nama === 'BELUM DIKLASIFIKASI') {
        return !jf || !jenisFasilitasList.includes(jf);
      }
      return jf === kat.nama;
    });

    if (items.length === 0) return '';

    const rowsHtml = items.map((t, i) => {
      const urgLabel = Number(t.urgensi) === 3 ? '3 (Kritis)' : Number(t.urgensi) === 2 ? '2 (Sedang)' : '1 (Rendah)';
      const tkLabel = Number(t.tingkatKerusakan) === 3 ? 'Berat' : Number(t.tingkatKerusakan) === 2 ? 'Sedang' : Number(t.tingkatKerusakan) === 1 ? 'Ringan' : '-';
      const katPenyebab = t.kategori && t.kategori !== '-' ? `<b>[${t.kategori}]</b> ` : '';
      const analisis = t.analisisAwal && t.analisisAwal !== '-' ? `${katPenyebab}${t.analisisAwal}` : (katPenyebab || '-');
      const riwayat = t.tindakLanjut && t.tindakLanjut !== '-' ? String(t.tindakLanjut).replace(/\n/g, '<br>') : '-';
      const waktuRespon = t.waktuRespon ? formatWaktuPemisah(t.waktuRespon) : '-';
      const waktuSelesai = String(t.status || '').toLowerCase() === 'selesai' && t.tanggalSelesai
        ? `${formatWaktuPemisah(t.tanggalSelesai)}<br><b>(${t.durasi || '-'})</b>`
        : (t.tanggalSelesai ? formatWaktuPemisah(t.tanggalSelesai) : '-');

      const statusStyle = String(t.status || '').toLowerCase() === 'selesai'
        ? 'background:#dcfce7; color:#166534; font-weight:bold;'
        : String(t.status || '').toLowerCase() === 'rekomendasi ganti'
          ? 'background:#f3e8ff; color:#6b21a8; font-weight:bold;'
          : String(t.status || '').toLowerCase() === 'proses'
            ? 'background:#ffedd5; color:#9a3412; font-weight:bold;'
            : 'background:#fef9c3; color:#854d0e; font-weight:bold;';

      return `<tr>
        <td style="text-align:center;">${i + 1}<br><span style="font-size:6.8pt; color:#64748b;">(#${t.no})</span></td>
        <td style="text-align:center;">${formatWaktuPemisah(t.tanggalRusak)}</td>
        <td><b>${t.unit}</b></td>
        <td><b>${t.aset}</b><br><span style="color:#334155;">${t.uraian}</span></td>
        <td>${analisis}</td>
        <td>${riwayat}</td>
        <td style="text-align:center;">${urgLabel}<br><span style="font-size:7pt; color:#475569;">Rusak: ${tkLabel}</span></td>
        <td style="text-align:center;">${waktuRespon}</td>
        <td style="text-align:center;">${waktuSelesai}</td>
        <td style="text-align:center; ${statusStyle}">${t.status}</td>
      </tr>`;
    }).join('');

    return `<div class="kat-block">
      <div class="kat-header">
        <span>KATEGORI: ${kat.nama} (${items.length} Laporan)</span>
        <span style="font-weight:normal; font-size:7.5pt;">Cakupan: ${kat.cakupan}</span>
      </div>
      <table class="tbl-mfk">
        <thead>
          <tr>
            <th style="width:4%;">No</th>
            <th style="width:10%;">Waktu Lapor</th>
            <th style="width:10%;">Unit</th>
            <th style="width:16%;">Aset &amp; Keluhan Unit</th>
            <th style="width:14%;">Penyebab &amp; Analisis</th>
            <th style="width:17%;">Riwayat Tindak Lanjut</th>
            <th style="width:8%;">Urgensi / Tingkat</th>
            <th style="width:8%;">Respon Umum</th>
            <th style="width:8%;">Selesai &amp; Durasi</th>
            <th style="width:5%;">Status</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>`;
  }).join('');

  const kopHtml = typeof getKopSuratHtml === 'function' ? getKopSuratHtml() : '';

  const printHtml = [
    '<!DOCTYPE html><html><head>',
    `<title>Laporan Bulanan Pemeliharaan & Perbaikan Fasilitas (MFK) - ${periodeFull}</title>`,
    '<style>',
    '@page { size: A4 landscape; margin: 0; }',
    '* { box-sizing: border-box; }',
    'body { font-family: Arial, Helvetica, sans-serif; font-size: 8pt; color: #0f172a; margin: 0; padding: 1.4cm 1.6cm 1.5cm 1.6cm; width: 100%; }',
    '.judul-dok { text-align: center; font-weight: bold; font-size: 10.5pt; text-decoration: underline; margin: 6px 0 3px; letter-spacing: 0.3px; }',
    '.sub-dok { text-align: center; font-size: 8.2pt; color: #334155; margin-bottom: 10px; }',
    '.meta-box { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 7.8pt; background: #f8fafc; border: 1px solid #cbd5e1; }',
    '.meta-box td { padding: 5px 8px; border: 1px solid #cbd5e1; vertical-align: top; }',
    '.sec-title { font-size: 8.8pt; font-weight: bold; background: #1e3a5f; color: #ffffff; padding: 5px 8px; margin-top: 10px; border-radius: 3px 3px 0 0; }',
    'table.tbl-mfk { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 7.3pt; margin-bottom: 10px; }',
    'table.tbl-mfk th, table.tbl-mfk td { border: 1px solid #334155; padding: 4px 5px; vertical-align: middle; word-wrap: break-word; overflow-wrap: break-word; line-height: 1.3; }',
    'table.tbl-mfk th { background: #e2e8f0; color: #0f172a; text-align: center; font-weight: bold; }',
    '.kat-block { margin-top: 10px; page-break-inside: avoid; }',
    '.kat-header { background: #0f172a; color: #ffffff; padding: 4px 8px; font-weight: bold; font-size: 8pt; display: flex; justify-content: space-between; align-items: center; }',
    '.ttd { width: 100%; margin-top: 18px; text-align: center; font-size: 8.2pt; page-break-inside: avoid; }',
    '.ttd td { width: 33.33%; vertical-align: top; }',
    '</style></head><body>',
    kopHtml,
    '<div class="judul-dok">LAPORAN BULANAN PEMELIHARAAN &amp; PERBAIKAN KERUSAKAN FASILITAS (MFK)</div>',
    `<div class="sub-dok">No. Dokumen: FRM/UMUM/MFK/001 &bull; Periode Laporan: <b>${periodeFull}</b> &bull; Dicetak: ${tglCetak}</div>`,
    '<table class="meta-box">',
    '<tr>',
    `<td style="width:25%;"><b>Total Laporan Masuk:</b> ${grandTotal} Tiket<br><span style="color:#475569;">Kritis (3): ${grandU3} | Sedang (2): ${grandU2} | Rendah (1): ${grandU1}</span></td>`,
    `<td style="width:25%;"><b>Capaian Penyelesaian:</b> ${grandSelesai} dari ${grandPembagi} (${grandPersen}%)<br><span style="color:#475569;">Belum Selesai: ${grandBelumSelesai} (Proses: ${grandProses}, Ganti: ${grandGanti}, Tunggu: ${grandMenunggu})</span></td>`,
    `<td style="width:25%;"><b>Rata-rata Kecepatan Respon Awal:</b> ${formatMinutesToHuman(grandAvgRespMins)}<br><b>Rata-rata Lama Perbaikan Selesai:</b> ${formatMinutesToHuman(grandAvgSolMins)}</td>`,
    `<td style="width:25%;"><b>Distribusi Lama Perbaikan (Selesai):</b><br><span style="color:#047857;"><b>&le; 24 Jam:</b> ${selesaiUnder24h} tiket (${pctUnder24h}%)</span> &bull; <span style="color:#b45309;"><b>&gt; 1 Hari:</b> ${selesaiOver24h} tiket (${pctOver24h}%)</span></td>`,
    '</tr>',
    '</table>',
    '<div class="sec-title">I. REKAPITULASI KERUSAKAN &amp; RATA-RATA LAMA PERBAIKAN BERDASARKAN 6 KATEGORI FASILITAS</div>',
    '<table class="tbl-mfk"><thead>',
    '<tr>',
    '<th rowspan="2" style="width:3.5%;">No</th>',
    '<th rowspan="2" style="width:29.5%;">Kategori Jenis Fasilitas &amp; Cakupan</th>',
    '<th rowspan="2" style="width:5.5%; border-right: 2px solid #0f172a;">Total<br>Tiket</th>',
    '<th colspan="3" style="background:#fee2e2; color:#991b1b; border-right: 2px solid #0f172a;">TINGKAT URGENSI (PRIORITAS)</th>',
    '<th colspan="5" style="background:#dcfce7; color:#166534;">STATUS PENGERJAAN &amp; CAPAIAN UMUM</th>',
    '<th rowspan="2" style="width:13%;">Rata-rata<br>Lama Selesai</th>',
    '</tr>',
    '<tr>',
    '<th style="width:5.5%; background:#fef2f2; color:#991b1b;">Kritis<br>(3)</th>',
    '<th style="width:5.5%; background:#fef2f2; color:#991b1b;">Sedang<br>(2)</th>',
    '<th style="width:5.5%; background:#fef2f2; color:#991b1b; border-right: 2px solid #0f172a;">Rendah<br>(1)</th>',
    '<th style="width:6.5%; background:#f1f5f9;">Menunggu</th>',
    '<th style="width:5.5%; background:#f1f5f9;">Proses</th>',
    '<th style="width:6.5%; background:#f1f5f9;">Rek.<br>Ganti</th>',
    '<th style="width:5.5%; background:#dcfce7; color:#166534;">Selesai</th>',
    '<th style="width:8%; background:#dcfce7; color:#166534;">Capaian<br><span style="font-size:6.2pt; font-weight:normal;">(Selesai/Total)</span></th>',
    '</tr>',
    '</thead><tbody>',
    summaryRowsHtml,
    '<tr style="background:#e2e8f0; font-weight:bold; border-top: 2px solid #0f172a;">',
    '<td colspan="2" style="text-align:center;">TOTAL / RATA-RATA KESELURUHAN (' + periodeFull.toUpperCase() + ')</td>',
    `<td style="text-align:center; border-right: 2px solid #0f172a;">${grandTotal}</td>`,
    `<td style="text-align:center; color:#b91c1c;">${grandU3}</td>`,
    `<td style="text-align:center;">${grandU2}</td>`,
    `<td style="text-align:center; border-right: 2px solid #0f172a;">${grandU1}</td>`,
    `<td style="text-align:center;">${grandMenunggu}</td>`,
    `<td style="text-align:center;">${grandProses}</td>`,
    `<td style="text-align:center;">${grandGanti}</td>`,
    `<td style="text-align:center; color:#047857;">${grandSelesai}</td>`,
    `<td style="text-align:center; color:#047857;">${grandPersen}%<br><span style="font-size:6.5pt; font-weight:normal; color:#334155;">(${grandSelesai}/${grandPembagi})</span></td>`,
    `<td style="text-align:center; color:#0f172a;">${formatMinutesToHuman(grandAvgSolMins)}</td>`,
    '</tr></tbody></table>',
    '<div class="sec-title">II. RINCIAN &amp; RIWAYAT TINDAK LANJUT KERUSAKAN PER KATEGORI FASILITAS</div>',
    detailPerKategoriHtml,
    '<table class="ttd"><tr>',
    '<td>Dibuat Oleh,<br><b>Staf Bagian Umum / IPSRS</b><br><br><br><br>( ........................................ )</td>',
    '<td>Diperiksa Oleh,<br><b>Kepala Bagian Umum &amp; MFK</b><br><br><br><br>( ........................................ )</td>',
    `<td>Cikarang, ${tglCetak}<br><b>Direktur RS Cikarang Medika</b><br><br><br><br>( ........................................ )</td>`,
    '</tr></table>',
    '<' + '/body><' + '/html>'
  ].join('');

  const win = window.open('', '_blank');
  if (!win) {
    alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak laporan bulanan MFK.');
    return;
  }
  win.document.open();
  win.document.write(printHtml);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 350);
}

function openMfkSpreadsheet() {
  const sheetUrl = 'https://docs.google.com/spreadsheets/d/1X_B7sb21MCYw4zTs8vX9pcxoe_hDyiFKNzlJHxIJv3E/edit?gid=159580129#gid=159580129';

  const targetModal = typeof modal !== 'undefined' && modal ? modal : document.getElementById('app-modal');
  const targetExt = typeof modalExtLink !== 'undefined' && modalExtLink ? modalExtLink : document.getElementById('modal-ext-link');
  const targetTitle = typeof modalTitle !== 'undefined' && modalTitle ? modalTitle : document.getElementById('modal-title');
  const targetBody = typeof modalBody !== 'undefined' && modalBody ? modalBody : document.getElementById('modal-body');

  if (!targetModal || !targetBody) return;

  targetModal.classList.remove('hidden');
  if (targetExt) targetExt.classList.add('hidden');
  if (targetTitle) targetTitle.textContent = 'Akses Spreadsheet Laporan Kerusakan (MFK)';

  targetBody.innerHTML = `<form onsubmit="confirmOpenMfkSpreadsheet(event, '${sheetUrl}')" class="p-5 sm:p-6 space-y-4">
    <div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs space-y-1">
      <p class="font-extrabold text-rose-700">Proteksi Spreadsheet</p>
      <p class="text-slate-700">Masukkan password Bagian Umum / MFK untuk membuka Spreadsheet <b>Laporan Kerusakan Fasilitas RS</b>.</p>
    </div>

    <div>
      <label for="mfk-sheet-password" class="block text-xs font-bold mb-1.5 text-slate-800">Password Otorisasi MFK *</label>
      <input
        type="password"
        id="mfk-sheet-password"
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

  if (typeof lucide !== 'undefined') lucide.createIcons({ root: targetBody });
  setTimeout(() => document.getElementById('mfk-sheet-password')?.focus(), 80);
}

function confirmOpenMfkSpreadsheet(e, sheetUrl) {
  e.preventDefault();
  const pwInput = document.getElementById('mfk-sheet-password');
  const pass = pwInput ? pwInput.value.trim() : '';

  if (pass === 'mfk2026') {
    if (typeof closeModal === 'function') {
      closeModal();
    } else {
      const targetModal = typeof modal !== 'undefined' && modal ? modal : document.getElementById('app-modal');
      if (targetModal) targetModal.classList.add('hidden');
    }
    window.open(sheetUrl, '_blank');
  } else {
    if (typeof showToast === 'function') {
      showToast('Password salah! Akses ke Spreadsheet MFK ditolak.', 'rose');
    }
    if (pwInput) {
      pwInput.value = '';
      pwInput.focus();
    }
  }
}