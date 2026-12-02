let kebersihanState = {
  subTab: 'form',
  records: [],
  selectedUnit: 'IGD',
  petugas: 'Tim Manajemen & Bagian Umum',
  answers: {},
  filterUnit: 'ALL',
  filterTanggal: 'ALL'
};

function initDefaultKebersihanAnswers() {
  KEBERSIHAN_TEMPLATE.forEach(g => {
    g.items.forEach(item => {
      const key = `${g.area}||${item}`;
      if (!kebersihanState.answers[key]) {
        kebersihanState.answers[key] = { nilai: '1', ket: '' };
      }
    });
  });
}

async function fetchKebersihanRecords() {
  if (!KEBERSIHAN_API_URL || KEBERSIHAN_API_URL.includes('TEMPEL_URL')) return;
  try {
    const res = await fetch(KEBERSIHAN_API_URL);
    const data = await res.json();
    if (data.success) {
      kebersihanState.records = data.records || [];
      if (currentSection === 'kebersihan-workspace' && kebersihanState.subTab === 'riwayat') {
        renderKebersihanWorkspace();
      }
    }
  } catch (err) {
    console.error('Gagal memuat riwayat kebersihan:', err);
  }
}

function openKebersihanWorkspace(tab = 'form') {
  initDefaultKebersihanAnswers();
  kebersihanState.subTab = tab;
  selectSection('kebersihan-workspace');
  fetchKebersihanRecords();
}

function setKebersihanNilai(key, val) {
  if (!kebersihanState.answers[key]) kebersihanState.answers[key] = { nilai: val, ket: '' };
  kebersihanState.answers[key].nilai = val;
  renderKebersihanWorkspace();
}

function setKebersihanKet(key, text) {
  if (!kebersihanState.answers[key]) kebersihanState.answers[key] = { nilai: '1', ket: text };
  kebersihanState.answers[key].ket = text;
}

function getKebersihanLiveScore() {
  let ya = 0, tidak = 0, na = 0;
  Object.values(kebersihanState.answers).forEach(a => {
    if (a.nilai === '1') ya++;
    else if (a.nilai === '0') tidak++;
    else na++;
  });
  const pembagi = ya + tidak;
  const skor = pembagi > 0 ? Math.round((ya / pembagi) * 100) : 100;
  return { ya, tidak, na, skor };
}

function renderKebersihanWorkspace() {
  initDefaultKebersihanAnswers();
  const score = getKebersihanLiveScore();
  const nowStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) +
                 ' • ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

  const navHtml = `<div class="flex flex-wrap items-center justify-between gap-3 mb-6"><div class="flex flex-wrap items-center gap-2"><button onclick="selectSection('fasilitas')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5"><i data-lucide="arrow-left" class="w-3.5 h-3.5"></i><span>Kembali</span></button><button onclick="kebersihanState.subTab='form'; renderKebersihanWorkspace()" class="ios-btn px-4 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 ${kebersihanState.subTab === 'form' ? 'bg-teal-600 text-white shadow-md' : 'sec-btn'}"><i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i><span>Form Ceklis Jumat Keliling</span></button><button onclick="kebersihanState.subTab='riwayat'; fetchKebersihanRecords(); renderKebersihanWorkspace()" class="ios-btn px-4 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 ${kebersihanState.subTab === 'riwayat' ? 'bg-slate-900 text-white shadow-md' : 'sec-btn'}"><i data-lucide="printer" class="w-3.5 h-3.5"></i><span>Riwayat & Cetak Laporan (${kebersihanState.records.length})</span></button></div><button onclick="printCurrentChecklistDraft()" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5"><i data-lucide="printer" class="w-3.5 h-3.5 text-teal-600"></i><span>Print Form Saat Ini</span></button></div>`;

  let bodyHtml = '';

  if (kebersihanState.subTab === 'form') {
    const tableRowsHtml = KEBERSIHAN_TEMPLATE.map((group, gIndex) => {
      return group.items.map((indikator, idx) => {
        const key = `${group.area}||${indikator}`;
        const current = kebersihanState.answers[key] || { nilai: '1', ket: '' };
        const rowClasses = [
          current.nilai === '0' ? 'bg-rose-500/10' : '',
          (idx === 0 && gIndex > 0) ? 'group-start' : ''
        ].filter(Boolean).join(' ');

        return `<tr class="${rowClasses}">
          ${idx === 0 ? `<td rowspan="${group.items.length}" class="p-3 font-bold text-xs align-middle bg-slate-500/5" style="color: var(--text-primary)">${group.area}</td>` : ''}
          <td class="p-2.5 text-xs" style="color: var(--text-primary)">${indikator}</td>
          <td class="p-2 text-center"><button type="button" onclick="setKebersihanNilai('${key}', '1')" class="w-9 h-7 rounded-lg text-xs font-bold transition ${current.nilai === '1' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-500/10 text-slate-400 hover:bg-emerald-500/20'}">1</button></td>
          <td class="p-2 text-center"><button type="button" onclick="setKebersihanNilai('${key}', '0')" class="w-9 h-7 rounded-lg text-xs font-bold transition ${current.nilai === '0' ? 'bg-rose-600 text-white shadow-sm' : 'bg-slate-500/10 text-slate-400 hover:bg-rose-500/20'}">0</button></td>
          <td class="p-2 text-center"><button type="button" onclick="setKebersihanNilai('${key}', 'NA')" class="w-10 h-7 rounded-lg text-[11px] font-bold transition ${current.nilai === 'NA' ? 'bg-slate-700 text-white shadow-sm' : 'bg-slate-500/10 text-slate-400 hover:bg-slate-500/20'}">N/A</button></td>
          <td class="p-2"><input type="text" value="${current.ket.replace(/"/g, '&quot;')}" oninput="setKebersihanKet('${key}', this.value)" placeholder="${current.nilai === '0' ? 'Wajib isi temuan/tindak lanjut...' : 'Catatan opsional...'}" class="form-input w-full px-2.5 py-1.5 rounded-xl text-xs" /></td>
        </tr>`;
      }).join('');
    }).join('');

    bodyHtml = `<div class="glass-card no-lift rounded-3xl p-6"><div class="grid grid-cols-1 md:grid-cols-3 gap-4 pb-5 mb-5 card-divider"><div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Nama Unit / Ruangan *</label><select onchange="kebersihanState.selectedUnit=this.value; renderKebersihanWorkspace()" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-sm font-bold">${UNIT_LIST.map(u => `<option value="${u}" ${kebersihanState.selectedUnit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div><div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tanggal & Waktu Penilaian</label><input type="text" id="kebersihan-waktu" value="${nowStr}" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-xs font-semibold" /></div><div><label class="block text-xs font-bold mb-1.5" style="color: var(--text-primary)">Tim Supervisi (Manajemen & Umum)</label><input type="text" oninput="kebersihanState.petugas=this.value" value="${kebersihanState.petugas}" class="form-input w-full px-3.5 py-2.5 rounded-2xl text-xs font-semibold" /></div></div><div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-teal-500/10 border border-teal-500/25 mb-5 text-xs"><div class="space-y-0.5" style="color: var(--text-secondary)"><p class="font-bold" style="color: var(--text-primary)">Keterangan Skor Standar PPI & MFK:</p><p><b>YA (1)</b>: Bersih, kering bebas debu/noda • <b>TIDAK (0)</b>: Kotor, berdebu, basah/licin, berbau, rusak • <b>N/A</b>: Tidak berlaku di unit ini</p></div><div class="flex items-center gap-3 shrink-0"><span class="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-700 font-bold">YA: ${score.ya}</span><span class="px-2.5 py-1 rounded-xl bg-rose-500/20 text-rose-700 font-bold">TIDAK: ${score.tidak}</span><span class="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-sm">Skor: ${score.skor}%</span></div></div><div class="overflow-x-auto rounded-2xl border" style="border-color: var(--table-border);"><table class="spreadsheet-table w-full border-collapse text-left"><thead><tr class="bg-slate-900 text-white text-[11px] uppercase tracking-wider"><th class="p-3 w-44">Area / Objek Penilaian</th><th class="p-3 w-64">Indikator Standar Kebersihan</th><th class="p-3 text-center w-16">YA (1)</th><th class="p-3 text-center w-20">TIDAK (0)</th><th class="p-3 text-center w-16">N/A</th><th class="p-3">Keterangan / Temuan</th></tr></thead><tbody>${tableRowsHtml}</tbody></table></div><div class="mt-6 flex flex-wrap items-center justify-between gap-3"><button type="button" onclick="kebersihanState.answers={}; initDefaultKebersihanAnswers(); renderKebersihanWorkspace()" class="ios-btn sec-btn px-4 py-2.5 rounded-2xl text-xs font-semibold">Reset Semua ke YA (1)</button><button type="button" id="btn-save-kebersihan" onclick="submitKebersihanChecklist()" class="ios-btn px-6 py-3 rounded-2xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 shadow-lg shadow-teal-600/25 flex items-center gap-2"><i data-lucide="save" class="w-4 h-4"></i><span>Simpan Hasil Supervisi Jumat (${kebersihanState.selectedUnit})</span></button></div></div>`;
  }

  if (kebersihanState.subTab === 'riwayat') {
    const getDateOnly = (str) => (str || '').split('•')[0].trim();
    const uniqueDates = [...new Set(kebersihanState.records.map(r => getDateOnly(r.tanggalWaktu)).filter(Boolean))];

    if (kebersihanState.filterTanggal === 'ALL' && uniqueDates.length > 0) {
      kebersihanState.filterTanggal = uniqueDates[0];
    }

    const filtered = kebersihanState.records.filter(r => {
      const matchUnit = kebersihanState.filterUnit === 'ALL' || r.unit.toLowerCase() === kebersihanState.filterUnit.toLowerCase();
      const matchDate = kebersihanState.filterTanggal === 'ALL' || getDateOnly(r.tanggalWaktu) === kebersihanState.filterTanggal;
      return matchUnit && matchDate;
    });

    const dateOptions = [
      `<option value="ALL" ${kebersihanState.filterTanggal === 'ALL' ? 'selected' : ''}>Semua Tanggal Keliling (${kebersihanState.records.length} data)</option>`,
      ...uniqueDates.map(d => {
        const countOnDate = kebersihanState.records.filter(r => getDateOnly(r.tanggalWaktu) === d).length;
        return `<option value="${d}" ${kebersihanState.filterTanggal === d ? 'selected' : ''}>Jumat: ${d} (${countOnDate} unit)</option>`;
      })
    ].join('');

    bodyHtml = `<div class="glass-card no-lift rounded-2xl p-4 mb-5 flex flex-wrap items-center justify-between gap-3"><div class="flex flex-wrap items-center gap-2"><select onchange="kebersihanState.filterTanggal=this.value; renderKebersihanWorkspace()" class="form-input px-3.5 py-2 rounded-xl text-xs font-bold">${dateOptions}</select><select onchange="kebersihanState.filterUnit=this.value; renderKebersihanWorkspace()" class="form-input px-3.5 py-2 rounded-xl text-xs font-bold"><option value="ALL">Semua Unit / Ruangan</option>${UNIT_LIST.map(u => `<option value="${u}" ${kebersihanState.filterUnit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div><div class="flex flex-wrap items-center gap-2"><button onclick="fetchKebersihanRecords()" class="ios-btn sec-btn px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"><i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i><span>Refresh</span></button><button onclick="printRekapSemuaUnit(false)" class="ios-btn px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 shadow-md shadow-teal-600/20 flex items-center gap-1.5"><i data-lucide="file-spreadsheet" class="w-3.5 h-3.5"></i><span>Cetak Rekap Semua Unit (${filtered.length})</span></button><button onclick="printRekapSemuaUnit(true)" class="ios-btn px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-md flex items-center gap-1.5"><i data-lucide="printer" class="w-3.5 h-3.5 text-teal-400"></i><span>Cetak Rekap + Rincian Ceklis</span></button></div></div><div class="grid grid-cols-1 md:grid-cols-2 gap-4">${filtered.length === 0 ? `<div class="md:col-span-2 glass-card no-lift rounded-3xl p-10 text-center"><p class="text-sm font-bold" style="color: var(--text-primary)">Belum ada riwayat supervisi kebersihan tersimpan</p><p class="text-xs mt-1" style="color: var(--text-muted)">Silakan isi ceklis pada tab Form Ceklis Jumat Keliling.</p></div>` : filtered.map((rec, idx) => {
      const badgeColor = rec.skor >= 90 ? 'bg-emerald-500/15 text-emerald-600' : rec.skor >= 75 ? 'bg-amber-500/15 text-amber-600' : 'bg-rose-500/15 text-rose-600';
      return `<div class="glass-card no-lift rounded-3xl p-5 flex flex-col justify-between"><div><div class="flex items-center justify-between gap-2"><span class="text-xs font-bold px-2.5 py-1 rounded-xl bg-teal-500/15 text-teal-600">${rec.unit}</span><span class="text-xs font-bold px-3 py-1 rounded-full ${badgeColor}">Skor Kepatuhan: ${rec.skor}%</span></div><p class="text-xs font-semibold mt-2.5" style="color: var(--text-primary)">${rec.tanggalWaktu}</p><p class="text-[11px] mt-0.5" style="color: var(--text-muted)">Petugas: ${rec.petugas}</p><div class="mt-3 flex items-center gap-3 text-[11px] font-bold"><span class="text-emerald-600">YA: ${rec.totalYa}</span><span class="text-rose-600">TIDAK: ${rec.totalTidak}</span><span class="text-slate-500">N/A: ${rec.totalNa}</span></div></div><div class="mt-4 pt-3.5 card-divider flex items-center justify-end gap-2"><button onclick="printSavedKebersihanRecord(${idx})" class="ios-btn sec-btn w-full py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2"><i data-lucide="printer" class="w-3.5 h-3.5 text-teal-600"></i><span>Cetak Lembar Unit Ini Saja</span></button></div></div>`;
    }).join('')}</div>`;
  }

  workspaceEl.innerHTML = navHtml + bodyHtml;
  lucide.createIcons();
}

async function submitKebersihanChecklist() {
  const btn = document.getElementById('btn-save-kebersihan');
  btn.disabled = true;
  btn.innerHTML = '<span>Menyimpan ke Spreadsheet...</span>';

  const results = [];
  KEBERSIHAN_TEMPLATE.forEach(group => {
    group.items.forEach(indikator => {
      const key = `${group.area}||${indikator}`;
      const ans = kebersihanState.answers[key] || { nilai: '1', ket: '' };
      results.push({
        area: group.area,
        indikator: indikator,
        nilai: ans.nilai,
        keterangan: ans.ket
      });
    });
  });

  const payload = {
    unit: kebersihanState.selectedUnit,
    tanggalWaktu: document.getElementById('kebersihan-waktu').value,
    petugas: kebersihanState.petugas,
    results: results
  };

  try {
    const res = await fetch(KEBERSIHAN_API_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      playSoftChime();
      showToast(data.message, 'teal');
      kebersihanState.subTab = 'riwayat';
      await fetchKebersihanRecords();
      renderKebersihanWorkspace();
    } else {
      alert('Gagal menyimpan: ' + (data.error || 'Terjadi kesalahan'));
    }
  } catch (err) {
    alert('Koneksi gagal: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<span>Simpan Hasil Supervisi Jumat</span>';
    }
  }
}

function printCurrentChecklistDraft() {
  const results = [];
  KEBERSIHAN_TEMPLATE.forEach(g => {
    g.items.forEach(ind => {
      const ans = kebersihanState.answers[`${g.area}||${ind}`] || { nilai: '1', ket: '' };
      results.push({ area: g.area, indikator: ind, nilai: ans.nilai, keterangan: ans.ket });
    });
  });
  const sc = getKebersihanLiveScore();
  openPrintWindow({
    unit: kebersihanState.selectedUnit,
    tanggalWaktu: document.getElementById('kebersihan-waktu')?.value || new Date().toLocaleDateString('id-ID'),
    petugas: kebersihanState.petugas,
    totalYa: sc.ya,
    totalTidak: sc.tidak,
    totalNa: sc.na,
    skor: sc.skor,
    items: results
  });
}

function printSavedKebersihanRecord(idx) {
  const getDateOnly = (str) => (str || '').split('•')[0].trim();
  const filtered = kebersihanState.records.filter(r => {
    const matchUnit = kebersihanState.filterUnit === 'ALL' || r.unit.toLowerCase() === kebersihanState.filterUnit.toLowerCase();
    const matchDate = kebersihanState.filterTanggal === 'ALL' || getDateOnly(r.tanggalWaktu) === kebersihanState.filterTanggal;
    return matchUnit && matchDate;
  });
  const rec = filtered[idx];
  if (rec) openPrintWindow(rec);
}

function printRekapSemuaUnit(includeDetailPerUnit = false) {
  const getDateOnly = (str) => (str || '').split('•')[0].trim();
  const filtered = kebersihanState.records.filter(r => {
    const matchUnit = kebersihanState.filterUnit === 'ALL' || r.unit.toLowerCase() === kebersihanState.filterUnit.toLowerCase();
    const matchDate = kebersihanState.filterTanggal === 'ALL' || getDateOnly(r.tanggalWaktu) === kebersihanState.filterTanggal;
    return matchUnit && matchDate;
  });

  if (filtered.length === 0) {
    alert('Tidak ada data supervisi pada filter tanggal/unit yang dipilih.');
    return;
  }

  const tanggalJudul = kebersihanState.filterTanggal !== 'ALL'
    ? kebersihanState.filterTanggal
    : getDateOnly(filtered[0].tanggalWaktu);
  const petugasTim = filtered[0].petugas || 'Tim Manajemen & Bagian Umum';

  let sumYa = 0, sumTidak = 0, sumNa = 0, sumSkor = 0;

  const rekapRowsHtml = filtered.map((rec, i) => {
    sumYa += Number(rec.totalYa || 0);
    sumTidak += Number(rec.totalTidak || 0);
    sumNa += Number(rec.totalNa || 0);
    sumSkor += Number(rec.skor || 0);

    const catatanList = (rec.items || [])
      .filter(it => it.keterangan && it.keterangan.trim() !== '')
      .map(it => `• ${it.area} : ${it.indikator} : ${it.keterangan.trim()}`);

    const temuanHtml = catatanList.length > 0 ? catatanList.join('<br>') : '-';
    const predikat = rec.skor >= 90 ? 'Sangat Baik' : rec.skor >= 75 ? 'Cukup / Pembinaan' : 'Kurang (Tindak Lanjut)';
    const skorStyle = rec.skor < 80 ? 'background:#fee2e2; color:#b91c1c; font-weight:bold;' : 'font-weight:bold;';

    return `<tr><td style="text-align:center;">${i + 1}</td><td style="font-weight:bold;">${rec.unit}</td><td style="text-align:center;">${rec.totalYa}</td><td style="text-align:center; ${Number(rec.totalTidak) > 0 ? 'color:#b91c1c; font-weight:bold;' : ''}">${rec.totalTidak}</td><td style="text-align:center;">${rec.totalNa}</td><td style="text-align:center; ${skorStyle}">${rec.skor}%</td><td style="text-align:center;">${predikat}</td><td style="line-height:1.35;">${temuanHtml}</td></tr>`;
  }).join('');

  const avgSkor = Math.round(sumSkor / filtered.length);

  let detailSectionsHtml = '';
  if (includeDetailPerUnit) {
    detailSectionsHtml = filtered.map((rec, idx) => {
      const rowsHtml = KEBERSIHAN_TEMPLATE.map(group => {
        return group.items.map((indikator, gIdx) => {
          const found = (rec.items || []).find(i => i.area === group.area && i.indikator === indikator) || { nilai: '1', keterangan: '' };
          const yaMark = found.nilai === '1' ? '✓' : '';
          const tidakMark = found.nilai === '0' ? '✓' : '';
          const naMark = found.nilai === 'NA' ? '✓' : '';
          return `<tr>${gIdx === 0 ? `<td rowspan="${group.items.length}" style="font-weight:bold; vertical-align:middle;">${group.area}</td>` : ''}<td>${indikator}</td><td style="text-align:center; font-weight:bold;">${yaMark}</td><td style="text-align:center; font-weight:bold; ${tidakMark ? 'background:#fee2e2; color:#b91c1c;' : ''}">${tidakMark}</td><td style="text-align:center; font-weight:bold;">${naMark}</td><td>${found.keterangan || ''}</td></tr>`;
        }).join('');
      }).join('');

      return [
        '<div style="page-break-before: always; padding-top: 3cm;">',
        `<div class="judul-dok" style="margin-top:0;">LAMPIRAN ${idx + 1}: RINCIAN CEKLIS SUPERVISI UNIT — ${rec.unit.toUpperCase()}</div>`,
        '<table class="meta">',
        `<tr><td style="width:24%; font-weight:bold;">Nama Unit / Ruangan</td><td style="width:28%;">: <b>${rec.unit}</b></td><td style="width:18%; font-weight:bold;">Skor Kepatuhan</td><td>: <b>${rec.skor}%</b> (YA: ${rec.totalYa} | TIDAK: ${rec.totalTidak} | N/A: ${rec.totalNa})</td></tr>`,
        `<tr><td style="font-weight:bold;">Waktu Penilaian</td><td>: ${rec.tanggalWaktu}</td><td style="font-weight:bold;">Tim Supervisi</td><td>: ${rec.petugas}</td></tr>`,
        '</table>',
        '<table class="ceklis"><thead><tr>',
        '<th style="width:22%;">AREA / OBJEK PENILAIAN</th>',
        '<th style="width:30%;">INDIKATOR STANDAR KEBERSIHAN</th>',
        '<th style="width:7%;">YA (1)</th>',
        '<th style="width:9%;">TIDAK (0)</th>',
        '<th style="width:6%;">N/A</th>',
        '<th style="width:26%;">KETERANGAN</th>',
        '</tr></thead><tbody>',
        rowsHtml,
        '</tbody></table></div>'
      ].join('');
    }).join('');
  }

  const printHtml = [
    '<!DOCTYPE html><html><head>',
    `<title>Rekapitulasi Supervisi Kebersihan Semua Unit - ${tanggalJudul}</title>`,
    '<style>',
    '@page { size: A4 portrait; margin: 0; }',
    '* { box-sizing: border-box; }',
    'body { font-family: Arial, Helvetica, sans-serif; font-size: 8.5pt; color: #000; margin: 0; padding: 3cm 2.5cm 2.5cm 4cm; width: 100%; }',
    '.judul-dok { text-align: center; font-weight: bold; font-size: 10pt; text-decoration: underline; margin: 8px 0 10px; }',
    '.meta { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 8.2pt; }',
    '.meta td { padding: 2px 4px; vertical-align: top; }',
    'table.ceklis { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 8pt; }',
    'table.ceklis th, table.ceklis td { border: 1px solid #000; padding: 4px 5px; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; }',
    'table.ceklis th { background: #e2e8f0; text-align: center; font-weight: bold; }',
    '.ttd { width: 100%; margin-top: 20px; text-align: center; font-size: 8.5pt; page-break-inside: avoid; }',
    '.ttd td { width: 50%; vertical-align: top; }',
    '</style></head><body>',
    getKopSuratHtml(),
    '<div class="judul-dok">LAPORAN REKAPITULASI SUPERVISI KEBERSIHAN &amp; LINGKUNGAN (JUMAT BERSIH)</div>',
    '<table class="meta">',
    `<tr><td style="width:155px; font-weight:bold;">Hari / Tanggal Supervisi</td><td>: <b>${tanggalJudul}</b></td></tr>`,
    `<tr><td style="font-weight:bold;">Jumlah Unit Diperiksa</td><td>: <b>${filtered.length} Unit / Ruangan</b></td></tr>`,
    `<tr><td style="font-weight:bold;">Tim Supervisi</td><td>: ${petugasTim}</td></tr>`,
    '<tr><td style="font-weight:bold;">Keterangan Penilaian</td><td>: YA (1) = Sesuai Standar PPI &amp; MFK • TIDAK (0) = Kotor / Berdebu / Basah / Rusak • N/A = Tidak Berlaku</td></tr>',
    '</table>',
    '<table class="ceklis"><thead><tr>',
    '<th style="width:4%;">NO</th>',
    '<th style="width:16%;">NAMA UNIT</th>',
    '<th style="width:6%;">YA (1)</th>',
    '<th style="width:7%;">TDK (0)</th>',
    '<th style="width:5%;">N/A</th>',
    '<th style="width:7%;">SKOR</th>',
    '<th style="width:14%;">PREDIKAT</th>',
    '<th style="width:41%;">TEMUAN / CATATAN TINDAK LANJUT</th>',
    '</tr></thead><tbody>',
    rekapRowsHtml,
    '<tr style="background:#f1f5f9; font-weight:bold;">',
    `<td colspan="2" style="text-align:center;">TOTAL / RATA-RATA (${filtered.length} UNIT)</td>`,
    `<td style="text-align:center;">${sumYa}</td>`,
    `<td style="text-align:center;">${sumTidak}</td>`,
    `<td style="text-align:center;">${sumNa}</td>`,
    `<td style="text-align:center;">${avgSkor}%</td>`,
    `<td style="text-align:center;">${avgSkor >= 90 ? 'Sangat Baik' : avgSkor >= 75 ? 'Cukup' : 'Perlu Perbaikan'}</td>`,
    '<td>Rekapitulasi keliling mingguan Manajemen &amp; Bagian Umum</td>',
    '</tr></tbody></table>',
    '<table class="ttd"><tr>',
    '<td>Mengetahui,<br><b>Kepala Bagian Umum / IPSRS</b><br><br><br><br>( ........................................ )</td>',
    `<td>Cikarang, ${tanggalJudul}<br><b>Tim Supervisi / Manajemen RS</b><br><br><br><br>( ........................................ )</td>`,
    '</tr></table>',
    detailSectionsHtml,
    '<' + '/body><' + '/html>'
  ].join('');

  const win = window.open('', '_blank');
  if (!win) {
    alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak laporan.');
    return;
  }
  win.document.open();
  win.document.write(printHtml);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

function openPrintWindow(rec) {
  const rowsHtml = KEBERSIHAN_TEMPLATE.map(group => {
    return group.items.map((indikator, idx) => {
      const found = (rec.items || []).find(i => i.area === group.area && i.indikator === indikator) || { nilai: '1', keterangan: '' };
      const yaMark = found.nilai === '1' ? '✓' : '';
      const tidakMark = found.nilai === '0' ? '✓' : '';
      const naMark = found.nilai === 'NA' ? '✓' : '';
      return `<tr>${idx === 0 ? `<td rowspan="${group.items.length}" style="font-weight:bold; vertical-align:middle;">${group.area}</td>` : ''}<td>${indikator}</td><td style="text-align:center; font-weight:bold;">${yaMark}</td><td style="text-align:center; font-weight:bold; ${tidakMark ? 'background:#fee2e2; color:#b91c1c;' : ''}">${tidakMark}</td><td style="text-align:center; font-weight:bold;">${naMark}</td><td>${found.keterangan || ''}</td></tr>`;
    }).join('');
  }).join('');

  const printHtml = [
    '<!DOCTYPE html><html><head>',
    `<title>Laporan Supervisi Kebersihan - ${rec.unit}</title>`,
    '<style>',
    '@page { size: A4 portrait; margin: 0; }',
    '* { box-sizing: border-box; }',
    'body { font-family: Arial, Helvetica, sans-serif; font-size: 8.5pt; color: #000; margin: 0; padding: 3cm 2.5cm 2.5cm 4cm; width: 100%; }',
    '.judul-dok { text-align: center; font-weight: bold; font-size: 10pt; text-decoration: underline; margin: 6px 0 8px; }',
    '.meta { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 8.2pt; }',
    '.meta td { padding: 2px 4px; vertical-align: top; }',
    'table.ceklis { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 8pt; }',
    'table.ceklis th, table.ceklis td { border: 1px solid #000; padding: 3.5px 5px; word-wrap: break-word; overflow-wrap: break-word; }',
    'table.ceklis th { background: #e2e8f0; text-align: center; font-weight: bold; }',
    '.ttd { width: 100%; margin-top: 18px; text-align: center; font-size: 8.5pt; page-break-inside: avoid; }',
    '.ttd td { width: 50%; vertical-align: top; }',
    '</style></head><body>',
    getKopSuratHtml(),
    '<div class="judul-dok">FORMULIR CEKLIS SUPERVISI KEBERSIHAN &amp; LINGKUNGAN UNIT (JUMAT BERSIH)</div>',
    '<table class="meta">',
    `<tr><td style="width:155px; font-weight:bold;">Nama Unit / Ruangan</td><td>: <b>${rec.unit}</b></td></tr>`,
    `<tr><td style="font-weight:bold;">Tanggal &amp; Waktu Penilaian</td><td>: ${rec.tanggalWaktu}</td></tr>`,
    `<tr><td style="font-weight:bold;">Tim Supervisi</td><td>: ${rec.petugas}</td></tr>`,
    '<tr><td style="font-weight:bold;">Keterangan Skor</td><td>: YA (1) : Bersih, Kering bebas debu/noda, sesuai Standar PPI || Tidak (0) : Kotor, berdebu, basah/licin, berbau, rusak || N/A : Tidak berlaku di unit ini</td></tr>',
    '</table>',
    '<table class="ceklis"><thead><tr>',
    '<th style="width:22%;">AREA / OBJEK PENILAIAN</th>',
    '<th style="width:30%;">INDIKATOR STANDAR KEBERSIHAN</th>',
    '<th style="width:7%;">YA (1)</th>',
    '<th style="width:9%;">TIDAK (0)</th>',
    '<th style="width:6%;">N/A</th>',
    '<th style="width:26%;">KETERANGAN</th>',
    '</tr></thead><tbody>',
    rowsHtml,
    '<tr style="background:#f1f5f9; font-weight:bold;">',
    '<td colspan="2">TOTAL SKOR &amp; KEPATUHAN KEBERSIHAN</td>',
    `<td style="text-align:center;">${rec.totalYa}</td>`,
    `<td style="text-align:center;">${rec.totalTidak}</td>`,
    `<td style="text-align:center;">${rec.totalNa}</td>`,
    `<td>Skor Kepatuhan: ${rec.skor}%</td>`,
    '</tr></tbody></table>',
    '<table class="ttd"><tr>',
    '<td>Mengetahui,<br><b>Kepala Bagian Umum / IPSRS</b><br><br><br><br>( ........................................ )</td>',
    '<td>Cikarang, .................................<br><b>Tim Supervisi / Manajemen</b><br><br><br><br>( ........................................ )</td>',
    '</tr></table>',
    '<' + '/body><' + '/html>'
  ].join('');

  const win = window.open('', '_blank');
  if (!win) {
    alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak laporan.');
    return;
  }
  win.document.open();
  win.document.write(printHtml);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}