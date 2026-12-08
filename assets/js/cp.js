// ============================================================================
// MODUL AUDIT KEPATUHAN CLINICAL PATHWAY (CP) — DASHBOARD, ARSIP DRIVE & PDF
// ============================================================================

const CP_TARGET_PCT = 60;

const cpState = {
  activeTab: 'dashboard', // 'dashboard' | 'audit'
  sheetUrl: typeof CP_SPREADSHEET_URL !== 'undefined' ? CP_SPREADSHEET_URL : '',
  apiUrl: typeof CP_API_URL !== 'undefined' ? CP_API_URL : '',
  penunjangMasterUrl: typeof CP_PENUNJANG_MASTER_URL !== 'undefined' ? CP_PENUNJANG_MASTER_URL : '',
  cpStandards: [],
  masterPenunjang: {
    lab: [],       // { code, golongan, name, norm }
    radiologi: []  // { kategori, code, name, norm }
  },
  uploadedFiles: [],       // Menyimpan File object asli untuk di-upload saat klik Simpan
  auditResults: [],
  viewingProject: null,    // Jika sedang membuka project tersimpan dari Dashboard
  savedProjects: [],
  detailsByProject: {},
  filterStatus: 'ALL',
  searchProjectQuery: '',
  filterPeriode: 'ALL',
  isSyncingSheet: false,
  isLoadingDashboard: false,
  isProcessingPdf: false,
  isSavingProject: false,
  progressText: '',
  deleteTargetProject: null
};

// Kamus ekuivalensi zat aktif & singkatan umum RS
const ZAT_AKTIF_GROUPS = [
  ['paracetamol', 'pct', 'acetaminophen', 'sanmol', 'pamol', 'panadol', 'dumin', 'tamoliv', 'grafadon'],
  ['ceftriaxone', 'ceftriakson', 'cefriaxin', 'terfacef', 'cefaxone', 'broadced', 'futacef', 'criax'],
  ['cefotaxime', 'cefotaksim', 'claforan', 'taxegram', 'kalfoxim'],
  ['cefadroxil', 'cefadroksil', 'cefat', 'lapicef', 'staforin'],
  ['cefixime', 'cefiksim', 'cefspan', 'starcef', 'fixiphar', 'sporetik'],
  ['ondansetron', 'ondansentron', 'narfoz', 'vomceran', 'cedantron', 'invomit'],
  ['omeprazole', 'omeprazol', 'ppi', 'pumpitor', 'ozid', 'ulceranin', 'omz'],
  ['pantoprazole', 'pantoprazol', 'pantozol', 'topazol', 'pranza'],
  ['lansoprazole', 'lansoprazol', 'prosogan', 'laz', 'betalans'],
  ['ranitidine', 'ranitidin', 'h2r', 'acran', 'rantin', 'zantac'],
  ['ketorolac', 'ketorolak', 'torasic', 'remopain', 'lantor', 'ketopain'],
  ['metronidazole', 'metronidazol', 'flagyl', 'trichodazol', 'velazol'],
  ['ambroxol', 'ambroksol', 'epexol', 'mucopect', 'transbroncho'],
  ['acetylcysteine', 'nac', 'n-acetylcysteine', 'n acetylcysteine', 'asetilsistein', 'fluimucil', 'nytex'],
  ['amoxicillin', 'amoksisilin', 'amoxsan', 'kalmoxillin', 'yusimox'],
  ['co-amoxiclav', 'amoxicillin clavulanate', 'augmentin', 'claneksi', 'clavamox'],
  ['azithromycin', 'azitromisin', 'zithromax', 'zycin'],
  ['levofloxacin', 'levofloksasin', 'cravit', 'levocin', 'voxin'],
  ['ciprofloxacin', 'siprofloksasin', 'baquinor', 'ciproxin', 'interflox'],
  ['dexamethasone', 'deksametason', 'kalmethasone', 'cortidex', 'indexon'],
  ['methylprednisolone', 'metilprednisolon', 'medixon', 'lameson', 'urbason'],
  ['salbutamol', 'albuterol', 'ventolin', 'lasal', 'azmacon', 'farbivent'],
  ['ringer laktat', 'rl', 'ivfd rl', 'ringer lactate', 'wida rl', 'infus rl'],
  ['nacl 0.9%', 'nacl', 'sodium chloride', 'normal saline', 'wida ns']
];

const DIAGNOSA_ALIASES = {
  'typhoid': ['typhoid', 'tifoid', 'tipes', 'typhus', 'a01', 'a01.0'],
  'apendiksitis': ['apendiksitis', 'appendicitis', 'apendisitis', 'usus buntu', 'k35', 'k36', 'k37'],
  'diabetus melitus': ['diabetus melitus', 'diabetes mellitus', 'diabetes melitus', 'dm tipe', 'e10', 'e11', 'e14'],
  'sectio caesaria': ['sectio caesaria', 'sectio caesarea', 'secsio', 'caesar', 'o82', 'o82.0', 'o82.1', 'o82.9'],
  'tuberkulosis': ['tuberkulosis', 'tuberculosis', 'tbc', 'tb paru', 'a15', 'a16'],
  'bronchopneumonia': ['bronchopneumonia', 'bronkopneumonia', 'pneumonia', 'j18', 'j18.0', 'j18.9']
};

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s.+%]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getZatAktifCanonical(drugName) {
  const norm = normalizeText(drugName);
  if (!norm) return '';
  for (const group of ZAT_AKTIF_GROUPS) {
    if (group.some(alias => new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(norm) || norm.includes(alias))) {
      return group[0];
    }
  }
  return norm.replace(/\b\d+(?:[.,]\d+)?\s*(mg|ml|gr|g|mcg|iu|%|kgbb|jam|po|inj|iv|im)\b/gi, '').trim();
}

function extractSheetId(url) {
  const idMatch = String(url || '').match(/\/d\/([a-zA-Z0-9-_]+)/);
  return idMatch ? idMatch[1] : null;
}

// ============================================================================
// SINKRONISASI STANDAR CP & MASTER PENUNJANG (LAB / RADIOLOGI)
// ============================================================================
async function syncCpSpreadsheet(silent = false) {
  const id = extractSheetId(cpState.sheetUrl);
  if (!id || id.includes('GANTI_ID')) {
    if (!silent) showToast('Masukkan link Google Spreadsheet Master CP yang valid.', 'rose');
    return;
  }
  if (typeof XLSX === 'undefined') return;

  cpState.isSyncingSheet = true;
  renderCpWorkspace();

  try {
    const exportUrl = `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`;
    const res = await fetch(exportUrl);
    if (!res.ok) throw new Error('Gagal mengunduh Master Spreadsheet CP.');

    const arrayBuffer = await res.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
    const parsedStandards = [];

    workbook.SheetNames.forEach(sheetName => {
      if (['REKAP_PROJECT', 'DETAIL_PASIEN'].includes(sheetName.toUpperCase())) return;

      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      if (!rows || rows.length === 0) return;

      const lines = rows
        .map(r => r.map(cell => String(cell || '').trim()).filter(Boolean).join(' '))
        .filter(Boolean);

      if (!lines.length) return;

      let namaCp = sheetName.trim();
      const headerIdx = lines.findIndex(l => l.toLowerCase().includes('audit clinical pathway'));
      if (headerIdx !== -1 && lines[headerIdx + 1] && !lines[headerIdx + 1].toLowerCase().includes('komponen')) {
        namaCp = lines[headerIdx + 1].trim();
      }

      let currentSection = '';
      const penunjangList = [];
      const terapiList = [];
      const icdList = [];

      lines.forEach((line, idx) => {
        const lower = line.toLowerCase();
        if (lower.includes('audit clinical pathway') || idx === headerIdx + 1) return;
        if (lower.includes('komponen kritis')) return;

        const foundIcds = line.match(/\b[A-TV-Z]\d{2}(?:\.\d{1,2})?\b/g);
        if (foundIcds) {
          foundIcds.forEach(c => {
            if (!icdList.includes(c.toUpperCase())) icdList.push(c.toUpperCase());
          });
        }

        if (lower.startsWith('pemeriksaan penunjang') || lower === 'laboratorium' || lower === 'radiologi') {
          currentSection = 'PENUNJANG';
          return;
        }
        if (lower.startsWith('terapi') || lower.startsWith('medikamentosa') || lower.startsWith('obat')) {
          currentSection = 'TERAPI';
          return;
        }

        if (currentSection === 'PENUNJANG') penunjangList.push(line);
        else if (currentSection === 'TERAPI') terapiList.push(line);
      });

      const normTitle = normalizeText(`${sheetName} ${namaCp}`);
      const keywords = new Set([normalizeText(sheetName), normalizeText(namaCp)]);
      Object.entries(DIAGNOSA_ALIASES).forEach(([key, aliasArr]) => {
        if (normTitle.includes(key) || aliasArr.some(a => normTitle.includes(a))) {
          aliasArr.forEach(a => keywords.add(a));
        }
      });

      if (terapiList.length > 0 || penunjangList.length > 0) {
        parsedStandards.push({
          sheetName,
          namaCp,
          icdList,
          keywords: [...keywords].filter(Boolean),
          penunjangList: [...new Set(penunjangList)],
          terapiList: [...new Set(terapiList)]
        });
      }
    });

    cpState.cpStandards = parsedStandards;
    localStorage.setItem('cikmed_cp_sheet_url', cpState.sheetUrl);
    if (!silent) showToast(`Berhasil memuat ${cpState.cpStandards.length} standar CP!`, 'teal');
  } catch (err) {
    if (!silent) showToast(err.message || 'Gagal sinkronisasi Spreadsheet CP.', 'rose');
  } finally {
    cpState.isSyncingSheet = false;
    renderCpWorkspace();
  }
}

async function syncMasterPenunjangSpreadsheet(silent = false) {
  const id = extractSheetId(cpState.penunjangMasterUrl);
  if (!id || typeof XLSX === 'undefined') return;

  try {
    const exportUrl = `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`;
    const res = await fetch(exportUrl);
    if (!res.ok) throw new Error('Gagal mengunduh Master Penunjang Lab & RO.');

    const arrayBuffer = await res.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });

    const labList = [];
    const radList = [];

    // 1. Parse Tab LAB (Kolom B: Kode Lab, C: Golongan Lab, D: Nama Lab)
    const labSheet = workbook.Sheets['LAB'] || workbook.Sheets[workbook.SheetNames[0]];
    if (labSheet) {
      const labRows = XLSX.utils.sheet_to_json(labSheet, { header: 1, defval: '' });
      for (let i = 1; i < labRows.length; i++) {
        const code = String(labRows[i][1] || '').trim();
        const golongan = String(labRows[i][2] || '').trim();
        const name = String(labRows[i][3] || '').trim();
        if (name) {
          labList.push({ code, golongan, name, norm: normalizeText(name) });
        }
      }
    }

    // 2. Parse Tab RADIOLOGI (Kolom B: Kategori, C: Kode Rad, D: Nama Radiologi)
    const radSheet = workbook.Sheets['RADIOLOGI'] || workbook.Sheets[workbook.SheetNames[1]];
    if (radSheet) {
      const radRows = XLSX.utils.sheet_to_json(radSheet, { header: 1, defval: '' });
      for (let i = 1; i < radRows.length; i++) {
        const kategori = String(radRows[i][1] || '').trim();
        const code = String(radRows[i][2] || '').trim();
        const name = String(radRows[i][3] || '').trim();
        if (name) {
          radList.push({ kategori, code, name, norm: normalizeText(name) });
        }
      }
    }

    cpState.masterPenunjang = { lab: labList, radiologi: radList };
    if (!silent) {
      showToast(`Master Penunjang dimuat: ${labList.length} Lab & ${radList.length} Radiologi`, 'teal');
    }
  } catch (err) {
    if (!silent) showToast(err.message || 'Gagal memuat Master Penunjang.', 'rose');
  }
}

// ============================================================================
// KOMUNIKASI BACKEND APPS SCRIPT (DASHBOARD, SIMPAN KE DRIVE, HAPUS)
// ============================================================================
async function fetchCpDashboard(silent = false) {
  if (!cpState.apiUrl || cpState.apiUrl.includes('TEMPEL_URL')) return;
  cpState.isLoadingDashboard = true;
  renderCpWorkspace();

  try {
    const res = await fetch(`${cpState.apiUrl}?action=list`);
    const json = await res.json();
    if (json.status === 'success') {
      cpState.savedProjects = json.projects || [];
      cpState.detailsByProject = json.detailsByProject || {};
      if (!silent) showToast('Data Dashboard CP diperbarui.', 'teal');
    }
  } catch (err) {
    if (!silent) showToast('Gagal memuat Dashboard CP dari server.', 'rose');
  } finally {
    cpState.isLoadingDashboard = false;
    renderCpWorkspace();
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || '').split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function saveCurrentAuditToDrive() {
  const nameInput = document.getElementById('cp-project-name-input');
  const projectName = nameInput ? nameInput.value.trim() : '';

  if (!projectName) {
    showToast('Isi nama project terlebih dahulu (contoh: CP BP TW III 2026).', 'rose');
    if (nameInput) nameInput.focus();
    return;
  }
  if (cpState.auditResults.length === 0) {
    showToast('Belum ada berkas PDF yang diaudit untuk disimpan.', 'rose');
    return;
  }
  if (!cpState.apiUrl || cpState.apiUrl.includes('TEMPEL_URL')) {
    showToast('URL Apps Script CP_API_URL belum diisi di config.js!', 'rose');
    return;
  }

  const validCases = cpState.auditResults.filter(r => r.status === 'PATUH' || r.status === 'TIDAK_PATUH');
  const patuhCount = validCases.filter(r => r.status === 'PATUH').length;
  const bukanCpCount = cpState.auditResults.filter(r => r.status === 'EXCLUDED').length;
  const persentase = validCases.length > 0 ? Number(((patuhCount / validCases.length) * 100).toFixed(1)) : 0;

  cpState.isSavingProject = true;
  cpState.progressText = `Membuat folder project "${projectName}" di Google Drive...`;
  renderCpWorkspace();

  try {
    const createRes = await fetch(cpState.apiUrl, {
      method: 'POST',
      body: JSON.stringify({
        action: 'createProject',
        projectName,
        totalBerkas: cpState.auditResults.length,
        masukCp: validCases.length,
        patuhCp: patuhCount,
        tidakPatuh: validCases.length - patuhCount,
        bukanCp: bukanCpCount,
        persentase
      })
    });
    const createJson = await createRes.json();
    if (createJson.status !== 'success') throw new Error(createJson.message || 'Gagal membuat folder project.');

    const { projectId, folderId } = createJson;

    for (let i = 0; i < cpState.auditResults.length; i++) {
      const item = cpState.auditResults[i];
      cpState.progressText = `Menyimpan ke Drive (${i + 1}/${cpState.auditResults.length}): ${item.fileName}`;
      renderCpWorkspace();

      const fileObj = cpState.uploadedFiles.find(f => f.name === item.fileName);
      const base64Pdf = fileObj ? await fileToBase64(fileObj) : '';

      await fetch(cpState.apiUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'uploadPatientPdf',
          projectId,
          folderId,
          base64Pdf,
          ...item
        })
      });
    }

    showToast(`Project "${projectName}" & ${cpState.auditResults.length} berkas PDF berhasil disimpan ke Drive!`, 'teal');
    cpState.isSavingProject = false;
    cpState.progressText = '';
    cpState.activeTab = 'dashboard';
    await fetchCpDashboard(true);
  } catch (err) {
    cpState.isSavingProject = false;
    cpState.progressText = '';
    showToast('Gagal menyimpan project: ' + err.message, 'rose');
    renderCpWorkspace();
  }
}

function openSavedProjectDetail(projectId) {
  const proj = cpState.savedProjects.find(p => p.projectId === projectId);
  if (!proj) return;
  cpState.viewingProject = proj;
  cpState.auditResults = cpState.detailsByProject[projectId] || [];
  cpState.uploadedFiles = [];
  cpState.filterStatus = 'ALL';
  cpState.activeTab = 'audit';
  renderCpWorkspace();
}

function startNewAuditSession() {
  cpState.viewingProject = null;
  cpState.auditResults = [];
  cpState.uploadedFiles = [];
  cpState.filterStatus = 'ALL';
  cpState.activeTab = 'audit';
  renderCpWorkspace();
}

function promptDeleteProject(projectId, projectName) {
  cpState.deleteTargetProject = { projectId, projectName };
  renderCpWorkspace();
}

async function confirmDeleteProject() {
  const pwdInput = document.getElementById('cp-delete-password-input');
  const password = pwdInput ? pwdInput.value : '';
  const target = cpState.deleteTargetProject;
  if (!target) return;

  if (password !== 'mutu2026') {
    showToast('Password salah! Gunakan password khusus Mutu.', 'rose');
    return;
  }

  cpState.isLoadingDashboard = true;
  cpState.deleteTargetProject = null;
  renderCpWorkspace();

  try {
    const res = await fetch(cpState.apiUrl, {
      method: 'POST',
      body: JSON.stringify({
        action: 'deleteProject',
        projectId: target.projectId,
        password
      })
    });
    const json = await res.json();
    if (json.status === 'success') {
      showToast(`Project "${target.projectName}" berhasil dihapus dari Dashboard & Drive.`, 'teal');
      await fetchCpDashboard(true);
    } else {
      showToast(json.message || 'Gagal menghapus project.', 'rose');
    }
  } catch (err) {
    showToast('Gagal menghubungi server penghapusan.', 'rose');
  } finally {
    cpState.isLoadingDashboard = false;
    renderCpWorkspace();
  }
}

// ============================================================================
// EKSTRAKSI & AUDIT PDF PASIEN
// ============================================================================
async function extractFullTextFromPdfFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const items = textContent.items.slice().sort((a, b) => {
      const yDiff = Math.abs(b.transform[5] - a.transform[5]);
      if (yDiff > 4) return b.transform[5] - a.transform[5];
      return a.transform[4] - b.transform[4];
    });
    fullText += `\n--- HALAMAN ${pageNum} ---\n` + items.map(item => item.str).join(' ');
  }
  return fullText;
}

function calculateLosFromDates(cleanText) {
  const inMatch = cleanText.match(/Tgl\/Jam\s*Masuk\s*[:\-]?\s*(\d{1,2}-[A-Za-z]{3}-\d{4})/i);
  const outMatch = cleanText.match(/Tgl\/Jam\s*Keluar\s*[:\-]?\s*(\d{1,2}-[A-Za-z]{3}-\d{4})/i);
  if (inMatch && outMatch) {
    const dIn = new Date(inMatch[1].replace(/-/g, ' '));
    const dOut = new Date(outMatch[1].replace(/-/g, ' '));
    if (!isNaN(dIn) && !isNaN(dOut)) {
      const diffDays = Math.round((dOut - dIn) / (1000 * 60 * 60 * 24));
      return diffDays >= 0 ? Math.max(1, diffDays) : 0;
    }
  }
  const losMatch = cleanText.match(/(?:Lama\s*Rawat|LOS)\s*[:\-]?\s*(\d{1,2})\s*(?:Hari|hr)?/i);
  return losMatch ? Number(losMatch[1]) : 0;
}

function parsePatientDataFromPdfText(rawText, fileName) {
  const cleanText = rawText.replace(/\s+/g, ' ');

  // 1. No. SEP
  const sepMatch = cleanText.match(/No\.?\s*SEP\s*[:\-]?\s*([0-9A-Z]{15,22})/i) ||
                   cleanText.match(/\b\d{4}[A-Z0-9]{15}\b/i) ||
                   fileName.match(/(\d{4}[A-Z0-9]{15})/i);
  const noSep = sepMatch ? (sepMatch[1] || sepMatch[0]).toUpperCase() : '-';

  // 2. No. RM (mendukung Ringkasan Pulang, SEP, maupun Hasil Lab)
  const rmMatch =
    cleanText.match(/No\.?\s*RM\s*[:\-]?\s*([A-Z0-9\-]{5,15})/i) ||
    cleanText.match(/No\.?\s*Rekam\s*Medik(?:\s*Medical\s*Record\s*Number)?\s*[:\-]?\s*([A-Z0-9\-]{5,15})/i) ||
    cleanText.match(/No\.?\s*Kartu\s*[:\-]?\s*\d+\s*\(([A-Z0-9\-]{5,15})\)/i) ||
    cleanText.match(/Catatan\s*[:\-]?\s*([A-Z]\d{4}-\d{4,8})/i) ||
    cleanText.match(/\b([A-Z]\d{4}-\d{5,8})\b/);
  const noRm = rmMatch ? (rmMatch[1] || rmMatch[0]).trim().toUpperCase() : '-';

  // 3. Nama Pasien
  const namaMatch =
    cleanText.match(/Nama\s*Peserta\s*[:\-]?\s*([A-Z][A-Z\s.,'`-]{2,45}?)(?=\s+(?:Jns\.|Jenis|Tgl|Tanggal|No\.|Peserta|Kelamin|Umur|Alamat|NIK|SEP|RM|DPJP))/i) ||
    cleanText.match(/Nama\s*Pasien(?:\s*Patient\s*Name)?\s*[:\-]?\s*([A-Z][A-Z\s.,'`-]{2,45}?)(?=\s+(?:Pengirim|Referred|NIK|Tgl|Tanggal|No\.|Jenis|Kelamin|Umur|Alamat|SEP|RM|DPJP))/i) ||
    cleanText.match(/(?:^|\s)Nama\s*[:\-]\s*([A-Z][A-Z\s.,'`-]{2,45}?)(?=\s+(?:DPJP|Tgl|Tanggal|No\.?\s*RM|Jenis|Ruang|Kelas|Umur|Alamat))/i);
  const namaPasien = namaMatch ? namaMatch[1].trim() : 'Nama Tidak Terbaca';

  // 4. DPJP / Dokter Pengirim
  const dpjpMatch =
    cleanText.match(/DPJP\s*[:\-]?\s*(dr\.?\s*[A-Za-z\s.,]{3,45}?)(?=\s+(?:Tgl|Tanggal|Ruang|Kelas|Penjamin|Spesialis|Diagnosa|SEP|$))/i) ||
    cleanText.match(/Dokter\s*Pengirim(?:\s*Referred\s*Doctor)?\s*[:\-]?\s*(dr\.?\s*[A-Za-z\s.,]{3,45}?)(?=\s+(?:Tgl|Entry|Print|Alamat|NIK|$))/i) ||
    cleanText.match(/\b(dr\.?\s+[A-Z][a-zA-Z\s.,]{3,35}(?:Sp\.[A-Za-z]+)?)/) ||
    cleanText.match(/Dokter\s*[:\-]?\s*([A-Z][A-Z\s.,]{3,35}?)(?=\s+(?:Kls\.|Kelas|Faskes|Diagnosa|Poli))/i);
  const dpjp = dpjpMatch ? dpjpMatch[1].trim() : '-';

  // 5. LOS
  const losAktual = calculateLosFromDates(cleanText);

  // 6. Diagnosa Utama & Sekunder
  const diagUtamaMatch = cleanText.match(/DIAGNOSA\s*UTAMA\s*[:\-]?\s*(.+?)(?=(?:DIAGNOSA\s*SEKUNDER|DIAGNOSA\s*PENYERTA|TINDAKAN|PROSEDUR|TERAPI|OBAT|--- HALAMAN))/i);
  const diagUtamaText = diagUtamaMatch ? diagUtamaMatch[1].trim() : '';

  const diagSekunderMatch = cleanText.match(/DIAGNOSA\s*SEKUNDER\s*[:\-]?\s*(.+?)(?=(?:TINDAKAN|PROSEDUR|TERAPI|OBAT|KEADAAN\s*PULANG|CARA\s*PULANG|--- HALAMAN))/i);
  const diagSekunderText = diagSekunderMatch ? diagSekunderMatch[1].trim() : '';

  const allIcdCodes = [...new Set((cleanText.match(/\b[A-TV-Z]\d{2}(?:\.\d{1,2})?\b/g) || []))];

  return {
    fileName,
    noRm,
    noSep,
    namaPasien,
    dpjp,
    losAktual,
    diagUtamaText: diagUtamaText || (allIcdCodes[0] ? `ICD: ${allIcdCodes[0]}` : ''),
    diagSekunderText,
    allIcdCodes,
    fullNormText: normalizeText(rawText)
  };
}

function findMatchingCp(textPool) {
  const normPool = normalizeText(textPool);
  if (!normPool) return null;
  return cpState.cpStandards.find(cp =>
    cp.icdList.some(code => normPool.includes(code.toLowerCase())) ||
    cp.keywords.some(kw => kw.length >= 3 && normPool.includes(kw))
  ) || null;
}

function evaluatePatientAgainstCp(patient) {
  let matchedCp = findMatchingCp(patient.diagUtamaText);
  let matchSource = matchedCp ? 'Primer' : '';

  if (!matchedCp && patient.diagSekunderText) {
    matchedCp = findMatchingCp(patient.diagSekunderText);
    if (matchedCp) matchSource = 'Sekunder';
  }

  if (!matchedCp) {
    matchedCp = findMatchingCp(`${patient.allIcdCodes.join(' ')} ${patient.fullNormText}`);
    if (matchedCp) matchSource = 'Berkas Medis';
  }

  if (!matchedCp) {
    return {
      ...patient,
      diagUtama: patient.diagUtamaText || 'Diagnosa non-CP',
      diagSekunder: patient.diagSekunderText,
      cpName: 'Bukan Kategori CP',
      matchSource: '-',
      status: 'EXCLUDED',
      compliancePct: null,
      notes: ['Tidak ditemukan satu pun dari 6 diagnosa Clinical Pathway pada berkas ini'],
      substitutions: []
    };
  }

  let totalIndicator = 0;
  let passedIndicator = 0;
  const notes = [];
  const substitutions = [];

  if (matchSource === 'Sekunder') {
    notes.push(`Diagnosa CP terdeteksi pada Diagnosa Sekunder (${matchedCp.namaCp})`);
  }

  // 1. Cek Pemeriksaan Penunjang (Lab & Radiologi) menggunakan Master Penunjang RS
  const compactPdfText = patient.fullNormText.replace(/\s+/g, '');
  const uniquePenunjang = [...new Set(matchedCp.penunjangList.map(s => s.trim()).filter(Boolean))];

  uniquePenunjang.forEach(item => {
    totalIndicator++;
    const rawAlternatives = String(item || '')
      .split(/\s*(?:\/|\batau\b)\s*/i)
      .map(s => normalizeText(s))
      .filter(Boolean);

    const candidateTerms = new Set(rawAlternatives);

    rawAlternatives.forEach(alt => {
      // Jembatani istilah "rontgen X" / "ro X" / "foto X" -> "xr X" sesuai Master RADIOLOGI RS
      const withoutRoPrefix = alt.replace(/^(?:rontgen|ro|foto|x\s*ray|xray)\s+/i, '').trim();
      if (withoutRoPrefix && withoutRoPrefix !== alt) {
        candidateTerms.add(`xr ${withoutRoPrefix}`);
        candidateTerms.add(`foto ${withoutRoPrefix}`);
        candidateTerms.add(withoutRoPrefix);
      }

      // Cocokkan terhadap Master LAB RS
      cpState.masterPenunjang.lab.forEach(lab => {
        if (lab.norm === alt || lab.norm.includes(alt) || (alt.length >= 4 && alt.includes(lab.norm))) {
          candidateTerms.add(lab.norm);
          if (lab.code) candidateTerms.add(lab.code.toLowerCase());
        }
      });

      // Cocokkan terhadap Master RADIOLOGI RS
      const radSearchKey = withoutRoPrefix ? `xr ${withoutRoPrefix}` : alt;
      cpState.masterPenunjang.radiologi.forEach(rad => {
        if (
          rad.norm === alt ||
          rad.norm.includes(alt) ||
          (radSearchKey.length >= 4 && rad.norm.includes(radSearchKey)) ||
          (withoutRoPrefix.length >= 4 && rad.norm.includes(withoutRoPrefix) && (alt.includes('rontgen') || alt.includes('thorax') || alt.includes('usg') || alt.includes('foto')))
        ) {
          candidateTerms.add(rad.norm);
          if (rad.code) candidateTerms.add(rad.code.toLowerCase());
        }
      });
    });

    let matchedMasterName = null;
    for (const term of candidateTerms) {
      if (!term) continue;
      if (patient.fullNormText.includes(term)) {
        matchedMasterName = term;
        break;
      }
      const compactTerm = term.replace(/\s+/g, '');
      if (compactTerm.length >= 4 && compactPdfText.includes(compactTerm)) {
        matchedMasterName = term;
        break;
      }
      const tokens = term.split(/\s+/).filter(t => t.length >= 2 && !['dan', 'atau', 'pre', 'post', 'cek', 'tes', 'proyeksi', 'dua'].includes(t));
      if (tokens.length > 0 && tokens.every(tok => new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(patient.fullNormText))) {
        matchedMasterName = term;
        break;
      }
    }

    if (matchedMasterName) {
      passedIndicator++;
      if (normalizeText(item) !== matchedMasterName) {
        substitutions.push(`${item} ➔ terdeteksi "${matchedMasterName.toUpperCase()}" (Master Penunjang RS)`);
      }
    } else {
      notes.push(`Penunjang belum terdeteksi di PDF: ${item}`);
    }
  });

  // 2. Cek Terapi / Obat (anti-duplikat & substitusi zat aktif sama)
  const uniqueTerapi = [...new Set(matchedCp.terapiList.map(s => s.trim()).filter(Boolean))];
  uniqueTerapi.forEach(stdDrug => {
    totalIndicator++;
    const stdCanonical = getZatAktifCanonical(stdDrug);
    const normStdClean = normalizeText(stdDrug).replace(/\b\d+(?:[.,]\d+)?\s*(mg|ml|gr|g|mcg|iu|%|kgbb|jam|po|inj|iv|im)\b/gi, '').trim();

    if (normStdClean && patient.fullNormText.includes(normStdClean)) {
      passedIndicator++;
    } else {
      const matchedGroup = ZAT_AKTIF_GROUPS.find(g => g[0] === stdCanonical);
      const foundAlias = matchedGroup
        ? matchedGroup.find(alias => new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(patient.fullNormText))
        : (stdCanonical && patient.fullNormText.includes(stdCanonical) ? stdCanonical : null);

      if (foundAlias) {
        passedIndicator++;
        substitutions.push(`${stdDrug} ➔ ditemukan "${foundAlias}" (Zat aktif sama: ${stdCanonical})`);
      } else {
        notes.push(`Terapi tidak terdeteksi di PDF: ${stdDrug}`);
      }
    }
  });

  const compliancePct = totalIndicator > 0 ? Math.round((passedIndicator / totalIndicator) * 100) : 100;
  const status = compliancePct >= CP_TARGET_PCT ? 'PATUH' : 'TIDAK_PATUH';

  return {
    ...patient,
    diagUtama: patient.diagUtamaText || matchedCp.namaCp,
    diagSekunder: patient.diagSekunderText,
    cpName: matchedCp.namaCp,
    matchSource,
    status,
    compliancePct,
    notes,
    substitutions
  };
}

async function handleCasemixPdfUpload(event) {
  const files = Array.from(event.target.files || []).filter(f => f.name.toLowerCase().endsWith('.pdf'));
  if (!files.length) {
    showToast('Tidak ada file PDF yang dipilih.', 'rose');
    return;
  }
  if (!window.pdfjsLib) {
    showToast('Library pembaca PDF belum termuat.', 'rose');
    return;
  }
  if (cpState.cpStandards.length === 0) {
    showToast('Harap sinkronkan standar CP terlebih dahulu!', 'rose');
    return;
  }

  cpState.viewingProject = null;
  cpState.uploadedFiles = files;
  cpState.isProcessingPdf = true;
  cpState.auditResults = [];
  renderCpWorkspace();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    cpState.progressText = `Membaca berkas PDF (${i + 1}/${files.length}): ${file.name}`;
    renderCpWorkspace();

    try {
      const rawText = await extractFullTextFromPdfFile(file);
      const parsed = parsePatientDataFromPdfText(rawText, file.name);
      const auditItem = evaluatePatientAgainstCp(parsed);
      cpState.auditResults.push(auditItem);
    } catch (err) {
      cpState.auditResults.push({
        fileName: file.name,
        noRm: '-',
        noSep: '-',
        namaPasien: file.name,
        dpjp: '-',
        diagUtama: 'Gagal membaca PDF',
        diagSekunder: '',
        losAktual: 0,
        cpName: 'Tidak Terbaca',
        status: 'EXCLUDED',
        compliancePct: null,
        notes: ['File PDF berupa gambar scan tanpa teks OCR atau terproteksi'],
        substitutions: []
      });
    }
  }

  cpState.isProcessingPdf = false;
  cpState.progressText = '';
  showToast(`Selesai mengaudit ${files.length} berkas! Anda bisa langsung cek hasilnya atau simpan sebagai project.`, 'teal');
  renderCpWorkspace();
}

// ============================================================================
// NAVIGASI & RENDER UI WORKSPACE
// ============================================================================
function openCpWorkspace() {
  const savedUrl = localStorage.getItem('cikmed_cp_sheet_url');
  if (savedUrl) cpState.sheetUrl = savedUrl;

  currentSection = 'cp-workspace';
  localStorage.setItem(LAST_SECTION_STORAGE_KEY, 'cp-workspace');
  const meta = SECTION_META['cp-workspace'];

  document.querySelectorAll('[data-nav]').forEach(el => {
    el.classList.toggle('active', el.dataset.nav === 'mutu');
  });
  document.getElementById('breadcrumb-current').textContent = meta.title;
  document.getElementById('section-badge').textContent = meta.badge;
  document.getElementById('section-title').textContent = meta.title;
  document.getElementById('section-desc').textContent = meta.desc;
  document.getElementById('global-search-wrapper').style.display = 'none';

  renderCpWorkspace();
  if (cpState.cpStandards.length === 0 && cpState.sheetUrl && !cpState.sheetUrl.includes('GANTI_ID')) {
    syncCpSpreadsheet(true);
  }
  if (cpState.masterPenunjang.lab.length === 0 && cpState.penunjangMasterUrl) {
    syncMasterPenunjangSpreadsheet(true);
  }
  fetchCpDashboard(true);
}

function renderCpWorkspace() {
  if (!workspaceEl) return;

  workspaceEl.innerHTML = `
    <div class="space-y-6">
      <!-- Navigasi Atas & Tab Switcher -->
      <div class="glass-card no-lift rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <button onclick="selectSection('mutu')" class="ios-btn sec-btn px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5">
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
            <span>Kembali</span>
          </button>

          <div class="flex p-1 rounded-2xl bg-slate-500/10 gap-1">
            <button onclick="cpState.activeTab='dashboard'; renderCpWorkspace();" class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${cpState.activeTab === 'dashboard' ? 'bg-teal-600 text-white shadow-sm' : ''}">
              <i data-lucide="layout-dashboard" class="w-3.5 h-3.5"></i>
              <span>Dashboard & Arsip CP (${cpState.savedProjects.length})</span>
            </button>
            <button onclick="startNewAuditSession()" class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${cpState.activeTab === 'audit' ? 'bg-emerald-600 text-white shadow-sm' : ''}">
              <i data-lucide="file-plus-2" class="w-3.5 h-3.5"></i>
              <span>${cpState.viewingProject ? 'Detail Project Tersimpan' : 'Upload & Audit Berkas'}</span>
            </button>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-teal-500/10 text-teal-700">
            ${cpState.cpStandards.length} Standar CP • ${cpState.masterPenunjang.lab.length + cpState.masterPenunjang.radiologi.length} Ref Penunjang
          </span>
          <button onclick="syncCpSpreadsheet(false); syncMasterPenunjangSpreadsheet(true);" title="Sinkron Ulang Standar CP & Master Penunjang" class="ios-btn sec-btn p-2 rounded-xl">
            <i data-lucide="refresh-cw" class="w-4 h-4 ${cpState.isSyncingSheet ? 'animate-spin' : ''}"></i>
          </button>
        </div>
      </div>

      ${cpState.activeTab === 'dashboard' ? renderDashboardTabHtml() : renderAuditTabHtml()}
    </div>

    <!-- Modal Hapus Project Berpassword -->
    ${cpState.deleteTargetProject ? `
      <div class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-slate-800">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-2xl bg-rose-500/15 text-rose-600 flex items-center justify-center shrink-0">
              <i data-lucide="trash-2" class="w-5 h-5"></i>
            </div>
            <div>
              <h4 class="text-sm font-bold">Hapus Project Clinical Pathway?</h4>
              <p class="text-xs text-slate-500">Project <b>"${cpState.deleteTargetProject.projectName}"</b> beserta berkas PDF di Drive akan dihapus permanen.</p>
            </div>
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600 block mb-1">Masukkan Password Otorisasi Mutu:</label>
            <input type="password" id="cp-delete-password-input" placeholder="Masukkan password..." class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-rose-500" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button onclick="cpState.deleteTargetProject=null; renderCpWorkspace();" class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700">Batal</button>
            <button onclick="confirmDeleteProject()" class="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white">Hapus Permanen</button>
          </div>
        </div>
      </div>
    ` : ''}
  `;

  if (typeof lucide !== 'undefined') lucide.createIcons({ root: workspaceEl });
}

function renderDashboardTabHtml() {
  const filteredProjects = cpState.savedProjects.filter(p => {
    const matchText = !cpState.searchProjectQuery ||
      p.projectName.toLowerCase().includes(cpState.searchProjectQuery.toLowerCase()) ||
      p.periode.toLowerCase().includes(cpState.searchProjectQuery.toLowerCase());
    return matchText;
  });

  const totalAllMasukCp = filteredProjects.reduce((acc, p) => acc + p.masukCp, 0);
  const totalAllPatuh = filteredProjects.reduce((acc, p) => acc + p.patuhCp, 0);
  const avgCompliance = totalAllMasukCp > 0 ? ((totalAllPatuh / totalAllMasukCp) * 100).toFixed(1) : '0.0';

  return `
    <!-- Ringkasan Agregat Dashboard CP -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="glass-card no-lift rounded-3xl p-5">
        <span class="text-xs font-semibold" style="color: var(--text-muted)">Total Project Tersimpan</span>
        <div class="text-3xl font-extrabold mt-2" style="color: var(--text-primary)">${filteredProjects.length}</div>
        <span class="text-[11px] text-teal-600 font-medium">Tersimpan di Google Drive & Spreadsheet</span>
      </div>
      <div class="glass-card no-lift rounded-3xl p-5">
        <span class="text-xs font-semibold" style="color: var(--text-muted)">Rata-Rata Kepatuhan CP</span>
        <div class="text-3xl font-extrabold text-emerald-600 mt-2">${avgCompliance}%</div>
        <span class="text-[11px]" style="color: var(--text-muted)">${totalAllPatuh} patuh dari ${totalAllMasukCp} kasus CP</span>
      </div>
      <div class="glass-card no-lift rounded-3xl p-5 flex flex-col justify-between">
        <span class="text-xs font-semibold" style="color: var(--text-muted)">Mulai Audit Baru</span>
        <button onclick="startNewAuditSession()" class="ios-btn mt-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5">
          <i data-lucide="upload-cloud" class="w-4 h-4"></i>
          <span>Upload Berkas Pasien Baru</span>
        </button>
      </div>
    </div>

    <!-- Daftar Project Tersimpan -->
    <div class="glass-card no-lift rounded-3xl overflow-hidden">
      <div class="p-5 border-b border-slate-200/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 class="text-sm font-bold" style="color: var(--text-primary)">Daftar Project & Arsip Audit CP</h3>
          <p class="text-xs" style="color: var(--text-muted)">Klik "Lihat Hasil" untuk membuka detail audit & berkas PDF pasien tanpa perlu upload ulang</p>
        </div>
        <div class="flex items-center gap-2">
          <input type="text" value="${cpState.searchProjectQuery}" oninput="cpState.searchProjectQuery=this.value; renderCpWorkspace();" placeholder="Cari nama project / tanggal..." class="search-box px-3.5 py-2 text-xs rounded-xl focus:outline-none" />
          <button onclick="fetchCpDashboard(false)" class="ios-btn sec-btn px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1">
            <i data-lucide="refresh-cw" class="w-3.5 h-3.5 ${cpState.isLoadingDashboard ? 'animate-spin' : ''}"></i>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-slate-200/50 text-[11px] uppercase" style="color: var(--text-muted)">
              <th class="py-3 px-4">Nama Project CP</th>
              <th class="py-3 px-4">Waktu Simpan</th>
              <th class="py-3 px-4">Total PDF</th>
              <th class="py-3 px-4">Masuk CP / Bukan</th>
              <th class="py-3 px-4">Kepatuhan</th>
              <th class="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200/40">
            ${filteredProjects.length === 0 ? `
              <tr>
                <td colspan="6" class="py-10 text-center" style="color: var(--text-muted)">
                  ${cpState.isLoadingDashboard ? 'Memuat data project dari Google Drive...' : 'Belum ada project CP tersimpan. Klik "Upload Berkas Pasien Baru" untuk memulai.'}
                </td>
              </tr>
            ` : filteredProjects.map(p => `
              <tr class="hover:bg-slate-500/5">
                <td class="py-3.5 px-4 font-bold" style="color: var(--text-primary)">${p.projectName}</td>
                <td class="py-3.5 px-4" style="color: var(--text-muted)">${p.tanggalSimpan}</td>
                <td class="py-3.5 px-4 font-semibold">${p.totalBerkas} berkas</td>
                <td class="py-3.5 px-4">
                  <span class="text-teal-600 font-bold">${p.masukCp} CP</span> • 
                  <span class="text-slate-500">${p.bukanCp} Non-CP</span>
                </td>
                <td class="py-3.5 px-4">
                  <span class="px-2.5 py-1 rounded-full text-xs font-extrabold ${p.persentase >= CP_TARGET_PCT ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-600'}">
                    ${p.persentase}% (${p.patuhCp}/${p.masukCp})
                  </span>
                </td>
                <td class="py-3.5 px-4 text-right">
                  <div class="inline-flex items-center gap-1.5">
                    <button onclick="openSavedProjectDetail('${p.projectId}')" class="ios-btn px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold">
                      Lihat Hasil
                    </button>
                    ${p.folderUrl ? `
                      <a href="${p.folderUrl}" target="_blank" title="Buka Folder Berkas di Google Drive" class="ios-btn sec-btn p-1.5 rounded-xl text-sky-600">
                        <i data-lucide="folder-open" class="w-4 h-4"></i>
                      </a>
                    ` : ''}
                    <button onclick="promptDeleteProject('${p.projectId}', '${p.projectName.replace(/'/g, "\\'")}')" title="Hapus Project (Password Mutu)" class="ios-btn sec-btn p-1.5 rounded-xl text-rose-600 hover:bg-rose-500/10">
                      <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderAuditTabHtml() {
  const validCases = cpState.auditResults.filter(r => r.status === 'PATUH' || r.status === 'TIDAK_PATUH');
  const patuhCount = validCases.filter(r => r.status === 'PATUH').length;
  const excludedCount = cpState.auditResults.filter(r => r.status === 'EXCLUDED').length;
  const overallCompliance = validCases.length > 0
    ? ((patuhCount / validCases.length) * 100).toFixed(1)
    : '0.0';

  const filteredList = cpState.auditResults.filter(r => {
    if (cpState.filterStatus === 'ALL') return true;
    return r.status === cpState.filterStatus;
  });

  return `
    ${cpState.viewingProject ? `
      <!-- Banner Saat Membuka Arsip Project Tersimpan -->
      <div class="glass-card no-lift rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3 border border-teal-500/30">
        <div>
          <span class="text-[11px] font-bold uppercase text-teal-600">Arsip Project Tersimpan</span>
          <h3 class="text-base font-extrabold" style="color: var(--text-primary)">${cpState.viewingProject.projectName}</h3>
          <p class="text-xs" style="color: var(--text-muted)">Disimpan pada ${cpState.viewingProject.tanggalSimpan}</p>
        </div>
        <div class="flex items-center gap-2">
          ${cpState.viewingProject.folderUrl ? `
            <a href="${cpState.viewingProject.folderUrl}" target="_blank" class="ios-btn sec-btn px-3.5 py-2 rounded-xl text-xs font-bold text-sky-600 flex items-center gap-1.5">
              <i data-lucide="folder-open" class="w-4 h-4"></i>
              <span>Buka Folder Drive</span>
            </a>
          ` : ''}
          <button onclick="cpState.activeTab='dashboard'; renderCpWorkspace();" class="ios-btn px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold">
            Kembali ke Dashboard
          </button>
        </div>
      </div>
    ` : `
      <!-- Panel Upload & Simpan Project Baru -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="glass-card rounded-3xl p-5 border-2 border-dashed border-emerald-500/40 flex flex-col justify-between gap-3">
          <div>
            <span class="text-xs font-bold block" style="color: var(--text-primary)">1. Pilih Berkas PDF Casemix</span>
            <span class="text-[11px]" style="color: var(--text-muted)">Bisa pilih 1 file, banyak file sekaligus, atau 1 folder</span>
          </div>
          <div class="flex gap-2">
            <label class="ios-btn flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5">
              <input type="file" accept=".pdf,application/pdf" multiple onchange="handleCasemixPdfUpload(event)" class="hidden" />
              <i data-lucide="files" class="w-3.5 h-3.5"></i>
              <span>Pilih File PDF</span>
            </label>
            <label class="ios-btn sec-btn py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5">
              <input type="file" webkitdirectory directory multiple onchange="handleCasemixPdfUpload(event)" class="hidden" />
              <i data-lucide="folder-up" class="w-3.5 h-3.5 text-teal-600"></i>
              <span>1 Folder</span>
            </label>
          </div>
        </div>

        <div class="lg:col-span-2 glass-card no-lift rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div>
            <span class="text-xs font-bold block" style="color: var(--text-primary)">2. Simpan Hasil Audit & Berkas PDF ke Google Drive (Opsional)</span>
            <span class="text-[11px]" style="color: var(--text-muted)">Cek hasil audit di bawah terlebih dahulu, lalu beri nama project agar tersimpan permanen di Dashboard CP</span>
          </div>
          <div class="flex flex-col sm:flex-row gap-2">
            <input type="text" id="cp-project-name-input" placeholder="Contoh: CP BP TW III 2026 atau CP Minggu 2 Des 2026..." class="search-box flex-1 px-3.5 py-2.5 text-xs rounded-xl focus:outline-none" />
            <button onclick="saveCurrentAuditToDrive()" ${cpState.isSavingProject || cpState.auditResults.length === 0 ? 'disabled' : ''} class="ios-btn px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0">
              <i data-lucide="save" class="w-4 h-4"></i>
              <span>${cpState.isSavingProject ? 'Menyimpan...' : 'Simpan Project & Berkas'}</span>
            </button>
          </div>
        </div>
      </div>
    `}

    <!-- Kartu Statistik Hasil Audit Saat Ini -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="glass-card no-lift rounded-3xl p-5">
        <span class="text-xs font-semibold" style="color: var(--text-muted)">Persentase Kepatuhan CP</span>
        <div class="my-1.5 flex items-baseline gap-2">
          <span class="text-3xl font-extrabold text-emerald-600">${overallCompliance}%</span>
          <span class="text-xs font-semibold" style="color: var(--text-muted)">(${patuhCount}/${validCases.length} berkas)</span>
        </div>
        <span class="text-[11px] text-emerald-600 font-medium">Target Standar Mutu: ≥ ${CP_TARGET_PCT}%</span>
      </div>
      <div class="glass-card no-lift rounded-3xl p-5">
        <span class="text-xs font-semibold" style="color: var(--text-muted)">Masuk Kategori CP</span>
        <div class="text-3xl font-extrabold my-1.5" style="color: var(--text-primary)">${validCases.length}</div>
        <span class="text-[11px]" style="color: var(--text-muted)">Diagnosa primer maupun sekunder</span>
      </div>
      <div class="glass-card no-lift rounded-3xl p-5">
        <span class="text-xs font-semibold" style="color: var(--text-muted)">Bukan Kategori CP</span>
        <div class="text-3xl font-extrabold text-amber-500 my-1.5">${excludedCount}</div>
        <span class="text-[11px]" style="color: var(--text-muted)">Tidak ada diagnosa CP di berkas</span>
      </div>
    </div>

    ${(cpState.isProcessingPdf || cpState.isSavingProject) ? `
      <div class="glass-card no-lift rounded-2xl p-4 flex items-center gap-3 border border-teal-500/30">
        <div class="w-5 h-5 border-2 border-teal-500 border-t-transparent rounded-full animate-spin shrink-0"></div>
        <span class="text-xs font-semibold" style="color: var(--text-primary)">${cpState.progressText}</span>
      </div>
    ` : ''}

    <!-- Tabel Rincian Pasien -->
    <div class="glass-card no-lift rounded-3xl overflow-hidden">
      <div class="p-5 border-b border-slate-200/50 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-sm font-bold" style="color: var(--text-primary)">Rincian Audit Berkas PDF Pasien Rawat Inap</h3>
          <p class="text-xs" style="color: var(--text-muted)">Mencocokkan diagnosa primer & sekunder terhadap 6 tab CP serta Master Penunjang RS</p>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${[
            { key: 'ALL', label: `Semua (${cpState.auditResults.length})` },
            { key: 'PATUH', label: `Patuh CP (${patuhCount})` },
            { key: 'TIDAK_PATUH', label: `Tidak Patuh (${validCases.length - patuhCount})` },
            { key: 'EXCLUDED', label: `Bukan CP (${excludedCount})` }
          ].map(tab => `
            <button onclick="cpState.filterStatus='${tab.key}'; renderCpWorkspace();" class="px-3 py-1.5 rounded-xl text-xs font-semibold transition ${cpState.filterStatus === tab.key ? 'bg-teal-600 text-white' : 'sec-btn'}">
              ${tab.label}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-slate-200/50 text-[11px] uppercase" style="color: var(--text-muted)">
              <th class="py-3 px-4">No. RM / SEP / Berkas</th>
              <th class="py-3 px-4">Nama Pasien & DPJP</th>
              <th class="py-3 px-4">Diagnosa & Kategori CP</th>
              <th class="py-3 px-4">LOS</th>
              <th class="py-3 px-4">Skor</th>
              <th class="py-3 px-4">Status & Catatan Audit</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200/40">
            ${filteredList.length === 0 ? `
              <tr>
                <td colspan="6" class="py-10 text-center" style="color: var(--text-muted)">
                  Belum ada berkas PDF yang diaudit. Silakan pilih file PDF di atas.
                </td>
              </tr>
            ` : filteredList.map(item => {
              const badgeMap = {
                PATUH: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30',
                TIDAK_PATUH: 'bg-rose-500/15 text-rose-700 border-rose-500/30',
                EXCLUDED: 'bg-slate-500/15 text-slate-600 border-slate-500/30'
              };
              const rowBgMap = {
                PATUH: 'bg-emerald-500/15 hover:bg-emerald-500/20',
                TIDAK_PATUH: 'bg-rose-500/10 hover:bg-rose-500/15',
                EXCLUDED: 'hover:bg-slate-500/5'
              };
              const labelMap = {
                PATUH: 'Patuh CP',
                TIDAK_PATUH: 'Tidak Patuh',
                EXCLUDED: 'Bukan CP'
              };
              return `
                <tr class="transition-colors ${rowBgMap[item.status] || 'hover:bg-slate-500/5'}">
                  <td class="py-3 px-4 font-mono">
                    <div class="font-bold text-teal-700">RM: ${item.noRm}</div>
                    <div class="text-[10px]" style="color: var(--text-muted)">SEP: ${item.noSep}</div>
                    ${item.fileUrl ? `
                      <a href="${item.fileUrl}" target="_blank" class="inline-flex items-center gap-1 text-[10px] text-sky-600 hover:underline mt-0.5">
                        <i data-lucide="external-link" class="w-3 h-3"></i>
                        <span>${item.fileName}</span>
                      </a>
                    ` : `<div class="text-[10px] truncate max-w-[160px]" style="color: var(--text-muted)">${item.fileName}</div>`}
                  </td>
                  <td class="py-3 px-4">
                    <div class="font-bold" style="color: var(--text-primary)">${item.namaPasien}</div>
                    <div class="text-[11px]" style="color: var(--text-muted)">${item.dpjp}</div>
                  </td>
                  <td class="py-3 px-4">
                    <div class="font-semibold" style="color: var(--text-primary)">${item.diagUtama}</div>
                    <div class="text-[11px] text-teal-600 font-bold">${item.cpName}${item.matchSource && item.matchSource !== '-' ? ` (${item.matchSource})` : ''}</div>
                    ${item.diagSekunder ? `<div class="text-[10px] text-amber-600 mt-0.5">Sekunder: ${item.diagSekunder}</div>` : ''}
                  </td>
                  <td class="py-3 px-4 font-semibold">${item.losAktual ? item.losAktual + ' hr' : '-'}</td>
                  <td class="py-3 px-4 font-extrabold">${item.compliancePct !== null ? item.compliancePct + '%' : '-'}</td>
                  <td class="py-3 px-4 space-y-1">
                    <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badgeMap[item.status]}">${labelMap[item.status]}</span>
                    ${item.substitutions.map(s => `<div class="text-[11px] text-emerald-700 font-medium">✓ Substitusi setara: ${s}</div>`).join('')}
                    ${item.notes.map(n => `<div class="text-[11px]" style="color: var(--text-muted)">• ${n}</div>`).join('')}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}