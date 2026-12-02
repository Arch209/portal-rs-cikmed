let ranapState = {
  loading: false,
  updatedAt: '-',
  summary: {
    totalPasienRealtime: 0,
    waitingList: 0,
    totalBed: 0,
    totalSisaBed: 0,
    subTotalBlok1: 0,
    subTotalBlok2: 0,
    subTotalBlok3: 0,
    subTotalBlok4: 0
  },
  rooms: [],
  filterLantai: 'ALL',
  filterGroup: 'ALL'
};

async function fetchRanapData(showToastManual = false) {
  if (!RANAP_API_URL || RANAP_API_URL.includes('TEMPEL_URL')) return;
  try {
    ranapState.loading = true;
    if (currentSection === 'ranap-workspace' && ranapState.rooms.length === 0) {
      renderRanapWorkspace();
    }
    const res = await fetch(RANAP_API_URL);
    const data = await res.json();
    if (data.success) {
      ranapState.updatedAt = data.updatedAt;
      ranapState.summary = data.summary;
      ranapState.rooms = data.rooms || [];
      if (showToastManual) {
        showToast(`Data pasien rawat inap diperbarui (${data.summary.totalPasienRealtime} pasien).`, 'teal');
      }
    }
  } catch (err) {
    console.error('Gagal memuat data Ranap:', err);
    if (showToastManual) showToast('Gagal terhubung ke API Spreadsheet Ranap.', 'rose');
  } finally {
    ranapState.loading = false;
    if (currentSection === 'ranap-workspace') {
      renderRanapWorkspace();
    }
  }
}

function openRanapWorkspace() {
  selectSection('ranap-workspace');
  fetchRanapData(false);
}

function renderRanapWorkspace() {
  const s = ranapState.summary;
  const nonRanapKeywords = ['IGD', 'VK', 'OK', 'BAYI SEHAT'];
  const ranapOnlyRooms = ranapState.rooms.filter(r => 
    !nonRanapKeywords.some(k => r.nama.toUpperCase().startsWith(k))
  );
  const bedRanapMurni = ranapOnlyRooms.reduce((sum, r) => sum + r.jumlahBed, 0);
  const pasienRanapMurni = ranapOnlyRooms.reduce((sum, r) => sum + r.terisi, 0);
  const borPct = bedRanapMurni > 0 ? Math.round((pasienRanapMurni / bedRanapMurni) * 100) : 0;
  
  const filteredRooms = ranapState.rooms.filter(r => {
    const matchLt = ranapState.filterLantai === 'ALL' || String(r.lantai) === String(ranapState.filterLantai);
    const matchGrp = ranapState.filterGroup === 'ALL' || r.group === ranapState.filterGroup;
    return matchLt && matchGrp;
  });

  const groupsOrder = ['Kelas 1 & VIP', 'Kelas 2', 'Kelas 3', 'Intensif, VK, OK & Isolasi'];

  const blocksHtml = groupsOrder.map(grp => {
    const grpRooms = filteredRooms.filter(r => r.group === grp);
    if (grpRooms.length === 0) return '';

    const grpBedTotal = grpRooms.reduce((sum, r) => sum + r.jumlahBed, 0);
    const grpTerisiTotal = grpRooms.reduce((sum, r) => sum + r.terisi, 0);
    const grpSisaTotal = grpRooms.reduce((sum, r) => sum + r.sisaBed, 0);

    const rowsHtml = grpRooms.map(r => {
      let sisaBadge = '';
      if (r.sisaBed < 0) {
        sisaBadge = `<span class="px-2.5 py-0.5 rounded-lg bg-rose-600 text-white font-extrabold text-xs">${r.sisaBed} (Over)</span>`;
      } else if (r.sisaBed === 0) {
        sisaBadge = `<span class="px-2.5 py-0.5 rounded-lg bg-rose-500/15 text-rose-600 font-bold text-xs">Penuh (0)</span>`;
      } else {
        sisaBadge = `<span class="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 font-bold text-xs">+${r.sisaBed} Kosong</span>`;
      }

      return `<tr class="border-b border-slate-300/40 hover:bg-slate-500/5 transition">
        <td class="p-3 text-xs font-bold" style="color: var(--text-primary)">${r.nama}</td>
        <td class="p-3 text-xs text-center font-semibold" style="color: var(--text-secondary)">Lt. ${r.lantai}</td>
        <td class="p-3 text-xs text-center"><span class="px-2 py-0.5 rounded-md bg-slate-500/10 font-bold text-[11px]" style="color: var(--text-primary)">${r.kelas}</span></td>
        <td class="p-3 text-xs text-center font-bold" style="color: var(--text-primary)">${r.jumlahBed}</td>
        <td class="p-3 text-xs text-center font-extrabold text-cyan-600">${r.terisi}</td>
        <td class="p-3 text-center">${sisaBadge}</td>
      </tr>`;
    }).join('');

    return `<div class="glass-card no-lift rounded-3xl overflow-hidden flex flex-col justify-between">
      <div>
        <div class="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold uppercase tracking-wider">${grp}</span>
          <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-500/25 text-teal-300">Terisi: ${grpTerisiTotal} Pasien</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-500/10 text-[10px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">
                <th class="p-2.5">Nama Ruang</th>
                <th class="p-2.5 text-center">Lt</th>
                <th class="p-2.5 text-center">Kelas</th>
                <th class="p-2.5 text-center">Bed</th>
                <th class="p-2.5 text-center">Terisi</th>
                <th class="p-2.5 text-center">Sisa Bed</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
      <div class="px-5 py-3 bg-emerald-500/10 border-t border-emerald-500/20 flex items-center justify-between text-xs font-extrabold">
        <span style="color: var(--text-primary)">SUBTOTAL ${grp.toUpperCase()}</span>
        <span class="text-emerald-600">${grpTerisiTotal} / ${grpBedTotal} Bed (Sisa: ${grpSisaTotal})</span>
      </div>
    </div>`;
  }).join('');

  workspaceEl.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div class="flex flex-wrap items-center gap-2">
        <button onclick="selectSection('pelayanan')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5"><i data-lucide="arrow-left" class="w-3.5 h-3.5"></i><span>Kembali</span></button>
        <button onclick="fetchRanapData(true)" class="ios-btn px-4 py-2 rounded-2xl bg-cyan-600 text-white text-xs font-bold hover:bg-cyan-700 shadow-md shadow-cyan-600/20 flex items-center gap-1.5"><i data-lucide="refresh-cw" class="w-3.5 h-3.5 ${ranapState.loading ? 'animate-spin' : ''}"></i><span>${ranapState.loading ? 'Menyinkronkan...' : 'Refresh Real-Time'}</span></button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-[11px] font-semibold px-3 py-1.5 rounded-2xl theme-switcher" style="color: var(--text-muted)">Update: ${ranapState.updatedAt} WIB</span>
        <a href="https://docs.google.com/spreadsheets/d/1Y-L3_amRTEIB1O4bs1ykiIau9yk_RqG8SH5jGXq9Ygg/edit?gid=279254776#gid=279254776" target="_blank" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5"><i data-lucide="table" class="w-3.5 h-3.5 text-emerald-500"></i><span>Buka Sheet Asli</span></a>
      </div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="glass-card no-lift rounded-3xl p-5 border-l-4 border-l-cyan-500">
        <p class="text-xs font-bold text-cyan-600 uppercase tracking-wider">Total Pasien Realtime</p>
        <div class="flex items-baseline gap-2 mt-1">
          <p class="text-4xl font-extrabold" style="color: var(--text-primary)">${s.totalPasienRealtime}</p>
          <span class="text-xs font-semibold" style="color: var(--text-muted)">Pasien Dirawat</span>
        </div>
      </div>
      <div class="glass-card no-lift rounded-3xl p-5 border-l-4 border-l-amber-500">
        <p class="text-xs font-bold text-amber-600 uppercase tracking-wider">Pasien Waiting List</p>
        <div class="flex items-baseline gap-2 mt-1">
          <p class="text-4xl font-extrabold text-amber-600">${s.waitingList}</p>
          <span class="text-xs font-semibold" style="color: var(--text-muted)">Menunggu Kamar</span>
        </div>
      </div>
      <div class="glass-card no-lift rounded-3xl p-5 border-l-4 border-l-emerald-500">
        <p class="text-xs font-bold text-emerald-600 uppercase tracking-wider">Total Sisa Bed Kosong</p>
        <div class="flex items-baseline gap-2 mt-1">
          <p class="text-4xl font-extrabold text-emerald-600">${s.totalSisaBed}</p>
          <span class="text-xs font-semibold" style="color: var(--text-muted)">dari ${s.totalBed} Kapasitas</span>
        </div>
      </div>
      <div class="glass-card no-lift rounded-3xl p-5 border-l-4 border-l-indigo-500">
        <p class="text-xs font-bold text-indigo-600 uppercase tracking-wider">Okupansi Tempat Tidur</p>
        <div class="flex items-baseline gap-2 mt-1">
          <p class="text-4xl font-extrabold text-indigo-600">${borPct}%</p>
          <span class="text-xs font-semibold" style="color: var(--text-muted)">BOR Saat Ini</span>
        </div>
      </div>
    </div>

    <div class="glass-card no-lift rounded-2xl p-3.5 mb-6 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <select onchange="ranapState.filterLantai=this.value; renderRanapWorkspace()" class="form-input px-3 py-1.5 rounded-xl text-xs font-bold">
          <option value="ALL" ${ranapState.filterLantai === 'ALL' ? 'selected' : ''}>Semua Lantai (Lt. 1 - 3)</option>
          <option value="1" ${ranapState.filterLantai === '1' ? 'selected' : ''}>Lantai 1</option>
          <option value="2" ${ranapState.filterLantai === '2' ? 'selected' : ''}>Lantai 2</option>
          <option value="3" ${ranapState.filterLantai === '3' ? 'selected' : ''}>Lantai 3</option>
        </select>
        <select onchange="ranapState.filterGroup=this.value; renderRanapWorkspace()" class="form-input px-3 py-1.5 rounded-xl text-xs font-bold">
          <option value="ALL" ${ranapState.filterGroup === 'ALL' ? 'selected' : ''}>Semua Kelompok Perawatan</option>
          ${groupsOrder.map(g => `<option value="${g}" ${ranapState.filterGroup === g ? 'selected' : ''}>${g}</option>`).join('')}
        </select>
      </div>
      <span class="text-xs font-semibold" style="color: var(--text-muted)">Menampilkan ${filteredRooms.length} ruangan perawatan</span>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
      ${blocksHtml || `<div class="xl:col-span-2 glass-card no-lift rounded-3xl p-10 text-center"><p class="text-sm font-bold" style="color: var(--text-primary)">${ranapState.loading ? 'Memuat data real-time dari Spreadsheet Ranap...' : 'Tidak ada ruangan yang cocok dengan filter.'}</p></div>`}
    </div>
  `;
  lucide.createIcons();
}