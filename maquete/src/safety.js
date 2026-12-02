import * as THREE from 'three';
import {block,cylinder,outlineRect,labelSprite} from './geometry.js';

const T=THREE;
const COLORS={warning:'#f4b323',danger:'#df4b42',safe:'#28a879',info:'#2389b8',fire:'#d83c32',ppe:'#8057b8',white:'#f5f7f5',dark:'#162b3b'};

function sign(root,x,z,text,color=COLORS.info,scale=.48){
  const g=new T.Group();g.name=`Sinalização: ${text}`;g.position.set(x,0,z);block(g,2.15,.95,.12,0,2.65,0,color,{roughness:.5,shadow:true});block(g,.08,2.45,.08,0,1.25,0,'#566c78',{shadow:true});const lb=labelSprite(text,{bg:color,color:'#ffffff',scale});lb.position.set(0,2.65,.09);g.add(lb);root.add(g);return g;
}
function floorDash(root,x,z,length,axis,color=COLORS.warning){const count=Math.max(1,Math.floor(length/2.4));for(let i=0;i<count;i++){const p=(i+.5)/count-.5;const w=axis==='x'?1.2:.18,d=axis==='x'?.18:1.2;block(root,w,.025,d,x+(axis==='x'?p*length:0),.055,z+(axis==='z'?p*length:0),color,{roughness:.6})}}
function floorBand(root,a,b,color,thickness=.42,opacity=.68){const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),g=block(root,length,.035,thickness,(a[0]+b[0])/2,.065,(a[1]+b[1])/2,color,{opacity,roughness:.65});g.rotation.y=-Math.atan2(dz,dx);return g}
function directionArrow(root,a,b,color=COLORS.safe){const origin=new T.Vector3(a[0],.105,a[1]),dir=new T.Vector3(b[0]-a[0],0,b[1]-a[1]),length=dir.length();if(length<.1)return;dir.normalize();root.add(new T.ArrowHelper(dir,origin,Math.min(2.2,length*.55),color,.55,.28))}
function escapePath(root,points){for(let i=1;i<points.length;i++){floorBand(root,points[i-1],points[i],COLORS.safe,.5,.78);directionArrow(root,points[i-1],points[i],COLORS.safe)}for(let i=1;i<points.length-1;i+=2)directionArrow(root,points[i],points[i+1],COLORS.safe)}
function keepClear(root,x,z,label){block(root,2.2,.025,1.5,x,.06,z,COLORS.fire,{opacity:.18,roughness:.55});for(const offset of [-.65,-.2,.25,.7]){const stripe=block(root,.16,.035,1.65,x+offset,.09,z,'#f5d14f',{roughness:.55});stripe.rotation.y=-Math.PI/4}const lb=labelSprite(label,{bg:COLORS.fire,scale:.32});lb.position.set(x,1.85,z);root.add(lb)}
function pedestrianCrossing(root,x,z,w,d){for(let i=0;i<5;i++){const p=(i-2)*.55;block(root,w,.028,.24,x+p,.07,z,'#f5f5e7',{roughness:.55})}block(root,w+.8,.02,.08,x,.06,z-d/2,'#f5f5e7');block(root,w+.8,.02,.08,x,.06,z+d/2,'#f5f5e7')}
function extinguisher(root,x,z,id){const g=new T.Group();g.name=`Extintor ${id}`;g.position.set(x,0,z);block(g,.65,1.35,.32,0,.72,0,COLORS.fire,{roughness:.45,shadow:true});cylinder(g,.12,.22,0,1.52,0,'#f2e4d0',12);const lb=labelSprite('EXT',{bg:COLORS.fire,scale:.35});lb.position.set(0,1.9,.2);g.add(lb);root.add(g)}
function firstAid(root,x,z){const g=new T.Group();g.name='Primeiros socorros';g.position.set(x,0,z);block(g,.9,1.2,.3,0,.7,0,COLORS.safe,{roughness:.45,shadow:true});block(g,.15,.7,.04,0,.7,.18,COLORS.white);block(g,.55,.15,.04,0,.7,.18,COLORS.white);const lb=labelSprite('PS',{bg:COLORS.safe,scale:.36});lb.position.set(0,1.48,.2);g.add(lb);root.add(g)}
function epiStation(root,x,z){const g=new T.Group();g.name='Estação de EPI';g.position.set(x,0,z);block(g,1.7,1.65,.55,0,.85,0,COLORS.ppe,{roughness:.5,shadow:true});block(g,.5,.18,.08,-.42,1.45,.3,COLORS.warning);block(g,.5,.18,.08,.42,1.45,.3,COLORS.warning);const lb=labelSprite('EPI obrigatório',{bg:COLORS.ppe,scale:.42});lb.position.set(0,1.9,.32);g.add(lb);root.add(g)}
function emergencyExit(root,x,z,label){sign(root,x,z,label,COLORS.safe,.4);const arrow=new T.Mesh(new T.ConeGeometry(.28,.85,4),new T.MeshStandardMaterial({color:COLORS.safe,roughness:.55}));arrow.rotation.x=-Math.PI/2;arrow.position.set(x,2.05,z-1.1);root.add(arrow)}
function bollards(root,x,z){for(const [dx,dz] of [[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]]){const b=new T.Mesh(new T.CylinderGeometry(.09,.12,.9,10),new T.MeshStandardMaterial({color:COLORS.warning,roughness:.55}));b.position.set(x+dx,.48,z+dz);b.castShadow=true;root.add(b)}}

export function createSafetySystem(data){
  const root=new T.Group();root.name='Camada NR — sinalização e prevenção';root.userData.references=['NR-01','NR-06','NR-11','NR-12','NR-23','NR-26'];root.userData.escapeRoutes=['R-FUGA-A','R-FUGA-B','R-FUGA-C'];
  // NR-11/NR-26: eixos de circulação e segregação didática entre pedestres e movimentação de materiais.
  floorDash(root,41,20,60,'z',COLORS.warning);floorDash(root,5,48,70,'x',COLORS.warning);floorDash(root,5,67,70,'x',COLORS.warning);
  floorDash(root,7,5,14,'z',COLORS.safe);floorDash(root,7,19,14,'z',COLORS.safe);floorDash(root,13,27,14,'z',COLORS.safe);
  pedestrianCrossing(root,41,48,4,2);pedestrianCrossing(root,41,67,4,2);pedestrianCrossing(root,66,20,5,2);
  sign(root,41,22,'Rota empilhadeira',COLORS.warning,.42);sign(root,7,6,'Rota pedestres',COLORS.safe,.42);sign(root,41,65,'Cruze somente na faixa',COLORS.info,.38);
  // NR-23/NR-26: rotas de fuga didáticas, contínuas e direcionadas para saídas frontais.
  escapePath(root,[[41,48],[41,20],[26,20],[26,1]]);escapePath(root,[[41,48],[41,67],[67,67],[67,1]]);escapePath(root,[[41,48],[5,48],[7,48],[7,1]]);sign(root,41,50,'ROTA DE FUGA',COLORS.safe,.42);sign(root,26,18,'SAÍDA →',COLORS.safe,.38);sign(root,67,65,'SAÍDA →',COLORS.safe,.38);sign(root,7,46,'← SAÍDA',COLORS.safe,.38);
  // NR-12: zonas de perigo, proteções visuais e aviso junto a máquinas/equipamentos.
  for(const object of data.objetos||[]){if(!['máquina','célula','utilidade'].includes(object.tipo))continue;outlineRect(root,object.x-.45,object.z-.45,object.largura+.9,object.profundidade+.9,.08,COLORS.warning);bollards(root,object.x+object.largura/2,object.z+object.profundidade/2);const label=labelSprite('ZONA DE MÁQUINA',{bg:COLORS.warning,color:'#17212b',scale:.33});label.position.set(object.x+object.largura/2,Math.max(2.1,object.altura+.4),object.z+object.profundidade/2);root.add(label)}
  sign(root,27,39,'Atenção máquinas',COLORS.warning,.4);sign(root,57,66,'Acesso controlado',COLORS.danger,.4);
  // NR-23: equipamentos de combate, saída e orientação de emergência.
  extinguisher(root,4,4,'01');extinguisher(root,76,4,'02');extinguisher(root,42,18,'03');extinguisher(root,42,78,'04');keepClear(root,4,4,'LIVRE');keepClear(root,76,4,'LIVRE');keepClear(root,42,18,'LIVRE');keepClear(root,42,78,'LIVRE');firstAid(root,10,18);emergencyExit(root,7,1,'SAÍDA');emergencyExit(root,26,1,'SAÍDA');emergencyExit(root,67,1,'SAÍDA');
  // NR-06/NR-01: ponto didático de EPI, informação de risco e resposta inicial.
  epiStation(root,10,4);sign(root,14,5,'PGR / riscos',COLORS.ppe,.4);sign(root,4,12,'ALARME / emergência',COLORS.danger,.38);
  // Área de reunião externa: referência visual, não dimensionamento de evacuação.
  outlineRect(root,2,2,5,4,.06,COLORS.safe);const assembly=labelSprite('PONTO DE ENCONTRO',{bg:COLORS.safe,scale:.38});assembly.position.set(4.5,2.2,4);root.add(assembly);
  return root;
}
