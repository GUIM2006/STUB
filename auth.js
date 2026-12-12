// =========================================================
// AUTENTICAÇÃO REAL COM SUPABASE AUTH + PERFIL
// =========================================================

const SUPABASE_URL = 'https://gqzyeublrgwwkuezbhbi.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_5C4Ql-sbN7DkL7uQKjoW-Q_EtIXipIO';

let authMode = 'login';
let currentUser = null;

function createFallbackSupabaseClient() {
  const emptyPromise = Promise.resolve({ data: null, error: { message: 'Sem ligação ao Supabase (rede/DNS bloqueada).' } });
  const listPromise = Promise.resolve({ data: [], error: null });
  const maybeSinglePromise = Promise.resolve({ data: null, error: null });
  const chain = {
    select: () => chain,
    insert: () => chain,
    update: () => chain,
    upsert: () => chain,
    delete: () => chain,
    eq: () => chain,
    neq: () => chain,
    ilike: () => chain,
    order: () => chain,
    limit: () => listPromise,
    single: () => maybeSinglePromise,
    maybeSingle: () => maybeSinglePromise,
    then: (res, rej) => listPromise.then(res, rej)
  };
  return {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      signUp: async () => emptyPromise,
      signInWithPassword: async () => emptyPromise,
      signOut: async () => ({ error: null }),
      updateUser: async () => emptyPromise
    },
    from: () => chain,
    channel: () => ({
      on: function () { return this; },
      subscribe: function () { return this; }
    }),
    removeChannel: () => {}
  };
}

let isOfflineFallbackClient = false;

function buildSupabaseClient() {
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    isOfflineFallbackClient = false;
    return window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  }
  isOfflineFallbackClient = true;
  return createFallbackSupabaseClient();
}

let sb = buildSupabaseClient();

window.addEventListener('stub-supabase-ready', () => {
  if (isOfflineFallbackClient && window.supabase && typeof window.supabase.createClient === 'function') {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    isOfflineFallbackClient = false;
    restoreSessionOnLoad();
  }
});

function setAuthMode(mode) {
  authMode = mode;
  const isReg = authMode === 'register';
  document.getElementById('tab-btn-login').classList.toggle('active', !isReg);
  document.getElementById('tab-btn-register').classList.toggle('active', isReg);
  document.getElementById('auth-title').textContent = isReg ? 'Criar conta' : 'Iniciar sessão';
  document.getElementById('auth-subtitle').textContent = isReg
    ? 'Cria a tua conta com email e palavra-passe na base de dados.'
    : 'Acede à tua área de estudo na stub.';
  document.getElementById('register-fields').classList.toggle('hidden', !isReg);
  document.getElementById('auth-submit-btn').textContent = isReg ? 'Criar conta' : 'Entrar';
  document.getElementById('auth-error').classList.add('hidden');
}

async function ensureProfileRow(authUser, extra = {}) {
  if (!authUser) return null;
  const email = (authUser.email || '').toLowerCase();
  const fallbackName = extra.name || authUser.user_metadata?.full_name || email.split('@')[0] || 'Utilizador';
  const fallbackCourse = extra.course || authUser.user_metadata?.course || 'Ensino Superior';

  const { data: existing, error: selErr } = await sb
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (!selErr && existing) {
    return existing;
  }

  const payload = {
    id: authUser.id,
    email,
    name: fallbackName,
    course: fallbackCourse,
    bio: '',
    role: 'Caloiro',
    banned: false
  };

  const { data: inserted, error: insErr } = await sb
    .from('profiles')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .maybeSingle();

  if (insErr) {
    return payload;
  }
  return inserted || payload;
}

async function handleAuth(e) {
  e.preventDefault();
  const errEl = document.getElementById('auth-error');
  errEl.classList.add('hidden');

  const email = document.getElementById('auth-email').value.trim().toLowerCase();
  const password = document.getElementById('auth-password').value;
  const submitBtn = document.getElementById('auth-submit-btn');
  submitBtn.disabled = true;

  try {
    if (authMode === 'register') {
      const name = document.getElementById('auth-name').value.trim() || email.split('@')[0];
      const course = document.getElementById('auth-course').value.trim() || 'Ensino Superior';

      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name, course }
        }
      });

      if (error) {
        errEl.textContent = error.message;
        errEl.classList.remove('hidden');
        return;
      }

      if (data.session && data.user) {
        const prof = await ensureProfileRow(data.user, { name, course });
        currentUser = {
          id: data.user.id,
          email,
          name: prof.name,
          course: prof.course,
          bio: prof.bio || '',
          role: (prof.role || 'Caloiro').trim(),
          banned: Boolean(prof.banned),
      banner_url: prof.banner_url || (() => { try { return localStorage.getItem(`stub-banner-${email}`) || ''; } catch { return ''; } })(),
      coins: Number(prof.coins ?? 50),
      avatar_frame: prof.avatar_frame || 'auto',
      unlocked_frames: Array.isArray(prof.unlocked_frames) ? prof.unlocked_frames : [],
      unlocked_themes: Array.isArray(prof.unlocked_themes) ? prof.unlocked_themes : [],
      active_title: prof.active_title || 'auto',
      creator_tag_variant: prof.creator_tag_variant || 'auto'
        };
        navigate('app');
      } else {
        errEl.textContent = 'Conta criada! Se o Supabase tiver "Confirm email" ativo, confirma o email na tua caixa de entrada antes de entrar.';
        errEl.classList.remove('hidden');
        setAuthMode('login');
      }
      return;
    }

    if (isOfflineFallbackClient && window.supabase && typeof window.supabase.createClient === 'function') {
      sb = buildSupabaseClient();
    }
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      errEl.textContent = isOfflineFallbackClient
        ? 'Não foi possível ligar ao serviço de autenticação (biblioteca Supabase bloqueada ou sem DNS). Verifica bloqueadores de rede/DNS e recarrega.'
        : 'Email ou palavra-passe inválidos.';
      errEl.classList.remove('hidden');
      return;
    }

    const prof = await ensureProfileRow(data.user);
    if (prof && prof.banned) {
      await sb.auth.signOut();
      errEl.textContent = 'Esta conta encontra-se suspensa.';
      errEl.classList.remove('hidden');
      return;
    }

    currentUser = {
      id: data.user.id,
      email,
      name: prof.name,
      course: prof.course || 'Ensino Superior',
      bio: prof.bio || '',
      role: (prof.role || 'Caloiro').trim(),
      banned: Boolean(prof.banned),
      banner_url: prof.banner_url || (() => { try { return localStorage.getItem(`stub-banner-${email}`) || ''; } catch { return ''; } })(),
      coins: Number(prof.coins ?? 50),
      avatar_frame: prof.avatar_frame || 'auto',
      unlocked_frames: Array.isArray(prof.unlocked_frames) ? prof.unlocked_frames : [],
      unlocked_themes: Array.isArray(prof.unlocked_themes) ? prof.unlocked_themes : [],
      active_title: prof.active_title || 'auto',
      creator_tag_variant: prof.creator_tag_variant || 'auto'
    };
    navigate('app');
  } finally {
    submitBtn.disabled = false;
  }
}

async function logout() {
  await sb.auth.signOut();
  currentUser = null;
  navigate('landing');
}

async function restoreSessionOnLoad() {
  try {
    const { data, error } = await sb.auth.getSession();
    if (error || !data?.session?.user) {
      navigate('landing');
      return;
    }

    const user = data.session.user;
    const prof = await ensureProfileRow(user);
    if (prof && prof.banned) {
      await sb.auth.signOut();
      navigate('landing');
      return;
    }

    currentUser = {
      id: user.id,
      email: (user.email || '').toLowerCase(),
      name: prof?.name || user.email?.split('@')[0] || 'Utilizador',
      course: prof?.course || 'Ensino Superior',
      bio: prof?.bio || '',
      role: (prof?.role || 'Estudante').trim(),
      banned: false,
      banner_url: prof?.banner_url || (() => { try { return localStorage.getItem(`stub-banner-${(user.email || '').toLowerCase()}`) || ''; } catch { return ''; } })(),
      coins: Number(prof?.coins ?? 50),
      avatar_frame: prof?.avatar_frame || 'auto',
      unlocked_frames: Array.isArray(prof?.unlocked_frames) ? prof.unlocked_frames : [],
      unlocked_themes: Array.isArray(prof?.unlocked_themes) ? prof.unlocked_themes : [],
      active_title: prof?.active_title || 'auto',
      creator_tag_variant: prof?.creator_tag_variant || 'auto'
    };
    navigate('app');
  } catch (err) {
    console.error('Erro ao restaurar sessão:', err);
    navigate('landing');
  }
}
