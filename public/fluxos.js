(() => {
  const role=document.body.dataset.requiredProfile;
  if(!['adm','amb','fun'].includes(role))return;
  const $=(id)=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api=async(url,method='GET',data)=>{const r=await fetch('/api/'+url,{method,headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});const j=await r.json();if(!r.ok)throw Error(j.error||j.message||'Erro na operação.');return j;};
  const btn=role==='fun'?'btn-solid-orange':'btn-primary-orange';
  const button=(label,attr='')=>'<button type="button" class="'+btn+'" '+attr+'>'+label+'</button>';
  const form=(id,body,label)=>'<form id="'+id+'" class="hd-form">'+body+'<button class="'+btn+'" type="submit">'+label+'</button></form>';
  const field=(label,html)=>'<label class="hd-field">'+label+html+'</label>';
  const card=(id,title,body)=>'<article class="hd-card" id="'+id+'"><h3>'+title+'</h3>'+body+'</article>';
  const style=document.createElement('style');style.textContent='.hd-card{border:1px solid var(--border-color,#79949b55);border-radius:12px;padding:18px;margin:16px 0;color:inherit;background:var(--bg-card,transparent)}.hd-card h3{margin:0 0 12px}.hd-form{display:flex;flex-wrap:wrap;align-items:end;gap:12px;margin:12px 0}.hd-field{display:grid;gap:5px;min-width:150px;flex:1}.hd-field input,.hd-field select,.hd-field textarea{font:inherit;color:inherit;background:var(--bg-input,transparent);border:1px solid #78959c88;border-radius:8px;padding:9px;min-width:0}.hd-field select option{color:#163b47;background:#fff}.hd-row{padding:10px 0;border-bottom:1px solid #78959c44;overflow-wrap:anywhere}.hd-row button,.hd-row a{margin:5px}.hd-status{margin:8px 0;white-space:pre-wrap}.hd-link{color:inherit;text-decoration:underline}.hd-points{font-size:26px;font-weight:700;margin:8px 0}';document.head.append(style);
  function showError(error){alert(error.message||String(error));}
  function bind(id,fn){$(id)?.addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button[type=submit]');b.disabled=true;try{await fn(e.target);}catch(error){showError(error);}finally{b.disabled=false;}});}
  async function fill(id,url){const root=$(id);if(!root)return;try{const rows=await api(url);root.innerHTML=rows.map(r=>'<option value="'+esc(r.username)+'">'+esc(r.nome||r.username)+' ('+esc(r.username)+')</option>').join('')||'<option value="">Nenhum funcionário</option>';}catch(error){root.textContent='';showError(error);}}
  const list=(id,rows,render)=>{$(id).innerHTML=rows.map(render).join('')||'<p>Nenhum registro.</p>';};
  const row=body=>'<div class="hd-row">'+body+'</div>';
  const link=(url,label)=>'<a class="hd-link" href="/api/'+url+'">'+label+'</a>';
  function addTab(tabId,title,html){
    const nav=document.querySelector('.sidebar-nav'),main=document.querySelector('.main-container');
    const b=document.createElement('button');b.type='button';b.className='nav-item';b.title=title;b.dataset.tab=tabId;b.setAttribute('aria-label',title);
    b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v16H4zM8 9h8M8 13h8M8 17h5"/></svg>';
    nav.insertBefore(b,nav.querySelector('[data-tab="tab-configuracoes"]'));
    const sec=document.createElement('section');sec.id=tabId;sec.className='tab-content';sec.innerHTML='<h1>'+title+'</h1>'+html;main.append(sec);
    b.addEventListener('click',()=>{document.querySelectorAll('.nav-item[data-tab],.tab-content').forEach(el=>el.classList.remove('active'));b.classList.add('active');sec.classList.add('active');refresh();});
    nav.addEventListener('click',e=>{const other=e.target.closest('[data-tab]');if(other&&other!==b){b.classList.remove('active');sec.classList.remove('active');}});
    for(const id of ['btnGoAlerts','btnUserSettings'])$(id)?.addEventListener('click',()=>{b.classList.remove('active');sec.classList.remove('active');});
  }
  let refresh=()=>{};
  if(role==='amb'){
    addTab('tab-fluxos','Documentos e relatórios',
      card('hd-doc','Documentos dos funcionários','<div id="hd-doc-list"></div>')+
      card('hd-report','Relatório ocupacional',link('ambulatorio/relatorio.xlsx','Exportar Excel (.xlsx)')+form('hd-report-form',field('Título','<input name="titulo" required maxlength="150">'),'Enviar ao administrador'))+
      card('hd-feedback','Encaminhar feedback para administração',form('hd-feedback-form',field('Funcionário','<select id="hd-feedback-user" name="usuario" required></select>')+field('Assunto','<select name="assunto"><option>Confirmação de consulta</option><option>Feedback de atendimento</option><option>Relatório disponível</option></select>')+field('Mensagem','<textarea name="mensagem" required maxlength="2000" placeholder="Data, horário ou orientação sem detalhes clínicos"></textarea>'),'Encaminhar'))+
      card('hd-reward','Solicitar recompensa',form('hd-reward-form',field('Funcionário','<select id="hd-user" name="usuario" required></select>')+field('Motivo preventivo','<input name="motivo" required maxlength="150" placeholder="Comparecimento a exame">')+field('Pontos','<input name="pontos" type="number" min="1" max="100" value="50" required>'),'Enviar para aprovação')));
    refresh=async()=>{try{list('hd-doc-list',await api('ambulatorio/documentos'),d=>row(esc(d.usuario)+' · '+esc(d.tipo)+' · '+esc(d.nome)+' · '+esc(d.status)+' '+link('ambulatorio/documentos/'+d.id,'Baixar')+button('Validar','data-doc="'+d.id+'" data-status="Validado"')+button('Solicitar revisão','data-doc="'+d.id+'" data-status="Revisar"')));await fill('hd-user','ambulatorio/destinatarios');await fill('hd-feedback-user','ambulatorio/destinatarios');}catch(e){showError(e);}};
    $('hd-doc-list').addEventListener('click',async e=>{const b=e.target.closest('[data-doc]');if(!b)return;try{await api('ambulatorio/documentos/'+b.dataset.doc,'PATCH',{status:b.dataset.status});refresh();}catch(err){showError(err);}});
    bind('hd-report-form',async f=>{await api('ambulatorio/relatorios','POST',{titulo:f.titulo.value});f.reset();alert('Relatório enviado ao administrador.');});
    bind('hd-feedback-form',async f=>{await api('ambulatorio/feedbacks','POST',{usuario:f.usuario.value,assunto:f.assunto.value,mensagem:f.mensagem.value});f.mensagem.value='';alert('Feedback encaminhado à administração.');});
    bind('hd-reward-form',async f=>{await api('ambulatorio/pontos','POST',{usuario:f.usuario.value,motivo:f.motivo.value,pontos:Number(f.pontos.value)});alert('Solicitação enviada.');});
    $('publicacoesGrid')?.addEventListener('click',async e=>{const b=e.target.closest('[data-edit-publication]');if(!b)return;try{const items=await api('ambulatorio/publicacoes');const p=items.find(x=>String(x.id)===b.dataset.editPublication);if(!p)return;$('publicacaoForm').dataset.editId=p.id;for(const [id,key] of [['Titulo','titulo'],['Categoria','categoria'],['Informacao','informacao'],['Status','status'],['Descricao','descricao']])$('publicacao'+id).value=p[key]||'';if(p.imagem){$('publicacaoPreview').src=p.imagem;$('publicacaoPreview').classList.add('visible');}else{$('publicacaoPreview').removeAttribute('src');$('publicacaoPreview').classList.remove('visible');}$('publicacaoModal').classList.add('active');}catch(err){showError(err);}});
  }else if(role==='adm'){
    addTab('tab-fluxos','Relatórios e recompensas',
      card('hd-reports','Relatórios recebidos','<div id="hd-reports-list"></div>')+
      card('hd-email','E-mail e feedback',form('hd-email-form',field('Funcionário','<select id="hd-user" name="destino" required></select>')+field('Assunto','<select name="assunto"><option>Confirmação de consulta</option><option>Feedback de atendimento</option><option>Relatório disponível</option></select>')+field('Mensagem','<textarea name="mensagem" maxlength="2000" required placeholder="Informe data, horário ou orientação administrativa"></textarea>'),'Enviar e-mail')+'<a class="hd-link" href="/caixa-email" target="_blank" rel="noopener">Abrir caixa de e-mails de demonstração</a>')+
      card('hd-feedback','Feedbacks encaminhados pelo ambulatório','<div id="hd-feedback-list"></div>')+
      card('hd-rewards','Solicitações de pontos','<div id="hd-points-list"></div>'));
    refresh=async()=>{try{list('hd-reports-list',await api('admin/relatorios'),r=>row(esc(r.titulo)+' · '+esc(r.criado_em)+' · '+r.total_exames+' exames · '+r.total_colaboradores+' colaboradores '+link('admin/relatorios/'+r.id+'.xlsx','Baixar Excel')));list('hd-points-list',await api('admin/pontos'),p=>row(esc(p.usuario)+' · '+esc(p.motivo)+' · '+p.pontos+' pontos · '+esc(p.status)+(p.status==='Pendente'?button('Aprovar','data-point="'+p.id+'" data-status="Aprovado"')+button('Recusar','data-point="'+p.id+'" data-status="Recusado"'):'')));list('hd-feedback-list',await api('admin/feedbacks'),m=>row(esc(m.usuario)+' · '+esc(m.assunto)+' · '+esc(m.status)+'<p>'+esc(m.mensagem)+'</p>'+(m.status==='Pendente'?button('Enviar ao funcionário','data-feedback="'+m.id+'"'):'')));
      const pending=(await api('admin/pontos')).filter(p=>p.status==='Pendente').length;
      $('hd-alert-link').textContent=pending+' solicitação(ões) de recompensa pendente(s).';
      await fill('hd-user','admin/destinatarios');}catch(e){showError(e);}};
    $('tab-alertas').insertAdjacentHTML('beforeend',card('hd-alert-reward','Recompensas','<p id="hd-alert-link"></p>'+button('Ver solicitações','id="hd-open-reward"')));
    $('hd-open-reward').onclick=()=>document.querySelector('[data-tab="tab-fluxos"]').click();
    $('hd-feedback-list').addEventListener('click',async e=>{const b=e.target.closest('[data-feedback]');if(!b)return;try{await api('admin/feedbacks/'+b.dataset.feedback+'/enviar','POST');refresh();}catch(err){showError(err);}});
    bind('hd-email-form',async f=>{await api('admin/email','POST',{destino:f.destino.value,assunto:f.assunto.value,mensagem:f.mensagem.value});f.mensagem.value='';alert('Mensagem registrada na caixa local.');});
    $('hd-points-list').addEventListener('click',async e=>{const b=e.target.closest('[data-point]');if(!b)return;try{await api('admin/pontos/'+b.dataset.point,'PATCH',{status:b.dataset.status});refresh();}catch(err){showError(err);}});
  }else{
    addTab('tab-fluxos','Meus documentos',
      card('hd-doc','Anexar documentos',form('hd-doc-form',field('Tipo','<select name="tipo"><option>Exame</option><option>Laudo</option><option>Atestado</option></select>')+field('Arquivo (até 5 MB)','<input name="arquivo" type="file" accept=".pdf,.png,.jpg,.jpeg" required>'),'Enviar ao ambulatório')+'<div id="hd-doc-list"></div>'));
    $('tab-perfil').insertAdjacentHTML('beforeend',card('hd-reward','Minhas recompensas','<p id="hd-level">Carregando...</p><p class="hd-points" id="hd-score">—</p><div id="hd-point-history"></div><p>Reconhecimento individual por participação em ações preventivas, sem ranking.</p>'));
    $('tab-alertas').insertAdjacentHTML('beforeend',card('hd-email','Mensagens recebidas',link('funcionario/relatorio.xlsx','Baixar meu relatório de exames (.xlsx)')+'<div id="hd-email-list"></div>'));
    refresh=async()=>{try{list('hd-doc-list',await api('funcionario/documentos'),d=>row(esc(d.tipo)+' · '+esc(d.nome)+' · '+esc(d.status)+' '+link('funcionario/documentos/'+d.id,'Baixar')));const p=await api('funcionario/pontos');$('hd-level').textContent=p.nivel;$('hd-score').textContent=p.total+' / '+p.teto+' pontos';list('hd-point-history',p.historico,h=>row(esc(h.motivo)+' · +'+h.pontos+' pontos'));list('hd-email-list',await api('funcionario/mensagens'),m=>row('<strong>'+esc(m.assunto)+'</strong><p>'+esc(m.mensagem)+'</p><small>'+esc(m.criado_em)+'</small>'));}catch(e){showError(e);}};
    bind('hd-doc-form',async f=>{const file=f.arquivo.files[0];if(!file||file.size>5*1024*1024)throw Error('Selecione arquivo de até 5 MB.');const dados=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});await api('funcionario/documentos','POST',{tipo:f.tipo.value,nome:file.name,dados});f.reset();refresh();});
    document.querySelector('[data-tab="tab-perfil"]')?.addEventListener('click',refresh);
    document.querySelector('[data-tab="tab-alertas"]')?.addEventListener('click',refresh);
    $('btnGoAlerts')?.addEventListener('click',refresh);
  }
  refresh();
})();