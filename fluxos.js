const crypto = require('crypto');

function xlsx(rows) {
  const xml = s => String(s ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
  const sheet = rows.map((row,i) => '<row r="'+(i+1)+'">'+row.map((cell,j) => '<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(cell)+'</t></is></c>').join('')+'</row>').join('');
  const files = {
    '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Relatório" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+sheet+'</sheetData></worksheet>'
  };
  const local=[], central=[]; let offset=0;
  for(const [name,value] of Object.entries(files)){
    const n=Buffer.from(name), data=Buffer.from('<?xml version="1.0" encoding="UTF-8"?>'+value);
    let crc=0xffffffff;
    for(const b of data){crc^=b;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    crc=(crc^0xffffffff)>>>0;
    const h=Buffer.alloc(30); h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt32LE(crc,14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(n.length,26);
    const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt32LE(crc,16);c.writeUInt32LE(data.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);
    local.push(h,n,data);central.push(c,n);offset+=h.length+n.length+data.length;
  }
  const directory=Buffer.concat(central), end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(Object.keys(files).length,8);end.writeUInt16LE(Object.keys(files).length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,directory,end]);
}

module.exports = (app, db, hashPassword, verifyPassword) => {
  const run=(sql,p=[])=>new Promise((resolve,reject)=>db.run(sql,p,function(e){e?reject(e):resolve(this);}));
  const get=(sql,p=[])=>new Promise((resolve,reject)=>db.get(sql,p,(e,r)=>e?reject(e):resolve(r)));
  const all=(sql,p=[])=>new Promise((resolve,reject)=>db.all(sql,p,(e,r)=>e?reject(e):resolve(r)));
  const sessions=new Map(), resets=new Map();
  const safe = fn => async (req,res,next) => {try{await fn(req,res,next);}catch(e){console.error(e.message);if(!res.headersSent)res.status(500).json({error:'Não foi possível concluir a operação.'});}};
  const fail=(res,status,error)=>res.status(status).json({error,message:error});
  const txt=(v,max=1000)=>typeof v==='string'?v.trim().slice(0,max):'';
  const token=()=>crypto.randomBytes(32).toString('hex');
  const cookie=req=>/(?:^|;\s*)hd_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
  const mail=(to,subject,body)=>run('INSERT INTO emails_local(destino,assunto,mensagem) VALUES(?,?,?)',[to,subject,body]);
  async function migrate(){
    await get('SELECT 1');
    const columns = {
      usuarios:{matricula:'TEXT',password_salt:'TEXT',password_hash:'TEXT',profile:'TEXT'},
      colaboradores:{turno:'TEXT',aso_status:"TEXT DEFAULT 'Em dia'",admissao:'TEXT',favorito:'INTEGER DEFAULT 0',alergias:"TEXT DEFAULT ''",comorbidades:"TEXT DEFAULT ''",ultimo_exame:'TEXT',proximo_exame:'TEXT'},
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
    await run('INSERT OR IGNORE INTO hd_migracoes(versao) VALUES(1)');
    await run('INSERT OR IGNORE INTO hd_migracoes(versao) VALUES(2)');
    for(const [username,profile,matricula] of [['adm@healthdata.com','adm',null],['amb@healthdata.com','amb',null],['func@healthdata.com','fun','12345']]){
      const {salt,hash}=hashPassword('1234');
      await run('INSERT INTO usuarios(username,profile,password_salt,password_hash,matricula) SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM usuarios WHERE username=?)',[username,profile,salt,hash,matricula,username]);
      await run('UPDATE usuarios SET profile=?, matricula=COALESCE(matricula,?),password_salt=?,password_hash=? WHERE username=? AND (password_hash IS NULL OR password_salt IS NULL)',[profile,matricula,salt,hash,username]);
    }
    await run("UPDATE usuarios SET profile='fun',matricula='12345' WHERE username='func@healthdata.com' AND (matricula IS NULL OR matricula='')");
    await run("INSERT INTO colaboradores(nome,matricula,cargo,setor) SELECT 'Colaborador Demo','12345','Operador','Produção' WHERE NOT EXISTS(SELECT 1 FROM colaboradores WHERE matricula='12345')");
  }
  app.post('/api/login',safe(async(req,res)=>{
    const {username,password,profile,remember}=req.body||{};
    if(typeof username!=='string'||typeof password!=='string'||password.length>256||!['adm','amb','fun'].includes(profile))return fail(res,400,'Informe usuário, senha e perfil.');
    const user=await get('SELECT * FROM usuarios WHERE username=? AND profile=?',[username.trim(),profile]);
    if(!user||!user.password_hash||!verifyPassword(password,user.password_salt,user.password_hash))return fail(res,401,'E-mail, senha ou perfil incorretos.');
    const old=cookie(req);if(old)sessions.delete(old);
    const id=token(), duration=remember?7*86400000:8*3600000;
    sessions.set(id,{username:user.username,profile:user.profile,expires:Date.now()+duration});
    res.cookie('hd_session',id,{httpOnly:true,sameSite:'strict',path:'/',...(remember?{maxAge:duration}:{})});
    res.json({success:true,profile:user.profile});
  }));
  app.post('/api/recuperar-senha',safe(async(req,res)=>{
    const username=txt(req.body.username,150);
    if(!username)return fail(res,400,'Informe o e-mail.');
    const user=await get('SELECT username FROM usuarios WHERE username=?',[username]);
    if(user){
      const previous=resets.get(username);
      if(!previous||Date.now()-previous.created>60000){
        const code=crypto.randomInt(100000,1000000).toString();
        resets.set(username,{code,created:Date.now(),attempts:0});
        await mail(username,'Código de recuperação','Código: '+code+'. Válido por 10 minutos.');
      }
    }
    res.json({message:'Se a conta existir, o código estará na caixa de e-mails local.'});
  }));
  app.post('/api/alterar-senha',safe(async(req,res)=>{
    const username=txt(req.body.username,150),code=txt(req.body.code,10),password=req.body.newPassword;
    const reset=resets.get(username);
    if(!reset||Date.now()-reset.created>600000||reset.attempts>=5)return fail(res,400,'Código inválido ou expirado. Solicite outro.');
    reset.attempts++;
    if(reset.code!==code)return fail(res,400,'Código inválido.');
    if(typeof password!=='string'||password.length<4||password.length>256)return fail(res,400,'Senha deve ter entre 4 e 256 caracteres.');
    const {salt,hash}=hashPassword(password);
    await run('UPDATE usuarios SET password_salt=?,password_hash=? WHERE username=?',[salt,hash,username]);
    resets.delete(username);
    for(const [id,u] of sessions)if(u.username===username)sessions.delete(id);
    res.json({success:true});
  }));
  app.get('/caixa-email', (req,res)=>res.sendFile(require('path').join(__dirname,'public','caixa-email.html')));
  app.get('/api/caixa-demo',safe(async(req,res)=>{
    res.set('Cache-Control','no-store');
    res.json(await all("SELECT destino,assunto,mensagem,criado_em FROM emails_local ORDER BY id DESC LIMIT 100"));
  }));
  app.use('/api',(req,res,next)=>{
    const id=cookie(req),u=sessions.get(id);
    if(!u||u.expires<Date.now()){if(id)sessions.delete(id);return fail(res,401,'Entre novamente.');}
    req.user=u;res.set('Cache-Control','no-store');
    const p=req.path,method=req.method;
    if(p==='/session'||p==='/logout')return next();
    if(p.startsWith('/funcionario/')&&u.profile!=='fun')return fail(res,403,'Acesso restrito.');
    if(p.startsWith('/admin/')&&u.profile!=='adm')return fail(res,403,'Acesso restrito.');
    if(p.startsWith('/colaboradores')&&!['adm','amb'].includes(u.profile))return fail(res,403,'Acesso restrito.');
    if(p.startsWith('/ambulatorio/')&&u.profile!=='amb'){
      const sharedRead=method==='GET'&&(
        (u.profile==='adm'&&['/ambulatorio/dashboard','/ambulatorio/alertas','/ambulatorio/publicacoes'].includes(p))||
        (u.profile==='fun'&&['/ambulatorio/publicacoes','/ambulatorio/medicos'].includes(p)));
      if(!sharedRead)return fail(res,403,'Acesso restrito.');
    }
    next();
  });
  app.get('/api/session',(req,res)=>res.json({username:req.user.username,profile:req.user.profile}));
  app.post('/api/logout',(req,res)=>{sessions.delete(cookie(req));res.clearCookie('hd_session',{path:'/'});res.json({success:true});});
  app.put('/api/ambulatorio/publicacoes/:id',safe(async(req,res)=>{
    const p=req.body;
    if(!txt(p.titulo)||!txt(p.descricao)||!txt(p.categoria))return fail(res,400,'Preencha os campos obrigatórios.');
    if(p.imagem&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.imagem))return fail(res,400,'Imagem inválida.');
    const r=await run('UPDATE publicacoes SET titulo=?,descricao=?,categoria=?,informacao=?,status=?,imagem=? WHERE id=?',[txt(p.titulo),txt(p.descricao,5000),txt(p.categoria),txt(p.informacao),txt(p.status)||'EM ANDAMENTO',p.imagem||'',req.params.id]);
    if(!r.changes)return fail(res,404,'Publicação não encontrada.');
    res.json({success:true});
  }));
  const metadata='id,usuario,tipo,nome,status,criado_em';
  app.get('/api/funcionario/documentos',safe(async(req,res)=>res.json(await all('SELECT '+metadata+' FROM documentos_hd WHERE usuario=? ORDER BY id DESC',[req.user.username]))));
  app.post('/api/funcionario/documentos',safe(async(req,res)=>{
    const {tipo,nome,dados}=req.body;
    if(!['Exame','Laudo','Atestado'].includes(tipo)||typeof dados!=='string'||!txt(nome,180))return fail(res,400,'Informe tipo e arquivo.');
    const match=/^data:(application\/pdf|image\/png|image\/jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(dados);
    if(!match)return fail(res,400,'Use PDF, PNG ou JPEG.');
    const file=Buffer.from(match[2],'base64'),mime=match[1];
    const valid=mime==='application/pdf'?file.subarray(0,5).toString()==='%PDF-':mime==='image/png'?file.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):file[0]===255&&file[1]===216;
    if(!valid||file.length>5*1024*1024)return fail(res,400,'Arquivo inválido ou maior que 5 MB.');
    await run('INSERT INTO documentos_hd(usuario,tipo,nome,mime,arquivo) VALUES(?,?,?,?,?)',[req.user.username,tipo,txt(nome,180),mime,file]);res.status(201).json({success:true});
  }));
  app.get('/api/ambulatorio/documentos',safe(async(req,res)=>res.json(await all('SELECT '+metadata+' FROM documentos_hd ORDER BY id DESC'))));
  app.patch('/api/ambulatorio/documentos/:id',safe(async(req,res)=>{
    const status=req.body.status;if(!['Validado','Revisar'].includes(status))return fail(res,400,'Status inválido.');
    const r=await run('UPDATE documentos_hd SET status=? WHERE id=?',[status,req.params.id]);if(!r.changes)return fail(res,404,'Documento não encontrado.');res.json({success:true});
  }));
  const download=role=>safe(async(req,res)=>{
    const row=await get('SELECT * FROM documentos_hd WHERE id=?'+(role==='fun'?' AND usuario=?':''),role==='fun'?[req.params.id,req.user.username]:[req.params.id]);
    if(!row)return fail(res,404,'Documento não encontrado.');
    res.set('X-Content-Type-Options','nosniff');res.attachment(row.nome.replace(/[/\\]/g,'_'));res.type(row.mime).send(row.arquivo);
  });
  app.get('/api/ambulatorio/documentos/:id',download('amb'));
  app.get('/api/funcionario/documentos/:id',download('fun'));
  async function snapshot(){
    return await get('SELECT (SELECT COUNT(*) FROM exames) AS total_exames, (SELECT COUNT(*) FROM colaboradores) AS total_colaboradores');
  }
  function report(res,r){res.attachment('relatorio-healthdata.xlsx');res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(xlsx([['Relatório','Data','Total de exames','Total de colaboradores'],[r.titulo||'Relatório ocupacional',r.criado_em||new Date().toISOString(),r.total_exames,r.total_colaboradores]]));}
  app.get('/api/ambulatorio/relatorio.xlsx',safe(async(req,res)=>report(res,await snapshot())));
  app.post('/api/ambulatorio/relatorios',safe(async(req,res)=>{
    const r=await snapshot();await run('INSERT INTO relatorios_hd(titulo,total_exames,total_colaboradores) VALUES(?,?,?)',[txt(req.body.titulo,150)||'Relatório ocupacional',r.total_exames,r.total_colaboradores]);res.status(201).json({success:true});
  }));
  app.get('/api/admin/relatorios',safe(async(req,res)=>res.json(await all('SELECT * FROM relatorios_hd ORDER BY id DESC'))));
  app.get('/api/admin/relatorios/:id.xlsx',safe(async(req,res)=>{
    const r=await get('SELECT * FROM relatorios_hd WHERE id=?',[req.params.id]);if(!r)return fail(res,404,'Relatório não encontrado.');report(res,r);
  }));
  const employeeList=safe(async(req,res)=>res.json(await all("SELECT u.username,c.nome FROM usuarios u LEFT JOIN colaboradores c ON c.matricula=u.matricula WHERE u.profile='fun' ORDER BY u.username")));
  app.get('/api/ambulatorio/destinatarios',employeeList);
  app.get('/api/admin/destinatarios',employeeList);
  app.post('/api/ambulatorio/feedbacks',safe(async(req,res)=>{
    const {usuario,assunto,mensagem}=req.body;
    if(!await get("SELECT username FROM usuarios WHERE username=? AND profile='fun'",[usuario])||!['Confirmação de consulta','Feedback de atendimento','Relatório disponível'].includes(assunto)||!txt(mensagem,2000))return fail(res,400,'Informe funcionário, assunto e mensagem.');
    await run('INSERT INTO feedbacks_hd(usuario,assunto,mensagem) VALUES(?,?,?)',[usuario,assunto,txt(mensagem,2000)]);res.status(201).json({success:true});
  }));
  app.get('/api/admin/feedbacks',safe(async(req,res)=>res.json(await all('SELECT * FROM feedbacks_hd ORDER BY id DESC'))));
  app.post('/api/admin/feedbacks/:id/enviar',safe(async(req,res)=>{
    const r=await run("UPDATE feedbacks_hd SET status='Enviado' WHERE id=? AND status='Pendente'",[req.params.id]);
    if(!r.changes)return fail(res,409,'Feedback já processado ou inexistente.');
    const m=await get('SELECT * FROM feedbacks_hd WHERE id=?',[req.params.id]);
    try{await mail(m.usuario,m.assunto,m.mensagem+(m.assunto==='Relatório disponível'?'\nConsulte o relatório individual na área de alertas do HealthData.':''));}
    catch(e){await run("UPDATE feedbacks_hd SET status='Pendente' WHERE id=?",[req.params.id]);throw e;}
    res.json({success:true});
  }));
  app.get('/api/funcionario/relatorio.xlsx',safe(async(req,res)=>{
    const rows=await all('SELECT e.tipo,e.data,e.resultado FROM exames e JOIN colaboradores c ON c.nome=e.colaborador JOIN usuarios u ON u.matricula=c.matricula WHERE u.username=? ORDER BY e.data DESC',[req.user.username]);
    res.attachment('meus-exames.xlsx');res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(xlsx([['Tipo','Data','Resultado'],...rows.map(r=>[r.tipo,r.data,r.resultado])]));
  }));
  app.post('/api/admin/email',safe(async(req,res)=>{
    const {destino,assunto,mensagem}=req.body;
    if(!await get("SELECT username FROM usuarios WHERE username=? AND profile='fun'",[destino])||!txt(assunto,120)||!txt(mensagem,2000))return fail(res,400,'Informe funcionário, assunto e mensagem.');
    await mail(destino,txt(assunto,120),txt(mensagem,2000)+(assunto==='Relatório disponível'?'\nConsulte o relatório individual na área de alertas do HealthData.':''));res.json({success:true});
  }));
  app.get('/api/funcionario/mensagens',safe(async(req,res)=>res.json(await all("SELECT assunto,mensagem,criado_em FROM emails_local WHERE destino=? AND assunto!='Código de recuperação' ORDER BY id DESC",[req.user.username]))));
  app.post('/api/ambulatorio/pontos',safe(async(req,res)=>{
    const {usuario,motivo,pontos}=req.body;
    if(!await get("SELECT username FROM usuarios WHERE username=? AND profile='fun'",[usuario])||!txt(motivo,150)||!Number.isInteger(pontos)||pontos<1||pontos>100)return fail(res,400,'Informe funcionário, motivo e 1 a 100 pontos.');
    await run('INSERT INTO pontos_hd(usuario,motivo,pontos) VALUES(?,?,?)',[usuario,txt(motivo,150),pontos]);res.status(201).json({success:true});
  }));
  app.get('/api/admin/pontos',safe(async(req,res)=>res.json(await all('SELECT * FROM pontos_hd ORDER BY id DESC'))));
  app.patch('/api/admin/pontos/:id',safe(async(req,res)=>{
    const status=req.body.status;if(!['Aprovado','Recusado'].includes(status))return fail(res,400,'Status inválido.');
    const r=await run("UPDATE pontos_hd SET status=? WHERE id=? AND status='Pendente'",[status,req.params.id]);if(!r.changes)return fail(res,409,'Solicitação já processada ou inexistente.');res.json({success:true});
  }));
  app.get('/api/funcionario/pontos',safe(async(req,res)=>{
    const list=await all("SELECT motivo,pontos,criado_em FROM pontos_hd WHERE usuario=? AND status='Aprovado' ORDER BY id DESC",[req.user.username]);
    const total=Math.min(900,list.reduce((sum,x)=>sum+x.pontos,0)),level=Math.min(8,Math.floor(total/100));
    res.json({total,teto:(level+1)*100,nivel:['Júnior','Pleno','Sênior'][Math.floor(level/3)]+' '+['I','II','III'][level%3],historico:list});
  }));
  return migrate;
};
