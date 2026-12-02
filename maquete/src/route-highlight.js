import * as THREE from 'three';

const T=THREE;
const UP=new T.Vector3(0,1,0);

function point([x,z],y=.48){return new T.Vector3(x,y,z)}
function disposeObject(object){object.traverse(child=>{child.geometry?.dispose?.();if(Array.isArray(child.material))child.material.forEach(material=>material.dispose?.());else child.material?.dispose?.()})}
function clearGroup(group){while(group.children.length)disposeObject(group.children.pop())}
function material(color,opacity=1){return new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthTest:false})}

export class RouteHighlight{
  constructor(data){this.data=data;this.root=new T.Group();this.root.name='Destaque direcional do percurso';this.root.renderOrder=20;this.root.visible=false;this.flow=null;this.enabled=true;this.path=[];this.lengths=[];this.total=0}
  setVisible(visible){this.enabled=visible;this.root.visible=Boolean(visible&&this.flow)}
  setFlow(id){
    const nextFlow=id&&id!=='all'?this.data.fluxos.find(item=>item.id===id):null;if(nextFlow?.id===this.flow?.id&&this.path.length){this.root.visible=Boolean(this.enabled);return}this.flow=nextFlow;clearGroup(this.root);this.path=[];this.lengths=[];this.total=0;
    if(!this.flow){this.root.visible=false;return}
    this.path=(this.flow.vertices_xz||[]).map(coords=>point(coords));if(this.path.length<2){this.root.visible=false;return}
    const route=new T.Group();route.name=`Percurso destacado ${this.flow.id}`;this.root.add(route);const color=this.flow.cor||'#36d6ee';
    for(let i=1;i<this.path.length;i++){const a=this.path[i-1],b=this.path[i],delta=b.clone().sub(a),length=delta.length();if(length<.05)continue;this.total+=length;this.lengths.push(this.total);const cylinder=new T.Mesh(new T.CylinderGeometry(.16,.16,length,10),material(color,.92));cylinder.position.copy(a).add(b).multiplyScalar(.5);cylinder.quaternion.setFromUnitVectors(UP,delta.clone().normalize());route.add(cylinder);const direction=delta.normalize(),count=Math.max(1,Math.floor(length/7));for(let n=1;n<=count;n++){const t=n/(count+1),arrow=new T.Mesh(new T.ConeGeometry(.34,.95,3),material('#fff0a8'));arrow.position.copy(a).lerp(b,t);arrow.position.y=.7;arrow.quaternion.setFromUnitVectors(UP,direction);route.add(arrow)}}
    route.add(this.marker(this.path[0],'#5ff0c4','ORIGEM'),this.marker(this.path.at(-1),'#ffbd5a','DESTINO'));
    const pulses=new T.Group();pulses.name='Pulso de movimentação do material';for(let i=0;i<3;i++){const pulse=new T.Mesh(new T.SphereGeometry(.25,14,8),material('#ffffff',.95));pulse.userData.offset=i/3;pulses.add(pulse)}route.add(pulses);this.pulses=pulses;this.root.visible=Boolean(this.enabled)
  }
  marker(coords,color,label){const group=new T.Group();group.name=label;const disk=new T.Mesh(new T.CylinderGeometry(.58,.58,.055,24),material(color,.9));disk.position.copy(coords);disk.position.y=.39;group.add(disk);const ring=new T.Mesh(new T.TorusGeometry(.62,.055,8,24),material('#ffffff',.9));ring.rotation.x=Math.PI/2;ring.position.copy(coords);ring.position.y=.46;group.add(ring);return group}
  sample(progress){if(!this.path.length||this.total<=0)return this.path[0]?.clone();const target=Math.max(0,Math.min(1,progress))*this.total;let index=this.lengths.findIndex(value=>target<=value);if(index<0)index=this.lengths.length-1;const before=index?this.lengths[index-1]:0,t=(target-before)/Math.max(.001,this.lengths[index]-before);return this.path[index].clone().lerp(this.path[index+1],t)}
  update(time){if(!this.root.visible||!this.pulses)return;this.pulses.children.forEach((pulse,index)=>{const p=this.sample((time*.09+pulse.userData.offset)%1);if(p){pulse.position.copy(p);pulse.position.y=.76}const scale=1+Math.sin(time*5+index)*.16;pulse.scale.setScalar(scale)})}
}
