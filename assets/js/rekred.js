let rekredState = {
  loading: false,
  updatedAt: '-',
  rootUrl: 'https://drive.google.com/drive/folders/1bSSmQm1zK4C9IkH1IvBOuFCC2fBeUrz0?usp=sharing',
  folders: [],
  rootFiles: [],
  activeFolderId: 'ALL',
  activeSubFolder: null,
  subFolderContents: null,
  searchQuery: ''
};

async function fetchRekredData(showToastManual = false) {
  if (!REKRED_API_URL || REKRED_API_URL.includes('TEMPEL_URL')) return;
  try {
    rekredState.loading = true;
    if (currentSection === 'rekred-workspace') renderRekredWorkspace();

    const res = await fetch(`${REKRED_API_URL}?action=tree&t=${Date.now()}`);
    const data = await res.json();
    if (data.success) {
      rekredState.updatedAt = data.updatedAt;
      rekredState.rootUrl = data.rootUrl || rekredState.rootUrl;
      rekredState.folders = data.folders || [];
      rekredState.rootFiles = data.rootFiles || [];

      if (rekredState.activeFolderId === 'ALL' && rekredState.folders.length > 0) {
        rekredState.activeFolderId = rekredState.folders[0].id;
      }

      if (rekredState.activeSubFolder) {
        const subRes = await fetch(`${REKRED_API_URL}?action=list&folderId=${encodeURIComponent(rekredState.activeSubFolder.id)}&t=${Date.now()}`);
        const subData = await subRes.json();
        if (subData.success) {
          rekredState.subFolderContents = subData;
        }
      }

      if (showToastManual) {
        showToast(`Direktori Google Drive berhasil diperbarui (${rekredState.folders.length} folder utama).`, 'teal');
      }
    }
  } catch (err) {
    console.error('Gagal memuat data Drive Rekredensialing:', err);
    if (showToastManual) showToast('Gagal menyinkronkan data dari Google Drive.', 'rose');
  } finally {
    rekredState.loading = false;
    if (currentSection === 'rekred-workspace') renderRekredWorkspace();
  }
}

function openRekredWorkspace() {
  selectSection('rekred-workspace');
  fetchRekredData(false);
}

function selectRekredMainFolder(folderId) {
  rekredState.activeFolderId = folderId;
  rekredState.activeSubFolder = null;
  rekredState.subFolderContents = null;
  rekredState.searchQuery = '';
  renderRekredWorkspace();
}

async function openRekredSubFolder(subFolderId, subFolderName) {
  rekredState.loading = true;
  rekredState.activeSubFolder = { id: subFolderId, name: subFolderName };
  renderRekredWorkspace();
  try {
    const res = await fetch(`${REKRED_API_URL}?action=list&folderId=${encodeURIComponent(subFolderId)}`);
    const data = await res.json();
    if (data.success) {
      rekredState.subFolderContents = data;
    }
  } catch (err) {
    console.error('Gagal membuka subfolder:', err);
    showToast('Gagal memuat isi subfolder.', 'rose');
  } finally {
    rekredState.loading = false;
    renderRekredWorkspace();
  }
}

function getFileIconMeta(mimeType = '', fileName = '') {
  const m = mimeType.toLowerCase();
  const n = fileName.toLowerCase();
  if (m.includes('pdf') || n.endsWith('.pdf')) return { icon: 'file-text', color: 'text-rose-600 bg-rose-500/10', label: 'PDF' };
  if (m.includes('spreadsheet') || m.includes('excel') || n.endsWith('.xlsx') || n.endsWith('.xls')) return { icon: 'file-spreadsheet', color: 'text-emerald-600 bg-emerald-500/10', label: 'Excel / Sheet' };
  if (m.includes('document') || m.includes('word') || n.endsWith('.docx') || n.endsWith('.doc')) return { icon: 'file-type-2', color: 'text-sky-600 bg-sky-500/10', label: 'Word / Docs' };
  if (m.includes('presentation') || n.endsWith('.pptx')) return { icon: 'presentation', color: 'text-amber-600 bg-amber-500/10', label: 'Slide' };
  if (m.includes('image') || /\.(jpg|jpeg|png|webp)$/.test(n)) return { icon: 'image', color: 'text-purple-600 bg-purple-500/10', label: 'Gambar' };
  return { icon: 'file', color: 'text-slate-600 bg-slate-500/10', label: 'Dokumen' };
}

function openRekredFileModal(fileId, fileName, fileUrl) {
  modal.classList.remove('hidden');
  modalTitle.textContent = fileName;
  modalExtLink.href = fileUrl;
  modalExtLink.classList.remove('hidden');

  const previewUrl = `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
  modalBody.innerHTML = `<iframe src="${previewUrl}" class="w-full h-[78vh] border-0 bg-white" allow="autoplay"></iframe>`;
  lucide.createIcons();
}

function renderRekredWorkspace() {
  const activeMain = rekredState.folders.find(f => f.id === rekredState.activeFolderId) || rekredState.folders[0];
  const currentView = rekredState.activeSubFolder && rekredState.subFolderContents
    ? rekredState.subFolderContents
    : activeMain;

  const q = (rekredState.searchQuery || '').toLowerCase().trim();

  const sidebarFoldersHtml = rekredState.folders.map(f => {
    const isSelected = activeMain && activeMain.id === f.id;
    return `<button type="button" onclick="selectRekredMainFolder('${f.id}')" class="w-full text-left px-3.5 py-3 rounded-2xl transition-all flex items-start justify-between gap-2.5 cursor-pointer ${isSelected ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20' : 'hover:bg-slate-500/10'}" style="${isSelected ? '' : 'color: var(--text-primary)'}">
      <div class="flex items-start gap-2.5 min-w-0">
        <i data-lucide="${isSelected ? 'folder-open' : 'folder'}" class="w-4 h-4 mt-0.5 shrink-0 ${isSelected ? 'text-amber-200' : 'text-amber-500'}"></i>
        <div class="min-w-0">
          <p class="text-xs font-bold leading-snug break-words">${f.name}</p>
          <p class="text-[10px] mt-0.5 ${isSelected ? 'text-teal-100' : ''}" style="${isSelected ? '' : 'color: var(--text-muted)'}">Diubah: ${f.lastUpdated}</p>
        </div>
      </div>
      <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-500/15'}" style="${isSelected ? '' : 'color: var(--text-secondary)'}">${f.totalItems}</span>
    </button>`;
  }).join('');

  let contentItemsHtml = '';
  if (rekredState.loading && !currentView) {
    contentItemsHtml = `<div class="p-12 text-center"><i data-lucide="refresh-cw" class="w-6 h-6 animate-spin mx-auto text-teal-600 mb-2"></i><p class="text-sm font-bold" style="color: var(--text-primary)">Menyinkronkan folder Google Drive...</p></div>`;
  } else if (!currentView) {
    contentItemsHtml = `<div class="p-12 text-center"><p class="text-sm font-bold" style="color: var(--text-primary)">Belum ada folder yang dimuat.</p><p class="text-xs mt-1" style="color: var(--text-muted)">Pastikan REKRED_API_URL sudah terhubung ke Web App Apps Script.</p></div>`;
  } else {
    const subFolders = (currentView.subFolders || []).filter(sf => !q || sf.name.toLowerCase().includes(q));
    const files = (currentView.files || []).filter(fl => !q || fl.name.toLowerCase().includes(q));

    const subFolderCards = subFolders.map(sf => `
      <div onclick="openRekredSubFolder('${sf.id}', '${sf.name.replace(/'/g, "\\'")}')" class="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:border-amber-400/50 transition">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
            <i data-lucide="folder" class="w-4 h-4"></i>
          </div>
          <div class="min-w-0">
            <p class="text-xs font-bold truncate" style="color: var(--text-primary)">${sf.name}</p>
            <p class="text-[10px]" style="color: var(--text-muted)">Subfolder &bull; Diubah ${sf.lastUpdated}</p>
          </div>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 shrink-0" style="color: var(--text-muted)"></i>
      </div>
    `).join('');

    const fileRows = files.map(fl => {
      const meta = getFileIconMeta(fl.mimeType, fl.name);
      const safeName = fl.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const safeUrl = fl.url.replace(/'/g, "\\'");

      return `<tr class="border-b border-slate-300/40 hover:bg-slate-500/5 transition">
        <td class="p-3">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-xl ${meta.color} flex items-center justify-center shrink-0">
              <i data-lucide="${meta.icon}" class="w-4 h-4"></i>
            </div>
            <div class="min-w-0">
              <button type="button" onclick="openRekredFileModal('${fl.id}', '${safeName}', '${safeUrl}')" class="text-left text-xs font-bold hover:text-teal-600 transition block truncate max-w-md cursor-pointer" style="color: var(--text-primary)">${fl.name}</button>
              <span class="text-[10px] font-semibold" style="color: var(--text-muted)">${meta.label} &bull; ${fl.owner}</span>
            </div>
          </div>
        </td>
        <td class="p-3 text-xs text-center font-medium hidden sm:table-cell" style="color: var(--text-secondary)">${fl.lastUpdated}</td>
        <td class="p-3 text-xs text-center font-medium hidden md:table-cell" style="color: var(--text-muted)">${fl.size}</td>
        <td class="p-3 text-right">
          <button type="button" onclick="openRekredFileModal('${fl.id}', '${safeName}', '${safeUrl}')" class="ios-btn sec-btn px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 hover:text-teal-600 cursor-pointer">
            <i data-lucide="eye" class="w-3 h-3"></i><span>Buka</span>
          </button>
        </td>
      </tr>`;
    }).join('');

    contentItemsHtml = `
      ${subFolders.length > 0 ? `<div class="mb-5"><p class="text-[11px] font-extrabold uppercase tracking-wider mb-2.5" style="color: var(--text-muted)">Subfolder (${subFolders.length})</p><div class="grid grid-cols-1 md:grid-cols-2 gap-3">${subFolderCards}</div></div>` : ''}
      <div>
        <p class="text-[11px] font-extrabold uppercase tracking-wider mb-2.5" style="color: var(--text-muted)">Daftar Dokumen (${files.length})</p>
        ${files.length === 0 ? `<div class="rounded-2xl border border-dashed border-slate-300/60 p-8 text-center"><p class="text-xs font-semibold" style="color: var(--text-muted)">${subFolders.length > 0 ? 'Semua berkas berada di dalam subfolder di atas.' : 'Tidak ada dokumen di dalam folder ini.'}</p></div>` : `
        <div class="overflow-x-auto rounded-2xl border border-slate-300/40">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-500/10 text-[10px] font-extrabold uppercase tracking-wider" style="color: var(--text-muted)">
                <th class="p-3">Nama Dokumen</th>
                <th class="p-3 text-center hidden sm:table-cell">Tanggal Diubah</th>
                <th class="p-3 text-center hidden md:table-cell">Ukuran</th>
                <th class="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>${fileRows}</tbody>
          </table>
        </div>`}
      </div>
    `;
  }

  const backButtonSection = 'kredensialing';

  workspaceEl.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div class="flex flex-wrap items-center gap-2">
        <button onclick="selectSection('${backButtonSection}')" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5"><i data-lucide="arrow-left" class="w-3.5 h-3.5"></i><span>Kembali</span></button>
        <button onclick="fetchRekredData(true)" class="ios-btn px-4 py-2 rounded-2xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 shadow-md shadow-teal-600/20 flex items-center gap-1.5"><i data-lucide="refresh-cw" class="w-3.5 h-3.5 ${rekredState.loading ? 'animate-spin' : ''}"></i><span>${rekredState.loading ? 'Menyinkronkan...' : 'Sinkronkan Drive'}</span></button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-[11px] font-semibold px-3 py-1.5 rounded-2xl theme-switcher" style="color: var(--text-muted)">Sync: ${rekredState.updatedAt} WIB</span>
        <a href="${currentView?.url || currentView?.folderUrl || rekredState.rootUrl}" target="_blank" class="ios-btn sec-btn px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5"><i data-lucide="hard-drive" class="w-3.5 h-3.5 text-amber-500"></i><span>Buka Folder di Drive</span></a>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div class="lg:col-span-4 glass-card no-lift rounded-3xl p-4">
        <div class="flex items-center justify-between px-2 pb-3 mb-3 border-b border-slate-300/40">
          <span class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--text-primary)">Folder Re-Kredensialing</span>
          <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600">${rekredState.folders.length} Folder</span>
        </div>
        <div class="space-y-1.5">
          ${sidebarFoldersHtml || `<p class="text-xs p-4 text-center" style="color: var(--text-muted)">Memuat daftar folder...</p>`}
        </div>
      </div>

      <div class="lg:col-span-8 glass-card no-lift rounded-3xl p-5">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-300/40">
          <div>
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-bold">
              <span style="color: var(--text-muted)">REKREDENSIALING 2026</span>
              ${activeMain ? `<i data-lucide="chevron-right" class="w-3.5 h-3.5" style="color: var(--text-muted)"></i><button onclick="selectRekredMainFolder('${activeMain.id}')" class="hover:underline ${!rekredState.activeSubFolder ? 'text-teal-600' : ''}" style="${rekredState.activeSubFolder ? 'color: var(--text-primary)' : ''}">${activeMain.name}</button>` : ''}
              ${rekredState.activeSubFolder ? `<i data-lucide="chevron-right" class="w-3.5 h-3.5" style="color: var(--text-muted)"></i><span class="text-teal-600">${rekredState.activeSubFolder.name}</span>` : ''}
            </div>
          </div>
          <div class="relative w-full sm:w-64">
            <i data-lucide="search" class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2" style="color: var(--text-muted)"></i>
            <input type="text" value="${rekredState.searchQuery}" oninput="rekredState.searchQuery=this.value; renderRekredWorkspace()" placeholder="Cari file di folder ini..." class="form-input w-full pl-8 pr-3 py-1.5 rounded-xl text-xs font-medium">
          </div>
        </div>

        ${contentItemsHtml}
      </div>
    </div>
  `;
  lucide.createIcons();
}