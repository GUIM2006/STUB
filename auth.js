// =========================================================
// MÓDULO DE AUTENTICAÇÃO & SEGURANÇA (SHA-256)
// =========================================================

const ADMIN_EMAIL = 'baldman@stub.test';

// Apenas o hash SHA-256 da palavra-passe do administrador fica guardado no código público
const DEFAULT_USERS = {
  [ADMIN_EMAIL]: {
    passHash: '2dc8b2ab669a8138340d3796ba4668c94329cf91692f1d0f1d84220fbb5a5d61',
    name: 'Baldman',
    course: 'Administração',
    role: 'Administrador',
    banned: false,
    rating: '5.0 ★'
  }
};

let authMode = 'login';
let currentUser = JSON.parse(localStorage.getItem('stub_user') || 'null');

// Gera hash SHA-256 hexadecimal usando a Web Crypto API nativa do navegador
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
  // Garante que a conta principal de administração existe sempre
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
  document.getElementById('auth-title').textContent = isReg ? 'Cria a tua conta grátis' : 'Bem-vindo de volta';
  document.getElementById('auth-subtitle').textContent = isReg
    ? 'Regista-te para partilhar materiais e jogar nos desafios.'
    : 'Entra na tua conta universitária para continuar.';
  document.getElementById('register-fields').classList.toggle('hidden', !isReg);
  document.getElementById('auth-submit-btn').textContent = isReg ? 'Criar conta e entrar' : 'Entrar na stub.';
  document.getElementById('auth-error').classList.add('hidden');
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
      errEl.textContent = 'Já existe uma conta registada com esse email. Muda para o separador "Entrar".';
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
      banned: false,
      rating: '5.0 ★'
    };

    db[email] = newUser;
    saveUsersDB(db);

    currentUser = { email, name: newUser.name, course: newUser.course, role: newUser.role };
    localStorage.setItem('stub_user', JSON.stringify(currentUser));
    navigate('app');
    return;
  }

  const found = db[email];
  if (!found) {
    errEl.textContent = 'Conta não encontrada. Clica em "Criar Conta Grátis" acima para te registares!';
    errEl.classList.remove('hidden');
    return;
  }

  if (found.banned) {
    errEl.textContent = 'Esta conta foi suspensa pela administração da stub.';
    errEl.classList.remove('hidden');
    return;
  }

  if (found.passHash !== passHash) {
    errEl.textContent = 'Palavra-passe incorreta. Tenta novamente.';
    errEl.classList.remove('hidden');
    return;
  }

  currentUser = {
    email,
    name: found.name,
    course: found.course || 'Ensino Superior',
    role: found.role
  };
  localStorage.setItem('stub_user', JSON.stringify(currentUser));
  navigate('app');
}

function logout() {
  localStorage.removeItem('stub_user');
  currentUser = null;
  navigate('landing');
}
