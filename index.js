/* ============================================================
   MIO DESIGN MICROSITE V2 — Public Site Renderer
   Reads CMS data, renders clients/projects, lightbox, sharing
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const data = getCMSData();

  renderSiteConfig(data.siteConfig);
  renderServices(data.services);
  renderClients(data.clients);
  initScrollReveal();
  initNavbar();
  initSharing();
});

/* --- Render Site Config --- */
function renderSiteConfig(config) {
  const tag = document.getElementById('heroTag');
  const sub = document.getElementById('heroSub');
  if (tag && config.tagline) tag.innerHTML = config.tagline.replace(/\|/g, '&nbsp;|&nbsp;');
  if (sub && config.subtitle) sub.textContent = config.subtitle;
  if (config.title) document.title = config.title + ' — ' + config.tagline;
}

/* --- Render Services --- */
function renderServices(services) {
  const container = document.getElementById('servicesList');
  if (!container || !services) return;
  container.innerHTML = services.map(s => `
    <div class="svc-item sr">
      <h3>${esc(s.title)}</h3>
      <p>${esc(s.description)}</p>
    </div>
  `).join('');
}

/* --- Render Clients --- */
function renderClients(clients) {
  const grid = document.getElementById('clientsGrid');
  if (!grid) return;

  const sorted = [...clients].sort((a, b) => (a.order || 99) - (b.order || 99));

  grid.innerHTML = sorted.map(client => {
    const projCount = client.projects ? client.projects.length : 0;
    const logoHtml = client.logo
      ? `<img src="${esc(client.logo)}" alt="" class="client-card__logo">`
      : '';

    return `
      <div class="client-card sr" data-client-id="${esc(client.id)}">
        ${logoHtml}
        <div class="client-card__top">
          <div>
            <div class="client-card__name">${esc(client.name)}</div>
            <div class="client-card__industry">${esc(client.industry || '')}</div>
            <div class="client-card__count">${projCount} project${projCount !== 1 ? 's' : ''}</div>
          </div>
          <span class="client-card__arrow">→</span>
        </div>
      </div>
    `;
  }).join('');

  // Click handlers
  grid.querySelectorAll('.client-card').forEach(card => {
    card.addEventListener('click', () => {
      const clientId = card.dataset.clientId;
      const client = sorted.find(c => c.id === clientId);
      if (client && client.projects && client.projects.length > 0) {
        openClientProjects(client);
      }
    });
  });
}

/* --- Open Client Projects (show first project, with nav) --- */
function openClientProjects(client) {
  if (!client.projects || client.projects.length === 0) return;

  // For single project, open directly. For multiple, show first with navigation
  let currentIdx = 0;

  function showProject(idx) {
    const project = client.projects[idx];
    const overlay = document.getElementById('projectOverlay');
    const modal = document.getElementById('projectModal');

    document.getElementById('pmTitle').textContent = project.title;
    document.getElementById('pmType').textContent = project.type || 'Project';
    document.getElementById('pmYear').textContent = project.year || '';
    document.getElementById('pmBrief').textContent = project.brief || '';
    document.getElementById('pmDesc').textContent = project.description || '';

    // Client name subtitle
    const yearEl = document.getElementById('pmYear');
    yearEl.textContent = (client.name || '') + (project.year ? ' · ' + project.year : '');

    // Tags
    const tagsContainer = document.getElementById('pmTags');
    tagsContainer.innerHTML = (project.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('');

    // Stats
    const statsContainer = document.getElementById('pmStats');
    if (project.stats && project.stats.length > 0) {
      statsContainer.innerHTML = project.stats.map(s => `
        <div class="stat">
          <div class="stat__val">${esc(s.value)}</div>
          <div class="stat__label">${esc(s.label)}</div>
        </div>
      `).join('');
      statsContainer.style.display = '';
    } else {
      statsContainer.innerHTML = '';
      statsContainer.style.display = 'none';
    }

    // Media
    const mediaContainer = document.getElementById('pmMedia');
    if (project.media && project.media.length > 0) {
      const allMedia = project.media;
      const visualMedia = allMedia.filter(m => m.type === 'video' || m.type === 'image');
      const pdfs = allMedia.filter(m => m.type === 'pdf');
      
      let html = '';
      
      if (visualMedia.length > 0) {
        html += `<div class="pm-showcase">`;
        
        // Main viewer (first visual media)
        const first = visualMedia[0];
        let mainContent = '';
        if (first.type === 'video') {
          mainContent = `<video src="${esc(first.src)}" controls autoplay muted style="width:100%; height:100%; object-fit:contain;"></video>`;
        } else {
          mainContent = `<img src="${esc(first.src)}" alt="${esc(first.caption || '')}" style="width:100%; height:100%; object-fit:contain;">`;
        }
        
        html += `<div class="pm-showcase-main" id="pmShowcaseMain" data-src="${esc(first.src)}" data-type="${esc(first.type)}" data-caption="${esc(first.caption || '')}">
                   ${mainContent}
                   ${first.caption ? `<div class="media-item__caption" style="pointer-events:none;">${esc(first.caption)}</div>` : ''}
                 </div>`;
                 
        // Thumbnails
        if (visualMedia.length > 1) {
          html += `<div class="pm-thumbnails" id="pmThumbnails">`;
          visualMedia.forEach((m, i) => {
            const activeClass = i === 0 ? 'active' : '';
            const thumbContent = m.type === 'video'
              ? `<video src="${esc(m.src)}#t=0.5" preload="metadata" muted></video><div class="pm-thumb-badge">VIDEO</div>`
              : `<img src="${esc(m.src)}" loading="lazy">`;
              
            html += `<div class="pm-thumb-item ${activeClass}" data-idx="${i}" data-src="${esc(m.src)}" data-type="${esc(m.type)}" data-caption="${esc(m.caption || '')}" title="${esc(m.caption || '')}">
                       ${thumbContent}
                     </div>`;
          });
          html += `</div>`;
        }
        
        html += `</div>`;
      }
      
      if (pdfs.length > 0) {
        html += `<h3 style="margin:2rem 0 1rem; border-bottom:1px solid var(--border); padding-bottom:.5rem; font-size:1rem; color:var(--text-dim); text-transform:uppercase; letter-spacing:0.05em;">Documents</h3>`;
        html += `<div class="media-gallery" style="display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:.75rem;">`;
        html += pdfs.map(m => renderMediaItem(m)).join('');
        html += `</div>`;
      }

      mediaContainer.innerHTML = html;
      mediaContainer.style.display = '';

      // Click handlers for thumbnails
      const thumbs = mediaContainer.querySelectorAll('.pm-thumb-item');
      const mainViewer = mediaContainer.querySelector('#pmShowcaseMain');
      
      if (thumbs.length > 0 && mainViewer) {
        thumbs.forEach(thumb => {
          thumb.addEventListener('click', () => {
            // Update active state
            thumbs.forEach(t => t.classList.remove('active'));
            thumb.classList.add('active');
            
            // Update main viewer
            const type = thumb.dataset.type;
            const src = thumb.dataset.src;
            const cap = thumb.dataset.caption || '';
            
            mainViewer.dataset.type = type;
            mainViewer.dataset.src = src;
            mainViewer.dataset.caption = cap;
            
            let newContent = '';
            if (type === 'video') {
              newContent = `<video src="${esc(src)}" controls autoplay style="width:100%; height:100%; object-fit:contain;"></video>`;
            } else {
              newContent = `<img src="${esc(src)}" alt="${esc(cap)}" style="width:100%; height:100%; object-fit:contain;">`;
            }
            if (cap) {
              newContent += `<div class="media-item__caption" style="pointer-events:none;">${esc(cap)}</div>`;
            }
            mainViewer.innerHTML = newContent;
          });
        });
      }
      
      // Click handler for main viewer to open lightbox
      if (mainViewer) {
        mainViewer.addEventListener('click', (e) => {
          if (e.target.tagName.toLowerCase() === 'video') return; 
          openLightbox(mainViewer.dataset.type, mainViewer.dataset.src, mainViewer.dataset.caption);
        });
      }
      
      // Click handlers for PDF
      mediaContainer.querySelectorAll('.media-item--pdf').forEach(item => {
        item.addEventListener('click', () => {
          openLightbox('pdf', item.dataset.src, item.dataset.caption);
        });
      });
    } else {
      mediaContainer.innerHTML = '<p style="color:var(--text-faint);font-size:.8rem;">No media attached yet.</p>';
      mediaContainer.style.display = '';
    }

    // Project navigation for multi-project clients
    let navHtml = '';
    if (client.projects.length > 1) {
      navHtml = `<div style="display:flex;gap:.5rem;margin-bottom:1.5rem;flex-wrap:wrap;">`;
      client.projects.forEach((p, i) => {
        const active = i === idx ? 'background:var(--teal);color:#fff;border-color:var(--teal);' : '';
        navHtml += `<button class="tag proj-nav-btn" data-idx="${i}" style="cursor:pointer;${active}">${esc(p.title)}</button>`;
      });
      navHtml += `</div>`;
    }

    // Insert nav before brief
    const textCol = document.getElementById('projectModal').querySelector('.pm-text-col');
    const existingNav = textCol.querySelector('.proj-nav');
    if (existingNav) existingNav.remove();

    if (navHtml) {
      const navDiv = document.createElement('div');
      navDiv.className = 'proj-nav';
      navDiv.innerHTML = navHtml;
      textCol.insertBefore(navDiv, textCol.firstChild);

      navDiv.querySelectorAll('.proj-nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          currentIdx = parseInt(btn.dataset.idx);
          showProject(currentIdx);
        });
      });
    }

    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  showProject(currentIdx);

  // Close handler
  const overlay = document.getElementById('projectOverlay');
  const closeBtn = document.getElementById('pmClose');

  function closeModal() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  closeBtn.onclick = closeModal;
  overlay.onclick = (e) => {
    if (e.target === overlay) closeModal();
  };

  document.addEventListener('keydown', function escHandler(e) {
    if (e.key === 'Escape') {
      closeModal();
      document.removeEventListener('keydown', escHandler);
    }
  });
}

/* --- Render Media Item --- */
function renderMediaItem(media) {
  if (media.type === 'image') {
    return `
      <div class="media-item" data-type="image" data-src="${esc(media.src)}" data-caption="${esc(media.caption || '')}">
        <img src="${esc(media.src)}" alt="${esc(media.caption || '')}" loading="lazy">
        ${media.caption ? `<div class="media-item__caption">${esc(media.caption)}</div>` : ''}
      </div>`;
  }
  if (media.type === 'video') {
    return `
      <div class="media-item" data-type="video" data-src="${esc(media.src)}" data-caption="${esc(media.caption || '')}">
        <video src="${esc(media.src)}" muted preload="metadata"></video>
        <div class="media-item__badge">Video</div>
        ${media.caption ? `<div class="media-item__caption">${esc(media.caption)}</div>` : ''}
      </div>`;
  }
  if (media.type === 'pdf') {
    return `
      <div class="media-item media-item--pdf" data-type="pdf" data-src="${esc(media.src)}" data-caption="${esc(media.caption || '')}">
        <div class="pdf-icon">📄</div>
        <div class="pdf-name">${esc(media.caption || 'Document.pdf')}</div>
      </div>`;
  }
  return '';
}

/* --- Lightbox --- */
function openLightbox(type, src, caption) {
  const lb = document.getElementById('lightbox');
  const content = document.getElementById('lbContent');
  const cap = document.getElementById('lbCaption');

  if (type === 'image') {
    content.innerHTML = `<img src="${esc(src)}" alt="${esc(caption)}">`;
  } else if (type === 'video') {
    content.innerHTML = `<video src="${esc(src)}" controls autoplay style="max-width:100%;max-height:85vh;border-radius:6px;"></video>`;
  } else if (type === 'pdf') {
    // Open PDF in new tab
    window.open(src, '_blank');
    return;
  }

  cap.textContent = caption;
  lb.classList.add('open');

  const closeLb = () => {
    lb.classList.remove('open');
    content.innerHTML = '';
    // Pause any playing video
  };

  document.getElementById('lbClose').onclick = closeLb;
  lb.onclick = (e) => { if (e.target === lb) closeLb(); };
  document.addEventListener('keydown', function lbEsc(e) {
    if (e.key === 'Escape') { closeLb(); document.removeEventListener('keydown', lbEsc); }
  });
}

/* --- Scroll Reveal --- */
function initScrollReveal() {
  const els = document.querySelectorAll('.sr');
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('vis'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
  els.forEach(el => obs.observe(el));
}

/* --- Navbar --- */
function initNavbar() {
  const nav = document.getElementById('navbar');
  const burger = document.getElementById('burger');
  const links = document.getElementById('navLinks');

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  burger.addEventListener('click', () => {
    burger.classList.toggle('active');
    links.classList.toggle('open');
    document.body.style.overflow = links.classList.contains('open') ? 'hidden' : '';
  });

  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      burger.classList.remove('active');
      links.classList.remove('open');
      document.body.style.overflow = '';
    });
  });

  // Smooth scroll
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        window.scrollTo({ top: target.offsetTop - nav.offsetHeight, behavior: 'smooth' });
      }
    });
  });
}

/* --- Share --- */
function initSharing() {
  const shareBtn = document.getElementById('shareBtn');
  const navShareBtn = document.getElementById('navShareBtn');
  const toast = document.getElementById('toast');

  async function share() {
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
        await navigator.share({ title: document.title, url: location.href });
      } else {
        await navigator.clipboard.writeText(location.href);
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2200);
      }
    } catch (e) {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = location.href;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2200);
    }
  }

  shareBtn.addEventListener('click', share);
  navShareBtn.addEventListener('click', (e) => { e.preventDefault(); share(); });
}

/* --- Utility --- */
function esc(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
