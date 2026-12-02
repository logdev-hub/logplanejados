import * as THREE from 'three';
import {block,outlineRect,labelSprite} from './geometry.js';
import {parseMovementsCSV} from './simulation.js';

const T=THREE;
const SCENARIOS=[
  {id:'entrada',label:'Entrada de materiais',url:'./data/simulacoes/entrada.csv'},
  {id:'interna',label:'Movimentação interna',url:'./data/simulacoes/movimentacao-interna.csv'},
  {id:'producao',label:'Produção',url:'./data/simulacoes/producao.csv'},
  {id:'expedicao',label:'Expedição',url:'./data/simulacoes/expedicao.csv'},
  {id:'devolucao',label:'Troca / devolução',url:'./data/simulacoes/troca-devolucao.csv'}
];
const ZONES=[
  {id:'STG-REC',name:'STAGING RECEBIMENTO',x:23,z:3,w:16,d:5,color:'#3b9bc1'},
  {id:'STG-EXP',name:'STAGING EXPEDIÇÃO',x:43,z:3,w:32,d:5,color:'#e29a3e'},
  {id:'QRT-01',name:'QUARENTENA',x:23,z:38,w:16,d:7,color:'#d05d5d'},
  {id:'PA-01',name:'PRODUTO ACABADO',x:43,z:38,w:17,d:7,color:'#54a871'},
  {id:'DEV-01',name:'DEVOLUÇÕES / RETRABALHO',x:63,z:69,w:12,d:9,color:'#9a63b1'}
];
const ABC={
  'ARM-01':{class:'A',label:'A · alto giro',color:'#d94c4c'},'PIC-01':{class:'A',label:'A · alto giro',color:'#d94c4c'},
  'REC-01':{class:'B',label:'B · giro médio',color:'#e1a63a'},'PRO-01':{class:'B',label:'B · giro médio',color:'#e1a63a'},
  'ARM-02':{class:'C',label:'C · baixo giro',color:'#4d83b8'},'UTI-01':{class:'C',label:'C · baixo giro',color:'#4d83b8'}
};
const MILK_RUN=[[24,59],[41,59],[41,67],[53,67],[53,74],[65,74]];

function zone(root,item){const g=new T.Group();g.name=item.name;block(g,item.w,.035,item.d,item.x+item.w/2,.055,item.z+item.d/2,item.color,{opacity:.24,roughness:.7});outlineRect(g,item.x,item.z,item.w,item.d,.095,item.color);const lb=labelSprite(item.name,{bg:item.color,color:'#fff',scale:.38});lb.position.set(item.x+item.w/2,1.45,item.z+item.d/2);g.add(lb);root.add(g)}
function arrows(root,points,color='#27a8a0'){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);const line=block(root,len,.035,.32,(a[0]+b[0])/2,.09,(a[1]+b[1])/2,color,{opacity:.78,roughness:.65});line.rotation.y=-Math.atan2(dz,dx);const dir=new T.Vector3(dx,0,dz).normalize();root.add(new T.ArrowHelper(dir,new T.Vector3(b[0],.12,b[1]),Math.min(1.5,len*.25),color,.35,.2))}}
function kanban(root,x,z,label,color){const g=new T.Group();g.name=`Kanban ${label}`;g.position.set(x,0,z);block(g,1.2,.85,.08,0,1.05,0,color,{roughness:.5,shadow:true});for(let i=0;i<3;i++)block(g,.72,.08,.05,0,.58+i*.22,.06,i===0?'#e8f4ec':i===1?'#f4c44b':'#d95b5b');const lb=labelSprite(label,{bg:color,scale:.32});lb.position.set(0,1.62,.08);g.add(lb);root.add(g)}
function standardWork(root,x,z,text,color){const lb=labelSprite(text,{bg:color,color:'#fff',scale:.38});lb.position.set(x,2.15,z);root.add(lb)}

function buildLogisticsLayer(data){
  const root=new T.Group();root.name='Camada logística — fluxo, staging, ABC e Kanban';root.userData={zones:ZONES.map(zone=>zone.id),milkRun:'MR-01'};
  ZONES.forEach(item=>zone(root,item));
  arrows(root,MILK_RUN,'#27a8a0');standardWork(root,31,58,'MILK RUN →','#238f88');kanban(root,27,58,'KANBAN','#238f88');kanban(root,47,58,'KANBAN','#238f88');kanban(root,47,77,'KANBAN','#238f88');
  Object.entries(ABC).forEach(([sectorId,meta])=>{const sector=data.setores.find(item=>item.id===sectorId);if(!sector)return;const x=sector.x+sector.largura/2,z=sector.z+sector.profundidade/2;const g=new T.Group();g.name=`Slotting ${sectorId} · classe ${meta.class}`;block(g,1.3,.08,1.0,x,.12,z,meta.color,{opacity:.78,roughness:.55});const lb=labelSprite(`ABC ${meta.class}`,{bg:meta.color,color:'#fff',scale:.38});lb.position.set(x,1.55,z);g.add(lb);root.add(g)});
  standardWork(root,31,5,'RECEBER → CONFERIR → ARMAZENAR','#287eaa');standardWork(root,59,5,'SEPARAR → EMBALAR → EXPEDIR','#ba7b2e');standardWork(root,31,43,'DEVOLUÇÃO → QUARENTENA → DECISÃO','#8c4e9c');
  return root;
}

function metricRows(rows){const byEntity=new Map();rows.forEach(row=>{if(!byEntity.has(row.entityId))byEntity.set(row.entityId,[]);byEntity.get(row.entityId).push(row)});let distance=0;byEntity.forEach(track=>{track.sort((a,b)=>a.timestamp-b.timestamp);for(let i=1;i<track.length;i++)distance+=Math.hypot(track[i].x-track[i-1].x,track[i].z-track[i-1].z)});return{records:rows.length,entities:byEntity.size,distance,duration:Math.max(...rows.map(row=>row.timestamp),0)}}

export class LogisticsDashboard{
  constructor(data){this.data=data;this.currentScenario='entrada';this.currentMetrics=null;this.aggregate={records:0,entities:0,distance:0};this.bindUI();this.loadMetrics();window.addEventListener('logistics:scenario',event=>{this.currentScenario=event.detail?.id||this.currentScenario;this.currentMetrics=metricRows(event.detail?.rows||[]);this.render()})}
  bindUI(){const sidebar=document.querySelector('.sidebar .side-scroll');if(!sidebar)return;const panel=document.createElement('div');panel.className='group logistics-panel';panel.innerHTML='<h3>Operação logística</h3><div class="logistics-kpis"><div><b id="log-kpi-distance">—</b><span>m waypoints</span></div><div><b id="log-kpi-entities">—</b><span>entidades</span></div><div><b id="log-kpi-records">—</b><span>registros</span></div><div><b id="log-kpi-zones">—</b><span>zonas</span></div></div><div id="log-scenario-label" class="log-scenario-label">Carregando cenário…</div><div id="log-actions" class="log-actions"><span>Recebimento → estoque → produção → expedição</span><span>ABC · Kanban · staging · devolução</span></div>';const simulationPanel=sidebar.querySelector('.simulation-panel');sidebar.insertBefore(panel,simulationPanel||sidebar.lastElementChild);this.panel=panel}
  async loadMetrics(){const summaries=[];for(const scenario of SCENARIOS){try{const response=await fetch(scenario.url);if(!response.ok)continue;const rows=parseMovementsCSV(await response.text());summaries.push(metricRows(rows))}catch(error){console.warn('Métricas logísticas:',error)}}this.aggregate={records:summaries.reduce((sum,item)=>sum+item.records,0),entities:summaries.reduce((sum,item)=>sum+item.entities,0),distance:summaries.reduce((sum,item)=>sum+item.distance,0)};this.render()}
  render(){if(!this.panel)return;const metrics=this.currentMetrics||this.aggregate;const scenario=SCENARIOS.find(item=>item.id===this.currentScenario);this.panel.querySelector('#log-kpi-distance').textContent=Math.round(metrics.distance||0);this.panel.querySelector('#log-kpi-entities').textContent=metrics.entities||0;this.panel.querySelector('#log-kpi-records').textContent=metrics.records||0;this.panel.querySelector('#log-kpi-zones').textContent=ZONES.length;this.panel.querySelector('#log-scenario-label').textContent=scenario?`Cenário atual: ${scenario.label}`:'Visão agregada';}
}

export function createLogisticsSystem(data){const root=buildLogisticsLayer(data);new LogisticsDashboard(data);return root}
