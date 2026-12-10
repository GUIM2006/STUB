// =========================================================
// MÓDULO DE AUTENTICAÇÃO (EMAIL/HASH SHA-256 + GOOGLE)
// =========================================================

const ADMIN_EMAIL = 'admin@stub.app';

// Hash SHA-256 padrão de arranque para a conta principal de administração
const DEFAULT_USERS = {
  [ADMIN_EMAIL]: {
    passHash: '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918',
    name: 'Administrador',
    course: 'Gestão da Plataforma',
    role: 'Administrador',
    provider: 'local',
    banned: false
  }
};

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
    ? 'Regista-te para aceder aos materiais, fórum e desafios.'
    : 'Acede à tua área de estudo na stub.';
  document.getElementById('register-fields').classList.toggle('hidden', !isReg);
  document.getElementById('auth-submit-btn').textContent = isReg ? 'Criar conta' : 'Entrar';
  document.getElementById('auth-error').classList.add('hidden');
}

// Fluxo de início de sessão com conta Google
function handleGoogleSignIn() {
  document.getElementById('auth-error').classList.add('hidden');
  document.getElementById('google-profile-box').classList.toggle('hidden');
}

function confirmGoogleSignIn() {
  const errEl = document.getElementById('auth-error');
  const rawEmail = document.getElementById('google-email').value.trim().toLowerCase();
  const rawName = document.getElementById('google-name').value.trim();
  const rawCourse = document.getElementById('google-course').value.trim() || 'Ensino Superior';

  if (!rawEmail || !rawEmail.includes('@')) {
    errEl.textContent = 'Introduz um endereço de email Google válido.';
    errEl.classList.remove('hidden');
    return;
  }

  const db = getUsersDB();
  if (db[rawEmail] && db[rawEmail].banned) {
    errEl.textContent = 'Esta conta encontra-se suspensa pela administração.';
    errEl.classList.remove('hidden');
    return;
  }

  const displayName = rawName || rawEmail.split('@')[0];
  const existing = db[rawEmail];

  db[rawEmail] = {
    ...(existing || {}),
    name: existing ? existing.name : displayName,
    course: rawCourse,
    role: existing ? existing.role : 'Estudante',
    provider: 'google',
    banned: false
  };
  saveUsersDB(db);

  currentUser = {
    email: rawEmail,
    name: db[rawEmail].name,
    course: db[rawEmail].course,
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
      errEl.textContent = 'Já existe uma conta associada a este email.';
      errEl.classList.remove('hidden');
      return;
    }

    const name = document.getElementById('auth-name').value.trim() || email.split('@')[0];
    const course = document.getElementById('auth-course').value.trim() || 'Ensino Superior';
    const newUser = {
      passHash,
      name,
      course,
      role: 'Estudante',
      provider: 'local',
      banned: false
    };

    db[email] = newUser;
    saveUsersDB(db);

    currentUser = { email, name: newUser.name, course: newUser.course, role: newUser.role, provider: 'local' };
    localStorage.setItem('stub_user', JSON.stringify(currentUser));
    navigate('app');
    return;
  }

  const found = db[email];
  if (!found || !found.passHash) {
    errEl.textContent = 'Credenciais inválidas ou conta sem palavra-passe local.';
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
