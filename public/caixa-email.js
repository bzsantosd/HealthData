'use strict';
const $=id=>document.getElementById(id);
const categories={all:'Todas as mensagens',consultas:'Consultas',feedback:'Feedbacks',relatorios:'Relatórios',recuperacao:'Recuperação',outros:'Outros'};
let messages=[],active='all',selected=null,loading=false;
const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function category(m){const s=norm(m.assunto);if(s.includes('recupera')||s.includes('senha'))return 'recuperacao';if(s.includes('consulta'))return 'consultas';if(s.includes('feedback'))return 'feedback';if(s.includes('relatorio'))return 'relatorios';return 'outros';}
function dateText(value){const raw=String(value||'');const d=new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)?raw.replace(' ','T')+'Z':raw);return Number.isNaN(d.getTime())?raw||'—':d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});}
function node(tag,cls,value){const el=document.createElement(tag);if(cls)el.className=cls;if(value!==undefined)el.textContent=value;return el;}
function visible(){const term=norm($('search').value.trim());return messages.filter(m=>(active==='all'||category(m)===active)&&(!term||norm(m.assunto+' '+m.destino).includes(term)));}
function read(m){selected=m?.id??null;$('empty-reader').hidden=!!m;$('detail').hidden=!m;$('copy-status').textContent='';if(!m)return;$('detail-tag').textContent=categories[category(m)];$('subject').textContent=m.assunto||'Sem assunto';$('recipient').textContent=m.destino||'—';$('date').textContent=dateText(m.criado_em);$('body-text').textContent=m.mensagem||'Sem conteúdo.';}
function render(){
 for(const key of Object.keys(categories))$('count-'+key).textContent=key==='all'?messages.length:messages.filter(m=>category(m)===key).length;
 document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===active)));
 $('folder-title').textContent=categories[active];const rows=visible();$('list-status').textContent=rows.length+' mensagem(ns)';
 const root=$('messages');root.replaceChildren();if(!rows.some(m=>m.id===selected))read(null);
 if(!rows.length){root.append(node('p','empty-list',messages.length?'Nenhuma mensagem corresponde à busca ou categoria.':'Nenhuma mensagem recebida. Envie um feedback ou solicite a recuperação de senha para testar.'));return;}
 for(const m of rows){const b=node('button','message');b.type='button';b.setAttribute('aria-pressed',String(m.id===selected));
 const meta=node('span','message-meta');meta.append(node('span','tag',categories[category(m)]),node('span','',dateText(m.criado_em)));
 b.append(meta,node('strong','',m.assunto||'Sem assunto'),node('span','recipient','Para: '+(m.destino||'—')),node('span','snippet',String(m.mensagem||'').replace(/\s+/g,' ')));
 b.addEventListener('click',()=>{read(m);root.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));if(matchMedia('(max-width:900px)').matches)$('reader').scrollIntoView({block:'start',behavior:'smooth'});});root.append(b);}
}
async function load(){if(loading)return;loading=true;$('refresh').disabled=true;$('list-status').textContent='Atualizando…';try{const response=await fetch('/api/caixa-demo',{cache:'no-store'});if(!response.ok)throw Error();const data=await response.json();if(!Array.isArray(data))throw Error();messages=data;const current=messages.find(m=>m.id===selected);read(current||null);render();$('updated').textContent='Atualizado às '+new Date().toLocaleTimeString('pt-BR');}catch{$('list-status').textContent='Não foi possível atualizar. Confira se o servidor está em execução.';}finally{loading=false;$('refresh').disabled=false;}}
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{active=b.dataset.filter;render();}));$('search').addEventListener('input',render);$('refresh').addEventListener('click',load);
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('body-text').textContent);$('copy-status').textContent='Mensagem copiada.';}catch{$('copy-status').textContent='Não foi possível copiar automaticamente. Selecione o texto da mensagem.';}});
function theme(value){document.documentElement.dataset.theme=value;$('theme').textContent=value==='dark'?'Tema claro':'Tema escuro';try{localStorage.setItem('hd-mail-theme',value);}catch{}}
let initial='light';try{initial=localStorage.getItem('hd-mail-theme')==='dark'?'dark':'light';}catch{}theme(initial);$('theme').addEventListener('click',()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark'));load();
