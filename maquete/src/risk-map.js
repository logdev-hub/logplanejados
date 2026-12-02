import * as THREE from 'three';
import {block,outlineRect,labelSprite} from './geometry.js';

const T=THREE;
const CATEGORIES={
  fisico:{label:'Físico',short:'F',color:'#35a86b'},
  quimico:{label:'Químico',short:'Q',color:'#e34d4d'},
  biologico:{label:'Biológico',short:'B',color:'#8b684f'},
  ergonomico:{label:'Ergonômico',short:'E',color:'#efc13a'},
  acidente:{label:'Acidentes',short:'A',color:'#2e78c7'},
  psicossocial:{label:'Psicossocial',short:'P',color:'#9655b6'}
};
const OPERATIONS={entrada:'Entrada de materiais',interna:'Movimentação interna',producao:'Produção',expedicao:'Expedição',devolucao:'Troca / devolução'};
const LEVELS={baixo:{label:'Baixo',max:4},medio:{label:'Médio',max:9},alto:{label:'Alto',max:16},critico:{label:'Crítico',max:25}};

function level(score){if(score<=4)return'baixo';if(score<=9)return'medio';if(score<=16)return'alto';return'critico'}
function add(records,sector,category,severity,likelihood,operations,title,controls){records.push({sector,category,severity,likelihood,score:severity*likelihood,level:level(severity*likelihood),operations,title,controls})}
function buildCatalog(){
  const r=[];
  add(r,'ADM-01','ergonomico',2,3,['entrada','interna'],'Posturas estáticas e trabalho administrativo','Ajuste de mobiliário, pausas e alternância de tarefas');
  add(r,'ADM-01','psicossocial',2,3,['entrada','expedicao'],'Pressão de prazos e comunicação operacional','Organização do trabalho, comunicação e acompanhamento do ambiente');
  add(r,'REC-01','acidente',4,4,['entrada','interna'],'Interação entre veículo, carga e pedestres','Segregação de rotas, controle de acesso, sinalização e treinamento');
  add(r,'REC-01','ergonomico',3,4,['entrada'],'Descarga, conferência e manuseio de materiais','Auxílios mecânicos, organização da tarefa e avaliação ergonômica');
  add(r,'QUA-01','quimico',3,3,['entrada','devolucao'],'Contato eventual com resíduos ou produtos de processo','Inventário, rotulagem, FDS, contenção e EPI adequado');
  add(r,'QUA-01','acidente',3,3,['entrada','devolucao'],'Amostragem e circulação em área de triagem','Delimitação, ordem e limpeza, acesso controlado');
  add(r,'APO-01','biologico',2,2,['interna'],'Higiene e uso compartilhado de vestiários/refeitório','Limpeza, manutenção e procedimentos de higiene');
  add(r,'APO-01','ergonomico',2,2,['interna'],'Permanência sentada e tarefas repetitivas','Organização das pausas e adaptação do posto');
  add(r,'ARM-01','acidente',4,4,['entrada','interna'],'Queda de materiais e circulação de empilhadeira','Estabilidade de armazenagem, corredores livres e inspeções');
  add(r,'ARM-01','ergonomico',4,3,['interna'],'Movimentação manual de chapas e ferragens','Auxílio mecânico, limite de carga e capacitação');
  add(r,'PIC-01','acidente',3,4,['interna','producao'],'Conflito entre picking, pedestres e abastecimento','Janela de abastecimento, rota segregada e comunicação');
  add(r,'PIC-01','ergonomico',3,4,['interna','producao'],'Alcance, levantamento e repetitividade no picking','Layout, rodízio, pausas e avaliação ergonômica');
  add(r,'ARM-02','acidente',4,3,['interna','expedicao'],'Instabilidade de perfis, frágeis e embalagens','Empilhamento seguro, contenção e inspeções');
  add(r,'ARM-02','ergonomico',3,3,['interna'],'Manuseio de volumes e embalagens','Carrinhos, auxílio mecânico e alternância de tarefas');
  add(r,'UTI-01','fisico',4,3,['producao','interna'],'Ruído, vibração e energia de manutenção','Avaliação de exposição, isolamento, manutenção e proteção adequada');
  add(r,'UTI-01','quimico',3,3,['producao','devolucao'],'Óleos, lubrificantes e produtos de manutenção','FDS, armazenamento, contenção e controle de derramamento');
  add(r,'EXP-01','acidente',4,4,['expedicao','interna'],'Manobra de veículos, docas e staging','Plano de tráfego, calços, segregação e sinaleiro quando necessário');
  add(r,'EXP-01','ergonomico',3,4,['expedicao'],'Conferência e preparação repetitiva de cargas','Auxílio mecânico, rodízio e organização do posto');
  add(r,'PRA-01','acidente',3,3,['producao','expedicao'],'Movimentação de produto acabado','Faixas de circulação, estabilidade e inspeção');
  add(r,'EMB-01','ergonomico',3,4,['producao','expedicao'],'Repetitividade e postura na embalagem','Ajuste de bancada, pausas e alternância');
  add(r,'EMB-01','acidente',3,3,['producao','expedicao'],'Corte, grampeamento e organização de materiais','Proteção, ferramentas adequadas e ordem/limpeza');
  add(r,'PRO-01','fisico',5,4,['producao'],'Ruído, vibração e partes móveis de máquinas','Proteções coletivas, manutenção, avaliação de exposição e treinamento');
  add(r,'PRO-01','acidente',5,4,['producao'],'Zona de corte, CNC, borda e furação','Proteções, intertravamentos, parada de emergência e procedimento');
  add(r,'PRO-01','quimico',3,3,['producao'],'Fluidos, poeiras ou resíduos de processo','Controle na fonte, ventilação, FDS e EPI compatível');
  add(r,'PRO-02','acidente',4,3,['producao','interna'],'Interação entre montagem e abastecimento','Segregação, organização do posto e controle de acesso');
  add(r,'PRO-02','ergonomico',4,4,['producao'],'Montagem, força, repetitividade e postura','AET/avaliação preliminar, adequação do posto e pausas');
  add(r,'QLD-01','ergonomico',2,3,['producao','devolucao'],'Inspeção visual e permanência em bancada','Iluminação adequada, ajuste de posto e alternância');
  add(r,'QLD-01','acidente',3,3,['producao','devolucao'],'Retrabalho e circulação de materiais','Área delimitada, identificação e controle de fluxo');
  return r;
}

function riskMarker(record,sector){
  const meta=CATEGORIES[record.category],offset={fisico:[-1,-1],quimico:[1,-1],biologico:[-1,1],ergonomico:[1,1],acidente:[0,0],psicossocial:[0,1.4]}[record.category]||[0,0];const x=sector.x+sector.largura/2+offset[0],z=sector.z+sector.profundidade/2+offset[1];
  const g=new T.Group();g.name=`Risco ${record.category} · ${sector.id}`;g.userData={risk:record,sectorId:sector.id};const radius=.48+record.score*.075;const circle=new T.Mesh(new T.CircleGeometry(radius,32),new T.MeshBasicMaterial({color:meta.color,transparent:true,opacity:.2+record.score*.018,depthWrite:false}));circle.rotation.x=-Math.PI/2;circle.position.set(x,.18,z);g.add(circle);const ring=new T.Mesh(new T.RingGeometry(radius*.72,radius,32),new T.MeshBasicMaterial({color:meta.color,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(x,.19,z);g.add(ring);const label=labelSprite(`${meta.short}${record.score}`,{bg:meta.color,color:'#ffffff',scale:.39});label.position.set(x,1.15,z);g.add(label);return g;
}

export class RiskMap{
  constructor(data){this.data=data;this.root=new T.Group();this.root.name='Mapa de riscos ocupacionais — camada conceitual';this.records=buildCatalog();this.markers=[];this.bindUI();this.build()}
  build(){const sectors=new Map(this.data.setores.map(sector=>[sector.id,sector]));for(const record of this.records){const sector=sectors.get(record.sector);if(!sector)continue;const marker=riskMarker(record,sector);this.root.add(marker);this.markers.push({marker,record,sector})}this.apply()}
  bindUI(){const sidebar=document.querySelector('.sidebar .side-scroll');if(!sidebar)return;const panel=document.createElement('div');panel.className='group risk-panel';panel.innerHTML='<h3>Mapa de riscos</h3><label class="input-label" for="risk-sector">Setor</label><select id="risk-sector"><option value="all">Todos os setores</option></select><label class="input-label" for="risk-operation">Operação</label><select id="risk-operation"><option value="all">Todas as operações</option></select><label class="input-label" for="risk-category">Categoria</label><select id="risk-category"><option value="all">Todas as categorias</option></select><label class="input-label" for="risk-level">Nível</label><select id="risk-level"><option value="all">Todos os níveis</option></select><label class="sim-check"><input id="risk-hotspots" type="checkbox"> Mostrar somente hotspots</label><div id="risk-legend" class="risk-legend"></div><div id="risk-summary" class="risk-summary"></div>';
    const simulationPanel=sidebar.querySelector('.simulation-panel');sidebar.insertBefore(panel,simulationPanel||sidebar.lastElementChild);const sectorSelect=panel.querySelector('#risk-sector');this.data.setores.forEach(sector=>{const option=document.createElement('option');option.value=sector.id;option.textContent=`${sector.id} — ${sector.nome}`;sectorSelect.append(option)});const operationSelect=panel.querySelector('#risk-operation');Object.entries(OPERATIONS).forEach(([id,label])=>{const option=document.createElement('option');option.value=id;option.textContent=label;operationSelect.append(option)});const categorySelect=panel.querySelector('#risk-category');Object.entries(CATEGORIES).forEach(([id,meta])=>{const option=document.createElement('option');option.value=id;option.textContent=meta.label;categorySelect.append(option)});const levelSelect=panel.querySelector('#risk-level');Object.entries(LEVELS).forEach(([id,meta])=>{const option=document.createElement('option');option.value=id;option.textContent=meta.label;levelSelect.append(option)});panel.querySelector('#risk-legend').innerHTML=Object.values(CATEGORIES).map(meta=>`<span><i style="background:${meta.color}"></i>${meta.short} ${meta.label}</span>`).join('');panel.querySelectorAll('select,input').forEach(input=>input.addEventListener('change',()=>this.apply()));document.querySelector('#sector')?.addEventListener('change',event=>{sectorSelect.value=event.target.value;this.apply()})}
  apply(){const sector=document.querySelector('#risk-sector')?.value||'all',operation=document.querySelector('#risk-operation')?.value||'all',category=document.querySelector('#risk-category')?.value||'all',selectedLevel=document.querySelector('#risk-level')?.value||'all',hotspots=Boolean(document.querySelector('#risk-hotspots')?.checked);let visible=0;this.markers.forEach(item=>{const r=item.record,show=(sector==='all'||item.sector.id===sector)&&(operation==='all'||r.operations.includes(operation))&&(category==='all'||r.category===category)&&(selectedLevel==='all'||r.level===selectedLevel)&&(!hotspots||r.score>=10);item.marker.visible=show;if(show)visible++});const summary=document.querySelector('#risk-summary');if(summary){const high=this.markers.filter(item=>item.marker.visible&&item.record.score>=10).length;summary.textContent=`${visible} pontos exibidos · ${high} hotspot(s) · matriz qualitativa`}}
}

export function createRiskMap(data){return new RiskMap(data).root}
