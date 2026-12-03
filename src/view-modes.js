const PRESETS={
  operation:{label:'Operação',layers:{labels:true,safety:false,risk:false,logistics:true,flows:false,routeHighlight:false,roof:false},entities:true,activity:true},
  flow:{label:'Foco no fluxo',layers:{labels:true,safety:false,risk:false,logistics:false,flows:true,routeHighlight:true,roof:false},entities:true,activity:true},
  safety:{label:'Segurança',layers:{labels:true,safety:true,risk:false,logistics:false,flows:false,routeHighlight:false,roof:false},entities:false,activity:true},
  risk:{label:'Mapa de riscos',layers:{labels:true,safety:false,risk:true,logistics:false,flows:false,routeHighlight:false,roof:false},entities:false,activity:false},
  tour:{label:'Visita técnica',layers:{labels:false,safety:false,risk:false,logistics:false,flows:false,routeHighlight:true,roof:false},entities:true,activity:true},
  clean:{label:'Visual limpo',layers:{labels:false,safety:false,risk:false,logistics:false,flows:false,routeHighlight:false,roof:false},entities:false,activity:false}
};

export class ViewModes{
  constructor(factory,simulation,onChange=()=>{}){this.factory=factory;this.simulation=simulation;this.onChange=onChange;this.current='operation'}
  bind(){document.querySelector('#view-preset')?.addEventListener('change',event=>this.apply(event.target.value))}
  apply(id='operation'){
    const preset=PRESETS[id]||PRESETS.operation;this.current=PRESETS[id]?id:'operation';
    Object.entries(preset.layers).forEach(([layer,visible])=>{if(this.factory.layers[layer])this.factory.layers[layer].visible=visible});this.factory.routeHighlight?.setVisible(preset.layers.routeHighlight);
    this.simulation?.setEntityVisibility?.(preset.entities);this.simulation?.setLiveVisibility?.(preset.activity);this.syncControls(preset);this.onChange(this.current);
  }
  syncControls(preset){
    const select=document.querySelector('#view-preset');if(select)select.value=this.current;
    document.querySelectorAll('[data-layer]').forEach(input=>{if(Object.hasOwn(preset.layers,input.dataset.layer))input.checked=preset.layers[input.dataset.layer]});
    const roof=document.querySelector('#chk-roof');if(roof)roof.checked=Boolean(preset.layers.roof);
  }
}

export {PRESETS};
