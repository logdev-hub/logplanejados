import * as THREE from 'three';
import {block,labelSprite,material} from './geometry.js';

const T=THREE;
const WORKER_ROUTES={entrada:['F05','F01'],interna:['F05','F02'],producao:['F05','F03'],expedicao:['F05','F04'],devolucao:['F05','F07']};
const MACHINE_IDS=['COR-01','CNC-01','BOR-01','FUR-01','LIX-01'];

function pathFor(routes,ids){
  const points=[];
  ids.forEach(id=>{const route=routes.get(id);(route?.vertices_xz||[]).forEach(([x,z])=>{const last=points.at(-1);if(!last||last[0]!==x||last[1]!==z)points.push([x,z])})});
  return points.length>1?points:[[30,40],[30,48],[41,48]];
}
function workerModel(color='#2d91ad'){
  const group=new T.Group();
  block(group,.44,.55,.3,0,.78,0,color,{shadow:true});
  const head=new T.Mesh(new T.SphereGeometry(.19,12,8),material('#d4a07d'));head.position.y=1.35;head.castShadow=true;group.add(head);
  const helmet=new T.Mesh(new T.SphereGeometry(.24,12,6,0,Math.PI*2,0,Math.PI*.52),material('#f4bb45'));helmet.position.y=1.48;helmet.castShadow=true;group.add(helmet);
  for(const x of [-.12,.12])block(group,.09,.42,.1,x,.3,0,'#263b4d',{shadow:true});
  for(const x of [-.3,.3])block(group,.08,.38,.08,x,.82,0,'#d4a07d',{shadow:true});
  return group;
}
function samplePath(path,progress){
  const points=path.map(([x,z])=>new T.Vector3(x,.05,z)),lengths=[],total=path.slice(1).reduce((sum,[,],i)=>sum+points[i].distanceTo(points[i+1]),0);
  let target=((progress%1)+1)%1*total,index=0;
  for(;index<points.length-1;index++){const length=points[index].distanceTo(points[index+1]);if(target<=length){const direction=points[index+1].clone().sub(points[index]).normalize();return {position:points[index].clone().lerp(points[index+1],target/Math.max(.001,length)),direction}}target-=length}
  const last=points.at(-1),before=points.at(-2);return {position:last.clone(),direction:last.clone().sub(before).normalize()};
}
function machineIndicator(object,index){
  const group=new T.Group();group.name=`Atividade ${object.id}`;group.position.set(object.x+object.largura/2,0,object.z+object.profundidade/2);
  const ring=new T.Mesh(new T.TorusGeometry(Math.max(1.3,Math.min(object.largura,object.profundidade)*.3),.055,8,24),new T.MeshBasicMaterial({color:'#35d39d',transparent:true,opacity:.65,depthTest:false}));ring.rotation.x=Math.PI/2;ring.position.y=.2;group.add(ring);
  const beaconMaterial=new T.MeshStandardMaterial({color:'#f4bb45',emissive:'#f4bb45',emissiveIntensity:1.6});const beacon=new T.Mesh(new T.SphereGeometry(.13,12,8),beaconMaterial);beacon.position.y=Math.max(2.4,(object.altura||2)+.45);group.add(beacon);
  const rotor=new T.Group();rotor.position.y=Math.max(2.1,(object.altura||2)+.12);rotor.add(new T.Mesh(new T.CylinderGeometry(.18,.18,.06,16),new T.MeshStandardMaterial({color:'#dce8e9',emissive:'#35d39d',emissiveIntensity:.4})));for(let n=0;n<3;n++){const blade=block(rotor,.08,.035,.62,0,0,.27,'#35d39d');blade.rotation.y=n*Math.PI*2/3}group.add(rotor);
  const label=labelSprite('MÁQUINA · STANDBY',{scale:.28,bg:'#193b45',color:'#b7d8df'});label.position.y=Math.max(3.2,(object.altura||2)+1.1);group.add(label);
  const activeLabel=labelSprite('MÁQUINA · OPERANDO',{scale:.3,bg:'#145b52',color:'#d8fff2'});activeLabel.position.copy(label.position);activeLabel.visible=false;group.add(activeLabel);
  return {group,ring,beacon,rotor,label,activeLabel,phase:index*1.35};
}

export class LiveOperations{
  constructor(parent){this.root=new T.Group();this.root.name='Vida operacional — colaboradores e máquinas';parent.add(this.root);this.routes=new Map();this.workers=[];this.machines=[];this.scenario='entrada';this.ready=false}
  setEnvironment(data){
    this.routes=new Map((data.fluxos||[]).map(route=>[route.id,route]));
    this.workers.forEach(worker=>this.root.remove(worker.group));this.machines.forEach(machine=>this.root.remove(machine.group));this.workers=[];this.machines=[];
    const workerPlans=[['COLAB-01','F05',0,.021,'#2d91ad'],['COLAB-02','F05',.47,.018,'#3e9d78'],['COLAB-03','F02',.16,.024,'#a46ac7'],['COLAB-04','F03',.62,.019,'#d98545'],['COLAB-05','F04',.38,.022,'#4b8ec5'],['COLAB-06','F07',.77,.017,'#bf6c62']];
    workerPlans.forEach(([id,route,phase,rate,color])=>{const group=new T.Group();group.name=id;group.add(workerModel(color));const badge=labelSprite('COLABORADOR',{scale:.24,bg:'#163146'});badge.position.y=1.75;group.add(badge);this.root.add(group);this.workers.push({id,group,path:pathFor(this.routes,[route]),phase,rate})});
    (data.objetos||[]).filter(object=>MACHINE_IDS.includes(object.id)).forEach((object,index)=>{const machine=machineIndicator(object,index);this.root.add(machine.group);this.machines.push({...machine,id:object.id})});
    this.ready=true;this.update(0,false,1);
  }
  setScenario(id){this.scenario=id||'entrada'}
  update(time,playing,speed=1){
    if(!this.ready)return;
    this.workers.forEach(worker=>{const cycle=(time*worker.rate*speed+worker.phase)%2,progress=cycle<=1?cycle:2-cycle,pose=samplePath(worker.path,progress);worker.group.position.copy(pose.position);worker.group.rotation.y=Math.atan2(pose.direction.x,pose.direction.z);worker.group.position.y=playing?.035+Math.abs(Math.sin(time*8+worker.phase*10))*.018:.035});
    this.machines.forEach((machine,index)=>{const active=playing&&((this.scenario==='producao')||((time+machine.phase)%7<5.5));machine.rotor.visible=active;machine.rotor.rotation.y=time*(active?4.5:0)+index;machine.ring.material.opacity=active?.9:.28;machine.beacon.material.color.set(active?'#35d39d':'#f4bb45');machine.beacon.material.emissive.set(active?'#35d39d':'#f4bb45');machine.beacon.material.emissiveIntensity=active?2.4:.7;machine.label.visible=!active;machine.activeLabel.visible=active});
  }
}
