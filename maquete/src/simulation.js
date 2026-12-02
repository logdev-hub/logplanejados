import * as THREE from 'three';
import {block,cylinder,material,labelSprite} from './geometry.js';
import {LiveOperations} from './live-operations.js';

const T=THREE;
const STATUS_COLORS={operando:'#38d39f',movimentando:'#4cc9f0',aguardando:'#f4bb45',manutencao:'#ef6a6a',concluido:'#9aa9b8'};
const SCENARIOS=[
  {id:'entrada',label:'1 · Entrada de materiais',url:'./data/simulacoes/entrada.csv'},
  {id:'interna',label:'2 · Movimentação interna',url:'./data/simulacoes/movimentacao-interna.csv'},
  {id:'producao',label:'3 · Produção',url:'./data/simulacoes/producao.csv'},
  {id:'expedicao',label:'4 · Expedição',url:'./data/simulacoes/expedicao.csv'},
  {id:'devolucao',label:'5 · Troca / devolução',url:'./data/simulacoes/troca-devolucao.csv'}
];

function csvRows(text){
  const clean=text.replace(/^\uFEFF/,'').replace(/\r/g,'');
  const lines=clean.split('\n').map(s=>s.trim()).filter(Boolean);
  if(lines.length<2)throw new Error('O CSV precisa ter cabeçalho e pelo menos uma movimentação.');
  const delimiter=(lines[0].match(/;/g)||[]).length>(lines[0].match(/,/g)||[]).length?';':',';
  const parseLine=line=>{const out=[];let field='',quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'&&line[i+1]==='"'){field+='"';i++;continue}if(ch==='"'){quoted=!quoted;continue}if(ch===delimiter&&!quoted){out.push(field.trim());field='';continue}field+=ch}out.push(field.trim());return out};
  const headers=parseLine(lines[0]).map(h=>h.toLowerCase().replace(/\s+/g,'_'));
  return lines.slice(1).map((line,index)=>{const values=parseLine(line);const row={};headers.forEach((key,i)=>row[key]=values[i]??'');row.__line=index+2;return row});
}

function number(value,name,line){const n=Number(String(value).replace(',','.'));if(!Number.isFinite(n))throw new Error(`Valor inválido em ${name}, linha ${line}.`);return n}
function seconds(value){
  const raw=String(value??'').trim();
  if(/^\d+(\.\d+)?$/.test(raw))return Number(raw);
  const clock=raw.match(/^(\d+):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/);
  if(clock)return Number(clock[1])*60+Number(clock[2])+(Number(clock[3]||0))+Number(`0.${clock[4]||0}`);
  const date=Date.parse(raw);if(Number.isFinite(date))return date/1000;
  return NaN;
}

export function parseMovementsCSV(text){
  const raw=csvRows(text),parsed=raw.map(row=>{const t=seconds(row.timestamp??row.tempo??row.time);return {...row,t,_x:number(row.x,'x',row.__line),_z:number(row.z,'z',row.__line),_heading:row.heading===''?null:number(row.heading,'heading',row.__line),status:(row.status||'movimentando').toLowerCase()}});
  if(parsed.some(r=>!Number.isFinite(r.t)))throw new Error('A coluna timestamp deve usar segundos, HH:MM:SS ou uma data válida.');
  const base=Math.min(...parsed.map(r=>r.t));
  return parsed.map(r=>({timestamp:r.t-base,entityId:r.entity_id||r.entidade||r.id,entityType:(r.entity_type||r.tipo||'empilhadeira').toLowerCase(),status:r.status,x:r._x,z:r._z,heading:r._heading,routeId:r.route_id||r.rota||'',load:r.load||r.carga||'',note:r.note||r.observacao||''})).filter(r=>r.entityId);
}

function wheel(g,x,z){const w=new T.Mesh(new T.CylinderGeometry(.29,.29,.18,16),material('#1d2630',.85));w.rotation.z=Math.PI/2;w.position.set(x,.3,z);w.castShadow=true;g.add(w)}
function forklift(){
  const g=new T.Group();
  block(g,1.42,.28,2.05,0,.55,0,'#e0a51d',{shadow:true});block(g,1.05,.55,.82,0,1.02,.28,'#f4bb45',{shadow:true});block(g,.72,.5,.72,0,1.13,-.43,'#303e4c',{shadow:true});
  block(g,.08,2.15,.08,-.43,1.48,.75,'#4d6473',{shadow:true});block(g,.08,2.15,.08,.43,1.48,.75,'#4d6473',{shadow:true});block(g,.9,.07,.07,0,2.48,.75,'#4d6473',{shadow:true});
  block(g,.9,.10,.10,0,.72,1.14,'#dce8e9',{shadow:true});block(g,.12,.12,1.12,-.34,.7,1.62,'#e6b536',{shadow:true});block(g,.12,.12,1.12,.34,.7,1.62,'#e6b536',{shadow:true});
  wheel(g,-.58,-.63);wheel(g,.58,-.63);wheel(g,-.58,.68);wheel(g,.58,.68);
  const beacon=new T.Mesh(new T.SphereGeometry(.11,12,8),new T.MeshStandardMaterial({color:STATUS_COLORS.movimentando,emissive:STATUS_COLORS.movimentando,emissiveIntensity:1.8}));beacon.position.set(0,1.5,-.43);beacon.userData.beacon=true;g.add(beacon);
  return g;
}
function truck(){
  const g=new T.Group();block(g,1.9,1.15,3.5,0,1.05,-.35,'#eef2ef',{shadow:true});block(g,1.82,1.45,1.35,0,1.2,1.85,'#338cb8',{shadow:true});block(g,1.5,.55,.05,0,1.42,2.54,'#a9d7e7');block(g,1.74,.12,3.9,0,.52,0,'#364a59',{shadow:true});for(const x of [-.82,.82])for(const z of [-1.38,1.55])wheel(g,x,z);const beacon=new T.Mesh(new T.SphereGeometry(.1,12,8),new T.MeshStandardMaterial({color:STATUS_COLORS.movimentando,emissive:STATUS_COLORS.movimentando,emissiveIntensity:1.8}));beacon.position.set(0,2.05,1.72);beacon.userData.beacon=true;g.add(beacon);return g;
}
function pallet(){const g=new T.Group();block(g,1.0,.12,.8,0,.12,0,'#b8844e',{shadow:true});for(const x of [-.38,0,.38])block(g,.1,.22,.72,x,.22,0,'#d7a66a',{shadow:true});block(g,.78,.55,.58,0,.5,0,'#4b9b70',{shadow:true});return g}
function worker(){const g=new T.Group();cylinder(g,.18,.72,0,.85,0,'#d4a07d',12);const head=new T.Mesh(new T.SphereGeometry(.2,12,8),material('#d4a07d'));head.position.set(0,1.36,0);head.castShadow=true;g.add(head);block(g,.48,.5,.27,0,.78,0,'#2d91ad',{shadow:true});return g}
function buildEntity(type){if(type.includes('camin')||type.includes('truck')||type.includes('veiculo'))return truck();if(type.includes('pallet')||type.includes('carga'))return pallet();if(type.includes('pessoa')||type.includes('operador'))return worker();return forklift()}

const ENTITY_SPECS={empilhadeira:{width:1.45,length:2.35,turnRadius:1.8,priority:2},veiculo:{width:2.35,length:5.15,turnRadius:4.2,priority:1},caminhao:{width:2.35,length:5.15,turnRadius:4.2,priority:1},operador:{width:.65,length:.65,turnRadius:.7,priority:3},pessoa:{width:.65,length:.65,turnRadius:.7,priority:3},pallet:{width:1.05,length:.85,turnRadius:.8,priority:2}};
function specFor(type){const key=Object.keys(ENTITY_SPECS).find(name=>type.includes(name));return ENTITY_SPECS[key||'empilhadeira']}
function point(x,z){return {x:Number(x),z:Number(z)}}
function dist(a,b){return Math.hypot(b.x-a.x,b.z-a.z)}
function heading(a,b){return Math.atan2(b.x-a.x,b.z-a.z)}
function maneuverPoints(a,b,spec){
  if(dist(a,b)<.01)return [point(a.x,a.z),point(b.x,b.z)];
  const dx=b.x-a.x,dz=b.z-a.z;
  if(Math.abs(dx)<.01||Math.abs(dz)<.01)return [point(a.x,a.z),point(b.x,b.z)];
  const corner=point(b.x,a.z),radius=Math.min(spec.turnRadius,Math.abs(dx)/3,Math.abs(dz)/3),sx=Math.sign(dx),sz=Math.sign(dz);
  if(radius<.25)return [point(a.x,a.z),corner,point(b.x,b.z)];
  const p1=point(corner.x-sx*radius,corner.z),p2=point(corner.x,corner.z+sz*radius),points=[point(a.x,a.z),p1];
  for(let i=1;i<6;i++){const t=i/6,u=1-t;points.push(point(u*u*p1.x+2*u*t*corner.x+t*t*p2.x,u*u*p1.z+2*u*t*corner.z+t*t*p2.z))}
  points.push(p2,point(b.x,b.z));return points;
}
function interpolatePath(points,startTime,endTime,template){
  const lengths=points.slice(1).map((p,i)=>dist(points[i],p)),total=Math.max(.001,lengths.reduce((a,b)=>a+b,0));let passed=0;
  return points.map((p,i)=>{if(i)passed+=lengths[i-1];const row={...template,x:p.x,z:p.z,heading:null,timestamp:startTime+(endTime-startTime)*(passed/total)};if(i&&i<points.length-1)row.status='movimentando';return row});
}
function routeSlice(route,a,b){
  if(!route?.vertices_xz?.length)return null;
  const vertices=route.vertices_xz.map(([x,z])=>point(x,z));const nearest=p=>vertices.reduce((best,v,i)=>dist(v,p)<best.distance?{index:i,distance:dist(v,p)}:best,{index:0,distance:Infinity});const from=nearest(a).index,to=nearest(b).index;if(from===to)return [point(a.x,a.z),point(b.x,b.z)];const step=from<to?1:-1,points=[point(a.x,a.z)];for(let i=from+step;;i+=step){points.push(vertices[i]);if(i===to)break}points[points.length-1]=point(b.x,b.z);return points;
}
function plannedTrack(raw,spec,routes){
  const output=[{...raw[0],x:raw[0].x,z:raw[0].z,heading:null}];
  for(let i=1;i<raw.length;i++){
    const a=raw[i-1],b=raw[i],route=a.routeId&&a.routeId===b.routeId?routes.get(a.routeId):null;let base=routeSlice(route,a,b);if(!base)base=[point(a.x,a.z),point(b.x,b.z)];let path=[];base.forEach((p,index)=>{const leg=index?maneuverPoints(base[index-1],p,spec):[p];path=path.concat(index?leg.slice(1):leg)});const segment=interpolatePath(path,a.timestamp,b.timestamp,b);output.push(...segment.slice(1));
  }
  return output;
}
function corners(position,yaw,spec){const c=Math.cos(yaw),s=Math.sin(yaw),hx=spec.width/2,hz=spec.length/2;return [[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([x,z])=>({x:position.x+x*c+z*s,z:position.z-x*s+z*c}))}
function overlap(a,b){const axes=[];for(const angle of [a.heading,a.heading+Math.PI/2,b.heading,b.heading+Math.PI/2])axes.push({x:Math.cos(angle),z:Math.sin(angle)});const ac=corners(a.position,a.heading,a.spec),bc=corners(b.position,b.heading,b.spec);return axes.every(axis=>{const project=points=>{const values=points.map(p=>p.x*axis.x+p.z*axis.z);return [Math.min(...values),Math.max(...values)]};const [amin,amax]=project(ac),[bmin,bmax]=project(bc);return amax>=bmin-.08&&bmax>=amin-.08})}

export class SimulationController{
  constructor(scene,{demoUrl='./data/movimentacoes_exemplo.csv',environmentUrl='./data/LOGN35_v2_geometria_threejs.json'}={}){this.root=new T.Group();this.root.name='Simulação operacional — dados CSV';scene.add(this.root);this.entityRoot=new T.Group();this.entityRoot.name='Entidades CSV';this.activityRoot=new T.Group();this.activityRoot.name='Atividade ambiental';this.root.add(this.entityRoot,this.activityRoot);this.live=new LiveOperations(this.activityRoot);this.demoUrl=demoUrl;this.scenarios=SCENARIOS;this.scenario='entrada';this.tracks=new Map();this.entities=new Map();this.routes=new Map();this.obstacles=[];this.playing=false;this.time=0;this.duration=0;this.speed=1;this.lastTick=performance.now();this.environmentReady=this.loadEnvironment(environmentUrl);this.bindUI();this.loadScenario('entrada');this.tick=this.tick.bind(this);requestAnimationFrame(this.tick)}
  async load(url){try{await this.environmentReady;const response=await fetch(url);if(!response.ok)throw new Error(`HTTP ${response.status}`);this.setCSV(await response.text(),url.split('/').pop(),this.scenario);}catch(error){this.setMessage(`CSV não carregado: ${error.message}`,'error')}}
  async loadScenario(id){const scenario=this.scenarios.find(item=>item.id===id)||this.scenarios[0];this.scenario=scenario.id;this.playing=false;this.setMessage(`Carregando ${scenario.label}…`,'ok');try{await this.environmentReady;const response=await fetch(scenario.url);if(!response.ok)throw new Error(`HTTP ${response.status}`);this.setCSV(await response.text(),scenario.url.split('/').pop(),scenario.id)}catch(error){this.setMessage(`Cenário não carregado: ${error.message}`,'error')}this.updateUI()}
  async loadEnvironment(url){try{const response=await fetch(url);if(!response.ok)throw new Error(`HTTP ${response.status}`);this.setEnvironment(await response.json())}catch(error){this.setMessage(`Ambiente de colisão indisponível: ${error.message}`,'error')}}
  setEnvironment(data){this.routes=new Map((data.fluxos||[]).map(route=>[route.id,route]));this.obstacles=(data.objetos||[]).filter(object=>!['zona','ambiente'].includes(object.tipo)).map(object=>({x:object.x,z:object.z,width:object.largura,depth:object.profundidade,id:object.id}));this.live.setEnvironment(data)}
  setCSV(text,source='arquivo.csv',scenario=this.scenario){const rows=parseMovementsCSV(text);this.setRows(rows,source,scenario)}
  setRows(rows,source='CSV',scenario=this.scenario){
    if(!rows.length)throw new Error('Nenhuma movimentação válida foi encontrada.');
    this.tracks.clear();this.entities.forEach(entity=>{this.entityRoot.remove(entity.group);this.entityRoot.remove(entity.trail);entity.trail.geometry.dispose();entity.trail.material.dispose()});this.entities.clear();
    const rawTracks=new Map();rows.sort((a,b)=>a.timestamp-b.timestamp).forEach(row=>{if(!rawTracks.has(row.entityId))rawTracks.set(row.entityId,[]);rawTracks.get(row.entityId).push(row)});
    this.duration=Math.max(...rows.map(row=>row.timestamp),0);this.time=0;this.source=source;this.scenario=scenario;
    for(const [id,rawTrack] of rawTracks){const type=rawTrack[0].entityType,spec=specFor(type),track=plannedTrack(rawTrack,spec,this.routes);const group=new T.Group();group.name=`Movimentação ${id}`;const model=buildEntity(type);group.add(model);const label=labelSprite(id,{scale:.45,bg:'#102b3b'});label.position.set(0,2.35,0);group.add(label);const trail=this.makeTrail(track);this.entityRoot.add(group);this.entityRoot.add(trail);this.entities.set(id,{group,model,label,trail,track,spec,safePosition:null,heading:0,blocked:false});}
    this.live.setScenario(scenario);this.setTrailVisibility();this.seek(0);this.setMessage(`${this.tracks.size} entidades · ${rows.length} registros · ${this.format(this.duration)} · colaboradores e máquinas ativos · ${source}`,'ok');window.dispatchEvent(new CustomEvent('logistics:scenario',{detail:{id:scenario,rows}}));
  }
  makeTrail(track){const points=track.map(row=>new T.Vector3(row.x,.08,row.z));const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:'#6dd7ed',transparent:true,opacity:.26,depthTest:false}));line.name=`Trilha ${track[0].entityId}`;return line}
  sample(track,time){if(time<=track[0].timestamp)return {a:track[0],b:track[0],t:0};if(time>=track.at(-1).timestamp)return {a:track.at(-1),b:track.at(-1),t:0};let i=0;while(i<track.length-1&&track[i+1].timestamp<time)i++;const a=track[i],b=track[i+1],t=(time-a.timestamp)/Math.max(.001,b.timestamp-a.timestamp);return {a,b,t}}
  pose(entity){const {a,b,t}=this.sample(entity.track,this.time),position={x:T.MathUtils.lerp(a.x,b.x,t),z:T.MathUtils.lerp(a.z,b.z,t)};const moved=dist(a,b)>.01;return {position,heading:moved?heading(a,b):entity.heading,status:t>.5?b.status:a.status,load:b.load||a.load||'',note:b.note||a.note||''}}
  staticBlocked(pose,entity){const final=entity.track.at(-1);if(final&&dist(pose.position,final)<.8)return false;const box={position:pose.position,heading:pose.heading,spec:entity.spec};return this.obstacles.some(obstacle=>overlap(box,{position:{x:obstacle.x+obstacle.width/2,z:obstacle.z+obstacle.depth/2},heading:0,spec:{width:obstacle.width,length:obstacle.depth}}))}
  renderEntity(entity,pose){entity.group.position.set(pose.position.x,0,pose.position.z);entity.group.rotation.y=pose.heading;entity.heading=pose.heading;const status=entity.blocked?'aguardando':pose.status,color=STATUS_COLORS[status]||STATUS_COLORS.movimentando;entity.model.traverse(node=>{if(node.userData.beacon&&node.material){node.material.color.set(color);node.material.emissive.set(color)}});entity.group.userData={simulation:true,entityId:entity.track[0].entityId,status,load:pose.load,note:entity.blocked?'Aguardando passagem livre':pose.note}}
  reconcile(){const ordered=[...this.entities.values()].sort((a,b)=>b.spec.priority-a.spec.priority),accepted=[];for(const entity of ordered){const candidate=this.pose(entity),candidateBox={position:candidate.position,heading:candidate.heading,spec:entity.spec};let blocked=this.time>0&&this.staticBlocked(candidate,entity);for(const other of accepted)if(overlap(candidateBox,{position:other.position,heading:other.heading,spec:other.entity.spec})){blocked=true;break}if(blocked&&entity.safePosition){candidate.position={...entity.safePosition};candidate.heading=entity.heading}else{entity.safePosition={...candidate.position}}entity.blocked=blocked;accepted.push({entity,position:candidate.position,heading:candidate.heading});this.renderEntity(entity,candidate)}this.updateUI()}
  seek(value){this.time=T.MathUtils.clamp(Number(value)||0,0,this.duration);this.entities.forEach(entity=>{entity.safePosition=null;entity.blocked=false});this.reconcile()}
  toggle(){this.playing=!this.playing;this.lastTick=performance.now();this.updateUI()}
  stop(){this.playing=false;this.seek(0)}
  tick(now){const delta=Math.min(.1,(now-this.lastTick)/1000);this.lastTick=now;if(this.playing){this.time+=delta*this.speed;if(this.time>=this.duration){this.time=this.duration;this.playing=false}this.reconcile()}this.live.update(this.time,this.playing,this.speed);requestAnimationFrame(this.tick)}
  setTrailVisibility(){const visible=Boolean(document.querySelector('#sim-trails')?.checked);this.entities.forEach(entity=>entity.trail.visible=visible)}
  setEntityVisibility(visible){this.entityRoot.visible=Boolean(visible)}
  setLiveVisibility(visible){this.activityRoot.visible=Boolean(visible)}
  format(value){const minutes=Math.floor(value/60),seconds=Math.floor(value%60);return `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`}
  setMessage(message,state='ok'){const el=document.querySelector('#sim-status');if(el){el.textContent=message;el.dataset.state=state}}
  updateUI(){const toggle=document.querySelector('#sim-toggle'),range=document.querySelector('#sim-time'),clock=document.querySelector('#sim-clock'),status=document.querySelector('#sim-status'),scenario=document.querySelector('#sim-scenario');if(toggle)toggle.textContent=this.playing?'⏸ Pausar':'▶ Iniciar';if(range){range.max=this.duration||1;range.value=this.time}if(clock)clock.textContent=`${this.format(this.time)} / ${this.format(this.duration)}`;if(scenario)scenario.value=this.scenario;if(status&&this.source){const blocked=[...this.entities.values()].filter(entity=>entity.blocked).length,label=this.scenarios.find(item=>item.id===this.scenario)?.label||this.scenario;status.textContent=`${label} · ${this.entities.size} entidades · ${this.source}${blocked?` · ${blocked} aguardando passagem`:''}`;status.dataset.state='ok'}}
  bindUI(){
    const panel=document.querySelector('.simulation-panel');let scenarioSelect=document.querySelector('#sim-scenario');if(!scenarioSelect&&panel){const row=document.createElement('div');row.className='sim-scenario';const label=document.createElement('label');label.textContent='Sequência';label.htmlFor='sim-scenario';scenarioSelect=document.createElement('select');scenarioSelect.id='sim-scenario';scenarioSelect.setAttribute('aria-label','Sequência operacional');this.scenarios.forEach(scenario=>{const option=document.createElement('option');option.value=scenario.id;option.textContent=scenario.label;scenarioSelect.append(option)});row.append(label,scenarioSelect);panel.insertBefore(row,panel.querySelector('.sim-source'))}
    const input=document.querySelector('#csv-input'),loadDemo=document.querySelector('#sim-demo'),toggle=document.querySelector('#sim-toggle'),stop=document.querySelector('#sim-stop'),range=document.querySelector('#sim-time'),speed=document.querySelector('#sim-speed'),trails=document.querySelector('#sim-trails');
    input?.addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{this.setCSV(await file.text(),file.name)}catch(error){this.setMessage(`CSV inválido: ${error.message}`,'error')}});
    scenarioSelect?.addEventListener('change',event=>this.loadScenario(event.target.value));loadDemo?.addEventListener('click',()=>this.loadScenario(this.scenario));toggle?.addEventListener('click',()=>this.toggle());stop?.addEventListener('click',()=>this.stop());range?.addEventListener('input',event=>this.seek(event.target.value));speed?.addEventListener('change',event=>{this.speed=Number(event.target.value)||1});trails?.addEventListener('change',()=>this.setTrailVisibility());this.updateUI();
  }
}
