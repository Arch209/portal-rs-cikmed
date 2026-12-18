/**
 * Upload & Parser Otomatis Laporan Casemix BPJS (RS Cikarang Medika)
 * Input: Rekap Klaim Rajal (.xlsx), Rekap Klaim Ranap (.xlsx), BAHV (.pdf)
 * Terhubung ke action 'saveCasemixBatch' di Code.gs Casemix
 */

window.casemixParsedBatch = null;

function renderCasemixUploadPanel(containerId = 'casemix-upload-root') {
  const el = document.getElementById(containerId);
  if (!el) return;

  const months = [
    'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
    'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'
  ];

  el.innerHTML = `
    <div class="glass-card no-lift rounded-3xl p-5 space-y-4">
      <div class="flex items-center justify-between gap-3 pb-3 card-divider">
        <div>
          <h3 class="text-base font-bold" style="color: var(--text-primary)">Upload Otomatis Laporan Casemix BPJS</h3>
          <p class="text-xs" style="color: var(--text-muted)">Upload Rekap Rajal (.xlsx), Rekap Ranap (.xlsx), dan BAHV (.pdf) — otomatis masuk ke matriks Google Sheets</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Tahun *</label>
          <input type="number" id="cm-year" value="2026" class="form-input w-full px-3.5 py-2 rounded-xl text-xs font-semibold">
        </div>
        <div>
          <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Bulan Pelayanan *</label>
          <select id="cm-bulan" class="form-input w-full px-3.5 py-2 rounded-xl text-xs font-semibold">
            ${months.map(m => `<option value="${m}">${m}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">Tahap Klaim *</label>
          <select id="cm-tahap" class="form-input w-full px-3.5 py-2 rounded-xl text-xs font-semibold">
            <option value="1">Tahap 1</option>
            <option value="2">Tahap 2</option>
            <option value="3">Tahap 3</option>
            <option value="4">Tahap 4</option>
            <option value="5">Tahap 5</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">1. Rekap Klaim Rajal (.xlsx) *</label>
          <input type="file" id="cm-file-rajal" accept=".xlsx,.xls,.csv" class="form-input w-full px-3 py-2 rounded-xl text-xs">
        </div>
        <div>
          <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">2. Rekap Klaim Ranap (.xlsx) *</label>
          <input type="file" id="cm-file-ranap" accept=".xlsx,.xls,.csv" class="form-input w-full px-3 py-2 rounded-xl text-xs">
        </div>
        <div>
          <label class="block text-xs font-bold mb-1" style="color: var(--text-primary)">3. Berkas BAHV (.pdf) *</label>
          <input type="file" id="cm-file-bahv" accept="application/pdf" class="form-input w-full px-3 py-2 rounded-xl text-xs">
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="handlePreviewCasemixFiles()" class="ios-btn px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer">
          Baca Berkas &amp; Preview
        </button>
      </div>

      <div id="cm-preview-container"></div>
    </div>
  `;
}

// 1. Parser Excel Rekap Klaim (menggunakan SheetJS yang sudah ada di index.html)
async function parseCasemixExcel(file) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  // Normalisasi teks header (hapus spasi berlebih & enter)
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

  let headerIdx = -1;
  let colTarifRs = -1;
  let colTotalTarif = -1;

  // 1. Cari baris header asli (yang punya 'total tarif' DAN 'tarif rs', atau minimal salah satunya)
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const r = rows[i].map(norm);
    const idxRs = r.findIndex(h => h === 'tarif rs' || h.includes('tarif_rs') || h.includes('tarif rs') || h.includes('tarif rumah sakit'));
    const idxTot = r.findIndex(h => h === 'total tarif' || h.includes('total_tarif') || h.includes('total tarif') || h.includes('tarif inacbg') || h.includes('tarif ina-cbg'));
    if (idxTot >= 0 && idxRs >= 0) {
      headerIdx = i;
      colTarifRs = idxRs;
      colTotalTarif = idxTot;
      break;
    }
    if (headerIdx === -1 && (idxTot >= 0 || idxRs >= 0)) {
      headerIdx = i;
      colTarifRs = idxRs;
      colTotalTarif = idxTot;
    }
  }

  // Fallback konversi angka yang aman untuk number Excel maupun string Rupiah ("1.250.000,00" atau "1250000")
  const toNum = (val) => {
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    let s = String(val || '').replace(/[^0-9.,-]/g, '').trim();
    if (!s) return 0;
    // Jika format Indonesia: 1.234.567,89 -> hapus titik, ganti koma ke titik
    if (s.includes(',') && s.includes('.')) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
        s = s.replace(/\./g, '').replace(',', '.');
      } else {
        s = s.replace(/,/g, '');
      }
    } else if (s.includes(',')) {
      s = s.replace(',', '.');
    } else if ((s.match(/\./g) || []).length > 1) {
      s = s.replace(/\./g, '');
    }
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  let jumlahPasien = 0;
  let sumTarifRs = 0;
  let sumPengajuan = 0;

  const startRow = headerIdx >= 0 ? headerIdx + 1 : 0;
  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i];
    const rowText = row.map(norm).join(' ');
    if (!rowText.trim()) continue;
    // Lewati baris total / jumlah di bagian bawah Excel
    if (/\b(total|jumlah|grand total)\b/.test(rowText) && i > startRow + 5) continue;

    const rsVal = colTarifRs >= 0 ? toNum(row[colTarifRs]) : 0;
    const totVal = colTotalTarif >= 0 ? toNum(row[colTotalTarif]) : 0;

    if (rsVal > 0 || totVal > 0) {
      jumlahPasien++;
      sumTarifRs += rsVal;
      sumPengajuan += totVal;
    }
  }

  return {
    pasienPengajuan: jumlahPasien,
    tarifRs: Math.round(sumTarifRs),
    pengajuan: Math.round(sumPengajuan)
  };
}

// 2. Parser PDF BAHV (menggunakan pdf.js yang sudah ada di index.html)
async function parseCasemixBahvPdf(file) {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  let fullText = '';

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    fullText += content.items.map(it => it.str).join(' ') + '\n';
  }

  // Bersihkan angka: handle format 1.234.567, 1,234,567, atau 0 / -
  const cleanInt = (s) => {
    const t = String(s || '').trim();
    if (!t || t === '-') return 0;
    return parseInt(t.replace(/[^\d]/g, ''), 10) || 0;
  };

  // Tangkap angka dengan titik/koma ribuan atau tanda '-'
  const numToken = '([\\d.,]+|-)';
  const extractRow = (label) => {
    const re = new RegExp(
      label + '\\s+' + numToken + '\\s+' + numToken + '\\s+' + numToken + '\\s+' + numToken,
      'i'
    );
    const m = fullText.match(re);
    if (!m) return { rjKasus: 0, rjBiaya: 0, riKasus: 0, riBiaya: 0 };
    return {
      rjKasus: cleanInt(m[1]),
      rjBiaya: cleanInt(m[2]),
      riKasus: cleanInt(m[3]),
      riBiaya: cleanInt(m[4])
    };
  };

  return {
    layak: extractRow('Layak'),
    pending: extractRow('Pending'),
    dispute: extractRow('Dispute'),
    tidakLayak: extractRow('Tidak\\s+Layak')
  };
}

async function handlePreviewCasemixFiles() {
  const fileRajal = document.getElementById('cm-file-rajal')?.files[0];
  const fileRanap = document.getElementById('cm-file-ranap')?.files[0];
  const fileBahv = document.getElementById('cm-file-bahv')?.files[0];
  const year = document.getElementById('cm-year')?.value || '2026';
  const bulan = document.getElementById('cm-bulan')?.value || 'JANUARI';
  const tahap = Number(document.getElementById('cm-tahap')?.value || 1);

  // Hanya BAHV yang wajib; Rajal & Ranap opsional (kalau kosong dianggap 0)
  if (!fileBahv) {
    alert('Berkas BAHV (.pdf) wajib dipilih.');
    return;
  }

  const previewEl = document.getElementById('cm-preview-container');
  previewEl.innerHTML = `<p class="text-xs font-semibold text-sky-600">Membaca berkas...</p>`;

  try {
    const emptyData = { pasienPengajuan: 0, tarifRs: 0, pengajuan: 0 };
    const [rj, ri, bahv] = await Promise.all([
      fileRajal ? parseCasemixExcel(fileRajal) : Promise.resolve(emptyData),
      fileRanap ? parseCasemixExcel(fileRanap) : Promise.resolve(emptyData),
      parseCasemixBahvPdf(fileBahv)
    ]);

    // Pengaman: jika pending dari PDF terindikasi angka jumlah kasus (< 1000) atau meleset jauh,
    // hitung otomatis dari Pengajuan - Disetujui - Tidak Layak
    const rjTdkLayak = bahv.tidakLayak.rjBiaya + bahv.dispute.rjBiaya;
    const riTdkLayak = bahv.tidakLayak.riBiaya + bahv.dispute.riBiaya;

    const rjExpectedPending = Math.max(0, rj.pengajuan - bahv.layak.rjBiaya - rjTdkLayak);
    const riExpectedPending = Math.max(0, ri.pengajuan - bahv.layak.riBiaya - riTdkLayak);

    const rjPendingFinal = (rjExpectedPending > 0 && bahv.pending.rjBiaya > 0 && bahv.pending.rjBiaya < 1000)
      ? rjExpectedPending
      : bahv.pending.rjBiaya;

    const riPendingFinal = (riExpectedPending > 0 && bahv.pending.riBiaya > 0 && bahv.pending.riBiaya < 1000)
      ? riExpectedPending
      : bahv.pending.riBiaya;

    const batch = {
      action: 'saveCasemixBatch',
      year,
      bulan,
      tahap,
      rj: {
        pasienPengajuan: rj.pasienPengajuan,
        pasienDisetujui: bahv.layak.rjKasus,
        pengajuan: rj.pengajuan,
        tarifRs: rj.tarifRs,
        disetujui: bahv.layak.rjBiaya,
        pending: rjPendingFinal,
        tidakLayak: rjTdkLayak
      },
      ri: {
        pasienPengajuan: ri.pasienPengajuan,
        pasienDisetujui: bahv.layak.riKasus,
        pengajuan: ri.pengajuan,
        tarifRs: ri.tarifRs,
        disetujui: bahv.layak.riBiaya,
        pending: riPendingFinal,
        tidakLayak: riTdkLayak
      }
    };

    window.casemixParsedBatch = batch;
    const rp = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');

    previewEl.innerHTML = `
      <div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table class="w-full text-xs border-collapse">
          <thead>
            <tr class="bg-slate-100 text-slate-700">
              <th class="p-2.5 border text-left">Jenis Rawat</th>
              <th class="p-2.5 border text-right">Pasien Ajuan (C)</th>
              <th class="p-2.5 border text-right">Pasien Setuju</th>
              <th class="p-2.5 border text-right">Pengajuan (INA-CBG)</th>
              <th class="p-2.5 border text-right">Tarif RS</th>
              <th class="p-2.5 border text-right">Disetujui</th>
              <th class="p-2.5 border text-right">Pending</th>
              <th class="p-2.5 border text-right">Tidak Layak</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="p-2.5 border font-bold">RAWAT JALAN ${!fileRajal ? '<span class="text-[10px] font-normal text-slate-400">(tanpa file)</span>' : ''}</td>
              <td class="p-2.5 border text-right">${batch.rj.pasienPengajuan}</td>
              <td class="p-2.5 border text-right">${batch.rj.pasienDisetujui}</td>
              <td class="p-2.5 border text-right">${rp(batch.rj.pengajuan)}</td>
              <td class="p-2.5 border text-right">${rp(batch.rj.tarifRs)}</td>
              <td class="p-2.5 border text-right">${rp(batch.rj.disetujui)}</td>
              <td class="p-2.5 border text-right">${rp(batch.rj.pending)}</td>
              <td class="p-2.5 border text-right">${rp(batch.rj.tidakLayak)}</td>
            </tr>
            <tr>
              <td class="p-2.5 border font-bold">RAWAT INAP ${!fileRanap ? '<span class="text-[10px] font-normal text-slate-400">(tanpa file)</span>' : ''}</td>
              <td class="p-2.5 border text-right">${batch.ri.pasienPengajuan}</td>
              <td class="p-2.5 border text-right">${batch.ri.pasienDisetujui}</td>
              <td class="p-2.5 border text-right">${rp(batch.ri.pengajuan)}</td>
              <td class="p-2.5 border text-right">${rp(batch.ri.tarifRs)}</td>
              <td class="p-2.5 border text-right">${rp(batch.ri.disetujui)}</td>
              <td class="p-2.5 border text-right">${rp(batch.ri.pending)}</td>
              <td class="p-2.5 border text-right">${rp(batch.ri.tidakLayak)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="mt-3 flex justify-end">
        <button type="button" id="btn-save-cm-batch" onclick="saveCasemixBatchToSheet()" class="ios-btn px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
          Simpan ${batch.bulan} ${batch.year} (Tahap ${batch.tahap}) ke Spreadsheet
        </button>
      </div>
    `;
  } catch (err) {
    previewEl.innerHTML = `<p class="text-xs font-bold text-rose-600">Gagal membaca file: ${err.message}</p>`;
  }
}

async function saveCasemixBatchToSheet() {
  const batch = window.casemixParsedBatch;
  if (!batch) return;

  const apiUrl = (typeof CASEMIX_API_URL !== 'undefined' && CASEMIX_API_URL) ? CASEMIX_API_URL : '';
  if (!apiUrl) {
    alert('CASEMIX_API_URL belum didefinisikan di assets/js/config.js.');
    return;
  }

  const btn = document.getElementById('btn-save-cm-batch');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Menyimpan ke Google Sheets...';
  }

  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      body: JSON.stringify(batch)
    });
    const json = await res.json();
    if (!json || json.success === false) {
      throw new Error(json?.error || 'Gagal menyimpan data ke Spreadsheet.');
    }

    if (typeof showToast === 'function') {
      showToast(json.message, 'teal');
    } else {
      alert(json.message);
    }
  } catch (err) {
    alert('Gagal menyimpan: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = `Simpan ${batch.bulan} ${batch.year} (Tahap ${batch.tahap}) ke Spreadsheet`;
    }
  }
}