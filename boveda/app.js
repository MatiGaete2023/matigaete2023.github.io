(async function () {
  'use strict';
  const V=AJ_VAULT,$=id=>document.getElementById(id),units=new Map(AJ_REGULAR_PROFILE.units.map(u=>[u.id,u]));
  const questionIds=new Set((globalThis.AJ_APPROVED_BANK||[]).map(q=>q.id));
  const labels={ley:'Ley',reglamento:'Reglamento',sentencia:'Sentencia',doctrina:'Doctrina',acto_administrativo:'Acto administrativo',concepto:'Concepto jurídico',procedimiento:'Procedimiento',nota:'Nota de estudio',indice:'Índice o mapa',plantilla:'Plantilla'};
  const readLabels={contenido_leido:'Contenido leído para elaborar el índice',solo_indice:'Sólo se leyó el índice',pendiente:'Contenido pendiente de lectura',vacio:'Ficha vacía o sin desarrollo sustantivo'};
  let state=V.blank(),pending=null,limit=50,writeBlocked=false,saveQueue=Promise.resolve(),saveRevision=0,importRevision=0;
  function error(message){$('error').textContent=message;$('error').hidden=!message;}
  function save(){if(writeBlocked){error('El almacenamiento anterior no es legible y se conserva intacto. Puedes exportar el catálogo en memoria para recuperarlo.');return;}const snapshot=V.normalize(state),revision=++saveRevision;$('status').textContent='Guardando catálogo en este navegador…';saveQueue=saveQueue.catch(()=>{}).then(()=>AJ_VAULT_STORAGE.write(snapshot)).then(merged=>{if(revision===saveRevision){state=V.normalize(merged);render();$('status').textContent='Catálogo conservado en este navegador.';error('');}}).catch(()=>{if(revision===saveRevision){$('status').textContent='Catálogo disponible en memoria.';error('No se pudo guardar. Descarga un respaldo antes de cerrar.');}});}
  try{const raw=await AJ_VAULT_STORAGE.read();if(raw)state=V.normalize(raw);}catch{writeBlocked=true;error('No se pudo leer el catálogo anterior. El contenido almacenado se conserva intacto; la escritura automática está bloqueada.');}
  function element(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
  function option(select,value,label){const e=element('option',label);e.value=value;select.append(e);}
  for(const type of V.TYPES)option($('type'),type,labels[type]);
  for(const unit of units.values())option($('topic'),unit.id,unit.title);
  function active(){return state.catalogs.find(r=>r.key===state.active)?.catalog;}
  function render(){
    const catalog=active();$('catalogPanel').hidden=!catalog;$('export').disabled=!state.catalogs.length;
    $('version').replaceChildren();for(const row of state.catalogs)option($('version'),row.key,row.catalog.version+' · '+row.catalog.checkedAt+(row.key.includes('~')?' · variante conservada':''));$('version').value=state.active||'';
    if(!catalog){$('status').textContent='Todavía no se ha importado un catálogo en este navegador.';return;}
    $('catalogInfo').textContent=catalog.title+' · '+catalog.version+' · comprobado el '+catalog.checkedAt+'. '+catalog.sourceDescription;
    const mapped=new Set(catalog.notes.flatMap(n=>n.mappings.map(m=>m.topicId)).filter(id=>units.has(id)));
    const linked=new Set(catalog.notes.flatMap(n=>n.questionIds).filter(id=>questionIds.has(id)));
    $('counts').textContent=catalog.notes.length+' registros · '+catalog.notes.filter(n=>n.readStatus==='contenido_leido').length+' con contenido leído · '+mapped.size+' unidades relacionadas · '+linked.size+' preguntas disponibles con vínculo registrado. Estos recuentos no acreditan cobertura exhaustiva.';
    const query=$('search').value.toLocaleLowerCase('es'),type=$('type').value,topic=$('topic').value;
    const list=catalog.notes.filter(n=>(!query||(n.title+' '+n.summary+' '+n.relativePath).toLocaleLowerCase('es').includes(query))&&(!type||n.sourceType===type)&&(!topic||(topic==='unmapped'?!n.mappings.some(m=>units.has(m.topicId)):n.mappings.some(m=>m.topicId===topic))));
    $('notes').replaceChildren();$('resultsInfo').textContent=list.length+' coincidencias. Mostrando '+Math.min(limit,list.length)+'.';$('more').hidden=list.length<=limit;
    for(const note of list.slice(0,limit)){
      const article=element('article',null,'note');article.append(element('h3',note.title));
      article.append(element('p',labels[note.sourceType]+' · '+readLabels[note.readStatus],'source-meta'));
      article.append(element('p',note.summary||'Esta ficha no aporta todavía un contenido sustantivo para formular preguntas.'));
      article.append(element('p',note.relativePath+(note.modifiedAt?' · modificación de origen: '+note.modifiedAt:''),'source-meta'));
      if(note.sourceUrl){const a=element('a','Abrir documento de origen en Drive');a.href=note.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';article.append(a);}
      const listElement=element('ul');
      for(const map of note.mappings){const li=element('li');const unit=units.get(map.topicId);li.append(element('span',(unit?unit.title:map.topicId+' (fuera del perfil vigente)')+' — correspondencia '+map.relation+'. '+map.reason));if(unit){li.append(document.createTextNode(' '));const a=element('a','Practicar esta unidad');a.href='../index.html?tema='+encodeURIComponent(unit.id);li.append(a);}listElement.append(li);}
      if(note.mappings.length)article.append(listElement);else article.append(element('p','Sin correspondencia asignada al temario regular.','muted'));
      const available=note.questionIds.filter(id=>questionIds.has(id)),pendingCount=note.questionIds.length-available.length;
      if(note.questionIds.length)article.append(element('p','Preguntas vinculadas disponibles: '+available.length+(pendingCount?'. Referencias aún no habilitadas: '+pendingCount:'')+'.','muted'));
      $('notes').append(article);
    }
  }
  $('import').addEventListener('change',async()=>{const revision=++importRevision;pending=null;$('preview').hidden=true;error('');const file=$('import').files[0];if(!file)return;try{if(file.size>20*1024*1024)throw new Error('El archivo supera 20 MB.');const payload=JSON.parse(await file.text());if(revision!==importRevision)return;const plan=V.prepare(payload,state);pending=payload;$('previewText').textContent='Revisiones nuevas: '+plan.summary.added+'. Ya presentes: '+plan.summary.duplicates+'. Versiones en conflicto que se conservarán: '+plan.summary.conflicts+'.\nCatálogo seleccionado: '+plan.summary.notes+' registros; '+plan.summary.read+' con contenido leído. No se modifica el banco de preguntas.';$('preview').hidden=false;}catch(e){if(revision===importRevision)error(e.message+' No se ha modificado tu catálogo.');}});
  $('apply').addEventListener('click',()=>{if(!pending)return;try{state=V.prepare(pending,state).state;pending=null;$('preview').hidden=true;save();render();}catch(e){error(e.message);}});
  $('cancel').addEventListener('click',()=>{importRevision++;pending=null;$('preview').hidden=true;});
  $('version').addEventListener('change',()=>{state.active=$('version').value;limit=50;save();render();});
  for(const id of ['search','type','topic'])$(id).addEventListener(id==='search'?'input':'change',()=>{limit=50;render();});
  $('more').addEventListener('click',()=>{limit+=50;render();});
  $('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(V.backup(state),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='AJ_Obsidian_Respaldo.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  if(globalThis.AJ_PERSONAL_VAULT){try{const plan=V.prepare(globalThis.AJ_PERSONAL_VAULT,state);if(!state.catalogs.length){state=plan.state;save();}else if(plan.summary.added){pending=globalThis.AJ_PERSONAL_VAULT;$('previewText').textContent='El paquete personal incluye otra versión del catálogo: '+plan.summary.notes+' notas. Puedes incorporarla conservando las revisiones y datos ya guardados.';$('preview').hidden=false;}}catch(e){error('El catálogo incluido en el paquete no pudo incorporarse: '+e.message);}}
  render();$('import').disabled=false;document.documentElement.dataset.vaultReady='true';
})().catch(error=>{const message=document.getElementById('error');message.hidden=false;message.textContent='No se pudo abrir el catálogo: '+error.message;});
