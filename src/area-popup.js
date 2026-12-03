import {SIGLAS,SETORES} from './sector-info.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lista=itens=>'<ul>'+itens.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul>';
const bloco=(titulo,corpo,largo=false)=>`<section${largo?' class="wide"':''}><h3>${titulo}</h3>${corpo}</section>`;
const metros=v=>String(v).replace('.',',');
// Decompõe um código como ARM-CH-01 em "ARM = Armazenagem · CH = Chapas · 01 = número".
export function explicarSigla(id){return id.split('-').map(p=>/^\d+$/.test(p)?`${p} = número ${Number(p)}`:`${p} = ${SIGLAS[p]||p}`).join(' · ')}

export class AreaPopup{
  constructor(data){
    this.data=data;this.dialog=document.querySelector('#area-dialog');
    this.dialog.addEventListener('click',e=>{if(e.target===this.dialog||e.target.closest('[data-close]'))this.dialog.close()});
  }
  open(sectorId,objectId=null){
    const setor=this.data.setores.find(s=>s.id===sectorId),info=SETORES[sectorId];if(!setor||!info)return;
    const objetos=this.data.objetos.filter(o=>o.setor===sectorId),item=objetos.find(o=>o.id===objectId);
    const ligacoes=this.data.relacionamentos.filter(r=>r.grau!=='X'&&(r.origem===sectorId||r.destino===sectorId))
      .map(r=>`${r.origem} → ${r.destino}: ${r.justificativa}`);
    const itens='<ul class="area-items">'+objetos.map(o=>`<li${o.id===objectId?' class="on"':''}><b>${esc(o.id)}</b><span>${esc(o.nome)}<small>${esc(explicarSigla(o.id))}</small><small>${esc(o.tipo)} · ${metros(o.largura)} × ${metros(o.profundidade)} × ${metros(o.altura)} m${o.risco?' · risco: '+esc(o.risco):''}</small></span></li>`).join('')+'</ul>';
    this.dialog.style.setProperty('--area-cor',setor.cor);
    this.dialog.innerHTML=`<header><img src="./logo.png" alt="LogPlanejados"><div><small>ÁREA ${esc(sectorId)} · ${metros(setor.area_m2)} m²</small><h2 id="area-title">${esc(setor.nome)}</h2><p>${esc(info.sigla)}</p></div><button data-close aria-label="Fechar">×</button></header>
<div class="area-body">${item?`<div class="area-picked"><b>Item clicado: ${esc(item.id)} · ${esc(item.nome)}</b><span>${esc(explicarSigla(item.id))}</span></div>`:''}
<div class="area-grid">
${bloco('O que é e qual a função no projeto',`<p>${esc(info.funcao)}</p><p>${esc(info.logistica)}</p>`,true)}
${bloco('Estrutura de armazenagem',lista(info.armazenagem))}
${bloco('Colaboradores',lista(info.equipe.map(n=>n[0].toUpperCase()+n.slice(1))))}
${bloco('Recursos da área',lista(info.recursos))}
${bloco('Entradas e saídas',`<p><b>Entra:</b> ${esc(info.entradas)}</p><p><b>Sai:</b> ${esc(info.saidas)}</p>`)}
${bloco(`O que há na maquete (${objetos.length})`,itens,true)}
${bloco('Rotina de operação','<ol>'+info.operacoes.map(([n,t])=>`<li><b>${esc(n)}.</b> ${esc(t)}</li>`).join('')+'</ol>',true)}
${bloco('Controles',lista(info.controles))}
${bloco('Indicadores',lista(info.indicadores.map(([n,f])=>`${n}: ${f}`)))}
${ligacoes.length?bloco('Ligação com outras áreas',lista(ligacoes),true):''}
</div><p class="area-note">Simulação conceitual. Equipe, recursos e armazenagem são premissas didáticas, sem quantitativo validado.</p></div>`;
    if(!this.dialog.open)this.dialog.showModal();this.dialog.querySelector('.area-body').scrollTop=0;
  }
}

// Menus laterais retráteis: a área 3D ocupa o espaço liberado (o ResizeObserver do main.js redimensiona o canvas).
export function setupPanels(){
  const layout=document.querySelector('.layout'),paineis={left:document.querySelector('.sidebar'),right:document.querySelector('#detail')};
  const nomes={left:'menu',right:'detalhes'};
  const ler=k=>{try{return localStorage.getItem(k)}catch{return null}};
  const gravar=(k,v)=>{try{localStorage.setItem(k,v)}catch{/* armazenamento indisponível */}};
  const estreito=matchMedia('(max-width:1190px)');
  const fechado={left:ler('lp-maquete-left')==='1',right:estreito.matches||ler('lp-maquete-right')==='1'};
  function set(lado,valor,salvar=true){
    fechado[lado]=valor;layout.classList.toggle(lado+'-closed',valor);paineis[lado].inert=valor;
    if(lado==='right')paineis.right.classList.toggle('open',!valor);
    const b=document.querySelector(`[data-panel="${lado}"]`),acao=(valor?'Mostrar ':'Ocultar ')+nomes[lado];
    b.setAttribute('aria-expanded',String(!valor));b.title=`${acao} (${lado==='left'?'[':']'})`;b.setAttribute('aria-label',acao);
    b.textContent=(lado==='left')===valor?'›':'‹';
    if(salvar)gravar('lp-maquete-'+lado,valor?'1':'0');
  }
  document.querySelectorAll('[data-panel]').forEach(b=>b.addEventListener('click',()=>set(b.dataset.panel,!fechado[b.dataset.panel])));
  document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)||document.querySelector('dialog[open]'))return;if(e.key==='[')set('left',!fechado.left);if(e.key===']')set('right',!fechado.right)});
  set('left',fechado.left,false);set('right',fechado.right,false);
  return {open:lado=>set(lado,false,false),close:lado=>set(lado,true,!estreito.matches)};
}
