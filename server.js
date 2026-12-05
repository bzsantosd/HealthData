const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const dbPath = process.env.HEALTHDATA_DB || path.resolve(__dirname, 'healthdata.local.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('Erro no SQLite:', err.message);
  else console.log(`Conectado ao SQLite em: ${dbPath}`);
});

function criarHashSenha(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verificarSenha(password, salt, hash) {
  const candidate = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  return stored.length === candidate.length && crypto.timingSafeEqual(candidate, stored);
}

// Middleware para JSON e URL Encoded
app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: true }));

// ==========================================
// ROTAS DE TELA (LOGIN E PAINÉIS)
// ==========================================

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
  if (req.path === '/admin') return res.redirect('/admin/');
  res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'));
});

app.get('/ambulatorio', (req, res) => {
  if (req.path === '/ambulatorio') return res.redirect('/ambulatorio/');
  res.sendFile(path.join(__dirname, 'public', 'ambulatorio', 'index.html'));
});

app.get('/funcionario', (req, res) => {
  if (req.path === '/funcionario') return res.redirect('/funcionario/');
  res.sendFile(path.join(__dirname, 'public', 'funcionario', 'index.html'));
});

// Servir arquivos estáticos da pasta public
app.use(express.static(path.join(__dirname, 'public')));
app.use('/admin', express.static(path.join(__dirname, 'public/admin')));
app.use('/ambulatorio', express.static(path.join(__dirname, 'public/ambulatorio')));
app.use('/funcionario', express.static(path.join(__dirname, 'public/funcionario')));

// Banco de Dados SQLite
// Inicialização das Tabelas do Banco de Dados
// ==========================================
// ROTAS DA API: AUTENTICAÇÃO / LOGIN
// ==========================================
const fluxos = require('./fluxos');
const iniciar = fluxos(app, db, criarHashSenha, verificarSenha);

// ==========================================
// ROTAS DA API: AMBULATÓRIO
// ==========================================
app.get('/api/ambulatorio/dashboard', (req, res) => {
  db.get(`
    SELECT
      (SELECT COUNT(*) FROM colaboradores WHERE status = 'Ativo') AS ativos,
      (SELECT COUNT(*) FROM colaboradores WHERE aso_status = 'Vencido') AS asosVencidos,
      (SELECT COUNT(*) FROM colaboradores WHERE aso_status IN ('Vencido', 'A vencer')) +
        (SELECT COUNT(*) FROM exames WHERE resultado IN ('Alterado', 'Em Análise', 'Pendente')) AS alertas,
      (SELECT COUNT(*) FROM exames WHERE strftime('%Y-%m', data) = strftime('%Y-%m', 'now', 'localtime')) AS examesMes,
      (SELECT COUNT(*) FROM exames) AS examesTotal,
      (SELECT COUNT(*) FROM colaboradores WHERE aso_status = 'Em dia') AS asoEmDia,
      (SELECT COUNT(*) FROM colaboradores WHERE aso_status = 'A vencer') AS asoAVencer,
      (SELECT COUNT(*) FROM exames WHERE resultado = 'Normal') AS examesNormais,
      (SELECT COUNT(*) FROM exames WHERE resultado = 'Alterado') AS examesAlterados,
      (SELECT COUNT(*) FROM exames WHERE resultado IN ('Em Análise', 'Pendente')) AS examesPendentes
  `, [], (err, row) => {
    if (err) return res.status(500).json({ error: 'Não foi possível carregar os indicadores.' });
    res.json(row);
  });
});

app.get('/api/ambulatorio/alertas', (req, res) => {
  db.all(`
    SELECT 'ASO' AS tipo, nome AS colaborador, matricula, aso_status AS status,
      proximo_exame AS data, '' AS descricao
    FROM colaboradores
    WHERE aso_status IN ('Vencido', 'A vencer')
    UNION ALL
    SELECT 'Exame' AS tipo, c.nome AS colaborador, c.matricula, e.resultado AS status,
      e.data, e.tipo || CASE WHEN e.observacao IS NOT NULL AND e.observacao != '' THEN ' — ' || e.observacao ELSE '' END AS descricao
    FROM exames e
    JOIN colaboradores c ON c.nome = e.colaborador
    WHERE e.resultado IN ('Alterado', 'Em Análise', 'Pendente')
    ORDER BY data DESC
  `, [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Não foi possível carregar os alertas.' });
    res.json(rows);
  });
});

app.get('/api/funcionario/dashboard', (req, res) => {
  const username = req.user.username;
  if (!username) return res.status(400).json({ error: 'Usuário não informado.' });
  db.get(`
    SELECT c.nome, c.proximo_exame, c.aso_status, c.alergias, c.comorbidades,
      (SELECT COUNT(*) FROM exames e WHERE e.colaborador = c.nome) AS exames,
      (SELECT COUNT(*) FROM exames e WHERE e.colaborador = c.nome AND e.resultado IN ('Alterado', 'Em Análise')) AS alertas
    FROM colaboradores c
    JOIN usuarios u ON u.matricula = c.matricula
    WHERE u.username = ? AND u.profile = 'fun'
  `, [username], (err, row) => {
    if (err) return res.status(500).json({ error: 'Não foi possível carregar os indicadores.' });
    if (!row) return res.status(404).json({ error: 'Perfil de funcionário não encontrado.' });
    db.all(`
      SELECT tipo, data, resultado
      FROM exames
      WHERE colaborador = ?
      ORDER BY data DESC
      LIMIT 5
    `, [row.nome], (examsErr, exams) => {
      if (examsErr) return res.status(500).json({ error: 'Não foi possível carregar o histórico de exames.' });
      res.json({ ...row, examesRecentes: exams });
    });
  });
});

app.get('/api/ambulatorio/exames', (req, res) => {
  db.all('SELECT * FROM exames ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/ambulatorio/exames', (req, res) => {
  const { id, colaborador, tipo, data, resultado, medico, observacao } = req.body;
  const query = `INSERT INTO exames (id, colaborador, tipo, data, resultado, medico, observacao) VALUES (?, ?, ?, ?, ?, ?, ?)`;
  
  db.run(query, [id, colaborador, tipo, data, resultado, medico, observacao], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id, colaborador, tipo, data, resultado, medico, observacao });
  });
});

app.put('/api/ambulatorio/exames/:id', (req, res) => {
  const { id } = req.params;
  const { colaborador, tipo, data, resultado, medico, observacao } = req.body;
  const query = `UPDATE exames SET colaborador = ?, tipo = ?, data = ?, resultado = ?, medico = ?, observacao = ? WHERE id = ?`;

  db.run(query, [colaborador, tipo, data, resultado, medico, observacao, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Exame não encontrado' });
    res.json({ id, colaborador, tipo, data, resultado, medico, observacao });
  });
});

app.delete('/api/ambulatorio/exames/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM exames WHERE id = ?', [id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Exame não encontrado' });
    res.json({ ok: true, deletedId: id });
  });
});

app.get('/api/ambulatorio/medicos', (req, res) => {
  db.all('SELECT * FROM medicos ORDER BY id ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

function emailNormalizado(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
function texto(value) { return typeof value === 'string' ? value.trim() : ''; }
function senhaValida(value) { return typeof value === 'string' && value.length >= 4 && value.length <= 256; }
function erroCadastro(status,message) { return Object.assign(new Error(message),{status}); }
const cadastroSeguro = handler => async (req,res) => {
  try { await handler(req,res); }
  catch (error) {
    if (error.status) return res.status(error.status).json({error:error.message});
    if (error.code && error.code.startsWith('SQLITE_CONSTRAINT')) return res.status(409).json({error:'E-mail ou matrícula já cadastrados.'});
    console.error(error.message);
    res.status(500).json({error:'Não foi possível salvar o cadastro.'});
  }
};
async function transacaoCadastro(fn) {
  const conn = new sqlite3.Database(dbPath);
  conn.configure('busyTimeout',5000);
  const run=(sql,p=[])=>new Promise((resolve,reject)=>conn.run(sql,p,function(e){e?reject(e):resolve(this);}));
  const get=(sql,p=[])=>new Promise((resolve,reject)=>conn.get(sql,p,(e,r)=>e?reject(e):resolve(r)));
  try {
    await run('BEGIN IMMEDIATE');
    const result=await fn(run,get);
    await run('COMMIT');
    return result;
  } catch(error) {
    await run('ROLLBACK').catch(()=>{});
    throw error;
  } finally { await new Promise(resolve=>conn.close(()=>resolve())); }
}
async function criarConta(run,get,email,profile,password,matricula=null) {
  if(await get('SELECT id FROM usuarios WHERE username=? COLLATE NOCASE',[email]))throw erroCadastro(409,'E-mail já cadastrado.');
  const {salt,hash}=criarHashSenha(password);
  await run('INSERT INTO usuarios(username,profile,password_salt,password_hash,matricula) VALUES(?,?,?,?,?)',[email,profile,salt,hash,matricula]);
}
function validarMedico(p,novo) {
  if(!texto(p.nome)||!texto(p.especialidade)||!texto(p.crm)||!emailNormalizado(p.email))return 'Informe nome, especialidade, CRM e e-mail válido.';
  if(!['Disponível','Ocupado','Indisponível'].includes(p.status))return 'Status médico inválido.';
  if(novo&&!senhaValida(p.password))return 'Informe uma senha de 4 a 256 caracteres.';
  return null;
}
const criarMedico=cadastroSeguro(async(req,res)=>{
  const p=req.body||{},erro=validarMedico(p,true);
  if(erro)return res.status(400).json({error:erro});
  const email=emailNormalizado(p.email);
  const result=await transacaoCadastro(async(run,get)=>{
    if(await get('SELECT id FROM medicos WHERE crm=? COLLATE NOCASE',[texto(p.crm)]))throw erroCadastro(409,'CRM já cadastrado.');
    await criarConta(run,get,email,'amb',p.password);
    const r=await run('INSERT INTO medicos(nome,especialidade,crm,telefone,email,status) VALUES(?,?,?,?,?,?)',[texto(p.nome),texto(p.especialidade),texto(p.crm),texto(p.telefone),email,p.status]);
    return await get('SELECT * FROM medicos WHERE id=?',[r.lastID]);
  });
  res.status(201).json(result);
});
app.post('/api/admin/medicos',criarMedico);
app.get('/api/admin/medicos', (req,res)=>{
  db.all('SELECT * FROM medicos ORDER BY nome',[],(err,rows)=>err?res.status(500).json({error:'Erro ao consultar médicos.'}):res.json(rows));
});
app.post('/api/ambulatorio/medicos', (req,res)=>res.status(403).json({error:'O cadastro de médicos é exclusivo do administrador.'}));
const editarMedico=cadastroSeguro(async(req,res)=>{
  const p=req.body||{},erro=validarMedico(p,false);
  if(erro)return res.status(400).json({error:erro});
  const result=await transacaoCadastro(async(run,get)=>{
    const row=await get('SELECT * FROM medicos WHERE id=?',[req.params.id]);
    if(!row)throw erroCadastro(404,'Médico não encontrado.');
    if(emailNormalizado(p.email)!==row.email.toLowerCase())throw erroCadastro(400,'O e-mail vinculado ao acesso não pode ser alterado nesta tela.');
    if(await get('SELECT id FROM medicos WHERE crm=? COLLATE NOCASE AND id<>?',[texto(p.crm),row.id]))throw erroCadastro(409,'CRM já cadastrado.');
    const atendimentos=Number(p.atendimentos??row.atendimentos??0),avaliacao=Number(p.avaliacao??row.avaliacao??5);
    if(!Number.isInteger(atendimentos)||atendimentos<0||!Number.isFinite(avaliacao)||avaliacao<0||avaliacao>5)throw erroCadastro(400,'Atendimentos ou avaliação inválidos.');
    await run('UPDATE medicos SET nome=?,especialidade=?,crm=?,telefone=?,status=?,atendimentos=?,avaliacao=? WHERE id=?',[texto(p.nome),texto(p.especialidade),texto(p.crm),texto(p.telefone),p.status,atendimentos,avaliacao,row.id]);
    return await get('SELECT * FROM medicos WHERE id=?',[row.id]);
  });
  res.json(result);
});
app.put('/api/ambulatorio/medicos/:id',editarMedico);
app.put('/api/admin/medicos/:id',editarMedico);
app.delete('/api/ambulatorio/medicos/:id', (req,res)=>res.status(403).json({error:'Utilize o status Indisponível para manter o histórico do médico.'}));

app.get('/api/ambulatorio/colaboradores', (req, res) => {
  db.all('SELECT * FROM colaboradores', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// ==========================================
// ROTAS DA API: GESTÃO DE COLABORADORES (ADMIN)
// ==========================================
app.get('/api/colaboradores', (req, res) => {
  db.all('SELECT * FROM colaboradores ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/colaboradores/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM colaboradores WHERE id = ?', [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Colaborador não encontrado' });
    res.json(row);
  });
});

function validarColaborador(payload) {
  if (typeof payload.nome !== 'string' || !payload.nome.trim() || typeof payload.matricula !== 'string' || !payload.matricula.trim()) return 'Nome e matrícula são obrigatórios.';
  if (!emailNormalizado(payload.email)) return 'Informe um e-mail válido.';
  if (!['Manhã', 'Tarde', 'Noite'].includes(payload.turno)) return 'Selecione um turno válido: Manhã, Tarde ou Noite.';
  if (!['Pendente', 'Ativo', 'Desativado'].includes(payload.status)) return 'Selecione um status válido: Pendente, Ativo ou Desativado.';
  return null;
}

app.post('/api/colaboradores', cadastroSeguro(async (req,res)=>{
  if(req.user.profile!=='adm')return res.status(403).json({error:'Cadastro exclusivo do administrador.'});
  const p=req.body||{},erro=validarColaborador(p);
  if(erro)return res.status(400).json({error:erro});
  if(!senhaValida(p.password))return res.status(400).json({error:'Informe uma senha de 4 a 256 caracteres.'});
  const email=emailNormalizado(p.email),matricula=texto(p.matricula);
  const result=await transacaoCadastro(async(run,get)=>{
    if(await get('SELECT id FROM colaboradores WHERE matricula=?',[matricula]))throw erroCadastro(409,'Matrícula já cadastrada.');
    await criarConta(run,get,email,'fun',p.password,matricula);
    const r=await run('INSERT INTO colaboradores(nome,matricula,email,cargo,setor,turno,status,aso_status,admissao,favorito) VALUES(?,?,?,?,?,?,?,?,?,?)',[texto(p.nome),matricula,email,texto(p.cargo),texto(p.setor),p.turno,p.status,p.aso_status||'Em dia',texto(p.admissao),p.favorito?1:0]);
    return await get('SELECT * FROM colaboradores WHERE id=?',[r.lastID]);
  });
  res.status(201).json(result);
}));
app.put('/api/colaboradores/:id', cadastroSeguro(async(req,res)=>{
  const p=req.body||{},erro=validarColaborador(p);
  if(erro)return res.status(400).json({error:erro});
  const result=await transacaoCadastro(async(run,get)=>{
    const row=await get('SELECT * FROM colaboradores WHERE id=?',[req.params.id]);
    if(!row)throw erroCadastro(404,'Colaborador não encontrado.');
    if(emailNormalizado(p.email)!==row.email.toLowerCase()||texto(p.matricula)!==row.matricula)throw erroCadastro(400,'E-mail e matrícula vinculados ao acesso não podem ser alterados nesta tela.');
    await run('UPDATE colaboradores SET nome=?,cargo=?,setor=?,turno=?,status=?,aso_status=?,admissao=? WHERE id=?',[texto(p.nome),texto(p.cargo),texto(p.setor),p.turno,p.status,p.aso_status||'Em dia',texto(p.admissao),row.id]);
    return await get('SELECT * FROM colaboradores WHERE id=?',[row.id]);
  });
  res.json(result);
}));

app.patch('/api/colaboradores/:id/favorito', (req, res) => {
  const { id } = req.params;
  const { favorito } = req.body || {};

  db.run('UPDATE colaboradores SET favorito = ? WHERE id = ?', [favorito ? 1 : 0, id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Colaborador não encontrado' });
    res.json({ ok: true, favorito: !!favorito });
  });
});

app.delete('/api/colaboradores/:id', (req, res) => {
  const { id } = req.params;
  db.run("UPDATE colaboradores SET status='Desativado' WHERE id = ?", [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Colaborador não encontrado' });
    res.json({ ok: true, id: Number(id), status: 'Desativado' });
  });
});

// ==========================================
// ROTAS DA API: FUNCIONÁRIO
// ==========================================
function montarPerfil(row) {
  const alergias = (row.alergias || '').split('\n').map(item => item.trim()).filter(Boolean);
  const comorbidades = (row.comorbidades || '').split('\n').map(item => item.trim()).filter(Boolean);

  return {
    nome: row.nome,
    email: row.email,
    matricula: row.matricula,
    cargo: row.cargo || '-',
    setor: row.setor || '-',
    turno: row.turno || '-',
    status: row.status || '-',
    idade: null,
    tipoSanguineo: row.tipo_sanguineo || '-',
    admissao: row.admissao || '-',
    regime: row.regime || '-',
    alergias,
    comorbidades,
    condicoes: [
      ...alergias.map(desc => ({ tipo: 'Alergia', desc, cor: 'red' })),
      ...comorbidades.map(desc => ({ tipo: 'Comorbidade', desc, cor: 'orange' }))
    ]
  };
}

app.get('/api/funcionario/perfil', (req, res) => {
  const username = req.user.username;
  if (!username) return res.status(400).json({ error: 'Usuário não informado.' });
  db.get(`
    SELECT c.* FROM colaboradores c
    JOIN usuarios u ON u.matricula = c.matricula
    WHERE u.username = ? AND u.profile = 'fun'
  `, [username], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Perfil de funcionário não encontrado.' });
    res.json(montarPerfil(row));
  });
});

app.put('/api/funcionario/perfil', (req, res) => {
  const username = req.user.username;
  if (!username) return res.status(400).json({ error: 'Usuário não informado.' });
  const alergias = String(req.body?.alergias || '').split('\n').map(item => item.trim()).filter(Boolean).join('\n');
  const comorbidades = String(req.body?.comorbidades || '').split('\n').map(item => item.trim()).filter(Boolean).join('\n');

  db.run(`
    UPDATE colaboradores SET alergias = ?, comorbidades = ?
    WHERE matricula = (SELECT matricula FROM usuarios WHERE username = ? AND profile = 'fun')
  `, [alergias, comorbidades, username], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Colaborador não encontrado' });
    db.get(`
      SELECT c.* FROM colaboradores c
      JOIN usuarios u ON u.matricula = c.matricula
      WHERE u.username = ? AND u.profile = 'fun'
    `, [username], (selectErr, row) => {
      if (selectErr) return res.status(500).json({ error: selectErr.message });
      res.json(montarPerfil(row));
    });
  });
});

app.get('/api/funcionario/alertas', (req, res) => {
  const username = req.user.username;
  if (!username) return res.status(400).json({ error: 'Usuário não informado.' });
  db.get(`
    SELECT c.nome FROM colaboradores c
    JOIN usuarios u ON u.matricula = c.matricula
    WHERE u.username = ? AND u.profile = 'fun'
  `, [username], (profileErr, collaborator) => {
    if (profileErr) return res.status(500).json({ error: profileErr.message });
    if (!collaborator) return res.status(404).json({ error: 'Perfil de funcionário não encontrado.' });

    db.all(`
      SELECT tipo, data, resultado, medico, observacao
      FROM exames
      WHERE colaborador = ? AND resultado IN ('Alterado', 'Em Análise', 'Pendente')
      ORDER BY data DESC
    `, [collaborator.nome], (err, exams) => {
      if (err) return res.status(500).json({ error: err.message });
      const pendencia = exams[0];
      res.json({
        pendenciaPrincipal: pendencia ? {
          titulo: `RESULTADO ${pendencia.resultado.toUpperCase()}`,
          descricao: [pendencia.tipo, pendencia.observacao].filter(Boolean).join(' — '),
          dataEmissao: pendencia.data,
          prazo: 'Consulte o ambulatório',
          diasRestantes: null
        } : null,
        encaminhamentos: exams.map(exam => ({
          especialidade: exam.tipo,
          medico: exam.medico || 'Equipe do ambulatório',
          local: 'Ambulatório HealthData',
          status: exam.resultado === 'Alterado' ? 'Acompanhamento recomendado' : 'Resultado pendente',
          data: exam.data,
          cor: 'orange'
        }))
      });
    });
  });
});

// ==========================================
// ROTAS DA API: PUBLICAÇÕES
// ==========================================
app.get('/api/ambulatorio/publicacoes', (req, res) => {
  db.all('SELECT * FROM publicacoes ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/ambulatorio/publicacoes', (req, res) => {
  const payload = req.body || {};
  const titulo = (payload.titulo || '').trim();
  const descricao = (payload.descricao || '').trim();
  const categoria = (payload.categoria || '').trim();

  if (!titulo || !descricao || !categoria) {
    return res.status(400).json({ error: 'Título, descrição e categoria são obrigatórios.' });
  }

  const query = `INSERT INTO publicacoes (titulo, descricao, categoria, informacao, status, imagem) VALUES (?, ?, ?, ?, ?, ?)`;
  const values = [titulo, descricao, categoria, (payload.informacao || '').trim(), payload.status || 'EM ANDAMENTO', payload.imagem || ''];

  db.run(query, values, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    db.get('SELECT * FROM publicacoes WHERE id = ?', [this.lastID], (selectErr, row) => {
      if (selectErr) return res.status(500).json({ error: selectErr.message });
      res.status(201).json(row);
    });
  });
});

app.delete('/api/ambulatorio/publicacoes/:id', (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) {
    return res.status(400).json({ error: 'Identificador de publicação inválido.' });
  }

  db.run('DELETE FROM publicacoes WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Publicação não encontrada.' });
    return res.json({ success: true });
  });
});

// Inicialização do Servidor
iniciar().then(() => app.listen(PORT, '127.0.0.1', () => {
  console.log(`HealthData: http://localhost:${PORT}/login`);
  console.log(`Caixa de e-mails de demonstração: http://localhost:${PORT}/caixa-email`);
})).catch(error => { console.error('Falha ao inicializar:', error.message); process.exit(1); });
