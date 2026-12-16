// ============================================================================
// EXECUTIVE COMMAND CENTER — RS CIKARANG MEDIKA (SINGLE-PANE-OF-GLASS)
// Merangkum seluruh data lintas modul secara real-time untuk Manajemen RS
// ============================================================================

const execHubState = {
  booted: false,
  loading: false,
  activeNotulenIdx: 0,
  ranap: {
    loaded: false, borPct: 0, pasien: 0, sisaBed: 0, totalBed: 0, waitingList: 0,
    updatedAt: '-', groups: [], fullRooms: []
  },
  casemix: {
    loaded: false, year: '2026', tarifRs: 0, pengajuan: 0, disetujui: 0,
    pending: 0, tidakLayak: 0, pctCair: '0.0', crr: '0.0',
    rjCair: 0, riCair: 0, rjPending: 0, riPending: 0, focusBulan: '-'
  },
  jumsih: {
    loaded: false, latestDate: '-', avgSkor: 0, totalUnit: 0,
    topUnits: [], bottomUnits: []
  },
  notulen: {
    loaded: false, latest: null
  },
  mutu: {
    ipcnLoaded: false, ipcnAvg: 0, ipcnCount: 0, ipcnPatuh: 0, ipcnBina: 0, ipcnLowest: [],
    budayaLoaded: false, budayaCount: 0,
    riskK3Loaded: false, k3Total: 0, k3High: 0, k3Med: 0, k3Low: 0,
    riskMedLoaded: false, medTotal: 0, medHigh: 0, medMed: 0, medLow: 0
  },
  sdmLegal: {
    hrLoaded: false, hrTotal: 0, hrPending: 0, hrCuti: 0, hrTelat: 0, hrJadwal: 0, hrResign: 0, hrRecent: []
  }
};

function fmtRpExec(num) {
  const n = Number(num || 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e9) return sign + 'Rp' + (abs / 1e9).toFixed(2).replace('.', ',') + ' M';
  if (abs >= 1e6) return sign + 'Rp' + (abs / 1e6).toFixed(1).replace('.', ',') + ' Jt';
  return sign + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
}

function extractArrayFromGas(json) {
  if (!json) return [];
  if (Array.isArray(json)) return json;
  for (const k of ['data', 'records', 'items', 'rows', 'list', 'files', 'tickets', 'cases']) {
    if (Array.isArray(json[k])) return json[k];
  }
  return [];
}

async function fetchJsonSafe(url) {
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}t=${Date.now()}`);
  return await res.json();
}

async function syncExecutiveHubData(force = false) {
  if (execHubState.loading && !force) return;
  execHubState.loading = true;
  if (currentSection === 'dashboard-utama') renderDashboardUtama();

  const tasks = [];

  // 1. RANAP & BOR REAL-TIME
  if (typeof RANAP_API_URL !== 'undefined' && RANAP_API_URL) {
    tasks.push((async () => {
      try {
        const data = await fetchJsonSafe(RANAP_API_URL);
        if (data && data.success) {
          const rooms = data.rooms || [];
          const nonRanapKeywords = ['IGD', 'VK', 'OK', 'BAYI SEHAT'];
          const ranapOnly = rooms.filter(r => !nonRanapKeywords.some(k => String(r.nama || '').toUpperCase().startsWith(k)));
          const bedMurni = ranapOnly.reduce((s, r) => s + Number(r.jumlahBed || 0), 0);
          const pasienMurni = ranapOnly.reduce((s, r) => s + Number(r.terisi || 0), 0);

          const groupNames = ['Kelas 1 & VIP', 'Kelas 2', 'Kelas 3', 'Intensif, VK, OK & Isolasi'];
          const groups = groupNames.map(g => {
            const gRooms = rooms.filter(r => r.group === g);
            const bed = gRooms.reduce((s, r) => s + Number(r.jumlahBed || 0), 0);
            const terisi = gRooms.reduce((s, r) => s + Number(r.terisi || 0), 0);
            const sisa = gRooms.reduce((s, r) => s + Number(r.sisaBed || 0), 0);
            return { name: g, bed, terisi, sisa };
          }).filter(g => g.bed > 0);

          const fullRooms = rooms.filter(r => Number(r.sisaBed || 0) <= 0 && Number(r.jumlahBed || 0) > 0);

          execHubState.ranap = {
            loaded: true,
            borPct: bedMurni > 0 ? Math.round((pasienMurni / bedMurni) * 100) : 0,
            pasien: Number(data.summary?.totalPasienRealtime || pasienMurni),
            sisaBed: Number(data.summary?.totalSisaBed || 0),
            totalBed: Number(data.summary?.totalBed || bedMurni),
            waitingList: Number(data.summary?.waitingList || 0),
            updatedAt: data.updatedAt || '-',
            groups,
            fullRooms
          };
          if (typeof ranapState !== 'undefined') {
            ranapState.rooms = rooms;
            ranapState.summary = data.summary || ranapState.summary;
            ranapState.updatedAt = data.updatedAt || ranapState.updatedAt;
          }
        }
      } catch (e) { console.warn('Sync Ranap:', e); }
    })());
  }

  // 2. CASEMIX & KLAIM BPJS
  if (typeof CASEMIX_API_URL !== 'undefined' && CASEMIX_API_URL) {
    tasks.push((async () => {
      try {
        const yr = execHubState.casemix.year || '2026';
        const json = await fetchJsonSafe(`${CASEMIX_API_URL}?action=getRecap&year=${encodeURIComponent(yr)}`);
        if (json && json.success && Array.isArray(json.data)) {
          let tarifRs = 0, pengajuan = 0, disetujui = 0, pending = 0, tidakLayak = 0;
          let rjCair = 0, riCair = 0, rjPending = 0, riPending = 0;
          let lastFilledMonth = '-';

          json.data.forEach(r => {
            const p1 = Number(r.stages?.[1]?.pengajuan || 0);
            const t1 = Number(r.stages?.[1]?.tarifRs || 0);
            pengajuan += p1;
            tarifRs += t1;

            let rowApp = 0;
            for (let s = 1; s <= 5; s++) {
              rowApp += Number(r.stages?.[s]?.disetujui || 0);
              tidakLayak += Number(r.stages?.[s]?.tidakLayak || 0);
            }
            disetujui += rowApp;
            if (r.jenisRawat === 'RAWAT JALAN') rjCair += rowApp;
            if (r.jenisRawat === 'RAWAT INAP') riCair += rowApp;

            for (let s = 5; s >= 1; s--) {
              const st = r.stages?.[s];
              if (st && (st.pengajuan > 0 || st.disetujui > 0 || st.pending > 0 || st.tidakLayak > 0)) {
                const pnd = Number(st.pending || 0);
                pending += pnd;
                if (r.jenisRawat === 'RAWAT JALAN') rjPending += pnd;
                if (r.jenisRawat === 'RAWAT INAP') riPending += pnd;
                lastFilledMonth = r.bulan || lastFilledMonth;
                break;
              }
            }
          });

          execHubState.casemix = {
            loaded: true, year: yr, tarifRs, pengajuan, disetujui, pending, tidakLayak,
            pctCair: pengajuan > 0 ? ((disetujui / pengajuan) * 100).toFixed(1) : '0.0',
            crr: tarifRs > 0 ? ((disetujui / tarifRs) * 100).toFixed(1) : '0.0',
            rjCair, riCair, rjPending, riPending, focusBulan: lastFilledMonth
          };
        }
      } catch (e) { console.warn('Sync Casemix:', e); }
    })());
  }

  // 3. JUMAT BERSIH (KEBERSIHAN UNIT)
  if (typeof KEBERSIHAN_API_URL !== 'undefined' && KEBERSIHAN_API_URL) {
    tasks.push((async () => {
      try {
        const data = await fetchJsonSafe(KEBERSIHAN_API_URL);
        if (data && data.success && Array.isArray(data.records)) {
          if (typeof kebersihanState !== 'undefined') kebersihanState.records = data.records;
          const getDateOnly = (str) => String(str || '').split('•')[0].trim();
          const dates = [...new Set(data.records.map(r => getDateOnly(r.tanggalWaktu)).filter(Boolean))];
          const latestDate = dates[0] || '-';
          const latestBatch = latestDate !== '-'
            ? data.records.filter(r => getDateOnly(r.tanggalWaktu) === latestDate)
            : data.records;

          const unitMap = {};
          latestBatch.forEach(r => {
            const u = r.unit || 'Unit';
            const sk = Number(r.skor || 0);
            if (!unitMap[u] || sk > unitMap[u].skor) {
              unitMap[u] = { unit: u, skor: sk, tidak: Number(r.totalTidak || 0) };
            }
          });
          const ranked = Object.values(unitMap).sort((a, b) => b.skor - a.skor || a.tidak - b.tidak);
          const avgSkor = ranked.length > 0
            ? Math.round(ranked.reduce((sum, x) => sum + x.skor, 0) / ranked.length)
            : 0;

          execHubState.jumsih = {
            loaded: true,
            latestDate,
            avgSkor,
            totalUnit: ranked.length,
            topUnits: ranked.slice(0, 3),
            bottomUnits: [...ranked].reverse().slice(0, 3)
          };
        }
      } catch (e) { console.warn('Sync Jumsih:', e); }
    })());
  }

  // 4. NOTULENSI MORNING MEETING TERBARU
  if (typeof NOTULENSI_API_URL !== 'undefined' && NOTULENSI_API_URL) {
    tasks.push((async () => {
      try {
        const json = await fetchJsonSafe(`${NOTULENSI_API_URL}?action=getAll`);
        const list = extractArrayFromGas(json);
        if (typeof notulenState !== 'undefined') notulenState.allData = list;

        const sorted = [...list].sort((a, b) => {
          const tA = String(a.tanggal || '').trim();
          const tB = String(b.tanggal || '').trim();
          if (tA !== tB) return tB.localeCompare(tA);
          return Number(b.id || 0) - Number(a.id || 0);
        });

        const latest = sorted[0] || null;
        if (latest) {
          let bahasan = latest.bahasan;
          if (typeof bahasan === 'string') { try { bahasan = JSON.parse(bahasan); } catch (_) { bahasan = []; } }
          let peserta = latest.peserta;
          if (typeof peserta === 'string') { try { peserta = JSON.parse(peserta); } catch (_) { peserta = []; } }

          const m = String(latest.tanggal || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
          const tglFormatted = m ? `${m[3]}/${m[2]}/${m[1]}` : (latest.tanggal || '-');

          execHubState.notulen = {
            loaded: true,
            latest: {
              id: latest.id,
              tanggal: tglFormatted,
              pemimpin: latest.pemimpin || '-',
              notulis: latest.Notulis || latest.notulis || '-',
              pesertaCount: Array.isArray(peserta) ? peserta.length : 0,
              bahasan: Array.isArray(bahasan) ? bahasan : []
            }
          };
        } else {
          execHubState.notulen.loaded = true;
        }
      } catch (e) { console.warn('Sync Notulen:', e); }
    })());
  }

  // 5. SUPERVISI IPCN & PPI (sesuai struktur ipcn.js -> ?api=1 -> data.observations)
  if (typeof IPCN_API_URL !== 'undefined' && IPCN_API_URL) {
    tasks.push((async () => {
      try {
        const data = await fetchJsonSafe(`${IPCN_API_URL}?api=1`);
        if (data && data.success && Array.isArray(data.observations)) {
          const obsList = data.observations;
          if (typeof ipcnState !== 'undefined') {
            ipcnState.observations = obsList;
            if (Array.isArray(data.units) && data.units.length > 0) ipcnState.units = data.units;
            if (data.schemas) ipcnState.schemas = data.schemas;
          }
          const total = obsList.length;
          const avg = total > 0
            ? Math.round(obsList.reduce((acc, o) => acc + (Number(o.skorPersen) || 0), 0) / total)
            : 0;
          const patuh = obsList.filter(o => Number(o.skorPersen) >= 85).length;
          const bina = obsList.filter(o => Number(o.skorPersen) < 85).length;
          const lowest = [...obsList]
            .sort((a, b) => (Number(a.skorPersen) || 0) - (Number(b.skorPersen) || 0))
            .slice(0, 3)
            .map(o => ({ unit: o.unit || '-', skor: Number(o.skorPersen) || 0, tanggal: o.tanggal || '-' }));

          execHubState.mutu.ipcnLoaded = true;
          execHubState.mutu.ipcnCount = total;
          execHubState.mutu.ipcnAvg = avg;
          execHubState.mutu.ipcnPatuh = patuh;
          execHubState.mutu.ipcnBina = bina;
          execHubState.mutu.ipcnLowest = lowest;
        }
      } catch (e) { console.warn('Sync IPCN:', e); }
    })());
  }

  // 6. HR & PELAYANAN MEDIS (sesuai struktur hr.js -> ?action=getAll -> json.data per sheet)
  if (typeof HR_API_URL !== 'undefined' && HR_API_URL) {
    tasks.push((async () => {
      try {
        const json = await fetchJsonSafe(`${HR_API_URL}?action=getAll`);
        if (json && json.success !== false && json.data) {
          const grouped = json.data;
          const allRows = [];
          let cuti = 0, telat = 0, jadwal = 0, resign = 0, pending = 0;

          if (Array.isArray(grouped)) {
            grouped.forEach(r => allRows.push(r));
          } else {
            Object.keys(grouped).forEach(sheetName => {
              const rows = Array.isArray(grouped[sheetName]) ? grouped[sheetName] : [];
              rows.forEach(r => {
                allRows.push({ ...r, _sheetName: sheetName });
                if (sheetName.startsWith('Cuti_')) cuti++;
                else if (sheetName.startsWith('Telat_')) telat++;
                else if (sheetName.startsWith('Jadwal_')) jadwal++;
                else if (sheetName.startsWith('Resign_')) resign++;
                if (String(r['Status'] || '').toLowerCase().includes('menunggu')) pending++;
              });
            });
          }

          const recent = allRows.slice(0, 3).map(r => ({
            nama: r['Nama Pegawai'] || r['Nama Dokter'] || '-',
            unit: r['Unit / Bagian'] || r['Poliklinik / Spesialis'] || '-',
            jenis: r['Jenis Cuti'] || (r._sheetName || '').replace('_', ' '),
            status: r['Status'] || 'Menunggu Approval'
          }));

          execHubState.sdmLegal.hrLoaded = true;
          execHubState.sdmLegal.hrTotal = allRows.length;
          execHubState.sdmLegal.hrPending = pending;
          execHubState.sdmLegal.hrCuti = cuti;
          execHubState.sdmLegal.hrTelat = telat;
          execHubState.sdmLegal.hrJadwal = jadwal;
          execHubState.sdmLegal.hrResign = resign;
          execHubState.sdmLegal.hrRecent = recent;
        }
      } catch (e) { console.warn('Sync HR:', e); }
    })());
  }

  // 7. RISK REGISTER K3
  if (typeof RISK_REGISTER_API_URL !== 'undefined' && RISK_REGISTER_API_URL) {
    tasks.push((async () => {
      try {
        const json = await fetchJsonSafe(RISK_REGISTER_API_URL);
        const arr = extractArrayFromGas(json);
        let high = 0, med = 0, low = 0;
        arr.forEach(item => {
          const score = Number(item.skor || item.nilai_risiko || (Number(item.dampak || 0) * Number(item.probabilitas || 0)));
          const grade = String(item.grading || item.tingkat_risiko || item.level || '').toLowerCase();
          if (score >= 15 || grade.includes('tinggi') || grade.includes('ekstrem') || grade.includes('merah')) high++;
          else if ((score >= 8 && score < 15) || grade.includes('sedang') || grade.includes('kuning')) med++;
          else low++;
        });
        execHubState.mutu.riskK3Loaded = true;
        execHubState.mutu.k3Total = arr.length;
        execHubState.mutu.k3High = high;
        execHubState.mutu.k3Med = med;
        execHubState.mutu.k3Low = low;
      } catch (e) { console.warn('Sync Risk K3:', e); }
    })());
  }

  // 8. RISK REGISTER ALAT MEDIS
  if (typeof MED_EQUIP_RISK_API_URL !== 'undefined' && MED_EQUIP_RISK_API_URL) {
    tasks.push((async () => {
      try {
        const json = await fetchJsonSafe(MED_EQUIP_RISK_API_URL);
        const arr = extractArrayFromGas(json);
        let high = 0, med = 0, low = 0;
        arr.forEach(item => {
          const score = Number(item.skor || item.nilai_risiko || (Number(item.dampak || 0) * Number(item.probabilitas || 0)));
          const grade = String(item.grading || item.tingkat_risiko || item.level || '').toLowerCase();
          if (score >= 15 || grade.includes('tinggi') || grade.includes('ekstrem') || grade.includes('merah')) high++;
          else if ((score >= 8 && score < 15) || grade.includes('sedang') || grade.includes('kuning')) med++;
          else low++;
        });
        execHubState.mutu.riskMedLoaded = true;
        execHubState.mutu.medTotal = arr.length;
        execHubState.mutu.medHigh = high;
        execHubState.mutu.medMed = med;
        execHubState.mutu.medLow = low;
      } catch (e) { console.warn('Sync Risk Alat Medis:', e); }
    })());
  }

  // 9. BUDAYA KESELAMATAN PASIEN
  if (typeof BUDAYA_KESELAMATAN_API_URL !== 'undefined' && BUDAYA_KESELAMATAN_API_URL) {
    tasks.push((async () => {
      try {
        const json = await fetchJsonSafe(BUDAYA_KESELAMATAN_API_URL);
        const arr = extractArrayFromGas(json);
        execHubState.mutu.budayaLoaded = true;
        execHubState.mutu.budayaCount = arr.length;
      } catch (e) { console.warn('Sync Budaya Keselamatan:', e); }
    })());
  }

  await Promise.allSettled(tasks);
  execHubState.loading = false;
  if (currentSection === 'dashboard-utama') renderDashboardUtama();
}

function getMfkLiveSummary() {
  let mfkList = [];
  if (typeof mfkState !== 'undefined' && Array.isArray(mfkState.tickets)) {
    mfkList = mfkState.tickets;
  } else if (typeof mfkReportsData !== 'undefined' && Array.isArray(mfkReportsData)) {
    mfkList = mfkReportsData;
  }
  const total = mfkList.length;
  const pendingList = mfkList.filter(r => String(r.status || '').toLowerCase().includes('menunggu') || !r.status);
  const processList = mfkList.filter(r => String(r.status || '').toLowerCase().includes('proses'));
  const doneCount = Math.max(0, total - pendingList.length - processList.length);
  return { total, pendingList, processCount: processList.length, doneCount };
}

function renderDashboardUtama() {
  const container = document.getElementById('workspace-container');
  if (!container) return;

  if (!execHubState.booted) {
    execHubState.booted = true;
    setTimeout(() => syncExecutiveHubData(false), 100);
  }

  const mfk = getMfkLiveSummary();
  const rnp = execHubState.ranap;
  const cmx = execHubState.casemix;
  const jms = execHubState.jumsih;
  const ntl = execHubState.notulen;
  const mtu = execHubState.mutu;
  const sdm = execHubState.sdmLegal;

  const pctMfkDone = mfk.total > 0 ? Math.round((mfk.doneCount / mfk.total) * 100) : 100;
  const totalHighRisk = mtu.k3High + mtu.medHigh;
  const totalAllRisks = mtu.k3Total + mtu.medTotal;

  const bahasanList = ntl.latest?.bahasan || [];
  const activeIdx = Math.min(execHubState.activeNotulenIdx, Math.max(0, bahasanList.length - 1));
  const activeBahasan = bahasanList[activeIdx] || null;

  container.innerHTML = `
    <div id="content-grid" class="space-y-6">
      <!-- BARIS KONTROL ATAS -->
      <div class="flex flex-wrap items-center justify-between gap-2 px-1">
        <span class="text-xs font-semibold flex items-center gap-2" style="color: var(--text-muted)">
          <span class="w-2 h-2 rounded-full ${execHubState.loading ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}"></span>
          <span>${execHubState.loading ? 'Menarik seluruh data real-time dari semua unit RS...' : 'Seluruh modul RS Cikarang Medika tersinkronisasi'}</span>
        </span>
        <button onclick="syncExecutiveHubData(true)" class="ios-btn sec-btn px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5 ${execHubState.loading ? 'animate-spin' : ''}"></i>
          <span>Refresh Semua Modul</span>
        </button>
      </div>

      <!-- ===================================================================== -->
      <!-- BARIS 1: 4 KARTU KPI EKSEKUTIF UTAMA                                  -->
      <!-- ===================================================================== -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        
        <!-- KPI 1: Pelayanan & BOR Ranap -->
        <div onclick="openRanapWorkspace()" class="glass-card p-5 cursor-pointer flex flex-col justify-between">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider" style="color: var(--text-muted)">BOR & Pelayanan Ranap</span>
            <span class="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center">
              <i data-lucide="bed-double" class="w-4 h-4"></i>
            </span>
          </div>
          <div class="mt-3 flex items-baseline gap-2.5">
            <span class="text-3xl font-extrabold tracking-tight text-cyan-700">${rnp.loaded ? rnp.borPct + '%' : '...'}</span>
            <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200">
              ${rnp.loaded ? `${rnp.pasien} Dirawat` : 'Memuat'}
            </span>
          </div>
          <p class="text-[11px] mt-2.5" style="color: var(--text-muted)">
            ${rnp.loaded ? `Sisa <b>${rnp.sisaBed} bed</b> kosong dari ${rnp.totalBed} • WL: <b>${rnp.waitingList}</b>` : 'Menghubungkan sensus ranap...'}
          </p>
        </div>

        <!-- KPI 2: Casemix & Klaim BPJS -->
        <div onclick="openCasemixWorkspace()" class="glass-card p-5 cursor-pointer flex flex-col justify-between">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider" style="color: var(--text-muted)">Pendapatan BPJS (${cmx.year})</span>
            <span class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <i data-lucide="badge-dollar-sign" class="w-4 h-4"></i>
            </span>
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-2xl font-extrabold tracking-tight text-emerald-600">${cmx.loaded ? fmtRpExec(cmx.disetujui) : '...'}</span>
            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              ${cmx.loaded ? cmx.pctCair + '% Cair' : 'Memuat'}
            </span>
          </div>
          <p class="text-[11px] mt-2.5" style="color: var(--text-muted)">
            ${cmx.loaded ? `Pending aktif: <b class="text-amber-600">${fmtRpExec(cmx.pending)}</b> • CRR: <b>${cmx.crr}%</b>` : 'Menghubungkan rekap Casemix...'}
          </p>
        </div>

        <!-- KPI 3: Fasilitas & Kebersihan (MFK) -->
        <div onclick="selectSection('mfk-workspace')" class="glass-card p-5 cursor-pointer flex flex-col justify-between">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider" style="color: var(--text-muted)">Fasilitas (MFK) & Jumsih</span>
            <span class="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <i data-lucide="wrench" class="w-4 h-4"></i>
            </span>
          </div>
          <div class="mt-3 flex items-baseline gap-2.5">
            <span class="text-3xl font-extrabold tracking-tight" style="color: var(--text-primary)">${mfk.pendingList.length}</span>
            <span class="text-xs font-bold px-2 py-0.5 rounded-full ${mfk.pendingList.length > 0 ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-teal-50 text-teal-700 border border-teal-200'}">
              Tiket Menunggu
            </span>
          </div>
          <p class="text-[11px] mt-2.5" style="color: var(--text-muted)">
            SLA MFK: <b>${pctMfkDone}%</b> (${mfk.doneCount}/${mfk.total}) • Jumsih: <b>${jms.loaded ? jms.avgSkor + '%' : '...'}</b>
          </p>
        </div>

        <!-- KPI 4: Mutu, PPI & Risiko RS -->
        <div onclick="goToIpcnDashboardDirect()" class="glass-card p-5 cursor-pointer flex flex-col justify-between">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider" style="color: var(--text-muted)">Kepatuhan IPCN & Risiko</span>
            <span class="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <i data-lucide="shield-check" class="w-4 h-4"></i>
            </span>
          </div>
          <div class="mt-3 flex items-baseline gap-2.5">
            <span class="text-3xl font-extrabold tracking-tight text-teal-700">${mtu.ipcnLoaded ? mtu.ipcnAvg + '%' : '...'}</span>
            <span class="text-xs font-bold px-2 py-0.5 rounded-full ${totalHighRisk > 0 ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-slate-100 text-slate-700'}">
              ${totalHighRisk} Risiko Tinggi
            </span>
          </div>
          <p class="text-[11px] mt-2.5" style="color: var(--text-muted)">
            IPCN: <b>${mtu.ipcnCount} audit</b> (${mtu.ipcnPatuh} baik, ${mtu.ipcnBina} bina) • HR: <b>${sdm.hrPending} pending</b>
          </p>
        </div>
      </div>

      <!-- ===================================================================== -->
      <!-- BARIS 2: RINCIAN BED PER KELAS (RANAP) & KEUANGAN KLAIM BPJS (CASEMIX) -->
      <!-- ===================================================================== -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        <!-- Kiri: Ketersediaan Tempat Tidur per Kelas & Ruang Penuh -->
        <div class="glass-card no-lift p-6 lg:col-span-6 flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2 pb-3.5 card-divider">
              <div>
                <h3 class="text-base font-extrabold" style="color: var(--text-primary)">Rincian Tempat Tidur Rawat Inap</h3>
                <p class="text-xs mt-0.5" style="color: var(--text-muted)">Update sensus: <b>${rnp.updatedAt} WIB</b></p>
              </div>
              <button onclick="openRanapWorkspace()" class="text-xs font-bold text-cyan-700 hover:underline">Detail Kamar →</button>
            </div>

            <div class="mt-3.5 space-y-2.5">
              ${rnp.loaded && rnp.groups.length > 0 ? rnp.groups.map(g => {
                const occPct = g.bed > 0 ? Math.min(100, Math.round((g.terisi / g.bed) * 100)) : 0;
                const barCls = occPct >= 90 ? 'bg-rose-600' : occPct >= 70 ? 'bg-amber-500' : 'bg-cyan-600';
                return `
                  <div class="p-3 rounded-2xl border border-slate-200/70 bg-slate-500/5">
                    <div class="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span style="color: var(--text-primary)">${g.name}</span>
                      <span style="color: var(--text-secondary)">
                        Terisi <b>${g.terisi}/${g.bed}</b> • <span class="${g.sisa <= 0 ? 'text-rose-600' : 'text-emerald-600'} font-extrabold">${g.sisa <= 0 ? 'Penuh' : '+' + g.sisa + ' Kosong'}</span>
                      </span>
                    </div>
                    <div class="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                      <div class="h-full ${barCls} rounded-full" style="width: ${occPct}%"></div>
                    </div>
                  </div>
                `;
              }).join('') : `
                <div class="py-8 text-center text-xs" style="color: var(--text-muted)">Memuat rincian bed per kelas perawatan...</div>
              `}
            </div>
          </div>

          <div class="pt-3 mt-4 card-divider flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span style="color: var(--text-muted)">
              ${rnp.fullRooms.length > 0
                ? `Ruang penuh (${rnp.fullRooms.length}): <b class="text-rose-600">${rnp.fullRooms.slice(0, 4).map(r => r.nama).join(', ')}${rnp.fullRooms.length > 4 ? '...' : ''}</b>`
                : 'Semua ruang perawatan masih memiliki bed tersedia.'}
            </span>
          </div>
        </div>

        <!-- Kanan: Ringkasan Keuangan Casemix BPJS (RJ vs RI & Tarif RS) -->
        <div class="glass-card no-lift p-6 lg:col-span-6 flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2 pb-3.5 card-divider">
              <div>
                <h3 class="text-base font-extrabold" style="color: var(--text-primary)">Ringkasan Klaim & Pendapatan JKN</h3>
                <p class="text-xs mt-0.5" style="color: var(--text-muted)">Akumulasi Tahun <b>${cmx.year}</b> (Terakhir terisi: <b>${cmx.focusBulan}</b>)</p>
              </div>
              <button onclick="openCasemixWorkspace()" class="text-xs font-bold text-emerald-700 hover:underline">Buka Casemix →</button>
            </div>

            <div class="mt-3.5 grid grid-cols-2 gap-3">
              <div class="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/20">
                <div class="text-[11px] font-bold text-sky-700">CAIR RAWAT JALAN</div>
                <div class="text-lg font-extrabold text-emerald-600 mt-0.5">${cmx.loaded ? fmtRpExec(cmx.rjCair) : '...'}</div>
                <div class="text-[11px] mt-1" style="color: var(--text-muted)">Pending RJ: <b class="text-amber-600">${fmtRpExec(cmx.rjPending)}</b></div>
              </div>
              <div class="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                <div class="text-[11px] font-bold text-indigo-700">CAIR RAWAT INAP</div>
                <div class="text-lg font-extrabold text-emerald-600 mt-0.5">${cmx.loaded ? fmtRpExec(cmx.riCair) : '...'}</div>
                <div class="text-[11px] mt-1" style="color: var(--text-muted)">Pending RI: <b class="text-amber-600">${fmtRpExec(cmx.riPending)}</b></div>
              </div>
            </div>

            <div class="mt-3 p-3.5 rounded-2xl border border-slate-200/70 bg-slate-500/5 space-y-2 text-xs">
              <div class="flex justify-between">
                <span style="color: var(--text-secondary)">Total Billing Tarif RS (100%):</span>
                <span class="font-extrabold" style="color: var(--text-primary)">${cmx.loaded ? fmtRpExec(cmx.tarifRs) : '...'}</span>
              </div>
              <div class="flex justify-between">
                <span style="color: var(--text-secondary)">Total Pengajuan INA-CBGs:</span>
                <span class="font-bold text-sky-700">${cmx.loaded ? fmtRpExec(cmx.pengajuan) : '...'}</span>
              </div>
              <div class="flex justify-between">
                <span style="color: var(--text-secondary)">Tidak Layak / Selisih Verifikasi:</span>
                <span class="font-bold text-rose-600">${cmx.loaded ? fmtRpExec(cmx.tidakLayak) : '...'}</span>
              </div>
            </div>
          </div>

          <div class="pt-3 mt-4 card-divider flex items-center justify-between text-[11px]">
            <span style="color: var(--text-muted)">Cost Recovery Riil (Cair ÷ Tarif RS): <b class="text-indigo-600">${cmx.crr}%</b></span>
            <span class="font-bold text-emerald-700">Rasio Cair: ${cmx.pctCair}%</span>
          </div>
        </div>
      </div>

      <!-- ===================================================================== -->
      <!-- BARIS 3: TIKET MFK MENUNGGU RESPON & REKAP JUMAT BERSIH (TERTINGGI/TERENDAH) -->
      <!-- ===================================================================== -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        <!-- Kiri: Daftar Langsung Kerusakan Fasilitas yang Belum Ditangani -->
        <div class="glass-card no-lift p-6 lg:col-span-6 flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2 pb-3.5 card-divider">
              <div>
                <h3 class="text-base font-extrabold" style="color: var(--text-primary)">Antrean Kerusakan Fasilitas (MFK)</h3>
                <p class="text-xs mt-0.5" style="color: var(--text-muted)">Laporan unit berstatus <b>Menunggu Respon</b> Bagian Umum</p>
              </div>
              <span class="text-xs font-extrabold px-2.5 py-1 rounded-full ${mfk.pendingList.length > 0 ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-teal-50 text-teal-700'}">
                ${mfk.pendingList.length} Menunggu
              </span>
            </div>

            <div class="mt-3 divide-y divide-slate-200/60">
              ${mfk.pendingList.length > 0 ? mfk.pendingList.slice(0, 4).map(r => `
                <div onclick="selectSection('mfk-workspace')" class="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:opacity-80">
                  <div class="min-w-0">
                    <p class="text-xs font-bold truncate" style="color: var(--text-primary)">${r.keluhan || r.jenis_kerusakan || r.deskripsi || 'Laporan Kerusakan'}</p>
                    <p class="text-[11px] truncate" style="color: var(--text-muted)">Unit: <b>${r.unit || '-'}</b> • ${r.jenis_fasilitas || r.kategori || 'Umum'}</p>
                  </div>
                  <span class="text-[10.5px] font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 shrink-0">Respon →</span>
                </div>
              `).join('') : `
                <div class="py-8 text-center text-xs" style="color: var(--text-muted)">
                  Tidak ada laporan kerusakan yang menunggu respon.
                </div>
              `}
            </div>
          </div>

          <div class="pt-3 mt-4 card-divider flex items-center justify-between text-xs">
            <span style="color: var(--text-muted)">Selesai: <b>${mfk.doneCount}</b> • Proses: <b>${mfk.processCount}</b></span>
            <button onclick="selectSection('mfk-workspace')" class="font-bold text-teal-700 hover:underline">Buka Panel Bagian Umum →</button>
          </div>
        </div>

        <!-- Kanan: Rekap Jumat Bersih (Top Terbersih & Unit Perlu Perhatian) -->
        <div class="glass-card no-lift p-6 lg:col-span-6 flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2 pb-3.5 card-divider">
              <div>
                <h3 class="text-base font-extrabold" style="color: var(--text-primary)">Evaluasi Jumat Bersih Terbaru</h3>
                <p class="text-xs mt-0.5" style="color: var(--text-muted)">Supervisi tanggal: <b>${jms.latestDate}</b> (${jms.totalUnit} unit)</p>
              </div>
              <span class="text-xs font-extrabold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                Rata-rata ${jms.avgSkor}%
              </span>
            </div>

            <div class="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="p-3 rounded-2xl border border-emerald-200/80 bg-emerald-500/5 space-y-2">
                <div class="text-[11px] font-extrabold text-emerald-700 uppercase">🏆 Skor Tertinggi</div>
                ${jms.topUnits.length > 0 ? jms.topUnits.map((u, i) => `
                  <div class="flex items-center justify-between text-xs">
                    <span class="truncate font-semibold" style="color: var(--text-primary)">${i + 1}. ${u.unit}</span>
                    <span class="font-extrabold text-emerald-600 shrink-0">${u.skor}%</span>
                  </div>
                `).join('') : '<p class="text-[11px]" style="color: var(--text-muted)">Memuat...</p>'}
              </div>

              <div class="p-3 rounded-2xl border border-amber-200/80 bg-amber-500/5 space-y-2">
                <div class="text-[11px] font-extrabold text-amber-700 uppercase">⚠️ Perlu Perhatian / Temuan</div>
                ${jms.bottomUnits.length > 0 ? jms.bottomUnits.map((u, i) => `
                  <div class="flex items-center justify-between text-xs">
                    <span class="truncate font-semibold" style="color: var(--text-primary)">${u.unit}</span>
                    <span class="font-extrabold ${u.skor < 85 ? 'text-rose-600' : 'text-amber-600'} shrink-0">${u.skor}% ${u.tidak > 0 ? `(${u.tidak})` : ''}</span>
                  </div>
                `).join('') : '<p class="text-[11px]" style="color: var(--text-muted)">Memuat...</p>'}
              </div>
            </div>
          </div>

          <div class="pt-3 mt-4 card-divider flex items-center justify-between text-xs">
            <span style="color: var(--text-muted)">Standar PPI & MFK RS Cikarang Medika</span>
            <button onclick="openKebersihanWorkspace('riwayat')" class="font-bold text-teal-700 hover:underline">Lihat & Cetak Rekap A4 →</button>
          </div>
        </div>
      </div>

      <!-- ===================================================================== -->
      <!-- BARIS 4: NOTULENSI MORNING MEETING RINGKAS & RINGKASAN MUTU/RISIKO/SDM -->
      <!-- ===================================================================== -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        <!-- Kiri: Notulensi Morning Meeting (Tampilan Tab Poin Rapi, Tidak Meluber) -->
        <div class="glass-card no-lift p-6 lg:col-span-7 flex flex-col justify-between">
          <div>
            <div class="flex flex-wrap items-start justify-between gap-2 pb-3.5 card-divider">
              <div>
                <h3 class="text-base font-extrabold" style="color: var(--text-primary)">Ringkasan Notulensi Morning Meeting</h3>
                <p class="text-xs mt-0.5" style="color: var(--text-muted)">
                  ${ntl.latest ? `Rapat <b>${ntl.latest.tanggal}</b> • Pimpinan: <b>${ntl.latest.pemimpin}</b> • ${ntl.latest.pesertaCount} Hadir` : 'Memuat arsip rapat...'}
                </p>
              </div>
              ${bahasanList.length > 0 ? `
                <div class="flex items-center gap-1 flex-wrap">
                  ${bahasanList.map((_, idx) => `
                    <button onclick="execHubState.activeNotulenIdx=${idx}; renderDashboardUtama()"
                      class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${idx === activeIdx ? 'bg-slate-900 text-white' : 'sec-btn'}">
                      Poin ${idx + 1}
                    </button>
                  `).join('')}
                </div>
              ` : ''}
            </div>

            ${activeBahasan ? `
              <div class="mt-3.5 p-4 rounded-2xl border border-slate-200/80 bg-slate-500/5 space-y-2.5 text-xs">
                <div>
                  <span class="text-[10.5px] font-extrabold uppercase text-sky-700">Topik Bahasan #${activeIdx + 1}</span>
                  <p class="font-bold mt-0.5" style="color: var(--text-primary)">${activeBahasan.pembahasan || '-'}</p>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/60">
                  <div>
                    <span class="text-[10.5px] font-bold uppercase" style="color: var(--text-muted)">Tindak Lanjut:</span>
                    <p class="mt-0.5" style="color: var(--text-secondary)">${activeBahasan.tindakLanjut || '-'}</p>
                  </div>
                  <div>
                    <span class="text-[10.5px] font-bold uppercase text-teal-700">Verifikasi Unit:</span>
                    <p class="mt-0.5 font-semibold text-teal-700">${activeBahasan.verifikasi || '-'}</p>
                  </div>
                </div>
              </div>
            ` : `
              <div class="py-8 text-center text-xs" style="color: var(--text-muted)">
                ${ntl.loaded ? 'Belum ada catatan notulensi rapat.' : 'Memuat ringkasan notulensi...'}
              </div>
            `}
          </div>

          <div class="pt-3 mt-4 card-divider flex items-center justify-between text-xs">
            <span style="color: var(--text-muted)">Total ${bahasanList.length} poin pembahasan pada rapat terakhir</span>
            <button onclick="openNotulensiWorkspace()" class="font-bold text-teal-700 hover:underline">Buka Arsip & Cetak PDF →</button>
          </div>
        </div>

        <!-- Kanan: Ringkasan Mutu (IPCN), Risiko K3/Alkes & SDM -->
        <div class="glass-card no-lift p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div class="pb-3.5 card-divider">
              <h3 class="text-base font-extrabold" style="color: var(--text-primary)">Mutu (IPCN), Risiko & HRD</h3>
              <p class="text-xs mt-0.5" style="color: var(--text-muted)">Rekap langsung PPI, K3RS, IPSRS & Pengajuan SDM</p>
            </div>

            <div class="mt-3 space-y-2.5 text-xs">
              <div onclick="openIpcnWorkspace('dashboard')" class="p-3 rounded-xl border border-slate-200/70 bg-slate-500/5 flex items-center justify-between cursor-pointer hover:border-slate-400">
                <div>
                  <div class="font-bold" style="color: var(--text-primary)">Supervisi APD & IPCN</div>
                  <div class="text-[11px]" style="color: var(--text-muted)">Patuh &ge;85%: <b>${mtu.ipcnPatuh}</b> • Perlu Bina: <b class="text-amber-600">${mtu.ipcnBina}</b> (${mtu.ipcnCount} obs)</div>
                </div>
                <span class="font-extrabold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700">${mtu.ipcnLoaded ? mtu.ipcnAvg + '%' : '...'}</span>
              </div>

              <div onclick="openRiskRegisterWorkspace('dashboard')" class="p-3 rounded-xl border border-slate-200/70 bg-slate-500/5 flex items-center justify-between cursor-pointer hover:border-slate-400">
                <div>
                  <div class="font-bold" style="color: var(--text-primary)">Risk Register K3RS</div>
                  <div class="text-[11px]" style="color: var(--text-muted)">Tinggi: <b class="text-rose-600">${mtu.k3High}</b> • Sedang: ${mtu.k3Med} • Rendah: ${mtu.k3Low}</div>
                </div>
                <span class="font-extrabold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800">${mtu.riskK3Loaded ? mtu.k3Total + ' item' : '...'}</span>
              </div>

              <div onclick="openMedEquipRiskWorkspace('dashboard')" class="p-3 rounded-xl border border-slate-200/70 bg-slate-500/5 flex items-center justify-between cursor-pointer hover:border-slate-400">
                <div>
                  <div class="font-bold" style="color: var(--text-primary)">Risk Register Alat Medis</div>
                  <div class="text-[11px]" style="color: var(--text-muted)">Tinggi: <b class="text-rose-600">${mtu.medHigh}</b> • Sedang: ${mtu.medMed} • Rendah: ${mtu.medLow}</div>
                </div>
                <span class="font-extrabold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800">${mtu.riskMedLoaded ? mtu.medTotal + ' alat' : '...'}</span>
              </div>

              <div onclick="openHrWorkspace('hrd')" class="p-3 rounded-xl border border-slate-200/70 bg-slate-500/5 flex items-center justify-between cursor-pointer hover:border-slate-400">
                <div>
                  <div class="font-bold" style="color: var(--text-primary)">Pengajuan HR & Pelayanan Medis</div>
                  <div class="text-[11px]" style="color: var(--text-muted)">Cuti: ${sdm.hrCuti} • Telat: ${sdm.hrTelat} • Jadwal: ${sdm.hrJadwal} • Resign: ${sdm.hrResign}</div>
                </div>
                <span class="font-extrabold px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700">${sdm.hrLoaded ? `${sdm.hrPending} acc` : '...'}</span>
              </div>
            </div>
          </div>

          <button onclick="selectSection('all-apps')" class="ios-btn mt-4 w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-slate-800">
            <span>Buka Direktori 18 Aplikasi Portal</span>
            <i data-lucide="arrow-up-right" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    </div>
  `;

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function goToIpcnDashboardDirect() {
  // 1. Cek jika fungsi direct dashboard IPCN tersedia di global scope
  if (typeof openIpcnDashboard === 'function') {
    openIpcnDashboard();
    return;
  }
  if (typeof renderIpcnWorkspace === 'function') {
    if (typeof ipcnState !== 'undefined') ipcnState.tab = 'dashboard';
    renderIpcnWorkspace('dashboard');
    return;
  }

  // 2. Jika openIpcnWorkspace ada, panggil dulu
  if (typeof openIpcnWorkspace === 'function') {
    openIpcnWorkspace('dashboard');
  } else {
    selectSection('mutu');
  }

  // 3. Fallback otomatis: jika masih tertahan di daftar kartu Mutu,
  // langsung klik tombol hitam "Dashboard" milik kartu "Supervisi APD & IPCN Terpadu"
  setTimeout(() => {
    const cards = document.querySelectorAll('#workspace-container .glass-card, #content-grid .glass-card');
    for (const card of cards) {
      if ((card.textContent || '').includes('Supervisi APD & IPCN Terpadu')) {
        const btns = card.querySelectorAll('button, a');
        for (const btn of btns) {
          if ((btn.textContent || '').trim().includes('Dashboard')) {
            btn.click();
            return;
          }
        }
      }
    }
  }, 60);
}