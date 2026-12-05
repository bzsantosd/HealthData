// Gerenciamento de Abas (Navegação SPA)
const navItems = document.querySelectorAll('.nav-item[data-tab]');
const tabContents = document.querySelectorAll('.tab-content');

function switchTab(tabId) {
  navItems.forEach(item => {
    item.classList.toggle('active', item.getAttribute('data-tab') === tabId);
  });
  tabContents.forEach(tab => {
    tab.classList.toggle('active', tab.id === tabId);
  });
}

navItems.forEach(item => {
  item.addEventListener('click', () => {
    const tabId = item.getAttribute('data-tab');
    if (tabId) switchTab(tabId);
  });
});

// Botão de notificação redireciona para a aba de alertas
document.getElementById('btnGoAlerts')?.addEventListener('click', () => switchTab('tab-alertas'));

document.getElementById('btnUserSettings')?.addEventListener('click', () => switchTab('tab-configuracoes'));

document.querySelectorAll('.settings-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const targetId = tab.dataset.settingsTab;
    document.querySelectorAll('.settings-tab').forEach(item => {
      const isActive = item === tab;
      item.classList.toggle('active', isActive);
      item.setAttribute('aria-selected', String(isActive));
    });
    document.querySelectorAll('.settings-panel').forEach(panel => {
      const isActive = panel.id === targetId;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    });
  });
});

const settingsProfileUsername = document.getElementById('settingsProfileUsername');
if (settingsProfileUsername) {
  settingsProfileUsername.textContent = sessionStorage.getItem('username') || 'adm@healthdata.com';
}

document.querySelector('button[title="Sair"]')?.addEventListener('click', async () => {
  await fetch('/api/logout', {method:'POST'}).catch(() => {});
  sessionStorage.clear();
  localStorage.removeItem('userProfile');
  localStorage.removeItem('username');
  window.location.assign('/');
});

// Sincronização de Tema
const themeToggle = document.getElementById('themeToggle');
const configThemeToggle = document.getElementById('configThemeToggle');
const themeIcon = document.getElementById('themeIcon');
const themeText = document.getElementById('themeText');

const sunIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>';
const moonIcon = '<svg class="theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15.5A8 8 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z"></path></svg>';

function toggleTheme(isDark) {
  const mode = isDark ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', mode);
  if (themeIcon) themeIcon.innerHTML = isDark ? moonIcon : sunIcon;
  if (themeText) themeText.innerText = isDark ? 'Escuro' : 'Claro';
  if (configThemeToggle) configThemeToggle.checked = isDark;
}

toggleTheme(document.documentElement.getAttribute('data-theme') === 'dark');

themeToggle?.addEventListener('click', () => {
  const isDark = document.documentElement.getAttribute('data-theme') !== 'dark';
  toggleTheme(isDark);
});

configThemeToggle?.addEventListener('change', (e) => {
  toggleTheme(e.target.checked);
});

// Lógica de Colaboradores (CRUD & Tabela)
let todosColaboradores = [];
let todosMedicosAdmin = [];
const avatarColors = ['#0d9488', '#2563eb', '#a855f7', '#d97706', '#dc2626', '#059669', '#db2777', '#4b5563'];

function getInitials(nome) {
  if (!nome) return '--';
  const parts = nome.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return nome.substring(0, 2).toUpperCase();
}

function getColorForName(str) {
  if (!str) return avatarColors[0];
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return avatarColors[Math.abs(hash) % avatarColors.length];
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>'"]/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[character]);
}

async function carregarPublicacoes() {
  const grid = document.getElementById('publicacoesGrid');
  if (!grid) return;
  try {
    const response = await fetch('/api/ambulatorio/publicacoes');
    if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
    const publicacoes = await response.json();
    if (!Array.isArray(publicacoes) || publicacoes.length === 0) {
      grid.innerHTML = '<p class="empty-state">Nenhuma publicação disponível no momento.</p>';
      return;
    }
    grid.innerHTML = publicacoes.map(publicacao => `
      <article class="dash-card">
        ${publicacao.imagem ? `<div class="card-img-wrapper"><img src="${escapeHtml(publicacao.imagem)}" alt="${escapeHtml(publicacao.titulo)}"><span class="tag-floating tag-orange">${escapeHtml(publicacao.categoria)}</span></div>` : ''}
        <div class="card-body">
          <h3>${escapeHtml(publicacao.titulo)}</h3>
          <p>${escapeHtml(publicacao.descricao)}</p>
        </div>
        <div class="card-footer-info"><span>${escapeHtml(publicacao.informacao || 'Publicado pelo ambulatório')}</span><span class="badge-outline-teal">${escapeHtml(publicacao.status)}</span></div>
      </article>
    `).join('');
  } catch (error) {
    grid.innerHTML = '<p class="empty-state">Não foi possível carregar as publicações.</p>';
    console.error('Erro ao carregar publicações:', error);
  }
}

// Modal
const modalForm = document.getElementById('modalForm');
const btnOpenModal = document.getElementById('btnOpenModal');
const btnCloseModal = document.getElementById('btnCloseModal');
const btnCancelModal = document.getElementById('btnCancelModal');
const form = document.getElementById('colabForm');

function openModal(editData = null) {
  form.reset();
  document.getElementById('colabEmail').readOnly = !!editData;
  document.getElementById('matricula').readOnly = !!editData;
  document.getElementById('colabPasswordGroup').hidden = !!editData;
  document.getElementById('colabPassword').required = !editData;
  document.getElementById('colabPassword').disabled = !!editData;
  document.getElementById('colabId').value = '';
  document.getElementById('modalTitle').innerText = 'Cadastrar Colaborador';

  if (editData) {
    document.getElementById('modalTitle').innerText = 'Editar Colaborador';
    document.getElementById('colabId').value = editData.id;
    document.getElementById('nome').value = editData.nome || '';
    document.getElementById('matricula').value = editData.matricula || '';
    document.getElementById('colabEmail').value = editData.email || '';
    document.getElementById('cargo').value = editData.cargo || '';
    document.getElementById('setor').value = editData.setor || '';
    document.getElementById('turno').value = editData.turno || '';
    document.getElementById('status').value = editData.status || 'Ativo';
    document.getElementById('aso_status').value = editData.aso_status || 'Em dia';
    document.getElementById('admissao').value = editData.admissao || '';
  }
  modalForm.classList.add('active');
}

function closeModal() { modalForm.classList.remove('active'); }

btnOpenModal?.addEventListener('click', () => openModal());
btnCloseModal?.addEventListener('click', closeModal);
btnCancelModal?.addEventListener('click', closeModal);

// Carregar Dados da API com Trativa de Erros
async function carregarColaboradores() {
  try {
    const [res, medicosRes] = await Promise.all([fetch('/api/colaboradores'),fetch('/api/admin/medicos')]);
    if (!res.ok || !medicosRes.ok) throw new Error('Não foi possível consultar colaboradores e médicos.');
    const [dados, medicos] = await Promise.all([res.json(),medicosRes.json()]);
    if (!Array.isArray(dados) || !Array.isArray(medicos)) throw new Error('Resposta inválida.');
    todosColaboradores = dados;
    todosMedicosAdmin = medicos;
    renderizarTabela();
  } catch (err) {
    console.error("Erro ao carregar colaboradores:", err);
    const tbody = document.getElementById('colabTableBody');
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--tag-red-text); padding:24px;">Falha de conexão com o banco de dados.</td></tr>`;
    }
  }
}

async function carregarIndicadores() {
  try {
    const response = await fetch('/api/ambulatorio/dashboard');
    if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
    const indicadores = await response.json();
    document.querySelectorAll('[data-metric]').forEach(element => {
      const value = indicadores[element.dataset.metric];
      if (value !== undefined) element.textContent = value;
    });
    const totalAlerts = document.querySelector('.notif-badge .count');
    if (totalAlerts) totalAlerts.textContent = indicadores.alertas;
    const asoSummary = document.getElementById('asoStatusSummary');
    if (asoSummary) {
      asoSummary.innerHTML = [
        ['Em dia', indicadores.asoEmDia],
        ['A vencer', indicadores.asoAVencer],
        ['Vencidos', indicadores.asosVencidos]
      ].map(([label, value]) => `<div class="goal-item"><div class="goal-header"><span>${label}</span><strong>${value}</strong></div></div>`).join('');
    }
    const examSummary = document.getElementById('examStatusSummary');
    if (examSummary) {
      examSummary.innerHTML = [
        ['Normais', indicadores.examesNormais, 'dot-green'],
        ['Alterados', indicadores.examesAlterados, 'dot-red'],
        ['Pendentes', indicadores.examesPendentes, 'dot-yellow']
      ].map(([label, value, dotClass]) => `<li><span class="dot ${dotClass}"></span><div><strong>${label}</strong><p>${value} registro(s)</p></div></li>`).join('');
    }
  } catch (error) {
    console.error('Erro ao carregar indicadores:', error);
    document.querySelectorAll('[data-metric]').forEach(element => {
      element.textContent = '—';
    });
  }
}

async function carregarAlertas() {
  const list = document.getElementById('adminAlertsList');
  const subtitle = document.getElementById('adminAlertSubtitle');
  if (!list) return;
  try {
    const response = await fetch('/api/ambulatorio/alertas');
    if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
    const alerts = await response.json();
    list.hidden = false;
    if (subtitle) subtitle.textContent = `${alerts.length} alerta(s) encontrados nos cadastros e exames.`;
    if (!Array.isArray(alerts) || alerts.length === 0) {
      list.innerHTML = '<p class="empty-state">Nenhuma pendência encontrada.</p>';
      return;
    }

    list.innerHTML = alerts.map(alert => {
      const isUrgent = ['Vencido', 'Alterado'].includes(alert.status);
      const severity = isUrgent ? 'red' : 'yellow';
      const title = alert.tipo === 'ASO' ? `ASO ${alert.status}` : `EXAME ${alert.status}`;
      const description = alert.descricao || `Situação do ASO: ${alert.status}.`;
      return `
        <article class="alert-card alert-border-${severity}">
          <div class="alert-header">
            <div class="alert-title text-${severity}">
              <span>${escapeHtml(title)}</span>
              <span class="alert-subtitle">· ${escapeHtml(alert.colaborador)} — Mat. ${escapeHtml(alert.matricula)}</span>
            </div>
            <span class="alert-date">${alert.data ? `Data: ${escapeHtml(alert.data)}` : 'Data não informada'}</span>
          </div>
          <p class="alert-desc">${escapeHtml(description)}</p>
        </article>
      `;
    }).join('');
  } catch (error) {
    list.innerHTML = '<p class="empty-state">Não foi possível carregar os alertas.</p>';
    list.hidden = false;
    if (subtitle) subtitle.textContent = 'Erro ao consultar alertas no banco de dados.';
    console.error('Erro ao carregar alertas:', error);
  }
}

// Renderização da Tabela
function renderizarTabela() {
  const search = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const setorFilter = document.getElementById('filterSetor')?.value || '';
  const statusFilter = document.getElementById('filterStatus')?.value || '';

  const perfilFilter = document.getElementById('filterPerfil')?.value || '';
  const registros = [...todosColaboradores.map(c=>({...c,perfil:'fun'})),...todosMedicosAdmin.map(m=>({...m,perfil:'amb',setor:'Ambulatório',turno:'—'}))];
  const filtrados = registros.filter(c => {
    const matchSearch = [c.nome,c.matricula,c.crm,c.email,c.especialidade].some(v=>String(v||'').toLowerCase().includes(search));
    const matchPerfil = !perfilFilter || c.perfil === perfilFilter;
    const matchSetor = setorFilter ? c.setor === setorFilter : true;
    const matchStatus = statusFilter ? c.status === statusFilter : true;
    return matchSearch && matchSetor && matchStatus && matchPerfil;
  });

  const totalEl = document.getElementById('totalCount');
  if (totalEl) totalEl.innerText = registros.length;

  const footerText = document.getElementById('footerCountText');
  if (footerText) footerText.innerText = `${filtrados.length} de ${registros.length} colaboradores · ${todosColaboradores.length} funcionários e ${todosMedicosAdmin.length} médicos`;
  
  const alertEl = document.getElementById('alertCount');
  if (alertEl) alertEl.innerText = todosColaboradores.filter(c => c.aso_status === 'Vencido').length;

  const tbody = document.getElementById('colabTableBody');
  if (!tbody) return;
  
  if (filtrados.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--text-muted); padding:24px;">Nenhum colaborador encontrado.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtrados.map(item => {
    const initials = getInitials(item.nome);
    const avatarBg = getColorForName(item.nome);
    const medico = item.perfil === 'amb';
    
    let asoClass = 'status-green';
    if (item.aso_status === 'A vencer') asoClass = 'status-yellow';
    if (item.aso_status === 'Vencido') asoClass = 'status-red';

    let statusClass = 'status-green';
    if (['Pendente','Ocupado'].includes(item.status)) statusClass = 'status-yellow';
    if (['Desativado','Indisponível'].includes(item.status)) statusClass = 'status-red';

    return `
      <tr>
        <td>
          ${medico ? '—' : `<button class="star-btn ${item.favorito ? 'active' : ''}" onclick="toggleFavorito(${Number(item.id)}, ${item.favorito ? 1 : 0})">★</button>`}
        </td>
        <td>
          <div class="colab-cell">
            <div class="circle-avatar" style="background-color: ${avatarBg}">${escapeHtml(initials)}</div>
            <div>
              <div class="colab-name">${escapeHtml(item.nome)}</div>
              <div class="colab-sub">${medico ? `Médico · CRM ${escapeHtml(item.crm)} · ${escapeHtml(item.especialidade)}` : `Funcionário · Mat. ${escapeHtml(item.matricula)} · ${escapeHtml(item.cargo)}`}</div><div class="colab-sub">${escapeHtml(item.email || "")}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="color: var(--text-main);">${escapeHtml(item.setor)}</div>
          <div class="colab-sub">${escapeHtml(item.turno)}</div>
        </td>
        <td><span class="badge-status ${statusClass}">${escapeHtml(item.status || 'Ativo')}</span></td>
        <td>${medico ? '—' : `<span class="badge-status ${asoClass}">${escapeHtml(item.aso_status)}</span>`}</td>
        <td style="color: var(--text-muted);">${medico ? '—' : escapeHtml(item.admissao || '—')}</td>
        <td style="text-align: right;">
          ${medico ? `<button class="action-btn" title="Editar médico" onclick="editarMedicoAdmin(${Number(item.id)})">✏️</button>` : `<button class="action-btn" title="Editar funcionário" onclick="prepararEdicao(${Number(item.id)})">✏️</button>
          <button class="action-btn" title="Desativar" onclick="deletarColaborador(${Number(item.id)})">🗑️</button>`}
        </td>
      </tr>
    `;
  }).join('');
}

document.getElementById('searchInput')?.addEventListener('input', renderizarTabela);
document.getElementById('filterSetor')?.addEventListener('change', renderizarTabela);
document.getElementById('filterStatus')?.addEventListener('change', renderizarTabela);
document.getElementById('filterPerfil')?.addEventListener('change', renderizarTabela);
document.querySelector('[data-tab="tab-colaboradores"]')?.addEventListener('click', carregarColaboradores);

// Envio do Formulário (POST / PUT)
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const id = document.getElementById('colabId').value;
  const payload = {
    nome: document.getElementById('nome').value,
    matricula: document.getElementById('matricula').value,
    email: document.getElementById('colabEmail').value,
    ...(!id ? {password:document.getElementById('colabPassword').value} : {}),
    cargo: document.getElementById('cargo').value,
    setor: document.getElementById('setor').value,
    turno: document.getElementById('turno').value,
    status: document.getElementById('status').value,
    aso_status: document.getElementById('aso_status').value,
    admissao: document.getElementById('admissao').value,
  };

  const url = id ? `/api/colaboradores/${id}` : '/api/colaboradores';
  const method = id ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || `Erro HTTP ${res.status}`);
    }

    closeModal();
    await carregarColaboradores();
  } catch (err) {
    alert(`Erro ao salvar no banco de dados: ${err.message}`);
    console.error("Erro ao enviar dados:", err);
  }
});

window.prepararEdicao = (id) => openModal(todosColaboradores.find(item=>item.id===id));

window.toggleFavorito = async (id, estadoAtual) => {
  try {
    await fetch(`/api/colaboradores/${id}/favorito`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ favorito: !estadoAtual })
    });
    carregarColaboradores();
  } catch (err) {
    console.error("Erro ao favoritar:", err);
  }
};

window.deletarColaborador = async (id) => {
  if (confirm('Deseja desativar este colaborador? O histórico será preservado.')) {
    try {
      const response = await fetch(`/api/colaboradores/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Não foi possível desativar.');
      carregarColaboradores();
    } catch (err) {
      console.error("Erro ao excluir:", err);
    }
  }
};

// Inicializa a listagem
carregarColaboradores();
carregarIndicadores();
carregarPublicacoes();
carregarAlertas();
document.getElementById('btnCadastroFuncionario')?.addEventListener('click',()=>openModal());

const adminMedicoModal=document.getElementById('adminMedicoModal');
const adminMedicoForm=document.getElementById('adminMedicoForm');
function abrirMedicoAdmin(medico=null){
  adminMedicoForm.reset();
  document.getElementById('cadMedId').value=medico?.id || '';
  document.getElementById('adminMedicoTitle').textContent=medico?'Editar Médico':'Cadastrar Médico';
  document.getElementById('cadMedMensagem').textContent='';
  const senha=document.getElementById('cadMedSenha');
  senha.required=!medico;
  senha.disabled=!!medico;
  document.getElementById('cadMedSenhaGroup').hidden=!!medico;
  document.getElementById('cadMedEmail').readOnly=!!medico;
  if(medico){
    for(const [id,key] of [['cadMedNome','nome'],['cadMedEspecialidade','especialidade'],['cadMedCrm','crm'],['cadMedTelefone','telefone'],['cadMedEmail','email'],['cadMedStatus','status']]){
      document.getElementById(id).value=medico[key]||'';
    }
  }
  adminMedicoModal.classList.add('active');
  document.getElementById('cadMedNome').focus();
}
function fecharMedicoAdmin(){
  adminMedicoModal.classList.remove('active');
  adminMedicoForm.reset();
}
document.getElementById('btnCadastroMedico')?.addEventListener('click',()=>abrirMedicoAdmin());
document.getElementById('btnOpenMedicoAdmin')?.addEventListener('click',()=>abrirMedicoAdmin());
document.getElementById('btnCloseMedicoAdmin')?.addEventListener('click',fecharMedicoAdmin);
document.getElementById('btnCancelMedicoAdmin')?.addEventListener('click',fecharMedicoAdmin);
adminMedicoModal?.addEventListener('click',e=>{if(e.target===adminMedicoModal)fecharMedicoAdmin();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&adminMedicoModal.classList.contains('active'))fecharMedicoAdmin();});
window.editarMedicoAdmin=id=>{
  const medico=todosMedicosAdmin.find(m=>m.id===id);
  if(medico)abrirMedicoAdmin(medico);
};
adminMedicoForm?.addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=adminMedicoForm.querySelector('button[type=submit]'),status=document.getElementById('cadMedMensagem');
  const id=document.getElementById('cadMedId').value;
  btn.disabled=true;
  try{
    const response=await fetch(id?'/api/admin/medicos/'+encodeURIComponent(id):'/api/admin/medicos',{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(adminMedicoForm)))});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Erro no cadastro.');
    fecharMedicoAdmin();
    await carregarColaboradores();
    switchTab('tab-colaboradores');
  }catch(error){status.textContent=error.message;}finally{btn.disabled=false;}
});
