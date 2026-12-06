/**
 * Utilitários gerais, segurança (escape HTML / URLs), ícones SVG inline,
 * Markdown simples, SHA-256 e integrações de mídia (ImgBB, Cloudinary, GIPHY).
 */

import { CLOUD_CONFIG } from './config.js';
import { getMiraculousByAdmin, getMiraculousByTheme } from './data.js';

export const AVATAR_PRESETS = [
  { id: 'slate', label: 'Grafite', bg: '#1e293b', fg: '#e2e8f0' },
  { id: 'silver', label: 'Prata', bg: '#27272a', fg: '#f4f4f5' },
  { id: 'orange', label: 'Laranja', bg: '#431407', fg: '#fb923c' },
  { id: 'amber', label: 'Âmbar', bg: '#451a03', fg: '#fbbf24' },
  { id: 'violet', label: 'Violeta', bg: '#2e1065', fg: '#c084fc' },
  { id: 'indigo', label: 'Índigo', bg: '#1e1b4b', fg: '#a5b4fc' },
  { id: 'cyan', label: 'Ciano', bg: '#083344', fg: '#22d3ee' },
  { id: 'emerald', label: 'Verde', bg: '#064e3b', fg: '#34d399' },
];

export const QUICK_EMOJIS = ['👍', '😂', '🔥', '👏', '❤️', '😮', '🤔', '🎨', '✍️', '🎧', '💻', '✨'];

const ANON_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeAttr(str) {
  return escapeHtml(str).replace(/`/g, '&#96;');
}

export function generateAnonId() {
  const block = (len) => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += ANON_CHARS[Math.floor(Math.random() * ANON_CHARS.length)];
    }
    return out;
  };
  return `TC-${block(4)}-${block(4)}`;
}

export function generateId(prefix = 'id') {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function formatRelativeDate(timestamp) {
  if (!timestamp) return '';
  const diff = Date.now() - Number(timestamp);
  if (diff < 0) return 'agora';
  const seconds = Math.floor(diff / 1000);
  if (seconds < 45) return 'agora';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `há ${days}d`;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: days > 300 ? 'numeric' : undefined,
  }).format(new Date(Number(timestamp)));
}

export function formatFullDate(timestamp) {
  if (!timestamp) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(Number(timestamp)));
}

export function normalizeHashtag(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^#+/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32);
}

export function parseHashtagList(input) {
  if (Array.isArray(input)) {
    return [...new Set(input.map(normalizeHashtag).filter(Boolean))];
  }
  return [
    ...new Set(
      String(input || '')
        .split(/[\s,;]+/)
        .map(normalizeHashtag)
        .filter(Boolean)
    ),
  ];
}

export function formatNumber(n) {
  const num = Number(n || 0);
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace('.0', '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace('.0', '')}k`;
  return String(num);
}

export function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Normaliza `/images/...` e `/audio/...` para `./...` (subpastas do GitHub Pages). */
export function resolveAssetUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/images/') || trimmed.startsWith('/audio/')) {
    return `.${trimmed}`;
  }
  return trimmed;
}

export function isSafeMediaUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('./images/') ||
    trimmed.startsWith('/audio/') ||
    trimmed.startsWith('./audio/')
  ) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractDomain(url) {
  if (!url) return '';
  if (url.startsWith('/images/') || url.startsWith('./images/')) return 'arquivo local';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'link';
  }
}

/** Converte texto com **negrito**, `código`, listas e links seguros em HTML escapado. */
export function renderRichText(text, { previewLimit = 0 } = {}) {
  const raw = String(text || '');
  const truncated = previewLimit > 0 && raw.length > previewLimit;
  let source = raw;
  if (truncated) {
    let slice = raw.slice(0, previewLimit);
    const lastBreak = Math.max(slice.lastIndexOf('\n'), slice.lastIndexOf(' '));
    if (lastBreak > previewLimit * 0.6) slice = slice.slice(0, lastBreak);
    slice = slice.replace(/[\s,(\-:]+$/, '');
    // Fecha eventual ** aberto no corte
    const boldCount = (slice.match(/\*\*/g) || []).length;
    if (boldCount % 2 === 1) slice += '**';
    source = `${slice}…`;
  }

  const formatInline = (line) => {
    const safe = escapeHtml(line);
    return safe
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
      .replace(/(^|\s)(#[a-zA-ZÀ-ÿ0-9_-]{2,32})/g, (m, pre, tag) => {
        const clean = normalizeHashtag(tag);
        if (!clean) return m;
        return `${pre}<button type="button" class="inline-tag" data-action="filter-tag" data-tag="${escapeAttr(clean)}">${tag}</button>`;
      })
      .replace(/(https?:\/\/[^\s<]+)/g, (url) => {
        const clean = url.replace(/[.,);!?]+$/, '');
        const trail = url.slice(clean.length);
        return `<a href="${escapeAttr(clean)}" target="_blank" rel="noopener noreferrer" class="inline-link">${clean}</a>${trail}`;
      });
  };

  const blocks = source.split(/\n{2,}/);
  const html = blocks
    .map((block) => {
      const lines = block.split('\n');
      const isBullet = lines.every((l) => /^\s*[-•]\s+/.test(l) || !l.trim());
      if (isBullet && lines.some((l) => l.trim())) {
        const items = lines
          .filter((l) => l.trim())
          .map((l) => `<li>${formatInline(l.replace(/^\s*[-•]\s+/, ''))}</li>`)
          .join('');
        return `<ul class="rich-list">${items}</ul>`;
      }
      const isOrdered = lines.every((l) => /^\s*\d+\.\s+/.test(l) || !l.trim());
      if (isOrdered && lines.some((l) => l.trim())) {
        const items = lines
          .filter((l) => l.trim())
          .map((l) => `<li>${formatInline(l.replace(/^\s*\d+\.\s+/, ''))}</li>`)
          .join('');
        return `<ol class="rich-list rich-ol">${items}</ol>`;
      }
      return `<p>${lines.map(formatInline).join('<br />')}</p>`;
    })
    .join('');

  return { html, truncated };
}

/** Converte um link da nuvem em metadados de preview (YouTube, Vimeo, Drive, vídeo, GIF, imagem, link). */
export function resolveMediaLink(rawUrl, caption = '') {
  const url = resolveAssetUrl(rawUrl);
  if (!isSafeMediaUrl(url)) return null;
  const cleanCaption = String(caption || '').trim();

  if (url.startsWith('./images/') || url.startsWith('data:image/')) {
    return {
      url,
      type: 'image',
      provider: url.startsWith('./images/') ? 'local' : 'upload',
      caption: cleanCaption,
    };
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const path = parsed.pathname;

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = path.split('/').filter(Boolean)[0] || '';
    } else if (path.startsWith('/watch')) {
      videoId = parsed.searchParams.get('v') || '';
    } else if (path.startsWith('/shorts/') || path.startsWith('/embed/') || path.startsWith('/live/')) {
      videoId = path.split('/')[2] || '';
    }
    videoId = videoId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
    if (videoId) {
      return {
        url,
        type: 'youtube',
        videoId,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        thumbUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        provider: 'YouTube',
        caption: cleanCaption,
      };
    }
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = path.match(/\/(?:video\/)?(\d+)/);
    if (match) {
      return {
        url,
        type: 'vimeo',
        videoId: match[1],
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
        provider: 'Vimeo',
        caption: cleanCaption,
      };
    }
  }

  if (host === 'streamable.com') {
    const code = path.split('/').filter(Boolean)[0];
    if (code && /^[a-zA-Z0-9]+$/.test(code)) {
      return {
        url,
        type: 'iframe',
        embedUrl: `https://streamable.com/e/${code}`,
        provider: 'Streamable',
        caption: cleanCaption,
      };
    }
  }

  if (host === 'drive.google.com') {
    const fileMatch = path.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const idParam = parsed.searchParams.get('id');
    const fileId = (fileMatch && fileMatch[1]) || idParam;
    if (fileId) {
      return {
        url,
        type: 'drive',
        fileId,
        embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
        thumbUrl: `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`,
        provider: 'Google Drive',
        caption: cleanCaption,
      };
    }
  }

  let resolvedUrl = url;
  if (host === 'dropbox.com' || host === 'dl.dropboxusercontent.com') {
    const dropUrl = new URL(url);
    dropUrl.searchParams.delete('dl');
    dropUrl.searchParams.set('raw', '1');
    resolvedUrl = dropUrl.toString();
  }

  if (host.includes('cloudinary.com') && path.includes('/video/upload/')) {
    return { url: resolvedUrl, type: 'video', provider: 'Cloudinary', caption: cleanCaption };
  }

  if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(path)) {
    return {
      url: resolvedUrl,
      type: 'video',
      provider: host.includes('cloudinary') ? 'Cloudinary' : extractDomain(url),
      caption: cleanCaption,
    };
  }

  if (
    /\.gif(\?.*)?$/i.test(path) ||
    host.includes('media.giphy.com') ||
    /^media\d*\.giphy\.com$/.test(host) ||
    host === 'i.giphy.com'
  ) {
    return {
      url: resolvedUrl,
      type: 'gif',
      provider: host.includes('giphy') ? 'GIPHY' : extractDomain(url),
      caption: cleanCaption,
    };
  }

  if (host === 'giphy.com' && path.includes('/gifs/')) {
    const lastSeg = path.split('/').filter(Boolean).pop() || '';
    const gifId = lastSeg.split('-').pop();
    if (gifId && /^[a-zA-Z0-9]+$/.test(gifId)) {
      return {
        url: `https://media.giphy.com/media/${gifId}/giphy.gif`,
        originalUrl: url,
        type: 'gif',
        provider: 'GIPHY',
        caption: cleanCaption,
      };
    }
  }

  if (
    /\.(png|jpe?g|webp|avif|bmp|svg)(\?.*)?$/i.test(path) ||
    host === 'i.ibb.co' ||
    (host.includes('cloudinary.com') && path.includes('/image/upload/')) ||
    host === 'i.imgur.com' ||
    host === 'images.unsplash.com' ||
    host === 'images.pexels.com' ||
    host === 'cdn.discordapp.com' ||
    host === 'firebasestorage.googleapis.com'
  ) {
    return {
      url: resolvedUrl,
      type: 'image',
      provider:
        host === 'i.ibb.co'
          ? 'ImgBB'
          : host.includes('cloudinary')
          ? 'Cloudinary'
          : extractDomain(url),
      caption: cleanCaption,
    };
  }

  return { url, type: 'link', provider: extractDomain(url), caption: cleanCaption };
}

export function compressImageFile(file, maxSize = 512, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadToImgBB(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(CLOUD_CONFIG.imgbbApiKey)}`,
    { method: 'POST', body: formData }
  );
  if (!response.ok) throw new Error(`ImgBB retornou erro ${response.status}`);
  const data = await response.json();
  if (!data?.success || !data?.data?.url) {
    throw new Error(data?.error?.message || 'Falha no upload para o ImgBB.');
  }
  return {
    url: data.data.display_url || data.data.url,
    thumbUrl: data.data.thumb?.url || data.data.url,
    provider: 'ImgBB',
    type: file.type === 'image/gif' ? 'gif' : 'image',
  };
}

export function uploadToCloudinary(file, onProgress) {
  return new Promise((resolve, reject) => {
    const isVideo = file.type.startsWith('video/');
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      CLOUD_CONFIG.cloudinaryCloud
    )}/auto/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUD_CONFIG.cloudinaryPreset);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && res.secure_url) {
          resolve({
            url: res.secure_url,
            provider: 'Cloudinary',
            type:
              res.resource_type === 'video' || isVideo
                ? 'video'
                : res.format === 'gif'
                ? 'gif'
                : 'image',
          });
        } else {
          reject(new Error(res?.error?.message || `Cloudinary erro ${xhr.status}`));
        }
      } catch {
        reject(new Error('Resposta inválida do Cloudinary.'));
      }
    };
    xhr.onerror = () => reject(new Error('Sem conexão com o Cloudinary.'));
    xhr.send(formData);
  });
}

export async function fetchGiphyGifs(query = '', limit = 18) {
  const key = encodeURIComponent(CLOUD_CONFIG.giphyApiKey);
  const q = String(query || '').trim();
  const url = q
    ? `https://api.giphy.com/v1/gifs/search?api_key=${key}&q=${encodeURIComponent(
        q
      )}&limit=${limit}&rating=pg-13&lang=pt`
    : `https://api.giphy.com/v1/gifs/trending?api_key=${key}&limit=${limit}&rating=pg-13`;

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Erro ao consultar GIPHY (${response.status})`);
  const json = await response.json();
  return (json.data || []).map((item) => ({
    id: item.id,
    title: item.title || 'GIF',
    previewUrl:
      item.images?.fixed_width_small?.url ||
      item.images?.fixed_width?.url ||
      item.images?.original?.url,
    url: item.images?.downsized_medium?.url || item.images?.original?.url,
  }));
}

/** SHA-256 em hex (Web Crypto com fallback puro JS para HTTP local). */
export async function sha256Hex(message) {
  const utf8 = new TextEncoder().encode(message);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', utf8);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const l = utf8.length;
  const bitLen = l * 8;
  const paddedLen = Math.ceil((l + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(utf8);
  padded[l] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < paddedLen; i += 64) {
    for (let j = 0; j < 16; j += 1) w[j] = view.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j += 1) {
      const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let j = 0; j < 64; j += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return H.map((x) => x.toString(16).padStart(8, '0')).join('');
}

/* ==================== ÍCONES SVG INLINE (zero dependência externa) ==================== */

export function miraculousIconSvg(type = 'cabra', cls = 'ico') {
  if (type === 'cabra' || type === 'litlegot') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true"><path d="M12 19V9"/><path d="M10 12C10 7.2 7.5 4.5 4.8 5.2C2.6 5.8 2.2 8.7 3.8 10.2C5 11.3 6.8 10.9 7.1 9.4"/><path d="M14 12C14 7.2 16.5 4.5 19.2 5.2C21.4 5.8 21.8 8.7 20.2 10.2C19 11.3 17.2 10.9 16.9 9.4"/><path d="M9 15.5L12 19L15 15.5"/></svg>`;
  }
  if (type === 'galo' || type === 'abrax') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true"><circle cx="12" cy="14" r="5"/><path d="M12 3L14.2 8.2L12 9.2L9.8 8.2L12 3Z"/><path d="M6.2 6.5L8.7 10.2"/><path d="M17.8 6.5L15.3 10.2"/><path d="M9.5 14H14.5"/></svg>`;
  }
  if (type === 'borboleta' || type === 'psique') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true"><ellipse cx="12" cy="12" rx="2.1" ry="3.8"/><path d="M10 10.2L3.8 6.2L5.3 12.2L9.9 12.4"/><path d="M14 10.2L20.2 6.2L18.7 12.2L14.1 12.4"/><path d="M9.9 13.4L5.8 17.5L9.4 18.2L10.9 14.9"/><path d="M14.1 13.4L18.2 17.5L14.6 18.2L13.1 14.9"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true"><path d="M4 16C7.5 16 9 8 12 8C15 8 16.5 16 20 16" stroke="#E2E8F0"/><path d="M4 12C7.5 8.5 11.5 15.5 15 12C17 10 18.5 9.5 20 10" stroke="#F97316"/><path d="M4 9C8 11 10.5 17 14.5 15.5C17.2 14.5 18.5 12 20 12" stroke="#A855F7"/></svg>`;
}

const ICONS = {
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
  sliders: '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  heartFill: '<path fill="currentColor" d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  comment: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  bookmarkFill: '<path fill="currentColor" d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  pin: '<line x1="12" x2="12" y1="17" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  arrowUpRight: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  chevLeft: '<path d="m15 18-6-6 6-6"/>',
  chevRight: '<path d="m9 18 6-6-6-6"/>',
  play: '<polygon fill="currentColor" points="6 4 20 12 6 20 6 4"/>',
  pause: '<rect fill="currentColor" x="6" y="4" width="4" height="16"/><rect fill="currentColor" x="14" y="4" width="4" height="16"/>',
  volumeOn: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  volumeOff: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  video: '<path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  reply: '<polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
  hash: '<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  extLink: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>',
};

export function iconSvg(name, cls = 'ico') {
  const path = ICONS[name] || ICONS.info;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${path}</svg>`;
}

export function avatarHtml({ src = '', name = '?', adminKey = null, presetId = 'slate', size = 'md', showRing = false } = {}) {
  const safeSrc = isSafeMediaUrl(resolveAssetUrl(src)) ? resolveAssetUrl(src) : '';
  const mir = adminKey ? getMiraculousByAdmin(adminKey) : null;
  const preset = AVATAR_PRESETS.find((p) => p.id === presetId) || AVATAR_PRESETS[0];
  const initial = escapeHtml((String(name || '?').trim()[0] || '?').toUpperCase());
  const ringStyle =
    showRing && mir
      ? `box-shadow: 0 0 0 2px var(--bg-card), 0 0 0 3.5px ${mir.colors.primary};`
      : showRing
      ? 'box-shadow: 0 0 0 2px var(--bg-card), 0 0 0 3px var(--border-strong);'
      : '';

  if (safeSrc) {
    return `<div class="avatar avatar-${size}" style="${ringStyle}"><img src="${escapeAttr(safeSrc)}" alt="${escapeAttr(name)}" loading="lazy" onerror="this.parentElement.classList.add('avatar-fallback');this.remove();" /><span class="avatar-fb-char">${initial}</span></div>`;
  }
  if (mir) {
    return `<div class="avatar avatar-${size}" style="background:radial-gradient(circle at 30% 25%, ${mir.colors.soft}, ${mir.colors.surface});color:${mir.colors.primary};border-color:${mir.colors.border};${ringStyle}" title="${escapeAttr(name)} · ${escapeAttr(mir.fullName)}">${miraculousIconSvg(mir.themeKey, 'avatar-svg')}</div>`;
  }
  return `<div class="avatar avatar-${size}" style="background:${preset.bg};color:${preset.fg};border-color:${preset.fg}33;${ringStyle}"><span>${initial}</span></div>`;
}

export function themeBadgeHtml(themeKey, compact = false) {
  const mir = getMiraculousByTheme(themeKey);
  return `<span class="theme-badge ${compact ? 'theme-badge-sm' : ''}" style="background:${mir.colors.soft};border-color:${mir.colors.border};color:${mir.colors.text}">${miraculousIconSvg(mir.themeKey, 'badge-ico')}<span>${escapeHtml(mir.label)}</span></span>`;
}
