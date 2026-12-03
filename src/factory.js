import * as THREE from 'three';
import {block,cylinder,line,outlineRect,labelSprite,material,floorGrid} from './geometry.js';
import {addEquipmentModel,buildTruck} from './equipment.js';
import {createSafetySystem} from './safety.js';
import {createRiskMap} from './risk-map.js';
import {createLogisticsSystem} from './logistics.js';
import {RouteHighlight} from './route-highlight.js';
const T=THREE;
export function createFactory(data){const root=new T.Group();root.name='LOGN35 V3 — geometria fonte V2';const layers={};for(const id of ['site','architecture','equipment','storage','labels','safety','risk','logistics','external','flows','routeHighlight','roof']){layers[id]=new T.Group();layers[id].name=`Camada ${id}`;root.add(layers[id])}const pickables=[],objects=new Map(),sectors=new Map();
const ter=data.terreno,ed=data.edificacao;
block(layers.site,ter.largura,.16,ter.profundidade,ter.largura/2,-.12,ter.profundidade/2,'#839c8f');block(layers.site,ter.largura,.025,19.5,ter.largura/2,-.015,9.75,'#a6b1b5');block(layers.site,ed.largura,.14,ed.profundidade,ed.x+ed.largura/2,.0,ed.z+ed.profundidade/2,'#d8d8d1');
outlineRect(layers.site,0,0,ter.largura,ter.profundidade,.09,'#163e52');floorGrid(layers.site,ter.largura,ter.profundidade);
// O terreno é representado em metros; as cores e acabamentos são didáticos.
for(const s of data.setores){const g=new T.Group();g.name=s.id+' — '+s.nome;layers.architecture.add(g);const floor=block(g,s.largura,.035,s.profundidade,s.x+s.largura/2,.097,s.z+s.profundidade/2,s.cor,{opacity:.48});floor.userData={kind:'setor',id:s.id,selectable:true};pickables.push(floor);outlineRect(g,s.x,s.z,s.largura,s.profundidade,.145,s.cor);const lb=labelSprite(s.id,{bg:'#173348'});lb.position.set(s.x+s.largura/2,3.35,s.z+s.profundidade/2);layers.labels.add(lb);sectors.set(s.id,{data:s,group:g,floor,label:lb});}
for(const c of data.corredores){const g=new T.Group();layers.architecture.add(g);block(g,c.largura,.045,c.profundidade,c.x+c.largura/2,.13,c.z+c.profundidade/2,'#9aa5aa');outlineRect(g,c.x,c.z,c.largura,c.profundidade,.16,'#f7e8ac');const lb=labelSprite(c.id.replace('COR-',''),{bg:'#4c5360',scale:.75});lb.position.set(c.x+c.largura/2,.8,c.z+c.profundidade/2);layers.labels.add(lb)}
// Envoltória arquitetônica conceitual: aberturas demonstrativas, NÃO portas de projeto.
const walls=layers.architecture,wallH=3.8,th=.23;
for(const [x1,z1,x2,z2] of [[5,20,23,20],[39,20,75,20],[5,80,75,80],[5,20,5,80],[75,20,75,80]]){const mx=(x1+x2)/2,mz=(z1+z2)/2;block(walls,Math.max(th,Math.abs(x2-x1)),wallH,Math.max(th,Math.abs(z2-z1)),mx,wallH/2+.16,mz,'#eef2f0',{opacity:.45});}
// Guarda-corpo/sinalização de entrada simbólica; nenhuma dimensão é certificada.
for(const s of data.setores){for(const [xx,zz] of [[s.x+.25,s.z+.25],[s.x+s.largura-.25,s.z+s.profundidade-.25]])block(walls,.24,2.5,.24,xx,1.38,zz,'#708ba0')}
for(const o of data.objetos){const rec=new T.Group();rec.name=o.id;rec.position.set(o.x+o.largura/2,.18,o.z+o.profundidade/2);rec.rotation.y=o.rotacaoY||0;const group=addEquipmentModel(o);rec.add(group);const layer=o.tipo==='armazenagem'?'storage':'equipment';layers[layer].add(rec);rec.userData={kind:'objeto',id:o.id,setor:o.setor,selectable:true};rec.traverse(node=>{if(node.isMesh){node.userData={kind:'objeto',id:o.id,selectable:true};pickables.push(node)}});
// Contorno de footprint EXATO da V2 em posição absoluta e sem correções silenciosas.
outlineRect(rec,-o.largura/2,-o.profundidade/2,o.largura,o.profundidade,.03,'#213c58');objects.set(o.id,{data:o,group:rec,layer});const s=labelSprite(o.id,{scale:.53,bg:'#223849'});s.position.set(o.x+o.largura/2,Math.max(1.8,(o.altura||1)+.55),o.z+o.profundidade/2);layers.labels.add(s);objects.get(o.id).label=s;
if(o.risco){const sign=labelSprite('⚠ '+o.id,{scale:.55,bg:'#8c342b',color:'#fff3de'});sign.position.set(o.x+o.largura/2,.8,o.z+o.profundidade/2);layers.safety.add(sign);outlineRect(layers.safety,o.x,o.z,o.largura,o.profundidade,.22,'#e14941');}}
for(const e of data.elementos_externos){const g=new T.Group();g.name=e.id;layers.external.add(g);if(e.tipo==='portao'){block(g,e.largura,.12,.18,e.x+e.largura/2,.15,e.z,'#2eaa85');for(const x of [e.x,e.x+e.largura])block(g,.22,2.5,.23,x,1.25,e.z,'#526575');}else{block(g,e.largura,.04,e.profundidade,e.x+e.largura/2,.012,e.z+e.profundidade/2,'#647b84',{opacity:.55});outlineRect(g,e.x,e.z,e.largura,e.profundidade,.04,'#dce6e8')}}
// Veículos como maquetes, sem prova de manobra ou de ajuste às docas.
buildTruck(layers.external,28,11,{color:'#2b92b8',yaw:Math.PI});buildTruck(layers.external,64,11,{color:'#ec9c38',yaw:Math.PI});
for(const f of data.fluxos){const fg=new T.Group();fg.name=f.id+' '+f.nome;layers.flows.add(fg);const coords=f.vertices_xz.map(([x,z])=>new T.Vector3(x,.34,z));const geo=new T.BufferGeometry().setFromPoints(coords);fg.add(new T.Line(geo,new T.LineBasicMaterial({color:f.cor,depthTest:false,transparent:true,opacity:.95})));for(let i=0;i<coords.length-1;i++){const a=coords[i],b=coords[i+1];const dir=b.clone().sub(a);if(dir.length()<.05)continue;const arrow=new T.ArrowHelper(dir.normalize(),a.clone().lerp(b,.7),Math.min(2,Math.max(.4,a.distanceTo(b)*.23)),f.cor,.8,.35);fg.add(arrow)}fg.userData={flowId:f.id}}
// Cobertura translúcida opcional: representação volumétrica, não estrutura calculada.
block(layers.roof,ed.largura,.14,ed.profundidade,ed.x+ed.largura/2,5.65,ed.z+ed.profundidade/2,'#708f9f',{opacity:.37});layers.roof.visible=false;
layers.safety.add(createSafetySystem(data));layers.safety.visible=true;layers.risk.add(createRiskMap(data));layers.risk.visible=true;layers.logistics.add(createLogisticsSystem(data));layers.logistics.visible=true;const routeHighlight=new RouteHighlight(data);layers.routeHighlight.add(routeHighlight.root);layers.routeHighlight.visible=true;
return {root,layers,pickables,objects,sectors,routeHighlight};}
