// =========================================================
// APLICAÇÃO LIGADA AO SUPABASE (PERFIS, MATERIAIS, FÓRUM, GRUPOS, DMs, REPORTS)
// =========================================================

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

var deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById('pwa-banner').classList.remove('hidden');
});

document.getElementById('pwa-install-btn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  document.getElementById('pwa-banner').classList.add('hidden');
});

// =========================================================
// MODO CLARO / ESCURO (PWA)
// =========================================================
function applyTheme(theme) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', safeTheme);
  localStorage.setItem('stub-theme', safeTheme);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', safeTheme === 'dark' ? '#0e0c18' : '#7c3aed');
  }

  const isDark = safeTheme === 'dark';
  document.querySelectorAll('.theme-icon').forEach(el => {
    el.textContent = isDark ? '☀️' : '🌙';
  });
  document.querySelectorAll('.theme-label').forEach(el => {
    el.textContent = isDark ? 'Claro' : 'Escuro';
  });
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

applyTheme(localStorage.getItem('stub-theme') || 'light');

// =========================================================
// COSMÉTICOS INDIVIDUAIS (TEMAS DA APP & AVATAR)
// =========================================================
var COSMETIC_THEMES_CATALOG = [
  {
    key: 'default',
    name: 'Padrão stub.',
    icon: '🟣',
    price: 0,
    desc: 'Visual clássico roxo e vibrante da plataforma.',
    previewGradient: 'linear-gradient(110deg, #ec4899, #8b5cf6, #3b82f6)',
    particles: []
  },
  {
    key: 'ocean',
    name: 'Oceano Atlântico',
    icon: '🌊',
    price: 40,
    desc: 'Tons profundos de azul-marinho, turquesa e brisa costeira.',
    previewGradient: 'linear-gradient(110deg, #0284c7, #06b6d4, #2dd4bf)',
    particles: ['💧', '🫧', '🌊', '✨']
  },
  {
    key: 'forest',
    name: 'Floresta & Foco',
    icon: '🌲',
    price: 45,
    desc: 'Verde-esmeralda calmo ideal para sessões longas de estudo.',
    previewGradient: 'linear-gradient(110deg, #059669, #10b981, #84cc16)',
    particles: ['🍃', '🌿', '🌱', '✨']
  },
  {
    key: 'sunset',
    name: 'Pôr do Sol',
    icon: '🌅',
    price: 55,
    desc: 'Gradiente quente de laranja, coral e dourado ao fim da tarde.',
    previewGradient: 'linear-gradient(110deg, #f97316, #fb7185, #facc15)',
    particles: ['✨', '🌤️', '🧡', '⭐']
  },
  {
    key: 'spring',
    name: 'Primavera Zen',
    icon: '🌸',
    price: 60,
    desc: 'Pétalas suaves em rosa-cerejeira e verde-menta.',
    previewGradient: 'linear-gradient(110deg, #ec4899, #f472b6, #10b981)',
    particles: ['🌸', '🌿', '✨', '🌷']
  },
  {
    key: 'cyberpunk',
    name: 'Cyber Neon',
    icon: '⚡',
    price: 80,
    desc: 'Contraste elétrico ciano, magenta e ultravioleta.',
    previewGradient: 'linear-gradient(110deg, #06b6d4, #d946ef, #8b5cf6)',
    particles: ['⚡', '💠', '✨', '🔮']
  },
  {
    key: 'christmas',
    name: 'Natal Festivo',
    icon: '🎄',
    price: 75,
    desc: 'Neve a cair suavemente com vermelho e verde natalício.',
    previewGradient: 'linear-gradient(110deg, #dc2626, #16a34a, #eab308)',
    particles: ['❄️', '🎄', '✨', '❄️', '⭐']
  },
  {
    key: 'newyear',
    name: 'Passagem de Ano',
    icon: '🎆',
    price: 90,
    desc: 'Dourado, brilho e fogo de artifício para celebrar metas.',
    previewGradient: 'linear-gradient(110deg, #f59e0b, #eab308, #8b5cf6, #ec4899)',
    particles: ['✨', '🎆', '🥂', '🌟', '🎉']
  },
  {
    key: 'midnight',
    name: 'Galáxia Meia-Noite',
    icon: '🌌',
    price: 100,
    desc: 'Índigo cósmico com estrelas e brilho violeta profundo.',
    previewGradient: 'linear-gradient(110deg, #312e81, #6d28d9, #db2777)',
    particles: ['✨', '⭐', '🪐', '💫']
  }
];

function getUnlockedThemesList(userObj = currentUser) {
  const raw = userObj?.unlocked_themes;
  const list = Array.isArray(raw) ? raw.map(x => String(x).toLowerCase()) : [];
  if (!list.includes('default')) list.unshift('default');
  return list;
}

function isThemeUnlocked(themeKey, userObj = currentUser) {
  const key = String(themeKey || 'default').toLowerCase();
  if (key === 'default') return true;
  const unlockedThemes = getUnlockedThemesList(userObj);
  if (unlockedThemes.includes(key)) return true;
  const px = STUB_X_PARTNERSHIPS.find(item => item.themeKey === key);
  if (px && getUnlockedFramesList(userObj).includes(px.frameKey.toLowerCase())) return true;
  return false;
}

function getAllCosmeticThemesCatalog() {
  const baseCatalog = Array.isArray(typeof COSMETIC_THEMES_CATALOG !== 'undefined' ? COSMETIC_THEMES_CATALOG : null)
    ? COSMETIC_THEMES_CATALOG
    : [];
  const partnerships = Array.isArray(typeof STUB_X_PARTNERSHIPS !== 'undefined' ? STUB_X_PARTNERSHIPS : null)
    ? STUB_X_PARTNERSHIPS
    : [];

  return [
    ...baseCatalog,
    ...partnerships.map(px => ({
      key: String(px.themeKey || '').toLowerCase(),
      name: `stub. × ${px.name || px.key || 'Parceria'}`,
      icon: px.icon || '✨',
      price: Number(px.price ?? 0),
      desc: px.desc || `Tema exclusivo da parceria stub. × ${px.name || px.key || ''}.`,
      previewGradient: px.gradient || 'linear-gradient(125deg, #7c3aed, #ec4899)',
      particles: Array.isArray(px.particles) ? px.particles : []
    }))
  ];
}

function applyCosmeticTheme(themeKey) {
  const normKey = String(themeKey || 'default').trim().toLowerCase();
  const themeObj = getAllCosmeticThemesCatalog().find(t => t.key.toLowerCase() === normKey);
  const safe = themeObj ? themeObj.key : 'default';
  document.documentElement.setAttribute('data-cosmetic', safe);
  localStorage.setItem('stub-cosmetic', safe);

  const container = document.getElementById('festive-particles');
  if (!container) return;

  const particlesEnabled = areThemeParticlesEnabled();
  container.classList.toggle('particles-disabled', !particlesEnabled);

  const symbols = themeObj?.particles || [];
  if (symbols.length === 0) {
    container.innerHTML = '';
    syncThemeParticlesButton();
    return;
  }

  let html = '';
  for (let i = 0; i < 14; i++) {
    const sym = symbols[i % symbols.length];
    const left = ((i * 7.3) % 96) + 2;
    const duration = 16 + (i % 6) * 2.2;
    const delay = -((i * 2.3) % duration);
    html += `<span class="festive-flake" style="left:${left}%; animation-duration:${duration}s; animation-delay:${delay}s;">${sym}</span>`;
  }
  container.innerHTML = html;
  syncThemeParticlesButton();
}

function areThemeParticlesEnabled() {
  try {
    const saved = localStorage.getItem('stub-theme-particles');
    return saved === null ? true : saved === 'true';
  } catch (_) {
    return true;
  }
}

function syncThemeParticlesButton() {
  const enabled = areThemeParticlesEnabled();
  document.querySelectorAll('.particles-toggle-btn').forEach(btn => {
    btn.classList.toggle('is-muted', !enabled);
    btn.setAttribute('aria-pressed', String(!enabled));
    btn.title = enabled ? 'Desativar animação do tema' : 'Ativar animação do tema';
    const label = btn.querySelector('.particles-label');
    if (label) label.textContent = enabled ? 'Animação: On' : 'Animação: Off';
  });
}

function toggleThemeParticles() {
  const next = !areThemeParticlesEnabled();
  try {
    localStorage.setItem('stub-theme-particles', String(next));
  } catch (_) {}
  const container = document.getElementById('festive-particles');
  if (container) {
    container.classList.toggle('particles-disabled', !next);
  }
  syncThemeParticlesButton();
}

applyCosmeticTheme(localStorage.getItem('stub-cosmetic') || 'default');

function isImageAvatarUrl(val) {
  if (!val) return false;
  const s = String(val).trim();
  return s.startsWith('data:image/') || s.startsWith('http://') || s.startsWith('https://');
}

function renderAvatarContent(u) {
  const raw = (u.avatar_url || '').trim();
  if (isImageAvatarUrl(raw)) {
    return `<img src="${escapeHTML(raw)}" alt="${escapeHTML(u.name || 'Avatar')}" />`;
  }
  if (raw.length > 0 && raw.length <= 8) {
    return `<span class="avatar-emoji">${escapeHTML(raw)}</span>`;
  }
  return escapeHTML(getInitials(u.name));
}

var cropState = {
  mode: 'avatar', // 'avatar' | 'banner'
  img: null,
  src: '',
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  dragging: false,
  startX: 0,
  startY: 0,
  baseScale: 1,
  viewW: 240,
  viewH: 240
};

function getCropViewportMetrics(mode, natW, natH) {
  const isBanner = mode === 'banner';
  const viewW = isBanner ? Math.min(520, Math.max(240, (document.getElementById('crop-stage-wrap')?.clientWidth || 520) - 32)) : 240;
  const viewH = isBanner ? Math.round(viewW / 3.4) : 240;
  const coverScale = Math.max(viewW / Math.max(1, natW), viewH / Math.max(1, natH));
  return { viewW, viewH, coverScale };
}

function renderCropTransform() {
  const imgEl = document.getElementById('crop-target-img');
  const vpEl = document.getElementById('crop-viewport');
  if (!imgEl || !vpEl || !cropState.img) return;

  const scale = cropState.baseScale * cropState.zoom;
  const drawW = cropState.img.width * scale;
  const drawH = cropState.img.height * scale;

  const minX = Math.min(0, cropState.viewW - drawW);
  const minY = Math.min(0, cropState.viewH - drawH);
  cropState.offsetX = Math.max(minX, Math.min(0, cropState.offsetX));
  cropState.offsetY = Math.max(minY, Math.min(0, cropState.offsetY));

  imgEl.style.width = `${drawW}px`;
  imgEl.style.height = `${drawH}px`;
  imgEl.style.transform = `translate(${cropState.offsetX}px, ${cropState.offsetY}px)`;
}

function resetImageCrop() {
  if (!cropState.img) return;
  const { viewW, viewH, coverScale } = getCropViewportMetrics(cropState.mode, cropState.img.width, cropState.img.height);
  cropState.viewW = viewW;
  cropState.viewH = viewH;
  cropState.baseScale = coverScale;
  cropState.zoom = 1;
  const drawW = cropState.img.width * coverScale;
  const drawH = cropState.img.height * coverScale;
  cropState.offsetX = (viewW - drawW) / 2;
  cropState.offsetY = (viewH - drawH) / 2;

  const slider = document.getElementById('crop-zoom-range');
  const label = document.getElementById('crop-zoom-label');
  if (slider) slider.value = '100';
  if (label) label.textContent = '100%';
  renderCropTransform();
}

function updateCropZoomFromSlider(val) {
  if (!cropState.img) return;
  const pct = Math.max(100, Math.min(300, Number(val || 100)));
  const newZoom = pct / 100;
  const centerX = (cropState.viewW / 2 - cropState.offsetX) / (cropState.baseScale * cropState.zoom);
  const centerY = (cropState.viewH / 2 - cropState.offsetY) / (cropState.baseScale * cropState.zoom);
  cropState.zoom = newZoom;
  cropState.offsetX = cropState.viewW / 2 - centerX * (cropState.baseScale * cropState.zoom);
  cropState.offsetY = cropState.viewH / 2 - centerY * (cropState.baseScale * cropState.zoom);

  const label = document.getElementById('crop-zoom-label');
  if (label) label.textContent = `${pct}%`;
  renderCropTransform();
}

function bindCropDragEvents() {
  const vp = document.getElementById('crop-viewport');
  if (!vp || vp.dataset.boundDrag === '1') return;
  vp.dataset.boundDrag = '1';

  const onDown = (clientX, clientY) => {
    cropState.dragging = true;
    cropState.startX = clientX - cropState.offsetX;
    cropState.startY = clientY - cropState.offsetY;
  };
  const onMove = (clientX, clientY) => {
    if (!cropState.dragging) return;
    cropState.offsetX = clientX - cropState.startX;
    cropState.offsetY = clientY - cropState.startY;
    renderCropTransform();
  };
  const onUp = () => {
    cropState.dragging = false;
  };

  vp.addEventListener('mousedown', (e) => onDown(e.clientX, e.clientY));
  window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
  window.addEventListener('mouseup', onUp);

  vp.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      onDown(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (cropState.dragging && e.touches.length === 1) {
      onMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });
  window.addEventListener('touchend', onUp);

  vp.addEventListener('wheel', (e) => {
    e.preventDefault();
    const slider = document.getElementById('crop-zoom-range');
    const cur = Number(slider?.value || 100);
    const next = Math.max(100, Math.min(300, cur + (e.deltaY < 0 ? 10 : -10)));
    if (slider) slider.value = String(next);
    updateCropZoomFromSlider(next);
  }, { passive: false });
}

function openImageCropper(mode, dataUrl) {
  const img = new Image();
  img.onload = () => {
    cropState.mode = mode;
    cropState.img = img;
    cropState.src = dataUrl;

    const titleEl = document.getElementById('crop-modal-title');
    const subEl = document.getElementById('crop-modal-sub');
    const vpEl = document.getElementById('crop-viewport');
    const imgEl = document.getElementById('crop-target-img');

    const isBanner = mode === 'banner';
    if (titleEl) titleEl.textContent = isBanner ? '🖼️ Recortar Banner do Perfil (~3.4:1)' : '📷 Recortar Foto de Perfil';
    if (subEl) subEl.textContent = isBanner
      ? 'Arrasta a imagem horizontal/verticalmente e usa o zoom para escolher o enquadramento do banner.'
      : 'Arrasta a foto para centrar o rosto ou detalhe pretendido e ajusta o zoom.';

    if (vpEl) {
      vpEl.classList.toggle('is-banner', isBanner);
      vpEl.classList.toggle('is-avatar', !isBanner);
    }
    if (imgEl) imgEl.src = dataUrl;

    const modalEl = document.getElementById('modal-image-crop');
    if (modalEl && modalEl.classList.contains('hidden')) {
      toggleModal('modal-image-crop');
    }
    bindCropDragEvents();
    requestAnimationFrame(() => resetImageCrop());
  };
  img.src = dataUrl;
}

function cancelImageCrop() {
  const modalEl = document.getElementById('modal-image-crop');
  if (modalEl && !modalEl.classList.contains('hidden')) {
    toggleModal('modal-image-crop');
  }
  const f1 = document.getElementById('prof-avatar-file');
  const f2 = document.getElementById('prof-banner-file');
  if (f1) f1.value = '';
  if (f2) f2.value = '';
}

function applyImageCrop() {
  if (!cropState.img) return;
  const isBanner = cropState.mode === 'banner';
  const outW = isBanner ? 600 : 192;
  const outH = isBanner ? Math.round(outW * (cropState.viewH / Math.max(1, cropState.viewW))) : 192;

  const scale = cropState.baseScale * cropState.zoom;
  const sx = Math.max(0, (-cropState.offsetX) / scale);
  const sy = Math.max(0, (-cropState.offsetY) / scale);
  const sWidth = Math.min(cropState.img.width - sx, cropState.viewW / scale);
  const sHeight = Math.min(cropState.img.height - sy, cropState.viewH / scale);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(
    cropState.img,
    sx,
    sy,
    Math.max(1, sWidth),
    Math.max(1, sHeight),
    0,
    0,
    outW,
    outH
  );

  const croppedDataUrl = canvas.toDataURL('image/jpeg', isBanner ? 0.72 : 0.8);
  if (isBanner) {
    const bannerEl = document.getElementById('prof-banner-url');
    if (bannerEl) bannerEl.value = croppedDataUrl;
    applyBannerPreview(croppedDataUrl);
  } else {
    const avatarEl = document.getElementById('prof-avatar-url');
    if (avatarEl) avatarEl.value = croppedDataUrl;
  }

  updateProfilePreview();
  const modalEl = document.getElementById('modal-image-crop');
  if (modalEl && !modalEl.classList.contains('hidden')) {
    toggleModal('modal-image-crop');
  }
}

function handleAvatarFileUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const rawUrl = String(ev.target?.result || '');
    if (rawUrl) openImageCropper('avatar', rawUrl);
  };
  reader.readAsDataURL(file);
}

function clearProfileAvatar() {
  const fileEl = document.getElementById('prof-avatar-file');
  if (fileEl) fileEl.value = '';
  document.getElementById('prof-avatar-url').value = '';
  updateProfilePreview();
}

function previewCosmeticAndProfile() {
  const selected = document.getElementById('prof-cosmetic')?.value || 'default';
  applyCosmeticTheme(selected);
  updateProfilePreview();
}


// =========================================================
// ESTADO GLOBAL & REALTIME
// =========================================================
var allProfiles = [];
var allMaterials = [];
var allForumPosts = [];
var allGroups = [];
var activeGroupMembers = [];
var currentGroupMessages = [];
var currentDmMessages = [];
var allReports = [];
var allForumVotes = [];

var chatMode = 'groups'; // 'groups' | 'dms'
var activeGroupId = null;
var activeDmEmail = null;
var adminInspectingPair = null; // { userA, userB } quando o admin abre uma DM reportada
var pendingReportPayload = null;
var highlightedTargetId = null;
var realtimeChannel = null;

// Navegação
function handleLogoClick(e) {
  if (e) e.preventDefault();
  if (currentUser) {
    const appView = document.getElementById('view-app');
    if (appView && appView.classList.contains('hidden')) {
      navigate('app');
    } else {
      switchTab('painel');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    navigate('landing');
  }
}

function navigate(view, mode = 'login') {
  document.getElementById('view-landing').classList.add('hidden');
  document.getElementById('view-auth').classList.add('hidden');
  document.getElementById('view-app').classList.add('hidden');

  if (view === 'auth') {
    setAuthMode(mode);
    document.getElementById('view-auth').classList.remove('hidden');
  } else if (view === 'app' && currentUser) {
    initApp();
    document.getElementById('view-app').classList.remove('hidden');
  } else {
    teardownRealtime();
    applyCosmeticTheme('default');
    document.getElementById('view-landing').classList.remove('hidden');
  }
}

function isUserAdmin() {
  if (!currentUser) return false;
  const parts = parseUserRoleParts(currentUser);
  return parts.cargoType === 'Administrador' || normalizeRole(currentUser.role) === 'Administrador';
}

var ACADEMIC_LEVELS = [
  'Caloiro',
  'Estudante',
  'Veterano',
  'Mestre',
  'Doutor',
  'Professor',
  'Divino'
];

var CARGO_TYPES = [
  'Tutorando',
  'Tutor',
  'Administrador'
];

var SPECIAL_ROLES = [
  '',
  'The Premier',
  'THE STUBIEST'
];

var PLATFORM_ROLES = [
  'THE STUBIEST',
  'The Premier',
  'Tutor',
  'Tutorando',
  'Professor',
  'Doutor',
  'Mestre',
  'Veterano',
  'Estudante',
  'Caloiro',
  'Administrador'
];

function normalizeAcademicLevel(val) {
  const clean = String(val || '').trim();
  if (!clean) return 'Caloiro';
  const low = clean.toLowerCase();
  if (low === 'caloiro' || low === 'bicho') return 'Caloiro';
  if (low === 'estudante') return 'Estudante';
  if (low === 'veterano') return 'Veterano';
  if (low === 'mestre') return 'Mestre';
  if (low === 'doutor') return 'Doutor';
  if (low === 'professor') return 'Professor';
  if (low === 'divino') return 'Divino';
  return 'Caloiro';
}

function normalizeCargoType(val) {
  const clean = String(val || '').trim();
  if (!clean) return 'Tutorando';
  const low = clean.toLowerCase();
  if (low === 'admin' || low === 'administrador' || low === 'admistrador') return 'Administrador';
  if (low === 'tutor') return 'Tutor';
  if (low === 'tutorando') return 'Tutorando';
  return 'Tutorando';
}

function normalizeSpecialRole(val) {
  const clean = String(val || '').trim();
  if (!clean) return '';
  const low = clean.toLowerCase();
  if (low === 'the stubiest') return 'THE STUBIEST';
  if (low === 'the premier' || low === 'premier' || low === 'primier') return 'The Premier';
  return '';
}

function parseUserRoleParts(uOrRole) {
  if (uOrRole && typeof uOrRole === 'object') {
    const rawCombined = String(uOrRole.role || '').trim();
    const lowCombined = rawCombined.toLowerCase();

    let cargoType = uOrRole.cargo_type
      ? normalizeCargoType(uOrRole.cargo_type)
      : (['tutor', 'tutorando', 'administrador', 'admin'].includes(lowCombined)
          ? normalizeCargoType(rawCombined)
          : 'Tutorando');

    let level = uOrRole.academic_level
      ? normalizeAcademicLevel(uOrRole.academic_level)
      : (['caloiro', 'estudante', 'veterano', 'mestre', 'doutor', 'professor', 'divino'].includes(lowCombined)
          ? normalizeAcademicLevel(rawCombined)
          : (cargoType === 'Administrador' ? 'Divino' : 'Caloiro'));

    let specialRole = uOrRole.special_role
      ? normalizeSpecialRole(uOrRole.special_role)
      : (['the stubiest', 'the premier'].includes(lowCombined)
          ? normalizeSpecialRole(rawCombined)
          : '');

    if (cargoType === 'Tutor' && level === 'Caloiro') {
      level = 'Estudante';
    }

    const displayRole = specialRole || cargoType || level;
    return { level, cargoType, specialRole, displayRole };
  }

  const clean = String(uOrRole || '').trim();
  const low = clean.toLowerCase();
  if (!clean) return { level: 'Caloiro', cargoType: 'Tutorando', specialRole: '', displayRole: 'Caloiro' };
  if (low === 'the stubiest') return { level: 'Caloiro', cargoType: 'Tutorando', specialRole: 'THE STUBIEST', displayRole: 'THE STUBIEST' };
  if (low === 'the premier' || low === 'premier' || low === 'primier') return { level: 'Caloiro', cargoType: 'Tutorando', specialRole: 'The Premier', displayRole: 'The Premier' };
  if (low === 'admin' || low === 'administrador' || low === 'admistrador') return { level: 'Divino', cargoType: 'Administrador', specialRole: '', displayRole: 'Administrador' };
  if (low === 'tutor') return { level: 'Estudante', cargoType: 'Tutor', specialRole: '', displayRole: 'Tutor' };
  if (low === 'tutorando') return { level: 'Caloiro', cargoType: 'Tutorando', specialRole: '', displayRole: 'Tutorando' };
  const lvl = normalizeAcademicLevel(clean);
  return { level: lvl, cargoType: 'Tutorando', specialRole: '', displayRole: lvl };
}

function normalizeRole(role) {
  if (role && typeof role === 'object') {
    return parseUserRoleParts(role).displayRole;
  }
  const clean = String(role || 'Caloiro').trim();
  if (!clean) return 'Caloiro';
  const low = clean.toLowerCase();
  if (low === 'the stubiest') return 'THE STUBIEST';
  if (low === 'the premier' || low === 'premier' || low === 'primier') return 'The Premier';
  if (low === 'admin' || low === 'administrador' || low === 'admistrador') return 'Administrador';
  if (low === 'tutorando') return 'Tutorando';
  if (low === 'tutor') return 'Tutor';
  if (low === 'professor') return 'Professor';
  if (low === 'doutor') return 'Doutor';
  if (low === 'mestre') return 'Mestre';
  if (low === 'veterano') return 'Veterano';
  if (low === 'estudante') return 'Estudante';
  if (low === 'caloiro') return 'Caloiro';
  return clean;
}

function getRoleGroup(uOrRole) {
  const { cargoType, specialRole } = parseUserRoleParts(uOrRole);
  if (specialRole) return 'Especial';
  if (cargoType === 'Administrador') return 'Administração';
  if (cargoType === 'Tutor' || cargoType === 'Tutorando') return cargoType;
  return 'Nível';
}

function isUserCaloiro() {
  if (!currentUser) return true;
  return parseUserRoleParts(currentUser).level === 'Caloiro';
}

function canCreateGroup() {
  return Boolean(currentUser) && !isUserCaloiro();
}


function getProfileNameByEmail(email) {
  const lower = (email || '').toLowerCase();
  const found = allProfiles.find(p => (p.email || '').toLowerCase() === lower);
  return found ? found.name : email;
}


function syncAdminStatusOption() {
  const sel = document.getElementById('prof-status');
  if (!sel) return;
  let opt = document.getElementById('prof-status-admin-watch');
  const adminAllowed = Boolean(isUserAdmin());

  if (adminAllowed) {
    if (!opt) {
      opt = document.createElement('option');
      opt.id = 'prof-status-admin-watch';
      opt.value = '🛡️ Vigiar';
      opt.textContent = '🛡️ Vigiar';
      sel.appendChild(opt);
    }
  } else {
    if (sel.value === '🛡️ Vigiar') {
      sel.value = '🟢 Disponível para estudar';
    }
    if (opt) {
      opt.remove();
    }
  }
}

function syncUserHeaderUI() {
  if (!currentUser) return;
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setText('user-name-display', currentUser.name);
  setText('user-role-display', `${currentUser.role} · ${currentUser.course || 'Ensino Superior'}`);
  setText('user-course-badge', currentUser.course || 'Ensino Superior');
  setText('welcome-heading', `Olá, ${currentUser.name}! 👋`);
  setText('stat-role', currentUser.role);
  setText('stat-coins', `🪙 ${Number(currentUser.coins ?? 50)}`);
  const navAdmin = document.getElementById('nav-admin');
  if (navAdmin) navAdmin.classList.toggle('hidden', !isUserAdmin());
  syncAdminStatusOption();
  syncCreateGroupButtonState();
  syncAddMaterialButtonState();
  syncProfileFrameSelectOptions();
  renderProfileStubxControls();
}

async function initApp() {
  try { syncUserHeaderUI(); } catch (err) { console.error(err); }
  try { loadProfileForm(); } catch (err) { console.error(err); }
  try { initAiChat(); } catch (err) { console.error(err); }
  try { switchTab('painel'); } catch (err) { console.error(err); }
  await refreshAllData();
  try { setupWordleRound(); setupPinpointRound(); setupQueensBoard(); setupTangoBoard(); } catch (err) { console.error(err); }
  try { setupRealtimeSubscriptions(); } catch (err) { console.error(err); }
}

async function refreshAllData() {
  const tasks = [
    fetchProfiles(),
    fetchMaterials(),
    fetchForum(),
    fetchGroups(),
    fetchCoinTransactions()
  ];
  if (typeof isUserAdmin === 'function' && isUserAdmin()) {
    tasks.push(fetchReports());
  }

  const results = await Promise.allSettled(tasks);
  results.forEach((res, idx) => {
    if (res.status === 'rejected') {
      console.warn(`Falha numa tarefa de refreshAllData (#${idx}):`, res.reason);
    }
  });

  try {
    if (typeof renderConversationsList === 'function') renderConversationsList();
  } catch (err) {
    console.warn('Erro ao renderizar lista de conversas:', err);
  }

  try {
    if (typeof renderActiveChat === 'function') await renderActiveChat();
  } catch (err) {
    console.warn('Erro ao renderizar chat ativo:', err);
  }
}


function renderDashboardWidgets() {
  if (!currentUser) return;
  const meLower = String(currentUser.email || '').trim().toLowerCase();
  const groupsArr = Array.isArray(allGroups) ? allGroups : [];
  const materialsArr = Array.isArray(allMaterials) ? allMaterials : [];
  const forumArr = Array.isArray(allForumPosts) ? allForumPosts : [];

  const groupsEl = document.getElementById('stat-groups');
  if (groupsEl) groupsEl.textContent = String(groupsArr.length);

  const roleEl = document.getElementById('stat-role');
  if (roleEl) {
    roleEl.textContent = typeof normalizeRole === 'function'
      ? normalizeRole(currentUser.role)
      : (currentUser.role || 'Estudante');
  }

  const myMatsEl = document.getElementById('stat-my-materials');
  if (myMatsEl) {
    const mineCount = materialsArr.filter(m => String(m.author_email || '').trim().toLowerCase() === meLower).length;
    myMatsEl.textContent = String(mineCount);
  }

  const myForumEl = document.getElementById('stat-my-forum');
  if (myForumEl) {
    const myTopicsCount = forumArr.filter(p => String(p.author_email || '').trim().toLowerCase() === meLower).length;
    myForumEl.textContent = String(myTopicsCount);
  }

  const recentMatsBox = document.getElementById('painel-recent-materials');
  if (recentMatsBox) {
    if (!materialsArr.length) {
      recentMatsBox.innerHTML = `<div class="empty-state" style="padding:14px;">Ainda não há materiais adicionados.</div>`;
    } else {
      recentMatsBox.innerHTML = materialsArr.slice(0, 3).map(m => `
        <div class="painel-mini-item">
          <div style="min-width:0;">
            <strong>${escapeHTML(m.title || 'Material')}</strong>
            <div style="font-size:11px; color:var(--muted-fg);">${escapeHTML(m.subject || 'Geral')} · ${escapeHTML(m.author || 'Estudante')}</div>
          </div>
          <span class="badge badge-sm">${escapeHTML(m.subject || 'Drive')}</span>
        </div>
      `).join('');
    }
  }

  const recentForumBox = document.getElementById('painel-recent-forum');
  if (recentForumBox) {
    if (!forumArr.length) {
      recentForumBox.innerHTML = `<div class="empty-state" style="padding:14px;">Ainda não há tópicos no fórum.</div>`;
    } else {
      recentForumBox.innerHTML = forumArr.slice(0, 3).map(p => `
        <div class="painel-mini-item">
          <div style="min-width:0;">
            <strong>${escapeHTML(p.title || 'Tópico')}</strong>
            <div style="font-size:11px; color:var(--muted-fg);">${escapeHTML(p.category || 'Geral')} · ${escapeHTML(p.author || 'Estudante')}</div>
          </div>
          <span class="badge badge-sm">👍 ${Number(p.votes ?? 0)}</span>
        </div>
      `).join('');
    }
  }
}

function switchTab(tabId) {
  document.querySelectorAll('.app-tab').forEach(el => el.classList.add('hidden'));
  const targetTab = document.getElementById(`tab-${tabId}`);
  if (targetTab) targetTab.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });

  if (tabId === 'perfil') {
    loadProfileForm();
  }
  if (tabId === 'moedas') {
    renderWalletTab();
    fetchCoinTransactions();
  }
  if (tabId === 'mensagens') {
    renderConversationsList();
    renderActiveChat();
  }
  if (tabId === 'admin' && isUserAdmin()) {
    fetchReports();
  }
  if (tabId === 'jogos') {
    try { setupWordleRound(); } catch (_) {}
    try { setupPinpointRound(); } catch (_) {}
    try { setupQueensBoard(); } catch (_) {}
    try { setupTangoBoard(); } catch (_) {}
  }
}

function toggleModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el.parentElement !== document.body) {
    document.body.appendChild(el);
  }
  el.classList.toggle('hidden');
}

var liveSyncTimer = null;

function teardownRealtime() {
  if (liveSyncTimer) {
    clearInterval(liveSyncTimer);
    liveSyncTimer = null;
  }
  if (realtimeChannel && typeof sb.removeChannel === 'function') {
    sb.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
}

// =========================================================
// REALTIME (FÓRUM, MENSAGENS PRIVADAS, GRUPOS, MEMBROS E REPORTS)
// =========================================================
function broadcastLiveEvent(eventName, payload = {}) {
  try {
    if (realtimeChannel && typeof realtimeChannel.send === 'function') {
      realtimeChannel.send({
        type: 'broadcast',
        event: eventName,
        payload
      });
    }
  } catch (_) {}
}

function setupRealtimeSubscriptions() {
  teardownRealtime();

  let profileSyncTimer = null;
  let materialSyncTimer = null;

  const scheduleProfilesSync = () => {
    if (profileSyncTimer) clearTimeout(profileSyncTimer);
    profileSyncTimer = setTimeout(async () => {
      profileSyncTimer = null;
      await fetchProfiles();
      renderConversationsList();
      if (document.getElementById('prof-banner-url')) {
        const bannerVal = currentUser?.banner_url || '';
        const bInput = document.getElementById('prof-banner-url');
        if (bInput && !bInput.value) bInput.value = bannerVal;
        applyBannerPreview(bInput?.value || bannerVal);
      }
    }, 180);
  };

  const scheduleMaterialsSync = () => {
    if (materialSyncTimer) clearTimeout(materialSyncTimer);
    materialSyncTimer = setTimeout(async () => {
      materialSyncTimer = null;
      await fetchMaterials();
    }, 180);
  };

  realtimeChannel = sb
    .channel('stub-live-channel', { config: { broadcast: { ack: false } } })
    .on('broadcast', { event: 'materials-changed' }, scheduleMaterialsSync)
    .on('broadcast', { event: 'role-changed' }, async (msg) => {
      const p = msg?.payload || {};
      if (p.userId && p.newRole) {
        const target = allProfiles.find(item => String(item.id) === String(p.userId));
        if (target) target.role = normalizeRole(p.newRole);
        if (currentUser && String(currentUser.id) === String(p.userId)) {
          currentUser.role = normalizeRole(p.newRole);
          syncUserHeaderUI();
          if (typeof syncProfileFrameSelectOptions === 'function') syncProfileFrameSelectOptions();
          if (typeof renderProfileFramesGrid === 'function') renderProfileFramesGrid();
          if (typeof updateProfilePreview === 'function') updateProfilePreview();
        }
        renderUsers();
      }
      scheduleProfilesSync();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, scheduleProfilesSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'materials' }, scheduleMaterialsSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'forum_posts' }, () => {
      fetchForum();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'forum_replies' }, () => {
      fetchForum();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'private_messages' }, (payload) => {
      const me = (currentUser?.email || '').toLowerCase();
      const row = payload.new || payload.old || {};
      const sender = (row.sender_email || '').toLowerCase();
      const recipient = (row.recipient_email || '').toLowerCase();
      if (sender === me || recipient === me || isUserAdmin()) {
        if (chatMode === 'dms') {
          renderConversationsList();
          renderActiveChat();
        }
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_groups' }, async () => {
      await fetchGroups();
      if (chatMode === 'groups') {
        renderConversationsList();
        renderActiveChat();
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'group_members' }, async () => {
      await fetchGroups();
      if (chatMode === 'groups') {
        renderConversationsList();
        renderActiveChat();
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'group_messages' }, (payload) => {
      const row = payload.new || payload.old || {};
      if (chatMode === 'groups' && Number(row.group_id) === Number(activeGroupId)) {
        renderActiveChat();
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
      if (isUserAdmin()) {
        fetchReports();
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'coin_transactions' }, () => {
      fetchCoinTransactions();
    })
    .subscribe();

  liveSyncTimer = setInterval(async () => {
    if (!currentUser || document.hidden) return;
    try {
      await Promise.all([fetchMaterials(), fetchProfiles()]);
    } catch (_) {}
  }, 20000);
}

// =========================================================
// O MEU PERFIL & CARTÕES DE MEMBROS
// =========================================================


var allCoinTransactions = [];

// Ordem da comunidade: do mais alto/destacado para o mais inicial
var ROLE_COMMUNITY_ORDER = [
  'THE STUBIEST',
  'The Premier',
  'Tutor',
  'Tutorando',
  'Professor',
  'Doutor',
  'Mestre',
  'Veterano',
  'Estudante',
  'Caloiro',
  'Administrador'
];

var ROLE_HIERARCHY_ORDER = [
  'Caloiro',
  'Estudante',
  'Veterano',
  'Mestre',
  'Doutor',
  'Professor',
  'Divino',
  'Tutorando',
  'Tutor',
  'Administrador',
  'The Premier',
  'THE STUBIEST'
];

var ROLE_FRAME_CATALOG = [
  { key: 'caloiro', label: 'Borda Caloiro', roleName: 'Caloiro', cssClass: 'frame-caloiro', isShop: false },
  { key: 'estudante', label: 'Borda Estudante', roleName: 'Estudante', cssClass: 'frame-estudante', isShop: false },
  { key: 'veterano', label: 'Borda Veterano', roleName: 'Veterano', cssClass: 'frame-veterano', isShop: false },
  { key: 'mestre', label: 'Borda Mestre', roleName: 'Mestre', cssClass: 'frame-mestre', isShop: false },
  { key: 'doutor', label: 'Borda Doutor', roleName: 'Doutor', cssClass: 'frame-doutor', isShop: false },
  { key: 'professor', label: 'Borda Professor', roleName: 'Professor', cssClass: 'frame-doutor', isShop: false },
  { key: 'tutorando', label: 'Borda Tutorando', roleName: 'Tutorando', cssClass: 'frame-tutor', isShop: false },
  { key: 'tutor', label: 'Borda Tutor', roleName: 'Tutor', cssClass: 'frame-tutor', isShop: false },
  { key: 'administrador', label: 'Borda Administrador', roleName: 'Administrador', cssClass: 'frame-administrador', isShop: false },
  { key: 'premier', label: 'Borda The Premier', roleName: 'The Premier', cssClass: 'frame-stubiest', isShop: false },
  { key: 'stubiest', label: 'Borda THE STUBIEST', roleName: 'THE STUBIEST', cssClass: 'frame-stubiest', isShop: false }
];

var SHOP_AVATAR_FRAMES = [
  {
    key: 'sakura',
    name: 'Sakura Académico',
    price: 35,
    cssClass: 'frame-sakura',
    desc: 'Rosa pastel e coral suave para sessões de estudo.'
  },
  {
    key: 'nebula',
    name: 'Nebula Neon',
    price: 75,
    cssClass: 'frame-nebula',
    desc: 'Anel luminoso ciano, roxo e magenta.'
  },
  {
    key: 'cyber',
    name: 'Cyber Pulse',
    price: 110,
    cssClass: 'frame-cyber',
    desc: 'Contraste vibrante ciano, neon e verde-esmeralda.'
  },
  {
    key: 'royal',
    name: 'Ouro Real',
    price: 150,
    cssClass: 'frame-royal',
    desc: 'Brilho dourado intenso de edição especial.'
  },
  {
    key: 'gorro',
    name: 'Gorro Festivo',
    price: 90,
    cssClass: 'frame-gorro',
    desc: 'Borda listrada vermelho e branco com gorro no topo do avatar.'
  },
  {
    key: 'fogos',
    name: 'Fogo de Artifício',
    price: 130,
    cssClass: 'frame-fogos',
    desc: 'Anel multicolorido com faíscas e fogo de artifício animados.'
  }
];

var STUB_X_PARTNERSHIPS = [
  {
    key: 'overworld',
    name: 'Overworld',
    themeKey: 'stub-overworld',
    frameKey: 'mc-overworld',
    cssClass: 'frame-mc-overworld',
    shape: 'square',
    icon: '🟫⛏️',
    particles: ['🟫', '⛏️', '💎'],
    price: 500,
    gradient: 'linear-gradient(125deg, #7c4a27, #22c55e, #06b6d4)',
    desc: 'stub. × Overworld · Borda quadrada + tema global (terra e picareta de diamante).'
  },
  {
    key: 'nether',
    name: 'Nether',
    themeKey: 'stub-nether',
    frameKey: 'mc-nether',
    cssClass: 'frame-mc-nether',
    shape: 'square',
    icon: '🧱💀',
    particles: ['🧱', '💀', '🔥'],
    price: 650,
    gradient: 'linear-gradient(125deg, #7f1d1d, #dc2626, #f97316)',
    desc: 'stub. × Nether · Borda quadrada + tema global (netherrack e Wither boss).'
  },
  {
    key: 'end',
    name: 'End',
    themeKey: 'stub-end',
    frameKey: 'mc-end',
    cssClass: 'frame-mc-end',
    shape: 'square',
    icon: '🟨🐉',
    particles: ['🟨', '🐉', '🔮'],
    price: 800,
    gradient: 'linear-gradient(125deg, #e7dfb0, #7e22ce, #1e1b4b)',
    desc: 'stub. × End · Borda quadrada + tema global (pedra do fim e dragão do End).'
  },
  {
    key: 'melodie',
    name: 'Melodie',
    themeKey: 'stub-melodie',
    frameKey: 'bs-melodie',
    cssClass: 'frame-bs-melodie',
    shape: 'diamond',
    icon: '🎵🎤',
    particles: ['🎵', '🎤', '✨'],
    price: 650,
    gradient: 'linear-gradient(125deg, #f472b6, #ec4899, #8b5cf6)',
    desc: 'stub. × Melodie · Borda em losango + tema global (nota musical e microfone).'
  },
  {
    key: 'spike',
    name: 'Spike',
    themeKey: 'stub-spike',
    frameKey: 'bs-spike',
    cssClass: 'frame-bs-spike',
    shape: 'diamond',
    icon: '🌵🗡️',
    particles: ['🌵', '🗡️', '🌸'],
    price: 650,
    gradient: 'linear-gradient(125deg, #4ade80, #16a34a, #facc15)',
    desc: 'stub. × Spike · Borda em losango + tema global (cacto e espinho).'
  },
  {
    key: 'ruby',
    name: 'Ruby',
    themeKey: 'stub-ruby',
    frameKey: 'bs-ruby',
    cssClass: 'frame-bs-ruby',
    shape: 'diamond',
    icon: '♠️♥️♦️♣️',
    particles: ['♠️', '♥️', '♦️', '♣️'],
    price: 750,
    gradient: 'linear-gradient(125deg, #e11d48, #be123c, #4c0519)',
    desc: 'stub. × Ruby · Borda em losango + tema global (copas, paus, espadas e ouros).'
  },
  {
    key: 'rey',
    name: 'Rey',
    themeKey: 'stub-rey',
    frameKey: 'bs-rey',
    cssClass: 'frame-bs-rey',
    shape: 'diamond',
    icon: '♞♚♛',
    particles: ['♞', '♚', '♛'],
    price: 850,
    gradient: 'linear-gradient(125deg, #fde047, #d97706, #581c87)',
    desc: 'stub. × Rey · Borda em losango + tema global (cavalo, rei e rainha de xadrez).'
  },
  {
    key: 'colete',
    name: 'Colete',
    themeKey: 'stub-colete',
    frameKey: 'bs-colete',
    cssClass: 'frame-bs-colete',
    shape: 'diamond',
    icon: '📓💘',
    particles: ['📓', '💘', '💖'],
    price: 750,
    gradient: 'linear-gradient(125deg, #f9a8d4, #db2777, #581c87)',
    desc: 'stub. × Colete · Borda em losango + tema global (diário e coração com seta).'
  },
  {
    key: 'corvo',
    name: 'Corvo',
    themeKey: 'stub-corvo',
    frameKey: 'bs-corvo',
    cssClass: 'frame-bs-corvo',
    shape: 'diamond',
    icon: '🐦‍⬛🗡️',
    particles: ['🐦‍⬛', '🗡️', '🖤'],
    price: 850,
    gradient: 'linear-gradient(125deg, #334155, #090d16, #22c55e)',
    desc: 'stub. × Corvo · Borda em losango + tema global (corvo e adaga).'
  }
];
function buildStubxOrbitSpans(px) {
  const rawList = Array.isArray(px.particles) && px.particles.length
    ? px.particles
    : Array.from(px.icon.matchAll(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu)).map(m => m[0]);
  const list = rawList.length ? rawList : [px.icon];
  const count = list.length;
  let spans = '';
  for (let i = 0; i < count; i++) {
    const sym = list[i];
    const angle = (360 / count) * i;
    spans += `<span class="stubx-orbit-emote" style="--orbit-angle:${angle}deg;">${sym}</span>`;
  }
  return spans;
}

function getStubxOrbitEmotesHTML(pxOrFrameKey) {
  const key = String(pxOrFrameKey || '').toLowerCase().replace(/^frame-/, '');
  const px = STUB_X_PARTNERSHIPS.find(
    item => item.key === key || item.frameKey.toLowerCase() === key || item.themeKey.toLowerCase() === key
  );
  if (!px) return '';
  return `<span class="stubx-orbit-ring" data-frame-cls="${px.cssClass}" aria-hidden="true">${buildStubxOrbitSpans(px)}</span>`;
}

function decorateAvatarFramesWithEmotes(root = document) {
  if (!root || !root.querySelectorAll) return;
  const circles = root.querySelectorAll('.avatar-circle');
  circles.forEach(circle => {
    const clsList = Array.from(circle.classList);
    const frameCls = clsList.find(c => c.startsWith('frame-mc-') || c.startsWith('frame-bs-'));
    const parent = circle.parentElement;
    if (!frameCls || !parent) {
      if (parent && parent.classList.contains('stubx-frame-host')) {
        const existingRing = parent.querySelector(':scope > .stubx-orbit-ring');
        if (existingRing) existingRing.remove();
      }
      return;
    }
    const px = STUB_X_PARTNERSHIPS.find(item => item.cssClass === frameCls);
    if (!px) return;
    parent.classList.add('stubx-frame-host');
    let ring = parent.querySelector(':scope > .stubx-orbit-ring');
    if (ring && ring.dataset.frameCls === frameCls) return;
    if (ring) ring.remove();

    ring = document.createElement('span');
    ring.className = 'stubx-orbit-ring';
    ring.dataset.frameCls = frameCls;
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = buildStubxOrbitSpans(px);
    if (!parent.style.position) parent.style.position = 'relative';
    parent.appendChild(ring);
  });
}


var MINECRAFT_FRAME_KEYS = ['mc-overworld', 'mc-nether', 'mc-end'];
var BRAWL_FRAME_KEYS = ['bs-melodie', 'bs-spike', 'bs-ruby', 'bs-rey', 'bs-colete', 'bs-corvo'];


var CREATOR_TAG_STYLES = [
  { key: 'overworld', label: 'Overworld', cssClass: 'badge-creator-overworld', icon: '⛏️' },
  { key: 'nether', label: 'Nether', cssClass: 'badge-creator-nether', icon: '💀' },
  { key: 'end', label: 'End', cssClass: 'badge-creator-end', icon: '🐉' }
];

function getUserCollectionStats(u = currentUser) {
  const unlocked = new Set(getUnlockedFramesList(u));
  const mcOwned = MINECRAFT_FRAME_KEYS.filter(k => unlocked.has(k));
  const bsOwned = BRAWL_FRAME_KEYS.filter(k => unlocked.has(k));
  return {
    unlocked,
    mcOwned,
    bsOwned,
    hasBrawlTitle: bsOwned.length >= 1,
    hasCreatorTitle: mcOwned.length >= 1,
    canCustomizeCreatorVariant: mcOwned.length >= 3
  };
}

function resolveCreatorVariantForUser(u = currentUser) {
  const stats = getUserCollectionStats(u);
  const chosenFrame = String(u?.avatar_frame || 'auto').toLowerCase().replace(/^frame-/, '');
  const savedVar = String(u?.creator_tag_variant || 'auto').toLowerCase();

  if (stats.canCustomizeCreatorVariant && ['overworld', 'nether', 'end'].includes(savedVar)) {
    return savedVar;
  }
  if (chosenFrame.startsWith('mc-')) {
    const v = chosenFrame.slice(3);
    if (['overworld', 'nether', 'end'].includes(v)) return v;
  }
  if (stats.mcOwned.length > 0) {
    const lastOwned = stats.mcOwned[stats.mcOwned.length - 1];
    return lastOwned.slice(3);
  }
  return 'overworld';
}

function getCreatorBadgeClass(u = currentUser) {
  const variant = resolveCreatorVariantForUser(u);
  return `badge-creator-${variant}`;
}

function getAvailableTitleOptionsForUser(u = currentUser) {
  const stats = getUserCollectionStats(u);
  const parts = parseUserRoleParts(u || {});
  const opts = [
    {
      key: 'auto',
      label: 'Automática (Cargo)',
      previewText: parts.displayRole || 'Caloiro',
      badgeClass: getRoleBadgeClass(parts.displayRole || 'Caloiro'),
      desc: 'Mostra automaticamente o teu cargo/nível atual.'
    },
    {
      key: 'none',
      label: 'Nenhuma tag',
      previewText: 'Sem tag',
      badgeClass: 'badge-none-preview',
      desc: 'Oculta a tag de título junto ao teu nome.'
    }
  ];

  if (parts.specialRole) {
    opts.push({
      key: `special:${parts.specialRole}`,
      label: parts.specialRole,
      previewText: parts.specialRole,
      badgeClass: parts.specialRole === 'The Premier' ? 'badge-premier' : 'badge-stubiest',
      desc: 'Título especial atribuído pela administração.'
    });
  }

  if (stats.hasBrawlTitle) {
    opts.push({
      key: 'THE KING',
      label: 'THE KING',
      previewText: '👑 THE KING',
      badgeClass: 'badge-the-king',
      desc: 'Exclusivo de colecionador Brawl Stars.'
    });
    opts.push({
      key: 'THE QUEEN',
      label: 'THE QUEEN',
      previewText: '💎 THE QUEEN',
      badgeClass: 'badge-the-queen',
      desc: 'Exclusivo rosa cristal de colecionador Brawl Stars.'
    });
  }

  if (stats.hasCreatorTitle) {
    opts.push({
      key: 'The Creator',
      label: 'The Creator',
      previewText: '⛏️ The Creator',
      badgeClass: getCreatorBadgeClass(u),
      desc: stats.canCustomizeCreatorVariant
        ? 'Desbloqueado! Com 3+ bordas Minecraft podes escolher o estilo abaixo.'
        : 'Acompanha a cor da tua borda Minecraft (3+ bordas desbloqueiam escolha livre).'
    });
  }

  return opts;
}

function resolveUserPrimaryTitleBadge(u) {
  const rawChoice = String(u?.active_title || 'auto').trim();
  const stats = getUserCollectionStats(u);

  if (rawChoice === 'none') {
    return { mode: 'none', text: '', cssClass: '' };
  }
  if (rawChoice === 'THE KING' && stats.hasBrawlTitle) {
    return { mode: 'custom', text: '👑 THE KING', cssClass: 'badge-the-king' };
  }
  if (rawChoice === 'THE QUEEN' && stats.hasBrawlTitle) {
    return { mode: 'custom', text: '💎 THE QUEEN', cssClass: 'badge-the-queen' };
  }
  if (rawChoice === 'The Creator' && stats.hasCreatorTitle) {
    return { mode: 'custom', text: '⛏️ The Creator', cssClass: getCreatorBadgeClass(u) };
  }
  return { mode: 'auto', text: '', cssClass: '' };
}

function getRoleRank(role) {
  const norm = typeof normalizeRole === 'function'
    ? normalizeRole(role)
    : String(role || 'Caloiro').trim();
  const hierarchy = Array.isArray(typeof ROLE_HIERARCHY_ORDER !== 'undefined' ? ROLE_HIERARCHY_ORDER : null)
    ? ROLE_HIERARCHY_ORDER
    : ['Caloiro', 'Estudante', 'Veterano', 'Mestre', 'Doutor', 'Professor', 'Divino', 'Tutorando', 'Tutor', 'Administrador', 'The Premier', 'THE STUBIEST'];
  const idx = hierarchy.indexOf(norm);
  return idx === -1 ? 0 : idx;
}

function getUnlockedFramesList(userObj = currentUser) {
  const raw = userObj?.unlocked_frames;
  if (Array.isArray(raw)) return raw.map(x => String(x).toLowerCase());
  return [];
}

// Apenas bordas de cargos ANTERIORES ao cargo atual do utilizador + bordas compradas na loja
function getAllowedFrameOptionsForUser(userObj = currentUser) {
  const currentRank = getRoleRank(userObj?.role || 'Caloiro');
  const unlocked = new Set(getUnlockedFramesList(userObj));
  const options = [{ value: 'auto', label: '✨ Automática (conforme o teu cargo)' }];

  for (const rf of ROLE_FRAME_CATALOG) {
    const frameRank = getRoleRank(rf.roleName);
    if (frameRank < currentRank) {
      options.push({ value: rf.key, label: `${rf.label} (Cargo anterior)` });
    }
  }

  for (const sf of SHOP_AVATAR_FRAMES) {
    if (unlocked.has(sf.key.toLowerCase())) {
      options.push({ value: sf.key, label: `🪙 ${sf.name} (Desbloqueada)` });
    }
  }

  const stubxList = Array.isArray(typeof STUB_X_PARTNERSHIPS !== 'undefined' ? STUB_X_PARTNERSHIPS : null)
    ? STUB_X_PARTNERSHIPS
    : [];
  for (const px of stubxList) {
    const fKey = String(px.frameKey || '').toLowerCase();
    if (!fKey) continue;
    if (unlocked.has(fKey) || unlocked.has(String(px.key || '').toLowerCase()) || isThemeUnlocked(px.themeKey, userObj)) {
      options.push({ value: fKey, label: `🌐 Borda stub. × ${px.name} (Desbloqueada)` });
    }
  }

  return options;
}

function syncProfileFrameSelectOptions(preferredValue = null) {
  const sel = document.getElementById('prof-avatar-frame');
  if (!sel || !currentUser) return;

  const allowed = getAllowedFrameOptionsForUser(currentUser);
  const allowedSet = new Set(allowed.map(o => o.value));
  const desired = preferredValue ?? currentUser.avatar_frame ?? 'auto';
  const finalValue = allowedSet.has(desired) ? desired : 'auto';

  sel.innerHTML = allowed
    .map(opt => `<option value="${escapeHTML(opt.value)}" ${opt.value === finalValue ? 'selected' : ''}>${escapeHTML(opt.label)}</option>`)
    .join('');
}

function getAvatarFrameClass(u) {
  const chosen = String(u.avatar_frame || 'auto').trim().toLowerCase().replace(/^frame-/, '');
  const stubxFrameMatch = STUB_X_PARTNERSHIPS.find(px => px.frameKey === chosen || px.key === chosen);
  if (stubxFrameMatch) return stubxFrameMatch.cssClass;
  const shopMatch = SHOP_AVATAR_FRAMES.find(sf => sf.key === chosen);
  if (shopMatch) return shopMatch.cssClass;

  const roleFrameMatch = ROLE_FRAME_CATALOG.find(rf => rf.key === chosen);
  if (roleFrameMatch) return roleFrameMatch.cssClass;

  const roleKey = normalizeRole(u.role || 'Caloiro').toLowerCase().replace(/\s+/g, '');
  const mapRoleToFrame = {
    caloiro: 'frame-caloiro',
    estudante: 'frame-estudante',
    veterano: 'frame-veterano',
    tutor: 'frame-tutor',
    mestre: 'frame-mestre',
    doutor: 'frame-doutor',
    thestubiest: 'frame-stubiest',
    administrador: 'frame-administrador'
  };
  return mapRoleToFrame[roleKey] || 'frame-caloiro';
}

async function recordCoinTransaction({ sender_email, recipient_email, amount, tx_type, description }) {
  const numericAmount = Number(amount || 0);
  if (!numericAmount) return { error: null };
  const { data, error } = await sb.from('coin_transactions').insert({
    sender_email: sender_email ? String(sender_email).trim().toLowerCase() : null,
    recipient_email: recipient_email ? String(recipient_email).trim().toLowerCase() : null,
    amount: numericAmount,
    tx_type: tx_type || 'transfer',
    description: description || ''
  }).select();
  if (error) {
    console.warn('Erro ao registar transação de StubCoins:', error.message);
  }
  return { data, error };
}

async function fetchCoinTransactions() {
  if (!currentUser) return;
  const { data, error } = await sb
    .from('coin_transactions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (!error && Array.isArray(data)) {
    allCoinTransactions = data;
  } else if (error) {
    console.warn('Erro ao carregar transações:', error.message);
  }
  renderCoinTransactions();
}

function renderWalletTab() {
  if (!currentUser) return;
  const myCoins = Number(currentUser.coins ?? 50);
  const balEl = document.getElementById('wallet-balance-display');
  if (balEl) balEl.textContent = `🪙 ${myCoins}`;
  const statEl = document.getElementById('stat-coins');
  if (statEl) statEl.textContent = `🪙 ${myCoins}`;

  // Populate recipient select
  const sel = document.getElementById('transfer-recipient');
  if (sel) {
    const prevVal = sel.value;
    const others = allProfiles.filter(u => !u.banned && (u.email || '').toLowerCase() !== currentUser.email.toLowerCase());
    if (others.length === 0) {
      sel.innerHTML = `<option value="">Sem outros membros disponíveis</option>`;
    } else {
      sel.innerHTML = others
        .map(u => {
          const em = (u.email || '').toLowerCase();
          return `<option value="${escapeHTML(em)}" ${em === prevVal ? 'selected' : ''}>${escapeHTML(u.name)} (${escapeHTML(em)})</option>`;
        })
        .join('');
    }
  }

  renderGlobalStubxShop();
  renderCoinShopFrames();
  renderCoinShopThemes();
  renderProfileThemeCards();
  renderCoinTransactions();
}

function renderCoinShopFrames() {
  const box = document.getElementById('coin-shop-frames-list');
  if (!box || !currentUser) return;

  const unlocked = new Set(getUnlockedFramesList(currentUser));
  const myCoins = Number(currentUser.coins ?? 50);

  box.innerHTML = SHOP_AVATAR_FRAMES.map(sf => {
    const isOwned = unlocked.has(sf.key);
    const isEquipped = (currentUser.avatar_frame || 'auto') === sf.key;
    const canAfford = myCoins >= sf.price;

    return `
      <div class="shop-frame-item">
        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
          <div class="avatar-circle ${sf.cssClass}" style="width:42px; height:42px;">
            <div class="avatar-inner" style="font-size:13px;">${escapeHTML(getInitials(currentUser.name))}</div>
          </div>
          <div style="min-width:0;">
            <strong style="font-size:13px; display:block;">${escapeHTML(sf.name)}</strong>
            <span style="font-size:11px; color:var(--muted-fg); display:block;">${escapeHTML(sf.desc)}</span>
          </div>
        </div>
        <div>
          ${isEquipped
            ? `<span class="badge badge-sm" style="margin:0;">Equipada</span>`
            : isOwned
              ? `<button type="button" onclick="equipShopFrame('${sf.key}')" class="btn btn-outline btn-xs">Equipar</button>`
              : `<button type="button" onclick="buyShopFrame('${sf.key}', ${sf.price})" class="btn btn-primary btn-xs" ${!canAfford ? 'disabled style="opacity:0.5;"' : ''}>🪙 ${sf.price}</button>`}
        </div>
      </div>
    `;
  }).join('');
}

function renderGlobalStubxShop() {
  const box = document.getElementById('global-stubx-shop-list');
  if (!box || !currentUser) return;

  const unlockedFrames = new Set(getUnlockedFramesList(currentUser));
  const unlockedThemes = new Set(getUnlockedThemesList(currentUser));
  const myCoins = Number(currentUser.coins ?? 50);
  const activeFrame = String(currentUser.avatar_frame || 'auto').toLowerCase();
  const activeTheme = String(currentUser.cosmetic_theme || 'default').toLowerCase();

  box.innerHTML = STUB_X_PARTNERSHIPS.map(px => {
    const owned = unlockedFrames.has(px.frameKey.toLowerCase()) || unlockedThemes.has(px.themeKey.toLowerCase());
    const frameEquipped = activeFrame === px.frameKey.toLowerCase();
    const themeEquipped = activeTheme === px.themeKey.toLowerCase();
    const bothEquipped = frameEquipped && themeEquipped;
    const canAfford = myCoins >= px.price;

    return `
      <div class="shop-theme-item" style="flex-direction:column; align-items:stretch; gap:10px;">
        <div style="display:flex; align-items:center; gap:12px;">
          <div class="stubx-avatar-wrap">
            ${getStubxOrbitEmotesHTML(px)}
            <div class="avatar-circle ${px.cssClass}" style="width:46px; height:46px; flex-shrink:0;">
              <div class="avatar-inner" style="font-size:13px;">${escapeHTML(getInitials(currentUser.name))}</div>
            </div>
          </div>
          <div style="flex:1; min-width:0;">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <strong style="font-size:13px;">stub. × ${escapeHTML(px.name)}</strong>
              <span class="badge badge-sm" style="margin:0;">${px.icon}</span>
            </div>
            <span style="font-size:11px; color:var(--muted-fg); display:block;">${escapeHTML(px.desc)}</span>
          </div>
        </div>
        <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
          ${!owned
            ? `<button type="button" onclick="buyStubxPartnership('${px.key}', ${px.price})" class="btn btn-primary btn-xs" ${!canAfford ? 'disabled style="opacity:0.5;"' : ''}>Comprar tudo · 🪙 ${px.price}</button>`
            : `
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" onclick="equipStubxBoth('${px.key}')" class="btn ${bothEquipped ? 'btn-primary' : 'btn-outline'} btn-xs">${bothEquipped ? '✓ Tudo ativo' : 'Aplicar tudo'}</button>
                <button type="button" onclick="equipStubxThemeOnly('${px.key}')" class="btn ${themeEquipped ? 'btn-primary' : 'btn-outline'} btn-xs">${themeEquipped ? '✓ Tema ativo' : 'Só tema'}</button>
                <button type="button" onclick="equipStubxFrameOnly('${px.key}')" class="btn ${frameEquipped ? 'btn-primary' : 'btn-outline'} btn-xs">${frameEquipped ? '✓ Borda ativa' : 'Só borda'}</button>
              </div>
            `}
        </div>
      </div>
    `;
  }).join('');
}

function renderProfileStubxControls() {
  const box = document.getElementById('profile-stubx-controls');
  if (!box || !currentUser) return;

  const activeTheme = (document.getElementById('prof-cosmetic')?.value || currentUser.cosmetic_theme || 'default').toLowerCase();
  const activeFrame = (currentUser.avatar_frame || 'auto').toLowerCase();

  const unlockedFramesSet = new Set(getUnlockedFramesList(currentUser).map(f => f.toLowerCase()));
  for (const px of STUB_X_PARTNERSHIPS) {
    if (unlockedFramesSet.has(px.frameKey.toLowerCase()) || isThemeUnlocked(px.themeKey, currentUser)) {
      unlockedFramesSet.add(px.frameKey.toLowerCase());
    }
  }

  const allThemes = [
    ...COSMETIC_THEMES_CATALOG,
    ...STUB_X_PARTNERSHIPS.map(px => ({
      key: px.themeKey,
      name: `stub. × ${px.name}`,
      icon: px.icon,
      price: px.price
    }))
  ];

  const allFrames = [
    { key: 'auto', name: 'Automática (Patente)', cssClass: '' },
    ...SHOP_AVATAR_FRAMES.map(sf => ({ key: sf.key, name: sf.name, cssClass: sf.cssClass })),
    ...STUB_X_PARTNERSHIPS.map(px => ({ key: px.frameKey, name: `stub. × ${px.name}`, cssClass: px.cssClass }))
  ];

  const themeOptions = allThemes.map(t => {
    const unlocked = isThemeUnlocked(t.key, currentUser);
    const sel = activeTheme === t.key.toLowerCase() ? 'selected' : '';
    return `<option value="${escapeHTML(t.key)}" ${sel} ${!unlocked ? 'disabled' : ''}>${escapeHTML(t.name)} ${!unlocked ? '(Bloqueado)' : ''}</option>`;
  }).join('');

  const frameOptions = allFrames.map(f => {
    const unlocked = f.key === 'auto' || unlockedFramesSet.has(f.key.toLowerCase());
    const sel = activeFrame === f.key.toLowerCase() ? 'selected' : '';
    return `<option value="${escapeHTML(f.key)}" ${sel} ${!unlocked ? 'disabled' : ''}>${escapeHTML(f.name)} ${!unlocked ? '(Bloqueado)' : ''}</option>`;
  }).join('');

  box.innerHTML = `
    <div class="grid-2" style="gap:12px;">
      <div class="form-group" style="margin-bottom:0;">
        <label class="label" for="prof-stubx-theme-select">Tema Global / Sobreposição</label>
        <select id="prof-stubx-theme-select" class="input" onchange="previewProfileStubxTheme(this.value)">
          ${themeOptions}
        </select>
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label class="label" for="prof-stubx-frame-select">Borda do Avatar (Losango / Quadrada / Patente)</label>
        <select id="prof-stubx-frame-select" class="input" onchange="previewProfileStubxFrame(this.value)">
          ${frameOptions}
        </select>
      </div>
    </div>
    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
      <button type="button" onclick="resetProfileStubxLook()" class="btn btn-outline btn-xs">Repor Padrão &amp; Patente</button>
    </div>
  `;
}

function previewProfileStubxTheme(themeKey) {
  if (!currentUser) return;
  const hiddenInput = document.getElementById('prof-cosmetic');
  if (hiddenInput) hiddenInput.value = themeKey;
  applyCosmeticTheme(themeKey);
  if (typeof renderProfileLivePreview === 'function') renderProfileLivePreview();
}

async function previewProfileStubxFrame(frameKey) {
  if (!currentUser) return;
  const { error } = await sb
    .from('profiles')
    .update({ avatar_frame: frameKey })
    .eq('id', currentUser.id);
  if (!error) {
    currentUser.avatar_frame = frameKey;
    await fetchProfiles();
    syncUserHeaderUI();
  }
}

async function resetProfileStubxLook() {
  if (!currentUser) return;
  const hiddenInput = document.getElementById('prof-cosmetic');
  if (hiddenInput) hiddenInput.value = 'default';
  applyCosmeticTheme('default');
  await previewProfileStubxFrame('auto');
  renderProfileStubxControls();
}



async function buyStubxPartnership(pxKey, price) {
  if (!currentUser) return;
  const px = STUB_X_PARTNERSHIPS.find(item => item.key === pxKey);
  if (!px) return;

  const myCoins = Number(currentUser.coins ?? 50);
  if (myCoins < price) {
    alert(`Precisas de ${price} StubCoins para desbloquear stub. × ${px.name} (tens ${myCoins} 🪙).`);
    return;
  }

  const nextCoins = myCoins - price;
  const nextFrames = Array.from(new Set([...getUnlockedFramesList(currentUser), px.frameKey]));
  const nextThemes = Array.from(new Set([...getUnlockedThemesList(currentUser), px.themeKey]));

  const { error } = await sb
    .from('profiles')
    .update({
      coins: nextCoins,
      unlocked_frames: nextFrames,
      unlocked_themes: nextThemes,
      avatar_frame: px.frameKey,
      cosmetic_theme: px.themeKey
    })
    .eq('id', currentUser.id);

  if (error) {
    alert('Erro ao comprar parceria: ' + error.message);
    return;
  }

  currentUser.coins = nextCoins;
  currentUser.unlocked_frames = nextFrames;
  currentUser.unlocked_themes = nextThemes;
  currentUser.avatar_frame = px.frameKey;
  currentUser.cosmetic_theme = px.themeKey;

  const hiddenInput = document.getElementById('prof-cosmetic');
  if (hiddenInput) hiddenInput.value = px.themeKey;
  applyCosmeticTheme(px.themeKey);

  await recordCoinTransaction({
    sender_email: currentUser.email,
    recipient_email: 'loja-stub',
    amount: -price,
    tx_type: 'shop_stubx',
    description: `Compra stub. × ${px.name} (Tema + Borda)`
  });

  await fetchProfiles();
  await fetchCoinTransactions();
  syncUserHeaderUI();
  renderWalletTab();
}

async function equipStubxBoth(pxKey) {
  const px = STUB_X_PARTNERSHIPS.find(item => item.key === pxKey);
  if (!px || !currentUser) return;
  const { error } = await sb
    .from('profiles')
    .update({ avatar_frame: px.frameKey, cosmetic_theme: px.themeKey })
    .eq('id', currentUser.id);
  if (error) { alert('Erro ao aplicar: ' + error.message); return; }
  currentUser.avatar_frame = px.frameKey;
  currentUser.cosmetic_theme = px.themeKey;
  const hiddenTheme = document.getElementById('prof-cosmetic');
  if (hiddenTheme) hiddenTheme.value = px.themeKey;
  const hiddenFrame = document.getElementById('prof-avatar-frame');
  if (hiddenFrame) hiddenFrame.value = px.frameKey;
  applyCosmeticTheme(px.themeKey);
  await fetchProfiles();
  syncUserHeaderUI();
  renderWalletTab();
  renderProfileThemeCards();
  renderProfileFramesGrid();
  updateProfilePreview();
}

async function equipStubxThemeOnly(pxKey) {
  const px = STUB_X_PARTNERSHIPS.find(item => item.key === pxKey);
  if (!px || !currentUser) return;
  const { error } = await sb
    .from('profiles')
    .update({ cosmetic_theme: px.themeKey })
    .eq('id', currentUser.id);
  if (error) { alert('Erro ao aplicar tema: ' + error.message); return; }
  currentUser.cosmetic_theme = px.themeKey;
  const hiddenTheme = document.getElementById('prof-cosmetic');
  if (hiddenTheme) hiddenTheme.value = px.themeKey;
  applyCosmeticTheme(px.themeKey);
  await fetchProfiles();
  syncUserHeaderUI();
  renderWalletTab();
  renderProfileThemeCards();
  updateProfilePreview();
}

async function equipStubxFrameOnly(pxKey) {
  const px = STUB_X_PARTNERSHIPS.find(item => item.key === pxKey);
  if (!px || !currentUser) return;
  const { error } = await sb
    .from('profiles')
    .update({ avatar_frame: px.frameKey })
    .eq('id', currentUser.id);
  if (error) { alert('Erro ao aplicar borda: ' + error.message); return; }
  currentUser.avatar_frame = px.frameKey;
  const hiddenFrame = document.getElementById('prof-avatar-frame');
  if (hiddenFrame) hiddenFrame.value = px.frameKey;
  await fetchProfiles();
  syncUserHeaderUI();
  renderWalletTab();
  renderProfileFramesGrid();
  updateProfilePreview();
}



function renderCoinShopThemes() {
  const box = document.getElementById('coin-shop-themes-list');
  if (!box || !currentUser) return;

  const unlocked = new Set(getUnlockedThemesList(currentUser));
  for (const px of STUB_X_PARTNERSHIPS) {
    if (isThemeUnlocked(px.themeKey, currentUser)) unlocked.add(px.themeKey);
  }
  const myCoins = Number(currentUser.coins ?? 50);
  const activeTheme = currentUser.cosmetic_theme || 'default';

  box.innerHTML = [
    ...COSMETIC_THEMES_CATALOG.filter(t => t.price > 0),
    ...STUB_X_PARTNERSHIPS.map(px => ({
      key: px.themeKey,
      name: `stub. × ${px.name}`,
      icon: px.icon,
      price: px.price,
      desc: px.desc,
      previewGradient: px.gradient,
      particles: []
    }))
  ].map(theme => {
    const isOwned = unlocked.has(theme.key);
    const isEquipped = activeTheme === theme.key;
    const canAfford = myCoins >= theme.price;

    return `
      <div class="shop-theme-item">
        <div class="shop-theme-swatch" style="background:${theme.previewGradient};">${theme.icon}</div>
        <div style="flex:1; min-width:0;">
          <strong style="font-size:13px; display:block;">${escapeHTML(theme.name)}</strong>
          <span style="font-size:11px; color:var(--muted-fg); display:block;">${escapeHTML(theme.desc)}</span>
        </div>
        <div>
          ${isEquipped
            ? `<span class="badge badge-sm" style="margin:0;">Ativo</span>`
            : isOwned
              ? `<button type="button" onclick="equipCosmeticTheme('${theme.key}')" class="btn btn-outline btn-xs">Aplicar</button>`
              : `<button type="button" onclick="buyCosmeticTheme('${theme.key}', ${theme.price})" class="btn btn-primary btn-xs" ${!canAfford ? 'disabled style="opacity:0.5;"' : ''}>🪙 ${theme.price}</button>`}
        </div>
      </div>
    `;
  }).join('');
}

async function buyCosmeticTheme(themeKey, price) {
  if (!currentUser) return;
  const normKey = String(themeKey || '').trim().toLowerCase();
  const pxMatch = STUB_X_PARTNERSHIPS.find(p => p.themeKey.toLowerCase() === normKey || p.key.toLowerCase() === normKey);
  if (pxMatch) {
    await buyStubxPartnership(pxMatch.key, price || pxMatch.price);
    return;
  }

  const themeObj = COSMETIC_THEMES_CATALOG.find(t => t.key.toLowerCase() === normKey);
  if (!themeObj || themeObj.price <= 0) return;

  if (isThemeUnlocked(themeObj.key, currentUser)) {
    await equipCosmeticTheme(themeObj.key);
    return;
  }

  const myCoins = Number(currentUser.coins ?? 50);
  if (myCoins < price) {
    alert(`Precisas de ${price} StubCoins para comprar o tema "${themeObj.name}" (tens ${myCoins} 🪙).`);
    return;
  }

  const nextCoins = myCoins - price;
  const nextUnlocked = Array.from(new Set([...getUnlockedThemesList(currentUser), themeObj.key]));

  const { error } = await sb
    .from('profiles')
    .update({
      coins: nextCoins,
      unlocked_themes: nextUnlocked,
      cosmetic_theme: themeObj.key
    })
    .eq('id', currentUser.id);

  if (error) {
    alert('Erro ao comprar tema: ' + error.message);
    return;
  }

  currentUser.coins = nextCoins;
  currentUser.unlocked_themes = nextUnlocked;
  currentUser.cosmetic_theme = themeObj.key;

  const hiddenInput = document.getElementById('prof-cosmetic');
  if (hiddenInput) hiddenInput.value = themeObj.key;
  applyCosmeticTheme(themeObj.key);
  syncUserHeaderUI();

  await recordCoinTransaction({
    sender_email: currentUser.email,
    recipient_email: 'loja-stub',
    amount: -price,
    tx_type: 'shop_theme',
    description: `Compra do tema "${themeObj.name}"`
  });

  await fetchProfiles();
  await fetchCoinTransactions();
  renderWalletTab();
  renderProfileThemeCards();
}

async function equipCosmeticTheme(themeKey) {
  if (!currentUser) return;
  const normKey = String(themeKey || 'default').trim().toLowerCase();
  const themeObj = getAllCosmeticThemesCatalog().find(t => t.key.toLowerCase() === normKey);
  const resolvedKey = themeObj ? themeObj.key : 'default';

  if (!isThemeUnlocked(resolvedKey, currentUser)) {
    const pxMatch = STUB_X_PARTNERSHIPS.find(p => p.themeKey.toLowerCase() === normKey);
    if (pxMatch) {
      await buyStubxPartnership(pxMatch.key, pxMatch.price);
    } else if (themeObj && themeObj.price > 0) {
      await buyCosmeticTheme(themeObj.key, themeObj.price);
    }
    return;
  }

  const { error } = await sb
    .from('profiles')
    .update({ cosmetic_theme: resolvedKey })
    .eq('id', currentUser.id);

  if (error) {
    alert('Erro ao aplicar tema: ' + error.message);
    return;
  }

  currentUser.cosmetic_theme = resolvedKey;
  const hiddenInput = document.getElementById('prof-cosmetic');
  if (hiddenInput) hiddenInput.value = resolvedKey;
  applyCosmeticTheme(resolvedKey);
  await fetchProfiles();
  renderWalletTab();
  renderProfileThemeCards();
  renderProfileStubxControls();
}

async function buyShopFrame(frameKey, price) {
  if (!currentUser) return;
  const shopItem = SHOP_AVATAR_FRAMES.find(f => f.key === frameKey);
  if (!shopItem) return;

  const myCoins = Number(currentUser.coins ?? 50);
  if (myCoins < price) {
    alert('Não tens StubCoins suficientes para esta borda.');
    return;
  }

  const nextCoins = myCoins - price;
  const nextUnlocked = Array.from(new Set([...getUnlockedFramesList(currentUser), frameKey]));

  const { error } = await sb
    .from('profiles')
    .update({
      coins: nextCoins,
      unlocked_frames: nextUnlocked,
      avatar_frame: frameKey
    })
    .eq('id', currentUser.id);

  if (error) {
    alert('Erro ao comprar borda: ' + error.message);
    return;
  }

  currentUser.coins = nextCoins;
  currentUser.unlocked_frames = nextUnlocked;
  currentUser.avatar_frame = frameKey;

  await recordCoinTransaction({
    sender_email: currentUser.email,
    recipient_email: 'loja-stub',
    amount: -price,
    tx_type: 'shop_frame',
    description: `Compra da borda "${shopItem.name}"`
  });

  await fetchProfiles();
  await fetchCoinTransactions();
  renderWalletTab();
}

async function equipShopFrame(frameKey) {
  if (!currentUser) return;
  const { error } = await sb
    .from('profiles')
    .update({ avatar_frame: frameKey })
    .eq('id', currentUser.id);

  if (error) {
    alert('Erro ao equipar borda: ' + error.message);
    return;
  }
  currentUser.avatar_frame = frameKey;
  await fetchProfiles();
  renderWalletTab();
}

async function handleTransferCoins(e) {
  e.preventDefault();
  const errEl = document.getElementById('transfer-error');
  if (errEl) {
    errEl.textContent = 'O envio de transferências está temporariamente desativado.';
    errEl.classList.remove('hidden');
  }
}
function renderCoinTransactions() {
  const listEl = document.getElementById('coin-transactions-list');
  if (!listEl || !currentUser) return;

  const isAdm = Boolean(isUserAdmin());
  const me = currentUser.email.toLowerCase();
  const adminControls = document.getElementById('admin-tx-controls');
  const summaryEl = document.getElementById('admin-tx-summary');
  const subtitleEl = document.getElementById('tx-history-subtitle');

  if (adminControls) adminControls.classList.toggle('hidden', !isAdm);
  if (subtitleEl) {
    subtitleEl.textContent = isAdm
      ? 'Visão global de todas as transações da plataforma (administrador).'
      : 'Os teus movimentos recentes de StubCoins.';
  }

  let baseList = allCoinTransactions.filter(tx => {
    if (isAdm) return true;
    const s = (tx.sender_email || '').toLowerCase();
    const r = (tx.recipient_email || '').toLowerCase();
    return s === me || r === me;
  });

  if (isAdm && summaryEl) {
    const totalVolume = baseList.reduce((acc, tx) => acc + Math.abs(Number(tx.amount || 0)), 0);
    const transferCount = baseList.filter(tx => String(tx.tx_type || '').toLowerCase().includes('transfer') || String(tx.tx_type || '').toLowerCase().includes('send')).length;
    const shopCount = baseList.filter(tx => {
      const t = String(tx.tx_type || '').toLowerCase();
      return t.includes('shop') || t.includes('theme') || t.includes('frame') || t.includes('buy');
    }).length;
    summaryEl.innerHTML = `
      <div class="admin-tx-summary-grid">
        <div class="admin-tx-stat"><span>Total de Registos</span><strong>${baseList.length}</strong></div>
        <div class="admin-tx-stat"><span>Volume Movimentado</span><strong>🪙 ${totalVolume}</strong></div>
        <div class="admin-tx-stat"><span>Transferências</span><strong>${transferCount}</strong></div>
        <div class="admin-tx-stat"><span>Compras na Loja</span><strong>${shopCount}</strong></div>
      </div>
    `;
  } else if (summaryEl) {
    summaryEl.innerHTML = '';
  }

  if (isAdm) {
    const typeFilter = document.getElementById('admin-tx-filter-type')?.value || 'all';
    const searchQ = normalizeTextSimple(document.getElementById('admin-tx-search')?.value || '');

    if (typeFilter !== 'all') {
      baseList = baseList.filter(tx => {
        const t = String(tx.tx_type || '').toLowerCase();
        const desc = String(tx.description || '').toLowerCase();
        if (typeFilter === 'transfer') return t.includes('transfer') || t.includes('send') || desc.includes('envi');
        if (typeFilter === 'shop') return t.includes('shop') || t.includes('theme') || t.includes('frame') || t.includes('buy') || desc.includes('tema') || desc.includes('borda');
        if (typeFilter === 'admin') return !t.includes('transfer') && !t.includes('send') && !t.includes('shop') && !t.includes('theme') && !t.includes('frame') && !t.includes('buy');
        return true;
      });
    }

    if (searchQ) {
      baseList = baseList.filter(tx => {
        const s = (tx.sender_email || '').toLowerCase();
        const r = (tx.recipient_email || '').toLowerCase();
        const sName = getProfileNameByEmail(s);
        const rName = getProfileNameByEmail(r);
        const hay = `${tx.description || ''} ${tx.tx_type || ''} ${s} ${r} ${sName} ${rName}`;
        return normalizeTextSimple(hay).includes(searchQ);
      });
    }
  }

  if (baseList.length === 0) {
    listEl.innerHTML = `<div class="empty-state">Ainda não existem transações registadas.</div>`;
    return;
  }

  listEl.innerHTML = baseList.map(tx => {
    const s = (tx.sender_email || '').toLowerCase();
    const r = (tx.recipient_email || '').toLowerCase();
    const amt = Number(tx.amount || 0);
    const isOutgoing = !isAdm && s === me && r !== me;
    const isNegative = isOutgoing || amt < 0;
    const displayAmt = isNegative ? `-🪙 ${Math.abs(amt)}` : `+🪙 ${Math.abs(amt)}`;
    const dateStr = tx.created_at
      ? new Date(tx.created_at).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
      : '';

    return `
      <div class="tx-item">
        <div>
          <strong>${escapeHTML(tx.description || tx.tx_type || 'Movimento')}</strong>
          <div style="font-size:11px; color:var(--muted-fg);">
            ${tx.tx_type ? `<span class="badge badge-sm" style="margin-right:4px;">${escapeHTML(tx.tx_type)}</span>` : ''}
            ${s ? `De: <strong>${escapeHTML(getProfileNameByEmail(s))}</strong>` : ''}
            ${r ? ` · Para: <strong>${escapeHTML(getProfileNameByEmail(r))}</strong>` : ''}
            ${dateStr ? ` · ${escapeHTML(dateStr)}` : ''}
          </div>
        </div>
        <span class="${isNegative ? 'tx-amount-neg' : 'tx-amount-pos'}">${displayAmt}</span>
      </div>
    `;
  }).join('');
}


async function editOwnAdminCoins() {
  if (!isUserAdmin() || !currentUser) return;
  await setExactUserCoins(currentUser.id, Number(currentUser.coins ?? 50), currentUser.email);
}

async function setExactUserCoins(userId, currentCoins, userEmail) {
  if (!isUserAdmin()) return;
  const raw = prompt(`Novo saldo de StubCoins para ${userEmail} (atual: ${currentCoins}):`, String(currentCoins));
  if (raw === null) return;
  const parsed = Math.floor(Number(raw));
  if (!Number.isFinite(parsed) || parsed < 0) {
    alert('Introduz um número inteiro válido (0 ou superior).');
    return;
  }
  const delta = parsed - Number(currentCoins || 0);
  const { error } = await sb.from('profiles').update({ coins: parsed }).eq('id', userId);
  if (error) {
    alert('Erro ao definir StubCoins: ' + error.message);
    return;
  }
  if (currentUser && String(currentUser.id) === String(userId)) {
    currentUser.coins = parsed;
  }
  await recordCoinTransaction({
    sender_email: currentUser.email,
    recipient_email: userEmail,
    amount: delta,
    tx_type: 'admin_adjust',
    description: `Ajuste de saldo pelo administrador (novo saldo: ${parsed} 🪙)`
  });
  await fetchProfiles();
  await fetchCoinTransactions();
}

function _legacyGetAvatarFrameClass(u) {
  const chosen = (u.avatar_frame || 'auto').trim().toLowerCase();
  const roleKey = normalizeRole(u.role || 'Caloiro').toLowerCase().replace(/\s+/g, '');
  const mapRoleToFrame = {
    caloiro: 'frame-caloiro',
    estudante: 'frame-estudante',
    veterano: 'frame-veterano',
    tutor: 'frame-tutor',
    mestre: 'frame-mestre',
    doutor: 'frame-doutor',
    thestubiest: 'frame-stubiest',
    administrador: 'frame-administrador'
  };
  if (chosen && chosen !== 'auto') {
    if (chosen.startsWith('frame-')) return chosen;
    return `frame-${chosen}`;
  }
  return mapRoleToFrame[roleKey] || 'frame-caloiro';
}

function getInitials(name) {
  const parts = String(name || 'U').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function buildMemberCardHTML(u, isPreview = false) {
  const emailLower = (u.email || '').toLowerCase();
  const skills = String(u.skills || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  const safeGithub = isValidHttpUrl(u.github_url) ? u.github_url : '';
  const safeLinkedin = isValidHttpUrl(u.linkedin_url) ? u.linkedin_url : '';
  const discordTag = (u.discord_tag || '').trim();
  const statusText = (u.status_text || '').trim();
  const uniAndYear = [u.university, u.academic_year].filter(Boolean).join(' · ');

  const rawBanner = (u.banner_url || '').trim();
  const safeBanner = isImageAvatarUrl(rawBanner) ? rawBanner : '';
  const bannerImgHtml = safeBanner
    ? `<img src="${escapeHTML(safeBanner)}" alt="Banner de ${escapeHTML(u.name || 'Estudante')}" class="member-card-banner-img" />`
    : '';

  return `
    <div class="card member-card">
      <div>
        <div class="member-card-banner">${bannerImgHtml}</div>
        <div class="member-card-top">
          <div class="avatar-circle ${getAvatarFrameClass(u)}"><div class="avatar-inner">${renderAvatarContent(u)}</div></div>
          <div style="min-width:0; flex:1;">
            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
              <strong>${escapeHTML(u.name || 'Estudante')}</strong>
              ${(() => {
                const resolvedTitle = resolveUserPrimaryTitleBadge(u);
                if (resolvedTitle.mode === 'none') {
                  return '';
                }
                if (resolvedTitle.mode === 'custom') {
                  return `<span class="badge badge-sm ${resolvedTitle.cssClass}">${escapeHTML(resolvedTitle.text)}</span>`;
                }
                const p = parseUserRoleParts(u);
                const badges = [];
                if (p.specialRole) {
                  const spClass = p.specialRole === 'The Premier' ? 'badge-premier' : 'badge-stubiest';
                  badges.push(`<span class="badge badge-sm ${spClass}">${escapeHTML(p.specialRole)}</span>`);
                }
                if (p.cargoType === 'Administrador') {
                  badges.push(`<span class="badge badge-sm badge-admin">Administrador</span>`);
                } else if (p.cargoType === 'Tutor') {
                  badges.push(`<span class="badge badge-sm badge-tutor">Tutor</span>`);
                }
                badges.push(`<span class="badge badge-sm ${getRoleBadgeClass(p.level)}">${escapeHTML(p.level)}</span>`);
                return badges.join('');
              })()}
            </div>
            <div style="font-size:13px; color:var(--muted-fg); margin-top:2px;">
              ${escapeHTML(u.course || 'Ensino Superior')}
            </div>
            ${uniAndYear ? `<div style="font-size:12px; color:var(--muted-fg);">🏛️ ${escapeHTML(uniAndYear)}</div>` : ''}
            ${statusText ? `<span class="status-chip">${escapeHTML(statusText)}</span>` : ''}
          </div>
        </div>

        ${u.bio ? `<p style="font-size:13px; color:var(--fg); margin-top:10px;">${escapeHTML(u.bio)}</p>` : ''}

        ${skills.length > 0 ? `
          <div class="skill-tags">
            ${skills.map(sk => `<span class="skill-chip">${escapeHTML(sk)}</span>`).join('')}
          </div>
        ` : ''}
      </div>

      <div class="member-card-footer">
        <div class="social-links-row"><span class="coin-pill" title="Moedas da app">🪙 ${Number(u.coins ?? 50)}</span>
          ${discordTag ? `<span class="skill-chip" title="Discord">💬 ${escapeHTML(discordTag)}</span>` : ''}
          ${safeGithub ? `<a href="${escapeHTML(safeGithub)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs btn-link">GitHub</a>` : ''}
          ${safeLinkedin ? `<a href="${escapeHTML(safeLinkedin)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs btn-link">LinkedIn</a>` : ''}
        </div>
        ${isPreview
          ? `<span style="font-size:11px; color:var(--muted-fg);">Visível na aba Membros</span>`
          : (emailLower !== currentUser.email
              ? `<button type="button" onclick="startChatWith('${escapeHTML(emailLower)}')" class="btn btn-primary btn-xs">✉️ Mensagem</button>`
              : `<button type="button" onclick="switchTab('perfil')" class="btn btn-outline btn-xs">Editar perfil</button>`)}
      </div>
    </div>
  `;
}

function switchProfileSegment(segKey) {
  ['visual', 'academico', 'social', 'conta'].forEach(k => {
    const panel = document.getElementById(`prof-seg-${k}`);
    if (panel) panel.classList.toggle('hidden', k !== segKey);
  });
  document.querySelectorAll('.prof-seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.seg === segKey);
  });
}

function toggleAvatarMediaPopover(forceState) {
  const pop = document.getElementById('avatar-media-popover');
  if (!pop) return;
  if (typeof forceState === 'boolean') {
    pop.classList.toggle('hidden', !forceState);
  } else {
    pop.classList.toggle('hidden');
  }
}

function selectAvatarEmoji(emoji) {
  const urlEl = document.getElementById('prof-avatar-url');
  if (urlEl) {
    urlEl.value = (emoji || '').trim();
    updateProfilePreview();
  }
}

function setQuickAvatarEmoji(emoji) {
  selectAvatarEmoji(emoji);
}

function handleBannerFileUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const rawUrl = String(ev.target?.result || '');
    if (rawUrl) openImageCropper('banner', rawUrl);
  };
  reader.readAsDataURL(file);
}

function clearProfileBanner() {
  const fileEl = document.getElementById('prof-banner-file');
  if (fileEl) fileEl.value = '';
  const bannerEl = document.getElementById('prof-banner-url');
  if (bannerEl) bannerEl.value = '';
  updateProfilePreview();
}

function applyBannerPreview(bannerUrl) {
  const cover = document.getElementById('app-profile-cover');
  const clearBtn = document.getElementById('prof-banner-clear-btn');
  if (!cover) return;
  const clean = (bannerUrl || '').trim();
  if (isImageAvatarUrl(clean)) {
    cover.style.backgroundImage = `url("${clean.replace(/"/g, '&quot;')}")`;
    cover.style.backgroundSize = 'cover';
    cover.style.backgroundPosition = 'center';
    if (clearBtn) clearBtn.classList.remove('hidden');
  } else {
    cover.style.backgroundImage = '';
    if (clearBtn) clearBtn.classList.add('hidden');
  }
}

function selectProfileFrameCard(frameKey) {
  const frameInput = document.getElementById('prof-avatar-frame');
  if (frameInput) frameInput.value = frameKey;
  const stubxFrameSel = document.getElementById('prof-stubx-frame-select');
  if (stubxFrameSel) stubxFrameSel.value = frameKey;
  renderProfileTitlesGrid();
  renderProfileFramesGrid();
  updateProfilePreview();
}

var showLockedProfileFrames = false;
var showLockedProfileThemes = false;

function toggleLockedFramesView() {
  showLockedProfileFrames = !showLockedProfileFrames;
  const wrap = document.getElementById('profile-locked-frames-wrap');
  const btn = document.getElementById('toggle-locked-frames-btn');
  if (wrap) wrap.classList.toggle('hidden', !showLockedProfileFrames);
  if (btn) btn.textContent = showLockedProfileFrames ? 'Ocultar por comprar' : 'Ver por comprar';
  renderProfileFramesGrid();
}

function toggleLockedThemesView() {
  showLockedProfileThemes = !showLockedProfileThemes;
  const wrap = document.getElementById('profile-locked-themes-wrap');
  const btn = document.getElementById('toggle-locked-themes-btn');
  if (wrap) wrap.classList.toggle('hidden', !showLockedProfileThemes);
  if (btn) btn.textContent = showLockedProfileThemes ? 'Ocultar por comprar' : 'Ver por comprar';
  renderProfileThemeCards();
}

function selectProfileTitleOption(titleKey) {
  const input = document.getElementById('prof-active-title');
  if (input) input.value = titleKey;
  renderProfileTitlesGrid();
  updateProfilePreview();
}

function selectCreatorTagVariant(variantKey) {
  const input = document.getElementById('prof-creator-variant');
  if (input) input.value = variantKey;
  renderProfileTitlesGrid();
  updateProfilePreview();
}

function renderProfileTitlesGrid() {
  const grid = document.getElementById('profile-titles-grid');
  const varWrap = document.getElementById('profile-creator-variant-wrap');
  const varGrid = document.getElementById('profile-creator-variants-grid');
  if (!grid || !currentUser) return;

  const selectedTitle = document.getElementById('prof-active-title')?.value || currentUser.active_title || 'auto';
  const selectedVariant = document.getElementById('prof-creator-variant')?.value || currentUser.creator_tag_variant || 'auto';
  const draftFrame = document.getElementById('prof-avatar-frame')?.value || currentUser.avatar_frame || 'auto';

  const draftUser = {
    ...currentUser,
    avatar_frame: draftFrame,
    active_title: selectedTitle,
    creator_tag_variant: selectedVariant
  };

  const stats = getUserCollectionStats(draftUser);
  const options = getAvailableTitleOptionsForUser(draftUser);

  grid.innerHTML = options.map(opt => {
    const isSelected = selectedTitle === opt.key;
    return `
      <div class="theme-card-option ${isSelected ? 'selected' : ''}" onclick="selectProfileTitleOption('${escapeHTML(opt.key)}')">
        <div class="frame-card-preview-box" style="min-height:54px;">
          <span class="badge badge-sm ${opt.badgeClass}" style="margin:0; font-size:12px; padding:4px 10px;">${escapeHTML(opt.previewText)}</span>
          ${isSelected ? '<span class="theme-card-pill active">✓ Ativa</span>' : ''}
        </div>
        <div class="theme-card-body">
          <strong>${escapeHTML(opt.label)}</strong>
          <span>${escapeHTML(opt.desc)}</span>
        </div>
      </div>
    `;
  }).join('');

  const lockedHints = [];
  if (!stats.hasBrawlTitle) {
    lockedHints.push(`
      <div class="theme-card-option locked" style="opacity:0.78; cursor:default;">
        <div class="frame-card-preview-box" style="min-height:54px; gap:6px; flex-wrap:wrap;">
          <span class="badge badge-sm badge-the-king" style="margin:0;">👑 THE KING</span>
          <span class="badge badge-sm badge-the-queen" style="margin:0;">💎 THE QUEEN</span>
          <span class="theme-card-pill price">🔒 Brawl Stars</span>
        </div>
        <div class="theme-card-body">
          <strong>THE KING / THE QUEEN</strong>
          <span>Compra qualquer borda Brawl Stars abaixo para desbloquear estes dois títulos exclusivos.</span>
        </div>
      </div>
    `);
  }
  if (!stats.hasCreatorTitle) {
    lockedHints.push(`
      <div class="theme-card-option locked" style="opacity:0.78; cursor:default;">
        <div class="frame-card-preview-box" style="min-height:54px;">
          <span class="badge badge-sm badge-creator-overworld" style="margin:0;">⛏️ The Creator</span>
          <span class="theme-card-pill price">🔒 Minecraft</span>
        </div>
        <div class="theme-card-body">
          <strong>The Creator</strong>
          <span>Compra qualquer borda Minecraft abaixo para desbloquear este título dinâmico.</span>
        </div>
      </div>
    `);
  }
  if (lockedHints.length > 0) {
    grid.innerHTML += lockedHints.join('');
  }

  if (varWrap && varGrid) {
    if (stats.hasCreatorTitle && stats.canCustomizeCreatorVariant && selectedTitle === 'The Creator') {
      varWrap.classList.remove('hidden');
      const activeVar = resolveCreatorVariantForUser(draftUser);
      varGrid.innerHTML = CREATOR_TAG_STYLES.map(st => {
        const isVarSel = activeVar === st.key;
        return `
          <div class="theme-card-option ${isVarSel ? 'selected' : ''}" onclick="selectCreatorTagVariant('${st.key}')">
            <div class="frame-card-preview-box" style="min-height:48px;">
              <span class="badge badge-sm ${st.cssClass}" style="margin:0;">${st.icon} The Creator</span>
              ${isVarSel ? '<span class="theme-card-pill active">✓ Ativo</span>' : ''}
            </div>
            <div class="theme-card-body">
              <strong>${escapeHTML(st.label)}</strong>
            </div>
          </div>
        `;
      }).join('');
    } else {
      varWrap.classList.add('hidden');
    }
  }
}

function renderProfileFramesGrid() {
  const grid = document.getElementById('profile-frames-grid');
  const lockedGrid = document.getElementById('profile-locked-frames-grid');
  if (!grid || !currentUser) return;

  const myCoins = Number(currentUser.coins ?? 50);
  const currentRank = getRoleRank(currentUser.role || 'Caloiro');
  const unlocked = new Set(getUnlockedFramesList(currentUser));
  const selectedFrame = String(document.getElementById('prof-avatar-frame')?.value || currentUser.avatar_frame || 'auto').toLowerCase();

  const badgeEl = document.getElementById('prof-frame-coins-badge');
  if (badgeEl) badgeEl.textContent = `🪙 ${myCoins}`;

  const autoClass = getAvatarFrameClass({ ...currentUser, avatar_frame: 'auto' });
  const cards = [
    {
      key: 'auto',
      name: 'Automática (Cargo)',
      desc: `Borda atual do cargo (${currentUser.role}).`,
      cssClass: autoClass,
      owned: true,
      price: 0
    }
  ];

  for (const rf of ROLE_FRAME_CATALOG) {
    if (getRoleRank(rf.roleName) < currentRank) {
      cards.push({
        key: rf.key,
        name: rf.label,
        desc: 'Desbloqueada por cargo anterior.',
        cssClass: rf.cssClass,
        owned: true,
        price: 0
      });
    }
  }

  for (const sf of SHOP_AVATAR_FRAMES) {
    cards.push({
      key: sf.key,
      name: sf.name,
      desc: sf.desc,
      cssClass: sf.cssClass,
      owned: unlocked.has(sf.key.toLowerCase()),
      price: sf.price,
      isStubx: false
    });
  }

  for (const px of STUB_X_PARTNERSHIPS) {
    const fKey = px.frameKey.toLowerCase();
    const isOwned = unlocked.has(fKey) || unlocked.has(px.key.toLowerCase()) || isThemeUnlocked(px.themeKey, currentUser);
    cards.push({
      key: fKey,
      pxKey: px.key,
      name: `Borda stub. × ${px.name}`,
      desc: `Borda exclusiva (${px.shape === 'diamond' ? 'Losango' : 'Quadrada'}) da parceria stub. × ${px.name}.`,
      cssClass: px.cssClass,
      owned: isOwned,
      price: px.price,
      isStubx: true
    });
  }

  const renderFrameCard = (item) => {
    const isSelected = selectedFrame === item.key.toLowerCase();
    const canAfford = myCoins >= item.price;
    const buyAction = item.isStubx
      ? `buyStubxPartnership('${item.pxKey}', ${item.price})`
      : `buyAvatarFrame('${item.key}')`;
    return `
      <div class="theme-card-option ${isSelected ? 'selected' : ''} ${!item.owned ? 'locked' : ''}" onclick="${item.owned ? `selectProfileFrameCard('${item.key}')` : ''}">
        <div class="frame-card-preview-box">
          <div class="avatar-circle ${item.cssClass}" style="width:46px; height:46px;">
            <div class="avatar-inner" style="font-size:13px;">${escapeHTML(getInitials(currentUser.name))}</div>
          </div>
          ${isSelected
            ? '<span class="theme-card-pill active">✓ Ativa</span>'
            : !item.owned
              ? `<span class="theme-card-pill price">🔒 🪙 ${item.price}</span>`
              : '<span class="theme-card-pill owned">Comprada</span>'}
        </div>
        <div class="theme-card-body">
          <strong>${escapeHTML(item.name)}</strong>
          <span>${escapeHTML(item.desc)}</span>
          ${!item.owned ? `
            <button type="button" onclick="event.stopPropagation(); ${buyAction}" class="btn btn-primary btn-xs btn-block" style="margin-top:8px;" ${!canAfford ? 'disabled style="opacity:0.5; margin-top:8px;"' : ''}>
              ${item.isStubx ? `Pack stub. × · 🪙 ${item.price}` : `Comprar por 🪙 ${item.price}`}
            </button>
          ` : ''}
        </div>
      </div>
    `;
  };

  const ownedCards = cards.filter(c => c.owned);
  const lockedCards = cards.filter(c => !c.owned);
  grid.innerHTML = ownedCards.map(renderFrameCard).join('');
  if (lockedGrid) {
    lockedGrid.innerHTML = lockedCards.length
      ? lockedCards.map(renderFrameCard).join('')
      : `<div class="empty-state">Já tens todas as bordas disponíveis!</div>`;
  }
}

function renderProfileThemeCards() {
  const grid = document.getElementById('profile-themes-grid');
  const lockedGrid = document.getElementById('profile-locked-themes-grid');
  if (!grid || !currentUser) return;

  const catalog = getAllCosmeticThemesCatalog();
  const stubxList = Array.isArray(typeof STUB_X_PARTNERSHIPS !== 'undefined' ? STUB_X_PARTNERSHIPS : null)
    ? STUB_X_PARTNERSHIPS
    : [];

  const unlocked = new Set(getUnlockedThemesList(currentUser).map(k => String(k).toLowerCase()));
  for (const px of stubxList) {
    const tKey = String(px.themeKey || '').toLowerCase();
    if (tKey && isThemeUnlocked(tKey, currentUser)) {
      unlocked.add(tKey);
    }
  }

  const selectedTheme = String(
    document.getElementById('prof-cosmetic')?.value || currentUser.cosmetic_theme || 'default'
  ).toLowerCase();
  const myCoins = Number(currentUser.coins ?? 50);

  const badgeEl = document.getElementById('prof-theme-coins-badge');
  if (badgeEl) badgeEl.textContent = `🪙 ${myCoins}`;

  const renderThemeCard = (theme) => {
    const tKey = String(theme.key || 'default').toLowerCase();
    const isOwned = unlocked.has(tKey) || tKey === 'default';
    const isSelected = selectedTheme === tKey;
    const price = Number(theme.price ?? 0);
    const canAfford = myCoins >= price;

    return `
      <div class="theme-card-option ${isSelected ? 'selected' : ''} ${!isOwned ? 'locked' : ''}" onclick="${isOwned ? `selectOwnedProfileTheme('${escapeHTML(tKey)}')` : ''}">
        <div class="theme-card-banner" style="background:${escapeHTML(theme.previewGradient || '')};">
          <span class="theme-card-icon">${escapeHTML(theme.icon || '✨')}</span>
          ${isSelected
            ? `<span class="theme-card-pill active">✓ Ativo</span>`
            : isOwned
              ? `<span class="theme-card-pill owned">Comprado</span>`
              : `<span class="theme-card-pill price">🔒 🪙 ${price}</span>`}
        </div>
        <div class="theme-card-body">
          <strong>${escapeHTML(theme.name || tKey)}</strong>
          <span>${escapeHTML(theme.desc || '')}</span>
          ${!isOwned ? `
            <button type="button" onclick="event.stopPropagation(); buyCosmeticTheme('${escapeHTML(tKey)}', ${price})" class="btn btn-primary btn-xs btn-block" style="margin-top:8px;" ${!canAfford ? 'disabled style="opacity:0.5; margin-top:8px;"' : ''}>
              Comprar por 🪙 ${price}
            </button>
          ` : ''}
        </div>
      </div>
    `;
  };

  const ownedThemes = catalog.filter(t => unlocked.has(String(t.key).toLowerCase()) || String(t.key).toLowerCase() === 'default');
  const lockedThemes = catalog.filter(t => !unlocked.has(String(t.key).toLowerCase()) && String(t.key).toLowerCase() !== 'default');

  grid.innerHTML = ownedThemes.map(renderThemeCard).join('');
  if (lockedGrid) {
    lockedGrid.innerHTML = lockedThemes.length
      ? lockedThemes.map(renderThemeCard).join('')
      : `<div class="empty-state">Já tens todos os temas disponíveis!</div>`;
  }
}

function selectOwnedProfileTheme(themeKey) {
  if (!isThemeUnlocked(themeKey, currentUser)) return;
  const hiddenEl = document.getElementById('prof-cosmetic');
  if (hiddenEl) hiddenEl.value = themeKey;
  const stubxSel = document.getElementById('prof-stubx-theme-select');
  if (stubxSel) stubxSel.value = themeKey;
  applyCosmeticTheme(themeKey);
  renderProfileThemeCards();
  updateProfilePreview();
}

function updateProfilePreview() {
  if (!currentUser) return;
  const draft = {
    email: currentUser.email,
    role: currentUser.role,
    unlocked_frames: currentUser.unlocked_frames || [],
    active_title: document.getElementById('prof-active-title')?.value || currentUser.active_title || 'auto',
    creator_tag_variant: document.getElementById('prof-creator-variant')?.value || currentUser.creator_tag_variant || 'auto',
    name: document.getElementById('prof-name')?.value.trim() || currentUser.name,
    avatar_url: document.getElementById('prof-avatar-url')?.value.trim() || '',
    avatar_frame: document.getElementById('prof-avatar-frame')?.value || 'auto',
    coins: Number(currentUser.coins ?? 50),
    university: document.getElementById('prof-university')?.value.trim() || '',
    academic_year: document.getElementById('prof-year')?.value || '',
    course: document.getElementById('prof-course')?.value.trim() || 'Ensino Superior',
    status_text: document.getElementById('prof-status')?.value || '🟢 Disponível para estudar',
    skills: document.getElementById('prof-skills')?.value.trim() || '',
    bio: document.getElementById('prof-bio')?.value.trim() || '',
    discord_tag: document.getElementById('prof-discord')?.value.trim() || '',
    github_url: document.getElementById('prof-github')?.value.trim() || '',
    linkedin_url: document.getElementById('prof-linkedin')?.value.trim() || ''
  };

  const heroAvatar = document.getElementById('app-hero-avatar');
  if (heroAvatar) {
    heroAvatar.className = `avatar-circle ${getAvatarFrameClass(draft)} app-hero-avatar`;
    heroAvatar.innerHTML = `<div class="avatar-inner">${renderAvatarContent(draft)}</div>`;
  }
  const heroName = document.getElementById('app-hero-name');
  if (heroName) heroName.textContent = draft.name;
  const heroBadge = document.getElementById('app-hero-role-badge');
  if (heroBadge) {
    const resolvedHero = resolveUserPrimaryTitleBadge(draft);
    if (resolvedHero.mode === 'none') {
      heroBadge.classList.add('hidden');
    } else if (resolvedHero.mode === 'custom') {
      heroBadge.classList.remove('hidden');
      heroBadge.textContent = resolvedHero.text;
      heroBadge.className = `badge badge-sm ${resolvedHero.cssClass}`;
    } else {
      heroBadge.classList.remove('hidden');
      heroBadge.textContent = draft.role || 'Caloiro';
      heroBadge.className = `badge badge-sm ${getRoleBadgeClass(draft.role)}`;
    }
  }
  const heroSub = document.getElementById('app-hero-sub');
  if (heroSub) {
    heroSub.textContent = [draft.course, draft.university, draft.academic_year].filter(Boolean).join(' · ');
  }
  const heroStatus = document.getElementById('app-hero-status-pill');
  if (heroStatus) heroStatus.textContent = draft.status_text;
  const heroCoins = document.getElementById('app-hero-coins-pill');
  if (heroCoins) heroCoins.textContent = `🪙 ${draft.coins}`;

  const bannerVal = document.getElementById('prof-banner-url')?.value || currentUser.banner_url || '';
  applyBannerPreview(bannerVal);

  const previewBox = document.getElementById('profile-live-preview');
  if (previewBox) {
    previewBox.innerHTML = buildMemberCardHTML(draft, true);
  }
}

function loadProfileForm() {
  if (!currentUser) return;
  document.getElementById('prof-email').value = currentUser.email;
  const safeTheme = isThemeUnlocked(currentUser.cosmetic_theme, currentUser)
    ? (currentUser.cosmetic_theme || 'default')
    : 'default';
  document.getElementById('prof-cosmetic').value = safeTheme;
  renderProfileThemeCards();
  const avatarVal = currentUser.avatar_url || '';
  document.getElementById('prof-avatar-url').value = avatarVal;
  const customAvatarEl = document.getElementById('prof-avatar-custom');
  if (customAvatarEl) customAvatarEl.value = isImageAvatarUrl(avatarVal) ? '' : avatarVal;
  const bannerVal = currentUser.banner_url || '';
  const bannerEl = document.getElementById('prof-banner-url');
  if (bannerEl) bannerEl.value = bannerVal;
  applyBannerPreview(bannerVal);
  const activeTitleEl = document.getElementById('prof-active-title');
  if (activeTitleEl) activeTitleEl.value = currentUser.active_title || 'auto';
  const creatorVarEl = document.getElementById('prof-creator-variant');
  if (creatorVarEl) creatorVarEl.value = currentUser.creator_tag_variant || 'auto';
  syncProfileFrameSelectOptions(currentUser.avatar_frame || 'auto');
  renderProfileTitlesGrid();
  renderProfileFramesGrid();
  document.getElementById('prof-name').value = currentUser.name || '';
  document.getElementById('prof-university').value = currentUser.university || '';
  document.getElementById('prof-year').value = currentUser.academic_year || '';
  document.getElementById('prof-course').value = currentUser.course || '';
  syncAdminStatusOption();
  document.getElementById('prof-status').value = currentUser.status_text || '🟢 Disponível para estudar';
  if (!isUserAdmin() && document.getElementById('prof-status').value === '🛡️ Vigiar') {
    document.getElementById('prof-status').value = '🟢 Disponível para estudar';
  }
  document.getElementById('prof-skills').value = currentUser.skills || '';
  document.getElementById('prof-bio').value = currentUser.bio || '';
  document.getElementById('prof-discord').value = currentUser.discord_tag || '';
  document.getElementById('prof-github').value = currentUser.github_url || '';
  document.getElementById('prof-linkedin').value = currentUser.linkedin_url || '';
  document.getElementById('prof-new-pass').value = '';
  document.getElementById('prof-feedback').classList.add('hidden');
  updateProfilePreview();
}

async function saveUserProfile(e) {
  e.preventDefault();
  const newName = document.getElementById('prof-name').value.trim();
  const rawCosmetic = document.getElementById('prof-cosmetic').value || 'default';
  const newCosmetic = isThemeUnlocked(rawCosmetic, currentUser) ? rawCosmetic : 'default';
  const newAvatarUrl = document.getElementById('prof-avatar-url').value.trim();
  const newBannerUrl = (document.getElementById('prof-banner-url')?.value || '').trim();
  const newAvatarFrame = document.getElementById('prof-avatar-frame')?.value || 'auto';
  const newActiveTitle = document.getElementById('prof-active-title')?.value || 'auto';
  const newCreatorVariant = document.getElementById('prof-creator-variant')?.value || 'auto';
  const newUniversity = document.getElementById('prof-university').value.trim();
  const newYear = document.getElementById('prof-year').value;
  const newCourse = document.getElementById('prof-course').value.trim() || 'Ensino Superior';
  let newStatus = document.getElementById('prof-status').value;
  if (newStatus === '🛡️ Vigiar' && !isUserAdmin()) {
    newStatus = '🟢 Disponível para estudar';
  }
  const newSkills = document.getElementById('prof-skills').value.trim();
  const newBio = document.getElementById('prof-bio').value.trim();
  const newDiscord = document.getElementById('prof-discord').value.trim();
  const newGithub = document.getElementById('prof-github').value.trim();
  const newLinkedin = document.getElementById('prof-linkedin').value.trim();
  const newPass = document.getElementById('prof-new-pass').value;
  const feedbackEl = document.getElementById('prof-feedback');

  if (!newName) return;

  const updatePayload = {
    name: newName,
    cosmetic_theme: newCosmetic,
    avatar_url: newAvatarUrl,
    banner_url: newBannerUrl,
    avatar_frame: newAvatarFrame,
    active_title: newActiveTitle,
    creator_tag_variant: newCreatorVariant,
    university: newUniversity,
    academic_year: newYear,
    course: newCourse,
    status_text: newStatus,
    skills: newSkills,
    bio: newBio,
    discord_tag: newDiscord,
    github_url: newGithub,
    linkedin_url: newLinkedin
  };

  let { error } = await sb
    .from('profiles')
    .update(updatePayload)
    .eq('id', currentUser.id);

  if (error && (String(error.message || '').includes('active_title') || String(error.message || '').includes('creator_tag_variant'))) {
    delete updatePayload.active_title;
    delete updatePayload.creator_tag_variant;
    const retryRes = await sb.from('profiles').update(updatePayload).eq('id', currentUser.id);
    error = retryRes.error;
  }

  if (error) {
    const msg = String(error.message || '');
    if (msg.toLowerCase().includes('banner_url')) {
      alert('A coluna banner_url ainda não existe na tabela profiles no Supabase. Executa o SQL de atualização do banner no SQL Editor do Supabase.');
    } else {
      alert('Erro ao guardar perfil: ' + error.message);
    }
    return;
  }

  if (newPass && newPass.length >= 6) {
    const { error: passErr } = await sb.auth.updateUser({ password: newPass });
    if (passErr) {
      alert('Perfil guardado, mas erro ao atualizar palavra-passe: ' + passErr.message);
      return;
    }
  }

  try {
    const bKey = `stub-banner-${currentUser.email}`;
    if (newBannerUrl) localStorage.setItem(bKey, newBannerUrl);
    else localStorage.removeItem(bKey);
  } catch {}
  currentUser.name = newName;
  currentUser.cosmetic_theme = newCosmetic;
  currentUser.avatar_url = newAvatarUrl;
  currentUser.banner_url = newBannerUrl;
  currentUser.avatar_frame = newAvatarFrame;
  currentUser.active_title = newActiveTitle;
  currentUser.creator_tag_variant = newCreatorVariant;
  try {
    localStorage.setItem(`stub-title-meta-${currentUser.email}`, JSON.stringify({
      active_title: newActiveTitle,
      creator_tag_variant: newCreatorVariant
    }));
  } catch {}
  currentUser.university = newUniversity;
  applyCosmeticTheme(newCosmetic);
  currentUser.academic_year = newYear;
  currentUser.course = newCourse;
  currentUser.status_text = newStatus;
  currentUser.skills = newSkills;
  currentUser.bio = newBio;
  currentUser.discord_tag = newDiscord;
  currentUser.github_url = newGithub;
  currentUser.linkedin_url = newLinkedin;
  syncUserHeaderUI();
  document.getElementById('prof-new-pass').value = '';

  await fetchProfiles();
  renderUsers();
  renderConversationsList();
  applyBannerPreview(newBannerUrl);
  updateProfilePreview();

  feedbackEl.textContent = 'Perfil atualizado com sucesso.';
  feedbackEl.classList.remove('hidden');
}

// =========================================================
// MATERIAIS (LINKS GOOGLE DRIVE)
// =========================================================
function isValidHttpUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isDriveUrl(url) {
  return isValidHttpUrl(url) && (url.includes('drive.google.com') || url.includes('docs.google.com'));
}

async function fetchMaterials() {
  try {
    const { data, error } = await sb
      .from('materials')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Erro ao carregar materiais:', error.message || error);
    } else if (Array.isArray(data)) {
      allMaterials = data;
    }
  } catch (err) {
    console.warn('Exceção ao carregar materiais:', err);
  }

  if (typeof renderMaterials === 'function') {
    renderMaterials();
  }
}

function renderMaterials() {
  if (document.getElementById('stat-materiais')) document.getElementById('stat-materiais').textContent = allMaterials.length;
  renderDashboardWidgets();
  const container = document.getElementById('materials-list');

  if (allMaterials.length === 0) {
    container.innerHTML = `<div class="empty-state">Ainda não existem materiais registados. Clica em <strong>"+ Adicionar material"</strong> para inserir um link do Google Drive.</div>`;
    return;
  }

  container.innerHTML = allMaterials.map(m => {
    const safeLink = isValidHttpUrl(m.link) ? m.link : '';
    const linkLabel = isDriveUrl(safeLink) ? '📁 Abrir no Google Drive' : '🔗 Abrir ficheiro';
    const canDelete = isUserAdmin() || m.author_email === currentUser.email;

    return `
      <div class="card">
        <span class="badge" style="margin-bottom:8px;">${escapeHTML(m.subject)}</span>
        <h3>${escapeHTML(m.title)}</h3>
        <p style="margin:6px 0 12px;">${escapeHTML(m.description)}</p>
        <div class="material-footer">
          <span style="color:var(--muted-fg);">Adicionado por <strong>${escapeHTML(m.author)}</strong></span>
          <div class="material-actions">
            ${safeLink
              ? `<a href="${escapeHTML(safeLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs btn-link">${linkLabel}</a>`
              : ''}
            ${canDelete
              ? `<button type="button" onclick="deleteMaterial(${m.id})" class="btn btn-outline btn-xs btn-danger">Remover</button>`
              : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function canAddMaterial() {
  return Boolean(currentUser) && !isUserCaloiro();
}

function syncAddMaterialButtonState() {
  const btn = document.getElementById('new-material-btn');
  if (!btn) return;
  const blocked = isUserCaloiro();
  btn.classList.toggle('hidden', blocked);
  btn.disabled = blocked;
  btn.title = blocked
    ? 'Utilizadores com cargo Caloiro não podem enviar materiais no Banco de Materiais.'
    : 'Adicionar material ao Banco de Materiais';
}

function openAddMaterialModal() {
  if (!canAddMaterial()) {
    alert('Utilizadores com cargo Caloiro não podem enviar materiais no Banco de Materiais.');
    return;
  }
  toggleModal('modal-material');
}

async function addMaterial(e) {
  e.preventDefault();
  if (!canAddMaterial()) {
    alert('Utilizadores com cargo Caloiro não podem enviar materiais no Banco de Materiais.');
    return;
  }
  const rawLink = document.getElementById('mat-link').value.trim();
  if (!isValidHttpUrl(rawLink)) {
    alert('Introduz um link válido começado por https://');
    return;
  }

  const { error } = await sb.from('materials').insert({
    title: document.getElementById('mat-title').value.trim(),
    subject: document.getElementById('mat-subject').value.trim(),
    link: rawLink,
    description: document.getElementById('mat-desc').value.trim(),
    author: currentUser.name,
    author_email: currentUser.email
  });

  if (error) {
    alert('Erro ao guardar material: ' + error.message);
    return;
  }

  e.target.reset();
  toggleModal('modal-material');
  broadcastLiveEvent('materials-changed', { action: 'insert' });
  broadcastLiveEvent('materials-changed', { action: 'delete', id });
  await fetchMaterials();
}

async function deleteMaterial(id) {
  const { error } = await sb.from('materials').delete().eq('id', id);
  if (error) {
    alert('Erro ao remover material: ' + error.message);
    return;
  }
  await fetchMaterials();
}

// =========================================================
// FÓRUM DE DÚVIDAS E RESPOSTAS (ATUALIZAÇÃO EM TEMPO REAL)
// =========================================================
async function fetchForum() {
  const { data: posts, error: pErr } = await sb
    .from('forum_posts')
    .select('*')
    .order('votes', { ascending: false })
    .order('created_at', { ascending: false });

  const { data: replies, error: rErr } = await sb
    .from('forum_replies')
    .select('*')
    .order('created_at', { ascending: true });

  const { data: votesRows, error: vErr } = await sb
    .from('forum_post_votes')
    .select('*');

  if (!vErr && Array.isArray(votesRows)) {
    allForumVotes = votesRows;
  }

  if (!pErr && Array.isArray(posts)) {
    const repliesByPost = {};
    if (!rErr && Array.isArray(replies)) {
      for (const rep of replies) {
        if (!repliesByPost[rep.post_id]) repliesByPost[rep.post_id] = [];
        repliesByPost[rep.post_id].push(rep);
      }
    }
    allForumPosts = posts.map(p => ({
      ...p,
      votes: Number(p.votes ?? 0),
      replies: repliesByPost[p.id] || []
    }));
  }
  renderForum();
}

function clearForumSearch() {
  const input = document.getElementById('forum-search');
  if (input) input.value = '';
  renderForum();
}

function renderForum() {
  if (document.getElementById('stat-forum')) document.getElementById('stat-forum').textContent = allForumPosts.length;
  renderDashboardWidgets();
  const container = document.getElementById('forum-list');

  const searchInput = document.getElementById('forum-search');
  const clearBtn = document.getElementById('forum-search-clear');
  const sortSelect = document.getElementById('forum-sort');
  const rawQuery = searchInput ? searchInput.value.trim() : '';
  const queryNorm = normalizeTextSimple(rawQuery);
  const sortMode = sortSelect ? sortSelect.value : 'votes';

  if (clearBtn) {
    clearBtn.classList.toggle('hidden', rawQuery.length === 0);
  }

  if (allForumPosts.length === 0) {
    container.innerHTML = `<div class="empty-state">Sem tópicos abertos no fórum. Cria uma nova pergunta para iniciar a discussão.</div>`;
    return;
  }

  let visiblePosts = [...allForumPosts];

  if (queryNorm) {
    visiblePosts = visiblePosts.filter(f => {
      const titleMatch = normalizeTextSimple(f.title).includes(queryNorm);
      const bodyMatch = normalizeTextSimple(f.body).includes(queryNorm);
      const authorMatch = normalizeTextSimple(f.author).includes(queryNorm);
      const replyMatch = Array.isArray(f.replies) && f.replies.some(r =>
        normalizeTextSimple(r.text).includes(queryNorm) || normalizeTextSimple(r.author).includes(queryNorm)
      );
      return titleMatch || bodyMatch || authorMatch || replyMatch;
    });
  }

  visiblePosts.sort((a, b) => {
    const votesA = Number(a.votes ?? 0);
    const votesB = Number(b.votes ?? 0);
    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;

    if (sortMode === 'recent') {
      return timeB - timeA;
    }
    if (sortMode === 'unanswered') {
      const repA = (a.replies || []).length;
      const repB = (b.replies || []).length;
      if ((repA === 0) !== (repB === 0)) return repA === 0 ? -1 : 1;
      if (votesB !== votesA) return votesB - votesA;
      return timeB - timeA;
    }
    if (votesB !== votesA) return votesB - votesA;
    return timeB - timeA;
  });

  if (visiblePosts.length === 0) {
    container.innerHTML = `<div class="empty-state">Nenhuma dúvida encontrada para <strong>"${escapeHTML(rawQuery)}"</strong>. <button type="button" onclick="clearForumSearch()" class="btn btn-outline btn-xs" style="margin-left:8px;">Limpar pesquisa</button></div>`;
    return;
  }

  const meEmail = (currentUser?.email || '').trim().toLowerCase();
  container.innerHTML = visiblePosts.map(f => {
    const replies = Array.isArray(f.replies) ? f.replies : [];
    const postAuthorEmail = (f.author_email || '').trim().toLowerCase();
    const canDeletePost = isUserAdmin() || (postAuthorEmail && postAuthorEmail === meEmail);
    const hasVoted = allForumVotes.some(v => Number(v.post_id) === Number(f.id) && (v.voter_email || '').trim().toLowerCase() === meEmail);
    const isHighlightedPost = highlightedTargetId === `forum_post-${f.id}`;

    const repliesHtml = replies.map(r => {
      const canDeleteReply = isUserAdmin() || r.author_email === currentUser.email;
      const isHighlightedReply = highlightedTargetId === `forum_reply-${r.id}`;
      const timeStr = r.created_at
        ? new Date(r.created_at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
        : '';
      return `
        <div id="forum-reply-${r.id}" class="forum-reply-item ${isHighlightedReply ? 'highlight-target' : ''}">
          <div>
            <div>💬 ${escapeHTML(r.text)}</div>
            <span class="forum-reply-meta">
              Respondido por <strong>${escapeHTML(r.author)}</strong>${timeStr ? ' · ' + escapeHTML(timeStr) : ''}
              · <button type="button" class="report-btn" onclick="openReportModal({
                target_type: 'forum_reply',
                target_id: '${escapeHTML(r.id)}',
                forum_post_id: ${f.id},
                reported_author: '${escapeHTML(r.author)}',
                reported_email: '${escapeHTML(r.author_email)}',
                snippet: '${escapeHTML(r.text)}'
              })">🚨 Reportar</button>
            </span>
          </div>
          ${canDeleteReply
            ? `<button type="button" onclick="deleteForumReply(${r.id})" class="btn btn-ghost btn-xs btn-danger" title="Apagar resposta">✕</button>`
            : ''}
        </div>
      `;
    }).join('');

    return `
      <div id="forum-post-${f.id}" class="card ${isHighlightedPost ? 'highlight-target' : ''}">
        <div style="display:flex; justify-content:space-between; gap:12px;">
          <div>
            <h3>${escapeHTML(f.title)}</h3>
            <p style="margin:6px 0;">${escapeHTML(f.body)}</p>
            <span style="font-size:12px; color:var(--muted-fg);">
              Colocada por <strong>${escapeHTML(f.author)}</strong> · ${replies.length} resposta(s)
              · <button type="button" class="report-btn" onclick="reportForumPostById(${f.id})">🚨 Reportar</button>
            </span>
          </div>
          <div style="display:flex; gap:6px; height:fit-content;">
            <button type="button" onclick="voteForum(${f.id})" class="btn btn-outline btn-xs forum-vote-btn ${hasVoted ? 'voted' : ''}" title="${hasVoted ? 'Retirar o teu Up' : 'Dar 1 Up (máximo 1 por pessoa)'}">${hasVoted ? '▲ Apoiado' : '▲'} ${f.votes}</button>
            ${canDeletePost
              ? `<button type="button" onclick="deleteForumPost(${f.id})" class="btn btn-outline btn-xs btn-danger" title="Apagar tópico">✕</button>`
              : ''}
          </div>
        </div>
        <div class="forum-replies-box">
          ${repliesHtml}
          <form onsubmit="replyForum(event, ${f.id})" class="forum-reply-form">
            <input type="text" class="input" style="padding:8px 11px; font-size:13px;" placeholder="Escreve a tua resposta à dúvida..." required />
            <button type="submit" class="btn btn-primary btn-xs">Responder</button>
          </form>
        </div>
      </div>
    `;
  }).join('');
}

async function voteForum(id) {
  if (!currentUser?.email) return;
  const voterEmail = currentUser.email.trim().toLowerCase();

  const { data: existing, error: selErr } = await sb
    .from('forum_post_votes')
    .select('id')
    .eq('post_id', id)
    .eq('voter_email', voterEmail)
    .maybeSingle();

  if (selErr) {
    alert('Erro ao verificar o teu Up: ' + selErr.message);
    return;
  }

  let delta = 0;
  if (existing) {
    const { error: delErr } = await sb
      .from('forum_post_votes')
      .delete()
      .eq('id', existing.id);
    if (delErr) {
      alert('Erro ao remover o teu Up: ' + delErr.message);
      return;
    }
    delta = -1;
  } else {
    const { error: insErr } = await sb
      .from('forum_post_votes')
      .insert({
        post_id: id,
        voter_email: voterEmail
      });
    if (insErr) {
      alert('Cada pessoa só pode dar 1 Up por tópico no fórum.');
      await fetchForum();
      return;
    }
    delta = 1;
  }

  const { count, error: countErr } = await sb
    .from('forum_post_votes')
    .select('*', { count: 'exact', head: true })
    .eq('post_id', id);

  if (!countErr && typeof count === 'number') {
    await sb.from('forum_posts').update({ votes: Math.max(0, count) }).eq('id', id);
  } else {
    const post = allForumPosts.find(p => Number(p.id) === Number(id));
    const nextVotes = Math.max(0, Number(post?.votes ?? 0) + delta);
    await sb.from('forum_posts').update({ votes: nextVotes }).eq('id', id);
  }
  await fetchForum();
}

async function addForumPost(e) {
  e.preventDefault();
  const { error } = await sb.from('forum_posts').insert({
    title: document.getElementById('forum-title').value.trim(),
    body: document.getElementById('forum-body').value.trim(),
    author: currentUser.name,
    author_email: currentUser.email,
    votes: 1
  });

  if (error) {
    alert('Erro ao publicar dúvida: ' + error.message);
    return;
  }

  e.target.reset();
  toggleModal('modal-forum');
  await fetchForum();
}

async function replyForum(e, postId) {
  e.preventDefault();
  const input = e.target.querySelector('input');
  const text = input.value.trim();
  if (!text) return;

  const { error } = await sb.from('forum_replies').insert({
    post_id: postId,
    text,
    author: currentUser.name,
    author_email: currentUser.email
  });

  if (error) {
    alert('Erro ao responder: ' + error.message);
    return;
  }

  input.value = '';
  await fetchForum();
}

async function deleteForumReply(replyId) {
  await sb.from('forum_replies').delete().eq('id', replyId);
  await fetchForum();
}

function reportForumPostById(postId) {
  const f = allForumPosts.find(p => Number(p.id) === Number(postId));
  if (!f) return;
  openReportModal({
    target_type: 'forum_post',
    target_id: String(f.id),
    forum_post_id: f.id,
    reported_author: f.author || 'Utilizador',
    reported_email: f.author_email || '',
    snippet: `${f.title || ''}: ${f.body || ''}`
  });
}

async function deleteForumPost(postId) {
  await sb.from('forum_posts').delete().eq('id', postId);
  await fetchForum();
}

// =========================================================
// MEMBROS & ADMINISTRAÇÃO
// =========================================================
function getRoleBadgeClass(role) {
  const r = normalizeRole(role);
  if (r === 'THE STUBIEST') return 'badge-stubiest';
  if (r === 'The Premier') return 'badge-premier';
  if (r === 'Administrador') return 'badge-admin';
  if (r === 'Tutor' || r === 'Tutorando') return 'badge-tutor';
  if (r === 'Divino') return 'badge-stubiest';
  if (r === 'Professor' || r === 'Doutor' || r === 'Mestre') return 'badge-tutor';
  if (r === 'Veterano') return 'badge-veterano';
  if (r === 'Estudante') return 'badge-veterano';
  return 'badge-caloiro';
}

function getCommunityOrderScore(uOrRole) {
  const parts = parseUserRoleParts(uOrRole);
  if (parts.specialRole === 'THE STUBIEST') return 0;
  if (parts.specialRole === 'The Premier') return 1;
  if (parts.cargoType === 'Administrador') return 99;
  if (parts.cargoType === 'Tutor') return 2;
  if (parts.cargoType === 'Tutorando') {
    const lvlRank = {
      'Professor': 3,
      'Doutor': 4,
      'Mestre': 5,
      'Veterano': 6,
      'Estudante': 7,
      'Caloiro': 8
    };
    return lvlRank[parts.level] ?? 8;
  }
  const idx = ROLE_COMMUNITY_ORDER.indexOf(parts.displayRole);
  return idx === -1 ? 50 : idx;
}

async function fetchProfiles() {
  const { data, error } = await sb
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true });

  if (!error && Array.isArray(data)) {
    allProfiles = data.map(p => {
      try {
        const rawMeta = localStorage.getItem(`stub-role-meta-${p.id}`);
        if (rawMeta) {
          const parsedMeta = JSON.parse(rawMeta);
          return {
            ...p,
            academic_level: p.academic_level || parsedMeta.level,
            cargo_type: p.cargo_type || parsedMeta.cargoType,
            special_role: p.special_role || parsedMeta.specialRole
          };
        }
      } catch (_) {}
      return p;
    });
    const me = allProfiles.find(p => (p.email || '').toLowerCase() === currentUser.email);
    if (me) {
      const wasAdmin = isUserAdmin();
      currentUser.name = me.name;
      currentUser.cosmetic_theme = me.cosmetic_theme || 'default';
      currentUser.avatar_url = me.avatar_url || '';
      const localBannerKey = `stub-banner-${currentUser.email}`;
      const localSavedBanner = (() => { try { return localStorage.getItem(localBannerKey) || ''; } catch { return ''; } })();
      currentUser.banner_url = (me.banner_url && String(me.banner_url).trim()) || localSavedBanner || '';
      currentUser.avatar_frame = me.avatar_frame || 'auto';
      let localTitleMeta = {};
      try {
        localTitleMeta = JSON.parse(localStorage.getItem(`stub-title-meta-${currentUser.email}`) || '{}');
      } catch {}
      currentUser.active_title = me.active_title || localTitleMeta.active_title || 'auto';
      currentUser.creator_tag_variant = me.creator_tag_variant || localTitleMeta.creator_tag_variant || 'auto';
      currentUser.unlocked_frames = Array.isArray(me.unlocked_frames) ? me.unlocked_frames : [];
      currentUser.unlocked_themes = Array.isArray(me.unlocked_themes) ? me.unlocked_themes : [];
      if (!isThemeUnlocked(currentUser.cosmetic_theme, currentUser)) {
        currentUser.cosmetic_theme = 'default';
      }
      currentUser.coins = Number(me.coins ?? 50);
      const coinsEl = document.getElementById('stat-coins');
      if (coinsEl) coinsEl.textContent = `🪙 ${currentUser.coins}`;
      applyCosmeticTheme(currentUser.cosmetic_theme);
      currentUser.university = me.university || '';
      currentUser.academic_year = me.academic_year || '';
      currentUser.course = me.course || 'Ensino Superior';
      currentUser.status_text = me.status_text || '🟢 Disponível para estudar';
      currentUser.skills = me.skills || '';
      currentUser.bio = me.bio || '';
      currentUser.discord_tag = me.discord_tag || '';
      currentUser.github_url = me.github_url || '';
      currentUser.linkedin_url = me.linkedin_url || '';
      const prevRole = currentUser.role;
      currentUser.role = normalizeRole(me.role);
      syncUserHeaderUI();
      if (prevRole !== currentUser.role) {
        if (typeof syncProfileFrameSelectOptions === 'function') syncProfileFrameSelectOptions();
        if (typeof renderProfileFramesGrid === 'function') renderProfileFramesGrid();
        if (typeof updateProfilePreview === 'function') updateProfilePreview();
      }
      if (!wasAdmin && isUserAdmin()) {
        fetchReports();
        fetchGroups();
      }
    }
  }
  renderUsers();
  renderWalletTab();
}

function renderUsers() {
  const meEmail = (currentUser?.email || '').trim().toLowerCase();
  let myLocalBanner = '';
  try { myLocalBanner = meEmail ? (localStorage.getItem(`stub-banner-${meEmail}`) || '') : ''; } catch {}
  const activeProfiles = allProfiles
    .filter(u => !u.banned)
    .map(u => {
      const uEmail = (u.email || '').trim().toLowerCase();
      if (uEmail && uEmail === meEmail && !(u.banner_url && String(u.banner_url).trim()) && myLocalBanner) {
        return { ...u, banner_url: myLocalBanner };
      }
      return u;
    });
  if (document.getElementById('stat-users')) document.getElementById('stat-users').textContent = activeProfiles.length;
  renderDashboardWidgets();

  const memberSearchInput = document.getElementById('members-search');
  const memberRoleFilter = document.getElementById('members-role-filter');
  const mQuery = memberSearchInput ? memberSearchInput.value.trim().toLowerCase() : '';
  const mRole = memberRoleFilter ? memberRoleFilter.value : 'all';

  const visibleMembers = activeProfiles.filter(u => {
    const matchesRole = mRole === 'all' || (u.role || 'Estudante') === mRole;
    if (!matchesRole) return false;
    if (!mQuery) return true;
    return (
      (u.name || '').toLowerCase().includes(mQuery) ||
      (u.course || '').toLowerCase().includes(mQuery) ||
      (u.university || '').toLowerCase().includes(mQuery) ||
      (u.skills || '').toLowerCase().includes(mQuery) ||
      (u.bio || '').toLowerCase().includes(mQuery) ||
      (u.role || '').toLowerCase().includes(mQuery)
    );
  }).sort((a, b) => {
    const scoreDiff = getCommunityOrderScore(a.role) - getCommunityOrderScore(b.role);
    if (scoreDiff !== 0) return scoreDiff;
    return String(a.name || '').localeCompare(String(b.name || ''), 'pt');
  });

  const usersListEl = document.getElementById('users-list');
  if (visibleMembers.length === 0) {
    usersListEl.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">Nenhum membro encontrado com os filtros aplicados.</div>`;
  } else {
    usersListEl.innerHTML = visibleMembers.map(u => buildMemberCardHTML(u, false)).join('');
  }

  const searchInput = document.getElementById('admin-search');
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const filtered = allProfiles.filter(u =>
    (u.email || '').toLowerCase().includes(query) ||
    (u.name || '').toLowerCase().includes(query) ||
    (u.course || '').toLowerCase().includes(query)
  );

  document.getElementById('admin-users-list').innerHTML = filtered.map(u => {
    const isSelf = (u.email || '').toLowerCase() === currentUser.email;
    const isBanned = Boolean(u.banned);
    const parts = parseUserRoleParts(u);
    const summaryLabel = [
      parts.specialRole ? parts.specialRole : null,
      parts.cargoType,
      parts.level
    ].filter(Boolean).join(' · ');

    return `
      <div class="card user-row admin-user-card ${isBanned ? 'user-row-banned' : ''}">
        <div class="admin-user-meta">
          <div class="admin-user-title-line">
            <strong>${escapeHTML(u.name)}</strong>
            <span style="font-size:12px; color:var(--muted-fg);">(${escapeHTML(u.email)})</span>
            ${isBanned ? '<span class="badge badge-sm badge-banned">SUSPENSA</span>' : ''}
          </div>
          <div class="admin-user-subline">
            <strong>${escapeHTML(summaryLabel)}</strong> · ${escapeHTML(u.course || 'Ensino Superior')}
          </div>
        </div>
        <div class="admin-controls-clean">
          ${isSelf ? '<span style="font-size:12px; color:var(--muted-fg); font-weight:600;">A tua conta</span>' : `
            <div class="admin-control-cluster">
              <span class="admin-cluster-label">Nível</span>
              <select class="role-select" onchange="changeUserAcademicLevel('${escapeHTML(u.id)}', this.value, this)" title="Nível académico">
                ${ACADEMIC_LEVELS.map(lvl => `<option value="${escapeHTML(lvl)}" ${parts.level === lvl ? 'selected' : ''}>${escapeHTML(lvl)}</option>`).join('')}
              </select>
            </div>
            <div class="admin-control-cluster">
              <span class="admin-cluster-label">Cargo</span>
              <select class="role-select" onchange="changeUserCargoType('${escapeHTML(u.id)}', this.value, this)" title="Tipo de cargo">
                ${CARGO_TYPES.map(ct => `<option value="${escapeHTML(ct)}" ${parts.cargoType === ct ? 'selected' : ''}>${escapeHTML(ct)}</option>`).join('')}
              </select>
            </div>
            <div class="admin-control-cluster">
              <span class="admin-cluster-label">Destaque</span>
              <select class="role-select" onchange="changeUserSpecialRole('${escapeHTML(u.id)}', this.value)" title="Cargo especial">
                <option value="" ${parts.specialRole === '' ? 'selected' : ''}>Normal</option>
                <option value="The Premier" ${parts.specialRole === 'The Premier' ? 'selected' : ''}>The Premier</option>
                <option value="THE STUBIEST" ${parts.specialRole === 'THE STUBIEST' ? 'selected' : ''}>THE STUBIEST</option>
              </select>
            </div>
            <div class="admin-control-cluster">
              <span class="coin-pill">🪙 ${Number(u.coins ?? 50)}</span>
              <button type="button" onclick="adjustUserCoins('${escapeHTML(u.id)}', ${Number(u.coins ?? 50)}, 50)" class="btn btn-outline btn-xs" title="Adicionar +50 StubCoins">+50</button>
              <button type="button" onclick="adjustUserCoins('${escapeHTML(u.id)}', ${Number(u.coins ?? 50)}, -50)" class="btn btn-outline btn-xs btn-danger" title="Retirar até 50 StubCoins">-50</button>
              <button type="button" onclick="setExactUserCoins('${escapeHTML(u.id)}', ${Number(u.coins ?? 50)}, '${escapeHTML((u.email || '').toLowerCase())}')" class="btn btn-outline btn-xs" title="Definir valor exato de StubCoins">Editar</button>
            </div>
            <button type="button" onclick="toggleBanUser('${escapeHTML(u.id)}', ${isBanned})" class="btn btn-outline btn-xs ${isBanned ? 'btn-success' : 'btn-danger'}">
              ${isBanned ? 'Reativar' : 'Suspender'}
            </button>
            <button type="button" onclick="deleteUserPermanently('${escapeHTML(u.id)}', '${escapeHTML((u.email || '').toLowerCase())}', '${escapeHTML(u.name || 'Utilizador')}')" class="btn btn-outline btn-xs btn-danger" title="Excluir definitivamente todos os dados do utilizador">🗑️ Excluir</button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

async function persistUserRoleState(userId, nextParts) {
  const primaryRoleValue = nextParts.specialRole || (nextParts.cargoType !== 'Tutorando' ? nextParts.cargoType : nextParts.level);
  const { error } = await sb.from('profiles').update({ role: primaryRoleValue }).eq('id', userId);
  if (error) {
    alert('Erro ao atualizar cargo: ' + error.message);
    return false;
  }
  try {
    localStorage.setItem(`stub-role-meta-${userId}`, JSON.stringify(nextParts));
  } catch (_) {}

  const target = allProfiles.find(item => String(item.id) === String(userId));
  if (target) {
    target.role = primaryRoleValue;
    target.academic_level = nextParts.level;
    target.cargo_type = nextParts.cargoType;
    target.special_role = nextParts.specialRole;
  }
  if (currentUser && String(currentUser.id) === String(userId)) {
    currentUser.role = primaryRoleValue;
    currentUser.academic_level = nextParts.level;
    currentUser.cargo_type = nextParts.cargoType;
    currentUser.special_role = nextParts.specialRole;
    syncUserHeaderUI();
    if (typeof syncProfileFrameSelectOptions === 'function') syncProfileFrameSelectOptions();
    if (typeof renderProfileFramesGrid === 'function') renderProfileFramesGrid();
    if (typeof updateProfilePreview === 'function') updateProfilePreview();
  }
  renderUsers();
  renderConversationsList();
  broadcastLiveEvent('role-changed', { userId, newRole: primaryRoleValue, parts: nextParts });
  await fetchProfiles();
  return true;
}

async function changeUserAcademicLevel(userId, newLevel, selectEl = null) {
  if (!isUserAdmin()) return;
  const target = allProfiles.find(item => String(item.id) === String(userId));
  const cur = parseUserRoleParts(target || {});
  const nextLvl = normalizeAcademicLevel(newLevel);
  if (cur.cargoType === 'Tutor' && nextLvl === 'Caloiro') {
    alert('Aviso: Um Tutor nunca pode ter o nível Caloiro. Altera primeiro o tipo de cargo ou escolhe um nível a partir de Estudante.');
    if (selectEl) selectEl.value = cur.level;
    return;
  }
  await persistUserRoleState(userId, { ...cur, level: nextLvl });
}

async function changeUserCargoType(userId, newCargoType, selectEl = null) {
  if (!isUserAdmin()) return;
  const target = allProfiles.find(item => String(item.id) === String(userId));
  const cur = parseUserRoleParts(target || {});
  const nextCargo = normalizeCargoType(newCargoType);
  if (nextCargo === 'Tutor' && cur.level === 'Caloiro') {
    alert('Aviso: Não podes promover um Caloiro a Tutor. Promove primeiro o utilizador para Estudante ou nível superior.');
    if (selectEl) selectEl.value = cur.cargoType;
    return;
  }
  const nextLevel = (nextCargo === 'Administrador' && cur.level === 'Caloiro') ? 'Divino' : cur.level;
  await persistUserRoleState(userId, { ...cur, level: nextLevel, cargoType: nextCargo });
}

async function changeUserSpecialRole(userId, newSpecial) {
  if (!isUserAdmin()) return;
  const target = allProfiles.find(item => String(item.id) === String(userId));
  const cur = parseUserRoleParts(target || {});
  const nextSpecial = normalizeSpecialRole(newSpecial);
  await persistUserRoleState(userId, { ...cur, specialRole: nextSpecial });
}

async function changeUserRole(userId, newRole) {
  if (!isUserAdmin()) return;
  const target = allProfiles.find(item => String(item.id) === String(userId));
  const cur = parseUserRoleParts(target || {});
  const low = String(newRole || '').trim().toLowerCase();
  if ((low === 'tutor') && cur.level === 'Caloiro') {
    alert('Aviso: Não podes promover um Caloiro a Tutor.');
    renderUsers();
    return;
  }
  const parsed = parseUserRoleParts(newRole);
  await persistUserRoleState(userId, {
    level: parsed.level || cur.level,
    cargoType: parsed.cargoType || cur.cargoType,
    specialRole: parsed.specialRole || ''
  });
}

async function deleteUserPermanently(userId, userEmail = '', userName = 'Utilizador') {
  if (!isUserAdmin()) {
    alert('Apenas administradores podem excluir utilizadores definitivamente.');
    return;
  }
  const cleanEmail = String(userEmail || '').trim().toLowerCase();
  if (currentUser && (String(currentUser.id) === String(userId) || (cleanEmail && cleanEmail === String(currentUser.email || '').toLowerCase()))) {
    alert('Não podes excluir a tua própria conta de administrador por aqui.');
    return;
  }

  const confirmed = confirm(
    `ATENÇÃO: Excluir definitivamente "${userName}" (${cleanEmail || userId})?\n\n` +
    `Esta ação remove permanentemente o perfil e os dados associados (materiais, tópicos, respostas, mensagens privadas, participações em grupos, votos, denúncias e histórico de moedas) e não pode ser desfeita.`
  );
  if (!confirmed) return;

  try {
    const safeDeleteByEq = async (table, col, val) => {
      if (!val) return;
      try {
        await sb.from(table).delete().eq(col, val);
      } catch (_) {}
    };

    if (cleanEmail) {
      await safeDeleteByEq('forum_post_votes', 'user_email', cleanEmail);
      await safeDeleteByEq('group_messages', 'sender_email', cleanEmail);
      await safeDeleteByEq('group_members', 'member_email', cleanEmail);
      try {
        await sb.from('private_messages').delete().or(`sender_email.eq.${cleanEmail},recipient_email.eq.${cleanEmail}`);
      } catch (_) {}
      await safeDeleteByEq('forum_replies', 'author_email', cleanEmail);
      await safeDeleteByEq('forum_posts', 'author_email', cleanEmail);
      await safeDeleteByEq('materials', 'author_email', cleanEmail);
      try {
        await sb.from('coin_transactions').delete().or(`sender_email.eq.${cleanEmail},recipient_email.eq.${cleanEmail}`);
      } catch (_) {}
      await safeDeleteByEq('reports', 'reporter_email', cleanEmail);
    }

    const { data: deletedRows, error: profErr } = await sb
      .from('profiles')
      .delete()
      .eq('id', userId)
      .select('id');

    if (profErr) {
      alert('Erro ao excluir perfil do utilizador: ' + profErr.message);
      return;
    }

    if (!Array.isArray(deletedRows) || deletedRows.length === 0) {
      const { data: adminCheck } = await sb.rpc('is_admin');
      alert(
        `Não foi possível apagar o perfil na base de dados (0 linhas removidas). ` +
        `Estado is_admin() na BD: ${String(adminCheck)}. ` +
        `Executa a política de DELETE em public.profiles no SQL Editor do Supabase e confirma se o utilizador existe em public.profiles.`
      );
      await fetchProfiles();
      return;
    }

    try {
      localStorage.removeItem(`stub-role-meta-${userId}`);
      if (cleanEmail) localStorage.removeItem(`stub-banner-${cleanEmail}`);
    } catch (_) {}

    allProfiles = allProfiles.filter(p => String(p.id) !== String(userId));
    broadcastLiveEvent('role-changed', { userId, deleted: true });
    await Promise.all([
      fetchProfiles(),
      fetchMaterials(),
      fetchForum(),
      fetchGroups(),
      fetchReports()
    ]);
    renderConversationsList();
    alert(`Os dados de "${userName}" foram excluídos definitivamente.`);
  } catch (err) {
    alert('Erro ao excluir utilizador: ' + (err?.message || err));
  }
}



async function adjustUserCoins(userId, currentCoins, delta) {
  if (!isUserAdmin()) return;
  const prev = Number(currentCoins || 0);
  const nextCoins = Math.max(0, prev + Number(delta || 0));
  const actualDelta = nextCoins - prev;
  const targetProf = allProfiles.find(p => String(p.id) === String(userId));
  const { error } = await sb.from('profiles').update({ coins: nextCoins }).eq('id', userId);
  if (error) {
    alert('Erro ao atualizar StubCoins: ' + error.message);
    return;
  }
  if (currentUser && String(currentUser.id) === String(userId)) {
    currentUser.coins = nextCoins;
  }
  if (actualDelta !== 0) {
    await recordCoinTransaction({
      sender_email: currentUser.email,
      recipient_email: targetProf?.email || '',
      amount: actualDelta,
      tx_type: 'admin_adjust',
      description: actualDelta > 0
        ? `Administrador adicionou +${actualDelta} StubCoins`
        : `Administrador retirou ${actualDelta} StubCoins`
    });
  }
  await fetchProfiles();
  await fetchCoinTransactions();
}

async function toggleBanUser(userId, currentBanned) {
  await sb.from('profiles').update({ banned: !currentBanned }).eq('id', userId);
  await fetchProfiles();
  renderConversationsList();
}

async function clearAllContent() {
  if (!isUserAdmin()) return;
  await sb.from('forum_replies').delete().neq('id', 0);
  await sb.from('forum_posts').delete().neq('id', 0);
  await sb.from('materials').delete().neq('id', 0);
  await Promise.all([fetchMaterials(), fetchForum()]);
}

// =========================================================
// SISTEMA DE REPORT + CONTEXTO COMPLETO PARA O ADMINISTRADOR
// =========================================================
function openReportModal(payload) {
  pendingReportPayload = payload;
  document.getElementById('report-target-preview').textContent =
    `Conteúdo de ${payload.reported_author}: "${payload.snippet.slice(0, 120)}"`;
  document.getElementById('report-notes').value = '';
  toggleModal('modal-report');
}

async function submitReport(e) {
  e.preventDefault();
  if (!pendingReportPayload || !currentUser) return;

  const reason = document.getElementById('report-reason').value;
  const notes = document.getElementById('report-notes').value.trim();
  const fullReason = notes ? `${reason} — ${notes}` : reason;

  const { error } = await sb.from('reports').insert({
    reporter_email: currentUser.email,
    reporter_name: currentUser.name,
    target_type: pendingReportPayload.target_type,
    target_id: String(pendingReportPayload.target_id),
    group_id: pendingReportPayload.group_id || null,
    peer_email: pendingReportPayload.peer_email || null,
    forum_post_id: pendingReportPayload.forum_post_id || null,
    reported_author: pendingReportPayload.reported_author,
    reported_email: pendingReportPayload.reported_email || pendingReportPayload.peer_email || null,
    snippet: pendingReportPayload.snippet.slice(0, 240),
    reason: fullReason,
    status: 'pendente'
  });

  if (error) {
    alert('Erro ao enviar denúncia: ' + error.message);
    return;
  }

  pendingReportPayload = null;
  toggleModal('modal-report');
  alert('Denúncia enviada ao administrador.');
  if (isUserAdmin()) {
    await fetchReports();
  }
}

async function fetchReports() {
  if (!isUserAdmin()) return;
  const { data, error } = await sb
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });

  if (!error && Array.isArray(data)) {
    allReports = data;
  }
  renderReportsBadgeAndList();
}

function renderReportsBadgeAndList() {
  const pendingCount = allReports.filter(r => r.status !== 'resolvido').length;
  const badge = document.getElementById('admin-report-badge');
  if (badge) {
    badge.textContent = String(pendingCount);
    badge.classList.toggle('hidden', pendingCount === 0);
  }

  const listEl = document.getElementById('admin-reports-list');
  if (!listEl) return;

  if (allReports.length === 0) {
    listEl.innerHTML = `<div class="empty-state">Sem denúncias registadas até ao momento.</div>`;
    return;
  }

  listEl.innerHTML = allReports.map(rep => {
    const isResolved = rep.status === 'resolvido';
    const typeLabel = {
      group_message: 'Mensagem de Grupo',
      private_message: 'Mensagem Privada',
      forum_post: 'Tópico do Fórum',
      forum_reply: 'Resposta do Fórum'
    }[rep.target_type] || rep.target_type;

    return `
      <div class="card report-card ${isResolved ? 'resolved' : ''}">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
          <div>
            <span class="badge ${isResolved ? '' : 'badge-banned'}" style="margin-bottom:6px;">
              ${isResolved ? 'Resolvida' : 'Pendente'} · ${escapeHTML(typeLabel)}
            </span>
            <div><strong>Motivo:</strong> ${escapeHTML(rep.reason)}</div>
            <span style="font-size:12px; color:var(--muted-fg);">
              Reportado por <strong>${escapeHTML(rep.reporter_name)}</strong> (${escapeHTML(rep.reporter_email)}) · Autor visado: <strong>${escapeHTML(rep.reported_author)}</strong>
            </span>
          </div>
          <div class="header-actions">
            <button type="button" onclick="inspectReportContext(${rep.id})" class="btn btn-primary btn-xs">
              🔍 Ver conversa completa
            </button>
            <button type="button" onclick="jumpToReportedTarget(${rep.id})" class="btn btn-outline btn-xs">
              Ir para o local
            </button>
            ${!isResolved
              ? `<button type="button" onclick="resolveReport(${rep.id})" class="btn btn-outline btn-xs btn-success">Marcar resolvido</button>`
              : `<button type="button" onclick="deleteReport(${rep.id})" class="btn btn-outline btn-xs btn-danger">🗑️ Eliminar</button>`}
          </div>
        </div>
        <div class="report-snippet">"${escapeHTML(rep.snippet)}"</div>
      </div>
    `;
  }).join('');
}

async function resolveReport(reportId) {
  await sb.from('reports').update({ status: 'resolvido' }).eq('id', reportId);
  await fetchReports();
}

async function deleteReport(reportId) {
  if (!isUserAdmin()) return;
  const { error } = await sb.from('reports').delete().eq('id', reportId);
  if (error) {
    alert('Erro ao eliminar denúncia: ' + error.message);
    return;
  }
  await fetchReports();
}


// Modal de contexto completo para o administrador (todas as mensagens do grupo, da DM ou do tópico)
async function inspectReportContext(reportId) {
  const rep = allReports.find(r => Number(r.id) === Number(reportId));
  if (!rep || !isUserAdmin()) return;

  const titleEl = document.getElementById('context-modal-title');
  const subEl = document.getElementById('context-modal-sub');
  const box = document.getElementById('context-messages-box');
  const jumpBtn = document.getElementById('context-jump-btn');

  jumpBtn.onclick = () => {
    toggleModal('modal-report-context');
    jumpToReportedTarget(rep.id);
  };

  box.innerHTML = `<div class="msg msg-ai">A carregar todo o histórico da conversa...</div>`;
  toggleModal('modal-report-context');

  if (rep.target_type === 'group_message' && rep.group_id) {
    if (allGroups.length === 0) await fetchGroups();
    const grp = allGroups.find(g => Number(g.id) === Number(rep.group_id));
    titleEl.textContent = `🔍 Contexto no Grupo: ${grp ? grp.name : '#' + rep.group_id}`;
    subEl.textContent = `Histórico completo do grupo (mensagem reportada destacada a vermelho)`;

    const { data, error } = await sb
      .from('group_messages')
      .select('*')
      .eq('group_id', rep.group_id)
      .order('created_at', { ascending: true });

    if (error) {
      box.innerHTML = `<div class="msg msg-ai">Erro ao obter mensagens do grupo: ${escapeHTML(error.message)}</div>`;
      return;
    }
    if (!data || data.length === 0) {
      box.innerHTML = `<div class="msg msg-ai">Não existem mensagens registadas neste grupo (ou foram apagadas).</div>`;
      return;
    }

    box.innerHTML = data.map(m => {
      const isTarget = String(m.id) === String(rep.target_id);
      const timeStr = m.created_at
        ? new Date(m.created_at).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
        : '';
      return `
        <div class="msg msg-ai ${isTarget ? 'msg-reported-focus' : ''}" style="max-width:92%;">
          <span class="msg-author">${escapeHTML(m.sender_name || m.sender_email)} (${escapeHTML(m.sender_email)}) ${isTarget ? '· 🚨 MENSAGEM REPORTADA' : ''}</span>
          <div>${escapeHTML(m.text)}</div>
          <div class="msg-footer"><span>${timeStr}</span></div>
        </div>
      `;
    }).join('');
    const targetEl = box.querySelector('.msg-reported-focus');
    if (targetEl) targetEl.scrollIntoView({ block: 'center' });
    return;
  }

  if (rep.target_type === 'private_message') {
    const userA = (rep.reporter_email || '').trim().toLowerCase();
    const userB = (rep.reported_email || rep.peer_email || '').trim().toLowerCase();
    titleEl.textContent = `🔍 Conversa Privada (1-para-1)`;
    subEl.textContent = `Entre ${getProfileNameByEmail(userA)} (${userA}) e ${getProfileNameByEmail(userB)} (${userB})`;

    const { data: rawData, error } = await sb
      .from('private_messages')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      box.innerHTML = `<div class="msg msg-ai">Erro ao carregar histórico privado: ${escapeHTML(error.message)}</div>`;
      return;
    }

    const data = (rawData || []).filter(m => {
      const s = (m.sender_email || '').trim().toLowerCase();
      const r = (m.recipient_email || '').trim().toLowerCase();
      return (s === userA && r === userB) || (s === userB && r === userA);
    });

    if (data.length === 0) {
      box.innerHTML = `<div class="msg msg-ai">Sem histórico encontrado entre ${escapeHTML(userA)} e ${escapeHTML(userB)}.</div>`;
      return;
    }

    box.innerHTML = data.map(m => {
      const isTarget = String(m.id) === String(rep.target_id);
      const senderLower = (m.sender_email || '').toLowerCase();
      const timeStr = m.created_at
        ? new Date(m.created_at).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
        : '';
      return `
        <div class="msg msg-ai ${isTarget ? 'msg-reported-focus' : ''}" style="max-width:92%;">
          <span class="msg-author">${escapeHTML(getProfileNameByEmail(senderLower))} (${escapeHTML(senderLower)}) ${isTarget ? '· 🚨 MENSAGEM REPORTADA' : ''}</span>
          <div>${escapeHTML(m.text)}</div>
          <div class="msg-footer"><span>${timeStr}</span></div>
        </div>
      `;
    }).join('');
    const targetEl = box.querySelector('.msg-reported-focus');
    if (targetEl) targetEl.scrollIntoView({ block: 'center' });
    return;
  }

  // Fórum (tópico + todas as respostas)
  const postId = Number(rep.forum_post_id || rep.target_id);
  const post = allForumPosts.find(p => Number(p.id) === postId);
  titleEl.textContent = `🔍 Tópico do Fórum`;
  subEl.textContent = post ? post.title : `Tópico #${postId}`;

  if (!post) {
    box.innerHTML = `<div class="msg msg-ai">Este tópico já foi removido.</div>`;
    return;
  }

  const isPostTarget = rep.target_type === 'forum_post' && String(post.id) === String(rep.target_id);
  let html = `
    <div class="msg msg-ai ${isPostTarget ? 'msg-reported-focus' : ''}" style="max-width:95%;">
      <span class="msg-author">Tópico original por ${escapeHTML(post.author)} ${isPostTarget ? '· 🚨 REPORTADO' : ''}</span>
      <strong>${escapeHTML(post.title)}</strong>
      <div style="margin-top:4px;">${escapeHTML(post.body)}</div>
    </div>
  `;

  for (const r of (post.replies || [])) {
    const isReplyTarget = rep.target_type === 'forum_reply' && String(r.id) === String(rep.target_id);
    html += `
      <div class="msg msg-ai ${isReplyTarget ? 'msg-reported-focus' : ''}" style="max-width:92%;">
        <span class="msg-author">Resposta de ${escapeHTML(r.author)} ${isReplyTarget ? '· 🚨 REPORTADO' : ''}</span>
        <div>${escapeHTML(r.text)}</div>
      </div>
    `;
  }
  box.innerHTML = html;
}

async function jumpToReportedTarget(reportId) {
  const rep = allReports.find(r => Number(r.id) === Number(reportId));
  if (!rep) return;

  if (rep.target_type === 'group_message' && rep.group_id) {
    chatMode = 'groups';
    activeGroupId = Number(rep.group_id);
    highlightedTargetId = `group-msg-${rep.target_id}`;
    switchTab('mensagens');
    renderConversationsList();
    await renderActiveChat();
  } else if (rep.target_type === 'private_message') {
    const userA = (rep.reporter_email || '').toLowerCase();
    const userB = (rep.reported_email || rep.peer_email || '').toLowerCase();
    chatMode = 'dms';
    activeDmEmail = userB;
    adminInspectingPair = { userA, userB };
    highlightedTargetId = `dm-msg-${rep.target_id}`;
    switchTab('mensagens');
    renderConversationsList();
    await renderActiveChat();
  } else if (rep.target_type === 'forum_post' || rep.target_type === 'forum_reply') {
    highlightedTargetId = rep.target_type === 'forum_post'
      ? `forum_post-${rep.forum_post_id || rep.target_id}`
      : `forum_reply-${rep.target_id}`;
    switchTab('forum');
    await fetchForum();
    const el = document.getElementById(
      rep.target_type === 'forum_post'
        ? `forum-post-${rep.forum_post_id || rep.target_id}`
        : `forum-reply-${rep.target_id}`
    );
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  setTimeout(() => {
    highlightedTargetId = null;
  }, 5000);
}

// =========================================================
// TUTORIA IA
// =========================================================
function initAiChat() {
  const box = document.getElementById('ai-chat-messages');
  if (box.innerHTML.trim() !== '') return;
  box.innerHTML = `<div class="msg msg-ai"><strong>✨ Assistente stub.</strong><br />Olá, ${escapeHTML(currentUser.name)}. Indica um conceito ou unidade curricular para organizarmos um resumo ou plano de revisão.</div>`;
}

function sendAiMessage(e) {
  e.preventDefault();
  const input = document.getElementById('ai-chat-input');
  const text = input.value.trim();
  if (!text) return;

  const box = document.getElementById('ai-chat-messages');
  box.innerHTML += `<div class="msg msg-me">${escapeHTML(text)}</div>`;
  input.value = '';
  box.scrollTop = box.scrollHeight;

  setTimeout(() => {
    box.innerHTML += `<div class="msg msg-ai"><strong>✨ Assistente stub.</strong><br />Para rever <em>"${escapeHTML(text)}"</em>: começa pela definição formal, identifica as condições de aplicação e resolve dois exercícios com níveis de dificuldade crescentes.</div>`;
    box.scrollTop = box.scrollHeight;
  }, 400);
}

// =========================================================
// MENSAGENS ESTILO APP: GRUPOS (ABERTOS / PRIVADOS) + DMs
// =========================================================
async function fetchGroups() {
  const { data, error } = await sb
    .from('chat_groups')
    .select('*')
    .order('created_at', { ascending: true });

  const { data: membersRows } = await sb
    .from('group_members')
    .select('*');

  if (!error && Array.isArray(data)) {
    const byGroup = {};
    if (Array.isArray(membersRows)) {
      for (const m of membersRows) {
        if (!byGroup[m.group_id]) byGroup[m.group_id] = [];
        byGroup[m.group_id].push(m);
      }
    }
    allGroups = data.map(g => ({
      ...g,
      members: byGroup[g.id] || []
    }));
    if (allGroups.length > 0 && !activeGroupId) {
      activeGroupId = allGroups[0].id;
    } else if (activeGroupId && !allGroups.some(g => Number(g.id) === Number(activeGroupId))) {
      activeGroupId = allGroups[0]?.id || null;
    }
    renderDashboardWidgets();
  }
}

async function fetchGroupMembers(groupId) {
  const { data, error } = await sb
    .from('group_members')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: true });

  if (!error && Array.isArray(data)) {
    activeGroupMembers = data;
  } else {
    activeGroupMembers = [];
  }
}

function syncCreateGroupButtonState() {
  const btn = document.getElementById('new-group-btn');
  if (!btn) return;
  const blocked = isUserCaloiro();
  btn.title = blocked
    ? 'Apenas utilizadores com cargo superior a Caloiro podem criar grupos.'
    : 'Criar novo grupo de estudo';
}

function openCreateGroupModal() {
  if (!canCreateGroup()) {
    alert('Como tens o cargo de Caloiro, ainda não podes criar grupos. Mais tarde poderás subir de cargo na plataforma.');
    return;
  }
  document.getElementById('group-visibility').value = 'open';
  toggleGroupMemberPicker();
  renderCreateGroupMemberCheckboxes();
  toggleModal('modal-group');
}

function toggleGroupMemberPicker() {
  const isPrivate = document.getElementById('group-visibility').value === 'private';
  document.getElementById('group-members-picker-wrap').classList.toggle('hidden', !isPrivate);
}

function renderCreateGroupMemberCheckboxes() {
  const container = document.getElementById('create-group-members-list');
  const me = (currentUser?.email || '').toLowerCase();
  const others = allProfiles.filter(u => (u.email || '').toLowerCase() !== me && !u.banned);

  if (others.length === 0) {
    container.innerHTML = `<span style="font-size:12px; color:var(--muted-fg);">Ainda não existem outros membros registados.</span>`;
    return;
  }

  container.innerHTML = others.map(u => {
    const emailLower = (u.email || '').toLowerCase();
    return `
      <label class="member-check-row">
        <span class="member-check-left">
          <input type="checkbox" name="new-group-member" value="${escapeHTML(emailLower)}" />
          <span><strong>${escapeHTML(u.name)}</strong> <span style="font-size:11px; color:var(--muted-fg);">(${escapeHTML(u.course || 'Estudante')})</span></span>
        </span>
      </label>
    `;
  }).join('');
}

var isCreatingGroup = false;

async function createChatGroup(e) {
  e.preventDefault();
  if (isCreatingGroup) return;
  if (!canCreateGroup()) {
    alert('Como tens o cargo de Caloiro, ainda não podes criar grupos.');
    return;
  }

  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const name = document.getElementById('group-name').value.trim();
  const subject = document.getElementById('group-subject').value.trim() || 'Geral';
  const description = document.getElementById('group-desc').value.trim();
  const isPrivate = document.getElementById('group-visibility').value === 'private';
  if (!name) return;

  isCreatingGroup = true;
  if (submitBtn) submitBtn.disabled = true;

  try {
    const { data: sessionData } = await sb.auth.getSession();
    const authUser = sessionData?.session?.user || null;
    if (authUser && typeof ensureProfileRow === 'function') {
      await ensureProfileRow(authUser);
    }
    const me = (authUser?.email || currentUser?.email || '').trim().toLowerCase();

    const insertPayload = {
      name,
      subject,
      description,
      is_private: isPrivate,
      created_by: me
    };

    let createdGroup = null;
    const { data: insertedSingle, error: singleErr } = await sb
      .from('chat_groups')
      .insert(insertPayload)
      .select()
      .single();

    if (singleErr) {
      const { error: plainErr } = await sb
        .from('chat_groups')
        .insert(insertPayload);

      if (plainErr) {
        const extra = [plainErr.code, plainErr.details, plainErr.hint].filter(Boolean).join(' | ');
        alert('Erro ao criar grupo: ' + plainErr.message + (extra ? '\n(' + extra + ')' : ''));
        return;
      }

      const { data: fetchedGroups } = await sb
        .from('chat_groups')
        .select('*')
        .eq('created_by', me)
        .order('created_at', { ascending: false })
        .limit(1);

      createdGroup = (fetchedGroups && fetchedGroups[0]) || null;
    } else {
      createdGroup = insertedSingle;
    }

    if (createdGroup) {
      const selectedEmails = isPrivate
        ? Array.from(document.querySelectorAll('input[name="new-group-member"]:checked'))
            .map(cb => cb.value.trim().toLowerCase())
            .filter(Boolean)
        : [];

      const uniqueMembers = Array.from(new Set([me, ...selectedEmails].filter(Boolean)));
      const rows = uniqueMembers.map(memberEmail => ({
        group_id: createdGroup.id,
        member_email: memberEmail,
        added_by: me
      }));

      if (rows.length > 0) {
        const { error: membersError } = await sb
          .from('group_members')
          .upsert(rows, { onConflict: 'group_id,member_email', ignoreDuplicates: true });

        if (membersError) {
          alert('Grupo criado, mas ocorreu um erro ao adicionar membros: ' + membersError.message);
        }
      }
      activeGroupId = createdGroup.id;
    }

    form.reset();
    toggleModal('modal-group');
    chatMode = 'groups';
    await fetchGroups();
    renderConversationsList();
    await renderActiveChat();
  } finally {
    isCreatingGroup = false;
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function openManageGroupMembersModal() {
  const grp = allGroups.find(g => Number(g.id) === Number(activeGroupId));
  if (!grp) return;

  await fetchGroupMembers(grp.id);
  const me = currentUser.email.toLowerCase();
  const canManage = isUserAdmin() || (grp.created_by || '').toLowerCase() === me;

  document.getElementById('manage-members-title').textContent = `👥 Membros · ${grp.name}`;
  const privacyBox = document.getElementById('manage-group-privacy-box');
  privacyBox.classList.toggle('hidden', !canManage);
  if (canManage) {
    document.getElementById('edit-group-visibility').value = grp.is_private ? 'private' : 'open';
  }

  renderManageGroupMembersList(grp, canManage);
  toggleModal('modal-group-members');
}

function renderManageGroupMembersList(grp, canManage) {
  const listEl = document.getElementById('manage-group-members-list');
  const creatorEmail = (grp.created_by || '').toLowerCase();
  const memberSet = new Set(activeGroupMembers.map(m => (m.member_email || '').toLowerCase()));
  memberSet.add(creatorEmail);

  const activeUsers = allProfiles.filter(u => !u.banned);

  if (!grp.is_private && !canManage) {
    listEl.innerHTML = `<div style="padding:10px; font-size:13px; color:var(--muted-fg);">Este grupo é <strong>🌐 Aberto</strong> — qualquer membro registado pode participar nas mensagens.</div>`;
    return;
  }

  listEl.innerHTML = activeUsers.map(u => {
    const emailLower = (u.email || '').toLowerCase();
    const isCreator = emailLower === creatorEmail;
    const isMember = memberSet.has(emailLower);

    if (!canManage && !isMember) return '';

    return `
      <div class="member-check-row" style="cursor:default;">
        <div>
          <strong>${escapeHTML(u.name)}</strong>
          ${isCreator ? '<span class="badge badge-sm">Criador</span>' : ''}
          <div style="font-size:11px; color:var(--muted-fg);">${escapeHTML(emailLower)}</div>
        </div>
        ${canManage && !isCreator
          ? `<button type="button" onclick="toggleGroupMemberMembership(${grp.id}, '${escapeHTML(emailLower)}', ${isMember})" class="btn btn-outline btn-xs ${isMember ? 'btn-danger' : 'btn-success'}">
              ${isMember ? 'Remover' : '+ Adicionar'}
            </button>`
          : `<span style="font-size:11px; color:var(--muted-fg);">${isMember ? 'Membro' : ''}</span>`}
      </div>
    `;
  }).join('');
}

async function toggleGroupMemberMembership(groupId, memberEmail, currentlyMember) {
  const me = (currentUser?.email || '').trim().toLowerCase();
  let grp = allGroups.find(g => Number(g.id) === Number(groupId));
  let canManage = Boolean(grp) && (isUserAdmin() || (grp.created_by || '').trim().toLowerCase() === me);
  if (!canManage) {
    alert('Apenas o criador do grupo ou um administrador podem adicionar ou remover membros.');
    return;
  }
  if (currentlyMember) {
    await sb
      .from('group_members')
      .delete()
      .eq('group_id', groupId)
      .ilike('member_email', memberEmail);
  } else {
    await sb.from('group_members').insert({
      group_id: groupId,
      member_email: memberEmail,
      added_by: me
    });
  }
  await fetchGroupMembers(groupId);
  grp = allGroups.find(g => Number(g.id) === Number(groupId));
  if (grp) {
    canManage = isUserAdmin() || (grp.created_by || '').toLowerCase() === me;
    renderManageGroupMembersList(grp, canManage);
  }
}

async function buyAvatarFrame(frameKey) {
  const shopItem = SHOP_AVATAR_FRAMES.find(f => f.key === frameKey);
  if (!shopItem) return;
  await buyShopFrame(frameKey, shopItem.price);
  if (typeof renderProfileTitlesGrid === 'function') renderProfileTitlesGrid();
  renderProfileFramesGrid();
  syncProfileFrameSelectOptions(frameKey);
  updateProfilePreview();
}

async function updateActiveGroupPrivacy(value) {
  if (!activeGroupId) return;
  const isPrivate = value === 'private';
  await sb.from('chat_groups').update({ is_private: isPrivate }).eq('id', activeGroupId);
  await fetchGroups();
  renderConversationsList();
  await renderActiveChat();
}

async function deleteActiveGroup() {
  if (!activeGroupId) return;
  const grp = allGroups.find(g => Number(g.id) === Number(activeGroupId));
  if (!grp) return;
  const meLower = (currentUser?.email || '').trim().toLowerCase();
  const canDelete = isUserAdmin() || (grp.created_by || '').trim().toLowerCase() === meLower;
  if (!canDelete) {
    alert('Apenas o criador do grupo ou um administrador podem apagar este grupo.');
    return;
  }

  const { error } = await sb.from('chat_groups').delete().eq('id', activeGroupId);
  if (error) {
    alert('Erro ao apagar grupo: ' + error.message);
    return;
  }
  activeGroupId = null;
  await fetchGroups();
  renderConversationsList();
  await renderActiveChat();
}

function setChatMode(mode) {
  chatMode = mode === 'dms' ? 'dms' : 'groups';
  adminInspectingPair = null;
  document.getElementById('mode-btn-groups').classList.toggle('active', chatMode === 'groups');
  document.getElementById('mode-btn-dms').classList.toggle('active', chatMode === 'dms');
  renderConversationsList();
  renderActiveChat();
}

function renderConversationsList() {
  const listEl = document.getElementById('chat-conversations-list');
  if (!listEl || !currentUser) return;

  if (chatMode === 'groups') {
    const searchBar = document.getElementById('groups-search-bar');
    const adminFilterWrap = document.getElementById('admin-my-groups-filter-wrap');
    const searchInput = document.getElementById('group-search-input');
    const adminOnlyCheckbox = document.getElementById('admin-only-my-groups');
    if (searchBar) searchBar.classList.remove('hidden');
    const isAdm = Boolean(isUserAdmin());
    if (adminFilterWrap) adminFilterWrap.classList.toggle('hidden', !isAdm);

    if (allGroups.length === 0) {
      listEl.innerHTML = `<div class="empty-state" style="padding:18px;">Ainda não há grupos disponíveis. Clica em <strong>"+ Novo grupo"</strong> para criar um.</div>`;
      return;
    }

    const meLower = (currentUser.email || '').trim().toLowerCase();
    const queryNorm = normalizeTextSimple(searchInput?.value || '');
    const onlyMyAdminGroups = isAdm && Boolean(adminOnlyCheckbox?.checked);

    let filteredGroups = [...allGroups];
    if (onlyMyAdminGroups) {
      filteredGroups = filteredGroups.filter(g => {
        const isGeneralGroup = !Boolean(g.is_private);
        const isCreator = (g.created_by || '').trim().toLowerCase() === meLower;
        const isMember = Array.isArray(g.members) && g.members.some(m => (m.member_email || '').trim().toLowerCase() === meLower);
        return isGeneralGroup || isCreator || isMember;
      });
    }
    if (queryNorm) {
      filteredGroups = filteredGroups.filter(g =>
        normalizeTextSimple(g.name || '').includes(queryNorm) ||
        normalizeTextSimple(g.subject || '').includes(queryNorm) ||
        normalizeTextSimple(g.description || '').includes(queryNorm)
      );
    }

    if (filteredGroups.length === 0) {
      listEl.innerHTML = `<div class="empty-state" style="padding:18px;">Nenhum grupo corresponde aos filtros atuais.</div>`;
      return;
    }

    listEl.innerHTML = filteredGroups.map(g => {
      const isSelected = Number(g.id) === Number(activeGroupId);
      const lockIcon = g.is_private ? '🔒' : '🌐';
      return `
        <button type="button" onclick="selectGroup(${g.id})" class="conv-item ${isSelected ? 'active' : ''}">
          <div>
            <span class="conv-name">${lockIcon} ${escapeHTML(g.name)}</span>
            <span class="conv-sub">${escapeHTML(g.subject || 'Grupo')} · ${g.is_private ? 'Privado' : 'Aberto'}</span>
          </div>
        </button>
      `;
    }).join('');
    return;
  }

  const searchBar = document.getElementById('groups-search-bar');
  if (searchBar) searchBar.classList.add('hidden');

  const others = allProfiles.filter(u => (u.email || '').toLowerCase() !== currentUser.email && !u.banned);
  if (others.length === 0) {
    listEl.innerHTML = `<div class="empty-state" style="padding:18px;">Sem outros membros ativos para conversa privada.</div>`;
    return;
  }

  if (!activeDmEmail || !others.some(u => (u.email || '').toLowerCase() === activeDmEmail)) {
    activeDmEmail = (others[0].email || '').toLowerCase();
  }

  listEl.innerHTML = others.map(u => {
    const emailLower = (u.email || '').toLowerCase();
    const isSelected = emailLower === activeDmEmail;
    return `
      <button type="button" onclick="selectDmRecipient('${escapeHTML(emailLower)}')" class="conv-item ${isSelected ? 'active' : ''}">
        <div>
          <span class="conv-name">${escapeHTML(u.name)}</span>
          <span class="conv-sub">${escapeHTML(u.course || 'Ensino Superior')}</span>
        </div>
      </button>
    `;
  }).join('');
}

function selectGroup(groupId) {
  chatMode = 'groups';
  adminInspectingPair = null;
  activeGroupId = Number(groupId);
  document.getElementById('mode-btn-groups').classList.add('active');
  document.getElementById('mode-btn-dms').classList.remove('active');
  renderConversationsList();
  renderActiveChat();
}

function selectDmRecipient(email) {
  chatMode = 'dms';
  adminInspectingPair = null;
  activeDmEmail = (email || '').toLowerCase();
  document.getElementById('mode-btn-groups').classList.remove('active');
  document.getElementById('mode-btn-dms').classList.add('active');
  renderConversationsList();
  renderActiveChat();
}

function startChatWith(email) {
  const emailLower = (email || '').toLowerCase();
  if (!emailLower || emailLower === currentUser.email) return;
  switchTab('mensagens');
  selectDmRecipient(emailLower);
}

async function renderActiveChat() {
  const titleEl = document.getElementById('chat-active-title');
  const subEl = document.getElementById('chat-active-sub');
  const badgeEl = document.getElementById('chat-privacy-badge');
  const membersBtn = document.getElementById('manage-group-members-btn');
  const delGroupBtn = document.getElementById('delete-group-btn');
  const box = document.getElementById('chat-messages-box');
  const input = document.getElementById('chat-message-input');
  const submitBtn = document.getElementById('chat-send-btn');

  if (!box || !currentUser) return;

  if (chatMode === 'groups') {
    const grp = allGroups.find(g => Number(g.id) === Number(activeGroupId));

    if (!grp) {
      badgeEl.textContent = '👥 Grupo';
      titleEl.textContent = 'Sem grupo selecionado';
      subEl.textContent = 'Cria um novo grupo para começar a conversar.';
      membersBtn.classList.add('hidden');
      delGroupBtn.classList.add('hidden');
      input.disabled = true;
      submitBtn.disabled = true;
      box.innerHTML = `<div class="msg msg-ai">Clica em <strong>"+ Novo grupo"</strong> para criar um grupo aberto ou privado.</div>`;
      return;
    }

    const isGeneralGroup = !Boolean(grp.is_private);
    const creatorName = grp.created_by ? getProfileNameByEmail(grp.created_by) : '';
    const baseSub = grp.description || `${grp.subject || 'Grupo'} · Tempo real`;
    badgeEl.textContent = grp.is_private ? '🔒 Privado' : '🌐 Geral';
    titleEl.textContent = grp.name;
    subEl.textContent = isGeneralGroup && creatorName
      ? `${baseSub} · Criado por ${creatorName}`
      : baseSub;

    const me = (currentUser.email || '').trim().toLowerCase();
    const isCreator = Boolean(grp.created_by) && (grp.created_by || '').trim().toLowerCase() === me;
    const isAdm = Boolean(isUserAdmin());
    const canManage = Boolean(grp.is_private) && (isAdm || isCreator);
    const canDelete = isAdm || isCreator;
    membersBtn.classList.toggle('hidden', !canManage);
    delGroupBtn.classList.toggle('hidden', !canDelete);
    if (!canDelete) delGroupBtn.setAttribute('aria-hidden', 'true');
    else delGroupBtn.removeAttribute('aria-hidden');
    input.disabled = false;
    submitBtn.disabled = false;

    const { data, error } = await sb
      .from('group_messages')
      .select('*')
      .eq('group_id', grp.id)
      .order('created_at', { ascending: true });

    if (error) {
      box.innerHTML = `<div class="msg msg-ai">Erro ao carregar mensagens do grupo: ${escapeHTML(error.message)}</div>`;
      return;
    }

    currentGroupMessages = data || [];
    if (currentGroupMessages.length === 0) {
      box.innerHTML = `<div class="msg msg-ai">Ainda não há mensagens neste grupo. Envia a primeira mensagem!</div>`;
      return;
    }

    box.innerHTML = currentGroupMessages.map(m => {
      const senderLower = (m.sender_email || '').toLowerCase();
      const isMine = senderLower === me;
      const isHighlighted = highlightedTargetId === `group-msg-${m.id}`;
      const timeStr = m.created_at
        ? new Date(m.created_at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
        : '';

      return `
        <div id="group-msg-${m.id}" class="msg ${isMine ? 'msg-me' : 'msg-ai'} ${isHighlighted ? 'highlight-target' : ''}">
          ${!isMine ? `<span class="msg-author">${escapeHTML(m.sender_name || m.sender_email)}</span>` : ''}
          <div>${escapeHTML(m.text)}</div>
          <div class="msg-footer">
            <span>${timeStr}</span>
            ${!isMine
              ? `<button type="button" class="report-btn" onclick="openReportModal({
                  target_type: 'group_message',
                  target_id: '${escapeHTML(m.id)}',
                  group_id: ${grp.id},
                  reported_author: '${escapeHTML(m.sender_name || m.sender_email)}',
                  reported_email: '${escapeHTML(senderLower)}',
                  snippet: '${escapeHTML(m.text)}'
                })">🚨 Reportar</button>`
              : ''}
          </div>
        </div>
      `;
    }).join('');
    box.scrollTop = box.scrollHeight;
    return;
  }

  // Modo DMs (1-para-1)
  membersBtn.classList.add('hidden');
  delGroupBtn.classList.add('hidden');
  badgeEl.textContent = '🔒 Privado (1-para-1)';
  const me = currentUser.email.toLowerCase();

  let userA = me;
  let userB = activeDmEmail;
  const isInspectingThirdParty = Boolean(
    isUserAdmin() &&
    adminInspectingPair &&
    adminInspectingPair.userA &&
    adminInspectingPair.userB &&
    adminInspectingPair.userA !== me &&
    adminInspectingPair.userB !== me
  );

  if (isInspectingThirdParty) {
    userA = adminInspectingPair.userA;
    userB = adminInspectingPair.userB;
  }

  if (!userB || (!isInspectingThirdParty && userB === me)) {
    titleEl.textContent = 'Conversa privada';
    subEl.textContent = 'Seleciona um membro na lista lateral.';
    input.disabled = true;
    submitBtn.disabled = true;
    box.innerHTML = `<div class="msg msg-ai">Seleciona um membro registado à esquerda para iniciar uma conversa privada.</div>`;
    return;
  }

  const recipientName = getProfileNameByEmail(userB);
  if (isInspectingThirdParty) {
    titleEl.textContent = `🛡️ Auditoria: ${getProfileNameByEmail(userA)} & ${recipientName}`;
    subEl.textContent = `Visualização de contexto completo pelo administrador`;
    input.disabled = true;
    submitBtn.disabled = true;
  } else {
    titleEl.textContent = recipientName;
    subEl.textContent = `Conversa privada · ${userB}`;
    input.disabled = false;
    submitBtn.disabled = false;
  }

  const { data: rawDmData, error } = await sb
    .from('private_messages')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    box.innerHTML = `<div class="msg msg-ai">Erro ao carregar mensagens privadas: ${escapeHTML(error.message)}</div>`;
    return;
  }

  const uALower = userA.trim().toLowerCase();
  const uBLower = userB.trim().toLowerCase();
  currentDmMessages = (rawDmData || []).filter(m => {
    const s = (m.sender_email || '').trim().toLowerCase();
    const r = (m.recipient_email || '').trim().toLowerCase();
    return (s === uALower && r === uBLower) || (s === uBLower && r === uALower);
  });
  if (currentDmMessages.length === 0) {
    box.innerHTML = `<div class="msg msg-ai">Conversa privada entre <strong>${escapeHTML(getProfileNameByEmail(userA))}</strong> e <strong>${escapeHTML(recipientName)}</strong>.</div>`;
    return;
  }

  box.innerHTML = currentDmMessages.map(m => {
    const senderLower = (m.sender_email || '').toLowerCase();
    const isMine = !isInspectingThirdParty && senderLower === me;
    const isHighlighted = highlightedTargetId === `dm-msg-${m.id}`;
    const timeStr = m.created_at
      ? new Date(m.created_at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
      : '';

    return `
      <div id="dm-msg-${m.id}" class="msg ${isMine ? 'msg-me' : 'msg-ai'} ${isHighlighted ? 'highlight-target' : ''}">
        <div>${escapeHTML(m.text)}</div>
        <div class="msg-footer">
          <span>${isMine ? 'Tu' : escapeHTML(getProfileNameByEmail(senderLower))}${timeStr ? ' · ' + timeStr : ''}</span>
          ${!isMine && !isInspectingThirdParty
            ? `<button type="button" class="report-btn" onclick="openReportModal({
                target_type: 'private_message',
                target_id: '${escapeHTML(m.id)}',
                peer_email: '${escapeHTML(userB)}',
                reported_author: '${escapeHTML(getProfileNameByEmail(senderLower))}',
                reported_email: '${escapeHTML(senderLower)}',
                snippet: '${escapeHTML(m.text)}'
              })">🚨 Reportar</button>`
            : ''}
        </div>
      </div>
    `;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

async function handleSendChatMessage(e) {
  e.preventDefault();
  const input = document.getElementById('chat-message-input');
  const text = input.value.trim();
  if (!text || !currentUser) return;

  const me = currentUser.email.toLowerCase();

  if (chatMode === 'groups') {
    if (!activeGroupId) return;
    const { error } = await sb.from('group_messages').insert({
      group_id: activeGroupId,
      sender_name: currentUser.name,
      sender_email: me,
      text
    });

    if (error) {
      alert('Erro ao enviar mensagem para o grupo: ' + error.message);
      return;
    }
    input.value = '';
    await renderActiveChat();
    return;
  }

  if (!activeDmEmail || activeDmEmail === me) return;
  const { error } = await sb.from('private_messages').insert({
    sender_email: me,
    recipient_email: activeDmEmail,
    text
  });

  if (error) {
    alert('Erro ao enviar mensagem privada: ' + error.message);
    return;
  }

  input.value = '';
  await renderActiveChat();
}

// =========================================================
// DESAFIO DIÁRIO (PALAVRAS DE 5 LETRAS)
// =========================================================
var WORD_BANK = [
  { word: 'ATOMO', category: 'Química', hint: 'Unidade básica da matéria' },
  { word: 'GRAFO', category: 'Computação', hint: 'Estrutura composta por vértices e arestas' },
  { word: 'VETOR', category: 'Álgebra', hint: 'Grandeza com módulo, direção e sentido' }
].filter(item => item.word.length === 5);

var wordIndex = 0;
var guesses = [];

function getActiveWordObj() {
  return WORD_BANK[wordIndex % WORD_BANK.length];
}


// =========================================================
// MINIJOGOS ESTILO LINKEDIN GAMES (PINPOINT, QUEENS, TANGO)
// =========================================================
function switchMiniGame(gameKey) {
  ['wordle', 'pinpoint', 'queens', 'tango'].forEach(k => {
    const panel = document.getElementById(`minigame-${k}`);
    if (panel) panel.classList.toggle('hidden', k !== gameKey);
  });
  document.querySelectorAll('.game-subtab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.game === gameKey);
  });
  try {
    if (gameKey === 'wordle' && typeof setupWordleRound === 'function') setupWordleRound();
    if (gameKey === 'pinpoint' && typeof setupPinpointRound === 'function') setupPinpointRound();
    if (gameKey === 'queens' && typeof setupQueensBoard === 'function') setupQueensBoard();
    if (gameKey === 'tango' && typeof setupTangoBoard === 'function') setupTangoBoard();
  } catch (err) {
    console.error(err);
  }
}

function getDailyGameStorageKey(gameKey) {
  const uid = (currentUser?.email || currentUser?.id || 'guest').toString().trim().toLowerCase();
  const today = new Date().toISOString().slice(0, 10);
  return `stub_daily_claimed_${uid}_${gameKey}_${today}`;
}

function hasClaimedDailyGame(gameKey) {
  try {
    return localStorage.getItem(getDailyGameStorageKey(gameKey)) === '1';
  } catch (_) {
    return false;
  }
}

function markDailyGameClaimed(gameKey) {
  try {
    localStorage.setItem(getDailyGameStorageKey(gameKey), '1');
  } catch (_) {}
}

async function grantMiniGameReward(amount, description) {
  if (!currentUser || !amount || amount <= 0) return;
  const nextCoins = Number(currentUser.coins ?? 50) + amount;
  currentUser.coins = nextCoins;
  const coinsEl = document.getElementById('stat-coins');
  if (coinsEl) coinsEl.textContent = `🪙 ${nextCoins}`;
  await sb.from('profiles').update({ coins: nextCoins }).eq('id', currentUser.id);
  await recordCoinTransaction({
    sender_email: null,
    recipient_email: currentUser.email,
    amount,
    tx_type: 'daily_reward',
    description
  });
  await fetchProfiles();
  await fetchCoinTransactions();
}

// --- JOGO 2: PINPOINT ---
var PINPOINT_ROUNDS = [
  {
    theme: 'Componentes Eletrónicos',
    accepted: ['componentes', 'componentes eletronicos', 'eletronica', 'circuitos'],
    clues: ['Resistência', 'Condensador', 'Díodo LED', 'Transístor', 'Indutor']
  },
  {
    theme: 'Linguagens de Programação',
    accepted: ['linguagens', 'programacao', 'linguagens de programacao', 'codigo'],
    clues: ['Python', 'JavaScript', 'C++', 'Rust', 'TypeScript']
  },
  {
    theme: 'Cidades Universitárias Portuguesas',
    accepted: ['cidades', 'universidades', 'cidades universitarias', 'portugal'],
    clues: ['Coimbra', 'Aveiro', 'Braga', 'Covilhã', 'Évora']
  },
  {
    theme: 'Física & Grandezas Elétricas',
    accepted: ['fisica', 'eletricidade', 'grandezas', 'unidades', 'grandezas eletricas'],
    clues: ['Volt', 'Ampere', 'Ohm', 'Watt', 'Farad']
  },
  {
    theme: 'Ferramentas de Estudo & Organização',
    accepted: ['estudo', 'organizacao', 'produtividade', 'ferramentas'],
    clues: ['Pomodoro', 'Flashcards', 'Mapas Mentais', 'Resumos', 'Calendário']
  }
];

var pinpointIdx = 0;
var pinpointRevealedCount = 1;
var pinpointSolved = false;

function normalizeTextSimple(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function setupPinpointRound() {
  const round = PINPOINT_ROUNDS[pinpointIdx % PINPOINT_ROUNDS.length];
  pinpointRevealedCount = 1;
  pinpointSolved = false;
  const statusEl = document.getElementById('pinpoint-status');
  const inputEl = document.getElementById('pinpoint-input');
  const revBtn = document.getElementById('pinpoint-reveal-btn');
  if (statusEl) { statusEl.textContent = ''; statusEl.style.color = ''; }
  if (inputEl) { inputEl.value = ''; inputEl.disabled = false; }
  if (revBtn) revBtn.disabled = false;
  renderPinpointClues();
}

function renderPinpointClues() {
  const box = document.getElementById('pinpoint-clues');
  if (!box) return;
  const round = PINPOINT_ROUNDS[pinpointIdx % PINPOINT_ROUNDS.length];
  box.innerHTML = round.clues.map((clue, idx) => {
    const shown = idx < pinpointRevealedCount || pinpointSolved;
    return `
      <div class="pinpoint-clue-pill">
        <span>Pista ${idx + 1}</span>
        <span>${shown ? escapeHTML(clue) : '🔒 Oculta'}</span>
      </div>
    `;
  }).join('');
}

function revealNextPinpointClue() {
  if (pinpointSolved) return;
  const round = PINPOINT_ROUNDS[pinpointIdx % PINPOINT_ROUNDS.length];
  if (pinpointRevealedCount < round.clues.length) {
    pinpointRevealedCount++;
    renderPinpointClues();
  }
  if (pinpointRevealedCount >= round.clues.length) {
    const revBtn = document.getElementById('pinpoint-reveal-btn');
    if (revBtn) revBtn.disabled = true;
  }
}

async function submitPinpointGuess(e) {
  e.preventDefault();
  if (pinpointSolved) return;
  const inputEl = document.getElementById('pinpoint-input');
  const statusEl = document.getElementById('pinpoint-status');
  const guess = normalizeTextSimple(inputEl.value);
  if (!guess) return;

  const round = PINPOINT_ROUNDS[pinpointIdx % PINPOINT_ROUNDS.length];
  const matched = round.accepted.some(acc => guess.includes(acc) || acc.includes(guess));

  if (matched) {
    pinpointSolved = true;
    renderPinpointClues();
    const alreadyClaimed = hasClaimedDailyGame('pinpoint');
    const reward = alreadyClaimed ? 0 : Math.max(8, 24 - (pinpointRevealedCount - 1) * 4);
    statusEl.textContent = reward > 0
      ? `🎯 Acertaste! Tema: "${round.theme}" (+${reward} StubCoins)`
      : `🎯 Acertaste! Tema: "${round.theme}" (prémio diário já recolhido hoje)`;
    statusEl.style.color = '#10b981';
    inputEl.disabled = true;
    if (reward > 0) {
      markDailyGameClaimed('pinpoint');
      await grantMiniGameReward(reward, `Prémio Pinpoint (${round.theme})`);
    }
  } else {
    if (pinpointRevealedCount < round.clues.length) {
      pinpointRevealedCount++;
      renderPinpointClues();
      statusEl.textContent = 'Ainda não é esse tema — revelámos mais uma pista!';
      statusEl.style.color = '#f59e0b';
    } else {
      pinpointSolved = true;
      statusEl.textContent = `O tema era: "${round.theme}". Tenta o próximo!`;
      statusEl.style.color = '#ef4444';
      inputEl.disabled = true;
    }
    inputEl.value = '';
  }
}

function nextPinpointRound() {
  pinpointIdx = (pinpointIdx + 1) % PINPOINT_ROUNDS.length;
  setupPinpointRound();
}

// --- JOGO 3: QUEENS / COROAS 5x5 ---
var QUEENS_PUZZLES = [
  // Cada puzzle tem 5 regiões de cores (0..4) com solução única válida
  [
    [0, 0, 1, 1, 2],
    [0, 3, 1, 2, 2],
    [3, 3, 1, 4, 2],
    [3, 4, 4, 4, 2],
    [3, 4, 4, 4, 4]
  ],
  [
    [0, 0, 0, 1, 1],
    [0, 2, 2, 1, 3],
    [2, 2, 4, 3, 3],
    [2, 4, 4, 3, 3],
    [4, 4, 4, 4, 3]
  ]
];
var QUEENS_REGION_COLORS = [
  'rgba(236, 72, 153, 0.28)',
  'rgba(59, 130, 246, 0.28)',
  'rgba(16, 185, 129, 0.28)',
  'rgba(245, 158, 11, 0.28)',
  'rgba(139, 92, 246, 0.28)'
];

var queensRoundIdx = 0;
var queensState = Array.from({ length: 5 }, () => Array(5).fill(0)); // 0=vazio, 1=X, 2=Coroa
var queensSolved = false;

function setupQueensBoard() {
  queensState = Array.from({ length: 5 }, () => Array(5).fill(0));
  queensSolved = false;
  const st = document.getElementById('queens-status');
  if (st) { st.textContent = ''; st.style.color = ''; }
  renderQueensBoard();
}

function renderQueensBoard() {
  const board = document.getElementById('queens-board');
  if (!board) return;
  const regions = QUEENS_PUZZLES[queensRoundIdx % QUEENS_PUZZLES.length];
  let html = '';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const reg = regions[r][c];
      const val = queensState[r][c];
      const symbol = val === 2 ? '👑' : val === 1 ? '×' : '';
      html += `<div class="logic-cell" style="background:${QUEENS_REGION_COLORS[reg]};" onclick="toggleQueensCell(${r}, ${c})">${symbol}</div>`;
    }
  }
  board.innerHTML = html;
}

function toggleQueensCell(r, c) {
  if (queensSolved) return;
  queensState[r][c] = (queensState[r][c] + 1) % 3;
  renderQueensBoard();
}

function resetQueensBoard() {
  setupQueensBoard();
}

function nextQueensRound() {
  queensRoundIdx = (queensRoundIdx + 1) % QUEENS_PUZZLES.length;
  setupQueensBoard();
}

async function checkQueensSolution() {
  if (queensSolved) return;
  const statusEl = document.getElementById('queens-status');
  const regions = QUEENS_PUZZLES[queensRoundIdx % QUEENS_PUZZLES.length];
  const crowns = [];

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (queensState[r][c] === 2) crowns.push([r, c, regions[r][c]]);
    }
  }

  if (crowns.length !== 5) {
    statusEl.textContent = `Colocaste ${crowns.length} coroa(s). Precisas de exatamente 5 coroas (1 por linha, coluna e cor).`;
    statusEl.style.color = '#f59e0b';
    return;
  }

  const rows = new Set(crowns.map(x => x[0]));
  const cols = new Set(crowns.map(x => x[1]));
  const regs = new Set(crowns.map(x => x[2]));
  if (rows.size !== 5 || cols.size !== 5 || regs.size !== 5) {
    statusEl.textContent = 'Cada linha, coluna e região de cor deve ter exatamente 1 coroa!';
    statusEl.style.color = '#ef4444';
    return;
  }

  for (let i = 0; i < crowns.length; i++) {
    for (let j = i + 1; j < crowns.length; j++) {
      if (Math.abs(crowns[i][0] - crowns[j][0]) <= 1 && Math.abs(crowns[i][1] - crowns[j][1]) <= 1) {
        statusEl.textContent = 'Duas coroas não podem tocar-se (nem na diagonal)!';
        statusEl.style.color = '#ef4444';
        return;
      }
    }
  }

  const alreadyClaimed = hasClaimedDailyGame('queens');
  queensSolved = true;
  statusEl.textContent = alreadyClaimed
    ? '👑 Perfeito! Resolveste o Queens (prémio diário já recolhido hoje).'
    : '👑 Perfeito! Resolveste o Queens (+20 StubCoins)!';
  statusEl.style.color = '#10b981';
  if (!alreadyClaimed) {
    markDailyGameClaimed('queens');
    await grantMiniGameReward(20, 'Prémio Queens (Lógica 5×5)');
  }
}

// --- JOGO 4: TANGO 4x4 (SOL & LUA) ---
var TANGO_PUZZLES = [
  [
    ['☀️', '', '🌙', ''],
    ['', '🌙', '', '☀️'],
    ['🌙', '', '☀️', ''],
    ['', '☀️', '', '🌙']
  ],
  [
    ['', '☀️', '', '🌙'],
    ['🌙', '', '☀️', ''],
    ['', '🌙', '', '☀️'],
    ['☀️', '', '🌙', '']
  ]
];

var tangoRoundIdx = 0;
var tangoBoardState = [];
var tangoLockedMask = [];
var tangoSolved = false;

function setupTangoBoard() {
  const template = TANGO_PUZZLES[tangoRoundIdx % TANGO_PUZZLES.length];
  tangoBoardState = template.map(row => [...row]);
  tangoLockedMask = template.map(row => row.map(cell => cell !== ''));
  tangoSolved = false;
  const st = document.getElementById('tango-status');
  if (st) { st.textContent = ''; st.style.color = ''; }
  renderTangoBoard();
}

function renderTangoBoard() {
  const board = document.getElementById('tango-board');
  if (!board) return;
  let html = '';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const locked = tangoLockedMask[r][c];
      const val = tangoBoardState[r][c];
      html += `<div class="tango-cell ${locked ? 'locked' : ''}" onclick="toggleTangoCell(${r}, ${c})">${val}</div>`;
    }
  }
  board.innerHTML = html;
}

function toggleTangoCell(r, c) {
  if (tangoSolved || tangoLockedMask[r][c]) return;
  const cur = tangoBoardState[r][c];
  tangoBoardState[r][c] = cur === '' ? '☀️' : cur === '☀️' ? '🌙' : '';
  renderTangoBoard();
}

function resetTangoBoard() {
  setupTangoBoard();
}

function nextTangoRound() {
  tangoRoundIdx = (tangoRoundIdx + 1) % TANGO_PUZZLES.length;
  setupTangoBoard();
}

async function checkTangoSolution() {
  if (tangoSolved) return;
  const statusEl = document.getElementById('tango-status');

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (!tangoBoardState[r][c]) {
        statusEl.textContent = 'Preenche todas as casas com ☀️ ou 🌙 primeiro.';
        statusEl.style.color = '#f59e0b';
        return;
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    const row = tangoBoardState[i];
    const col = [0, 1, 2, 3].map(r => tangoBoardState[r][i]);
    if (row.filter(x => x === '☀️').length !== 2 || col.filter(x => x === '☀️').length !== 2) {
      statusEl.textContent = 'Cada linha e cada coluna deve ter exatamente 2 ☀️ e 2 🌙.';
      statusEl.style.color = '#ef4444';
      return;
    }
    for (let k = 0; k < 2; k++) {
      if ((row[k] === row[k + 1] && row[k] === row[k + 2]) || (col[k] === col[k + 1] && col[k] === col[k + 2])) {
        statusEl.textContent = 'Não podes ter 3 símbolos iguais seguidos!';
        statusEl.style.color = '#ef4444';
        return;
      }
    }
  }

  const alreadyClaimed = hasClaimedDailyGame('tango');
  tangoSolved = true;
  statusEl.textContent = alreadyClaimed
    ? '🌗 Excelente! Resolveste o Tango (prémio diário já recolhido hoje).'
    : '🌗 Excelente! Resolveste o Tango (+15 StubCoins)!';
  statusEl.style.color = '#10b981';
  if (!alreadyClaimed) {
    markDailyGameClaimed('tango');
    await grantMiniGameReward(15, 'Prémio Tango (Binário 4×4)');
  }
}

function setupWordleRound() {
  guesses = [];
  const active = getActiveWordObj();
  document.getElementById('wordle-category-badge').textContent = `${active.category} · 5 Letras`;
  document.getElementById('wordle-hint').textContent = `Dica: ${active.hint}`;
  document.getElementById('wordle-status').textContent = '';
  document.getElementById('wordle-input').value = '';
  document.getElementById('wordle-form').classList.remove('hidden');
  renderWordleGrid();
}

function nextWordleRound() {
  wordIndex = (wordIndex + 1) % WORD_BANK.length;
  setupWordleRound();
}

function renderWordleGrid() {
  const active = getActiveWordObj();
  const target = active.word;
  const grid = document.getElementById('wordle-grid');
  let html = '';
  for (let r = 0; r < 5; r++) {
    const word = guesses[r] || '';
    html += `<div class="tiles-5">`;
    for (let c = 0; c < 5; c++) {
      const letter = word[c] || '';
      let cls = 'tile-empty';
      if (letter) {
        if (target[c] === letter) cls = 'tile-pink';
        else if (target.includes(letter)) cls = 'tile-blue';
        else cls = 'tile-gray';
      }
      html += `<div class="tile ${cls}">${letter}</div>`;
    }
    html += `</div>`;
  }
  grid.innerHTML = html;
}

async function submitGuess(e) {
  e.preventDefault();
  const active = getActiveWordObj();
  const target = active.word;
  const input = document.getElementById('wordle-input');
  const guess = input.value.trim().toUpperCase();
  if (guess.length !== 5 || guesses.length >= 5) return;

  guesses.push(guess);
  input.value = '';
  renderWordleGrid();

  const status = document.getElementById('wordle-status');
  if (guess === target) {
    const alreadyClaimed = hasClaimedDailyGame('wordle');
    status.textContent = alreadyClaimed
      ? `🎉 Acertaste em ${guesses.length} tentativa(s)! (prémio diário já recolhido hoje)`
      : `🎉 Acertaste em ${guesses.length} tentativa(s)! (+15 StubCoins)`;
    status.style.color = '#ec4899';
    document.getElementById('wordle-form').classList.add('hidden');
    if (currentUser && !alreadyClaimed) {
      markDailyGameClaimed('wordle');
      await grantMiniGameReward(15, 'Prémio Desafio Diário (Palavra do Dia)');
    }
  } else if (guesses.length >= 5) {
    status.style.color = 'var(--muted-fg)';
    status.textContent = `A palavra era ${target}. Clica em "Próxima palavra" para continuar.`;
  }
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

restoreSessionOnLoad();


if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const __stubxObserver = new MutationObserver(() => {
    decorateAvatarFramesWithEmotes(document.body);
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      decorateAvatarFramesWithEmotes(document.body);
      if (document.body) __stubxObserver.observe(document.body, { childList: true, subtree: true });
    });
  } else {
    decorateAvatarFramesWithEmotes(document.body);
    if (document.body) __stubxObserver.observe(document.body, { childList: true, subtree: true });
  }
}
