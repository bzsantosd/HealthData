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
    const res = await fetch('/api/colaboradores');
    if (!res.ok) throw new Error(`Status ${res.status} ao buscar colaboradores`);
    
    const dados = await res.json();
    todosColaboradores = Array.isArray(dados) ? dados : (dados.data || []);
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

  const filtrados = todosColaboradores.filter(c => {
    const matchSearch = (c.nome || '').toLowerCase().includes(search) || (c.matricula || '').toLowerCase().includes(search);
    const matchSetor = setorFilter ? c.setor === setorFilter : true;
    const matchStatus = statusFilter ? c.status === statusFilter : true;
    return matchSearch && matchSetor && matchStatus;
  });

  const totalEl = document.getElementById('totalCount');
  if (totalEl) totalEl.innerText = todosColaboradores.length;

  const footerText = document.getElementById('footerCountText');
  if (footerText) footerText.innerText = `${filtrados.length} de ${todosColaboradores.length} colaboradores`;
  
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
    
    let asoClass = 'status-green';
    if (item.aso_status === 'A vencer') asoClass = 'status-yellow';
    if (item.aso_status === 'Vencido') asoClass = 'status-red';

    let statusClass = 'status-green';
    if (item.status === 'Pendente') statusClass = 'status-yellow';
    if (item.status === 'Desativado') statusClass = 'status-red';

    return `
      <tr>
        <td>
          <button class="star-btn ${item.favorito ? 'active' : ''}" onclick="toggleFavorito(${item.id}, ${item.favorito})">★</button>
        </td>
        <td>
          <div class="colab-cell">
            <div class="circle-avatar" style="background-color: ${avatarBg}">${initials}</div>
            <div>
              <div class="colab-name">${escapeHtml(item.nome)}</div>
              <div class="colab-sub">Mat. ${escapeHtml(item.matricula)} · ${escapeHtml(item.cargo)}</div><div class="colab-sub">${escapeHtml(item.email || "")}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="color: var(--text-main);">${escapeHtml(item.setor)}</div>
          <div class="colab-sub">${item.turno}</div>
        </td>
        <td><span class="badge-status ${statusClass}">${item.status || 'Ativo'}</span></td>
        <td><span class="badge-status ${asoClass}">${item.aso_status}</span></td>
        <td style="color: var(--text-muted);">${item.admissao || '-'}</td>
        <td style="text-align: right;">
          <button class="action-btn" title="Editar" onclick='prepararEdicao(${Number(item.id)})'>✏️</button>
          <button class="action-btn" title="Desativar" onclick="deletarColaborador(${item.id})">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');
}

document.getElementById('searchInput')?.addEventListener('input', renderizarTabela);
document.getElementById('filterSetor')?.addEventListener('change', renderizarTabela);
document.getElementById('filterStatus')?.addEventListener('change', renderizarTabela);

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
async function carregarMedicosAdmin(){
  const root=document.getElementById('adminMedicosList');
  if(!root)return;
  try{
    const response=await fetch('/api/admin/medicos');
    if(!response.ok)throw new Error();
    const rows=await response.json();
    root.innerHTML=rows.map(m=>'<div class="hd-row"><strong>'+escapeHtml(m.nome)+'</strong> · '+escapeHtml(m.especialidade)+' · '+escapeHtml(m.crm)+'<p class="subtitle">'+escapeHtml(m.email)+' · '+escapeHtml(m.status)+'</p></div>').join('')||'<p>Nenhum médico cadastrado.</p>';
  }catch{root.textContent='Não foi possível consultar os médicos.';}
}
document.querySelector('[data-tab="tab-cadastros"]')?.addEventListener('click',carregarMedicosAdmin);
document.getElementById('adminMedicoForm')?.addEventListener('submit',async e=>{
  e.preventDefault();
  const form=e.currentTarget,btn=form.querySelector('button[type=submit]'),status=document.getElementById('cadMedMensagem');
  btn.disabled=true;
  try{
    const response=await fetch('/api/admin/medicos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Erro no cadastro.');
    form.reset();status.textContent='Médico cadastrado. O acesso Ambulatório já está disponível.';await carregarMedicosAdmin();
  }catch(error){status.textContent=error.message;}finally{btn.disabled=false;}
});
