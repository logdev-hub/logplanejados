import * as THREE from 'three';
import {block,cylinder,material} from './geometry.js';
const steel='#879bad',dark='#33495c',wood='#c99c61',blue='#2c8ec4',yellow='#f4bb45',white='#e6e9e6';
function frame(g,w,d,h,col=steel){for(const x of [-w/2+.12,w/2-.12])for(const z of [-d/2+.12,d/2-.12])block(g,.22,h,.22,x,h/2,z,col);for(const z of [-d/2+.12,d/2-.12])block(g,w,.16,.16,0,h-.08,z,col)}
function machine(g,w,d,h,kind){const q=Math.min(w,d);block(g,w*.75,.46,d*.72,0,.23,0,dark);block(g,w*.78,.10,d*.70,0,.52,0,steel);block(g,w*.78,h*.40,d*.36,0,.64+h*.2,-d*.12,kind==='cnc'?blue:kind==='borda'?'#e89f35':'#b4c2cb');block(g,.35,Math.min(1.3,h*.55),.30,w*.30,.9,d*.23,'#f6c748');block(g,.9,.4,.65,w*.29,1.45,d*.23,dark);if(kind==='corte'){block(g,w*.82,.08,.08,0,.66,0,yellow);for(let j=0;j<4;j++)block(g,w*.12,.035,d*.85,-w*.28+j*w*.18,.6,0,wood)}else if(kind==='cnc'){block(g,w*.55,.13,d*.38,0,.92,0,wood);block(g,w*.60,.15,.2,0,Math.min(h,2),-d*.12,dark);block(g,.25,.65,.25,0,Math.min(h,1.6),-d*.12,yellow)}else if(kind==='borda'){for(let i=0;i<6;i++)cylinder(g,.16,.12,-w*.3+i*w*.12,.70,d*.20,steel)}else if(kind==='furacao'){for(let i=0;i<4;i++)cylinder(g,.075,.65,-w*.19+i*.4,1.10,0,yellow)}else if(kind==='lixa'){for(let i=0;i<4;i++)cylinder(g,.25,.4,-w*.25+i*.8,.85,0,steel)}
block(g,w*.64,.16,.07,0,1.12,-d*.4,'#1d3140');}
function sheetRack(g,w,d,h){const ww=w*.86,dd=d*.82;frame(g,ww,dd,Math.min(h,2.3));for(let i=0;i<4;i++){const yy=.24+i*.42;block(g,ww*.92,.08,dd*.72,0,yy,0,wood);for(let j=0;j<3;j++)block(g,ww*.80,.035,dd*.60,0,yy+.08+j*.035,0,j%2===0?'#d0a472':'#e4c694')} }
function hardwareRack(g,w,d,h){const ww=w*.88,dd=d*.8;frame(g,ww,dd,h);for(let j=0;j<4;j++){let y=.27+j*(h-.38)/4;block(g,ww,.10,dd,0,y,0,steel);for(let k=0;k<5;k++)block(g,ww*.15,.22,dd*.75,-ww*.36+k*ww*.18,y+.16,0,['#647d94','#8c9ca8','#e3b35b'][k%3]);}}
function longRack(g,w,d,h){frame(g,w*.90,d*.65,h);for(let i=0;i<3;i++)for(let j=0;j<4;j++)block(g,w*.83,.12,.12,0,.35+i*.47,-d*.22+j*.36,wood)}
function fragileRack(g,w,d,h){frame(g,w*.85,d*.78,h);for(let i=0;i<5;i++)block(g,w*.60,h*.62,.06,-w*.05,.45+h*.31,-d*.26+i*d*.12,'#8fcee6',{opacity:.68});}
function cartonRack(g,w,d,h){frame(g,w*.85,d*.78,h);for(let j=0;j<3;j++){block(g,w*.70,.12,d*.6,0,.3+j*.48,0,steel);for(let i=0;i<3;i++)block(g,w*.18,.35,d*.48,-w*.2+i*w*.2,.53+j*.48,0,'#b99665')}}
function workstation(g,w,d){const ww=w*.78,dd=d*.72;block(g,ww,.15,dd,0,.9,0,'#c3a482');for(let x of [-ww*.44,ww*.44])for(let z of [-dd*.43,dd*.43])block(g,.14,.82,.14,x,.41,z,steel);block(g,.9,.15,.55,0,1.06,-dd*.17,dark)}
function assembly(g,w,d){const ww=w*.82,dd=d*.78;workstation(g,w,d);for(let i=0;i<3;i++){block(g,ww*.34,.095,dd*.35,-ww*.22+i*ww*.2,1.14,.05,wood)}block(g,.8,.08,1.25,ww*.23,1.32,0,wood)}
function desks(g,w,d){const n= Math.min(4,Math.max(1,Math.floor(w/2)));for(let i=0;i<n;i++){const x=(i-(n-1)/2)*1.7;block(g,1.3,.1,.65,x,.76,0,wood);block(g,1.1,.08,.1,x,1.15,-.1,dark);block(g,.1,.42,.1,x,1.0,-.12,steel);block(g,.65,.5,.65,x,.4,.65,dark)} }
function showroom(g,w,d){block(g,w*.64,.12,d*.22,0,.65,0,wood);for(let i=0;i<3;i++)block(g,.55,1.12,.45,-w*.23+i*w*.23,.57,-d*.28,'#c6cbd2');block(g,w*.26,1.8,d*.25,w*.23,.9,d*.24,'#b4c4c9')}
function utility(g,w,d,h){block(g,w*.60,Math.min(h*.55,1.6),d*.48,0,.85,0,'#6e8d9f');for(let i=0;i<3;i++)cylinder(g,.25,.8,-w*.21+i*w*.21,1.5,0,steel)}
function zone(g,w,d,kind){const color=kind==='quarantine'?'#d76b55':kind==='dock'?'#47abce':'#d9ad54';block(g,w*.78,.05,d*.78,0,.045,0,color,{opacity:.18});for(let i=0;i<3;i++)block(g,w*.18,.45,d*.18,-w*.24+i*w*.24,.25,0,kind==='dock'?'#c79c6a':'#b5a47b')}
export function addEquipmentModel(object){const o=object,g=new THREE.Group();const w=Math.max(.8,o.largura),d=Math.max(.8,o.profundidade),h=Math.max(.6,o.altura||2);const id=o.id,nom=o.nome.toLowerCase(),type=o.tipo;
if(['COR-01','CNC-01','BOR-01','FUR-01','LIX-01'].includes(id))machine(g,w,d,h,{ 'COR-01':'corte','CNC-01':'cnc','BOR-01':'borda','FUR-01':'furacao','LIX-01':'lixa'}[id]);
else if(id.startsWith('ARM-CH'))sheetRack(g,w,d,h);
else if(id.startsWith('ARM-FE')||id.startsWith('PRA-KIT'))hardwareRack(g,w,d,h);
else if(id.startsWith('ARM-LO'))longRack(g,w,d,h);
else if(id.startsWith('ARM-FR'))fragileRack(g,w,d,h);
else if(id.startsWith('ARM-EM')||id.startsWith('ARM-QUI'))cartonRack(g,w,d,h);
else if(id.startsWith('MON-'))assembly(g,w,d);
else if(type==='bancada')workstation(g,w,d);
else if(type==='utilidade')utility(g,w,d,h);
else if(type==='ambiente'){if(nom.includes('showroom'))showroom(g,w,d);else if(nom.includes('refeitório')){for(let i=0;i<3;i++)block(g,1.5,.12,.75,(i-1)*2,.8,0,wood)}else desks(g,w,d)}
else if(type==='zona')zone(g,w,d,nom.includes('quarentena')?'quarantine':nom.includes('doca')?'dock':'zone');
else workstation(g,w,d);
return g;}
export function buildTruck(parent,x,z,{color='#29799f',yaw=0}={}){const g=new THREE.Group();block(g,2.45,2.85,4.0,0,2.05,-1.1,'#e7e9e3');block(g,2.35,2.2,1.75,0,1.65,2.0,color);block(g,2.36,.1,.4,0,2.3,2.91,'#a2d9ed');block(g,2.1,.25,5.0,0,.92,0,dark);for(const xx of [-1.1,1.1])for(const zz of [-1.6,2.12]){const tire=new THREE.Mesh(new THREE.CylinderGeometry(.47,.47,.24,12),material('#222c35'));tire.rotation.z=Math.PI/2;tire.position.set(xx,.54,zz);g.add(tire)}g.position.set(x,0,z);g.rotation.y=yaw;parent.add(g);return g;}
