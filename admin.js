/* ============================================================
   MIO DESIGN — Admin CMS JavaScript
   Full CRUD for Clients, Projects, Media, Stats
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  // State
  let currentView = 'clients';
  let editingClientId = null;
  let editingProjectId = null;
  let projectTags = [];

  // --- Navigation ---
  document.querySelectorAll('.sidebar__link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const view = link.dataset.view;
      switchView(view);
    });
  });

  function switchView(view) {
    currentView = view;
    document.querySelectorAll('.sidebar__link').forEach(l => l.classList.remove('active'));
    document.querySelector(`.sidebar__link[data-view="${view}"]`)?.classList.add('active');

    document.getElementById('view-clients').style.display = view === 'clients' ? '' : 'none';
    document.getElementById('view-client-editor').style.display = view === 'client-editor' ? '' : 'none';
    document.getElementById('view-project-editor').style.display = view === 'project-editor' ? '' : 'none';
    document.getElementById('view-site').style.display = view === 'site' ? '' : 'none';

    if (view === 'clients') renderClientsList();
    if (view === 'site') loadSiteSettings();
  }

  // --- Clients List ---
  function renderClientsList() {
    const data = getCMSData();
    const container = document.getElementById('clientsList');
    const clients = data.clients.sort((a, b) => (a.order || 99) - (b.order || 99));

    if (clients.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No clients yet. Add your first client.</p></div>';
      return;
    }

    container.innerHTML = clients.map(c => {
      const projCount = c.projects ? c.projects.length : 0;
      return `
        <div class="item-row">
          <div class="item-row__info">
            <div class="item-row__name">${esc(c.name)}</div>
            <div class="item-row__sub">${esc(c.industry || 'No industry')} · ${projCount} project${projCount !== 1 ? 's' : ''}</div>
          </div>
          <div class="item-row__actions">
            <button class="btn btn-ghost btn-sm" onclick="editClient('${c.id}')">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="confirmDeleteClient('${c.id}', '${esc(c.name)}')">Delete</button>
          </div>
        </div>`;
    }).join('');
  }

  // Expose to onclick
  window.editClient = function(clientId) {
    editingClientId = clientId;
    const data = getCMSData();
    const client = data.clients.find(c => c.id === clientId);
    if (!client) return;

    document.getElementById('ceId').value = client.id;
    document.getElementById('ceName').value = client.name || '';
    document.getElementById('ceIndustry').value = client.industry || '';
    document.getElementById('ceLogoUrl').value = client.logo || '';
    document.getElementById('ceTitle').textContent = 'Edit: ' + client.name;

    renderProjectsList(client);
    switchView('client-editor');
  };

  window.confirmDeleteClient = function(clientId, name) {
    showConfirm('Delete Client', `Delete "${name}" and all its projects?`, () => {
      deleteClient(clientId);
      renderClientsList();
      toast('Client deleted');
    });
  };

  // Add Client
  document.getElementById('addClientBtn').addEventListener('click', () => {
    editingClientId = null;
    document.getElementById('ceId').value = '';
    document.getElementById('ceName').value = '';
    document.getElementById('ceIndustry').value = '';
    document.getElementById('ceLogoUrl').value = '';
    document.getElementById('ceTitle').textContent = 'New Client';
    document.getElementById('projectsList').innerHTML = '<div class="empty-state"><p>Save the client first, then add projects.</p></div>';
    switchView('client-editor');
  });

  // Save Client
  document.getElementById('ceSave').addEventListener('click', () => {
    const name = document.getElementById('ceName').value.trim();
    if (!name) { toast('Client name is required'); return; }

    const clientData = {
      name,
      industry: document.getElementById('ceIndustry').value.trim(),
      logo: document.getElementById('ceLogoUrl').value.trim()
    };

    if (editingClientId) {
      updateClient(editingClientId, clientData);
      toast('Client updated');
    } else {
      const newClient = addClient(clientData);
      editingClientId = newClient.id;
      document.getElementById('ceId').value = newClient.id;
      toast('Client created');
    }
    document.getElementById('ceTitle').textContent = 'Edit: ' + name;
    renderProjectsList(getCMSData().clients.find(c => c.id === editingClientId));
  });

  // Logo upload
  document.getElementById('ceLogoFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const b64 = await fileToBase64(file);
      document.getElementById('ceLogoUrl').value = b64;
      toast('Logo uploaded');
    } catch (err) {
      toast('Upload failed');
    }
  });

  // Back to clients
  document.getElementById('ceBack').addEventListener('click', () => switchView('clients'));

  // --- Projects List ---
  function renderProjectsList(client) {
    const container = document.getElementById('projectsList');
    if (!client || !client.projects || client.projects.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No projects yet.</p></div>';
      return;
    }

    container.innerHTML = client.projects.map(p => {
      const mediaCount = p.media ? p.media.length : 0;
      return `
        <div class="item-row">
          <div class="item-row__info">
            <div class="item-row__name">${esc(p.title)}</div>
            <div class="item-row__sub">${esc(p.type || '')} ${p.year ? '· ' + p.year : ''} · ${mediaCount} media</div>
          </div>
          <div class="item-row__actions">
            <button class="btn btn-ghost btn-sm" onclick="editProject('${client.id}','${p.id}')">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="confirmDeleteProject('${client.id}','${p.id}','${esc(p.title)}')">Delete</button>
          </div>
        </div>`;
    }).join('');
  }

  // Add Project
  document.getElementById('addProjectBtn').addEventListener('click', () => {
    if (!editingClientId) { toast('Save the client first'); return; }
    editingProjectId = null;
    projectTags = [];
    document.getElementById('peClientId').value = editingClientId;
    document.getElementById('peId').value = '';
    document.getElementById('peProjectTitle').value = '';
    document.getElementById('peYear').value = '';
    document.getElementById('peType').value = '';
    document.getElementById('peBrief').value = '';
    document.getElementById('peDesc').value = '';
    document.getElementById('peTitle').textContent = 'New Project';
    renderTags();
    renderStatsEditor([]);
    renderMediaGrid([]);
    switchView('project-editor');
  });

  window.editProject = function(clientId, projectId) {
    editingClientId = clientId;
    editingProjectId = projectId;
    const data = getCMSData();
    const client = data.clients.find(c => c.id === clientId);
    const project = client?.projects?.find(p => p.id === projectId);
    if (!project) return;

    document.getElementById('peClientId').value = clientId;
    document.getElementById('peId').value = projectId;
    document.getElementById('peProjectTitle').value = project.title || '';
    document.getElementById('peYear').value = project.year || '';
    document.getElementById('peType').value = project.type || '';
    document.getElementById('peBrief').value = project.brief || '';
    document.getElementById('peDesc').value = project.description || '';
    document.getElementById('peTitle').textContent = 'Edit: ' + project.title;

    projectTags = [...(project.tags || [])];
    renderTags();
    renderStatsEditor(project.stats || []);
    renderMediaGrid(project.media || []);
    switchView('project-editor');
  };

  window.confirmDeleteProject = function(clientId, projectId, title) {
    showConfirm('Delete Project', `Delete "${title}"?`, () => {
      deleteProject(clientId, projectId);
      const client = getCMSData().clients.find(c => c.id === clientId);
      renderProjectsList(client);
      toast('Project deleted');
    });
  };

  // Save Project
  document.getElementById('peSave').addEventListener('click', () => {
    const clientId = document.getElementById('peClientId').value;
    const title = document.getElementById('peProjectTitle').value.trim();
    if (!title) { toast('Title is required'); return; }

    const projectData = {
      title,
      year: document.getElementById('peYear').value.trim(),
      type: document.getElementById('peType').value.trim(),
      brief: document.getElementById('peBrief').value.trim(),
      description: document.getElementById('peDesc').value.trim(),
      tags: [...projectTags],
      stats: collectStats()
    };

    if (editingProjectId) {
      updateProject(clientId, editingProjectId, projectData);
      toast('Project updated');
    } else {
      const newProj = addProject(clientId, projectData);
      editingProjectId = newProj.id;
      document.getElementById('peId').value = newProj.id;
      toast('Project created');
    }
    document.getElementById('peTitle').textContent = 'Edit: ' + title;
  });

  // Back to client
  document.getElementById('peBack').addEventListener('click', () => {
    if (editingClientId) {
      editClient(editingClientId);
    } else {
      switchView('clients');
    }
  });

  // --- Tags ---
  const tagField = document.getElementById('peTagField');
  tagField.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = tagField.value.trim().replace(/,$/, '');
      if (val && !projectTags.includes(val)) {
        projectTags.push(val);
        renderTags();
      }
      tagField.value = '';
    }
  });

  function renderTags() {
    const container = document.getElementById('peTagsInput');
    const pills = container.querySelectorAll('.tag-pill');
    pills.forEach(p => p.remove());
    const input = container.querySelector('input');
    projectTags.forEach((tag, i) => {
      const pill = document.createElement('span');
      pill.className = 'tag-pill';
      pill.innerHTML = `${esc(tag)} <button data-idx="${i}">&times;</button>`;
      pill.querySelector('button').addEventListener('click', () => {
        projectTags.splice(i, 1);
        renderTags();
      });
      container.insertBefore(pill, input);
    });
  }

  // --- Stats Editor ---
  function renderStatsEditor(stats) {
    const container = document.getElementById('statsEditor');
    container.innerHTML = stats.map((s, i) => `
      <div class="stat-edit-row">
        <input type="text" class="form-input" placeholder="Value (e.g. 5.2M)" value="${esc(s.value)}" data-stat-idx="${i}" data-field="value">
        <input type="text" class="form-input" placeholder="Label (e.g. Impressions)" value="${esc(s.label)}" data-stat-idx="${i}" data-field="label">
        <button class="btn btn-danger btn-sm" onclick="removeStat(${i})">×</button>
      </div>
    `).join('');
    if (stats.length === 0) {
      container.innerHTML = '<p style="font-size:.78rem;color:var(--text-dim);">No stats added.</p>';
    }
  }

  document.getElementById('addStatBtn').addEventListener('click', () => {
    const currentStats = collectStats();
    currentStats.push({ value: '', label: '' });
    renderStatsEditor(currentStats);
  });

  window.removeStat = function(idx) {
    const stats = collectStats();
    stats.splice(idx, 1);
    renderStatsEditor(stats);
  };

  function collectStats() {
    const rows = document.querySelectorAll('.stat-edit-row');
    return Array.from(rows).map(row => ({
      value: row.querySelector('[data-field="value"]').value.trim(),
      label: row.querySelector('[data-field="label"]').value.trim()
    })).filter(s => s.value || s.label);
  }

  // --- Media Upload ---
  const uploadArea = document.getElementById('uploadArea');
  const mediaInput = document.getElementById('mediaFileInput');

  uploadArea.addEventListener('click', () => mediaInput.click());
  uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.style.borderColor = 'var(--teal)'; });
  uploadArea.addEventListener('dragleave', () => { uploadArea.style.borderColor = ''; });
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = '';
    handleFiles(e.dataTransfer.files);
  });

  mediaInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
    mediaInput.value = '';
  });

  async function handleFiles(files) {
    if (!editingProjectId) {
      toast('Save the project first before uploading media');
      return;
    }

    for (const file of files) {
      try {
        // Check size (~5MB limit for localStorage)
        if (file.size > 5 * 1024 * 1024) {
          toast(`${file.name} is too large (max 5MB)`);
          continue;
        }

        const b64 = await fileToBase64(file);
        const type = getFileType(file);
        const mediaItem = {
          type,
          src: b64,
          caption: file.name.replace(/\.[^.]+$/, '')
        };
        addMedia(editingClientId, editingProjectId, mediaItem);
      } catch (err) {
        toast('Upload failed: ' + file.name);
      }
    }

    // Reload media grid
    const data = getCMSData();
    const client = data.clients.find(c => c.id === editingClientId);
    const project = client?.projects?.find(p => p.id === editingProjectId);
    renderMediaGrid(project?.media || []);
    toast('Media uploaded');
  }

  function renderMediaGrid(media) {
    const container = document.getElementById('mediaGrid');
    if (!media || media.length === 0) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = media.map(m => {
      let preview = '';
      if (m.type === 'image') {
        preview = `<img src="${esc(m.src)}" alt="${esc(m.caption || '')}">`;
      } else if (m.type === 'video') {
        preview = `<video src="${esc(m.src)}" muted preload="metadata"></video>`;
      } else {
        preview = `<div style="display:flex;align-items:center;justify-content:center;height:100%;flex-direction:column;gap:.3rem;"><span style="font-size:1.5rem;">📄</span><span style="font-size:.6rem;color:var(--text-dim);">PDF</span></div>`;
      }

      return `
        <div class="media-grid-item">
          ${preview}
          <span class="media-grid-item__type">${m.type}</span>
          ${m.caption ? `<div class="media-grid-item__caption">${esc(m.caption)}</div>` : ''}
          <div class="media-grid-item__overlay">
            <button class="btn btn-danger btn-sm" onclick="confirmDeleteMedia('${m.id}')">Delete</button>
          </div>
        </div>`;
    }).join('');
  }

  window.confirmDeleteMedia = function(mediaId) {
    showConfirm('Delete Media', 'Remove this media file?', () => {
      deleteMedia(editingClientId, editingProjectId, mediaId);
      const data = getCMSData();
      const client = data.clients.find(c => c.id === editingClientId);
      const project = client?.projects?.find(p => p.id === editingProjectId);
      renderMediaGrid(project?.media || []);
      toast('Media deleted');
    });
  };

  // --- Site Settings ---
  function loadSiteSettings() {
    const data = getCMSData();
    document.getElementById('ssTitle').value = data.siteConfig?.title || '';
    document.getElementById('ssTagline').value = data.siteConfig?.tagline || '';
    document.getElementById('ssSubtitle').value = data.siteConfig?.subtitle || '';
  }

  document.getElementById('ssSave').addEventListener('click', () => {
    updateSiteConfig({
      title: document.getElementById('ssTitle').value.trim(),
      tagline: document.getElementById('ssTagline').value.trim(),
      subtitle: document.getElementById('ssSubtitle').value.trim()
    });
    toast('Settings saved');
  });

  // --- Reset Data ---
  document.getElementById('resetDataBtn').addEventListener('click', (e) => {
    e.preventDefault();
    showConfirm('Reset All Data', 'This will restore all content to the original PPT defaults. All your changes will be lost.', () => {
      resetCMSData();
      renderClientsList();
      toast('Data reset to defaults');
    });
  });

  // --- Export ---
  document.getElementById('exportBtn').addEventListener('click', (e) => {
    e.preventDefault();
    const data = getCMSData();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mio-cms-data.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('Data exported');
  });

  // --- Import ---
  document.getElementById('importBtn').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('importFileInput').click();
  });

  document.getElementById('importFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (data.clients && data.siteConfig) {
        saveCMSData(data);
        renderClientsList();
        toast('Data imported successfully');
      } else {
        toast('Invalid data format');
      }
    } catch (err) {
      toast('Import failed: invalid JSON');
    }
    e.target.value = '';
  });

  // --- Confirm Dialog ---
  let confirmCallback = null;

  function showConfirm(title, msg, onOk) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMsg').textContent = msg;
    document.getElementById('confirmOverlay').classList.add('open');
    confirmCallback = onOk;
  }

  document.getElementById('confirmCancel').addEventListener('click', () => {
    document.getElementById('confirmOverlay').classList.remove('open');
    confirmCallback = null;
  });

  document.getElementById('confirmOk').addEventListener('click', () => {
    document.getElementById('confirmOverlay').classList.remove('open');
    if (confirmCallback) confirmCallback();
    confirmCallback = null;
  });

  // --- Toast ---
  function toast(msg) {
    const t = document.getElementById('adminToast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2000);
  }

  // --- Utility ---
  function esc(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // --- Init ---
  renderClientsList();
});
