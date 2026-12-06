/**
 * Renderizadores e manipuladores de todos os popups/modais do Trio da Confusão.
 * Nenhuma UI de administração é renderizada quando store.isAdmin === false.
 */

import {
  ADMIN_ORDER,
  AMBIENT_TRACKS,
  getMiraculousByAdmin,
  getMiraculousByTheme,
  MIRACULOUS_DATA,
  RTDB_RULES_SNIPPET,
  THEME_ORDER,
} from './data.js';
import {
  AVATAR_PRESETS,
  avatarHtml,
  compressImageFile,
  copyToClipboard,
  downloadJson,
  escapeAttr,
  escapeHtml,
  fetchGiphyGifs,
  formatFullDate,
  formatNumber,
  formatRelativeDate,
  iconSvg,
  miraculousIconSvg,
  QUICK_EMOJIS,
  renderRichText,
  resolveAssetUrl,
  resolveMediaLink,
  themeBadgeHtml,
  uploadToCloudinary,
  uploadToImgBB,
} from './utils.js';

export function buildMediaGridHtml(mediaList, { renderMediaUrlKey = '' } = {}) {
  const items = Array.isArray(mediaList) ? mediaList.filter((m) => m && (m.url || typeof m === 'string')) : [];
  if (!items.length) return '';

  const normalized = items
    .map((m) => {
      const base = m?.type ? m : resolveMediaLink(m?.url || m, m?.caption);
      if (!base) return null;
      return {
        ...base,
        url: resolveAssetUrl(base.url),
        thumbUrl: base.thumbUrl ? resolveAssetUrl(base.thumbUrl) : '',
      };
    })
    .filter(Boolean);

  if (!normalized.length) return '';

  const imgItems = normalized.filter((m) => m.type === 'image' || m.type === 'gif');
  const colsCls = normalized.length >= 2 && normalized.every((m) => m.type === 'image' || m.type === 'gif') ? 'cols-2' : '';

  const cards = normalized
    .map((item, idx) => {
      const captionHtml = item.caption
        ? `<div class="media-caption">${escapeHtml(item.caption)}</div>`
        : '';

      if (item.type === 'image' || item.type === 'gif') {
        const lbIdx = imgItems.indexOf(item);
        const lbPayload = escapeAttr(JSON.stringify(imgItems.map((x) => ({ url: x.url, caption: x.caption || '' }))));
        return `
          <div class="media-item">
            <div class="media-img-wrap" data-action="open-lightbox" data-lb-index="${lbIdx}" data-lb-items="${lbPayload}">
              <img src="${escapeAttr(item.url)}" alt="${escapeAttr(item.caption || 'Imagem da postagem')}" loading="lazy" />
              ${item.type === 'gif' ? '<span class="media-tag">GIF</span>' : ''}
            </div>
            ${captionHtml}
          </div>`;
      }

      if (item.type === 'video') {
        return `
          <div class="media-item">
            <div class="media-video-wrap">
              <video src="${escapeAttr(item.url)}" controls preload="metadata" playsinline></video>
            </div>
            ${captionHtml}
          </div>`;
      }

      if (item.type === 'youtube' || item.type === 'vimeo' || item.type === 'iframe' || item.type === 'drive') {
        const key = `${renderMediaUrlKey}_${idx}`;
        const thumb = item.thumbUrl
          ? `<img src="${escapeAttr(item.thumbUrl)}" alt="${escapeAttr(item.caption || item.provider || 'Vídeo')}" loading="lazy" onerror="this.style.display='none'" />`
          : '';
        return `
          <div class="media-item">
            <div class="media-video-wrap" data-embed-slot="${escapeAttr(key)}">
              ${thumb}
              <button type="button" class="play-overlay-btn" data-action="load-embed" data-embed-url="${escapeAttr(item.embedUrl || item.url)}" data-embed-title="${escapeAttr(item.caption || item.provider || 'Mídia incorporada')}">
                <span class="play-circle">${iconSvg('play', 'ico-lg')}</span>
                <span class="play-label">${escapeHtml(item.provider || 'Vídeo')} · Clique para carregar</span>
              </button>
            </div>
            ${captionHtml}
          </div>`;
      }

      return `
        <div class="media-item">
          <a href="${escapeAttr(item.url)}" target="_blank" rel="noopener noreferrer" class="media-link-card">
            <div style="min-width:0;flex:1">
              <div class="font-mono text-faint" style="font-size:11px">${escapeHtml(item.provider || 'link externo')}</div>
              <div class="truncate text-primary" style="font-size:0.84rem;font-weight:500">${escapeHtml(item.caption || item.url)}</div>
            </div>
            <span class="btn-icon">${iconSvg('extLink', 'ico-sm')}</span>
          </a>
        </div>`;
    })
    .join('');

  return `<div class="media-grid ${colsCls}">${cards}</div>`;
}

function modalShell({ size = 'md', title, subtitle = '', icon = '', bodyHtml, footerHtml = '' }) {
  return `
    <div class="modal-backdrop" data-action="close-modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-panel modal-${size}" data-modal-panel="true">
        <div class="modal-handle"></div>
        <div class="modal-header">
          <div style="min-width:0;flex:1">
            <h2 class="modal-title">${icon}${title}</h2>
            ${subtitle ? `<p class="modal-subtitle">${subtitle}</p>` : ''}
          </div>
          <button type="button" class="btn-icon" data-action="close-modal" aria-label="Fechar popup">
            ${iconSvg('x', 'ico-sm')}
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    </div>`;
}

export function renderModalHtml(ctx) {
  const { store, ui, bgAudio } = ctx;
  const modal = ui.modal;
  if (!modal) return '';

  // Guarda estrita: visitantes anônimos NUNCA veem editor ou painel admin
  if ((modal.type === 'post-editor' || modal.type === 'admin-panel') && !store.isAdmin) {
    return '';
  }

  switch (modal.type) {
    case 'sound':
      return renderSoundModal(store, bgAudio);
    case 'themes':
      return renderThemesModal(store);
    case 'filters':
      return renderFiltersModal(store, ui);
    case 'profile':
      return renderVisitorProfileModal(store, ui);
    case 'comments':
      return renderCommentsModal(store, ui, modal.postId);
    case 'post':
      return renderPostDetailModal(store, modal.postId);
    case 'rules':
      return renderRulesModal(store, modal.adminKey);
    case 'more':
      return renderMoreModal(store, bgAudio);
    case 'admin-login':
      return renderAdminLoginModal(store, ui);
    case 'post-editor':
      return renderPostEditorModal(store, ui);
    case 'admin-panel':
      return renderAdminPanelModal(store, ui);
    default:
      return '';
  }
}

/* ==================== SOM DE FUNDO ==================== */

function renderSoundModal(store, bgAudio) {
  const st = bgAudio.getState();
  const volPct = Math.round((st.muted ? 0 : st.volume) * 100);
  const trackList = [
    {
      id: 'auto',
      label: 'Automático (segue o tema ativo)',
      subtitle: `Agora: ${AMBIENT_TRACKS[store.activeTheme]?.label || 'Cabra'}`,
      color: 'var(--accent)',
    },
    ...THEME_ORDER.map((k) => AMBIENT_TRACKS[k]),
  ];
  if (st.hasCustomTrack) {
    trackList.push({
      id: 'custom',
      label: st.customName || 'Trilha personalizada',
      subtitle: 'Link configurado pelos admins no Painel Admin',
      color: '#34d399',
    });
  }

  const bodyHtml = `
    <div class="card" style="padding:14px;background:var(--bg-base);margin-bottom:14px">
      <div style="display:flex;align-items:center;gap:12px">
        <button type="button" class="sound-play-circle ${st.isPlaying ? 'is-playing' : ''}" style="width:46px;height:46px" data-action="audio-toggle" aria-label="${st.isPlaying ? 'Pausar som de fundo' : 'Tocar som de fundo'}">
          ${iconSvg(st.isPlaying ? 'pause' : 'play', 'ico-md')}
        </button>
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:7px">
            <span class="eq-bars ${st.isPlaying ? 'playing' : ''}"><span></span><span></span><span></span></span>
            <strong class="truncate" style="font-size:0.92rem">${escapeHtml(st.track.label)}</strong>
          </div>
          <div class="text-faint truncate" style="font-size:0.78rem;margin-top:2px">
            ${st.isLoading ? 'Carregando áudio…' : st.isPlaying ? 'Tocando em loop contínuo' : 'Pausado · clique para ativar'}
          </div>
        </div>
        <button type="button" class="btn-icon" data-action="audio-mute" title="${st.muted ? 'Ativar som' : 'Silenciar'}">
          ${iconSvg(st.muted || st.volume === 0 ? 'volumeOff' : 'volumeOn', 'ico-sm')}
        </button>
      </div>

      <div class="sound-slider-row" style="margin-top:14px">
        <span class="font-mono text-faint" style="font-size:11px;width:52px">Volume</span>
        <input type="range" min="0" max="1" step="0.02" value="${st.muted ? 0 : st.volume}" class="range-slider" data-input="audio-volume" aria-label="Volume do som de fundo" />
        <span class="font-mono text-secondary" style="font-size:11px;width:36px;text-align:right" id="modal-vol-pct">${volPct}%</span>
      </div>
      ${st.lastError ? `<div class="field-hint" style="margin-top:8px;color:var(--warn)">${escapeHtml(st.lastError)}</div>` : ''}
    </div>

    <div class="field-label" style="margin-bottom:8px">Escolha a trilha de fundo</div>
    <div style="display:flex;flex-direction:column;gap:7px">
      ${trackList
        .map(
          (t) => `
          <button type="button" class="sound-track-opt ${st.mode === t.id ? 'active' : ''}" data-action="audio-mode" data-mode="${escapeAttr(t.id)}">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              <span class="nav-dot" style="background:${t.color};width:10px;height:10px"></span>
              <div style="min-width:0">
                <div class="truncate" style="font-size:0.84rem;font-weight:600;color:var(--text-primary)">${escapeHtml(t.label)}</div>
                <div class="truncate text-faint" style="font-size:11px">${escapeHtml(t.subtitle)}</div>
              </div>
            </div>
            ${st.mode === t.id ? `<span class="text-accent">${iconSvg('check', 'ico-sm')}</span>` : ''}
          </button>`
        )
        .join('')}
    </div>

    <p class="field-hint" style="margin-top:12px;line-height:1.5">
      As 3 trilhas vêm salvas na pasta <code class="inline-code">audio/</code> do site. Navegadores exigem um clique inicial para liberar o áudio. Os admins também podem colocar um link <code class="inline-code">.mp3</code>/<code class="inline-code">.wav</code> próprio em <strong>Painel Admin → Geral</strong>.
    </p>`;

  return modalShell({
    size: 'sm',
    title: 'Som de fundo',
    subtitle: 'Trilha ambiente suave com loop contínuo',
    icon: iconSvg('music', 'ico-md'),
    bodyHtml,
  });
}

/* ==================== TEMAS ==================== */

function renderThemesModal(store) {
  const items = THEME_ORDER.map((key) => {
    const mir = MIRACULOUS_DATA[key];
    const active = store.activeTheme === key;
    const isGlobal = store.blogConfig.defaultTheme === key;
    return `
      <div class="card" style="padding:14px;background:${active ? mir.colors.soft : 'var(--bg-base)'};border-color:${active ? mir.colors.border : 'var(--border-subtle)'};margin-bottom:10px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div style="display:flex;align-items:center;gap:11px;min-width:0">
            <div class="avatar avatar-md" style="background:${mir.colors.surface};color:${mir.colors.primary};border-color:${mir.colors.border}">
              ${miraculousIconSvg(key, 'avatar-svg')}
            </div>
            <div style="min-width:0">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <strong class="font-display" style="font-size:0.95rem">${escapeHtml(mir.label)}</strong>
                <span class="font-mono text-faint" style="font-size:11px">· @${escapeHtml(mir.adminKey)}</span>
                ${isGlobal ? '<span class="pin-pill">Padrão global</span>' : ''}
              </div>
              <div class="text-secondary" style="font-size:0.78rem;margin-top:2px">${escapeHtml(mir.shortDesc)}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm ${active ? 'btn-accent' : 'btn-ghost'}" data-action="set-theme" data-theme="${key}">
            ${active ? `${iconSvg('check', 'ico-xs')} Ativo` : 'Usar'}
          </button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:6px">
            ${mir.paletteSwatches
              .map(
                (s) => `<span title="${escapeAttr(s.name)} (${s.hex})" style="width:18px;height:18px;border-radius:5px;background:${s.hex};border:1px solid rgba(255,255,255,0.2);display:inline-block"></span>`
              )
              .join('')}
            <span class="font-mono text-faint" style="font-size:10.5px;margin-left:4px">Kwami: ${escapeHtml(mir.specs.kwami)}</span>
          </div>
          ${
            store.isAdmin && !isGlobal
              ? `<button type="button" class="btn btn-xs btn-ghost" data-action="set-global-theme" data-theme="${key}">Definir como padrão</button>`
              : ''
          }
        </div>
      </div>`;
  }).join('');

  return modalShell({
    size: 'md',
    title: 'Temas do blog',
    subtitle: 'Escolha entre os 3 temas escuros (salvo no seu navegador)',
    icon: iconSvg('palette', 'ico-md'),
    bodyHtml: items,
  });
}

/* ==================== FILTROS ==================== */

function renderFiltersModal(store, ui) {
  const f = ui.filters;
  const sortOpts = [
    { id: 'newest', label: 'Mais novos' },
    { id: 'liked', label: 'Mais curtidos' },
    { id: 'oldest', label: 'Mais antigos' },
    { id: 'commented', label: 'Mais comentados' },
  ];
  const mediaOpts = [
    { id: 'all', label: 'Qualquer mídia' },
    { id: 'image', label: 'Imagens' },
    { id: 'video', label: 'Vídeos' },
    { id: 'gif', label: 'GIFs' },
    { id: 'link', label: 'Links' },
    { id: 'text', label: 'Somente texto' },
  ];
  const tags = store.allHashtags;

  const bodyHtml = `
    <div class="field">
      <div class="field-label">Ordenar postagens</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${sortOpts
          .map(
            (o) => `<button type="button" class="pill ${f.sort === o.id ? 'active' : ''}" data-action="set-filter" data-key="sort" data-val="${o.id}">${o.label}</button>`
          )
          .join('')}
      </div>
    </div>

    <div class="field">
      <div class="field-label">Filtrar por admin / autor</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="pill ${f.author === 'all' ? 'active' : ''}" data-action="set-filter" data-key="author" data-val="all">Todos</button>
        ${ADMIN_ORDER.map(
          (k) => `<button type="button" class="pill ${f.author === k ? 'active' : ''}" data-action="set-filter" data-key="author" data-val="${k}">@${k}</button>`
        ).join('')}
      </div>
    </div>

    <div class="field">
      <div class="field-label">Filtrar por tema</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="pill ${f.theme === 'all' ? 'active' : ''}" data-action="set-filter" data-key="theme" data-val="all">Todos</button>
        ${THEME_ORDER.map(
          (k) => `<button type="button" class="pill ${f.theme === k ? 'active' : ''}" data-action="set-filter" data-key="theme" data-val="${k}">${MIRACULOUS_DATA[k].label}</button>`
        ).join('')}
      </div>
    </div>

    <div class="field">
      <div class="field-label">Tipo de mídia</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${mediaOpts
          .map(
            (o) => `<button type="button" class="pill ${f.media === o.id ? 'active' : ''}" data-action="set-filter" data-key="media" data-val="${o.id}">${o.label}</button>`
          )
          .join('')}
      </div>
    </div>

    <div class="field">
      <div class="field-label">Atalhos</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="pill ${f.savedOnly ? 'active' : ''}" data-action="toggle-filter-saved">
          ${iconSvg('bookmark', 'ico-xs')} Apenas salvos (${Object.keys(store.bookmarks).length})
        </button>
        ${
          store.isAdmin
            ? `<button type="button" class="pill ${f.draftsOnly ? 'active' : ''}" data-action="toggle-filter-drafts">${iconSvg('eyeOff', 'ico-xs')} Apenas rascunhos</button>`
            : ''
        }
      </div>
    </div>

    ${
      tags.length
        ? `<div class="field">
            <div class="field-label">Hashtags (${tags.length})</div>
            <div class="tag-cloud">
              <button type="button" class="tag-pill ${!f.tag ? 'active' : ''}" data-action="set-filter" data-key="tag" data-val="">Todas</button>
              ${tags
                .map(
                  (t) => `<button type="button" class="tag-pill ${f.tag === t.tag ? 'active' : ''}" data-action="set-filter" data-key="tag" data-val="${escapeAttr(t.tag)}">#${escapeHtml(t.tag)} <span class="text-faint">${t.count}</span></button>`
                )
                .join('')}
            </div>
          </div>`
        : ''
    }`;

  const footerHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <button type="button" class="btn btn-sm btn-ghost" data-action="reset-filters">Limpar filtros</button>
      <button type="button" class="btn btn-sm btn-accent" data-action="close-modal">Aplicar</button>
    </div>`;

  return modalShell({
    size: 'md',
    title: 'Filtros e organização',
    subtitle: 'Combine tema, admin, tipo de mídia, hashtag e ordenação',
    icon: iconSvg('sliders', 'ico-md'),
    bodyHtml,
    footerHtml,
  });
}

/* ==================== PERFIL DO VISITANTE ANÔNIMO ==================== */

function renderVisitorProfileModal(store, ui) {
  const draft = ui.profileDraft || { ...store.anonProfile };
  const previewName = draft.name || `Anônimo (${store.anonProfile.id.slice(-4)})`;

  const bodyHtml = `
    <div style="display:flex;align-items:center;gap:14px;padding:12px;border-radius:14px;background:var(--bg-base);border:1px solid var(--border-subtle);margin-bottom:14px">
      ${avatarHtml({
        src: draft.avatarUrl,
        name: previewName,
        presetId: draft.presetId,
        size: 'xl',
        showRing: true,
      })}
      <div style="min-width:0;flex:1">
        <div class="font-display" style="font-size:1rem;font-weight:700">${escapeHtml(previewName)}</div>
        <div class="font-mono text-faint" style="font-size:11.5px;margin-top:2px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span>ID: ${escapeHtml(store.anonProfile.id)}</span>
          <button type="button" class="btn btn-xs btn-ghost" data-action="copy-text" data-text="${escapeAttr(store.anonProfile.id)}">${iconSvg('copy', 'ico-xs')} Copiar</button>
        </div>
        <div class="field-hint" style="margin-top:4px">Visitantes podem comentar, curtir e salvar posts sem criar conta.</div>
      </div>
    </div>

    <form id="visitor-profile-form">
      <div class="field">
        <label class="field-label" for="vp-name">Nome de identificação <span class="field-hint">máx. 32</span></label>
        <input id="vp-name" class="input" maxlength="32" value="${escapeAttr(draft.name || '')}" placeholder="Ex: rafa, duda, camila..." />
      </div>

      <div class="field">
        <label class="field-label" for="vp-avatar">Foto de perfil (link ou upload)</label>
        <div style="display:flex;gap:7px">
          <input id="vp-avatar" class="input font-mono" style="font-size:0.78rem" value="${escapeAttr(draft.avatarUrl || '')}" placeholder="https://... (opcional)" />
          <label class="btn btn-sm btn-ghost" style="cursor:pointer">
            ${iconSvg('upload', 'ico-xs')} Foto
            <input type="file" accept="image/*" class="hidden-input" data-upload="visitor-avatar" />
          </label>
          ${
            draft.avatarUrl
              ? `<button type="button" class="btn btn-sm btn-ghost" data-action="clear-visitor-avatar" title="Remover foto">${iconSvg('trash', 'ico-xs')}</button>`
              : ''
          }
        </div>
        <span class="field-hint">Envia para o ImgBB automaticamente (com fallback local comprimido se estiver offline).</span>
      </div>

      <div class="field">
        <div class="field-label">Cor do avatar (quando sem foto)</div>
        <div class="preset-grid">
          ${AVATAR_PRESETS.map(
            (p) => `
            <button type="button" class="preset-btn ${draft.presetId === p.id ? 'active' : ''}" data-action="pick-avatar-preset" data-preset="${p.id}">
              <span style="width:26px;height:26px;border-radius:50%;background:${p.bg};color:${p.fg};border:1px solid ${p.fg}44;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px">${escapeHtml((previewName[0] || '?').toUpperCase())}</span>
              <span>${p.label}</span>
            </button>`
          ).join('')}
        </div>
      </div>

      <div class="divider"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-xs btn-ghost" data-action="regen-anon-id">${iconSvg('refresh', 'ico-xs')} Gerar novo ID</button>
        <div style="display:flex;gap:7px">
          <button type="button" class="btn btn-sm btn-ghost" data-action="close-modal">Cancelar</button>
          <button type="submit" class="btn btn-sm btn-accent">Salvar perfil</button>
        </div>
      </div>
    </form>`;

  return modalShell({
    size: 'md',
    title: 'Seu perfil de visitante',
    subtitle: 'Personalize como você aparece nos comentários',
    icon: iconSvg('user', 'ico-md'),
    bodyHtml,
  });
}

/* ==================== COMENTÁRIOS ==================== */

function renderCommentsModal(store, ui, postId) {
  const post = store.postsMap[postId];
  if (!post) {
    return modalShell({
      size: 'md',
      title: 'Comentários',
      bodyHtml: '<div class="empty-box">Postagem não encontrada.</div>',
    });
  }

  const all = store.getCommentsForPost(postId);
  const roots = all.filter((c) => !c.parentId || !all.some((x) => x.id === c.parentId));
  const byParent = {};
  all.forEach((c) => {
    if (c.parentId && all.some((x) => x.id === c.parentId)) {
      byParent[c.parentId] = byParent[c.parentId] || [];
      byParent[c.parentId].push(c);
    }
  });

  const renderOne = (c, isReply = false) => {
    const liked = Boolean(store.likedComments[`${postId}:${c.id}`]);
    const canDel = store.canDeleteComment(c);
    const adminProf = c.isAdmin && c.adminKey ? store.adminProfiles[c.adminKey] : null;
    const displayName = adminProf ? adminProf.displayName : c.authorName || 'Anônimo';
    const avatarSrc = adminProf ? adminProf.avatarUrl : c.authorAvatar || '';
    const lbItems = c.gifUrl ? escapeAttr(JSON.stringify([{ url: c.gifUrl, caption: 'GIF no comentário' }])) : '';

    return `
      <div class="comment-item">
        ${avatarHtml({
          src: avatarSrc,
          name: displayName,
          adminKey: c.isAdmin ? c.adminKey : null,
          presetId: c.presetId || 'slate',
          size: isReply ? 'xs' : 'sm',
        })}
        <div class="comment-bubble">
          <div class="comment-meta">
            <strong class="text-primary">${escapeHtml(displayName)}</strong>
            ${c.isAdmin ? '<span class="role-pill">Admin</span>' : `<span class="font-mono text-faint" style="font-size:10px">${escapeHtml(c.authorId || '')}</span>`}
            <span class="font-mono text-faint" style="font-size:10.5px">· ${escapeHtml(formatRelativeDate(c.createdAt))}</span>
          </div>
          ${c.text ? `<p class="comment-text">${escapeHtml(c.text).replace(/\n/g, '<br />')}</p>` : ''}
          ${
            c.gifUrl
              ? `<img src="${escapeAttr(c.gifUrl)}" alt="GIF" class="comment-gif" loading="lazy" data-action="open-lightbox" data-lb-index="0" data-lb-items="${lbItems}" />`
              : ''
          }
          <div class="comment-actions">
            <button type="button" class="comment-act-btn ${liked ? 'liked' : ''}" data-action="like-comment" data-post-id="${escapeAttr(postId)}" data-comment-id="${escapeAttr(c.id)}">
              ${iconSvg(liked ? 'heartFill' : 'heart', 'ico-xs')} ${Number(c.likesCount || 0)}
            </button>
            ${
              !isReply
                ? `<button type="button" class="comment-act-btn" data-action="reply-comment" data-comment-id="${escapeAttr(c.id)}" data-author-name="${escapeAttr(displayName)}">${iconSvg('reply', 'ico-xs')} Responder</button>`
                : ''
            }
            ${
              canDel
                ? `<button type="button" class="comment-act-btn danger" data-action="delete-comment" data-post-id="${escapeAttr(postId)}" data-comment-id="${escapeAttr(c.id)}">${iconSvg('trash', 'ico-xs')} Apagar</button>`
                : ''
            }
          </div>
        </div>
      </div>
      ${
        byParent[c.id]?.length
          ? `<div class="comment-replies">${byParent[c.id].map((r) => renderOne(r, true)).join('')}</div>`
          : ''
      }`;
  };

  const cState = ui.commentComposer || { text: '', gifUrl: '', replyTo: null, showGiphy: false };
  const giphyBox = cState.showGiphy ? renderInlineGiphyPicker(ui, 'comment') : '';

  const listHtml = roots.length
    ? roots.map((c) => renderOne(c, false)).join('')
    : `<div class="empty-box" style="padding:28px 16px">Nenhum comentário ainda. Seja a primeira pessoa a comentar!</div>`;

  const senderLabel = store.isAdmin
    ? `Comentando como <strong>@${escapeHtml(store.currentAdminKey)}</strong> <span class="role-pill">Admin</span>`
    : `Comentando como <strong>${escapeHtml(store.anonProfile.name || `Anônimo (${store.anonProfile.id.slice(-4)})`)}</strong> · <button type="button" class="inline-tag" data-action="open-modal" data-modal="profile">editar perfil</button>`;

  const footerHtml = `
    <form id="comment-form" data-post-id="${escapeAttr(postId)}">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;font-size:11.5px;color:var(--text-faint)">
        <span>${senderLabel}</span>
      </div>
      ${
        cState.replyTo
          ? `<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 9px;border-radius:8px;background:var(--accent-soft);font-size:11.5px;margin-bottom:6px;color:var(--accent-text)">
              <span>Respondendo a <strong>${escapeHtml(cState.replyTo.name)}</strong></span>
              <button type="button" data-action="cancel-reply" aria-label="Cancelar resposta">${iconSvg('x', 'ico-xs')}</button>
            </div>`
          : ''
      }
      ${
        cState.gifUrl
          ? `<div style="position:relative;display:inline-block;margin-bottom:7px">
              <img src="${escapeAttr(cState.gifUrl)}" alt="GIF selecionado" style="max-height:92px;border-radius:9px;border:1px solid var(--border-strong)" />
              <button type="button" data-action="clear-comment-gif" style="position:absolute;top:4px;right:4px;width:22px;height:22px;border-radius:50%;background:rgba(0,0,0,0.8);color:#fff;display:flex;align-items:center;justify-content:center">${iconSvg('x', 'ico-xs')}</button>
            </div>`
          : ''
      }
      <div class="emoji-bar">
        ${QUICK_EMOJIS.map((em) => `<button type="button" class="emoji-btn" data-action="insert-emoji" data-emoji="${em}">${em}</button>`).join('')}
      </div>
      <div style="display:flex;gap:7px;align-items:flex-end">
        <textarea id="comment-textarea" class="textarea" rows="2" maxlength="1200" style="min-height:44px;max-height:110px;padding:0.5rem 0.72rem" placeholder="Escreva um comentário...">${escapeHtml(cState.text || '')}</textarea>
        <button type="button" class="btn-icon ${cState.showGiphy ? 'mobile-sound-btn active' : ''}" style="height:40px;width:40px" data-action="toggle-comment-giphy" title="Inserir GIF (GIPHY)">
          <span class="font-mono" style="font-size:10px;font-weight:700">GIF</span>
        </button>
        <button type="submit" class="btn btn-accent" style="height:40px;padding:0 13px" aria-label="Enviar comentário">
          ${iconSvg('send', 'ico-sm')}
        </button>
      </div>
    </form>`;

  return modalShell({
    size: 'md',
    title: `Comentários (${all.length})`,
    subtitle: escapeHtml(post.title || 'Postagem'),
    icon: iconSvg('comment', 'ico-md'),
    bodyHtml: giphyBox + listHtml,
    footerHtml,
  });
}

function renderInlineGiphyPicker(ui, target) {
  const g = ui.giphy;
  return `
    <div class="card" style="padding:11px;background:var(--bg-base);margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:7px;margin-bottom:8px">
        <input id="giphy-search-input" class="input" style="height:34px;font-size:0.8rem" value="${escapeAttr(g.query || '')}" placeholder="Buscar GIF no GIPHY..." data-giphy-target="${target}" />
        <button type="button" class="btn btn-sm btn-ghost" data-action="search-giphy" data-target="${target}">${iconSvg('search', 'ico-xs')}</button>
        <button type="button" class="btn-icon" style="width:32px;height:32px" data-action="close-giphy" data-target="${target}">${iconSvg('x', 'ico-xs')}</button>
      </div>
      ${
        g.loading
          ? '<div class="text-faint" style="text-align:center;padding:18px;font-size:0.8rem">Buscando GIFs…</div>'
          : g.error
          ? `<div class="alert-box alert-error" style="margin:0">${escapeHtml(g.error)}</div>`
          : `<div class="gif-grid">${(g.items || [])
              .map(
                (item) => `<button type="button" class="gif-tile" data-action="pick-giphy" data-target="${target}" data-url="${escapeAttr(item.url)}" title="${escapeAttr(item.title)}"><img src="${escapeAttr(item.previewUrl)}" alt="${escapeAttr(item.title)}" loading="lazy" /></button>`
              )
              .join('')}</div>`
      }
      <div class="font-mono text-faint" style="font-size:9.5px;text-align:right;margin-top:6px">Powered by GIPHY</div>
    </div>`;
}

/* ==================== DETALHE DO POST ==================== */

function renderPostDetailModal(store, postId) {
  const post = store.visiblePosts.find((p) => p.id === postId);
  if (!post) {
    return modalShell({
      size: 'lg',
      title: 'Postagem não encontrada',
      bodyHtml: '<div class="empty-box">Esta postagem pode ter sido removida ou está em rascunho.</div>',
    });
  }

  const author = store.adminProfiles[post.authorKey] || { displayName: post.authorKey, avatarUrl: '' };
  const mir = getMiraculousByTheme(post.themeKey);
  const liked = Boolean(store.likedPosts[post.id]);
  const saved = Boolean(store.bookmarks[post.id]);
  const { html } = renderRichText(post.content);

  const bodyHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px">
      <div style="display:flex;align-items:center;gap:10px">
        ${avatarHtml({ src: author.avatarUrl, name: author.displayName, adminKey: post.authorKey, size: 'md', showRing: true })}
        <div>
          <div style="font-weight:600;font-size:0.9rem;display:flex;align-items:center;gap:6px">
            @${escapeHtml(author.displayName)}
            <span class="role-pill">Admin</span>
          </div>
          <div class="font-mono text-faint" style="font-size:11px">${escapeHtml(formatFullDate(post.createdAt))}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        ${post.pinned ? `<span class="pin-pill">${iconSvg('pin', 'ico-xs')} Fixado</span>` : ''}
        ${post.status === 'draft' ? '<span class="draft-pill">Rascunho</span>' : ''}
        ${themeBadgeHtml(post.themeKey)}
      </div>
    </div>

    <h3 class="font-display" style="font-size:1.35rem;font-weight:700;margin:0 0 12px;line-height:1.28;color:var(--text-primary)">
      ${escapeHtml(post.title)}
    </h3>

    <div class="rich-text">${html}</div>

    ${buildMediaGridHtml(post.media, { renderMediaUrlKey: `detail_${post.id}` })}

    ${
      post.hashtags?.length
        ? `<div class="post-tags">${post.hashtags
            .map((t) => `<button type="button" class="tag-pill" data-action="filter-tag" data-tag="${escapeAttr(t)}">#${escapeHtml(t)}</button>`)
            .join('')}</div>`
        : ''
    }`;

  const footerHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:4px">
        <button type="button" class="action-btn ${liked ? 'liked' : ''}" data-action="like-post" data-post-id="${escapeAttr(post.id)}">
          ${iconSvg(liked ? 'heartFill' : 'heart', 'ico-sm')} ${formatNumber(post.likesCount)}
        </button>
        <button type="button" class="action-btn" data-action="open-comments" data-post-id="${escapeAttr(post.id)}">
          ${iconSvg('comment', 'ico-sm')} ${formatNumber(post.commentsCount)}
        </button>
        <button type="button" class="action-btn ${saved ? 'saved' : ''}" data-action="bookmark-post" data-post-id="${escapeAttr(post.id)}">
          ${iconSvg(saved ? 'bookmarkFill' : 'bookmark', 'ico-sm')}
        </button>
        <button type="button" class="action-btn" data-action="share-post" data-post-id="${escapeAttr(post.id)}">
          ${iconSvg('share', 'ico-sm')} Copiar link
        </button>
      </div>
      ${
        store.isAdmin
          ? `<div style="display:flex;gap:6px">
              <button type="button" class="btn btn-xs btn-ghost" data-action="edit-post" data-post-id="${escapeAttr(post.id)}">${iconSvg('edit', 'ico-xs')} Editar</button>
              <button type="button" class="btn btn-xs btn-danger" data-action="delete-post" data-post-id="${escapeAttr(post.id)}">${iconSvg('trash', 'ico-xs')} Excluir</button>
            </div>`
          : ''
      }
    </div>`;

  return modalShell({
    size: 'lg',
    title: 'Postagem completa',
    subtitle: `${post.communityKey === 'geral' ? 'Feed geral' : `Comunidade de ${post.communityKey}`} · Tema ${mir.label}`,
    bodyHtml,
    footerHtml,
  });
}

/* ==================== REGRAS DA COMUNIDADE ==================== */

function renderRulesModal(store, adminKey) {
  const prof = store.adminProfiles[adminKey] || store.adminProfiles.litlegot;
  const rules = Array.isArray(prof.communityRules) ? prof.communityRules : [];
  const bodyHtml = `
    <p class="text-secondary" style="font-size:0.86rem;margin-top:0">${escapeHtml(prof.communityDescription || '')}</p>
    <ol class="rich-list" style="color:var(--text-primary);font-size:0.88rem;line-height:1.65">
      ${rules.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
    </ol>`;
  return modalShell({
    size: 'sm',
    title: `Regras · ${escapeHtml(prof.communityName)}`,
    subtitle: `Responsável: @${escapeHtml(prof.displayName)}`,
    icon: iconSvg('info', 'ico-md'),
    bodyHtml,
  });
}

/* ==================== MENU MAIS ==================== */

function renderMoreModal(store, bgAudio) {
  const st = bgAudio.getState();
  const bodyHtml = `
    <div style="display:flex;flex-direction:column;gap:7px">
      <button type="button" class="sound-track-opt" data-action="open-modal" data-modal="sound">
        <span style="display:flex;align-items:center;gap:10px">${iconSvg('music', 'ico-sm')} <strong>Som de fundo</strong></span>
        <span class="font-mono text-faint" style="font-size:11px">${st.isPlaying ? 'Tocando' : 'Pausado'}</span>
      </button>
      <button type="button" class="sound-track-opt" data-action="open-modal" data-modal="themes">
        <span style="display:flex;align-items:center;gap:10px">${iconSvg('palette', 'ico-sm')} <strong>Trocar tema</strong></span>
        <span class="font-mono text-faint" style="font-size:11px">${MIRACULOUS_DATA[store.activeTheme]?.label}</span>
      </button>
      <button type="button" class="sound-track-opt" data-action="open-modal" data-modal="filters">
        <span style="display:flex;align-items:center;gap:10px">${iconSvg('sliders', 'ico-sm')} <strong>Filtros e ordenação</strong></span>
        ${iconSvg('chevRight', 'ico-sm')}
      </button>
      <button type="button" class="sound-track-opt" data-action="open-modal" data-modal="profile">
        <span style="display:flex;align-items:center;gap:10px">${iconSvg('user', 'ico-sm')} <strong>Perfil de visitante</strong></span>
        <span class="font-mono text-faint" style="font-size:11px">${escapeHtml(store.anonProfile.id)}</span>
      </button>
      <button type="button" class="sound-track-opt" data-action="copy-text" data-text="${escapeAttr(window.location.href.split('#')[0])}">
        <span style="display:flex;align-items:center;gap:10px">${iconSvg('link', 'ico-sm')} <strong>Copiar link do blog</strong></span>
        ${iconSvg('copy', 'ico-xs')}
      </button>
      <button type="button" class="sound-track-opt" data-action="export-backup">
        <span style="display:flex;align-items:center;gap:10px">${iconSvg('download', 'ico-sm')} <strong>Baixar backup (.json)</strong></span>
        ${iconSvg('chevRight', 'ico-sm')}
      </button>
      <div class="divider"></div>
      ${
        store.isAdmin
          ? `<button type="button" class="sound-track-opt" data-action="open-new-post">
              <span style="display:flex;align-items:center;gap:10px">${iconSvg('plus', 'ico-sm')} <strong>Nova postagem</strong></span>
              <span class="role-pill">Admin</span>
            </button>
            <button type="button" class="sound-track-opt" data-action="open-modal" data-modal="admin-panel">
              <span style="display:flex;align-items:center;gap:10px">${iconSvg('settings', 'ico-sm')} <strong>Painel Admin</strong></span>
              <span class="font-mono text-faint" style="font-size:11px">@${escapeHtml(store.currentAdminKey)}</span>
            </button>
            <button type="button" class="sound-track-opt" data-action="logout-admin" style="color:var(--danger)">
              <span style="display:flex;align-items:center;gap:10px">${iconSvg('logout', 'ico-sm')} <strong>Sair do modo admin</strong></span>
            </button>`
          : `<button type="button" class="sound-track-opt" data-action="open-modal" data-modal="admin-login">
              <span style="display:flex;align-items:center;gap:10px">${iconSvg('lock', 'ico-sm')} <strong>Entrar como admin</strong></span>
              <span class="font-mono text-faint" style="font-size:10.5px">Restrito</span>
            </button>`
      }
    </div>`;

  return modalShell({
    size: 'sm',
    title: 'Mais opções',
    subtitle: 'Atalhos, som, backup e acesso administrativo',
    icon: iconSvg('more', 'ico-md'),
    bodyHtml,
  });
}

/* ==================== LOGIN ADMIN (Firebase Auth) ==================== */

function renderAdminLoginModal(store, ui) {
  const tab = store.needsAdminLink ? 'link' : ui.loginTab || 'login';
  const errHtml = ui.loginError ? `<div class="alert-box alert-error">${escapeHtml(ui.loginError)}</div>` : '';

  if (tab === 'link' && store.authUser) {
    const bodyHtml = `
      ${errHtml}
      <div class="alert-box alert-info">
        Você entrou com <strong>${escapeHtml(store.authUser.email || '')}</strong>, mas esta conta ainda não está vinculada a um dos 3 admins. Selecione seu perfil e informe a chave da equipe.
      </div>
      <form id="admin-link-form">
        <div class="field">
          <label class="field-label" for="al-key">Seu perfil de admin</label>
          <select id="al-key" class="select">
            <option value="litlegot">litlegot · Cabra</option>
            <option value="abrax">abrax · Galo</option>
            <option value="psique">psique · Borboleta</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="al-secret">Chave secreta da equipe</label>
          <input id="al-secret" type="password" class="input" required placeholder="Digite a SECRET_KEY" />
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px">
          <button type="button" class="btn btn-sm btn-ghost" data-action="logout-admin">Sair</button>
          <button type="submit" class="btn btn-sm btn-accent" ${ui.loginBusy ? 'disabled' : ''}>${ui.loginBusy ? 'Vinculando…' : 'Vincular perfil'}</button>
        </div>
      </form>`;
    return modalShell({
      size: 'sm',
      title: 'Vincular conta de admin',
      subtitle: 'Etapa única após o primeiro login',
      icon: iconSvg('shield', 'ico-md'),
      bodyHtml,
    });
  }

  const tabsHtml = `
    <div class="tab-bar">
      <button type="button" class="pill ${tab === 'login' ? 'active' : ''}" data-action="set-login-tab" data-tab="login">Entrar</button>
      <button type="button" class="pill ${tab === 'register' ? 'active' : ''}" data-action="set-login-tab" data-tab="register">Primeiro acesso</button>
      <button type="button" class="pill ${tab === 'reset' ? 'active' : ''}" data-action="set-login-tab" data-tab="reset">Esqueci a senha</button>
    </div>`;

  let formHtml = '';
  if (tab === 'login') {
    formHtml = `
      <form id="admin-login-form">
        <div class="field">
          <label class="field-label" for="login-email">E-mail de administrador</label>
          <input id="login-email" type="email" class="input" required autocomplete="email" placeholder="admin@email.com" />
        </div>
        <div class="field">
          <label class="field-label" for="login-pass">Senha</label>
          <input id="login-pass" type="password" class="input" required autocomplete="current-password" placeholder="Sua senha" />
        </div>
        <button type="submit" class="btn btn-accent" style="width:100%;margin-top:6px" ${ui.loginBusy ? 'disabled' : ''}>
          ${ui.loginBusy ? 'Entrando…' : 'Entrar no painel'}
        </button>
      </form>`;
  } else if (tab === 'register') {
    formHtml = `
      <div class="alert-box alert-info">
        Exclusivo para <strong>litlegot</strong>, <strong>abrax</strong> e <strong>psique</strong>. Exige a chave secreta da equipe.
      </div>
      <form id="admin-register-form">
        <div class="field">
          <label class="field-label" for="reg-admin">Perfil de admin</label>
          <select id="reg-admin" class="select">
            <option value="litlegot">litlegot · Tema Cabra</option>
            <option value="abrax">abrax · Tema Galo</option>
            <option value="psique">psique · Tema Borboleta</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="reg-email">E-mail</label>
          <input id="reg-email" type="email" class="input" required placeholder="seu@email.com" />
        </div>
        <div class="field">
          <label class="field-label" for="reg-pass">Senha (mínimo 6 caracteres)</label>
          <input id="reg-pass" type="password" class="input" minlength="6" required placeholder="Crie uma senha forte" />
        </div>
        <div class="field">
          <label class="field-label" for="reg-secret">Chave secreta da equipe</label>
          <input id="reg-secret" type="password" class="input" required placeholder="Cole a SECRET_KEY" />
        </div>
        <button type="submit" class="btn btn-accent" style="width:100%;margin-top:6px" ${ui.loginBusy ? 'disabled' : ''}>
          ${ui.loginBusy ? 'Criando conta…' : 'Cadastrar admin'}
        </button>
      </form>`;
  } else {
    formHtml = `
      <form id="admin-reset-form">
        <div class="field">
          <label class="field-label" for="reset-email">E-mail cadastrado</label>
          <input id="reset-email" type="email" class="input" required placeholder="admin@email.com" />
        </div>
        <button type="submit" class="btn btn-accent" style="width:100%;margin-top:6px" ${ui.loginBusy ? 'disabled' : ''}>
          ${ui.loginBusy ? 'Enviando…' : 'Enviar link de redefinição'}
        </button>
      </form>`;
  }

  return modalShell({
    size: 'sm',
    title: 'Acesso administrativo',
    subtitle: 'Autenticação via Firebase Auth (e-mail e senha)',
    icon: iconSvg('lock', 'ico-md'),
    bodyHtml:
      tabsHtml +
      errHtml +
      formHtml +
      `<p class="field-hint" style="margin-top:12px">Visitantes anônimos não precisam fazer login para curtir ou comentar.</p>`,
  });
}

/* ==================== EDITOR DE POST (ADMIN ONLY) ==================== */

function renderPostEditorModal(store, ui) {
  const ed = ui.editor;
  if (!ed) return '';
  const isEdit = Boolean(ed.id);
  const giphyBox = ed.showGiphy ? renderInlineGiphyPicker(ui, 'editor') : '';

  const mediaListHtml = (ed.media || [])
    .map(
      (m, i) => `
      <div style="display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:11px;background:var(--bg-base);border:1px solid var(--border-subtle)">
        ${
          m.type === 'image' || m.type === 'gif'
            ? `<img src="${escapeAttr(resolveAssetUrl(m.url))}" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:7px;flex-shrink:0" />`
            : `<div class="btn-icon" style="width:44px;height:44px">${iconSvg(m.type === 'link' ? 'link' : 'video', 'ico-md')}</div>`
        }
        <div style="min-width:0;flex:1">
          <div class="font-mono text-accent" style="font-size:10.5px">${escapeHtml((m.provider || m.type || 'mídia').toUpperCase())}</div>
          <div class="truncate text-primary" style="font-size:0.78rem">${escapeHtml(m.caption || m.url)}</div>
        </div>
        <button type="button" class="btn-icon" data-action="editor-remove-media" data-idx="${i}" title="Remover mídia">${iconSvg('trash', 'ico-xs')}</button>
      </div>`
    )
    .join('');

  const bodyHtml = `
    <form id="post-editor-form">
      <div class="field">
        <label class="field-label" for="ed-title">Título da postagem</label>
        <input id="ed-title" class="input" required maxlength="140" value="${escapeAttr(ed.title || '')}" placeholder="Ex: Novo desenho da semana..." />
      </div>

      <div class="form-grid-3">
        <div class="field">
          <label class="field-label" for="ed-author">Publicar como</label>
          <select id="ed-author" class="select">
            ${ADMIN_ORDER.map((k) => `<option value="${k}" ${ed.authorKey === k ? 'selected' : ''}>@${k}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="ed-comm">Comunidade</label>
          <select id="ed-comm" class="select">
            <option value="geral" ${ed.communityKey === 'geral' ? 'selected' : ''}>Geral (feed principal)</option>
            ${ADMIN_ORDER.map((k) => `<option value="${k}" ${ed.communityKey === k ? 'selected' : ''}>Comunidade de ${k}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="ed-theme">Tema do card</label>
          <select id="ed-theme" class="select">
            ${THEME_ORDER.map((k) => `<option value="${k}" ${ed.themeKey === k ? 'selected' : ''}>${MIRACULOUS_DATA[k].label}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="ed-content">Texto <span class="field-hint">aceita **negrito**, listas com - e #hashtags</span></label>
        <textarea id="ed-content" class="textarea" rows="5" required placeholder="Escreva o conteúdo da postagem...">${escapeHtml(ed.content || '')}</textarea>
      </div>

      <div class="field">
        <label class="field-label" for="ed-tags">Hashtags <span class="field-hint">separadas por espaço ou vírgula</span></label>
        <input id="ed-tags" class="input font-mono" style="font-size:0.8rem" value="${escapeAttr(ed.hashtagsText || '')}" placeholder="novidades, desenho, setup, miraculous" />
      </div>

      <div class="card" style="padding:12px;background:var(--bg-card);margin-bottom:12px">
        <div class="field-label" style="margin-bottom:8px">Mídia e links da nuvem</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          <label class="btn btn-xs btn-ghost" style="cursor:pointer">
            ${iconSvg('image', 'ico-xs')} Enviar imagem (ImgBB)
            <input type="file" accept="image/*" class="hidden-input" data-upload="editor-imgbb" />
          </label>
          <label class="btn btn-xs btn-ghost" style="cursor:pointer">
            ${iconSvg('video', 'ico-xs')} Imagem/Vídeo (Cloudinary)
            <input type="file" accept="image/*,video/*" class="hidden-input" data-upload="editor-cloudinary" />
          </label>
          <button type="button" class="btn btn-xs btn-ghost" data-action="toggle-editor-giphy">GIF (GIPHY)</button>
        </div>

        ${
          ed.uploadProgress !== null && ed.uploadProgress !== undefined
            ? `<div style="margin-bottom:10px">
                <div class="font-mono text-accent" style="font-size:11px">Enviando arquivo… ${ed.uploadProgress}%</div>
                <div class="progress-track"><div class="progress-fill" style="width:${ed.uploadProgress}%"></div></div>
              </div>`
            : ''
        }

        ${giphyBox}

        <div class="form-grid-2" style="margin-bottom:8px">
          <input id="ed-media-url" class="input font-mono" style="font-size:0.78rem" placeholder="Cole link YouTube, Drive, Vimeo, .mp4, imagem..." />
          <div style="display:flex;gap:6px">
            <input id="ed-media-caption" class="input" style="font-size:0.8rem" placeholder="Legenda (opcional)" />
            <button type="button" class="btn btn-sm btn-soft" data-action="editor-add-link">${iconSvg('plus', 'ico-xs')} Add</button>
          </div>
        </div>

        ${
          mediaListHtml
            ? `<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${mediaListHtml}</div>`
            : '<div class="field-hint">Nenhuma mídia adicionada ainda.</div>'
        }
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;cursor:pointer">
            <input type="checkbox" id="ed-pinned" ${ed.pinned ? 'checked' : ''} /> Fixar no topo
          </label>
          <select id="ed-status" class="select" style="width:auto;padding:0.35rem 0.65rem;font-size:0.8rem">
            <option value="published" ${ed.status !== 'draft' ? 'selected' : ''}>Publicado</option>
            <option value="draft" ${ed.status === 'draft' ? 'selected' : ''}>Rascunho (só admins veem)</option>
          </select>
        </div>
        <div style="display:flex;gap:7px">
          <button type="button" class="btn btn-sm btn-ghost" data-action="close-modal">Cancelar</button>
          <button type="submit" class="btn btn-sm btn-accent">${isEdit ? 'Salvar alterações' : 'Publicar'}</button>
        </div>
      </div>
    </form>`;

  return modalShell({
    size: 'lg',
    title: isEdit ? 'Editar postagem' : 'Nova postagem',
    subtitle: `Logado como @${escapeHtml(store.currentAdminKey)} · qualquer um dos 3 admins pode editar`,
    icon: iconSvg(isEdit ? 'edit' : 'plus', 'ico-md'),
    bodyHtml,
  });
}

/* ==================== PAINEL ADMIN (ADMIN ONLY) ==================== */

function renderAdminPanelModal(store, ui) {
  const tab = ui.adminTab || 'posts';
  const tabsHtml = `
    <div class="tab-bar">
      <button type="button" class="pill ${tab === 'posts' ? 'active' : ''}" data-action="set-admin-tab" data-tab="posts">Posts (${store.allPosts.length})</button>
      <button type="button" class="pill ${tab === 'general' ? 'active' : ''}" data-action="set-admin-tab" data-tab="general">Geral e Som</button>
      <button type="button" class="pill ${tab === 'profiles' ? 'active' : ''}" data-action="set-admin-tab" data-tab="profiles">3 Admins / Comunidades</button>
      <button type="button" class="pill ${tab === 'firebase' ? 'active' : ''}" data-action="set-admin-tab" data-tab="firebase">Firebase</button>
    </div>`;

  let content = '';
  if (tab === 'posts') {
    const sorted = [...store.allPosts].sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    content = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">
        <span class="text-secondary" style="font-size:0.82rem">Gerencie todos os posts publicados e rascunhos.</span>
        <button type="button" class="btn btn-sm btn-accent" data-action="open-new-post">${iconSvg('plus', 'ico-xs')} Novo post</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${sorted
          .map(
            (p) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;background:var(--bg-base);border:1px solid var(--border-subtle)">
            <div style="min-width:0;flex:1">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <strong class="truncate" style="font-size:0.86rem;max-width:340px">${escapeHtml(p.title)}</strong>
                ${p.pinned ? '<span class="pin-pill">Fixado</span>' : ''}
                ${p.status === 'draft' ? '<span class="draft-pill">Rascunho</span>' : ''}
              </div>
              <div class="font-mono text-faint" style="font-size:10.5px;margin-top:2px">
                @${escapeHtml(p.authorKey)} · ${escapeHtml(formatRelativeDate(p.createdAt))} · ${p.likesCount} curtidas · ${p.commentsCount} coment.
              </div>
            </div>
            <div style="display:flex;gap:5px;flex-shrink:0">
              <button type="button" class="btn-icon" data-action="pin-post" data-post-id="${escapeAttr(p.id)}" title="${p.pinned ? 'Desafixar' : 'Fixar'}">${iconSvg('pin', 'ico-xs')}</button>
              <button type="button" class="btn-icon" data-action="edit-post" data-post-id="${escapeAttr(p.id)}" title="Editar">${iconSvg('edit', 'ico-xs')}</button>
              <button type="button" class="btn-icon" data-action="delete-post" data-post-id="${escapeAttr(p.id)}" title="Excluir" style="color:var(--danger)">${iconSvg('trash', 'ico-xs')}</button>
            </div>
          </div>`
          )
          .join('')}
      </div>`;
  } else if (tab === 'general') {
    const cfg = store.blogConfig;
    content = `
      <form id="admin-blog-form">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label" for="cfg-name">Nome do blog</label>
            <input id="cfg-name" class="input" value="${escapeAttr(cfg.name || '')}" required />
          </div>
          <div class="field">
            <label class="field-label" for="cfg-theme">Tema padrão global</label>
            <select id="cfg-theme" class="select">
              ${THEME_ORDER.map((k) => `<option value="${k}" ${cfg.defaultTheme === k ? 'selected' : ''}>${MIRACULOUS_DATA[k].label} (@${MIRACULOUS_DATA[k].adminKey})</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="cfg-tagline">Subtítulo curto</label>
          <input id="cfg-tagline" class="input" value="${escapeAttr(cfg.tagline || '')}" />
        </div>
        <div class="field">
          <label class="field-label" for="cfg-bio">Biografia do perfil compartilhado</label>
          <textarea id="cfg-bio" class="textarea" rows="3">${escapeHtml(cfg.bio || '')}</textarea>
        </div>
        <div class="field">
          <label class="field-label" for="cfg-banner">Banner principal (URL ou upload)</label>
          <div style="display:flex;gap:7px">
            <input id="cfg-banner" class="input font-mono" style="font-size:0.78rem" value="${escapeAttr(cfg.bannerUrl || '')}" placeholder="https://... ou ./images/banner-main.png" />
            <label class="btn btn-sm btn-ghost" style="cursor:pointer">
              ${iconSvg('upload', 'ico-xs')} Upload
              <input type="file" accept="image/*" class="hidden-input" data-upload="cfg-banner" />
            </label>
          </div>
          ${cfg.bannerUrl ? `<div style="margin-top:8px;height:86px;border-radius:10px;overflow:hidden;border:1px solid var(--border-subtle)"><img src="${escapeAttr(resolveAssetUrl(cfg.bannerUrl))}" alt="Preview banner" style="width:100%;height:100%;object-fit:cover" /></div>` : ''}
        </div>
        <div class="field">
          <label class="field-label" for="cfg-notice">Aviso no topo (opcional)</label>
          <input id="cfg-notice" class="input" value="${escapeAttr(cfg.notice || '')}" />
        </div>
        <div class="field">
          <label class="field-label" for="cfg-footer">Texto do rodapé</label>
          <input id="cfg-footer" class="input" value="${escapeAttr(cfg.footerText || '')}" />
        </div>
        <div class="divider"></div>
        <div class="field-label" style="margin-bottom:8px;color:var(--accent-text)">${iconSvg('music', 'ico-xs')} Som de fundo personalizado (opcional)</div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label" for="cfg-audio-name">Nome da faixa</label>
            <input id="cfg-audio-name" class="input" value="${escapeAttr(cfg.customAudioName || '')}" placeholder="Ex: Nossa playlist lo-fi" />
          </div>
          <div class="field">
            <label class="field-label" for="cfg-audio-url">Link direto (.mp3, .ogg ou .wav)</label>
            <input id="cfg-audio-url" class="input font-mono" style="font-size:0.78rem" value="${escapeAttr(cfg.customAudioUrl || '')}" placeholder="https://... ou ./audio/minha-musica.mp3" />
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:6px">
          <button type="submit" class="btn btn-sm btn-accent">Salvar configurações gerais</button>
        </div>
      </form>`;
  } else if (tab === 'profiles') {
    const sel = ui.adminEditKey || store.currentAdminKey || 'litlegot';
    const p = store.adminProfiles[sel];
    content = `
      <div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap">
        ${ADMIN_ORDER.map((k) => `<button type="button" class="pill ${sel === k ? 'active' : ''}" data-action="set-admin-edit-key" data-key="${k}">@${k} · ${getMiraculousByAdmin(k).label}</button>`).join('')}
      </div>
      <form id="admin-profile-form" data-key="${escapeAttr(sel)}">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label" for="ap-name">Nome exibido</label>
            <input id="ap-name" class="input" value="${escapeAttr(p.displayName || '')}" required />
          </div>
          <div class="field">
            <label class="field-label" for="ap-role">Cargo / subtítulo</label>
            <input id="ap-role" class="input" value="${escapeAttr(p.role || '')}" />
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="ap-avatar">Foto do admin (URL ou upload)</label>
          <div style="display:flex;gap:7px">
            <input id="ap-avatar" class="input font-mono" style="font-size:0.78rem" value="${escapeAttr(p.avatarUrl || '')}" placeholder="Deixe vazio para usar o emblema do tema" />
            <label class="btn btn-sm btn-ghost" style="cursor:pointer">
              ${iconSvg('upload', 'ico-xs')} Upload
              <input type="file" accept="image/*" class="hidden-input" data-upload="ap-avatar" />
            </label>
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="ap-bio">Bio do admin</label>
          <textarea id="ap-bio" class="textarea" rows="2">${escapeHtml(p.bio || '')}</textarea>
        </div>
        <div class="divider"></div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label" for="ap-cname">Nome da comunidade</label>
            <input id="ap-cname" class="input" value="${escapeAttr(p.communityName || '')}" />
          </div>
          <div class="field">
            <label class="field-label" for="ap-ctag">Subtítulo da comunidade</label>
            <input id="ap-ctag" class="input" value="${escapeAttr(p.communityTagline || '')}" />
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="ap-cdesc">Descrição da comunidade</label>
          <textarea id="ap-cdesc" class="textarea" rows="2">${escapeHtml(p.communityDescription || '')}</textarea>
        </div>
        <div class="field">
          <label class="field-label" for="ap-cbanner">Banner da comunidade</label>
          <div style="display:flex;gap:7px">
            <input id="ap-cbanner" class="input font-mono" style="font-size:0.78rem" value="${escapeAttr(p.communityBannerUrl || '')}" />
            <label class="btn btn-sm btn-ghost" style="cursor:pointer">
              ${iconSvg('upload', 'ico-xs')} Upload
              <input type="file" accept="image/*" class="hidden-input" data-upload="ap-cbanner" />
            </label>
          </div>
          ${p.communityBannerUrl ? `<div style="margin-top:8px;height:72px;border-radius:10px;overflow:hidden;border:1px solid var(--border-subtle)"><img src="${escapeAttr(resolveAssetUrl(p.communityBannerUrl))}" alt="Preview" style="width:100%;height:100%;object-fit:cover" /></div>` : ''}
        </div>
        <div class="field">
          <label class="field-label" for="ap-rules">Regras (1 por linha)</label>
          <textarea id="ap-rules" class="textarea" rows="3">${escapeHtml((p.communityRules || []).join('\n'))}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end">
          <button type="submit" class="btn btn-sm btn-accent">Salvar @${escapeHtml(sel)}</button>
        </div>
      </form>`;
  } else {
    const statusMap = {
      online: 'Conectado ao Firebase Realtime Database',
      connecting: 'Conectando ao Firebase…',
      restricted: 'Modo local (publique as regras RTDB abaixo)',
      offline: 'Offline (usando cache local)',
    };
    content = `
      <div class="alert-box alert-info">
        <strong>Status:</strong> ${statusMap[store.firebaseStatus] || store.firebaseStatus}<br />
        <strong>Projeto:</strong> <code class="inline-code">vlog-8a75f</code> · <strong>Admin ativo:</strong> @${escapeHtml(store.currentAdminKey)}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <button type="button" class="btn btn-sm btn-accent" data-action="sync-firebase">${iconSvg('database', 'ico-xs')} Enviar dados iniciais p/ Firebase</button>
        <button type="button" class="btn btn-sm btn-ghost" data-action="export-backup">${iconSvg('download', 'ico-xs')} Exportar JSON</button>
        <button type="button" class="btn btn-sm btn-danger" data-action="clear-seeds">${iconSvg('trash', 'ico-xs')} Apagar posts de exemplo</button>
      </div>
      <div class="field-label" style="margin-bottom:6px">
        <span>Regras recomendadas (<code class="inline-code">database.rules.json</code>)</span>
        <button type="button" class="btn btn-xs btn-ghost" data-action="copy-text" data-text="${escapeAttr(RTDB_RULES_SNIPPET)}">${iconSvg('copy', 'ico-xs')} Copiar regras</button>
      </div>
      <pre class="code-block">${escapeHtml(RTDB_RULES_SNIPPET)}</pre>
      <p class="field-hint" style="margin-top:8px">
        No Firebase Console, adicione também <code class="inline-code">curancat.github.io</code> em <strong>Authentication → Settings → Authorized domains</strong>.
      </p>`;
  }

  return modalShell({
    size: 'xl',
    title: 'Painel Admin',
    subtitle: `Perfil compartilhado · conectado como @${escapeHtml(store.currentAdminKey)}`,
    icon: iconSvg('settings', 'ico-md'),
    bodyHtml: tabsHtml + content,
  });
}

/* ==================== UPLOADS & GIPHY AUXILIARES ==================== */

export async function handleFileUploadInput(input, ctx) {
  const { store, ui, renderModal } = ctx;
  const kind = input.dataset.upload;
  const file = input.files?.[0];
  if (!file) return;

  try {
    if (kind === 'visitor-avatar') {
      store.addToast('Enviando foto de perfil…', 'info');
      let url = '';
      try {
        const res = await uploadToImgBB(file);
        url = res.url;
      } catch {
        url = await compressImageFile(file, 256, 0.8);
      }
      ui.profileDraft = { ...(ui.profileDraft || store.anonProfile), avatarUrl: url };
      renderModal();
      store.addToast('Foto carregada! Clique em "Salvar perfil".', 'success');
    } else if (kind === 'editor-imgbb' && store.isAdmin && ui.editor) {
      ui.editor.uploadProgress = 30;
      renderModal();
      const res = await uploadToImgBB(file);
      ui.editor.uploadProgress = null;
      ui.editor.media = [...(ui.editor.media || []), { url: res.url, type: res.type, provider: res.provider, caption: '' }];
      renderModal();
      store.addToast('Imagem enviada para o ImgBB!', 'success');
    } else if (kind === 'editor-cloudinary' && store.isAdmin && ui.editor) {
      ui.editor.uploadProgress = 5;
      renderModal();
      const res = await uploadToCloudinary(file, (pct) => {
        if (ui.editor) {
          ui.editor.uploadProgress = pct;
          const fill = document.querySelector('.progress-fill');
          if (fill) fill.style.width = `${pct}%`;
        }
      });
      ui.editor.uploadProgress = null;
      ui.editor.media = [...(ui.editor.media || []), { url: res.url, type: res.type, provider: res.provider, caption: '' }];
      renderModal();
      store.addToast('Arquivo enviado para o Cloudinary!', 'success');
    } else if ((kind === 'cfg-banner' || kind === 'ap-avatar' || kind === 'ap-cbanner') && store.isAdmin) {
      store.addToast('Enviando imagem para o ImgBB…', 'info');
      const res = await uploadToImgBB(file);
      const targetId = kind === 'cfg-banner' ? 'cfg-banner' : kind === 'ap-avatar' ? 'ap-avatar' : 'ap-cbanner';
      const el = document.getElementById(targetId);
      if (el) el.value = res.url;
      store.addToast('Imagem enviada! Clique em Salvar para confirmar.', 'success');
    }
  } catch (err) {
    if (ui.editor) ui.editor.uploadProgress = null;
    store.addToast(err?.message || 'Erro ao enviar arquivo.', 'error');
    renderModal();
  } finally {
    input.value = '';
  }
}

export async function runGiphySearch(query, ctx) {
  const { ui, renderModal } = ctx;
  ui.giphy = { ...ui.giphy, query, loading: true, error: '' };
  renderModal();
  try {
    const items = await fetchGiphyGifs(query, 15);
    ui.giphy = { query, items, loading: false, error: '' };
  } catch (err) {
    ui.giphy = { query, items: [], loading: false, error: err?.message || 'Falha ao consultar GIPHY.' };
  }
  renderModal();
}

export function bindModalSubmit(form, ctx) {
  const { store, ui, bgAudio, closeModal, renderModal, renderApp } = ctx;
  const id = form.id;

  if (id === 'visitor-profile-form') {
    const name = document.getElementById('vp-name')?.value || '';
    const avatarUrl = document.getElementById('vp-avatar')?.value || '';
    const presetId = ui.profileDraft?.presetId || store.anonProfile.presetId || 'slate';
    store.updateAnonProfile({ name, avatarUrl, presetId });
    closeModal();
    return;
  }

  if (id === 'comment-form') {
    const postId = form.dataset.postId;
    const text = document.getElementById('comment-textarea')?.value || '';
    const gifUrl = ui.commentComposer?.gifUrl || '';
    const parentId = ui.commentComposer?.replyTo?.id || null;
    if (!text.trim() && !gifUrl) {
      store.addToast('Escreva algo ou escolha um GIF.', 'info');
      return;
    }
    store.addComment(postId, { text, gifUrl, parentId });
    ui.commentComposer = { text: '', gifUrl: '', replyTo: null, showGiphy: false };
    renderModal();
    return;
  }

  if (id === 'admin-login-form') {
    const email = document.getElementById('login-email')?.value || '';
    const pass = document.getElementById('login-pass')?.value || '';
    ui.loginBusy = true;
    ui.loginError = '';
    renderModal();
    store
      .loginAdmin(email, pass)
      .then(() => {
        ui.loginBusy = false;
        setTimeout(() => {
          if (store.needsAdminLink) renderModal();
          else closeModal();
        }, 350);
      })
      .catch((err) => {
        ui.loginBusy = false;
        ui.loginError = err.message;
        renderModal();
      });
    return;
  }

  if (id === 'admin-register-form') {
    const adminKey = document.getElementById('reg-admin')?.value || 'litlegot';
    const email = document.getElementById('reg-email')?.value || '';
    const password = document.getElementById('reg-pass')?.value || '';
    const teamKey = document.getElementById('reg-secret')?.value || '';
    ui.loginBusy = true;
    ui.loginError = '';
    renderModal();
    store
      .registerFirstAdmin({ email, password, adminKey, teamKey })
      .then(() => {
        ui.loginBusy = false;
        closeModal();
      })
      .catch((err) => {
        ui.loginBusy = false;
        ui.loginError = err.message;
        renderModal();
      });
    return;
  }

  if (id === 'admin-link-form') {
    const adminKey = document.getElementById('al-key')?.value || 'litlegot';
    const teamKey = document.getElementById('al-secret')?.value || '';
    ui.loginBusy = true;
    ui.loginError = '';
    renderModal();
    store
      .linkExistingAuthToAdmin({ adminKey, teamKey })
      .then(() => {
        ui.loginBusy = false;
        closeModal();
      })
      .catch((err) => {
        ui.loginBusy = false;
        ui.loginError = err.message;
        renderModal();
      });
    return;
  }

  if (id === 'admin-reset-form') {
    const email = document.getElementById('reset-email')?.value || '';
    ui.loginBusy = true;
    ui.loginError = '';
    renderModal();
    store
      .sendPasswordReset(email)
      .then(() => {
        ui.loginBusy = false;
        ui.loginTab = 'login';
        renderModal();
      })
      .catch((err) => {
        ui.loginBusy = false;
        ui.loginError = err.message;
        renderModal();
      });
    return;
  }

  if (id === 'post-editor-form' && store.isAdmin && ui.editor) {
    const title = document.getElementById('ed-title')?.value || '';
    const content = document.getElementById('ed-content')?.value || '';
    if (!title.trim() || !content.trim()) {
      store.addToast('Preencha título e texto.', 'error');
      return;
    }
    store.savePost({
      id: ui.editor.id || null,
      title,
      content,
      authorKey: document.getElementById('ed-author')?.value || store.currentAdminKey,
      communityKey: document.getElementById('ed-comm')?.value || 'geral',
      themeKey: document.getElementById('ed-theme')?.value || 'cabra',
      hashtags: document.getElementById('ed-tags')?.value || '',
      media: ui.editor.media || [],
      pinned: Boolean(document.getElementById('ed-pinned')?.checked),
      status: document.getElementById('ed-status')?.value || 'published',
    });
    closeModal();
    renderApp();
    return;
  }

  if (id === 'admin-blog-form' && store.isAdmin) {
    const patch = {
      name: document.getElementById('cfg-name')?.value || 'Trio da Confusão',
      defaultTheme: document.getElementById('cfg-theme')?.value || 'cabra',
      tagline: document.getElementById('cfg-tagline')?.value || '',
      bio: document.getElementById('cfg-bio')?.value || '',
      bannerUrl: document.getElementById('cfg-banner')?.value || './images/banner-main.png',
      notice: document.getElementById('cfg-notice')?.value || '',
      footerText: document.getElementById('cfg-footer')?.value || '',
      customAudioName: document.getElementById('cfg-audio-name')?.value || 'Trilha personalizada do blog',
      customAudioUrl: document.getElementById('cfg-audio-url')?.value || '',
    };
    store.updateBlogConfig(patch);
    bgAudio.updateConfig({
      customUrl: patch.customAudioUrl,
      customName: patch.customAudioName,
    });
    renderModal();
    return;
  }

  if (id === 'admin-profile-form' && store.isAdmin) {
    const key = form.dataset.key;
    const rulesRaw = document.getElementById('ap-rules')?.value || '';
    store.updateAdminProfile(key, {
      displayName: document.getElementById('ap-name')?.value || key,
      role: document.getElementById('ap-role')?.value || '',
      avatarUrl: document.getElementById('ap-avatar')?.value || '',
      bio: document.getElementById('ap-bio')?.value || '',
      communityName: document.getElementById('ap-cname')?.value || `Comunidade de ${key}`,
      communityTagline: document.getElementById('ap-ctag')?.value || '',
      communityDescription: document.getElementById('ap-cdesc')?.value || '',
      communityBannerUrl: document.getElementById('ap-cbanner')?.value || '',
      communityRules: rulesRaw
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    });
    renderModal();
  }
}

export function exportBackupNow(store) {
  const dateTag = new Date().toISOString().slice(0, 10);
  downloadJson(`trio-da-confusao-backup-${dateTag}.json`, store.exportBackupObject());
  store.addToast('Backup JSON baixado!', 'success');
}

export async function copyTextWithToast(store, text, msg = 'Copiado para a área de transferência!') {
  const ok = await copyToClipboard(text);
  store.addToast(ok ? msg : 'Não foi possível copiar automaticamente.', ok ? 'success' : 'error');
}
