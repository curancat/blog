/**
 * Store central do Trio da Confusão (Firebase Realtime Database + Firebase Auth + localStorage).
 * Carrega o Firebase JS SDK via CDN oficial do Google (ESM), sem precisar de build ou Node.js.
 * Se abrir sem internet ou sem regras RTDB, funciona suavemente em modo local.
 */

import { firebaseConfig, FIREBASE_SDK_VERSION, TEAM_KEY_SHA256 } from './config.js';
import {
  ADMIN_ORDER,
  DEFAULT_ADMIN_PROFILES,
  DEFAULT_BLOG_CONFIG,
  DEFAULT_COMMENTS,
  DEFAULT_POSTS,
  THEME_ORDER,
} from './data.js';
import {
  generateAnonId,
  generateId,
  parseHashtagList,
  resolveAssetUrl,
  sha256Hex,
} from './utils.js';

const LS = {
  ANON_PROFILE: 'trio_anon_profile_v1',
  THEME: 'trio_active_theme_v1',
  LIKED_POSTS: 'trio_liked_posts_v1',
  LIKED_COMMENTS: 'trio_liked_comments_v1',
  BOOKMARKS: 'trio_bookmarks_v1',
  LOCAL_CONFIG: 'trio_local_config_v1',
  LOCAL_ADMINS: 'trio_local_admins_v1',
  LOCAL_POSTS: 'trio_local_posts_v1',
  LOCAL_COMMENTS: 'trio_local_comments_v1',
};

function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota/private */
  }
}

function ensureAnonProfile() {
  const existing = readLS(LS.ANON_PROFILE, null);
  if (existing && existing.id) return existing;
  const fresh = {
    id: generateAnonId(),
    name: '',
    avatarUrl: '',
    presetId: 'slate',
    createdAt: Date.now(),
  };
  writeLS(LS.ANON_PROFILE, fresh);
  return fresh;
}

function normalizeBlogConfig(raw) {
  const merged = { ...DEFAULT_BLOG_CONFIG, ...(raw || {}) };
  merged.bannerUrl = resolveAssetUrl(merged.bannerUrl || DEFAULT_BLOG_CONFIG.bannerUrl);
  merged.avatarUrl = resolveAssetUrl(merged.avatarUrl || '');
  merged.customAudioUrl = resolveAssetUrl(merged.customAudioUrl || '');
  return merged;
}

function normalizeAdminProfiles(raw) {
  const out = {};
  ADMIN_ORDER.forEach((key) => {
    const item = { ...DEFAULT_ADMIN_PROFILES[key], ...(raw?.[key] || {}) };
    item.bannerUrl = resolveAssetUrl(item.bannerUrl || DEFAULT_ADMIN_PROFILES[key].bannerUrl);
    item.communityBannerUrl = resolveAssetUrl(
      item.communityBannerUrl || item.bannerUrl || DEFAULT_ADMIN_PROFILES[key].communityBannerUrl
    );
    item.avatarUrl = resolveAssetUrl(item.avatarUrl || '');
    out[key] = item;
  });
  return out;
}

function normalizePostsMap(raw) {
  const out = {};
  Object.entries(raw || {}).forEach(([id, post]) => {
    if (!post || typeof post !== 'object') return;
    const media = Array.isArray(post.media)
      ? post.media.map((m) => ({
          ...m,
          url: resolveAssetUrl(m?.url || ''),
          thumbUrl: m?.thumbUrl ? resolveAssetUrl(m.thumbUrl) : m?.thumbUrl,
        }))
      : [];
    out[id] = { ...post, id: post.id || id, media };
  });
  return out;
}

function translateAuthError(err) {
  const code = err?.code || '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'E-mail ou senha incorretos.';
  }
  if (code.includes('email-already-in-use')) {
    return 'Este e-mail já possui conta. Use a aba "Entrar".';
  }
  if (code.includes('weak-password')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (code.includes('invalid-email')) {
    return 'Digite um e-mail válido.';
  }
  if (code.includes('too-many-requests')) {
    return 'Muitas tentativas. Aguarde alguns minutos.';
  }
  if (code.includes('operation-not-allowed')) {
    return 'Ative o provedor "E-mail/senha" no Firebase Authentication.';
  }
  if (code.includes('network-request-failed')) {
    return 'Sem conexão com o Firebase. Verifique sua internet.';
  }
  return err?.message || 'Erro de autenticação.';
}

class BlogStore {
  constructor() {
    this.listeners = new Set();
    this.toastListeners = new Set();
    this.fb = null; // módulos carregados dinamicamente do Firebase

    this.firebaseStatus = 'connecting'; // 'connecting' | 'online' | 'restricted' | 'offline'
    this.hasRemoteData = false;

    this.blogConfig = normalizeBlogConfig(readLS(LS.LOCAL_CONFIG, DEFAULT_BLOG_CONFIG));
    this.adminProfiles = normalizeAdminProfiles(readLS(LS.LOCAL_ADMINS, DEFAULT_ADMIN_PROFILES));
    this.postsMap = normalizePostsMap(readLS(LS.LOCAL_POSTS, DEFAULT_POSTS));
    this.commentsMap = readLS(LS.LOCAL_COMMENTS, DEFAULT_COMMENTS);

    this.anonProfile = ensureAnonProfile();
    this.likedPosts = readLS(LS.LIKED_POSTS, {});
    this.likedComments = readLS(LS.LIKED_COMMENTS, {});
    this.bookmarks = readLS(LS.BOOKMARKS, {});

    const savedTheme = readLS(LS.THEME, null);
    this.activeTheme =
      savedTheme && THEME_ORDER.includes(savedTheme)
        ? savedTheme
        : this.blogConfig.defaultTheme || 'cabra';
    this.hasManualTheme = Boolean(savedTheme);

    // Auth estritamente Firebase (visitantes anônimos NUNCA têm isAdmin)
    this.authUser = null;
    this.currentAdminKey = null;
    this.authLoading = true;
    this.needsAdminLink = false;

    this.toasts = [];
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  subscribeToasts(fn) {
    this.toastListeners.add(fn);
    return () => this.toastListeners.delete(fn);
  }

  _emit() {
    this.listeners.forEach((fn) => fn(this));
  }

  addToast(message, type = 'info') {
    const id = generateId('toast');
    this.toasts = [...this.toasts.slice(-3), { id, message, type }];
    this.toastListeners.forEach((fn) => fn(this.toasts));
    setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.toastListeners.forEach((fn) => fn(this.toasts));
    }, 3600);
  }

  dismissToast(id) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.toastListeners.forEach((fn) => fn(this.toasts));
  }

  get isAdmin() {
    return Boolean(this.authUser && this.currentAdminKey && ADMIN_ORDER.includes(this.currentAdminKey));
  }

  get allPosts() {
    return Object.entries(this.postsMap || {})
      .map(([id, p]) => {
        const postComments = this.commentsMap?.[id] || {};
        const realCount = Object.keys(postComments).length;
        return {
          ...p,
          id: p.id || id,
          likesCount: Number(p.likesCount || 0),
          commentsCount: Math.max(realCount, Number(p.commentsCount || 0)),
          hashtags: Array.isArray(p.hashtags) ? p.hashtags : [],
          media: Array.isArray(p.media) ? p.media : [],
        };
      })
      .filter((p) => p.title || p.content);
  }

  get visiblePosts() {
    return this.isAdmin ? this.allPosts : this.allPosts.filter((p) => p.status !== 'draft');
  }

  get allHashtags() {
    const counts = {};
    this.visiblePosts.forEach((p) => {
      (p.hashtags || []).forEach((tag) => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag, count]) => ({ tag, count }));
  }

  setTheme(themeKey, manual = true) {
    if (!THEME_ORDER.includes(themeKey)) return;
    this.activeTheme = themeKey;
    if (manual) {
      this.hasManualTheme = true;
      writeLS(LS.THEME, themeKey);
    }
    this._emit();
  }

  async initFirebase() {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
    try {
      const [appMod, dbMod, authMod] = await Promise.all([
        import(`${base}/firebase-app.js`),
        import(`${base}/firebase-database.js`),
        import(`${base}/firebase-auth.js`),
      ]);

      const app = appMod.initializeApp(firebaseConfig);
      const db = dbMod.getDatabase(app);
      const auth = authMod.getAuth(app);

      this.fb = { app, db, auth, dbMod, authMod };

      // Analytics opcional protegido (nunca quebra em adblocker/localhost)
      import(`${base}/firebase-analytics.js`)
        .then(async (anMod) => {
          if (await anMod.isSupported()) {
            anMod.getAnalytics(app);
          }
        })
        .catch(() => {});

      // Monitor de autenticação
      authMod.onAuthStateChanged(auth, async (user) => {
        this.authUser = user || null;
        if (!user) {
          this.currentAdminKey = null;
          this.needsAdminLink = false;
          this.authLoading = false;
          this._emit();
          return;
        }
        try {
          const snap = await dbMod.get(dbMod.ref(db, `admins/${user.uid}`));
          const data = snap.val();
          if (data?.adminKey && ADMIN_ORDER.includes(data.adminKey)) {
            this.currentAdminKey = data.adminKey;
            this.needsAdminLink = false;
          } else {
            this.currentAdminKey = null;
            this.needsAdminLink = true;
          }
        } catch {
          const cached = readLS(`trio_uid_admin_${user.uid}`, null);
          if (cached && ADMIN_ORDER.includes(cached)) {
            this.currentAdminKey = cached;
            this.needsAdminLink = false;
          } else {
            this.currentAdminKey = null;
            this.needsAdminLink = true;
          }
        } finally {
          this.authLoading = false;
          this._emit();
        }
      });

      // Listeners em tempo real no RTDB
      const { ref, onValue } = dbMod;
      const onError = (err) => {
        const msg = String(err?.message || '').toLowerCase();
        this.firebaseStatus = msg.includes('permission') ? 'restricted' : 'offline';
        this._emit();
      };

      onValue(
        ref(db, 'blogConfig'),
        (snap) => {
          this.firebaseStatus = 'online';
          if (snap.exists()) {
            this.hasRemoteData = true;
            this.blogConfig = normalizeBlogConfig(snap.val());
            writeLS(LS.LOCAL_CONFIG, this.blogConfig);
            if (!this.hasManualTheme && THEME_ORDER.includes(this.blogConfig.defaultTheme)) {
              this.activeTheme = this.blogConfig.defaultTheme;
            }
          }
          this._emit();
        },
        onError
      );

      onValue(
        ref(db, 'adminProfiles'),
        (snap) => {
          this.firebaseStatus = 'online';
          if (snap.exists()) {
            this.hasRemoteData = true;
            this.adminProfiles = normalizeAdminProfiles(snap.val());
            writeLS(LS.LOCAL_ADMINS, this.adminProfiles);
          }
          this._emit();
        },
        onError
      );

      onValue(
        ref(db, 'posts'),
        (snap) => {
          this.firebaseStatus = 'online';
          if (snap.exists()) {
            this.hasRemoteData = true;
            this.postsMap = normalizePostsMap(snap.val());
            writeLS(LS.LOCAL_POSTS, this.postsMap);
          }
          this._emit();
        },
        onError
      );

      onValue(
        ref(db, 'comments'),
        (snap) => {
          this.firebaseStatus = 'online';
          if (snap.exists()) {
            this.commentsMap = snap.val() || {};
            writeLS(LS.LOCAL_COMMENTS, this.commentsMap);
          }
          this._emit();
        },
        onError
      );
    } catch {
      this.firebaseStatus = 'offline';
      this.authLoading = false;
      this._emit();
    }
  }

  _requireAdmin() {
    if (!this.isAdmin) {
      this.addToast('Ação restrita aos administradores autenticados.', 'error');
      return false;
    }
    return true;
  }

  /* ==================== AUTH DE ADMIN ==================== */

  async loginAdmin(email, password) {
    if (!this.fb) throw new Error('Firebase offline. Verifique sua conexão.');
    try {
      const cred = await this.fb.authMod.signInWithEmailAndPassword(
        this.fb.auth,
        email.trim(),
        password
      );
      this.addToast('Sessão de administrador iniciada.', 'success');
      return cred.user;
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  }

  async registerFirstAdmin({ email, password, adminKey, teamKey }) {
    if (!this.fb) throw new Error('Firebase offline. Verifique sua conexão.');
    if (!ADMIN_ORDER.includes(adminKey)) throw new Error('Escolha um administrador válido.');
    const hash = await sha256Hex(String(teamKey || '').trim());
    if (hash !== TEAM_KEY_SHA256) {
      throw new Error('Chave secreta da equipe incorreta.');
    }
    try {
      const cred = await this.fb.authMod.createUserWithEmailAndPassword(
        this.fb.auth,
        email.trim(),
        password
      );
      const record = { adminKey, email: email.trim(), createdAt: Date.now() };
      writeLS(`trio_uid_admin_${cred.user.uid}`, adminKey);
      try {
        await this.fb.dbMod.set(this.fb.dbMod.ref(this.fb.db, `admins/${cred.user.uid}`), record);
      } catch {
        /* regras ainda não publicadas; mantém cache local do uid */
      }
      this.currentAdminKey = adminKey;
      this.needsAdminLink = false;
      this._emit();
      this.addToast(`Conta de admin vinculada a @${adminKey}!`, 'success');
      return cred.user;
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  }

  async linkExistingAuthToAdmin({ adminKey, teamKey }) {
    if (!this.fb || !this.authUser) throw new Error('Faça login primeiro.');
    if (!ADMIN_ORDER.includes(adminKey)) throw new Error('Admin inválido.');
    const hash = await sha256Hex(String(teamKey || '').trim());
    if (hash !== TEAM_KEY_SHA256) throw new Error('Chave secreta da equipe incorreta.');
    const record = { adminKey, email: this.authUser.email || '', createdAt: Date.now() };
    writeLS(`trio_uid_admin_${this.authUser.uid}`, adminKey);
    try {
      await this.fb.dbMod.set(
        this.fb.dbMod.ref(this.fb.db, `admins/${this.authUser.uid}`),
        record
      );
    } catch {
      /* ignore */
    }
    this.currentAdminKey = adminKey;
    this.needsAdminLink = false;
    this._emit();
    this.addToast(`Perfil vinculado a @${adminKey}.`, 'success');
  }

  async sendPasswordReset(email) {
    if (!this.fb) throw new Error('Firebase offline.');
    try {
      await this.fb.authMod.sendPasswordResetEmail(this.fb.auth, email.trim());
      this.addToast('Link de redefinição enviado para o seu e-mail.', 'success');
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  }

  async logoutAdmin() {
    if (this.fb) {
      try {
        await this.fb.authMod.signOut(this.fb.auth);
      } catch {
        /* ignore */
      }
    }
    this.authUser = null;
    this.currentAdminKey = null;
    this.needsAdminLink = false;
    this._emit();
    this.addToast('Você saiu do modo admin.', 'info');
  }

  /* ==================== VISITANTE ANÔNIMO ==================== */

  async updateAnonProfile({ name, avatarUrl, presetId }) {
    const updated = {
      ...this.anonProfile,
      name: String(name || '').trim().slice(0, 32),
      avatarUrl: String(avatarUrl || '').trim(),
      presetId: presetId || this.anonProfile.presetId || 'slate',
      updatedAt: Date.now(),
    };
    this.anonProfile = updated;
    writeLS(LS.ANON_PROFILE, updated);
    this._emit();

    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await this.fb.dbMod.set(
          this.fb.dbMod.ref(this.fb.db, `anonProfiles/${updated.id}`),
          {
            id: updated.id,
            name: updated.name,
            avatarUrl: updated.avatarUrl.startsWith('data:') ? '' : updated.avatarUrl,
            presetId: updated.presetId,
            updatedAt: updated.updatedAt,
          }
        );
      } catch {
        /* fallback local já salvo */
      }
    }
    this.addToast('Perfil atualizado!', 'success');
  }

  regenerateAnonId() {
    const fresh = {
      ...this.anonProfile,
      id: generateAnonId(),
      updatedAt: Date.now(),
    };
    this.anonProfile = fresh;
    writeLS(LS.ANON_PROFILE, fresh);
    this._emit();
    this.addToast(`Novo ID gerado: ${fresh.id}`, 'info');
  }

  /* ==================== CURTIDAS & SALVOS ==================== */

  async toggleLikePost(postId) {
    const post = this.postsMap[postId];
    if (!post) return;
    const already = Boolean(this.likedPosts[postId]);
    const delta = already ? -1 : 1;
    const nextLikes = Math.max(0, Number(post.likesCount || 0) + delta);

    if (already) delete this.likedPosts[postId];
    else this.likedPosts[postId] = true;
    writeLS(LS.LIKED_POSTS, this.likedPosts);

    this.postsMap = {
      ...this.postsMap,
      [postId]: { ...post, likesCount: nextLikes },
    };
    writeLS(LS.LOCAL_POSTS, this.postsMap);
    this._emit();

    if (this.fb && this.firebaseStatus === 'online') {
      try {
        const visitorKey = this.isAdmin ? `admin_${this.currentAdminKey}` : this.anonProfile.id;
        await this.fb.dbMod.runTransaction(
          this.fb.dbMod.ref(this.fb.db, `posts/${postId}/likesCount`),
          (cur) => Math.max(0, Number(cur || 0) + delta)
        );
        await this.fb.dbMod.set(
          this.fb.dbMod.ref(this.fb.db, `postLikes/${postId}/${visitorKey}`),
          already ? null : true
        );
      } catch {
        /* local mantido */
      }
    }
  }

  toggleBookmark(postId) {
    if (this.bookmarks[postId]) {
      delete this.bookmarks[postId];
      this.addToast('Removido dos salvos.', 'info');
    } else {
      this.bookmarks[postId] = true;
      this.addToast('Post salvo no seu navegador.', 'success');
    }
    writeLS(LS.BOOKMARKS, this.bookmarks);
    this._emit();
  }

  /* ==================== COMENTÁRIOS ==================== */

  getCommentsForPost(postId) {
    const raw = this.commentsMap?.[postId] || {};
    return Object.entries(raw)
      .map(([id, c]) => ({ ...c, id: c.id || id, likesCount: Number(c.likesCount || 0) }))
      .sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0));
  }

  async addComment(postId, { text = '', gifUrl = '', parentId = null }) {
    const cleanText = String(text || '').trim().slice(0, 1200);
    const cleanGif = String(gifUrl || '').trim();
    if (!cleanText && !cleanGif) return;

    const id = generateId('c');
    const adminProf = this.isAdmin ? this.adminProfiles[this.currentAdminKey] : null;
    const payload = this.isAdmin
      ? {
          id,
          text: cleanText,
          gifUrl: cleanGif || null,
          authorId: this.currentAdminKey,
          authorName: adminProf?.displayName || this.currentAdminKey,
          authorAvatar: adminProf?.avatarUrl || '',
          isAdmin: true,
          adminKey: this.currentAdminKey,
          createdAt: Date.now(),
          likesCount: 0,
          parentId: parentId || null,
        }
      : {
          id,
          text: cleanText,
          gifUrl: cleanGif || null,
          authorId: this.anonProfile.id,
          authorName: this.anonProfile.name || `Anônimo (${this.anonProfile.id.slice(-4)})`,
          authorAvatar: this.anonProfile.avatarUrl || '',
          presetId: this.anonProfile.presetId || 'slate',
          isAdmin: false,
          createdAt: Date.now(),
          likesCount: 0,
          parentId: parentId || null,
        };

    const existing = this.commentsMap[postId] || {};
    this.commentsMap = {
      ...this.commentsMap,
      [postId]: { ...existing, [id]: payload },
    };
    writeLS(LS.LOCAL_COMMENTS, this.commentsMap);

    const post = this.postsMap[postId];
    if (post) {
      this.postsMap = {
        ...this.postsMap,
        [postId]: { ...post, commentsCount: Object.keys(this.commentsMap[postId]).length },
      };
      writeLS(LS.LOCAL_POSTS, this.postsMap);
    }
    this._emit();

    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await this.fb.dbMod.set(
          this.fb.dbMod.ref(this.fb.db, `comments/${postId}/${id}`),
          payload
        );
        await this.fb.dbMod.runTransaction(
          this.fb.dbMod.ref(this.fb.db, `posts/${postId}/commentsCount`),
          (cur) => Math.max(1, Number(cur || 0) + 1)
        );
      } catch {
        this.addToast('Comentário salvo localmente (publique as regras RTDB).', 'info');
        return;
      }
    }
    this.addToast('Comentário enviado!', 'success');
  }

  async toggleLikeComment(postId, commentId) {
    const key = `${postId}:${commentId}`;
    const comment = this.commentsMap?.[postId]?.[commentId];
    if (!comment) return;
    const already = Boolean(this.likedComments[key]);
    const delta = already ? -1 : 1;

    if (already) delete this.likedComments[key];
    else this.likedComments[key] = true;
    writeLS(LS.LIKED_COMMENTS, this.likedComments);

    this.commentsMap = {
      ...this.commentsMap,
      [postId]: {
        ...this.commentsMap[postId],
        [commentId]: { ...comment, likesCount: Math.max(0, Number(comment.likesCount || 0) + delta) },
      },
    };
    writeLS(LS.LOCAL_COMMENTS, this.commentsMap);
    this._emit();

    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await this.fb.dbMod.runTransaction(
          this.fb.dbMod.ref(this.fb.db, `comments/${postId}/${commentId}/likesCount`),
          (cur) => Math.max(0, Number(cur || 0) + delta)
        );
      } catch {
        /* ignore */
      }
    }
  }

  canDeleteComment(comment) {
    if (!comment) return false;
    if (this.isAdmin) return true;
    return !comment.isAdmin && comment.authorId === this.anonProfile.id;
  }

  async deleteComment(postId, commentId) {
    const comment = this.commentsMap?.[postId]?.[commentId];
    if (!this.canDeleteComment(comment)) return;

    const nextPostComments = { ...(this.commentsMap[postId] || {}) };
    delete nextPostComments[commentId];
    // Também remove respostas diretas se admin apagar o pai
    Object.keys(nextPostComments).forEach((k) => {
      if (nextPostComments[k]?.parentId === commentId && this.isAdmin) {
        delete nextPostComments[k];
      }
    });

    this.commentsMap = { ...this.commentsMap, [postId]: nextPostComments };
    writeLS(LS.LOCAL_COMMENTS, this.commentsMap);

    const post = this.postsMap[postId];
    if (post) {
      this.postsMap = {
        ...this.postsMap,
        [postId]: { ...post, commentsCount: Object.keys(nextPostComments).length },
      };
      writeLS(LS.LOCAL_POSTS, this.postsMap);
    }
    this._emit();

    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await this.fb.dbMod.remove(
          this.fb.dbMod.ref(this.fb.db, `comments/${postId}/${commentId}`)
        );
        await this.fb.dbMod.set(
          this.fb.dbMod.ref(this.fb.db, `posts/${postId}/commentsCount`),
          Object.keys(nextPostComments).length
        );
      } catch {
        /* ignore */
      }
    }
    this.addToast('Comentário removido.', 'info');
  }

  /* ==================== CRUD DE ADMIN (protegido) ==================== */

  async savePost(postData) {
    if (!this._requireAdmin()) return null;
    const isEdit = Boolean(postData.id && this.postsMap[postData.id]);
    const id = isEdit ? postData.id : generateId('post');
    const prev = isEdit ? this.postsMap[id] : {};

    const payload = {
      id,
      title: String(postData.title || '').trim(),
      content: String(postData.content || '').trim(),
      authorKey: ADMIN_ORDER.includes(postData.authorKey) ? postData.authorKey : this.currentAdminKey,
      communityKey: postData.communityKey || 'geral',
      themeKey: THEME_ORDER.includes(postData.themeKey) ? postData.themeKey : 'cabra',
      hashtags: parseHashtagList(postData.hashtags),
      media: Array.isArray(postData.media) ? postData.media : [],
      pinned: Boolean(postData.pinned),
      status: postData.status === 'draft' ? 'draft' : 'published',
      createdAt: isEdit ? prev.createdAt || Date.now() : Date.now(),
      updatedAt: Date.now(),
      likesCount: isEdit ? Number(prev.likesCount || 0) : 0,
      commentsCount: isEdit ? Number(prev.commentsCount || 0) : 0,
      editedBy: this.currentAdminKey,
      isSeed: false,
    };

    this.postsMap = { ...this.postsMap, [id]: payload };
    writeLS(LS.LOCAL_POSTS, this.postsMap);
    this._emit();

    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await this.fb.dbMod.set(this.fb.dbMod.ref(this.fb.db, `posts/${id}`), payload);
      } catch {
        this.addToast('Post salvo localmente (verifique regras RTDB no Firebase).', 'info');
        return payload;
      }
    }
    this.addToast(isEdit ? 'Postagem atualizada!' : 'Postagem publicada!', 'success');
    return payload;
  }

  async deletePost(postId) {
    if (!this._requireAdmin()) return;
    const next = { ...this.postsMap };
    delete next[postId];
    this.postsMap = next;
    writeLS(LS.LOCAL_POSTS, this.postsMap);

    const nextC = { ...this.commentsMap };
    delete nextC[postId];
    this.commentsMap = nextC;
    writeLS(LS.LOCAL_COMMENTS, this.commentsMap);
    this._emit();

    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await this.fb.dbMod.remove(this.fb.dbMod.ref(this.fb.db, `posts/${postId}`));
        await this.fb.dbMod.remove(this.fb.dbMod.ref(this.fb.db, `comments/${postId}`));
      } catch {
        /* ignore */
      }
    }
    this.addToast('Postagem excluída.', 'info');
  }

  async togglePinPost(postId) {
    if (!this._requireAdmin()) return;
    const post = this.postsMap[postId];
    if (!post) return;
    const nextPinned = !post.pinned;
    this.postsMap = { ...this.postsMap, [postId]: { ...post, pinned: nextPinned } };
    writeLS(LS.LOCAL_POSTS, this.postsMap);
    this._emit();
    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await this.fb.dbMod.update(this.fb.dbMod.ref(this.fb.db, `posts/${postId}`), {
          pinned: nextPinned,
        });
      } catch {
        /* ignore */
      }
    }
    this.addToast(nextPinned ? 'Post fixado no topo.' : 'Post desafixado.', 'info');
  }

  async updateBlogConfig(patch) {
    if (!this._requireAdmin()) return;
    const updated = normalizeBlogConfig({ ...this.blogConfig, ...patch });
    this.blogConfig = updated;
    writeLS(LS.LOCAL_CONFIG, updated);
    this._emit();
    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await this.fb.dbMod.set(this.fb.dbMod.ref(this.fb.db, 'blogConfig'), updated);
      } catch {
        this.addToast('Salvo localmente (verifique regras RTDB).', 'info');
        return;
      }
    }
    this.addToast('Configurações do blog salvas!', 'success');
  }

  async updateAdminProfile(adminKey, patch) {
    if (!this._requireAdmin()) return;
    if (!ADMIN_ORDER.includes(adminKey)) return;
    const updated = normalizeAdminProfiles({
      ...this.adminProfiles,
      [adminKey]: { ...this.adminProfiles[adminKey], ...patch, key: adminKey },
    });
    this.adminProfiles = updated;
    writeLS(LS.LOCAL_ADMINS, updated);
    this._emit();
    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await this.fb.dbMod.set(
          this.fb.dbMod.ref(this.fb.db, `adminProfiles/${adminKey}`),
          updated[adminKey]
        );
      } catch {
        this.addToast('Perfil salvo localmente (verifique regras RTDB).', 'info');
        return;
      }
    }
    this.addToast(`Perfil e comunidade de @${adminKey} salvos!`, 'success');
  }

  async syncAllToFirebase() {
    if (!this._requireAdmin()) return;
    if (!this.fb) {
      this.addToast('Firebase offline.', 'error');
      return;
    }
    try {
      const { db, dbMod } = this.fb;
      await Promise.all([
        dbMod.set(dbMod.ref(db, 'blogConfig'), this.blogConfig),
        dbMod.set(dbMod.ref(db, 'adminProfiles'), this.adminProfiles),
        dbMod.set(dbMod.ref(db, 'posts'), this.postsMap),
        dbMod.set(dbMod.ref(db, 'comments'), this.commentsMap),
      ]);
      this.firebaseStatus = 'online';
      this.hasRemoteData = true;
      this._emit();
      this.addToast('Todos os dados foram sincronizados com o Firebase!', 'success');
    } catch (err) {
      this.addToast(`Erro ao sincronizar: ${err?.message || 'verifique as regras RTDB'}`, 'error');
    }
  }

  async clearSeedPosts() {
    if (!this._requireAdmin()) return;
    const next = {};
    const removedIds = [];
    Object.entries(this.postsMap).forEach(([id, p]) => {
      if (p?.isSeed) removedIds.push(id);
      else next[id] = p;
    });
    if (!removedIds.length) {
      this.addToast('Não há posts de exemplo para remover.', 'info');
      return;
    }
    this.postsMap = next;
    writeLS(LS.LOCAL_POSTS, next);
    const nextC = { ...this.commentsMap };
    removedIds.forEach((id) => delete nextC[id]);
    this.commentsMap = nextC;
    writeLS(LS.LOCAL_COMMENTS, nextC);
    this._emit();

    if (this.fb && this.firebaseStatus === 'online') {
      try {
        await Promise.all(
          removedIds.flatMap((id) => [
            this.fb.dbMod.remove(this.fb.dbMod.ref(this.fb.db, `posts/${id}`)),
            this.fb.dbMod.remove(this.fb.dbMod.ref(this.fb.db, `comments/${id}`)),
          ])
        );
      } catch {
        /* ignore */
      }
    }
    this.addToast(`${removedIds.length} posts de exemplo removidos.`, 'success');
  }

  exportBackupObject() {
    return {
      exportedAt: new Date().toISOString(),
      project: 'Trio da Confusão',
      blogConfig: this.blogConfig,
      adminProfiles: this.adminProfiles,
      posts: this.postsMap,
      comments: this.commentsMap,
    };
  }
}

export const store = new BlogStore();
