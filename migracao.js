module.exports = async (run, get, all, hashPassword) => {
  await run('BEGIN IMMEDIATE');
  try {
    const legacyUsers = await all('PRAGMA table_info(usuarios)');
    if (legacyUsers.length && !legacyUsers.some(c => c.name === 'username')) {
      await run('ALTER TABLE usuarios RENAME TO usuarios_legado_original');
    }
    await run(`CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      profile TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      matricula TEXT
    )`);
    await run(`CREATE TABLE IF NOT EXISTS colaboradores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      matricula TEXT NOT NULL,
      email TEXT,
      cargo TEXT,
      setor TEXT,
      turno TEXT NOT NULL DEFAULT 'Manhã' CHECK(turno IN ('Manhã','Tarde','Noite')),
      status TEXT NOT NULL DEFAULT 'Ativo' CHECK(status IN ('Pendente','Ativo','Desativado')),
      aso_status TEXT DEFAULT 'Em dia',
      admissao TEXT,
      favorito INTEGER DEFAULT 0,
      ultimo_exame TEXT,
      proximo_exame TEXT
    )`);
    await run(`CREATE TABLE IF NOT EXISTS exames (
      id TEXT PRIMARY KEY,
      colaborador TEXT NOT NULL,
      tipo TEXT NOT NULL,
      data TEXT NOT NULL,
      resultado TEXT DEFAULT 'Normal',
      medico TEXT,
      observacao TEXT
    )`);
    await run(`CREATE TABLE IF NOT EXISTS medicos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      especialidade TEXT NOT NULL,
      crm TEXT NOT NULL,
      telefone TEXT,
      email TEXT,
      status TEXT DEFAULT 'Disponível',
      atendimentos INTEGER DEFAULT 0,
      avaliacao REAL DEFAULT 5.0
    )`);
    await run(`CREATE TABLE IF NOT EXISTS publicacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      categoria TEXT NOT NULL,
      informacao TEXT,
      status TEXT DEFAULT 'EM ANDAMENTO',
      imagem TEXT,
      criado_em TEXT DEFAULT CURRENT_TIMESTAMP
    )`);
    const columns = {
      usuarios:{matricula:'TEXT',password_salt:'TEXT',password_hash:'TEXT',profile:'TEXT'},
      colaboradores:{email:'TEXT',turno:'TEXT',status:"TEXT DEFAULT 'Ativo'",aso_status:"TEXT DEFAULT 'Em dia'",admissao:'TEXT',favorito:'INTEGER DEFAULT 0',alergias:"TEXT DEFAULT ''",comorbidades:"TEXT DEFAULT ''",ultimo_exame:'TEXT',proximo_exame:'TEXT'},
      medicos:{email:'TEXT'},
      publicacoes:{imagem:'TEXT',informacao:'TEXT',status:"TEXT DEFAULT 'EM ANDAMENTO'"}
    };
    for(const [table,defs] of Object.entries(columns)){
      const present=new Set((await all('PRAGMA table_info('+table+')')).map(x=>x.name));
      for(const [name,type] of Object.entries(defs))if(!present.has(name))await run('ALTER TABLE '+table+' ADD COLUMN '+name+' '+type);
    }
    await run('CREATE TABLE IF NOT EXISTS hd_migracoes (versao INTEGER PRIMARY KEY, aplicada_em TEXT DEFAULT CURRENT_TIMESTAMP)');
    await run('CREATE TABLE IF NOT EXISTS documentos_hd (id INTEGER PRIMARY KEY, usuario TEXT NOT NULL, tipo TEXT NOT NULL, nome TEXT NOT NULL, mime TEXT NOT NULL, arquivo BLOB NOT NULL, status TEXT DEFAULT \'Pendente\', criado_em TEXT DEFAULT CURRENT_TIMESTAMP)');
    await run('CREATE TABLE IF NOT EXISTS relatorios_hd (id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, total_exames INTEGER, total_colaboradores INTEGER, criado_em TEXT DEFAULT CURRENT_TIMESTAMP)');
    await run('CREATE TABLE IF NOT EXISTS emails_local (id INTEGER PRIMARY KEY, destino TEXT NOT NULL, assunto TEXT NOT NULL, mensagem TEXT NOT NULL, criado_em TEXT DEFAULT CURRENT_TIMESTAMP)');
    await run('CREATE TABLE IF NOT EXISTS pontos_hd (id INTEGER PRIMARY KEY, usuario TEXT NOT NULL, motivo TEXT NOT NULL, pontos INTEGER NOT NULL CHECK(pontos BETWEEN 1 AND 900), status TEXT DEFAULT \'Pendente\', criado_em TEXT DEFAULT CURRENT_TIMESTAMP)');
    await run('CREATE TABLE IF NOT EXISTS feedbacks_hd (id INTEGER PRIMARY KEY, usuario TEXT NOT NULL, assunto TEXT NOT NULL, mensagem TEXT NOT NULL, status TEXT DEFAULT \'Pendente\', criado_em TEXT DEFAULT CURRENT_TIMESTAMP)');

    await run('CREATE TABLE IF NOT EXISTS usuarios_legado (id INTEGER PRIMARY KEY, nome TEXT, email TEXT UNIQUE)');
    if (await get("SELECT name FROM sqlite_master WHERE type='table' AND name='usuarios_legado_original'")) {
      await run('INSERT OR IGNORE INTO usuarios_legado(nome,email) SELECT nome,email FROM usuarios_legado_original WHERE email IS NOT NULL');
    }

    const versao = await get('SELECT versao FROM hd_migracoes WHERE versao=3');
    if (!versao) {
      if (!(await get('SELECT COUNT(*) AS total FROM colaboradores')).total) {
        const colaboradores = [
          [1,'Maria Fernandes','12345','Op. de Máquina','Linha de Produção 3','Manhã','Ativo','A vencer','03/2011',0],
          [2,'Ana Lima','12347','Analista SST','SST','Tarde','Ativo','Vencido','07/2018',0],
          [3,'Felipe Alves','12350','Auxiliar de Manutenção','Manutenção','Noite','Pendente','Em dia','11/2020',0],
          [5,'lulu','2545','analista','qa','Noite','Ativo','Em dia','',0]
        ];
        for (const item of colaboradores) await run('INSERT INTO colaboradores(id,nome,matricula,cargo,setor,turno,status,aso_status,admissao,favorito) VALUES (?,?,?,?,?,?,?,?,?,?)',item);
      }
      if (!(await get('SELECT COUNT(*) AS total FROM medicos')).total) {
        const medicos = [
          [1,'Dra. Sabrina Fonseca','Cardiologia','CRM-SP 125486','(11) 99988-1122','sabrina@saude.com','Disponível',18,4.9],
          [2,'Dr. André Nogueira','Ortopedia','CRM-SP 984521','(11) 98877-4312','andre@saude.com','Disponível',25,4.8],
          [3,'Dr. Roberto Lima','Clínica Médica','CRM-SP 774512','(11) 99712-9901','roberto@saude.com','Ocupado',10,4.7]
        ];
        for (const item of medicos) await run('INSERT INTO medicos(id,nome,especialidade,crm,telefone,email,status,atendimentos,avaliacao) VALUES (?,?,?,?,?,?,?,?,?)',item);
      }
      if (!(await get('SELECT COUNT(*) AS total FROM exames')).total) {
        const exames = [
          ['EX-1001','Maria Fernandes','Admissional','2026-07-15','Normal','Dra. Sabrina Fonseca','Sem restrições'],
          ['EX-1002','Ana Lima','Periódico','2026-07-22','Alterado','Dr. André Nogueira','Acompanhamento cardiológico recomendado'],
          ['EX-1003','Felipe Alves','Retorno','2026-08-02','Em Análise','Dr. Roberto Lima','Solicitado exame complementar']
        ];
        for (const item of exames) await run('INSERT INTO exames(id,colaborador,tipo,data,resultado,medico,observacao) VALUES (?,?,?,?,?,?,?)',item);
      }
      if (!(await get('SELECT COUNT(*) AS total FROM publicacoes')).total) {
        const publicacoes = [
          [2,'Exames Periódicos — Ciclo 2026/2027','Consulte o ambulatório para conferir o calendário de exames periódicos.','PERIÓDICO','Ambulatório HealthData','EM ANDAMENTO',null,'2026-10-26 18:00:08'],
          [3,'Saúde e segurança no trabalho','Acompanhe as orientações e campanhas publicadas pela equipe de saúde ocupacional.','CAMPANHA','Equipe HealthData','EM ANDAMENTO',null,'2026-10-26 18:00:08']
        ];
        for (const item of publicacoes) await run('INSERT INTO publicacoes(id,titulo,descricao,categoria,informacao,status,imagem,criado_em) VALUES (?,?,?,?,?,?,?,?)',item);
      }
      await run('INSERT OR IGNORE INTO usuarios_legado(nome,email) VALUES (?,?)',['beatriz','beatriz@teste']);
      await run(`UPDATE colaboradores SET turno=CASE lower(trim(COALESCE(turno,'')))
        WHEN 'turno a' THEN 'Manhã' WHEN 'a' THEN 'Manhã' WHEN 'manhã' THEN 'Manhã' WHEN 'manha' THEN 'Manhã'
        WHEN 'turno b' THEN 'Tarde' WHEN 'b' THEN 'Tarde' WHEN 'tarde' THEN 'Tarde'
        WHEN 'turno c' THEN 'Noite' WHEN 'c' THEN 'Noite' WHEN 'noite' THEN 'Noite'
        ELSE 'Manhã' END,
        status=CASE lower(trim(COALESCE(status,'')))
        WHEN 'ativo' THEN 'Ativo' WHEN 'pendente' THEN 'Pendente'
        WHEN 'afastado' THEN 'Desativado' WHEN 'inativo' THEN 'Desativado' WHEN 'desativado' THEN 'Desativado'
        ELSE 'Pendente' END`);
      await run('INSERT INTO hd_migracoes(versao) VALUES(3)');
    }
    for (const event of ['INSERT','UPDATE OF turno,status']) {
      const name = event === 'INSERT' ? 'hd_colab_insert' : 'hd_colab_update';
      await run(`CREATE TRIGGER IF NOT EXISTS ${name} BEFORE ${event} ON colaboradores
        WHEN NEW.turno IS NULL OR NEW.turno NOT IN ('Manhã','Tarde','Noite')
          OR NEW.status IS NULL OR NEW.status NOT IN ('Pendente','Ativo','Desativado')
        BEGIN SELECT RAISE(ABORT, 'Turno ou status inválido'); END`);
    }
    await run('INSERT OR IGNORE INTO hd_migracoes(versao) VALUES(1)');
    await run('INSERT OR IGNORE INTO hd_migracoes(versao) VALUES(2)');
    for(const [username,profile,matricula] of [['adm@healthdata.com','adm',null],['amb@healthdata.com','amb',null],['func@healthdata.com','fun','12345']]){
      const {salt,hash}=hashPassword('1234');
      await run('INSERT INTO usuarios(username,profile,password_salt,password_hash,matricula) SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM usuarios WHERE username=?)',[username,profile,salt,hash,matricula,username]);
      await run('UPDATE usuarios SET profile=?, matricula=COALESCE(matricula,?),password_salt=?,password_hash=? WHERE username=? AND (password_hash IS NULL OR password_salt IS NULL)',[profile,matricula,salt,hash,username]);
    }
    await run("UPDATE usuarios SET profile='fun',matricula='12345' WHERE username='func@healthdata.com' AND (matricula IS NULL OR matricula='')");

    await run("INSERT INTO colaboradores(nome,matricula,cargo,setor,turno,status) SELECT 'Colaborador Demo','12345','Operador','Produção','Manhã','Ativo' WHERE NOT EXISTS(SELECT 1 FROM colaboradores WHERE matricula='12345')");
    if (!await get('SELECT versao FROM hd_migracoes WHERE versao=4')) {
      const seedEmails = {'12345':'func@healthdata.com','12347':'ana.lima@healthdata.com','12350':'felipe.alves@healthdata.com','2545':'lulu@healthdata.com'};
      const used = new Set((await all('SELECT username FROM usuarios')).map(u=>u.username.toLowerCase()));
      const valid = v => typeof v==='string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      const reserve = (preferred, fallback) => {
        let email = valid(preferred) ? preferred.trim().toLowerCase() : fallback;
        if (used.has(email)) {
          email = fallback;
          let n=1;
          while (used.has(email)) email=fallback.replace('@','-'+(n++)+'@');
        }
        used.add(email);
        return email;
      };
      for (const c of await all('SELECT id,matricula,email FROM colaboradores ORDER BY id')) {
        const account = await get("SELECT username FROM usuarios WHERE matricula=? AND profile='fun' ORDER BY id LIMIT 1",[c.matricula]);
        const email = account ? account.username : reserve(c.email || seedEmails[c.matricula], 'funcionario-'+c.id+'@example.invalid');
        await run('UPDATE colaboradores SET email=? WHERE id=?',[email,c.id]);
        if (!account) {
          const {salt,hash}=hashPassword('1234');
          await run("INSERT INTO usuarios(username,profile,password_salt,password_hash,matricula) VALUES(?,'fun',?,?,?)",[email,salt,hash,c.matricula]);
        }
      }
      for (const d of await all('SELECT id,email FROM medicos ORDER BY id')) {
        const email=reserve(d.email,'medico-'+d.id+'@example.invalid');
        await run('UPDATE medicos SET email=? WHERE id=?',[email,d.id]);
        const {salt,hash}=hashPassword('1234');
        await run("INSERT INTO usuarios(username,profile,password_salt,password_hash,matricula) VALUES(?,'amb',?,?,NULL)",[email,salt,hash]);
      }
      await run('INSERT INTO hd_migracoes(versao) VALUES(4)');
    }
    await run('CREATE UNIQUE INDEX IF NOT EXISTS hd_colaborador_email ON colaboradores(email COLLATE NOCASE)');
    await run('CREATE UNIQUE INDEX IF NOT EXISTS hd_medico_email ON medicos(email COLLATE NOCASE)');
    await run('COMMIT');
  } catch (error) {
    await run('ROLLBACK');
    throw error;
  }
};
