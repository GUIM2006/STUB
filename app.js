// =========================================================
// APLICAÇÃO LIGADA AO SUPABASE (PERFIS, MATERIAIS, FÓRUM, DMs)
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

let allProfiles = [];
let allMaterials = [];
let allForumPosts = [];
let currentDmMessages = [];

const SIMPLE_SAMPLE_MATERIAL = {
  title: 'Guia Rápido — Derivadas e Integrais',
  subject: 'Análise Matemática I',
  link: 'https://drive.google.com/drive/my-drive',
  description: 'Exemplo de registo com ligação direta a um ficheiro ou pasta do Google Drive.'
};

const SIMPLE_SAMPLE_FORUM = {
  title: 'Como organizar resumos por cadeira no Google Drive?',
  body: 'Exemplo simples de tópico no fórum para colocar questões e responder aos colegas.'
};

// Navegação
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
    document.getElementById('view-landing').classList.remove('hidden');
  }
}

function syncUserHeaderUI() {
  document.getElementById('user-name-display').textContent = currentUser.name;
  document.getElementById('user-role-display').textContent = `${currentUser.role} · ${currentUser.course || 'Ensino Superior'}`;
  document.getElementById('user-course-badge').textContent = currentUser.course || 'Ensino Superior';
  document.getElementById('welcome-heading').textContent = `Olá, ${currentUser.name}! 👋`;
  document.getElementById('stat-role').textContent = currentUser.role;
  document.getElementById('nav-admin').classList.toggle('hidden', currentUser.role !== 'Administrador' || currentUser.role === 'admin');
}

async function initApp() {
  syncUserHeaderUI();
  loadProfileForm();
  initAiChat();
  setupWordleRound();
  switchTab('painel');
  await refreshAllData();
}

async function refreshAllData() {
  await Promise.all([
    fetchProfiles(),
    fetchMaterials(),
    fetchForum()
  ]);
  populateDmRecipients();
}

function switchTab(tabId) {
  document.querySelectorAll('.app-tab').forEach(el => el.classList.add('hidden'));
  document.getElementById(`tab-${tabId}`).classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  if (tabId === 'perfil') {
    loadProfileForm();
  }
  if (tabId === 'mensagens') {
    populateDmRecipients();
  }
}

function toggleModal(id) {
  document.getElementById(id).classList.toggle('hidden');
}

// =========================================================
// O MEU PERFIL
// =========================================================
function loadProfileForm() {
  if (!currentUser) return;
  document.getElementById('prof-email').value = currentUser.email;
  document.getElementById('prof-name').value = currentUser.name || '';
  document.getElementById('prof-course').value = currentUser.course || '';
  document.getElementById('prof-bio').value = currentUser.bio || '';
  document.getElementById('prof-new-pass').value = '';
  document.getElementById('prof-feedback').classList.add('hidden');
}

async function saveUserProfile(e) {
  e.preventDefault();
  const newName = document.getElementById('prof-name').value.trim();
  const newCourse = document.getElementById('prof-course').value.trim() || 'Ensino Superior';
  const newBio = document.getElementById('prof-bio').value.trim();
  const newPass = document.getElementById('prof-new-pass').value;
  const feedbackEl = document.getElementById('prof-feedback');

  if (!newName) return;

  const { error } = await sb
    .from('profiles')
    .update({ name: newName, course: newCourse, bio: newBio })
    .eq('id', currentUser.id);

  if (error) {
    alert('Erro ao guardar perfil: ' + error.message);
    return;
  }

  if (newPass && newPass.length >= 6) {
    const { error: passErr } = await sb.auth.updateUser({ password: newPass });
    if (passErr) {
      alert('Perfil guardado, mas erro ao atualizar palavra-passe: ' + passErr.message);
      return;
    }
  }

  currentUser.name = newName;
  currentUser.course = newCourse;
  currentUser.bio = newBio;
  syncUserHeaderUI();
  document.getElementById('prof-new-pass').value = '';

  await fetchProfiles();
  populateDmRecipients();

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
  const { data, error } = await sb
    .from('materials')
    .select('*')
    .order('created_at', { ascending: false });

  if (!error && Array.isArray(data)) {
    allMaterials = data;
  }
  renderMaterials();
}

function renderMaterials() {
  document.getElementById('stat-materiais').textContent = allMaterials.length;
  const container = document.getElementById('materials-list');

  if (allMaterials.length === 0) {
    container.innerHTML = `<div class="empty-state">Ainda não existem materiais registados. Clica em <strong>"+ Adicionar material"</strong> para inserir um link do Google Drive ou em <strong>"Carregar exemplo simples"</strong>.</div>`;
    return;
  }

  container.innerHTML = allMaterials.map(m => {
    const safeLink = isValidHttpUrl(m.link) ? m.link : '';
    const linkLabel = isDriveUrl(safeLink) ? '📁 Abrir no Google Drive' : '🔗 Abrir ficheiro';
    const canDelete = currentUser.role === 'Administrador' || m.author_email === currentUser.email;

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

async function addMaterial(e) {
  e.preventDefault();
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

async function loadSampleContent() {
  if (allMaterials.length === 0) {
    await sb.from('materials').insert({
      ...SIMPLE_SAMPLE_MATERIAL,
      author: currentUser.name,
      author_email: currentUser.email
    });
  }
  if (allForumPosts.length === 0) {
    await sb.from('forum_posts').insert({
      ...SIMPLE_SAMPLE_FORUM,
      author: currentUser.name,
      author_email: currentUser.email,
      votes: 1
    });
  }
  await Promise.all([fetchMaterials(), fetchForum()]);
}

// =========================================================
// FÓRUM DE DÚVIDAS E RESPOSTAS
// =========================================================
async function fetchForum() {
  const { data: posts, error: pErr } = await sb
    .from('forum_posts')
    .select('*')
    .order('created_at', { ascending: false });

  const { data: replies, error: rErr } = await sb
    .from('forum_replies')
    .select('*')
    .order('created_at', { ascending: true });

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
      replies: repliesByPost[p.id] || []
    }));
  }
  renderForum();
}

function renderForum() {
  document.getElementById('stat-forum').textContent = allForumPosts.length;
  const container = document.getElementById('forum-list');

  if (allForumPosts.length === 0) {
    container.innerHTML = `<div class="empty-state">Sem tópicos abertos no fórum. Cria uma nova pergunta para iniciar a discussão.</div>`;
    return;
  }

  container.innerHTML = allForumPosts.map(f => {
    const replies = Array.isArray(f.replies) ? f.replies : [];
    const canDeletePost = currentUser.role === 'Administrador' || f.author_email === currentUser.email;

    const repliesHtml = replies.map(r => {
      const canDeleteReply = currentUser.role === 'Administrador' || r.author_email === currentUser.email;
      const timeStr = r.created_at
        ? new Date(r.created_at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
        : '';
      return `
        <div class="forum-reply-item">
          <div>
            <div>💬 ${escapeHTML(r.text)}</div>
            <span class="forum-reply-meta">Respondido por <strong>${escapeHTML(r.author)}</strong>${timeStr ? ' · ' + escapeHTML(timeStr) : ''}</span>
          </div>
          ${canDeleteReply
            ? `<button type="button" onclick="deleteForumReply(${r.id})" class="btn btn-ghost btn-xs btn-danger" title="Apagar resposta">✕</button>`
            : ''}
        </div>
      `;
    }).join('');

    return `
      <div class="card">
        <div style="display:flex; justify-content:space-between; gap:12px;">
          <div>
            <h3>${escapeHTML(f.title)}</h3>
            <p style="margin:6px 0;">${escapeHTML(f.body)}</p>
            <span style="font-size:12px; color:var(--muted-fg);">Colocada por <strong>${escapeHTML(f.author)}</strong> · ${replies.length} resposta(s)</span>
          </div>
          <div style="display:flex; gap:6px; height:fit-content;">
            <button type="button" onclick="voteForum(${f.id}, ${f.votes})" class="btn btn-outline btn-xs" title="Apoiar dúvida">▲ ${f.votes}</button>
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

async function voteForum(id, currentVotes) {
  await sb.from('forum_posts').update({ votes: (currentVotes || 0) + 1 }).eq('id', id);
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

async function deleteForumPost(postId) {
  await sb.from('forum_posts').delete().eq('id', postId);
  await fetchForum();
}

// =========================================================
// MEMBROS & ADMINISTRAÇÃO
// =========================================================
function getRoleBadgeClass(role) {
  if (role === 'Administrador') return 'badge-admin';
  if (role === 'Tutor') return 'badge-tutor';
  return '';
}

async function fetchProfiles() {
  const { data, error } = await sb
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true });

  if (!error && Array.isArray(data)) {
    allProfiles = data;
    const me = allProfiles.find(p => (p.email || '').toLowerCase() === currentUser.email);
    if (me) {
      currentUser.name = me.name;
      currentUser.course = me.course || 'Ensino Superior';
      currentUser.bio = me.bio || '';
      currentUser.role = me.role || 'Estudante';
      syncUserHeaderUI();
    }
  }
  renderUsers();
}

function renderUsers() {
  const activeProfiles = allProfiles.filter(u => !u.banned);
  document.getElementById('stat-users').textContent = activeProfiles.length;

  document.getElementById('users-list').innerHTML = activeProfiles.map(u => {
    const emailLower = (u.email || '').toLowerCase();
    return `
      <div class="card user-row">
        <div>
          <strong>${escapeHTML(u.name)}</strong>
          <span class="badge badge-sm ${getRoleBadgeClass(u.role)}">${escapeHTML(u.role)}</span><br />
          <span style="font-size:13px; color:var(--muted-fg);">${escapeHTML(u.course || 'Ensino Superior')}</span>
          ${u.bio ? `<p style="font-size:12px; color:var(--muted-fg); margin-top:4px;">${escapeHTML(u.bio)}</p>` : ''}
        </div>
        ${emailLower !== currentUser.email
          ? `<button type="button" onclick="startChatWith('${escapeHTML(emailLower)}')" class="btn btn-outline btn-xs">Mensagem privada</button>`
          : `<button type="button" onclick="switchTab('perfil')" class="btn btn-ghost btn-xs">Editar perfil</button>`}
      </div>
    `;
  }).join('');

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
    return `
      <div class="card user-row ${isBanned ? 'user-row-banned' : ''}">
        <div>
          <strong>${escapeHTML(u.name)}</strong> <span style="font-size:12px; color:var(--muted-fg);">(${escapeHTML(u.email)})</span>
          ${isBanned ? '<span class="badge badge-sm badge-banned">SUSPENSA</span>' : ''}<br />
          <span style="font-size:12px; color:var(--muted-fg);">Cargo: <strong>${escapeHTML(u.role)}</strong> · ${escapeHTML(u.course || 'Ensino Superior')}</span>
        </div>
        <div class="admin-controls">
          ${isSelf ? '<span style="font-size:12px; color:var(--muted-fg); font-weight:600;">A tua conta</span>' : `
            <select class="role-select" onchange="changeUserRole('${escapeHTML(u.id)}', this.value)" title="Atribuir cargo">
              <option value="Estudante" ${u.role === 'Estudante' ? 'selected' : ''}>Estudante</option>
              <option value="Tutor" ${u.role === 'Tutor' ? 'selected' : ''}>Tutor</option>
              <option value="Administrador" ${u.role === 'Administrador' ? 'selected' : ''}>Administrador</option>
            </select>
            <button type="button" onclick="toggleBanUser('${escapeHTML(u.id)}', ${isBanned})" class="btn btn-outline btn-xs ${isBanned ? 'btn-success' : 'btn-danger'}">
              ${isBanned ? 'Reativar' : 'Suspender'}
            </button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

async function changeUserRole(userId, newRole) {
  await sb.from('profiles').update({ role: newRole }).eq('id', userId);
  await fetchProfiles();
  populateDmRecipients();
}

async function toggleBanUser(userId, currentBanned) {
  await sb.from('profiles').update({ banned: !currentBanned }).eq('id', userId);
  await fetchProfiles();
  populateDmRecipients();
}

async function clearAllContent() {
  if (currentUser.role !== 'Administrador') return;
  await sb.from('forum_replies').delete().neq('id', 0);
  await sb.from('forum_posts').delete().neq('id', 0);
  await sb.from('materials').delete().neq('id', 0);
  await Promise.all([fetchMaterials(), fetchForum()]);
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
// MENSAGENS PRIVADAS (1-PARA-1 NO SUPABASE)
// =========================================================
function populateDmRecipients() {
  const select = document.getElementById('dm-recipient');
  const dmInput = document.getElementById('dm-input');
  const dmSubmit = document.querySelector('#dm-form button[type="submit"]');

  const others = allProfiles.filter(u => (u.email || '').toLowerCase() !== currentUser.email && !u.banned);

  if (others.length === 0) {
    select.innerHTML = `<option value="">Sem outros membros registados</option>`;
    dmInput.disabled = true;
    dmSubmit.disabled = true;
    renderDmHistory();
    return;
  }

  dmInput.disabled = false;
  dmSubmit.disabled = false;

  const currentVal = (select.value || '').toLowerCase();
  select.innerHTML = others.map(u => {
    const emailLower = (u.email || '').toLowerCase();
    return `<option value="${escapeHTML(emailLower)}">${escapeHTML(u.name)} (${escapeHTML(emailLower)})</option>`;
  }).join('');

  if (currentVal && others.some(u => (u.email || '').toLowerCase() === currentVal)) {
    select.value = currentVal;
  }
  renderDmHistory();
}

function startChatWith(email) {
  const emailLower = (email || '').toLowerCase();
  if (!emailLower || emailLower === currentUser.email) return;
  switchTab('mensagens');
  populateDmRecipients();
  const select = document.getElementById('dm-recipient');
  select.value = emailLower;
  renderDmHistory();
}

async function renderDmHistory() {
  const recipient = (document.getElementById('dm-recipient').value || '').toLowerCase();
  const me = (currentUser.email || '').toLowerCase();
  const box = document.getElementById('dm-history');
  const badge = document.getElementById('dm-privacy-badge');

  if (!recipient || recipient === me) {
    badge.textContent = '🔒 Sem destinatário selecionado';
    box.innerHTML = `<div class="msg msg-ai">Seleciona outro membro registado na lista acima para iniciar uma conversa privada 1-para-1.</div>`;
    return;
  }

  const targetProfile = allProfiles.find(u => (u.email || '').toLowerCase() === recipient);
  const recipientName = targetProfile ? targetProfile.name : recipient;
  badge.textContent = `🔒 Privado: tu & ${recipientName}`;

  const { data, error } = await sb
    .from('private_messages')
    .select('*')
    .or(`and(sender_email.ilike."${me}",recipient_email.ilike."${recipient}"),and(sender_email.ilike."${recipient}",recipient_email.ilike."${me}")`)
    .order('created_at', { ascending: true });

  if (error) {
    box.innerHTML = `<div class="msg msg-ai">Erro ao carregar mensagens privadas: ${escapeHTML(error.message)}</div>`;
    return;
  }

  currentDmMessages = data || [];
  if (currentDmMessages.length === 0) {
    box.innerHTML = `<div class="msg msg-ai">Conversa privada entre <strong>${escapeHTML(currentUser.name)}</strong> e <strong>${escapeHTML(recipientName)}</strong>.</div>`;
    return;
  }

  box.innerHTML = currentDmMessages.map(m => {
    const isMine = (m.sender_email || '').toLowerCase() === me;
    const senderLabel = isMine ? 'Tu' : escapeHTML(recipientName);
    const timeStr = m.created_at
      ? new Date(m.created_at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
      : '';
    return `
      <div class="msg ${isMine ? 'msg-me' : 'msg-ai'}">
        <div>${escapeHTML(m.text)}</div>
        <span class="msg-meta">${senderLabel}${timeStr ? ' · ' + timeStr : ''}</span>
      </div>
    `;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

async function sendDm(e) {
  e.preventDefault();
  const recipient = (document.getElementById('dm-recipient').value || '').toLowerCase();
  const me = (currentUser.email || '').toLowerCase();
  const input = document.getElementById('dm-input');
  const text = input.value.trim();

  if (!recipient || recipient === me || !text) return;

  const { error } = await sb.from('private_messages').insert({
    sender_email: me,
    recipient_email: recipient,
    text
  });

  if (error) {
    alert('Erro ao enviar mensagem privada: ' + error.message);
    return;
  }

  input.value = '';
  await renderDmHistory();
}

// =========================================================
// DESAFIO DIÁRIO (PALAVRAS DE 5 LETRAS)
// =========================================================
const WORD_BANK = [
  { word: 'ATOMO', category: 'Química', hint: 'Unidade básica da matéria' },
  { word: 'GRAFO', category: 'Computação', hint: 'Estrutura composta por vértices e arestas' },
  { word: 'VETOR', category: 'Álgebra', hint: 'Grandeza com módulo, direção e sentido' }
].filter(item => item.word.length === 5);

let wordIndex = 0;
let guesses = [];

function getActiveWordObj() {
  return WORD_BANK[wordIndex % WORD_BANK.length];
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

function submitGuess(e) {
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
    status.textContent = `🎉 Acertaste em ${guesses.length} tentativa(s)!`;
    status.style.color = '#ec4899';
    document.getElementById('wordle-form').classList.add('hidden');
  } else if (guesses.length >= 5) {
    status.style.color = 'var(--muted-fg)';
    status.textContent = `A palavra era ${target}. Clica em "Próxima palavra" para continuar.`;
  }
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

restoreSessionOnLoad();
