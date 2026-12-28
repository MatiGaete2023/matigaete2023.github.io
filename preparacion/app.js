(function () {
  'use strict';
  const P=globalThis.AJ_REGULAR_PROFILE, R=globalThis.AJ_RUBRICS, T=globalThis.AJ_TRAINING, M=globalThis.AJ_SOURCE_MANIFEST, S=globalThis.AJPreparationState;
  const coverageByUnit=new Map((globalThis.AJ_COVERAGE?.units||[]).map(unit=>[unit.id,unit]));
  const main=document.getElementById('content'), status=document.getElementById('storage-status'), error=document.getElementById('error');
  if(!P || !R || !T || !M || !S){error.hidden=false;error.textContent='Falta un archivo del módulo. Conserva juntas las carpetas regular y preparacion y vuelve a abrir index.html.';return;}
  let store; try { store=globalThis.localStorage; } catch(_){store={getItem(){throw new Error('Almacenamiento no disponible.');},setItem(){throw new Error('Almacenamiento no disponible.');}};}
  const loaded=S.load(store,P); let state=loaded.state, blocked=!!loaded.blocked, tab='overview', selectedCase=T.cases[0].id, selectedPrompt=T.interviewPrompts[0].id, pendingImport=null;
  const statusNames={unseen:'Sin evaluar',studying:'En estudio',practiced:'Practicado',review:'Requiere repaso'};
  const modeNames={diagnostic:'Diagnóstico',practice:'Práctica',review:'Repaso'};
  function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined&&text!==null)x.textContent=String(text);if(cls)x.className=cls;return x;}
  function append(parent,...children){children.filter(Boolean).forEach(x=>parent.append(x));return parent;}
  function button(text,handler,secondary=false){const b=el('button',text,secondary?'secondary':'');b.type='button';b.addEventListener('click',handler);return b;}
  function card(title){const c=el('section',null,'card');if(title)c.append(el('h2',title));return c;}
  function showError(message){error.textContent=message;error.hidden=!message;}
  function persist(message){state.updatedAt=S.now();if(blocked){status.textContent='Avance temporal: el registro original no se ha reemplazado. Descarga un respaldo.';return false;}const result=S.save(store,state);if(!result.ok){showError(result.error);status.textContent='Cambios en memoria, pendientes de guardar.';return false;}showError('');status.textContent=message||'Guardado en este navegador.';return true;}
  function label(text,control,help){control.setAttribute('aria-label',text);const l=el('label',null,'field');append(l,el('span',text),control,help?el('small',help,'help'):null);return l;}
  function select(options,value,onChange){const c=el('select');options.forEach(o=>{const option=el('option',o.label);option.value=o.value;c.append(option);});c.value=value;c.addEventListener('change',()=>onChange(c.value));return c;}
  function textArea(value,onInput,compact=false){const t=el('textarea');t.maxLength=24000;t.value=value||'';if(compact)t.className='compact';t.addEventListener('input',()=>onInput(t.value));return t;}
  function textInput(value,onInput){const t=el('input');t.type='text';t.maxLength=1000;t.value=value||'';t.addEventListener('input',()=>onInput(t.value));return t;}
  function date(value){try{return new Date(value).toLocaleString('es-CL');}catch(_){return value;}}
  function navigate(name){tab=name;render();main.focus();}
  function sourceFor(id){return (M.sources||[]).find(x=>x.id===id);}
  function safeLink(text,url){const a=el('a',text);if(typeof url==='string'&&/^https:\/\//.test(url)){a.href=url;a.target='_blank';a.rel='noopener noreferrer';}return a;}
  function scoreText(evals,kind){const rubric=R[kind], ids=rubric.criteria.map(x=>x.id), score=S.scoreSummary(evals,ids,kind==='case'?'sum':'mean');return score===null?'Autoevaluación incompleta':kind==='case'?score+' / 20 de autoevaluación':score.toFixed(2)+' / 7 de autoevaluación';}
  function render(){main.replaceChildren();document.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});({overview:overview,curriculum:curriculum,cases:cases,interview:interview,backup:backup}[tab])();}
  function overview(){
    const c=card('Tu preparación, a tu ritmo'), sum=S.summary(state,P);
    append(c,el('p','El registro distingue lo que has practicado de lo que aún falta comprobar. Una autoevaluación alta no acredita por sí sola dominio jurídico.'),el('p','Perfil regular: 70 unidades. Fuente curricular aplicable desde el Programa 92, comprobada el 28 de diciembre de 2026.','help'));
    const stats=el('div',null,'stats');[[sum.cases,'intentos de casos'],[sum.interviews,'intentos de entrevista'],[sum.experiences,'experiencias reales'],[sum.pending,'unidades sin evaluar']].forEach(([n,t])=>append(stats,append(el('div',null,'stat'),el('strong',n),el('span',t))));c.append(stats);
    const settings=el('div',null,'row'), minutes=el('input');minutes.type='number';minutes.min='0';minutes.max='10080';minutes.step='15';minutes.value=state.settings.weeklyMinutes===null?'':state.settings.weeklyMinutes;minutes.addEventListener('change',()=>{const v=minutes.value===''?null:Number(minutes.value);if(v!==null&&(!Number.isInteger(v)||v<0||v>10080)){showError('Indica minutos entre 0 y 10080, o deja el campo vacío.');return;}state.settings.weeklyMinutes=v;persist('Disponibilidad guardada.');render();});
    settings.append(label('Minutos semanales disponibles (opcional)',minutes,'Sólo orienta el tamaño del trabajo. No fija un calendario ni una fecha de postulación.'));
    const pause=el('label',null,'inline'), check=el('input');check.type='checkbox';check.checked=state.settings.paused;check.addEventListener('change',()=>{state.settings.paused=check.checked;persist();render();});append(pause,check,el('span','Preparación en pausa'));settings.append(pause);c.append(settings);
    const next=card(state.settings.paused?'Pausa activa':'Siguiente paso sugerido');
    if(state.settings.paused)next.append(el('p','Tus respuestas, borradores y experiencias se conservan. Puedes seguir consultándolos; desmarca la pausa cuando quieras retomar.'));
    else{
      const candidate=P.units.find(u=>state.units[u.id]?.status==='review')||P.units.find(u=>!state.units[u.id]||state.units[u.id].status==='unseen')||P.units[0];
      const minutes=state.settings.weeklyMinutes;
      next.append(el('p',candidate.title));next.append(el('p',minutes!==null&&minutes<45?'Empieza con una sola cuestión: anota tu regla, aplícala a un hecho y registra qué falta verificar.':'Trabaja una unidad pendiente, desarrolla un caso y vuelve sobre el criterio que necesite más trabajo.','help'));
      append(next,el('div',null,'actions')).lastChild.append(button('Revisar temario',()=>navigate('curriculum')),button('Practicar un caso',()=>navigate('cases'),true));
    }
    const how=card('Tres formas de trabajar'), table=el('table'), tbody=el('tbody');[['Diagnóstico','Responde antes de mirar la guía. Guarda tu confianza y el fundamento de tu respuesta.'],['Práctica','Contrasta el razonamiento con la guía y las fuentes. Escribe una mejora concreta.'],['Repaso','Haz un nuevo intento y compara cada criterio con el anterior.']].forEach(([a,b])=>append(tbody,append(el('tr'),el('th',a),el('td',b))));table.append(tbody);how.append(table);
    how.append(el('p','Las alternativas jurídicas se practican desde el inicio AJ. Este módulo no agrega ítems históricos a un banco revisado ni ofrece un simulacro de admisión.','help'));
    append(main,c,next,how);
  }
  function curriculum(){
    const c=card('Las 70 unidades del perfil regular');c.append(el('p','Registra tu avance con una evidencia concreta: una respuesta, una fuente comprobada o una dificultad detectada. “Practicado” es un registro personal, no una certificación de cobertura.'));
    const controls=el('div',null,'row'), results=el('div'), search=el('input');search.type='search';search.placeholder='Buscar una unidad';let area='',query='';
    const areas=select([{value:'',label:'Todas las áreas'},...P.areas.map(x=>({value:x.id,label:x.label}))],area,v=>{area=v;draw();});search.addEventListener('input',()=>{query=search.value.toLocaleLowerCase('es');draw();});append(controls,label('Área',areas),label('Buscar',search));append(c,controls,results);
    function draw(){results.replaceChildren();const filtered=P.units.filter(u=>(!area||u.area===area)&&(!query||(u.title+' '+u.id).toLocaleLowerCase('es').includes(query)));results.append(el('p',filtered.length+' unidades visibles','help'));
      filtered.forEach(u=>{
        const current=state.units[u.id]||{status:'unseen',confidence:0,note:'',evidence:'',updatedAt:S.now()};
        const d=el('details',null,'unit'), s=el('summary');append(s,el('small',u.id,'unit-id'),document.createTextNode(u.title),el('span',statusNames[current.status]+' · confianza '+current.confidence+'/3'));d.append(s);const body=el('div',null,'unit-body');
        const update=(k,v)=>{current[k]=v;current.updatedAt=S.now();state.units[u.id]=current;persist();s.lastChild.textContent=statusNames[current.status]+' · confianza '+current.confidence+'/3';};
        const row=el('div',null,'row');append(row,label('Estado personal',select(S.STATUSES.map(x=>({value:x,label:statusNames[x]})),current.status,v=>update('status',v))),label('Confianza declarada',select([{value:'0',label:'0 · No la he evaluado'},{value:'1',label:'1 · Baja'},{value:'2',label:'2 · Media'},{value:'3',label:'3 · Alta'}],String(current.confidence),v=>update('confidence',Number(v)))));
        append(body,row,label('Evidencia de trabajo',textArea(current.evidence,v=>update('evidence',v),true),'No se genera automáticamente por abrir la unidad.'),label('Dudas o próximo paso',textArea(current.note,v=>update('note',v),true)),el('p','Temario oficial: página '+u.source.page+'; '+u.source.section+', número '+u.officialNumber+'.','help'));
        const coverage=coverageByUnit.get(u.id);
        if(coverage){
          body.append(el('h3','Qué permite practicar este lote'),el('p',coverage.coverageScope.join('; ')+'.','help'));
          body.append(el('p',coverage.reviewedItemIds.length+' pregunta(s) de cobertura inicial. La habilitación depende de la revisión jurídica vigente; tener un ítem no acredita dominio de la unidad.','help'));
          const practice=el('a','Practicar preguntas de esta unidad');practice.href='../index.html?tema='+encodeURIComponent(u.id);body.append(practice);
          body.append(el('h4','Contenido que todavía requiere ampliar'));const pending=el('ul');coverage.pendingSubtopics.forEach(topic=>pending.append(el('li',topic)));body.append(pending);
        }
        const attempts=state.caseAttempts.filter(x=>x.unitIds.includes(u.id));if(attempts.length)body.append(el('p',attempts.length+' intento(s) de caso relacionado(s). Ese número no demuestra por sí solo cobertura completa de la unidad.','help'));d.append(body);results.append(d);
      });
    }draw();main.append(c);
  }
  function rubricForm(rubric,draft,kind,saveDraft){
    const block=el('section',null,'rubric');block.append(el('h3','Autoevaluación por criterio'),el('p',rubric.use,'help'));
    rubric.criteria.forEach(criterion=>{
      const v=draft.evaluations[criterion.id], group=el('div',null,'criterion');append(group,el('h4',criterion.label),el('p',criterion.help,'help'));
      const options=[{value:'',label:'Sin evaluar'},...(kind==='case'?rubric.levels.map(l=>({value:String(l.value),label:l.value+' · '+l.label})):rubric.levels.map(l=>({value:String(l),label:String(l)+' / 7'})))];
      append(group,label('Valoración: '+criterion.label,select(options,v.score===null?'':String(v.score),value=>{v.score=value===''?null:Number(value);saveDraft();total.textContent=scoreText(draft.evaluations,kind);})),label('Evidencia y corrección para este criterio',textArea(v.note,value=>{v.note=value;saveDraft();},true)));block.append(group);
    });
    const total=el('p',scoreText(draft.evaluations,kind),'score');block.append(total);return block;
  }
  function cases(){
    const c=card('Resolver un caso'), item=T.cases.find(x=>x.id===selectedCase), draft=state.drafts.case[item.id]||(state.drafts.case[item.id]=S.caseDraft());
    const saveDraft=()=>persist();
    c.append(label('Caso de entrenamiento',select(T.cases.map(x=>({value:x.id,label:x.title})),item.id,value=>{selectedCase=value;render();})));
    append(c,el('p',item.origin+' · '+item.area,'badge'),el('h3',item.title),el('p',item.facts),label('Tipo de intento',select(S.MODES.map(x=>({value:x,label:modeNames[x]})),draft.mode,value=>{draft.mode=value;saveDraft();})));
    item.questions.forEach((question,i)=>c.append(label((i+1)+'. '+question,textArea(draft.answers[i],v=>{draft.answers[i]=v;saveDraft();}))));
    const guide=el('details',null,'guide');guide.append(el('summary','Ver guía de contraste y fuentes'));const list=el('ol');item.guide.forEach(x=>list.append(el('li',x)));guide.append(list);guide.append(el('p','Revisión jurídica asistida por IA: '+item.review.date+'. Alcance: '+item.review.scope+'.','help'));
    item.sources.forEach(s=>{const source=sourceFor(s.sourceId);guide.append(append(el('p',null,'small'),source?safeLink(source.title||source.label||s.sourceId,source.url):el('span',s.sourceId),document.createTextNode(' — '+s.locator)));});c.append(guide);
    append(c,rubricForm(R.case,draft,'case',saveDraft),el('p','Adaptación para practicar las tres respuestas: los cuatro criterios se aplican al conjunto del ejercicio. La lámina fuente se refería a una pregunta; este total personal no se presenta como pauta oficial para un examen completo.','help'),label('Qué cambiarás en el próximo intento',textArea(draft.improvement,v=>{draft.improvement=v;saveDraft();},true)));
    const actions=el('div',null,'actions');append(actions,button('Guardar intento',()=>{try{state=S.recordCase(state,item,draft,R.case);persist('Intento guardado. Puedes crear otro para comparar tus criterios.');render();}catch(e){showError(e.message);}}),button('Empezar otro intento en blanco',()=>{state.drafts.case[item.id]=S.caseDraft();persist('Nuevo borrador. Los intentos anteriores se conservan.');render();},true));c.append(actions);main.append(c);
    history('case',state.caseAttempts.filter(x=>x.caseId===item.id));
  }
  function history(kind,attempts){
    const c=card('Intentos y evolución por criterio');if(!attempts.length){c.append(el('p','Todavía no hay intentos guardados. El borrador se conserva mientras trabajas.','empty'));main.append(c);return;}
    const rubric=R[kind], table=el('table'), head=el('tr');head.append(el('th','Intento'));rubric.criteria.forEach(x=>head.append(el('th',x.label)));table.append(append(el('thead'),head));const body=el('tbody');attempts.slice(-10).forEach((a,i)=>{const row=el('tr');row.append(el('td',date(a.createdAt)));rubric.criteria.forEach(x=>row.append(el('td',a.evaluations[x.id].score===null?'Sin evaluar':a.evaluations[x.id].score)));body.append(row);});table.append(body);c.append(append(el('div',null,'scroll'),table));c.append(el('p','Se muestran los últimos diez intentos en la tabla; todos permanecen en el detalle y en el respaldo. Los valores son personales y no se convierten en percentiles.','help'));
    const list=el('div',null,'history');attempts.slice().reverse().forEach(a=>{
      const d=el('details'), summary=el('summary',date(a.createdAt)+' · '+modeNames[a.mode]+' · '+scoreText(a.evaluations,kind));d.append(summary);
      if(kind==='case'){d.append(el('p',a.facts,'help'));a.questions.forEach((q,i)=>append(d,el('h4',q),el('p',a.answers[i],'saved-answer')));}else append(d,el('h4',a.promptText),el('p',a.answer,'saved-answer'));
      rubric.criteria.forEach(criterion=>{const ev=a.evaluations[criterion.id];append(d,el('h4',criterion.label+': '+(ev.score===null?'sin evaluar':ev.score)),el('p',ev.note||'Sin nota de evidencia.','saved-answer'));});append(d,el('h4','Mejora propuesta'),el('p',a.improvement||'Sin mejora registrada.','saved-answer'),el('p','Rúbrica: '+a.rubricId+' · registro '+a.id,'version'));
      if(kind==='interview'&&a.experienceId){const exp=state.experiences.find(x=>x.id===a.experienceId);d.append(el('p','Experiencia vinculada: '+(exp?exp.title:'Registro no disponible en este respaldo.')));}
      d.append(button('Reintentar desde esta respuesta',()=>{if(kind==='case'){state.drafts.case[a.caseId]={answers:S.clone(a.answers),evaluations:S.clone(a.evaluations),improvement:a.improvement,mode:'review'};selectedCase=a.caseId;}else{state.drafts.interview[a.promptId]={answer:a.answer,evaluations:S.clone(a.evaluations),improvement:a.improvement,experienceId:a.experienceId,mode:'review'};selectedPrompt=a.promptId;}persist('Borrador de repaso preparado. El intento anterior se conserva.');render();main.focus();},true));list.append(d);
    });c.append(list);main.append(c);
  }
  function interview(){
    const c=card('Entrevista con experiencias reales'), prompt=T.interviewPrompts.find(x=>x.id===selectedPrompt), draft=state.drafts.interview[prompt.id]||(state.drafts.interview[prompt.id]=S.interviewDraft());
    append(c,el('p','Desarrolla una respuesta veraz y concreta. Si no tienes un ejemplo, registra ese límite: no hay experiencias precargadas ni un perfil personal inferido.'),label('Pregunta de práctica',select(T.interviewPrompts.map(x=>({value:x.id,label:R.interview.criteria.find(c=>c.id===x.criterion).label})),prompt.id,v=>{selectedPrompt=v;render();})),el('h3',prompt.text),label('Tipo de intento',select(S.MODES.map(x=>({value:x,label:modeNames[x]})),draft.mode,v=>{draft.mode=v;persist();})),label('Experiencia real de tu dossier (opcional)',select([{value:'',label:'Sin experiencia vinculada'},...state.experiences.map(x=>({value:x.id,label:x.title}))],draft.experienceId,v=>{draft.experienceId=v;persist();})),label('Tu respuesta',textArea(draft.answer,v=>{draft.answer=v;persist();})),rubricForm(R.interview,draft,'interview',()=>persist()),label('Qué mejorarás en el próximo intento',textArea(draft.improvement,v=>{draft.improvement=v;persist();},true)));
    const actions=el('div',null,'actions');append(actions,button('Guardar intento de entrevista',()=>{try{state=S.recordInterview(state,prompt,draft,R.interview);persist('Intento de entrevista guardado.');render();}catch(e){showError(e.message);}}),button('Nuevo intento en blanco',()=>{state.drafts.interview[prompt.id]=S.interviewDraft();persist();render();},true));c.append(actions);main.append(c);history('interview',state.interviewAttempts.filter(x=>x.promptId===prompt.id));dossier();
  }
  function dossier(){
    const c=card('Dossier de experiencias'), draft=state.drafts.experience||(state.drafts.experience=S.experienceDraft());c.append(el('p','Guarda sólo información que quieras conservar en este equipo. Puedes usar iniciales y omitir identificadores de terceros. El módulo no transmite estos textos a servicios de IA.','help'));
    const fields=[['title','Título breve'],['situation','Situación y tu responsabilidad real'],['action','Qué hiciste'],['basis','Qué fundamento consideraste'],['outcome','Resultado observado y sus límites'],['learning','Aprendizaje y mejora']];fields.forEach(([key,title])=>c.append(label(title,key==='title'?textInput(draft[key],v=>{draft[key]=v;persist();}):textArea(draft[key],v=>{draft[key]=v;persist();},true))));
    c.append(button('Guardar experiencia',()=>{try{state=S.recordExperience(state,draft);persist('Experiencia guardada en tu dossier.');render();}catch(e){showError(e.message);}}));
    if(!state.experiences.length)c.append(el('p','Tu dossier está vacío. Se completa únicamente con los datos que escribas.','empty'));
    state.experiences.slice().reverse().forEach(x=>{const d=el('details',null,'unit');d.append(el('summary',x.title+(x.importedDraft?' · borrador importado':'')));fields.slice(1).forEach(([k,title])=>append(d,el('h4',title),el('p',x[k]||'Sin registro.','saved-answer')));d.append(button('Crear una versión corregida',()=>{state.drafts.experience=Object.fromEntries(fields.map(([k])=>[k,x[k]]));persist('La versión anterior se conserva. Guarda la nueva cuando termines.');render();},true));c.append(d);});main.append(c);
  }
  function download(filename,text){const url=URL.createObjectURL(new Blob([text],{type:'application/json;charset=utf-8'}));const a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function backup(){
    const c=card('Respalda y recupera tu preparación');c.append(el('p','El respaldo incluye respuestas, notas por criterio, intentos, experiencias, borradores, avance por unidad y configuración. Guárdalo en un lugar que controles.'));
    const actions=el('div',null,'actions');actions.append(button('Descargar respaldo completo',()=>{try{download('AJ-preparacion-'+new Date().toISOString().slice(0,10)+'.json',S.exportState(state));status.textContent='Respaldo generado. Comprueba la descarga en tu navegador.';}catch(e){showError(e.message);}}));
    if(blocked){actions.append(button('Descargar registro original',()=>{try{download('AJ-preparacion-original.json',store.getItem(S.KEY)||'');}catch(e){showError(e.message);}},true));actions.append(button('Guardar el avance temporal como nuevo',()=>{if(!globalThis.confirm('Esto reemplazará el registro original de este navegador. Descarga primero el original si quieres conservarlo. ¿Continuar?'))return;blocked=false;persist();render();},true));}c.append(actions);
    const input=el('input');input.type='file';input.accept='.json,application/json';input.addEventListener('change',async()=>{if(!input.files.length)return;try{const raw=await input.files[0].text();pendingImport=S.parseImport(raw);showError('');render();}catch(e){pendingImport=null;showError('No se ha modificado tu avance. '+e.message);}});c.append(label('Elegir un respaldo para revisar',input,'Seleccionar el archivo sólo prepara una vista previa; todavía no modifica el avance.'));
    if(pendingImport){const s=S.summary(pendingImport,P), preview=el('div',null,'guide');append(preview,el('h3','Vista previa del respaldo'),el('p',s.cases+' intentos de casos; '+s.interviews+' entrevistas; '+s.experiences+' experiencias. Perfil guardado: '+pendingImport.profileVersion+'.'),el('p','Combinar conserva tu configuración actual. Los registros distintos con el mismo identificador se preservan como registros separados. Reemplazar recupera íntegramente la configuración y los borradores del archivo.','help'));const buttons=el('div',null,'actions');append(buttons,button('Combinar con mi avance',()=>{try{const result=S.mergeStates(state,pendingImport);state=result.state;pendingImport=null;blocked=false;persist(result.added+' registros añadidos; '+result.conflicts+' diferencias conservadas.');render();}catch(e){showError('No se ha modificado tu avance. '+e.message);}}),button('Reemplazar con este respaldo',()=>{if(!globalThis.confirm('Se reemplazará el avance de este navegador por el respaldo elegido. Descarga primero tu avance actual si deseas conservarlo. ¿Continuar?'))return;state=S.clone(pendingImport);pendingImport=null;blocked=false;persist('Respaldo recuperado.');render();},true),button('Cancelar importación',()=>{pendingImport=null;render();},true));preview.append(buttons);c.append(preview);}
    const unlinked=Object.entries(state.drafts.case).filter(([id])=>!T.cases.some(c=>c.id===id)).concat(Object.entries(state.drafts.interview).filter(([id])=>!T.interviewPrompts.some(p=>p.id===id)));
    if(unlinked.length){const d=el('details',null,'notice');d.append(el('summary','Borradores conservados de otra versión o de una combinación'));unlinked.forEach(([id,v])=>append(d,el('h4',id),el('pre',JSON.stringify(v,null,2))));c.append(d);}
    const legacy=S.summary(state,P).legacyUnitIds;if(legacy.length)c.append(el('p','Se conservan avances de unidades que no figuran en esta versión: '+legacy.join(', ')+'. Siguen incluidos en el respaldo.','notice'));main.append(c);
    const sources=card('Fuentes y versiones');append(sources,el('p','Perfil '+P.version+' · Rúbricas '+R.version+' · Casos '+T.version,'version'),el('p','El temario regular determina las unidades. El reglamento rige la selección; una convocatoria puede concretar parámetros. Las bases para confeccionar preguntas o casos describen encargos editoriales y no equivalen al examen ni a un banco aprobado.'));
    const list=el('ul',null,'source-list');(M.sources||[]).forEach(s=>{const item=el('li'), title=s.title||s.label||s.id;item.append(s.url?safeLink(title,s.url):el('span',title,'source-name'));if(s.type)item.append(el('span',' · '+s.type,'small'));if(s.status)item.append(el('p',s.status,'help'));const useful=s.supports||s.allowedUses;if(useful)item.append(el('p',Array.isArray(useful)?useful.join(' '):useful,'small'));const limits=s.doesNotSupport||s.limits;if(limits)item.append(el('p','Límite: '+(Array.isArray(limits)?limits.join(' '):limits),'help'));list.append(item);});sources.append(list);main.append(sources);
  }
  document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.tab)));
  if(loaded.error)showError(loaded.error);
  if(!blocked&&state.profileVersion!==P.version){state.previousProfileVersions=Array.from(new Set([...(state.previousProfileVersions||[]),state.profileVersion]));state.profileVersion=P.version;persist('Perfil actualizado. Tus intentos y avances anteriores se conservan.');}
  else status.textContent=blocked?'Avance temporal: el registro original se conserva.':'Almacenamiento local preparado.';
  globalThis.addEventListener('beforeunload',()=>{if(!blocked)S.save(store,state);});
  render();
})();
