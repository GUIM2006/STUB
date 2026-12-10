// =========================================================
// MÓDULO DE AUTENTICAÇÃO, REGISTO E PERFIL (SHA-256)
// =========================================================

const ADMIN_EMAIL = 'baldman@stub.test';

// Apenas o hash SHA-256 da conta de administração fica guardado (sem palavras-passe em texto visível)
const DEFAULT_USERS = {
  [ADMIN_EMAIL]: {
    passHash: '2dc8b2ab669a8138340d3796ba4668c94329cf91692f1d0f1d84220fbb5a5d61',
    name: 'Baldman',
    course: 'Administração',
    bio: '',
    role: 'Administrador',
    provider: 'local',
    banned: false
  }
};

// Migração única: remove sessões ou contas fictícias antigas (como gabizinho@stub.test)
(function cleanLegacySession() {
  if (!localStorage.getItem('stub_v5_migrated')) {
    localStorage.removeItem('stub_user');
    const oldDbRaw = localStorage.getItem('stub_users_db');
    if (oldDbRaw) {
      try {
        const oldDb = JSON.parse(oldDbRaw);
        delete oldDb['gabizinho@stub.test'];
        // Migra contas antigas que ainda tinham campo 'pass' em texto simples
        if (oldDb[ADMIN_EMAIL] && oldDb[ADMIN_EMAIL].pass) {
          delete oldDb[ADMIN_EMAIL].pass;
          oldDb[ADMIN_EMAIL].passHash = DEFAULT_USERS[ADMIN_EMAIL].passHash;
        }
        localStorage.setItem('stub_users_db', JSON.stringify(oldDb));
      } catch (_) {
        localStorage.removeItem('stub_users_db');
      }
    }
    localStorage.setItem('stub_v5_migrated', '1');
  }
})();

let authMode = 'login';
let currentUser = JSON.parse(localStorage.getItem('stub_user') || 'null');

async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function getUsersDB() {
  const saved = localStorage.getItem('stub_users_db');
  if (!saved) {
    localStorage.setItem('stub_users_db', JSON.stringify(DEFAULT_USERS));
    return JSON.parse(JSON.stringify(DEFAULT_USERS));
  }
  const db = JSON.parse(saved);
  if (!db[ADMIN_EMAIL]) {
    db[ADMIN_EMAIL] = { ...DEFAULT_USERS[ADMIN_EMAIL] };
    saveUsersDB(db);
  }
  return db;
}

function saveUsersDB(db) {
  localStorage.setItem('stub_users_db', JSON.stringify(db));
}

function setAuthMode(mode) {
  authMode = mode;
  const isReg = authMode === 'register';
  document.getElementById('tab-btn-login').classList.toggle('active', !isReg);
  document.getElementById('tab-btn-register').classList.toggle('active', isReg);
  document.getElementById('auth-title').textContent = isReg ? 'Criar conta' : 'Iniciar sessão';
  document.getElementById('auth-subtitle').textContent = isReg
    ? 'Regista-te com o teu email para aceder aos materiais, fórum e desafios.'
    : 'Acede à tua área de estudo na stub.';
  document.getElementById('register-fields').classList.toggle('hidden', !isReg);
  document.getElementById('auth-submit-btn').textContent = isReg ? 'Criar conta' : 'Entrar';
  document.getElementById('auth-error').classList.add('hidden');
}

function toggleGoogleForm() {
  document.getElementById('auth-error').classList.add('hidden');
  document.getElementById('google-profile-box').classList.toggle('hidden');
}

function confirmGoogleSignIn(e) {
  e.preventDefault();
  const errEl = document.getElementById('auth-error');
  const rawEmail = document.getElementById('google-email').value.trim().toLowerCase();
  const rawName = document.getElementById('google-name').value.trim();
  const rawCourse = document.getElementById('google-course').value.trim() || 'Ensino Superior';

  if (!rawEmail || !rawEmail.includes('@')) {
    errEl.textContent = 'Introduz um endereço de email Google válido.';
    errEl.classList.remove('hidden');
    return;
  }

  if (rawEmail === ADMIN_EMAIL) {
    errEl.textContent = 'Esta conta utiliza autenticação por palavra-passe.';
    errEl.classList.remove('hidden');
    return;
  }

  const db = getUsersDB();
  if (db[rawEmail] && db[rawEmail].banned) {
    errEl.textContent = 'Esta conta encontra-se suspensa pela administração.';
    errEl.classList.remove('hidden');
    return;
  }

  const existing = db[rawEmail];
  const displayName = rawName || (existing ? existing.name : rawEmail.split('@')[0]);

  db[rawEmail] = {
    ...(existing || {}),
    name: displayName,
    course: existing && !rawName ? existing.course : rawCourse,
    bio: existing ? (existing.bio || '') : '',
    role: existing ? existing.role : 'Estudante',
    provider: 'google',
    banned: false
  };
  saveUsersDB(db);

  currentUser = {
    email: rawEmail,
    name: db[rawEmail].name,
    course: db[rawEmail].course,
    bio: db[rawEmail].bio || '',
    role: db[rawEmail].role,
    provider: 'google'
  };
  localStorage.setItem('stub_user', JSON.stringify(currentUser));
  document.getElementById('google-profile-box').classList.add('hidden');
  navigate('app');
}

async function handleAuth(e) {
  e.preventDefault();
  const email = document.getElementById('auth-email').value.trim().toLowerCase();
  const pass = document.getElementById('auth-password').value;
  const errEl = document.getElementById('auth-error');
  const db = getUsersDB();
  const passHash = await hashPassword(pass);

  if (authMode === 'register') {
    if (db[email]) {
      errEl.textContent = 'Já existe uma conta associada a este email. Muda para o separador "Entrar".';
      errEl.classList.remove('hidden');
      return;
    }

    const name = document.getElementById('auth-name').value.trim() || email.split('@')[0];
    const course = document.getElementById('auth-course').value.trim() || 'Ensino Superior';
    const newUser = {
      passHash,
      name,
      course,
      bio: '',
      role: 'Estudante',
      provider: 'local',
      banned: false
    };

    db[email] = newUser;
    saveUsersDB(db);

    currentUser = {
      email,
      name: newUser.name,
      course: newUser.course,
      bio: '',
      role: newUser.role,
      provider: 'local'
    };
    localStorage.setItem('stub_user', JSON.stringify(currentUser));
    navigate('app');
    return;
  }

  const found = db[email];
  if (!found || !found.passHash) {
    errEl.textContent = 'Conta não encontrada ou registada apenas via Google. Usa "Criar Conta" ou "Continuar com Google".';
    errEl.classList.remove('hidden');
    return;
  }

  if (found.banned) {
    errEl.textContent = 'Esta conta encontra-se suspensa pela administração.';
    errEl.classList.remove('hidden');
    return;
  }

  if (found.passHash !== passHash) {
    errEl.textContent = 'Palavra-passe incorreta.';
    errEl.classList.remove('hidden');
    return;
  }

  currentUser = {
    email,
    name: found.name,
    course: found.course || 'Ensino Superior',
    bio: found.bio || '',
    role: found.role,
    provider: found.provider || 'local'
  };
  localStorage.setItem('stub_user', JSON.stringify(currentUser));
  navigate('app');
}

function logout() {
  localStorage.removeItem('stub_user');
  currentUser = null;
  navigate('landing');
}
