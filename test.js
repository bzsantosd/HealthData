const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');

async function test(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'healthdata-test-'));
  const port=await new Promise(resolve=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
  const base='http://127.0.0.1:'+port;
  const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:String(port),HEALTHDATA_DB:path.join(dir,'test.db')},stdio:['ignore','inherit','inherit']});
  const req=(url,method='GET',data,cookie)=>fetch(base+url,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})});
  const expect=async(url,method,data,cookie,status=200)=>{const r=await req(url,method,data,cookie);assert.equal(r.status,status,url);return r;};
  async function login(username,profile,password='1234'){const r=await expect('/api/login','POST',{username,profile,password});return r.headers.get('set-cookie').split(';')[0];}
  try{
    let ready=false;for(let i=0;i<100;i++){try{if((await fetch(base+'/login')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready,'Servidor iniciou');
    const adm=await login('adm@healthdata.com','adm'),amb=await login('amb@healthdata.com','amb'),fun=await login('func@healthdata.com','fun');
    const colaboradores=await (await expect('/api/colaboradores','GET',null,adm)).json();
    assert.equal(colaboradores.length,4);
    assert.ok(colaboradores.every(c=>['Manhã','Tarde','Noite'].includes(c.turno)));
    assert.ok(colaboradores.every(c=>['Pendente','Ativo','Desativado'].includes(c.status)));
    const novo={nome:'Teste de migração',matricula:'TESTE-001',cargo:'Teste',setor:'Teste',turno:'Manhã',status:'Ativo'};
    await expect('/api/colaboradores','POST',{...novo,turno:'Turno A'},adm,400);
    await expect('/api/colaboradores','POST',{...novo,status:'Afastado'},adm,400);
    const criado=await (await expect('/api/colaboradores','POST',novo,adm,201)).json();
    await expect('/api/colaboradores/'+criado.id,'PUT',{...novo,turno:'Tarde',status:'Desativado'},adm);
    await expect('/api/colaboradores/'+criado.id,'PUT',{...novo,status:'Inativo'},amb,400);
    await expect('/api/colaboradores/'+criado.id,'DELETE',null,adm);
    await expect('/api/funcionario/perfil','GET',null,fun);
    await expect('/api/funcionario/perfil','GET',null,adm,403);
    await expect('/api/admin/relatorios','GET',null,fun,403);
    await expect('/api/admin/relatorios','GET',null,null,401);
    await expect('/api/funcionario/documentos','POST',{tipo:'Exame',nome:'teste.pdf',dados:'data:application/pdf;base64,'+Buffer.from('%PDF-1.4\n%%EOF').toString('base64')},fun,201);
    const docs=await (await expect('/api/ambulatorio/documentos','GET',null,amb)).json();assert.equal(docs.length,1);
    await expect('/api/ambulatorio/documentos/'+docs[0].id,'PATCH',{status:'Validado'},amb);
    await expect('/api/funcionario/documentos/'+docs[0].id,'GET',null,fun);
    await expect('/api/ambulatorio/relatorios','POST',{titulo:'Teste'},amb,201);
    const reports=await (await expect('/api/admin/relatorios','GET',null,adm)).json();assert.equal(reports.length,1);
    const xlsx=Buffer.from(await (await expect('/api/admin/relatorios/'+reports[0].id+'.xlsx','GET',null,adm)).arrayBuffer());assert.equal(xlsx.readUInt32LE(0),0x04034b50);
    await expect('/api/ambulatorio/feedbacks','POST',{usuario:'func@healthdata.com',assunto:'Confirmação de consulta',mensagem:'Consulta às 9h'},amb,201);
    const feedback=await (await expect('/api/admin/feedbacks','GET',null,adm)).json();
    await expect('/api/admin/feedbacks/'+feedback[0].id+'/enviar','POST',null,adm);
    assert.equal((await (await expect('/api/funcionario/mensagens','GET',null,fun)).json()).length,1);
    await expect('/api/ambulatorio/pontos','POST',{usuario:'func@healthdata.com',motivo:'Participação preventiva',pontos:100},amb,201);
    const points=await (await expect('/api/admin/pontos','GET',null,adm)).json();
    await expect('/api/admin/pontos/'+points[0].id,'PATCH',{status:'Aprovado'},adm);
    await expect('/api/admin/pontos/'+points[0].id,'PATCH',{status:'Aprovado'},adm,409);
    const balance=await (await expect('/api/funcionario/pontos','GET',null,fun)).json();assert.equal(balance.total,100);assert.equal(balance.nivel,'Júnior II');
    await expect('/api/recuperar-senha','POST',{username:'func@healthdata.com'});
    const mailbox=await (await expect('/api/caixa-demo')).json();
    const code=mailbox.find(m=>m.assunto==='Código de recuperação').mensagem.match(/\d{6}/)[0];
    await expect('/api/alterar-senha','POST',{username:'func@healthdata.com',newPassword:'abcd',code});
    await login('func@healthdata.com','fun','abcd');
    await expect('/api/funcionario/perfil','GET',null,fun,401);
    console.log('Fluxos de integração verificados.');
  }finally{child.kill();await new Promise(resolve=>{if(child.exitCode!==null||child.signalCode!==null)resolve();else child.once('exit',resolve);});fs.rmSync(dir,{recursive:true,force:true});}
}
test().catch(error=>{console.error(error);process.exitCode=1;});
