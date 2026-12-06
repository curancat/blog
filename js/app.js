/**
 * Aplicação principal — Trio da Confusão (HTML + CSS + JS convencional, zero JSX).
 */

import { bgAudio } from './audio.js';
import {
  ADMIN_ORDER,
  ADMIN_TO_THEME,
  getMiraculousByAdmin,
  getMiraculousByTheme,
  MIRACULOUS_DATA,
  THEME_ORDER,
} from './data.js';
import {
  bindModalSubmit,
  buildMediaGridHtml,
  copyTextWithToast,
  exportBackupNow,
  handleFileUploadInput,
  renderModalHtml,
  runGiphySearch,
} from './modals.js';
import { store } from './store.js';
import {
  avatarHtml,
  escapeAttr,
  escapeHtml,
  formatNumber,
  formatRelativeDate,
  iconSvg,
  miraculousIconSvg,
  renderRichText,
  resolveAssetUrl,
  resolveMediaLink,
  themeBadgeHtml,
} from './utils.js';

const appRoot = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const lightboxRoot = document.getElementById('lightbox-root');
const toastRoot = document.getElementById('toast-root');
const audioEl = document.getElementById('bg-audio');
const metaThemeEl = document.getElementById('meta-theme-color');

const ui = {
  view: 'feed', // 'feed' | 'communities' | 'miraculous'
  selectedCommunity: null, // null | 'litlegot' | 'abrax' | 'psique'
  selectedMiraculous: 'cabra',
  expandedPosts: {},
  filters: {
    search: '',
    sort: 'newest', // 'newest' | 'liked' | 'oldest' | 'commented'
    author: 'all',
    theme: 'all',
    media: 'all',
    tag: '',
    savedOnly: false,
    draftsOnly: false,
  },
  commSearch: '',
  commSort: 'newest',
  modal: null,
  lightbox: null, // { items: [{url, caption}], index: 0 }
  profileDraft: null,
  commentComposer: { text: '', gifUrl: '', replyTo: null, showGiphy: false },
  giphy: { query: '', items: [], loading: false, error: '' },
  loginTab: 'login',
  loginBusy: false,
  loginError: '',
  editor: null,
  adminTab: 'posts',
  adminEditKey: 'litlegot',
};

function syncDocumentTheme() {
  const mir = getMiraculousByTheme(store.activeTheme);
  document.documentElement.setAttribute('data-theme', mir.themeKey);
  if (metaThemeEl) metaThemeEl.setAttribute('content', mir.themeColor);
  document.title = `${store.blogConfig.name || 'Trio da Confusão'} — Blog`;
  bgAudio.updateConfig(
    {
      themeKey: mir.themeKey,
      customUrl: store.blogConfig.customAudioUrl || '',
      customName: store.blogConfig.customAudioName || 'Trilha personalizada do blog',
    },
    { silent: true }
  );
}

function getFilteredPosts(sourcePosts, opts) {
  const q = String(opts.search || '').trim().toLowerCase();
  const list = sourcePosts.filter((p) => {
    if (opts.author && opts.author !== 'all' && p.authorKey !== opts.author) return false;
    if (opts.theme && opts.theme !== 'all' && p.themeKey !== opts.theme) return false;
    if (opts.tag && !(p.hashtags || []).includes(opts.tag)) return false;
    if (opts.savedOnly && !store.bookmarks[p.id]) return false;
    if (opts.draftsOnly && p.status !== 'draft') return false;
    if (opts.media && opts.media !== 'all') {
      const m = p.media || [];
      if (opts.media === 'text' && m.length > 0) return false;
      if (opts.media === 'image' && !m.some((x) => x.type === 'image')) return false;
      if (opts.media === 'video' && !m.some((x) => ['video', 'youtube', 'vimeo', 'iframe', 'drive'].includes(x.type))) return false;
      if (opts.media === 'gif' && !m.some((x) => x.type === 'gif')) return false;
      if (opts.media === 'link' && !m.some((x) => x.type === 'link')) return false;
    }
    if (q) {
      const hay = `${p.title} ${p.content} ${p.authorKey} ${(p.hashtags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return list.sort((a, b) => {
    if (opts.sort === 'liked') return Number(b.likesCount || 0) - Number(a.likesCount || 0);
    if (opts.sort === 'oldest') return Number(a.createdAt || 0) - Number(b.createdAt || 0);
    if (opts.sort === 'commented') return Number(b.commentsCount || 0) - Number(a.commentsCount || 0);
    if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
    return Number(b.createdAt || 0) - Number(a.createdAt || 0);
  });
}

function countActiveFilters() {
  const f = ui.filters;
  let c = 0;
  if (f.author !== 'all') c += 1;
  if (f.theme !== 'all') c += 1;
  if (f.media !== 'all') c += 1;
  if (f.tag) c += 1;
  if (f.savedOnly) c += 1;
  if (f.draftsOnly) c += 1;
  if (f.sort === 'commented') c += 1;
  return c;
}

function getStatsByAdmin() {
  const stats = {};
  ADMIN_ORDER.forEach((k) => {
    stats[k] = { posts: 0, likes: 0, comments: 0 };
  });
  store.visiblePosts.forEach((p) => {
    const key = p.communityKey && p.communityKey !== 'geral' ? p.communityKey : p.authorKey;
    if (stats[key]) {
      stats[key].posts += 1;
      stats[key].likes += Number(p.likesCount || 0);
      stats[key].comments += Number(p.commentsCount || 0);
    }
  });
  return stats;
}

function statusBadgeHtml() {
  const map = {
    online: { cls: 'status-online', text: 'Firebase online' },
    connecting: { cls: 'status-connecting', text: 'Conectando…' },
    restricted: { cls: 'status-restricted', text: 'Modo local (regras RTDB)' },
    offline: { cls: 'status-offline', text: 'Modo local' },
  };
  const info = map[store.firebaseStatus] || map.offline;
  return `<span><span class="status-dot ${info.cls}"></span>${info.text}</span>`;
}

/* ==================== RENDERIZAÇÃO DE COMPONENTES ==================== */

function renderMobileTopbar() {
  const st = bgAudio.getState();
  const cfg = store.blogConfig;
  return `
    <header class="mobile-topbar glass">
      <button type="button" class="mobile-brand" data-action="nav" data-view="feed">
        <span class="brand-mark">${miraculousIconSvg('trio', 'ico-md')}</span>
        <span style="min-width:0;text-align:left">
          <div class="brand-title truncate">${escapeHtml(cfg.name)}</div>
          <div class="brand-sub truncate">${escapeHtml(MIRACULOUS_DATA[store.activeTheme]?.label || 'Cabra')} · 3 admins</div>
        </span>
      </button>
      <div class="mobile-actions">
        <button type="button" class="btn-icon mobile-sound-btn ${st.isPlaying ? 'active' : ''}" data-action="audio-toggle" title="${st.isPlaying ? 'Pausar som de fundo' : 'Tocar som de fundo'}" aria-label="Alternar som de fundo">
          ${st.isPlaying ? '<span class="eq-bars playing"><span></span><span></span><span></span></span>' : iconSvg('volumeOff', 'ico-sm')}
        </button>
        <button type="button" class="btn-icon" data-action="open-modal" data-modal="themes" title="Trocar tema" aria-label="Temas">
          ${iconSvg('palette', 'ico-sm')}
        </button>
        <button type="button" class="btn-icon" data-action="open-modal" data-modal="profile" title="Seu perfil" aria-label="Perfil">
          ${iconSvg('user', 'ico-sm')}
        </button>
        <button type="button" class="btn-icon" data-action="open-modal" data-modal="more" title="Mais opções" aria-label="Mais opções">
          ${iconSvg('more', 'ico-sm')}
        </button>
      </div>
    </header>`;
}

function renderSoundWidget() {
  const st = bgAudio.getState();
  return `
    <div class="side-panel sound-widget" id="sidebar-sound-widget">
      <div class="sound-widget-row">
        <button type="button" class="sound-play-circle ${st.isPlaying ? 'is-playing' : ''}" data-action="audio-toggle" title="${st.isPlaying ? 'Pausar som' : 'Ligar som de fundo'}" aria-label="${st.isPlaying ? 'Pausar som de fundo' : 'Ligar som de fundo'}">
          ${iconSvg(st.isPlaying ? 'pause' : 'play', 'ico-sm')}
        </button>
        <button type="button" class="sound-meta" style="text-align:left" data-action="open-modal" data-modal="sound">
          <div class="sound-title">
            <span class="eq-bars ${st.isPlaying ? 'playing' : ''}"><span></span><span></span><span></span></span>
            <span class="truncate">Som de fundo</span>
          </div>
          <div class="sound-sub truncate">${escapeHtml(st.isPlaying ? st.track.label : st.pendingAutoResume ? 'Clique p/ retomar' : 'Desligado · clique')}</div>
        </button>
        <button type="button" class="btn-icon" style="width:28px;height:28px" data-action="open-modal" data-modal="sound" title="Escolher faixa">
          ${iconSvg('sliders', 'ico-xs')}
        </button>
      </div>
      <div class="sound-slider-row">
        <button type="button" class="text-faint" data-action="audio-mute" aria-label="Silenciar" style="display:flex">
          ${iconSvg(st.muted || st.volume === 0 ? 'volumeOff' : 'volumeOn', 'ico-xs')}
        </button>
        <input type="range" min="0" max="1" step="0.02" value="${st.muted ? 0 : st.volume}" class="range-slider" data-input="audio-volume" aria-label="Volume" />
        <span class="font-mono text-faint" style="font-size:10px;width:28px;text-align:right" id="side-vol-pct">${Math.round((st.muted ? 0 : st.volume) * 100)}%</span>
      </div>
    </div>`;
}

function renderLeftSidebar(stats) {
  const cfg = store.blogConfig;
  const activeFilters = countActiveFilters();
  const anonName = store.anonProfile.name || `Anônimo (${store.anonProfile.id.slice(-4)})`;
  const adminProf = store.isAdmin ? store.adminProfiles[store.currentAdminKey] : null;

  return `
    <aside class="left-sidebar" aria-label="Navegação principal">
      <div class="side-panel">
        <button type="button" class="side-brand" data-action="nav" data-view="feed">
          <span class="brand-mark">${miraculousIconSvg('trio', 'ico-md')}</span>
          <span style="min-width:0">
            <div class="brand-title truncate">${escapeHtml(cfg.name)}</div>
            <div class="brand-sub truncate">blog coletivo</div>
          </span>
        </button>

        <nav style="display:flex;flex-direction:column;gap:2px">
          <button type="button" class="nav-item ${ui.view === 'feed' ? 'active' : ''}" data-action="nav" data-view="feed">
            ${iconSvg('home', 'ico-sm')} <span>Início</span>
            <span class="nav-badge">${store.visiblePosts.length}</span>
          </button>
          <button type="button" class="nav-item ${ui.view === 'communities' && !ui.selectedCommunity ? 'active' : ''}" data-action="nav" data-view="communities">
            ${iconSvg('users', 'ico-sm')} <span>Comunidades</span>
            <span class="nav-badge">3</span>
          </button>
          <button type="button" class="nav-item ${ui.view === 'miraculous' ? 'active' : ''}" data-action="nav" data-view="miraculous">
            ${iconSvg('book', 'ico-sm')} <span>Miraculous</span>
          </button>
        </nav>

        <div class="side-section-label">Comunidades</div>
        <div style="display:flex;flex-direction:column;gap:2px">
          ${ADMIN_ORDER.map((key) => {
            const mir = getMiraculousByAdmin(key);
            const active = ui.view === 'communities' && ui.selectedCommunity === key;
            return `
              <button type="button" class="nav-item ${active ? 'active' : ''}" data-action="open-community" data-key="${key}">
                <span class="nav-dot" style="background:${mir.colors.primary}"></span>
                <span class="truncate">${escapeHtml(key)}</span>
                <span class="nav-badge">${stats[key]?.posts || 0}</span>
              </button>`;
          }).join('')}
        </div>

        <div class="side-section-label">Ferramentas</div>
        <div style="display:flex;flex-direction:column;gap:2px">
          <button type="button" class="nav-item" data-action="open-modal" data-modal="themes">
            ${iconSvg('palette', 'ico-sm')} <span>Temas</span>
            <span class="nav-badge">${MIRACULOUS_DATA[store.activeTheme]?.label}</span>
          </button>
          <button type="button" class="nav-item" data-action="open-modal" data-modal="filters">
            ${iconSvg('sliders', 'ico-sm')} <span>Filtros</span>
            ${activeFilters ? `<span class="nav-badge" style="background:var(--accent-soft);color:var(--accent-text)">${activeFilters}</span>` : ''}
          </button>
          <button type="button" class="nav-item" data-action="open-modal" data-modal="more">
            ${iconSvg('more', 'ico-sm')} <span>Mais</span>
          </button>
        </div>

        ${
          store.isAdmin
            ? `<div class="divider"></div>
              <div style="display:flex;flex-direction:column;gap:6px">
                <button type="button" class="btn btn-accent" style="width:100%" data-action="open-new-post">${iconSvg('plus', 'ico-sm')} Nova postagem</button>
                <button type="button" class="btn btn-ghost btn-sm" style="width:100%" data-action="open-modal" data-modal="admin-panel">${iconSvg('settings', 'ico-xs')} Painel Admin</button>
              </div>`
            : ''
        }
      </div>

      ${renderSoundWidget()}

      <div class="side-panel" style="display:flex;flex-direction:column;gap:8px">
        ${
          store.isAdmin
            ? `<div class="identity-card">
                ${avatarHtml({ src: adminProf?.avatarUrl, name: adminProf?.displayName || store.currentAdminKey, adminKey: store.currentAdminKey, size: 'sm' })}
                <div style="min-width:0;flex:1">
                  <div class="truncate" style="font-size:0.8rem;font-weight:600;display:flex;align-items:center;gap:5px">@${escapeHtml(store.currentAdminKey)} <span class="role-pill">Admin</span></div>
                  <div class="truncate text-faint font-mono" style="font-size:10px">${escapeHtml(store.authUser?.email || '')}</div>
                </div>
                <button type="button" class="btn-icon" style="width:28px;height:28px" data-action="logout-admin" title="Sair">${iconSvg('logout', 'ico-xs')}</button>
              </div>`
            : `<button type="button" class="identity-card" data-action="open-modal" data-modal="profile">
                ${avatarHtml({ src: store.anonProfile.avatarUrl, name: anonName, presetId: store.anonProfile.presetId, size: 'sm' })}
                <div style="min-width:0;flex:1">
                  <div class="truncate" style="font-size:0.8rem;font-weight:600">${escapeHtml(anonName)}</div>
                  <div class="truncate text-faint font-mono" style="font-size:10px">${escapeHtml(store.anonProfile.id)}</div>
                </div>
                ${iconSvg('edit', 'ico-xs')}
              </button>
              <button type="button" class="btn btn-xs btn-ghost" style="width:100%" data-action="open-modal" data-modal="admin-login">
                ${iconSvg('lock', 'ico-xs')} Acesso admin
              </button>`
        }
        <div class="status-row">
          ${statusBadgeHtml()}
        </div>
      </div>
    </aside>`;
}

function renderRightSidebar() {
  const tags = store.allHashtags.slice(0, 14);
  const topPosts = [...store.visiblePosts]
    .sort((a, b) => Number(b.likesCount || 0) - Number(a.likesCount || 0))
    .slice(0, 3);

  return `
    <aside class="right-sidebar" aria-label="Atalhos e destaques">
      <div class="side-panel">
        <h3 class="widget-title">
          <span>Temas Miraculous</span>
          <button type="button" class="font-mono text-faint" style="font-size:10.5px" data-action="nav" data-view="miraculous">fichas →</button>
        </h3>
        <div class="theme-quick-list">
          ${THEME_ORDER.map((k) => {
            const mir = MIRACULOUS_DATA[k];
            const active = store.activeTheme === k;
            return `
              <button type="button" class="theme-quick-btn ${active ? 'active' : ''}" data-action="set-theme" data-theme="${k}">
                <span style="color:${mir.colors.primary};display:flex">${miraculousIconSvg(k, 'ico-md')}</span>
                <span style="min-width:0;flex:1">
                  <div style="font-size:0.8rem;font-weight:600;color:var(--text-primary)">${mir.label}</div>
                  <div class="font-mono text-faint" style="font-size:10px">@${mir.adminKey} · ${mir.specs.kwami}</div>
                </span>
                ${active ? `<span class="text-accent">${iconSvg('check', 'ico-xs')}</span>` : ''}
              </button>`;
          }).join('')}
        </div>
      </div>

      ${
        tags.length
          ? `<div class="side-panel">
              <h3 class="widget-title">
                <span>Hashtags</span>
                ${ui.filters.tag ? `<button type="button" class="font-mono text-accent" style="font-size:10.5px" data-action="set-filter" data-key="tag" data-val="">limpar</button>` : ''}
              </h3>
              <div class="tag-cloud">
                ${tags
                  .map(
                    (t) => `<button type="button" class="tag-pill ${ui.filters.tag === t.tag ? 'active' : ''}" data-action="filter-tag" data-tag="${escapeAttr(t.tag)}">#${escapeHtml(t.tag)} <span class="text-faint">${t.count}</span></button>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      ${
        topPosts.length
          ? `<div class="side-panel">
              <h3 class="widget-title"><span>Mais curtidos</span></h3>
              <div style="display:flex;flex-direction:column;gap:8px">
                ${topPosts
                  .map(
                    (p) => `
                  <button type="button" style="text-align:left;padding:8px 9px;border-radius:10px;background:var(--bg-base);border:1px solid var(--border-subtle)" data-action="open-post" data-post-id="${escapeAttr(p.id)}">
                    <div class="truncate" style="font-size:0.79rem;font-weight:600;color:var(--text-primary)">${escapeHtml(p.title)}</div>
                    <div class="font-mono text-faint" style="font-size:10.5px;margin-top:2px;display:flex;gap:8px">
                      <span>@${escapeHtml(p.authorKey)}</span>
                      <span>♥ ${formatNumber(p.likesCount)}</span>
                    </div>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
    </aside>`;
}

function renderMobileBottomNav() {
  const cls = store.isAdmin ? 'mobile-bottomnav glass cols-5' : 'mobile-bottomnav glass';
  return `
    <nav class="${cls}" aria-label="Navegação inferior">
      <button type="button" class="bnav-btn ${ui.view === 'feed' ? 'active' : ''}" data-action="nav" data-view="feed">
        ${iconSvg('home', 'ico-md')}<span>Início</span>
      </button>
      <button type="button" class="bnav-btn ${ui.view === 'communities' ? 'active' : ''}" data-action="nav" data-view="communities">
        ${iconSvg('users', 'ico-md')}<span>Comun.</span>
      </button>
      ${
        store.isAdmin
          ? `<button type="button" class="bnav-btn" data-action="open-new-post" aria-label="Nova postagem">
              <span class="bnav-fab">${iconSvg('plus', 'ico-sm')}</span><span>Postar</span>
            </button>`
          : ''
      }
      <button type="button" class="bnav-btn ${ui.view === 'miraculous' ? 'active' : ''}" data-action="nav" data-view="miraculous">
        ${iconSvg('book', 'ico-md')}<span>Fichas</span>
      </button>
      <button type="button" class="bnav-btn" data-action="open-modal" data-modal="sound">
        ${iconSvg('music', 'ico-md')}<span>Som</span>
      </button>
    </nav>`;
}

function renderBlogHeader() {
  const cfg = store.blogConfig;
  const banner = resolveAssetUrl(cfg.bannerUrl || './images/banner-main.png');
  const totalLikes = store.visiblePosts.reduce((acc, p) => acc + Number(p.likesCount || 0), 0);
  const totalComments = store.visiblePosts.reduce((acc, p) => acc + Number(p.commentsCount || 0), 0);
  const lbBanner = escapeAttr(JSON.stringify([{ url: banner, caption: `Banner — ${cfg.name}` }]));
  const st = bgAudio.getState();

  return `
    <section class="blog-header" aria-label="Cabeçalho do blog">
      <div class="blog-banner">
        <img src="${escapeAttr(banner)}" alt="Banner ${escapeAttr(cfg.name)}" data-action="open-lightbox" data-lb-index="0" data-lb-items="${lbBanner}" onerror="this.src='./images/banner-main.png'" />
        <div class="blog-banner-overlay"></div>
        <div class="blog-banner-top">
          ${themeBadgeHtml(store.activeTheme)}
          <button type="button" class="btn btn-xs btn-pill glass" style="border:1px solid var(--border-strong);color:var(--text-primary)" data-action="audio-toggle">
            ${st.isPlaying ? '<span class="eq-bars playing"><span></span><span></span><span></span></span><span>Som ligado</span>' : `${iconSvg('music', 'ico-xs')}<span>Ligar som</span>`}
          </button>
        </div>
      </div>

      <div class="blog-header-body">
        <div class="blog-header-toprow">
          <div class="blog-avatar-box">
            ${cfg.avatarUrl ? `<img src="${escapeAttr(resolveAssetUrl(cfg.avatarUrl))}" alt="${escapeAttr(cfg.name)}" />` : miraculousIconSvg('trio', 'ico-xl')}
          </div>
          <div class="blog-header-actions">
            <button type="button" class="btn btn-sm btn-ghost" data-action="open-modal" data-modal="themes">
              ${iconSvg('palette', 'ico-xs')} Tema
            </button>
            <button type="button" class="btn btn-sm btn-ghost" data-action="open-modal" data-modal="profile">
              ${iconSvg('user', 'ico-xs')} Perfil
            </button>
            ${
              store.isAdmin
                ? `<button type="button" class="btn btn-sm btn-ghost" data-action="open-modal" data-modal="admin-panel">${iconSvg('settings', 'ico-xs')} Editar blog</button>
                   <button type="button" class="btn btn-sm btn-accent" data-action="open-new-post">${iconSvg('plus', 'ico-xs')} Novo post</button>`
                : ''
            }
          </div>
        </div>

        <h1 class="blog-title">
          <span>${escapeHtml(cfg.name)}</span>
          <span class="pin-pill">3 admins</span>
        </h1>
        <p class="blog-tagline">${escapeHtml(cfg.tagline)}</p>
        <p class="blog-bio">${escapeHtml(cfg.bio)}</p>

        <div class="blog-stats">
          <span><strong>${store.visiblePosts.length}</strong> ${store.visiblePosts.length === 1 ? 'post' : 'posts'}</span>
          <span><strong>${formatNumber(totalLikes)}</strong> curtidas</span>
          <span><strong>${formatNumber(totalComments)}</strong> comentários</span>
          <span><strong>3</strong> comunidades</span>
        </div>

        <div class="admin-trio-grid">
          ${ADMIN_ORDER.map((key) => {
            const p = store.adminProfiles[key];
            const mir = getMiraculousByAdmin(key);
            return `
              <button type="button" class="admin-mini-card" data-action="open-community" data-key="${key}">
                ${avatarHtml({ src: p.avatarUrl, name: p.displayName, adminKey: key, size: 'sm' })}
                <div class="admin-mini-info">
                  <div class="admin-mini-name truncate">@${escapeHtml(p.displayName)}</div>
                  <div class="admin-mini-sub">${escapeHtml(mir.label)} · ${escapeHtml(mir.specs.kwami)}</div>
                </div>
                <span class="admin-mini-arrow" aria-hidden="true">${iconSvg('arrowUpRight', 'ico-xs')}</span>
              </button>`;
          }).join('')}
        </div>

        ${
          cfg.notice
            ? `<div class="notice-bar">
                <span class="text-accent" style="display:flex">${iconSvg('info', 'ico-sm')}</span>
                <span>${escapeHtml(cfg.notice)}</span>
              </div>`
            : ''
        }
      </div>
    </section>`;
}

function renderPostCard(post) {
  const author = store.adminProfiles[post.authorKey] || { displayName: post.authorKey, avatarUrl: '' };
  const mir = getMiraculousByTheme(post.themeKey);
  const liked = Boolean(store.likedPosts[post.id]);
  const saved = Boolean(store.bookmarks[post.id]);
  const expanded = Boolean(ui.expandedPosts[post.id]);
  const { html, truncated } = renderRichText(post.content, { previewLimit: expanded ? 0 : 380 });

  return `
    <article class="post-card" data-post-card="${escapeAttr(post.id)}">
      <div class="post-top-stripe" style="background:linear-gradient(90deg, ${mir.colors.primary}, ${mir.colors.secondary || mir.colors.primary}, transparent)"></div>
      <div class="post-body">
        <div class="post-head">
          <div class="post-author-row">
            <button type="button" data-action="open-community" data-key="${escapeAttr(post.authorKey)}" aria-label="Comunidade de ${escapeAttr(author.displayName)}">
              ${avatarHtml({ src: author.avatarUrl, name: author.displayName, adminKey: post.authorKey, size: 'md' })}
            </button>
            <div class="post-author-meta">
              <div class="post-author-name">
                <button type="button" class="post-author-btn" data-action="open-community" data-key="${escapeAttr(post.authorKey)}">@${escapeHtml(author.displayName)}</button>
                <span class="role-pill">Admin</span>
              </div>
              <div class="post-date-line">
                <span>${escapeHtml(formatRelativeDate(post.createdAt))}</span>
                <span>·</span>
                <span>${post.communityKey === 'geral' ? 'Geral' : `Comunidade de ${escapeHtml(post.communityKey)}`}</span>
              </div>
            </div>
          </div>

          <div class="post-badges-right">
            ${post.pinned ? `<span class="pin-pill">${iconSvg('pin', 'ico-xs')} Fixado</span>` : ''}
            ${post.status === 'draft' ? '<span class="draft-pill">Rascunho</span>' : ''}
            ${themeBadgeHtml(post.themeKey, true)}
          </div>
        </div>

        <button type="button" class="post-title" data-action="open-post" data-post-id="${escapeAttr(post.id)}">
          ${escapeHtml(post.title)}
        </button>

        <div class="rich-text">${html}</div>
        ${
          truncated
            ? `<button type="button" class="read-more-btn" data-action="toggle-expand" data-post-id="${escapeAttr(post.id)}">Ler mais</button>`
            : expanded && String(post.content || '').length > 380
            ? `<button type="button" class="read-more-btn" data-action="toggle-expand" data-post-id="${escapeAttr(post.id)}">Mostrar menos</button>`
            : ''
        }

        ${buildMediaGridHtml(post.media, { renderMediaUrlKey: `card_${post.id}` })}

        ${
          post.hashtags?.length
            ? `<div class="post-tags">
                ${post.hashtags
                  .map(
                    (tag) => `<button type="button" class="tag-pill ${ui.filters.tag === tag ? 'active' : ''}" data-action="filter-tag" data-tag="${escapeAttr(tag)}">#${escapeHtml(tag)}</button>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>

      <div class="post-footer">
        <div class="post-actions-left">
          <button type="button" class="action-btn ${liked ? 'liked' : ''}" data-action="like-post" data-post-id="${escapeAttr(post.id)}" aria-label="Curtir">
            ${iconSvg(liked ? 'heartFill' : 'heart', 'ico-sm')}
            <span>${formatNumber(post.likesCount)}</span>
          </button>
          <button type="button" class="action-btn" data-action="open-comments" data-post-id="${escapeAttr(post.id)}" aria-label="Abrir comentários">
            ${iconSvg('comment', 'ico-sm')}
            <span>${formatNumber(post.commentsCount)}</span>
          </button>
          <button type="button" class="action-btn" data-action="share-post" data-post-id="${escapeAttr(post.id)}" aria-label="Copiar link">
            ${iconSvg('share', 'ico-sm')}
          </button>
        </div>

        <div class="post-actions-right">
          ${
            store.isAdmin
              ? `<button type="button" class="action-btn" data-action="pin-post" data-post-id="${escapeAttr(post.id)}" title="${post.pinned ? 'Desafixar' : 'Fixar'}">${iconSvg('pin', 'ico-xs')}</button>
                 <button type="button" class="action-btn" data-action="edit-post" data-post-id="${escapeAttr(post.id)}" title="Editar">${iconSvg('edit', 'ico-xs')}</button>
                 <button type="button" class="action-btn" data-action="delete-post" data-post-id="${escapeAttr(post.id)}" title="Excluir" style="color:var(--danger)">${iconSvg('trash', 'ico-xs')}</button>`
              : ''
          }
          <button type="button" class="action-btn ${saved ? 'saved' : ''}" data-action="bookmark-post" data-post-id="${escapeAttr(post.id)}" aria-label="Salvar post" title="${saved ? 'Remover dos salvos' : 'Salvar'}">
            ${iconSvg(saved ? 'bookmarkFill' : 'bookmark', 'ico-sm')}
          </button>
        </div>
      </div>
    </article>`;
}

function renderFeedView() {
  const f = ui.filters;
  const filtered = getFilteredPosts(store.visiblePosts, f);
  const activeCount = countActiveFilters();

  const chips = [];
  if (f.sort === 'commented') {
    chips.push({ label: 'ordem: mais comentados', key: 'sort', val: 'newest' });
  }
  if (f.author !== 'all') chips.push({ label: `autor: @${f.author}`, key: 'author', val: 'all' });
  if (f.theme !== 'all') chips.push({ label: `tema: ${MIRACULOUS_DATA[f.theme]?.label}`, key: 'theme', val: 'all' });
  if (f.media !== 'all') chips.push({ label: `mídia: ${f.media}`, key: 'media', val: 'all' });
  if (f.tag) chips.push({ label: `#${f.tag}`, key: 'tag', val: '' });
  if (f.savedOnly) chips.push({ label: 'salvos', key: 'savedOnly', val: false });
  if (f.draftsOnly) chips.push({ label: 'rascunhos', key: 'draftsOnly', val: false });

  return `
    ${renderBlogHeader()}

    <section class="feed-controls" aria-label="Busca e filtros">
      <div class="search-row">
        <div class="search-wrap">
          <span class="search-ico">${iconSvg('search', 'ico-sm')}</span>
          <input id="feed-search-input" type="search" class="input" value="${escapeAttr(f.search)}" placeholder="Buscar por título, texto, admin ou #hashtag..." />
          ${f.search ? `<button type="button" class="search-clear" data-action="clear-search" aria-label="Limpar busca">${iconSvg('x', 'ico-xs')}</button>` : ''}
        </div>
        <button type="button" class="btn btn-sm ${activeCount ? 'btn-soft' : 'btn-ghost'}" style="height:38px" data-action="open-modal" data-modal="filters">
          ${iconSvg('sliders', 'ico-xs')}
          <span>Filtros${activeCount ? ` (${activeCount})` : ''}</span>
        </button>
      </div>

      <div class="sort-row">
        <div class="sort-pills">
          <button type="button" class="pill ${f.sort === 'newest' ? 'active' : ''}" data-action="set-filter" data-key="sort" data-val="newest">${iconSvg('clock', 'ico-xs')} Mais novos</button>
          <button type="button" class="pill ${f.sort === 'liked' ? 'active' : ''}" data-action="set-filter" data-key="sort" data-val="liked">${iconSvg('flame', 'ico-xs')} Mais curtidos</button>
          <button type="button" class="pill ${f.sort === 'oldest' ? 'active' : ''}" data-action="set-filter" data-key="sort" data-val="oldest">Mais antigos</button>
        </div>
        <span class="font-mono text-faint" style="font-size:11px">
          ${filtered.length} ${filtered.length === 1 ? 'post' : 'posts'}
        </span>
      </div>

      ${
        chips.length
          ? `<div class="active-chips">
              ${chips
                .map(
                  (c) => `<button type="button" class="filter-chip" data-action="clear-chip" data-key="${c.key}" data-val="${escapeAttr(String(c.val))}">${escapeHtml(c.label)} ${iconSvg('x', 'ico-xs')}</button>`
                )
                .join('')}
              <button type="button" class="font-mono text-faint" style="font-size:11px;margin-left:4px" data-action="reset-filters">limpar tudo</button>
            </div>`
          : ''
      }
    </section>

    <section class="post-list" aria-label="Lista de postagens">
      ${
        filtered.length
          ? filtered.map(renderPostCard).join('')
          : `<div class="empty-box">
              <div style="font-size:0.95rem;font-weight:600;color:var(--text-primary);margin-bottom:6px">Nenhuma postagem encontrada</div>
              <p style="font-size:0.82rem;margin:0 0 12px">Tente ajustar a busca ou limpar os filtros ativos.</p>
              <button type="button" class="btn btn-sm btn-ghost" data-action="reset-filters">Limpar filtros</button>
            </div>`
      }
    </section>`;
}

function renderCommunitiesView(stats) {
  if (!ui.selectedCommunity) {
    return `
      <div class="card" style="padding:18px 20px">
        <h1 class="font-display" style="margin:0 0 4px;font-size:1.35rem">Comunidades</h1>
        <p class="text-secondary" style="margin:0;font-size:0.86rem">Cada um dos 3 admins mantém um espaço dedicado com seu próprio banner, regras e tema escuro.</p>
      </div>
      <div class="comm-grid">
        ${ADMIN_ORDER.map((key) => {
          const p = store.adminProfiles[key];
          const mir = getMiraculousByAdmin(key);
          const st = stats[key] || { posts: 0, likes: 0, comments: 0 };
          const banner = resolveAssetUrl(p.communityBannerUrl || p.bannerUrl || mir.defaultBanner);
          return `
            <article class="comm-card">
              <div class="comm-banner">
                <img src="${escapeAttr(banner)}" alt="Banner ${escapeAttr(p.communityName)}" loading="lazy" />
                <div class="blog-banner-overlay"></div>
                <div class="blog-banner-top">${themeBadgeHtml(mir.themeKey, true)}</div>
              </div>
              <div class="comm-body">
                <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap">
                  ${avatarHtml({ src: p.avatarUrl, name: p.displayName, adminKey: key, size: 'lg', showRing: true })}
                  <div style="display:flex;gap:6px">
                    <button type="button" class="btn btn-xs btn-ghost" data-action="open-rules" data-key="${key}">Regras</button>
                    <button type="button" class="btn btn-xs btn-soft" data-action="set-theme" data-theme="${mir.themeKey}">Usar tema</button>
                    <button type="button" class="btn btn-xs btn-accent" data-action="open-community" data-key="${key}">Abrir →</button>
                  </div>
                </div>
                <h2 class="font-display" style="margin:10px 0 2px;font-size:1.12rem">${escapeHtml(p.communityName)}</h2>
                <div class="font-mono text-faint" style="font-size:11px">@${escapeHtml(p.displayName)} · ${escapeHtml(p.communityTagline)}</div>
                <p class="text-secondary" style="font-size:0.85rem;margin:8px 0 10px">${escapeHtml(p.communityDescription)}</p>
                <div class="blog-stats" style="margin-top:0">
                  <span><strong>${st.posts}</strong> ${st.posts === 1 ? 'post' : 'posts'}</span>
                  <span><strong>${formatNumber(st.likes)}</strong> curtidas</span>
                  <span><strong>${formatNumber(st.comments)}</strong> comentários</span>
                </div>
              </div>
            </article>`;
        }).join('')}
      </div>`;
  }

  const key = ui.selectedCommunity;
  const p = store.adminProfiles[key];
  const mir = getMiraculousByAdmin(key);
  const banner = resolveAssetUrl(p.communityBannerUrl || p.bannerUrl || mir.defaultBanner);
  const st = stats[key] || { posts: 0, likes: 0, comments: 0 };

  const commPosts = getFilteredPosts(
    store.visiblePosts.filter((post) => post.communityKey === key || (post.communityKey === 'geral' && post.authorKey === key)),
    { search: ui.commSearch, sort: ui.commSort, author: 'all', theme: 'all', media: 'all', tag: '' }
  );

  return `
    <div>
      <button type="button" class="btn btn-xs btn-ghost" data-action="nav" data-view="communities">
        ${iconSvg('arrowLeft', 'ico-xs')} Todas as comunidades
      </button>
    </div>

    <section class="blog-header">
      <div class="blog-banner">
        <img src="${escapeAttr(banner)}" alt="Banner ${escapeAttr(p.communityName)}" />
        <div class="blog-banner-overlay"></div>
        <div class="blog-banner-top">${themeBadgeHtml(mir.themeKey)}</div>
      </div>
      <div class="blog-header-body">
        <div class="blog-header-toprow">
          ${avatarHtml({ src: p.avatarUrl, name: p.displayName, adminKey: key, size: 'xl', showRing: true })}
          <div class="blog-header-actions">
            <button type="button" class="btn btn-sm btn-ghost" data-action="open-rules" data-key="${key}">${iconSvg('info', 'ico-xs')} Regras</button>
            <button type="button" class="btn btn-sm btn-soft" data-action="set-theme" data-theme="${mir.themeKey}">${iconSvg('palette', 'ico-xs')} Aplicar tema ${mir.label}</button>
            ${
              store.isAdmin
                ? `<button type="button" class="btn btn-sm btn-accent" data-action="open-new-post" data-community="${key}">${iconSvg('plus', 'ico-xs')} Postar aqui</button>`
                : ''
            }
          </div>
        </div>
        <h1 class="blog-title">${escapeHtml(p.communityName)}</h1>
        <p class="blog-tagline">@${escapeHtml(p.displayName)} · ${escapeHtml(p.communityTagline)}</p>
        <p class="blog-bio">${escapeHtml(p.communityDescription)}</p>
        <div class="blog-stats">
          <span><strong>${st.posts}</strong> ${st.posts === 1 ? 'post' : 'posts'}</span>
          <span><strong>${formatNumber(st.likes)}</strong> curtidas</span>
          <span><strong>${formatNumber(st.comments)}</strong> comentários</span>
        </div>
      </div>
    </section>

    <section class="feed-controls">
      <div class="search-wrap">
        <span class="search-ico">${iconSvg('search', 'ico-sm')}</span>
        <input id="comm-search-input" type="search" class="input" value="${escapeAttr(ui.commSearch)}" placeholder="Buscar dentro da comunidade de ${escapeAttr(p.displayName)}..." />
      </div>
      <div class="sort-row">
        <div class="sort-pills">
          <button type="button" class="pill ${ui.commSort === 'newest' ? 'active' : ''}" data-action="set-comm-sort" data-val="newest">Mais novos</button>
          <button type="button" class="pill ${ui.commSort === 'liked' ? 'active' : ''}" data-action="set-comm-sort" data-val="liked">Mais curtidos</button>
          <button type="button" class="pill ${ui.commSort === 'oldest' ? 'active' : ''}" data-action="set-comm-sort" data-val="oldest">Mais antigos</button>
        </div>
        <span class="font-mono text-faint" style="font-size:11px">${commPosts.length} ${commPosts.length === 1 ? 'post' : 'posts'}</span>
      </div>
    </section>

    <section class="post-list">
      ${
        commPosts.length
          ? commPosts.map(renderPostCard).join('')
          : '<div class="empty-box">Nenhuma postagem nesta comunidade com o filtro atual.</div>'
      }
    </section>`;
}

function renderMiraculousView() {
  const key = ui.selectedMiraculous || 'cabra';
  const mir = MIRACULOUS_DATA[key] || MIRACULOUS_DATA.cabra;
  const s = mir.specs;

  return `
    <div class="card" style="padding:18px 20px">
      <h1 class="font-display" style="margin:0 0 4px;font-size:1.35rem">Guia dos 3 Miraculous</h1>
      <p class="text-secondary" style="margin:0;font-size:0.86rem">Referência rápida dos 3 Miraculous que inspiram os temas escuros e as comunidades do blog.</p>
    </div>

    <div class="mir-tabs">
      ${THEME_ORDER.map((k) => {
        const m = MIRACULOUS_DATA[k];
        const active = k === key;
        return `
          <button type="button" class="mir-tab" data-action="select-miraculous" data-key="${k}" style="${active ? `background:${m.colors.soft};border-color:${m.colors.border};color:${m.colors.text}` : ''}">
            ${miraculousIconSvg(k, 'ico-sm')}
            <span>${m.label}</span>
          </button>`;
      }).join('')}
    </div>

    <section class="blog-header">
      <div class="blog-banner">
        <img src="${escapeAttr(mir.defaultBanner)}" alt="Banner ${escapeAttr(mir.fullName)}" />
        <div class="blog-banner-overlay"></div>
        <div class="blog-banner-top">${themeBadgeHtml(key)}</div>
      </div>
      <div class="blog-header-body">
        <div class="blog-header-toprow">
          ${avatarHtml({ name: mir.label, adminKey: mir.adminKey, size: 'xl', showRing: true })}
          <div class="blog-header-actions">
            <button type="button" class="btn btn-sm btn-ghost" data-action="open-community" data-key="${mir.adminKey}">Comunidade de ${mir.adminKey}</button>
            <button type="button" class="btn btn-sm btn-accent" data-action="set-theme" data-theme="${key}">
              ${store.activeTheme === key ? `${iconSvg('check', 'ico-xs')} Tema ativo` : `Ativar tema ${mir.label}`}
            </button>
          </div>
        </div>

        <h2 class="blog-title">${escapeHtml(mir.fullName)}</h2>
        <p class="blog-tagline">Admin: @${escapeHtml(mir.adminKey)} · Kwami: ${escapeHtml(s.kwami)} · Conceito: ${escapeHtml(s.conceito)}</p>

        <div class="swatch-grid" style="margin-top:14px">
          ${mir.paletteSwatches
            .map(
              (sw) => `
            <div class="swatch-item">
              <span class="swatch-dot" style="background:${sw.hex}"></span>
              <div style="min-width:0">
                <div class="truncate" style="font-size:11px;font-weight:600">${escapeHtml(sw.name)}</div>
                <div class="font-mono text-faint" style="font-size:10px">${sw.hex}</div>
              </div>
            </div>`
            )
            .join('')}
        </div>

        <div class="spec-grid" style="margin-top:14px">
          <div class="spec-box">
            <div class="spec-label">Kwami</div>
            <div class="spec-value">${escapeHtml(s.kwami)}</div>
            <div class="spec-desc">${escapeHtml(s.kwamiAparicao)}</div>
            <div class="spec-desc">${escapeHtml(s.kwamiPersonalidade)}</div>
          </div>
          <div class="spec-box">
            <div class="spec-label">Joia</div>
            <div class="spec-value">${escapeHtml(s.joia)}</div>
            <div class="spec-desc">${escapeHtml(s.joiaDetalhes)}</div>
            <div class="spec-desc"><strong>6ª temporada:</strong> ${escapeHtml(s.joiaTemporada6)}</div>
          </div>
          <div class="spec-box">
            <div class="spec-label">Poder especial</div>
            <div class="spec-value">${escapeHtml(s.poderEspecial)}</div>
            <div class="spec-desc">${escapeHtml(s.poderDescricao)}</div>
          </div>
          <div class="spec-box">
            <div class="spec-label">Ferramenta</div>
            <div class="spec-value">${escapeHtml(s.ferramenta)}</div>
            <div class="spec-desc">${escapeHtml(s.ferramentaUso)}</div>
          </div>
          <div class="spec-box">
            <div class="spec-label">Frases de ativação / desativação</div>
            <div class="spec-desc" style="margin-top:0"><strong>Ativação:</strong> ${escapeHtml(s.ativacao)}</div>
            <div class="spec-desc"><strong>Desativação:</strong> ${escapeHtml(s.desativacao)}</div>
          </div>
          <div class="spec-box">
            <div class="spec-label">Portador & origem</div>
            <div class="spec-value">${escapeHtml(s.portadorAtual)}</div>
            <div class="spec-desc">${escapeHtml(s.origemCaixa)}</div>
          </div>
        </div>

        <div class="spec-box" style="margin-top:10px">
          <div class="spec-label">Limitações conhecidas</div>
          <ul class="rich-list" style="color:var(--text-secondary);font-size:0.83rem;margin-bottom:0">
            ${s.limitacoes.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}
          </ul>
        </div>

        <div class="spec-box" style="margin-top:10px">
          <div class="spec-label">Curiosidades</div>
          <ul class="rich-list" style="color:var(--text-secondary);font-size:0.83rem;margin-bottom:0">
            ${s.curiosidades.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}
          </ul>
        </div>
      </div>
    </section>`;
}

/* ==================== RENDER PRINCIPAL ==================== */

function renderApp() {
  syncDocumentTheme();

  // Preserva foco nos campos de busca se estiver digitando
  const activeEl = document.activeElement;
  const focusId = activeEl && (activeEl.id === 'feed-search-input' || activeEl.id === 'comm-search-input') ? activeEl.id : null;
  const selStart = focusId ? activeEl.selectionStart : null;
  const selEnd = focusId ? activeEl.selectionEnd : null;

  const stats = getStatsByAdmin();
  let mainContent = '';
  if (ui.view === 'communities') mainContent = renderCommunitiesView(stats);
  else if (ui.view === 'miraculous') mainContent = renderMiraculousView();
  else mainContent = renderFeedView();

  appRoot.innerHTML = `
    ${renderMobileTopbar()}
    <div class="app-shell">
      ${renderLeftSidebar(stats)}
      <main class="main-col">
        ${mainContent}
        <footer class="site-footer">
          <div>${escapeHtml(store.blogConfig.footerText || 'Trio da Confusão — litlegot, abrax e psique.')}</div>
          <div class="font-mono" style="margin-top:4px;font-size:10.5px">${statusBadgeHtml()}</div>
        </footer>
      </main>
      ${renderRightSidebar()}
    </div>
    ${renderMobileBottomNav()}`;

  if (focusId) {
    const next = document.getElementById(focusId);
    if (next) {
      next.focus();
      if (typeof selStart === 'number') next.setSelectionRange(selStart, selEnd ?? selStart);
    }
  }
}

function renderModal() {
  const html = renderModalHtml({ store, ui, bgAudio });
  modalRoot.innerHTML = html;
  document.body.classList.toggle('modal-open', Boolean(html || ui.lightbox));
}

function renderLightbox() {
  const lb = ui.lightbox;
  if (!lb || !lb.items?.length) {
    lightboxRoot.innerHTML = '';
    document.body.classList.toggle('modal-open', Boolean(ui.modal));
    return;
  }
  const cur = lb.items[lb.index] || lb.items[0];
  const src = resolveAssetUrl(cur.url);
  lightboxRoot.innerHTML = `
    <div class="lightbox-backdrop" data-action="close-lightbox-bg" role="dialog" aria-modal="true">
      <div class="lightbox-top">
        <span>${lb.index + 1} / ${lb.items.length}</span>
        <div style="display:flex;gap:8px">
          <a href="${escapeAttr(src)}" target="_blank" rel="noopener noreferrer" class="btn-icon" style="background:rgba(255,255,255,0.1);color:#fff" title="Abrir original">${iconSvg('extLink', 'ico-sm')}</a>
          <button type="button" class="btn-icon" style="background:rgba(255,255,255,0.1);color:#fff" data-action="close-lightbox" aria-label="Fechar imagem">${iconSvg('x', 'ico-sm')}</button>
        </div>
      </div>
      ${lb.items.length > 1 ? `<button type="button" class="lightbox-nav lightbox-prev" data-action="lb-prev" aria-label="Anterior">${iconSvg('chevLeft', 'ico-lg')}</button>` : ''}
      <img src="${escapeAttr(src)}" alt="${escapeAttr(cur.caption || 'Imagem')}" class="lightbox-img" />
      ${lb.items.length > 1 ? `<button type="button" class="lightbox-nav lightbox-next" data-action="lb-next" aria-label="Próxima">${iconSvg('chevRight', 'ico-lg')}</button>` : ''}
      ${cur.caption ? `<div style="margin-top:12px;color:#cbd5e1;font-size:0.84rem;text-align:center;max-width:680px">${escapeHtml(cur.caption)}</div>` : ''}
    </div>`;
  document.body.classList.add('modal-open');
}

function renderToasts(list) {
  toastRoot.innerHTML = (list || [])
    .map(
      (t) => `
      <div class="toast-item toast-${escapeAttr(t.type)}">
        <span>${escapeHtml(t.message)}</span>
        <button type="button" data-action="dismiss-toast" data-id="${escapeAttr(t.id)}" aria-label="Fechar aviso" style="color:var(--text-faint);display:flex">${iconSvg('x', 'ico-xs')}</button>
      </div>`
    )
    .join('');
}

function openModal(modalObj) {
  if ((modalObj.type === 'post-editor' || modalObj.type === 'admin-panel') && !store.isAdmin) {
    store.addToast('Acesso restrito aos administradores.', 'error');
    return;
  }
  ui.modal = modalObj;
  if (modalObj.type === 'profile') {
    ui.profileDraft = { ...store.anonProfile };
  }
  if (modalObj.type === 'comments') {
    ui.commentComposer = { text: '', gifUrl: '', replyTo: null, showGiphy: false };
  }
  if (modalObj.type === 'admin-login') {
    ui.loginError = '';
    ui.loginBusy = false;
  }
  if (modalObj.type === 'post' && modalObj.postId) {
    window.history.replaceState(null, '', `#post=${encodeURIComponent(modalObj.postId)}`);
  }
  renderModal();
}

function closeModal() {
  const wasPost = ui.modal?.type === 'post';
  ui.modal = null;
  ui.editor = null;
  if (wasPost && window.location.hash.startsWith('#post=')) {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  renderModal();
}

function openNewPostEditor(communityKey = 'geral') {
  if (!store.isAdmin) return;
  const authorKey = store.currentAdminKey || 'litlegot';
  const themeKey = ADMIN_TO_THEME[communityKey !== 'geral' ? communityKey : authorKey] || 'cabra';
  ui.editor = {
    id: null,
    title: '',
    content: '',
    authorKey,
    communityKey,
    themeKey,
    hashtagsText: '',
    media: [],
    pinned: false,
    status: 'published',
    showGiphy: false,
    uploadProgress: null,
  };
  openModal({ type: 'post-editor' });
}

function openEditPostEditor(postId) {
  if (!store.isAdmin) return;
  const p = store.postsMap[postId];
  if (!p) return;
  ui.editor = {
    id: p.id,
    title: p.title || '',
    content: p.content || '',
    authorKey: p.authorKey || store.currentAdminKey || 'litlegot',
    communityKey: p.communityKey || 'geral',
    themeKey: p.themeKey || 'cabra',
    hashtagsText: (p.hashtags || []).join(', '),
    media: JSON.parse(JSON.stringify(p.media || [])),
    pinned: Boolean(p.pinned),
    status: p.status === 'draft' ? 'draft' : 'published',
    showGiphy: false,
    uploadProgress: null,
  };
  openModal({ type: 'post-editor' });
}

/** Captura o que o admin já digitou no editor antes de re-renderizar (ex: ao adicionar mídia). */
function syncEditorDraftFromDom() {
  if (!ui.editor) return;
  const t = document.getElementById('ed-title');
  if (!t) return;
  ui.editor.title = t.value;
  ui.editor.content = document.getElementById('ed-content')?.value ?? ui.editor.content;
  ui.editor.authorKey = document.getElementById('ed-author')?.value ?? ui.editor.authorKey;
  ui.editor.communityKey = document.getElementById('ed-comm')?.value ?? ui.editor.communityKey;
  ui.editor.themeKey = document.getElementById('ed-theme')?.value ?? ui.editor.themeKey;
  ui.editor.hashtagsText = document.getElementById('ed-tags')?.value ?? ui.editor.hashtagsText;
  ui.editor.pinned = Boolean(document.getElementById('ed-pinned')?.checked);
  ui.editor.status = document.getElementById('ed-status')?.value ?? ui.editor.status;
}

function syncProfileDraftFromDom() {
  if (!ui.profileDraft) return;
  const n = document.getElementById('vp-name');
  const a = document.getElementById('vp-avatar');
  if (n) ui.profileDraft.name = n.value;
  if (a) ui.profileDraft.avatarUrl = a.value;
}

function syncCommentDraftFromDom() {
  const ta = document.getElementById('comment-textarea');
  if (ta) ui.commentComposer.text = ta.value;
}

const modalCtx = {
  store,
  ui,
  bgAudio,
  closeModal,
  renderModal,
  renderApp,
};

/* ==================== DELEGAÇÃO GLOBAL DE EVENTOS ==================== */

document.addEventListener('click', async (ev) => {
  const target = ev.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  if (action === 'close-modal-backdrop') {
    if (ev.target === target) closeModal();
    return;
  }
  if (action === 'close-modal') {
    closeModal();
    return;
  }
  if (action === 'close-lightbox' || (action === 'close-lightbox-bg' && ev.target === target)) {
    ui.lightbox = null;
    renderLightbox();
    return;
  }
  if (action === 'lb-prev' && ui.lightbox) {
    ui.lightbox.index = (ui.lightbox.index - 1 + ui.lightbox.items.length) % ui.lightbox.items.length;
    renderLightbox();
    return;
  }
  if (action === 'lb-next' && ui.lightbox) {
    ui.lightbox.index = (ui.lightbox.index + 1) % ui.lightbox.items.length;
    renderLightbox();
    return;
  }
  if (action === 'open-lightbox') {
    try {
      const items = JSON.parse(target.dataset.lbItems || '[]');
      const index = Math.max(0, Number(target.dataset.lbIndex || 0));
      if (items.length) {
        ui.lightbox = { items, index };
        renderLightbox();
      }
    } catch {
      /* ignore */
    }
    return;
  }
  if (action === 'load-embed') {
    const slot = target.closest('[data-embed-slot]');
    const url = target.dataset.embedUrl;
    const title = target.dataset.embedTitle || 'Vídeo';
    if (slot && url) {
      const autoUrl = url.includes('youtube') && !url.includes('autoplay=1')
        ? `${url}${url.includes('?') ? '&' : '?'}autoplay=1`
        : url;
      slot.innerHTML = `<iframe src="${escapeAttr(autoUrl)}" title="${escapeAttr(title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
    }
    return;
  }
  if (action === 'nav') {
    ui.view = target.dataset.view || 'feed';
    if (ui.view === 'communities') ui.selectedCommunity = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderApp();
    return;
  }
  if (action === 'open-community') {
    ui.view = 'communities';
    ui.selectedCommunity = target.dataset.key || 'litlegot';
    ui.commSearch = '';
    ui.commSort = 'newest';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderApp();
    return;
  }
  if (action === 'select-miraculous') {
    ui.selectedMiraculous = target.dataset.key || 'cabra';
    renderApp();
    return;
  }
  if (action === 'open-modal') {
    openModal({ type: target.dataset.modal });
    return;
  }
  if (action === 'open-rules') {
    openModal({ type: 'rules', adminKey: target.dataset.key || 'litlegot' });
    return;
  }
  if (action === 'open-post') {
    openModal({ type: 'post', postId: target.dataset.postId });
    return;
  }
  if (action === 'open-comments') {
    openModal({ type: 'comments', postId: target.dataset.postId });
    return;
  }
  if (action === 'set-theme') {
    store.setTheme(target.dataset.theme, true);
    if (ui.modal) renderModal();
    return;
  }
  if (action === 'set-global-theme' && store.isAdmin) {
    await store.updateBlogConfig({ defaultTheme: target.dataset.theme });
    store.setTheme(target.dataset.theme, true);
    renderModal();
    return;
  }
  if (action === 'audio-toggle') {
    await bgAudio.toggle();
    return;
  }
  if (action === 'audio-mute') {
    bgAudio.toggleMute();
    return;
  }
  if (action === 'audio-mode') {
    bgAudio.setMode(target.dataset.mode || 'auto');
    return;
  }
  if (action === 'set-filter') {
    ui.filters[target.dataset.key] = target.dataset.val;
    renderApp();
    if (ui.modal?.type === 'filters') renderModal();
    return;
  }
  if (action === 'toggle-filter-saved') {
    ui.filters.savedOnly = !ui.filters.savedOnly;
    renderApp();
    if (ui.modal?.type === 'filters') renderModal();
    return;
  }
  if (action === 'toggle-filter-drafts' && store.isAdmin) {
    ui.filters.draftsOnly = !ui.filters.draftsOnly;
    renderApp();
    if (ui.modal?.type === 'filters') renderModal();
    return;
  }
  if (action === 'clear-chip') {
    const k = target.dataset.key;
    ui.filters[k] = k === 'savedOnly' || k === 'draftsOnly' ? false : target.dataset.val;
    renderApp();
    return;
  }
  if (action === 'clear-search') {
    ui.filters.search = '';
    renderApp();
    return;
  }
  if (action === 'reset-filters') {
    ui.filters = {
      search: '',
      sort: 'newest',
      author: 'all',
      theme: 'all',
      media: 'all',
      tag: '',
      savedOnly: false,
      draftsOnly: false,
    };
    renderApp();
    if (ui.modal?.type === 'filters') renderModal();
    return;
  }
  if (action === 'filter-tag') {
    const tag = target.dataset.tag || '';
    ui.view = 'feed';
    ui.filters.tag = ui.filters.tag === tag ? '' : tag;
    if (ui.modal?.type === 'post') closeModal();
    renderApp();
    return;
  }
  if (action === 'set-comm-sort') {
    ui.commSort = target.dataset.val || 'newest';
    renderApp();
    return;
  }
  if (action === 'toggle-expand') {
    const id = target.dataset.postId;
    ui.expandedPosts[id] = !ui.expandedPosts[id];
    renderApp();
    return;
  }
  if (action === 'like-post') {
    await store.toggleLikePost(target.dataset.postId);
    if (ui.modal?.type === 'post') renderModal();
    return;
  }
  if (action === 'bookmark-post') {
    store.toggleBookmark(target.dataset.postId);
    if (ui.modal?.type === 'post') renderModal();
    return;
  }
  if (action === 'share-post') {
    const base = window.location.href.split('#')[0];
    await copyTextWithToast(store, `${base}#post=${encodeURIComponent(target.dataset.postId)}`, 'Link do post copiado!');
    return;
  }
  if (action === 'copy-text') {
    await copyTextWithToast(store, target.dataset.text || '');
    return;
  }
  if (action === 'export-backup') {
    exportBackupNow(store);
    return;
  }
  if (action === 'dismiss-toast') {
    store.dismissToast(target.dataset.id);
    return;
  }

  // Visitante
  if (action === 'pick-avatar-preset') {
    syncProfileDraftFromDom();
    ui.profileDraft = { ...(ui.profileDraft || store.anonProfile), presetId: target.dataset.preset };
    renderModal();
    return;
  }
  if (action === 'clear-visitor-avatar') {
    syncProfileDraftFromDom();
    ui.profileDraft = { ...(ui.profileDraft || store.anonProfile), avatarUrl: '' };
    renderModal();
    return;
  }
  if (action === 'regen-anon-id') {
    store.regenerateAnonId();
    ui.profileDraft = { ...(ui.profileDraft || {}), ...store.anonProfile };
    renderModal();
    return;
  }

  // Comentários
  if (action === 'like-comment') {
    syncCommentDraftFromDom();
    await store.toggleLikeComment(target.dataset.postId, target.dataset.commentId);
    renderModal();
    return;
  }
  if (action === 'reply-comment') {
    syncCommentDraftFromDom();
    ui.commentComposer.replyTo = { id: target.dataset.commentId, name: target.dataset.authorName };
    renderModal();
    document.getElementById('comment-textarea')?.focus();
    return;
  }
  if (action === 'cancel-reply') {
    syncCommentDraftFromDom();
    ui.commentComposer.replyTo = null;
    renderModal();
    return;
  }
  if (action === 'delete-comment') {
    syncCommentDraftFromDom();
    await store.deleteComment(target.dataset.postId, target.dataset.commentId);
    renderModal();
    return;
  }
  if (action === 'insert-emoji') {
    const ta = document.getElementById('comment-textarea');
    if (ta) {
      ta.value += target.dataset.emoji || '';
      ui.commentComposer.text = ta.value;
      ta.focus();
    }
    return;
  }
  if (action === 'clear-comment-gif') {
    syncCommentDraftFromDom();
    ui.commentComposer.gifUrl = '';
    renderModal();
    return;
  }
  if (action === 'toggle-comment-giphy') {
    syncCommentDraftFromDom();
    ui.commentComposer.showGiphy = !ui.commentComposer.showGiphy;
    renderModal();
    if (ui.commentComposer.showGiphy && !ui.giphy.items.length) {
      runGiphySearch('', modalCtx);
    }
    return;
  }

  // GIPHY compartilhado (comentário e editor)
  if (action === 'search-giphy') {
    const q = document.getElementById('giphy-search-input')?.value || '';
    if (target.dataset.target === 'editor') syncEditorDraftFromDom();
    else syncCommentDraftFromDom();
    runGiphySearch(q, modalCtx);
    return;
  }
  if (action === 'close-giphy') {
    if (target.dataset.target === 'editor' && ui.editor) {
      syncEditorDraftFromDom();
      ui.editor.showGiphy = false;
    } else {
      syncCommentDraftFromDom();
      ui.commentComposer.showGiphy = false;
    }
    renderModal();
    return;
  }
  if (action === 'pick-giphy') {
    const url = target.dataset.url;
    if (target.dataset.target === 'editor' && ui.editor) {
      syncEditorDraftFromDom();
      ui.editor.media = [...(ui.editor.media || []), { url, type: 'gif', provider: 'GIPHY', caption: '' }];
      ui.editor.showGiphy = false;
    } else {
      syncCommentDraftFromDom();
      ui.commentComposer.gifUrl = url;
      ui.commentComposer.showGiphy = false;
    }
    renderModal();
    return;
  }

  // Admin auth / ações protegidas
  if (action === 'set-login-tab') {
    ui.loginTab = target.dataset.tab || 'login';
    ui.loginError = '';
    renderModal();
    return;
  }
  if (action === 'logout-admin') {
    await store.logoutAdmin();
    closeModal();
    return;
  }
  if (action === 'open-new-post' && store.isAdmin) {
    openNewPostEditor(target.dataset.community || 'geral');
    return;
  }
  if (action === 'edit-post' && store.isAdmin) {
    openEditPostEditor(target.dataset.postId);
    return;
  }
  if (action === 'pin-post' && store.isAdmin) {
    await store.togglePinPost(target.dataset.postId);
    if (ui.modal?.type === 'admin-panel') renderModal();
    return;
  }
  if (action === 'delete-post' && store.isAdmin) {
    if (window.confirm('Tem certeza que deseja excluir esta postagem?')) {
      const pid = target.dataset.postId;
      await store.deletePost(pid);
      if (ui.modal?.type === 'post') closeModal();
      else if (ui.modal?.type === 'admin-panel') renderModal();
    }
    return;
  }
  if (action === 'toggle-editor-giphy' && store.isAdmin && ui.editor) {
    syncEditorDraftFromDom();
    ui.editor.showGiphy = !ui.editor.showGiphy;
    renderModal();
    if (ui.editor.showGiphy && !ui.giphy.items.length) {
      runGiphySearch('', modalCtx);
    }
    return;
  }
  if (action === 'editor-add-link' && store.isAdmin && ui.editor) {
    syncEditorDraftFromDom();
    const url = document.getElementById('ed-media-url')?.value || '';
    const caption = document.getElementById('ed-media-caption')?.value || '';
    const item = resolveMediaLink(url, caption);
    if (!item) {
      store.addToast('Informe uma URL válida (https://...).', 'error');
      return;
    }
    ui.editor.media = [...(ui.editor.media || []), item];
    renderModal();
    return;
  }
  if (action === 'editor-remove-media' && store.isAdmin && ui.editor) {
    syncEditorDraftFromDom();
    const idx = Number(target.dataset.idx);
    ui.editor.media = (ui.editor.media || []).filter((_, i) => i !== idx);
    renderModal();
    return;
  }
  if (action === 'set-admin-tab' && store.isAdmin) {
    ui.adminTab = target.dataset.tab || 'posts';
    renderModal();
    return;
  }
  if (action === 'set-admin-edit-key' && store.isAdmin) {
    ui.adminEditKey = target.dataset.key || 'litlegot';
    renderModal();
    return;
  }
  if (action === 'sync-firebase' && store.isAdmin) {
    await store.syncAllToFirebase();
    renderModal();
    return;
  }
  if (action === 'clear-seeds' && store.isAdmin) {
    if (window.confirm('Apagar todos os posts iniciais de exemplo?')) {
      await store.clearSeedPosts();
      renderModal();
    }
  }
});

document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.id === 'feed-search-input') {
    ui.filters.search = el.value;
    renderApp();
  } else if (el.id === 'comm-search-input') {
    ui.commSearch = el.value;
    renderApp();
  } else if (el.dataset.input === 'audio-volume') {
    bgAudio.setVolume(parseFloat(el.value));
  }
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.matches('input[type="file"][data-upload]')) {
    if (el.dataset.upload === 'visitor-avatar') syncProfileDraftFromDom();
    if (el.dataset.upload.startsWith('editor-')) syncEditorDraftFromDom();
    handleFileUploadInput(el, modalCtx);
  }
});

document.addEventListener('submit', (ev) => {
  const form = ev.target.closest('form');
  if (!form) return;
  ev.preventDefault();
  bindModalSubmit(form, modalCtx);
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && ev.target?.id === 'giphy-search-input') {
    ev.preventDefault();
    const tgt = ev.target.dataset.giphyTarget;
    if (tgt === 'editor') syncEditorDraftFromDom();
    else syncCommentDraftFromDom();
    runGiphySearch(ev.target.value || '', modalCtx);
    return;
  }
  if (ev.key === 'Escape') {
    if (ui.lightbox) {
      ui.lightbox = null;
      renderLightbox();
    } else if (ui.modal) {
      closeModal();
    }
  } else if (ui.lightbox && ev.key === 'ArrowLeft') {
    ui.lightbox.index = (ui.lightbox.index - 1 + ui.lightbox.items.length) % ui.lightbox.items.length;
    renderLightbox();
  } else if (ui.lightbox && ev.key === 'ArrowRight') {
    ui.lightbox.index = (ui.lightbox.index + 1) % ui.lightbox.items.length;
    renderLightbox();
  }
});

/* ==================== DEEP LINK #post=ID ==================== */

function checkHashDeepLink() {
  const hash = window.location.hash || '';
  if (hash.startsWith('#post=')) {
    const postId = decodeURIComponent(hash.slice(6));
    if (postId && store.visiblePosts.some((p) => p.id === postId)) {
      openModal({ type: 'post', postId });
    }
  }
}
window.addEventListener('hashchange', checkHashDeepLink);

/* ==================== ASSINATURAS E INICIALIZAÇÃO ==================== */

store.subscribe(() => {
  renderApp();
  if (ui.modal && ['comments', 'post', 'themes', 'filters'].includes(ui.modal.type)) {
    renderModal();
  }
  if (store.needsAdminLink && ui.modal?.type === 'admin-login') {
    renderModal();
  }
});

store.subscribeToasts(renderToasts);

bgAudio.subscribe((st) => {
  const pct = `${Math.round((st.muted ? 0 : st.volume) * 100)}%`;
  const sidePct = document.getElementById('side-vol-pct');
  const modalPct = document.getElementById('modal-vol-pct');
  if (sidePct) sidePct.textContent = pct;
  if (modalPct) modalPct.textContent = pct;

  // Atualiza sliders e botões sem destruir um arraste de volume em andamento
  const draggingSlider = document.activeElement?.dataset?.input === 'audio-volume';
  if (!draggingSlider) {
    renderApp();
    if (ui.modal?.type === 'sound' || ui.modal?.type === 'more') {
      renderModal();
    }
  }
});

// Boot
bgAudio.init(audioEl, {
  themeKey: store.activeTheme,
  customUrl: store.blogConfig.customAudioUrl,
  customName: store.blogConfig.customAudioName,
});

renderApp();
checkHashDeepLink();
store.initFirebase();
