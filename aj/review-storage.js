(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.AJ_REVIEW_STORAGE=api;})(globalThis,function(){
  'use strict';
  const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x),copy=x=>JSON.parse(JSON.stringify(x));
  const safeId=x=>typeof x==='string'&&!['__proto__','constructor','prototype'].includes(x);
  function blank(){return{schema:3,reviews:{},history:[],recoveries:[],migrations:[]};}
  function preserve(state,id,reason,data){const text=JSON.stringify(data);if(state.recoveries.some(x=>(x.id===id||(typeof x.id==='string'&&x.id.startsWith(id+'-')))&&JSON.stringify(x.data)===text))return;let key=id,n=2;while(state.recoveries.some(x=>x.id===key))key=id+'-'+n++;state.recoveries.push({id:key,reason,data:copy(data)});}
  function migrate(raw,current,version,normalize,ids){
    const state=current?copy(current):blank(),marker='editorial-v'+version;
    if(state.migrations.includes(marker))return state;
    if(!object(raw)||!object(raw.reviews)||(version===2&&raw.schema!==2))throw new Error('Formato editorial anterior no reconocido.');
    preserve(state,marker+'-original','Respaldo íntegro anterior: las aprobaciones requieren evidencias y vínculo de contenido vigentes',raw);
    for(const[id,value]of Object.entries(raw.reviews)){
      if(!safeId(id)||!ids.has(id)||!object(value))continue;
      let review;
      if(version===1){review=normalize({nota:String(value.note||'')+' [Migrado desde v1]',decision:value.decision==='corregir'?'corregir_editorial':value.decision==='rechazada'?'retirada':'revision_humana',updatedAt:value.at||null});}
      else{review=normalize(value);if(['aprobada_juridicamente','calibracion','aprobada_produccion'].includes(review.decision)){review.previousDecision=review.decision;review.decision='verificar_juridicamente';}}
      if(!state.reviews[id])state.reviews[id]=review;
      else if(JSON.stringify(state.reviews[id])!==JSON.stringify(review))preserve(state,marker+'-conflict-'+id,'Se conserva la revisión actual y se archiva la anterior',review);
    }
    if(Array.isArray(raw.history))for(let i=0;i<raw.history.length;i++){const row=raw.history[i];if(!object(row))continue;const id=marker+'-'+String(row.id||i);if(!state.history.some(x=>x.id===id))state.history.push({...copy(row),id,legacy:true});}
    if(object(raw.metrics))preserve(state,marker+'-metrics','Métricas agregadas anteriores sin reconstruir intentos individuales',raw.metrics);
    state.migrations.push(marker);return state;
  }
  function normalize(raw,normalizer,ids){
    if(!object(raw)||raw.schema!==3||!object(raw.reviews)||!Array.isArray(raw.history)||!Array.isArray(raw.recoveries)||!Array.isArray(raw.migrations))throw new Error('Versión o estructura de revisión no admitida. Se conserva el original.');
    const out=blank();out.recoveries=copy(raw.recoveries);out.migrations=raw.migrations.filter(x=>typeof x==='string');
    for(const[id,value]of Object.entries(raw.reviews)){if(safeId(id)&&object(value)){if(ids.has(id))out.reviews[id]=normalizer(value);else preserve(out,'unknown-'+id,'Revisión de una pregunta ausente en este banco',value);}}
    const seen=new Set();for(let i=0;i<raw.history.length;i++){const row=raw.history[i];if(!object(row)||!Array.isArray(row.answers)){preserve(out,'history-invalid-'+i,'Intento editorial no reconocido',row);continue;}const id=safeId(row.id)?row.id:'imported-'+i;if(seen.has(id)){preserve(out,'history-conflict-'+id,'Identificador de intento repetido',row);continue;}seen.add(id);out.history.push({...copy(row),id});}
    return out;
  }
  function backup(store,metrics,bankVersion){return{format:'aj-editorial-backup',version:1,schema:3,generatedAt:new Date().toISOString(),bankVersion,reviews:copy(store.reviews),history:copy(store.history),recoveries:copy(store.recoveries),migrations:copy(store.migrations),metrics:copy(metrics)};}
  function prepare(payload,current,normalizer,ids){
    let incoming;
    if(object(payload)&&payload.format==='aj-editorial-backup'&&payload.version===1)incoming=normalize(payload,normalizer,ids);
    else if(object(payload)&&!payload.format&&payload.schema===2)incoming=migrate(payload,blank(),2,normalizer,ids);
    else throw new Error('Respaldo editorial desconocido. No se cambiaron los datos.');
    const merged=normalize(current,normalizer,ids);let added=0,conflicts=0,duplicate=0;
    for(const[id,value]of Object.entries(incoming.reviews)){
      if(!merged.reviews[id]){merged.reviews[id]=value;added++;}
      else if(JSON.stringify(merged.reviews[id])===JSON.stringify(value))duplicate++;
      else{conflicts++;preserve(merged,'import-conflict-'+id,'Revisión importada en conflicto: se conserva la actual',value);}
    }
    for(const row of incoming.history)if(!merged.history.some(x=>x.id===row.id))merged.history.push(row);
    for(const row of incoming.recoveries)if(!merged.recoveries.some(x=>x.id===row.id))merged.recoveries.push(row);
    merged.migrations=[...new Set([...merged.migrations,...incoming.migrations])];
    return{store:merged,summary:{added,conflicts,duplicate,history:merged.history.length,recoveries:merged.recoveries.length}};
  }
  return{blank,migrate,normalize,backup,prepare};
});
