// ============================================================================
// MODUL EXPLORER GOOGLE DRIVE TERPISAH: PERIZINAN & LEGALITAS RS (3 LAMAN)
// ============================================================================
const PERIZINAN_MODULES = {
  'izin-rs': {
    get folderId() { return PERIZINAN_FOLDER_IDS['izin-rs']; },
    title: 'Izin Operasional & Sertifikat Standar RS',
    badge: 'Dokumen Vital • OSS RBA & Kemenkes',
    desc: 'Arsip NIB, Izin Operasional RS Cikarang Medika, Izin IPAL/Limbah B3, dan Sertifikat Laik Fungsi (SLF).',
    sidebarHeader: 'FOLDER IZIN & LEGALITAS RS'
  },
  'str-sip': {
    get folderId() { return PERIZINAN_FOLDER_IDS['str-sip']; },
    title: 'Database STR & SIP Tenaga Kesehatan',
    badge: 'SDM & Legal • Izin Praktik',
    desc: 'Arsip scan STR seumur hidup serta SIP Dokter, Perawat, Bidan, Apoteker, dan Nakes lainnya.',
    sidebarHeader: 'FOLDER STR & SIP NAKES'
  },
  'kalibrasi': {
    get folderId() { return PERIZINAN_FOLDER_IDS['kalibrasi']; },
    title: 'Sertifikat Kalibrasi & Izin Alat Medis',
    badge: 'IPSRS / MFK • BPFK & BAPETEN',
    desc: 'Sertifikat kalibrasi alkes tahunan, uji kesesuaian radiologi, izin BAPETEN X-Ray, dan inspeksi K3.',
    sidebarHeader: 'FOLDER KALIBRASI & ALKES'
  }
};

let perizinanState = {
  activeModuleKey: 'izin-rs',
  rootFolders: [],
  activeRootId: null,
  breadcrumbs: [],
  subfolders: [],
  files: [],
  searchQuery: '',
  loading: false,
  lastSync: '-'
};

window.openPerizinanWorkspace = async function(moduleKey = 'izin-rs') {
  const mod = PERIZINAN_MODULES[moduleKey] || PERIZINAN_MODULES['izin-rs'];
  perizinanState.activeModuleKey = moduleKey;
  perizinanState.rootFolders = [];
  perizinanState.activeRootId = null;
  perizinanState.breadcrumbs = [];
  perizinanState.subfolders = [];
  perizinanState.files = [];
  perizinanState.searchQuery = '';

  currentSection = 'perizinan-workspace';
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.classList.toggle('active', el.dataset.nav === 'perizinan');
  });
  document.getElementById('breadcrumb-current').textContent = mod.title;
  document.getElementById('section-badge').textContent = mod.badge;
  document.getElementById('section-title').textContent = mod.title;
  document.getElementById('section-desc').textContent = mod.desc;
  document.getElementById('global-search-wrapper').style.display = 'none';
  toggleSidebar(false);

  await fetchPerizinanFolder(mod.folderId, true);
};

async function fetchPerizinanFolder(folderId, isRootInit = false) {
  perizinanState.loading = true;
  renderPerizinanWorkspace();

  try {
    const url = `${PERIZINAN_API_URL}?folderId=${encodeURIComponent(folderId)}`;
    const res = await fetch(url);
    const data = await res.json();

    if (!data.success) throw new Error(data.error || 'Gagal membaca folder Google Drive');

    const now = new Date();
    const tgl = now.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const jam = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    perizinanState.lastSync = `${tgl} || ${jam} WIB`;

    if (isRootInit) {
      perizinanState.rootFolders = (data.folders || []).sort((a, b) => a.name.localeCompare(b.name));
      perizinanState.files = (data.files || []).sort((a, b) => a.name.localeCompare(b.name));
      perizinanState.subfolders = [];

      if (perizinanState.rootFolders.length > 0) {
        const first = perizinanState.rootFolders[0];
        await selectPerizinanRootFolder(first.id, first.name);
        return;
      } else {
        const mod = PERIZINAN_MODULES[perizinanState.activeModuleKey];
        perizinanState.activeRootId = mod.folderId;
        perizinanState.breadcrumbs = [];
      }
    } else {
      perizinanState.subfolders = (data.folders || []).sort((a, b) => a.name.localeCompare(b.name));
      perizinanState.files = (data.files || []).sort((a, b) => a.name.localeCompare(b.name));
    }
  } catch (err) {
    console.error('Perizinan Drive Error:', err);
    showToast('Gagal sinkronisasi Drive: ' + err.message, 'rose');
  } finally {
    perizinanState.loading = false;
    renderPerizinanWorkspace();
  }
}

async function selectPerizinanRootFolder(folderId, folderName) {
  perizinanState.activeRootId = folderId;
  perizinanState.breadcrumbs = [{ id: folderId, name: folderName }];
  perizinanState.searchQuery = '';
  await fetchPerizinanFolder(folderId, false);
}

async function enterPerizinanSubfolder(folderId, folderName) {
  const existingIdx = perizinanState.breadcrumbs.findIndex(b => b.id === folderId);
  if (existingIdx !== -1) {
    perizinanState.breadcrumbs = perizinanState.breadcrumbs.slice(0, existingIdx + 1);
  } else {
    perizinanState.breadcrumbs.push({ id: folderId, name: folderName });
  }
  perizinanState.searchQuery = '';
  await fetchPerizinanFolder(folderId, false);
}

async function syncCurrentPerizinanFolder() {
  const mod = PERIZINAN_MODULES[perizinanState.activeModuleKey];
  const currentCrumb = perizinanState.breadcrumbs[perizinanState.breadcrumbs.length - 1];
  if (!currentCrumb) {
    await fetchPerizinanFolder(mod.folderId, true);
  } else {
    await fetchPerizinanFolder(currentCrumb.id, false);
  }
  showToast(`Folder ${mod.title} disinkronkan!`, 'teal');
}

function previewPerizinanFile(fileId, fileName, webViewLink) {
  modal.classList.remove('hidden');
  modalTitle.textContent = fileName;
  modalExtLink.href = webViewLink || `https://drive.google.com/file/d/${fileId}/view`;
  modalExtLink.classList.remove('hidden');
  modalBody.innerHTML = `<iframe src="https://drive.google.com/file/d/${fileId}/preview" class="w-full h-[78vh] border-0 bg-slate-100"></iframe>`;
}

function renderPerizinanWorkspace() {
  const mod = PERIZINAN_MODULES[perizinanState.activeModuleKey] || PERIZINAN_MODULES['izin-rs'];
  const driveUrl = `https://drive.google.com/drive/folders/${mod.folderId}`;
  const q = perizinanState.searchQuery.toLowerCase();
  const filteredSubfolders = perizinanState.subfolders.filter(f => f.name.toLowerCase().includes(q));
  const filteredFiles = perizinanState.files.filter(f => f.name.toLowerCase().includes(q));

  const topBarHtml = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div class="flex flex-wrap items-center gap-2">
        <button onclick="selectSection('perizinan')" class="ios-btn sec-btn px-4 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
          <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
          <span>Kembali ke Perizinan &amp; Legalitas</span>
        </button>
        <button onclick="syncCurrentPerizinanFolder()" class="ios-btn px-4 py-2 rounded-2xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 shadow-md shadow-teal-600/20 flex items-center gap-1.5">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5 ${perizinanState.loading ? 'animate-spin' : ''}"></i>
          <span>${perizinanState.loading ? 'Menyinkronkan...' : 'Sinkronkan Drive'}</span>
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span class="px-3.5 py-2 rounded-2xl theme-switcher text-[11px] font-semibold" style="color: var(--text-secondary)">
          Sync: ${perizinanState.lastSync}
        </span>
        <a href="${driveUrl}" target="_blank" class="ios-btn sec-btn px-4 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5">
          <i data-lucide="folder-open" class="w-3.5 h-3.5 text-amber-500"></i>
          <span>Buka Folder di Drive</span>
        </a>
      </div>
    </div>
  `;

  const hasLeftFolders = perizinanState.rootFolders.length > 0;

  const leftSidebarHtml = perizinanState.rootFolders.map(folder => {
    const isActive = folder.id === perizinanState.activeRootId;
    const countBadge = folder.itemCount !== undefined ? `<span class="text-[10px] px-2 py-0.5 rounded-full font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-500/10 text-slate-500'}">${folder.itemCount}</span>` : '';
    return `
      <button onclick="selectPerizinanRootFolder('${folder.id}', '${folder.name.replace(/'/g, "\\'")}')" class="w-full text-left p-3.5 rounded-2xl transition flex items-start justify-between gap-2.5 ${isActive ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/25' : 'hover:bg-slate-500/10'}">
        <div class="flex items-start gap-2.5 min-w-0">
          <i data-lucide="folder" class="w-4 h-4 shrink-0 mt-0.5 ${isActive ? 'text-white' : 'text-amber-500'}"></i>
          <div class="min-w-0">
            <p class="text-xs font-bold uppercase leading-snug break-words" style="${isActive ? 'color:#fff' : 'color:var(--text-primary)'}">${folder.name}</p>
            <p class="text-[10px] mt-1 ${isActive ? 'text-teal-100' : ''}" style="${isActive ? '' : 'color:var(--text-muted)'}">Diubah: ${folder.modifiedTime || '-'}</p>
          </div>
        </div>
        ${countBadge}
      </button>
    `;
  }).join('');

  const breadcrumbHtml = [
    `<button onclick="fetchPerizinanFolder('${mod.folderId}', true)" class="hover:underline font-bold text-teal-600">${mod.title.toUpperCase()}</button>`,
    ...perizinanState.breadcrumbs.map((crumb, idx) => {
      const isLast = idx === perizinanState.breadcrumbs.length - 1;
      return `<span class="opacity-40 mx-1">&gt;</span><button onclick="enterPerizinanSubfolder('${crumb.id}', '${crumb.name.replace(/'/g, "\\'")}')" class="${isLast ? 'font-extrabold' : 'hover:underline font-semibold'}" style="color: ${isLast ? 'var(--text-primary)' : 'var(--text-accent)'}">${crumb.name.toUpperCase()}</button>`;
    })
  ].join('');

  const subfoldersGridHtml = filteredSubfolders.map(sf => `
    <button onclick="enterPerizinanSubfolder('${sf.id}', '${sf.name.replace(/'/g, "\\'")}')" class="p-3.5 rounded-2xl border border-slate-400/20 bg-slate-500/5 hover:bg-teal-500/10 hover:border-teal-500/30 transition flex items-center justify-between gap-3 text-left group">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
          <i data-lucide="folder" class="w-4 h-4"></i>
        </div>
        <div class="min-w-0">
          <p class="text-xs font-bold uppercase truncate group-hover:text-teal-600" style="color: var(--text-primary)">${sf.name}</p>
          <p class="text-[10px] mt-0.5 truncate" style="color: var(--text-muted)">Subfolder • Diubah ${sf.modifiedTime || '-'}</p>
        </div>
      </div>
      <i data-lucide="chevron-right" class="w-4 h-4 shrink-0 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition"></i>
    </button>
  `).join('');

  const filesListHtml = filteredFiles.map(file => `
    <div class="p-3.5 rounded-2xl border border-slate-400/20 bg-white/60 dark:bg-slate-900/40 hover:border-teal-500/30 transition flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0 flex-1">
        <div class="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 flex items-center justify-center shrink-0">
          <i data-lucide="file-text" class="w-4 h-4"></i>
        </div>
        <div class="min-w-0">
          <p class="text-xs font-bold truncate" style="color: var(--text-primary)">${file.name}</p>
          <p class="text-[10px] mt-0.5" style="color: var(--text-muted)">Diubah ${file.modifiedTime || '-'} ${file.size ? '• ' + file.size : ''}</p>
        </div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button onclick="previewPerizinanFile('${file.id}', '${file.name.replace(/'/g, "\\'")}', '${file.webViewLink || ''}')" class="ios-btn px-3 py-1.5 rounded-xl bg-teal-600 text-white text-[11px] font-bold hover:bg-teal-700 flex items-center gap-1">
          <i data-lucide="eye" class="w-3.5 h-3.5"></i>
          <span>Pratinjau</span>
        </button>
        <a href="${file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`}" target="_blank" class="ios-btn sec-btn p-1.5 rounded-xl" title="Buka di Google Drive">
          <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        </a>
      </div>
    </div>
  `).join('');

  workspaceEl.innerHTML = `
    ${topBarHtml}
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      ${hasLeftFolders ? `
        <div class="lg:col-span-4 glass-card no-lift rounded-3xl p-5">
          <div class="flex items-center justify-between pb-3 mb-3 card-divider">
            <span class="text-[11px] font-extrabold uppercase tracking-wider" style="color: var(--text-muted)">${mod.sidebarHeader}</span>
            <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600">${perizinanState.rootFolders.length} Folder</span>
          </div>
          <div class="space-y-2">
            ${leftSidebarHtml}
          </div>
        </div>
      ` : ''}

      <div class="${hasLeftFolders ? 'lg:col-span-8' : 'lg:col-span-12'} glass-card no-lift rounded-3xl p-6">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 card-divider text-[11px]">
          <div class="flex flex-wrap items-center">${breadcrumbHtml}</div>
        </div>

        <div class="relative mb-5">
          <i data-lucide="search" class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style="color: var(--text-muted)"></i>
          <input
            type="text"
            value="${perizinanState.searchQuery.replace(/"/g, '&quot;')}"
            oninput="perizinanState.searchQuery=this.value; renderPerizinanWorkspace()"
            placeholder="Cari file atau subfolder di sini..."
            class="search-box w-full pl-10 pr-4 py-2.5 text-xs rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500/40"
          />
        </div>

        ${perizinanState.loading ? `
          <div class="py-12 text-center">
            <div class="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p class="text-xs font-bold" style="color: var(--text-muted)">Memuat isi folder Google Drive...</p>
          </div>
        ` : `
          ${filteredSubfolders.length > 0 ? `
            <div class="mb-6">
              <p class="text-[11px] font-extrabold uppercase tracking-wider mb-3" style="color: var(--text-muted)">SUBFOLDER (${filteredSubfolders.length})</p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${subfoldersGridHtml}</div>
            </div>
          ` : ''}

          <div>
            <p class="text-[11px] font-extrabold uppercase tracking-wider mb-3" style="color: var(--text-muted)">DAFTAR DOKUMEN (${filteredFiles.length})</p>
            ${filteredFiles.length > 0 ? `<div class="space-y-2.5">${filesListHtml}</div>` : '<p class="text-xs opacity-60 italic">Belum ada dokumen file di dalam folder ini.</p>'}
          </div>
        `}
      </div>
    </div>
  `;

  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ root: workspaceEl });
  }
}