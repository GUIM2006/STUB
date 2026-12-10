// =========================================================
// MÓDULO PRINCIPAL DA APLICAÇÃO & ADMINISTRAÇÃO
// =========================================================

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

let deferredPrompt;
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

// Exemplo simples e discreto (só carregado quando o utilizador clica em "Carregar exemplo simples")
const SIMPLE_SAMPLE_MATERIALS = [
  {
    id: 101,
    title: 'Guia Rápido — Derivadas e Integrais',
    subject: 'Análise Matemática I',
    link: 'https://drive.google.com/drive/my-drive',
    desc: 'Exemplo de registo com ligação direta a um ficheiro ou pasta do Google Drive.',
    author: 'Exemplo',
    authorEmail: 'exemplo@stub.app'
  }
];

const SIMPLE_SAMPLE_FORUM = [
  {
    id: 201,
    title: 'Como organizar resumos por cadeira no Google Drive?',
    body: 'Exemplo simples de tópico no fórum para tirar dúvidas entre colegas.',
    author: 'Exemplo',
    votes: 1,
    replies: []
  }
];

function getMaterials() {
  return JSON.parse(localStorage.getItem('stub_materials') || '[]');
}

function getForum() {
  return JSON.parse(localStorage.getItem('stub_forum') || '[]');
}

function getDMs() {
  return JSON.parse(localStorage.getItem('stub_dms') || '{}');
}

function loadSampleContent() {
  localStorage.setItem('stub_materials', JSON.stringify(SIMPLE_SAMPLE_MATERIALS));
  localStorage.setItem('stub_forum', JSON.stringify(SIMPLE_SAMPLE_FORUM));
  renderMaterials();
  renderForum();
}

// Navegação
function navigate(view, mode = 'login') {
  document.getElementById('view-landing').classList.add('hidden');
  document.getElementById('view-auth').classList.add('hidden');
  document.getElementById('view-app').classList.add('hidden');

  if (view === 'auth') {
    setAuthMode(mode);
    document.getElementById('view-auth').classList.remove('hidden');
  } else if (view === 'app' && currentUser) {
    const db = getUsersDB();
    const record = db[currentUser.email];
    if (!record || record.banned) {
      logout();
      return;
    }
    currentUser.role = record.role;
    initApp();
    document.getElementById('view-app').classList.remove('hidden');
  } else {
    document.getElementById('view-landing').classList.remove('hidden');
  }
}

function initApp() {
  document.getElementById('user-name-display').textContent = currentUser.name;
  document.getElementById('user-role-display').textContent = `${currentUser.role} · ${currentUser.course || 'Ensino Superior'}`;
  document.getElementById('user-course-badge').textContent = currentUser.course || 'Ensino Superior';
  document.getElementById('welcome-heading').textContent = `Olá, ${currentUser.name}! 👋`;
  document.getElementById('stat-role').textContent = currentUser.role;
  document.getElementById('nav-admin').classList.toggle('hidden', currentUser.role !== 'Administrador');

  renderMaterials();
  renderForum();
  renderUsers();
  populateDmRecipients();
  initAiChat();
  renderWordleGrid();
  switchTab('painel');
}

function switchTab(tabId) {
  document.querySelectorAll('.app-tab').forEach(el => el.classList.add('hidden'));
  document.getElementById(`tab-${tabId}`).classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
}

function toggleModal(id) {
  document.getElementById(id).classList.toggle('hidden');
}

// Materiais com ligação externa / Google Drive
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

function renderMaterials() {
  const list = getMaterials();
  document.getElementById('stat-materiais').textContent = list.length;
  const container = document.getElementById('materials-list');

  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state">Ainda não existem materiais registados. Clica em <strong>"+ Adicionar material"</strong> para inserir um link do Google Drive ou em <strong>"Carregar exemplo simples"</strong>.</div>`;
    return;
  }

  container.innerHTML = list.map(m => {
    const safeLink = isValidHttpUrl(m.link) ? m.link : '';
    const linkLabel = isDriveUrl(safeLink) ? '📁 Abrir no Google Drive' : '🔗 Abrir ficheiro';
    const canDelete = currentUser.role === 'Administrador' || m.authorEmail === currentUser.email;

    return `
      <div class="card">
        <span class="badge" style="margin-bottom:8px;">${escapeHTML(m.subject)}</span>
        <h3>${escapeHTML(m.title)}</h3>
        <p style="margin:6px 0 12px;">${escapeHTML(m.desc)}</p>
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

function addMaterial(e) {
  e.preventDefault();
  const rawLink = document.getElementById('mat-link').value.trim();
  if (!isValidHttpUrl(rawLink)) {
    alert('Introduz um link válido começado por https://');
    return;
  }

  const list = getMaterials();
  list.unshift({
    id: Date.now(),
    title: document.getElementById('mat-title').value.trim(),
    subject: document.getElementById('mat-subject').value.trim(),
    link: rawLink,
    desc: document.getElementById('mat-desc').value.trim(),
    author: currentUser.name,
    authorEmail: currentUser.email
  });
  localStorage.setItem('stub_materials', JSON.stringify(list));
  e.target.reset();
  toggleModal('modal-material');
  renderMaterials();
}

function deleteMaterial(id) {
  const list = getMaterials().filter(m => m.id !== id);
  localStorage.setItem('stub_materials', JSON.stringify(list));
  renderMaterials();
}

// Fórum
function renderForum() {
  const list = getForum();
  document.getElementById('stat-forum').textContent = list.length;
  const container = document.getElementById('forum-list');

  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state">Sem tópicos abertos no fórum. Cria uma nova pergunta para iniciar a discussão.</div>`;
    return;
  }

  container.innerHTML = list.map(f => `
    <div class="card">
      <div style="display:flex; justify-content:space-between; gap:12px;">
        <div>
          <h3>${escapeHTML(f.title)}</h3>
          <p style="margin:6px 0;">${escapeHTML(f.body)}</p>
          <span style="font-size:12px; color:var(--muted-fg);">Por <strong>${escapeHTML(f.author)}</strong></span>
        </div>
        <div style="display:flex; gap:6px; height:fit-content;">
          <button type="button" onclick="voteForum(${f.id})" class="btn btn-outline btn-xs">▲ ${f.votes}</button>
          ${currentUser.role === 'Administrador'
            ? `<button type="button" onclick="deleteForumPost(${f.id})" class="btn btn-outline btn-xs btn-danger">✕</button>`
            : ''}
        </div>
      </div>
      <div style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border); display:flex; flex-direction:column; gap:6px;">
        ${(f.replies || []).map(r => `<div style="background:var(--muted); padding:8px 12px; border-radius:10px; font-size:13px;">💬 ${escapeHTML(r)}</div>`).join('')}
        <form onsubmit="replyForum(event, ${f.id})" style="display:flex; gap:6px; margin-top:4px;">
          <input type="text" class="input" style="padding:7px 10px; font-size:13px;" placeholder="Escrever resposta..." required />
          <button type="submit" class="btn btn-outline btn-xs">Responder</button>
        </form>
      </div>
    </div>
  `).join('');
}

function voteForum(id) {
  const list = getForum().map(f => f.id === id ? { ...f, votes: f.votes + 1 } : f);
  localStorage.setItem('stub_forum', JSON.stringify(list));
  renderForum();
}

function addForumPost(e) {
  e.preventDefault();
  const list = getForum();
  list.unshift({
    id: Date.now(),
    title: document.getElementById('forum-title').value.trim(),
    body: document.getElementById('forum-body').value.trim(),
    author: currentUser.name,
    votes: 1,
    replies: []
  });
  localStorage.setItem('stub_forum', JSON.stringify(list));
  e.target.reset();
  toggleModal('modal-forum');
  renderForum();
}

function replyForum(e, id) {
  e.preventDefault();
  const input = e.target.querySelector('input');
  const text = input.value.trim();
  if (!text) return;
  const list = getForum().map(f => {
    if (f.id === id) {
      return { ...f, replies: [...(f.replies || []), `${text} — ${currentUser.name}`] };
    }
    return f;
  });
  localStorage.setItem('stub_forum', JSON.stringify(list));
  renderForum();
}

function deleteForumPost(id) {
  const list = getForum().filter(f => f.id !== id);
  localStorage.setItem('stub_forum', JSON.stringify(list));
  renderForum();
}

// Membros & Administração
function getRoleBadgeClass(role) {
  if (role === 'Administrador') return 'badge-admin';
  if (role === 'Tutor') return 'badge-tutor';
  return '';
}

function renderUsers() {
  const db = getUsersDB();
  const entries = Object.entries(db);
  const activeEntries = entries.filter(([, u]) => !u.banned);
  document.getElementById('stat-users').textContent = activeEntries.length;

  document.getElementById('users-list').innerHTML = activeEntries.map(([email, u]) => `
    <div class="card user-row">
      <div>
        <strong>${escapeHTML(u.name)}</strong>
        <span class="badge badge-sm ${getRoleBadgeClass(u.role)}">${escapeHTML(u.role)}</span><br />
        <span style="font-size:13px; color:var(--muted-fg);">${escapeHTML(u.course || 'Ensino Superior')}</span>
      </div>
      ${email !== currentUser.email
        ? `<button type="button" onclick="startChatWith('${escapeHTML(email)}')" class="btn btn-outline btn-xs">Mensagem</button>`
        : '<span style="font-size:12px; color:var(--muted-fg);">A tua conta</span>'}
    </div>
  `).join('');

  const searchInput = document.getElementById('admin-search');
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const filtered = entries.filter(([email, u]) =>
    email.includes(query) || u.name.toLowerCase().includes(query) || (u.course || '').toLowerCase().includes(query)
  );

  document.getElementById('admin-users-list').innerHTML = filtered.map(([email, u]) => {
    const isMainAdmin = email === ADMIN_EMAIL;
    const isBanned = Boolean(u.banned);
    return `
      <div class="card user-row ${isBanned ? 'user-row-banned' : ''}">
        <div>
          <strong>${escapeHTML(u.name)}</strong> <span style="font-size:12px; color:var(--muted-fg);">(${escapeHTML(email)})</span>
          ${isBanned ? '<span class="badge badge-sm badge-banned">SUSPENSA</span>' : ''}<br />
          <span style="font-size:12px; color:var(--muted-fg);">Cargo: <strong>${escapeHTML(u.role)}</strong> · ${escapeHTML(u.course || 'Ensino Superior')}</span>
        </div>
        <div class="admin-controls">
          ${isMainAdmin ? '<span style="font-size:12px; color:var(--muted-fg); font-weight:600;">Conta Principal</span>' : `
            <select class="role-select" onchange="changeUserRole('${escapeHTML(email)}', this.value)" title="Atribuir cargo">
              <option value="Estudante" ${u.role === 'Estudante' ? 'selected' : ''}>Estudante</option>
              <option value="Tutor" ${u.role === 'Tutor' ? 'selected' : ''}>Tutor</option>
              <option value="Administrador" ${u.role === 'Administrador' ? 'selected' : ''}>Administrador</option>
            </select>
            <button type="button" onclick="toggleBanUser('${escapeHTML(email)}')" class="btn btn-outline btn-xs ${isBanned ? 'btn-success' : 'btn-danger'}">
              ${isBanned ? 'Reativar' : 'Suspender'}
            </button>
            <button type="button" onclick="deleteUser('${escapeHTML(email)}')" class="btn btn-outline btn-xs btn-danger">Remover</button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

function changeUserRole(email, newRole) {
  if (email === ADMIN_EMAIL) return;
  const db = getUsersDB();
  if (!db[email]) return;
  db[email].role = newRole;
  saveUsersDB(db);
  renderUsers();
  populateDmRecipients();
}

function toggleBanUser(email) {
  if (email === ADMIN_EMAIL) return;
  const db = getUsersDB();
  if (!db[email]) return;
  db[email].banned = !db[email].banned;
  saveUsersDB(db);
  renderUsers();
  populateDmRecipients();
}

function deleteUser(email) {
  if (email === ADMIN_EMAIL) return;
  const db = getUsersDB();
  delete db[email];
  saveUsersDB(db);
  renderUsers();
  populateDmRecipients();
}

function clearAllContent() {
  localStorage.removeItem('stub_materials');
  localStorage.removeItem('stub_forum');
  localStorage.removeItem('stub_dms');
  renderMaterials();
  renderForum();
  renderDmHistory();
}

// Tutoria IA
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

// Mensagens Privadas
function populateDmRecipients() {
  const select = document.getElementById('dm-recipient');
  const db = getUsersDB();
  const others = Object.entries(db).filter(([email, u]) => email !== currentUser.email && !u.banned);

  if (others.length === 0) {
    select.innerHTML = `<option value="">Sem outros membros disponíveis</option>`;
    renderDmHistory();
    return;
  }

  const currentVal = select.value;
  select.innerHTML = others.map(([email, u]) =>
    `<option value="${escapeHTML(email)}">${escapeHTML(u.name)} (${escapeHTML(u.role)})</option>`
  ).join('');

  if (currentVal && others.some(([e]) => e === currentVal)) {
    select.value = currentVal;
  }
  renderDmHistory();
}

function startChatWith(email) {
  switchTab('mensagens');
  const select = document.getElementById('dm-recipient');
  select.value = email;
  renderDmHistory();
}

function getConversationKey(emailA, emailB) {
  return [emailA, emailB].sort().join('__');
}

function renderDmHistory() {
  const recipient = document.getElementById('dm-recipient').value;
  const box = document.getElementById('dm-history');
  if (!recipient) {
    box.innerHTML = `<div class="msg msg-ai">As conversas diretas ficam disponíveis assim que existirem outros membros registados.</div>`;
    return;
  }
  const dms = getDMs();
  const key = getConversationKey(currentUser.email, recipient);
  const msgs = dms[key] || [];
  if (msgs.length === 0) {
    box.innerHTML = `<div class="msg msg-ai">Sem mensagens nesta conversa. Escreve a primeira mensagem abaixo.</div>`;
    return;
  }
  box.innerHTML = msgs.map(m =>
    `<div class="msg ${m.from === currentUser.email ? 'msg-me' : 'msg-ai'}">${escapeHTML(m.text)}</div>`
  ).join('');
  box.scrollTop = box.scrollHeight;
}

function sendDm(e) {
  e.preventDefault();
  const recipient = document.getElementById('dm-recipient').value;
  const input = document.getElementById('dm-input');
  const text = input.value.trim();
  if (!recipient || !text) return;

  const dms = getDMs();
  const key = getConversationKey(currentUser.email, recipient);
  if (!dms[key]) dms[key] = [];
  dms[key].push({ from: currentUser.email, text, ts: Date.now() });
  localStorage.setItem('stub_dms', JSON.stringify(dms));

  input.value = '';
  renderDmHistory();
}

// Desafio Diário
const TARGET_WORD = 'ATOMO';
let guesses = [];

function renderWordleGrid() {
  const grid = document.getElementById('wordle-grid');
  let html = '';
  for (let r = 0; r < 5; r++) {
    const word = guesses[r] || '';
    html += `<div class="tiles-5">`;
    for (let c = 0; c < 5; c++) {
      const letter = word[c] || '';
      let cls = 'tile-empty';
      if (letter) {
        if (TARGET_WORD[c] === letter) cls = 'tile-pink';
        else if (TARGET_WORD.includes(letter)) cls = 'tile-blue';
        else cls = 'tile-gray';
      }
      html += `<div class="tile ${cls}">${letter}</div>`;
    }
    html += `</div>`;
  }
  grid.innerHTML = html;
}

function submitGuess(e) {
  e.preventDefault();
  const input = document.getElementById('wordle-input');
  const guess = input.value.trim().toUpperCase();
  if (guess.length !== 5 || guesses.length >= 5) return;

  guesses.push(guess);
  input.value = '';
  renderWordleGrid();

  const status = document.getElementById('wordle-status');
  if (guess === TARGET_WORD) {
    status.textContent = `🎉 Resolvido em ${guesses.length} tentativa(s).`;
    status.style.color = '#ec4899';
    document.getElementById('wordle-form').classList.add('hidden');
  } else if (guesses.length >= 5) {
    status.textContent = 'A palavra de hoje era ATOMO.';
  }
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

if (currentUser) {
  navigate('app');
} else {
  navigate('landing');
}
