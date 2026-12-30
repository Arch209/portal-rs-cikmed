let ipcnState = {
  loading: false,
  subTab: 'dashboard', // 'dashboard' | 'form'
  units: [],
  schemas: {},
  observations: [],
  lastKnownTotal: null,
  filterUnit: 'ALL',
  filterMonth: 'ALL',
  selectedUnitForm: '',
  selectedObsDetail: null,
  ipcnPinUnlocked: sessionStorage.getItem('cikmed_ipcn_pin') || '',
  chartUnitInstance: null,
  chartSectionInstance: null
};

function getMergedIpcnUnits() {
  const fromApi = Array.isArray(ipcnState.units) ? ipcnState.units : [];
  const fromMaster = Array.isArray(UNIT_LIST) ? UNIT_LIST : [];
  return Array.from(new Set([...fromApi, ...fromMaster]));
}

async function fetchIpcnData(showToastOnManual = false) {
  if (typeof IPCN_API_URL === 'undefined' || !IPCN_API_URL || IPCN_API_URL.includes('PASTE_URL')) return;
  try {
    ipcnState.loading = true;
    const res = await fetch(`${IPCN_API_URL}?api=1`);
    const data = await res.json();

    if (data.success) {
      const prevTotal = ipcnState.lastKnownTotal;
      const newObsList = data.observations || [];
      const newTotal = newObsList.length;

      ipcnState.units = data.units || [];
      ipcnState.schemas = data.schemas || {};
      ipcnState.observations = newObsList;
      ipcnState.lastKnownTotal = newTotal;

      if (!ipcnState.selectedUnitForm && ipcnState.units.length > 0) {
        ipcnState.selectedUnitForm = ipcnState.units[0];
      }

      if (prevTotal !== null && newTotal > prevTotal) {
        const selisih = newTotal - prevTotal;
        const obsBaru = newObsList[0];
        if (typeof notifyIncomingPortalEvent === 'function') {
          notifyIncomingPortalEvent({
            moduleKey: 'ipcn',
            incomingDelta: selisih,
            title: `Supervisi IPCN Baru (${obsBaru?.unit || 'Unit'})`,
            detailText: obsBaru
              ? `Penilai: ${obsBaru.penilai} • Skor Kepatuhan: ${obsBaru.skorPersen}%`
              : `Ada ${selisih} hasil supervisi IPCN baru masuk.`,
            onClickAction: () => openIpcnWorkspace('dashboard')
          });
        }
      } else if (showToastOnManual) {
        showToast('Data Supervisi APD & IPCN berhasil disinkronkan.', 'teal');
      }

      if (currentSection === 'ipcn-workspace') {
        renderIpcnWorkspace();
      }
    }
  } catch (err) {
    console.error('Gagal memuat data Supervisi IPCN:', err);
  } finally {
    ipcnState.loading = false;
  }
}

function openIpcnWorkspace(tabName = 'dashboard') {
  ipcnState.subTab = tabName;
  selectSection('ipcn-workspace');
  if (ipcnState.units.length === 0) {
    fetchIpcnData(false);
  }
}

function renderIpcnWorkspace() {
  const availableMonths = Array.from(
    new Set(
      ipcnState.observations
        .map(o => String(o.tanggal || '').slice(0, 7))
        .filter(m => /^\d{4}-\d{2}$/.test(m))
    )
  ).sort().reverse();

  const filteredObs = ipcnState.observations.filter(o => {
    const matchUnit = ipcnState.filterUnit === 'ALL' || o.unit === ipcnState.filterUnit;
    const matchMonth = ipcnState.filterMonth === 'ALL' || String(o.tanggal || '').startsWith(ipcnState.filterMonth);
    return matchUnit && matchMonth;
  });

  const totalObs = filteredObs.length;
  const avgSkor = totalObs > 0
    ? Math.round(filteredObs.reduce((acc, o) => acc + (Number(o.skorPersen) || 0), 0) / totalObs)
    : 0;
  const patuhPenuh = filteredObs.filter(o => Number(o.skorPersen) >= 85).length;
  const perluPembinaan = filteredObs.filter(o => Number(o.skorPersen) < 85).length;

  const subNavHtml = `<div class="flex flex-wrap items-center justify-between gap-3 mb-5">
    <div class="flex flex-wrap items-center gap-2">
      <button onclick="selectSection('mutu')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
        <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i><span>Kembali ke Mutu</span>
      </button>
      <button onclick="ipcnState.subTab='dashboard'; renderIpcnWorkspace()" class="ios-btn px-4 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 ${ipcnState.subTab === 'dashboard' ? 'bg-slate-900 text-white shadow-md' : 'sec-btn'}">
        <i data-lucide="bar-chart-2" class="w-3.5 h-3.5"></i><span>Dashboard Hasil Supervisi</span>
      </button>
      <button onclick="ipcnState.subTab='form'; renderIpcnWorkspace()" class="ios-btn px-4 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 ${ipcnState.subTab === 'form' ? 'bg-teal-600 text-white shadow-md' : 'sec-btn'}">
        <i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i><span>Isi Form Supervisi IPCN</span>
      </button>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <button onclick="fetchIpcnData(true)" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
        <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i><span>Sinkronkan</span>
      </button>
      <button type="button" onclick="openIpcnSpreadsheet()" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
        <i data-lucide="lock" class="w-3.5 h-3.5 text-emerald-500"></i><span class="hidden sm:inline">Sheet Asli</span>
      </button>
    </div>
  </div>`;

  let bodyHtml = '';

  if (ipcnState.subTab === 'dashboard') {
    const mergedUnits = getMergedIpcnUnits();
    const unitOptions = ['ALL', ...mergedUnits]
      .map(u => `<option value="${u}" ${ipcnState.filterUnit === u ? 'selected' : ''}>${u === 'ALL' ? 'Semua Ruangan / Unit' : u}</option>`)
      .join('');

    const monthOptions = ['ALL', ...availableMonths]
      .map(m => `<option value="${m}" ${ipcnState.filterMonth === m ? 'selected' : ''}>${m === 'ALL' ? 'Semua Periode Bulan' : `Bulan: ${m}`}</option>`)
      .join('');

    const kpiHtml = `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
      <div class="glass-card no-lift rounded-3xl p-4 sm:p-5">
        <p class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted)">Total Observasi</p>
        <p class="text-2xl sm:text-3xl font-extrabold mt-1" style="color: var(--text-primary)">${totalObs}</p>
        <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Sesuai filter aktif</p>
      </div>
      <div class="glass-card no-lift rounded-3xl p-4 sm:p-5 border-l-4 border-l-teal-500">
        <p class="text-[11px] font-bold uppercase tracking-wider text-teal-600">Rata-rata Kepatuhan</p>
        <p class="text-2xl sm:text-3xl font-extrabold mt-1 text-teal-600">${avgSkor}%</p>
        <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Target: &ge;85%</p>
      </div>
      <div class="glass-card no-lift rounded-3xl p-4 sm:p-5 border-l-4 border-l-emerald-500">
        <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Kepatuhan Baik</p>
        <p class="text-2xl sm:text-3xl font-extrabold mt-1 text-emerald-600">${patuhPenuh}</p>
        <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Skor &ge;85%</p>
      </div>
      <div class="glass-card no-lift rounded-3xl p-4 sm:p-5 border-l-4 border-l-amber-500">
        <p class="text-[11px] font-bold uppercase tracking-wider text-amber-600">Perlu Pembinaan</p>
        <p class="text-2xl sm:text-3xl font-extrabold mt-1 text-amber-600">${perluPembinaan}</p>
        <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Skor &lt;85%</p>
      </div>
    </div>`;

    const filterBarHtml = `<div class="glass-card no-lift rounded-2xl p-3.5 mb-5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <select onchange="ipcnState.filterUnit=this.value; renderIpcnWorkspace()" class="form-input px-3 py-1.5 rounded-xl text-xs font-semibold">${unitOptions}</select>
        <select onchange="ipcnState.filterMonth=this.value; renderIpcnWorkspace()" class="form-input px-3 py-1.5 rounded-xl text-xs font-semibold">${monthOptions}</select>
      </div>
      <span class="text-xs font-semibold" style="color: var(--text-muted)">Menampilkan <b>${filteredObs.length}</b> hasil observasi</span>
    </div>`;

    const chartsHtml = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
      <div class="glass-card no-lift rounded-3xl p-5">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h4 class="text-xs sm:text-sm font-extrabold" style="color: var(--text-primary)">Rata-rata Kepatuhan per Unit (%)</h4>
            <p class="text-[10px]" style="color: var(--text-muted)">Hijau: &ge;85% &bull; Kuning: 70–84% &bull; Merah: &lt;70%</p>
          </div>
        </div>
        <div class="relative h-64">
          <canvas id="chart-ipcn-unit"></canvas>
        </div>
      </div>

      <div class="glass-card no-lift rounded-3xl p-5">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h4 class="text-xs sm:text-sm font-extrabold" style="color: var(--text-primary)">Rata-rata per Aspek Penilaian (%)</h4>
            <p class="text-[10px]" style="color: var(--text-muted)">Berdasarkan data filter yang sedang dipilih</p>
          </div>
        </div>
        <div class="relative h-64">
          <canvas id="chart-ipcn-section"></canvas>
        </div>
      </div>
    </div>`;

    const tableRowsHtml = filteredObs.length === 0
      ? `<tr>
          <td colspan="5" class="py-10 text-center text-xs" style="color: var(--text-muted)">
            ${ipcnState.loading ? 'Memuat data supervisi dari Google Sheets...' : 'Belum ada data hasil supervisi pada filter ini.'}
          </td>
        </tr>`
      : filteredObs.map(obs => {
          const skor = Number(obs.skorPersen) || 0;
          const badgeClass = skor >= 85
            ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
            : skor >= 70
              ? 'bg-amber-500/15 text-amber-700 border-amber-500/30'
              : 'bg-rose-500/15 text-rose-700 border-rose-500/30';
          const safeId = String(obs.id || '').replace(/'/g, "\\'");

          return `<tr class="border-t border-slate-200/60 hover:bg-slate-500/5 transition">
            <td class="py-3 px-4">
              <span class="inline-block text-[11px] font-bold px-2.5 py-1 rounded-xl bg-teal-600 text-white whitespace-nowrap">${obs.unit}</span>
            </td>
            <td class="py-3 px-4 text-xs font-semibold whitespace-nowrap" style="color: var(--text-primary)">${obs.tanggal || '-'}</td>
            <td class="py-3 px-4 text-xs" style="color: var(--text-secondary)">
              <div><span class="opacity-70">Penilai:</span> <b>${obs.penilai || '-'}</b></div>
              <div><span class="opacity-70">Petugas:</span> <b>${obs.petugas || '-'}</b></div>
            </td>
            <td class="py-3 px-4 text-center whitespace-nowrap">
              <span class="text-xs font-extrabold px-2.5 py-1 rounded-full border ${badgeClass}">
                ${skor}% <span class="font-semibold opacity-80">(${obs.yaCount}/${obs.totalAnswered})</span>
              </span>
            </td>
            <td class="py-3 px-4 text-right whitespace-nowrap">
              <div class="inline-flex items-center gap-1.5">
                <button type="button" onclick="openIpcnDetailModal('${safeId}')" class="ios-btn sec-btn px-2.5 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1">
                  <i data-lucide="eye" class="w-3.5 h-3.5"></i><span>Rincian</span>
                </button>
                <button type="button" onclick="openIpcnDeleteModal('${safeId}')" title="Hapus Data Supervisi" class="ios-btn px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-600 border border-rose-500/30 hover:bg-rose-600 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition">
                  <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </td>
          </tr>`;
        }).join('');

    const tableHtml = `<div class="glass-card no-lift rounded-3xl p-5">
      <div class="flex items-center justify-between gap-2 mb-3">
        <h4 class="text-xs sm:text-sm font-extrabold" style="color: var(--text-primary)">Riwayat Observasi Supervisi IPCN</h4>
        <span class="text-[11px] font-semibold" style="color: var(--text-muted)">Scroll di dalam tabel untuk melihat semua data &bull; Klik <b>Rincian</b></span>
      </div>
      <div class="overflow-x-auto overflow-y-auto max-h-[460px] rounded-2xl border border-slate-200/70">
        <table class="w-full text-left border-collapse">
          <thead class="sticky top-0 z-10 backdrop-blur-md bg-slate-100/95">
            <tr class="text-[11px] font-bold uppercase tracking-wider border-b border-slate-200/70" style="color: var(--text-secondary)">
              <th class="py-3 px-4">Ruangan / Unit</th>
              <th class="py-3 px-4">Tanggal</th>
              <th class="py-3 px-4">Penilai &amp; Petugas</th>
              <th class="py-3 px-4 text-center">Skor</th>
              <th class="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>
      </div>
    </div>`;

    bodyHtml = `${kpiHtml}${filterBarHtml}${chartsHtml}${tableHtml}`;
  }

  if (ipcnState.subTab === 'form') {
    const todayIso = new Date().toISOString().split('T')[0];
    const currentUnit = ipcnState.selectedUnitForm || ipcnState.units[0] || '';
    const schema = ipcnState.schemas[currentUnit];

    const unitSelectHtml = ipcnState.units.length === 0
      ? `<option value="">Memuat daftar unit...</option>`
      : ipcnState.units.map(u => `<option value="${u}" ${u === currentUnit ? 'selected' : ''}>${u}</option>`).join('');

    const sectionsHtml = !schema
      ? `<div class="p-8 text-center text-xs" style="color: var(--text-muted)">Memuat indikator checklist unit...</div>`
      : schema.sections.map(sec => `
        <div class="rounded-2xl border border-slate-300/50 overflow-hidden mb-4">
          <div class="bg-slate-900 text-white px-4 py-2.5 text-xs font-bold">${sec.title}</div>
          <div class="divide-y divide-slate-300/40">
            ${sec.items.map(it => `
              <div data-ipcn-item-row="${it.row}" class="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-500/5 transition-colors">
                <div class="text-xs font-medium leading-relaxed" style="color: var(--text-primary)">
                  <span class="font-bold text-teal-600 mr-1.5">${it.no}.</span>${it.indikator}
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <label class="cursor-pointer">
                    <input type="radio" name="ipcn_row_${it.row}" value="YA" class="peer sr-only" onchange="recalcIpcnLiveScore()" />
                    <span class="px-3.5 py-1.5 rounded-xl border border-slate-300/70 text-xs font-bold peer-checked:bg-emerald-600 peer-checked:text-white peer-checked:border-emerald-600 transition inline-block">YA</span>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" name="ipcn_row_${it.row}" value="TDK" class="peer sr-only" onchange="recalcIpcnLiveScore()" />
                    <span class="px-3.5 py-1.5 rounded-xl border border-slate-300/70 text-xs font-bold peer-checked:bg-rose-600 peer-checked:text-white peer-checked:border-rose-600 transition inline-block">TDK</span>
                  </label>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('');

    bodyHtml = `<div class="glass-card no-lift rounded-3xl p-6 max-w-4xl mx-auto">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 card-divider">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-teal-500/15 text-teal-600 flex items-center justify-center shrink-0">
            <i data-lucide="clipboard-check" class="w-5 h-5"></i>
          </div>
          <div>
            <h3 class="text-base font-bold" style="color: var(--text-primary)">Formulir Supervisi APD &amp; IPCN Terpadu</h3>
            <p class="text-xs" style="color: var(--text-muted)">Tanggal observasi default hari ini dan bebas diubah sesuai jadwal IPCN.</p>
          </div>
        </div>
        <div id="ipcn-live-score-pill" class="px-3.5 py-1.5 rounded-2xl bg-teal-500/15 text-teal-600 text-xs font-extrabold">
          Skor Sementara: 0%
        </div>
      </div>

      <form id="ipcn-supervision-form" novalidate onsubmit="submitIpcnSupervision(event)" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Pilih Ruangan / Unit *</label>
            <select id="ipcn-unit" onchange="ipcnState.selectedUnitForm=this.value; renderIpcnWorkspace()" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold">
              ${unitSelectHtml}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal Observasi (Bebas Atur) *</label>
            <input type="date" id="ipcn-tanggal" value="${todayIso}" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Penilai (IPCN / IPCLN) *</label>
            <input type="text" id="ipcn-penilai" placeholder="Contoh: Boy Simatupang / Erni" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Perawat / Petugas Disupervisi *</label>
            <input type="text" id="ipcn-petugas" placeholder="Nama Petugas yang diamati" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm" />
          </div>
        </div>

        <div class="pt-2">${sectionsHtml}</div>

        <div class="pt-2 flex items-center justify-end gap-2.5">
          <button type="button" onclick="ipcnState.subTab='dashboard'; renderIpcnWorkspace()" class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-semibold">Batal</button>
          <button type="submit" id="btn-submit-ipcn" class="ios-btn px-6 py-2.5 rounded-2xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 shadow-lg shadow-teal-600/25 flex items-center gap-2">
            <i data-lucide="send" class="w-3.5 h-3.5"></i><span>Simpan Hasil Supervisi IPCN</span>
          </button>
        </div>
      </form>
    </div>`;
  }

  workspaceEl.innerHTML = subNavHtml + bodyHtml;
  if (typeof lucide !== 'undefined') lucide.createIcons();

  if (ipcnState.subTab === 'dashboard') {
    setTimeout(() => renderIpcnCharts(filteredObs), 60);
  }
}

function renderIpcnCharts(filteredObs) {
  if (typeof Chart === 'undefined') return;

  // 1. Chart Kepatuhan per Unit (mengikuti filter bulan)
  const unitCanvas = document.getElementById('chart-ipcn-unit');
  if (unitCanvas) {
    if (ipcnState.chartUnitInstance) ipcnState.chartUnitInstance.destroy();

    const baseForUnits = ipcnState.observations.filter(o =>
      ipcnState.filterMonth === 'ALL' || String(o.tanggal || '').startsWith(ipcnState.filterMonth)
    );

    const unitMap = {};
    baseForUnits.forEach(o => {
      if (!o.unit) return;
      if (!unitMap[o.unit]) unitMap[o.unit] = [];
      unitMap[o.unit].push(Number(o.skorPersen) || 0);
    });

    const labels = Object.keys(unitMap);
    const values = labels.map(u => {
      const arr = unitMap[u];
      return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
    });

    ipcnState.chartUnitInstance = new Chart(unitCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Kepatuhan (%)',
          data: values,
          backgroundColor: values.map(v => v >= 85 ? '#10b981' : (v >= 70 ? '#f59e0b' : '#ef4444')),
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, max: 100 } },
        plugins: { legend: { display: false } }
      }
    });
  }

  // 2. Chart Kepatuhan per Aspek/Seksi
  const secCanvas = document.getElementById('chart-ipcn-section');
  if (secCanvas) {
    if (ipcnState.chartSectionInstance) ipcnState.chartSectionInstance.destroy();

    const secMap = {};
    filteredObs.forEach(o => {
      (o.sectionScores || []).forEach(sc => {
        if (sc.pct === null || sc.pct === undefined) return;
        const cleanTitle = sc.sectionTitle.replace(/^\d+\.\s*/, '');
        if (!secMap[cleanTitle]) secMap[cleanTitle] = [];
        secMap[cleanTitle].push(Number(sc.pct) || 0);
      });
    });

    const labels = Object.keys(secMap).map(t => t.length > 28 ? t.slice(0, 28) + '…' : t);
    const values = Object.keys(secMap).map(t => {
      const arr = secMap[t];
      return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
    });

    ipcnState.chartSectionInstance = new Chart(secCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Rata-rata (%)',
          data: values,
          backgroundColor: '#0d9488',
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: { x: { beginAtZero: true, max: 100 } },
        plugins: { legend: { display: false } }
      }
    });
  }
}

function recalcIpcnLiveScore() {
  const form = document.getElementById('ipcn-supervision-form');
  if (!form) return;
  const checkedRadios = form.querySelectorAll('input[name^="ipcn_row_"]:checked');
  let ya = 0;
  checkedRadios.forEach(r => {
    if (r.value === 'YA') ya++;
    const rowEl = r.closest('[data-ipcn-item-row]');
    if (rowEl) rowEl.classList.remove('bg-rose-500/10');
  });
  const pct = checkedRadios.length > 0 ? Math.round((ya / checkedRadios.length) * 100) : 0;
  const pill = document.getElementById('ipcn-live-score-pill');
  if (pill) pill.textContent = `Skor Sementara: ${pct}% (${ya}/${checkedRadios.length})`;
}

async function submitIpcnSupervision(e) {
  e.preventDefault();
  const form = e.target;

  const unit = document.getElementById('ipcn-unit')?.value.trim();
  const tanggal = document.getElementById('ipcn-tanggal')?.value.trim();
  const penilai = document.getElementById('ipcn-penilai')?.value.trim();
  const petugas = document.getElementById('ipcn-petugas')?.value.trim();

  if (!unit) {
    showToast('Pilih Ruangan / Unit terlebih dahulu.', 'rose');
    document.getElementById('ipcn-unit')?.focus();
    return;
  }
  if (!tanggal) {
    showToast('Tanggal observasi wajib diisi.', 'rose');
    document.getElementById('ipcn-tanggal')?.focus();
    return;
  }
  if (!penilai) {
    showToast('Nama Penilai (IPCN / IPCLN) wajib diisi.', 'rose');
    document.getElementById('ipcn-penilai')?.focus();
    return;
  }
  if (!petugas) {
    showToast('Nama Perawat / Petugas Disupervisi wajib diisi.', 'rose');
    document.getElementById('ipcn-petugas')?.focus();
    return;
  }

  const itemRows = Array.from(form.querySelectorAll('[data-ipcn-item-row]'));
  if (itemRows.length === 0) {
    showToast('Indikator checklist belum termuat. Klik Sinkronkan terlebih dahulu.', 'rose');
    return;
  }

  let firstMissingRow = null;
  let missingCount = 0;
  itemRows.forEach(rowEl => {
    const checked = rowEl.querySelector('input[type="radio"]:checked');
    if (!checked) {
      missingCount++;
      rowEl.classList.add('bg-rose-500/10');
      if (!firstMissingRow) firstMissingRow = rowEl;
    } else {
      rowEl.classList.remove('bg-rose-500/10');
    }
  });

  if (firstMissingRow) {
    firstMissingRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(`Masih ada ${missingCount} poin checklist yang belum dipilih YA / TDK.`, 'rose');
    return;
  }

  const btn = document.getElementById('btn-submit-ipcn');
  btn.disabled = true;
  btn.innerHTML = '<span>Menyimpan ke Google Sheets...</span>';

  const answers = {};
  form.querySelectorAll('input[name^="ipcn_row_"]:checked').forEach(r => {
    const rowNum = r.name.replace('ipcn_row_', '');
    answers[rowNum] = r.value;
  });

  const payload = {
    action: 'create',
    unit,
    tanggal,
    penilai,
    petugas,
    answers
  };

  try {
    const res = await fetch(IPCN_API_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      showToast(data.message || 'Hasil supervisi IPCN berhasil disimpan!', 'teal');
      if (typeof markSelfSubmission === 'function') {
        markSelfSubmission('ipcn', 1);
      }
      ipcnState.subTab = 'dashboard';
      await fetchIpcnData(false);
    } else {
      showToast('Gagal menyimpan supervisi: ' + (data.error || 'Terjadi kesalahan'), 'rose');
    }
  } catch (err) {
    showToast('Koneksi gagal saat mengirim data IPCN: ' + err.message, 'rose');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="send" class="w-3.5 h-3.5"></i><span>Simpan Hasil Supervisi IPCN</span>';
      if (typeof lucide !== 'undefined') lucide.createIcons({ root: btn });
    }
  }
}

function openIpcnDeleteModal(obsId) {
  const obs = ipcnState.observations.find(o => o.id === obsId);
  if (!obs) return;

  const safeId = String(obs.id || '').replace(/'/g, "\\'");

  modal.classList.remove('hidden');
  modalExtLink.classList.add('hidden');
  modalTitle.textContent = `Hapus Hasil Supervisi IPCN • ${obs.unit}`;

  modalBody.innerHTML = `<form onsubmit="confirmDeleteIpcnObservation(event, '${safeId}')" class="p-5 sm:p-6 space-y-4">
    <div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs space-y-1.5">
      <p class="font-extrabold text-rose-700">Konfirmasi Penghapusan Permanen</p>
      <p class="text-slate-700">Data observasi berikut akan dihapus langsung dari Google Sheets:</p>
      <div class="pt-1.5 border-t border-rose-500/20 text-slate-800 space-y-0.5">
        <p><b>Unit / Ruangan:</b> ${obs.unit}</p>
        <p><b>Tanggal Observasi:</b> ${obs.tanggal}</p>
        <p><b>Penilai:</b> ${obs.penilai} &bull; <b>Petugas:</b> ${obs.petugas}</p>
        <p><b>Skor Kepatuhan:</b> ${obs.skorPersen}% (${obs.yaCount}/${obs.totalAnswered})</p>
      </div>
    </div>

    <div>
      <label for="ipcn-delete-password" class="block text-xs font-bold mb-1.5 text-slate-800">Password Otorisasi IPCN *</label>
      <input
        type="password"
        id="ipcn-delete-password"
        value="${ipcnState.ipcnPinUnlocked}"
        required
        autocomplete="off"
        placeholder="Masukkan password hapus IPCN"
        class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-semibold"
      />
      <p class="text-[11px] text-slate-500 mt-1">Masukkan password IPCN untuk memverifikasi penghapusan data.</p>
    </div>

    <div class="pt-2 flex items-center justify-end gap-2.5">
      <button type="button" onclick="modal.classList.add('hidden')" class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-semibold">Batal</button>
      <button type="submit" id="btn-confirm-delete-ipcn" class="ios-btn px-5 py-2.5 rounded-2xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shadow-lg shadow-rose-600/25 flex items-center gap-1.5">
        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        <span>Hapus Permanen</span>
      </button>
    </div>
  </form>`;

  if (typeof lucide !== 'undefined') lucide.createIcons({ root: modalBody });
  setTimeout(() => {
    const pwInput = document.getElementById('ipcn-delete-password');
    if (pwInput && !pwInput.value) pwInput.focus();
  }, 80);
}

async function confirmDeleteIpcnObservation(e, obsId) {
  e.preventDefault();
  const obs = ipcnState.observations.find(o => o.id === obsId);
  if (!obs) return;

  const pwInput = document.getElementById('ipcn-delete-password');
  const pin = pwInput ? pwInput.value.trim() : '';

  if (pin !== 'ipcn2026') {
    showToast('Password IPCN salah! Penghapusan dibatalkan.', 'rose');
    if (pwInput) {
      pwInput.value = '';
      pwInput.focus();
    }
    return;
  }

  const btn = document.getElementById('btn-confirm-delete-ipcn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>Menghapus...</span>';
  }

  let colIndex = Number(obs.colIndex);
  if (!colIndex && obs.id) {
    const m = String(obs.id).match(/_col_(\d+)$/);
    if (m) colIndex = Number(m[1]);
  }

  try {
    const res = await fetch(IPCN_API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'delete',
        pin: pin,
        id: obs.id,
        unit: obs.unit,
        colIndex: colIndex
      })
    });
    const data = await res.json();

    if (data.success) {
      sessionStorage.setItem('cikmed_ipcn_pin', pin);
      ipcnState.ipcnPinUnlocked = pin;
      modal.classList.add('hidden');
      showToast(data.message || `Data supervisi ${obs.unit} berhasil dihapus.`, 'rose');
      await fetchIpcnData(false);
    } else {
      sessionStorage.removeItem('cikmed_ipcn_pin');
      ipcnState.ipcnPinUnlocked = '';
      showToast(data.error || 'Gagal menghapus data supervisi.', 'rose');
    }
  } catch (err) {
    showToast('Koneksi gagal saat menghapus data: ' + err.message, 'rose');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="trash-2" class="w-3.5 h-3.5"></i><span>Hapus Permanen</span>';
      if (typeof lucide !== 'undefined') lucide.createIcons({ root: btn });
    }
  }
}

function openIpcnDetailModal(obsId) {
  const obs = ipcnState.observations.find(o => o.id === obsId);
  if (!obs) return;

  const safeId = String(obs.id || '').replace(/'/g, "\\'");

  modal.classList.remove('hidden');
  modalExtLink.classList.add('hidden');
  modalTitle.textContent = `Detail Supervisi IPCN • ${obs.unit} (${obs.tanggal})`;

  const groupedSections = [];
  const sectionMap = {};

  (obs.details || []).forEach(d => {
    const secName = d.section || 'INDIKATOR OBSERVASI';
    if (!sectionMap[secName]) {
      sectionMap[secName] = { title: secName, items: [] };
      groupedSections.push(sectionMap[secName]);
    }
    sectionMap[secName].items.push(d);
  });

  const sectionsHtml = groupedSections.map(sec => {
    const validItems = sec.items.filter(it => it.jawaban === 'YA' || it.jawaban === 'TDK');
    const yaCount = validItems.filter(it => it.jawaban === 'YA').length;
    const secPct = validItems.length > 0 ? Math.round((yaCount / validItems.length) * 100) + '%' : '-';

    const itemsHtml = sec.items.map(d => {
      const badge = d.jawaban === 'YA'
        ? '<span class="px-3.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 font-bold text-xs inline-block">YA</span>'
        : d.jawaban === 'TDK'
          ? '<span class="px-3.5 py-1 rounded-xl bg-rose-500/15 text-rose-600 border border-rose-500/30 font-bold text-xs inline-block">TDK</span>'
          : '<span class="px-3 py-1 rounded-xl bg-slate-200/70 text-slate-500 font-bold text-xs inline-block">-</span>';

      return `<div class="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition">
        <div class="text-xs font-medium text-slate-800 leading-relaxed">
          <span class="font-bold text-teal-600 mr-2">${d.no}.</span>${d.indikator}
        </div>
        <div class="shrink-0">${badge}</div>
      </div>`;
    }).join('');

    return `<div class="rounded-2xl border border-slate-200/90 overflow-hidden bg-white">
      <div class="bg-slate-900 text-white px-4 py-3 text-xs font-bold flex items-center justify-between gap-2">
        <span>${sec.title}</span>
        <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-white/15 text-teal-200 shrink-0">${secPct} (${yaCount}/${validItems.length})</span>
      </div>
      <div class="divide-y divide-slate-200/70">
        ${itemsHtml}
      </div>
    </div>`;
  }).join('');

  modalBody.innerHTML = `<div class="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
    <div class="p-3.5 rounded-2xl bg-slate-100 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
      <span><b>Penilai:</b> ${obs.penilai} &bull; <b>Petugas:</b> ${obs.petugas}</span>
      <div class="flex items-center gap-2.5">
        <span class="font-extrabold text-teal-700">Nilai Kepatuhan Total: ${obs.skorPersen}% (${obs.yaCount}/${obs.totalAnswered})</span>
        <button type="button" onclick="openIpcnDeleteModal('${safeId}')" class="ios-btn px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-600 border border-rose-500/30 hover:bg-rose-600 hover:text-white text-xs font-bold inline-flex items-center gap-1 transition">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i><span>Hapus Data</span>
        </button>
      </div>
    </div>
    <div class="space-y-4">
      ${sectionsHtml}
    </div>
  </div>`;

  if (typeof lucide !== 'undefined') lucide.createIcons({ root: modalBody });
}

function openIpcnSpreadsheet() {
  const sheetUrl = 'https://docs.google.com/spreadsheets/d/1ZSz8-FJGfFVJh-fOwFEjfE7tpSkQ-PShwUVp1wxGjsU/edit';

  if (ipcnState.ipcnPinUnlocked === 'ipcn2026') {
    window.open(sheetUrl, '_blank');
    return;
  }

  modal.classList.remove('hidden');
  modalExtLink.classList.add('hidden');
  modalTitle.textContent = 'Akses Spreadsheet Supervisi IPCN';

  modalBody.innerHTML = `<form onsubmit="confirmOpenIpcnSpreadsheet(event, '${sheetUrl}')" class="p-5 sm:p-6 space-y-4">
    <div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
      <p class="font-extrabold text-emerald-700">Proteksi Spreadsheet</p>
      <p class="text-slate-700">Masukkan password IPCN untuk membuka <b>Sheet Asli</b> Supervisi APD &amp; IPCN.</p>
    </div>

    <div>
      <label for="ipcn-sheet-password" class="block text-xs font-bold mb-1.5 text-slate-800">Password Otorisasi IPCN *</label>
      <input
        type="password"
        id="ipcn-sheet-password"
        required
        autocomplete="off"
        placeholder="Masukkan password IPCN..."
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
  setTimeout(() => document.getElementById('ipcn-sheet-password')?.focus(), 80);
}

function confirmOpenIpcnSpreadsheet(e, sheetUrl) {
  e.preventDefault();
  const pwInput = document.getElementById('ipcn-sheet-password');
  const pin = pwInput ? pwInput.value.trim() : '';

  if (pin === 'ipcn2026') {
    sessionStorage.setItem('cikmed_ipcn_pin', pin);
    ipcnState.ipcnPinUnlocked = pin;
    closeModal();
    window.open(sheetUrl, '_blank');
  } else {
    showToast('Password IPCN salah! Akses ke Sheet Asli ditolak.', 'rose');
    if (pwInput) {
      pwInput.value = '';
      pwInput.focus();
    }
  }
}