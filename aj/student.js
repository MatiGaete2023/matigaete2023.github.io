(function () {
  'use strict';
  const E=globalThis.AJ_ENGINE, G=globalThis.AJ_ELIGIBILITY, $=id=>document.getElementById(id), profile=globalThis.AJ_REGULAR_PROFILE;
  if(!E||!G||!profile||!Array.isArray(profile.units)) { $('notice').classList.remove('hidden');$('notice').textContent='No se pudo cargar el perfil o las herramientas de la sesión. Vuelve a abrir la aplicación con todos sus archivos.';$('start').disabled=true;return; }
  const checked=E.approvedBank(globalThis.AJ_APPROVED_BANK,profile),bank=checked.accepted,byId=new Map(bank.map(q=>[q.id,q]));
  let state=E.blankStore(), writable=true, restore=null, showAllHistory=false, lastSavedAt=0;
  const areaNames={publico:'Derecho público',derecho_publico:'Derecho público',civil:'Derecho civil',procesal_organico:'Procesal orgánico','procesal_orgánico':'Procesal orgánico',procesal_civil:'Procesal civil',procesal_penal:'Procesal penal',penal_general:'Penal general',penal_especial:'Penal especial'};
  const areaName=area=>areaNames[area]||area;
  const errorNames={norma:'Norma',concepto:'Concepto',lectura:'Lectura',aplicacion:'Aplicación',memoria:'Memoria',tiempo:'Tiempo',otro:'Otro'};
  const metadataInput=()=>({confidence:$('confidence').value||null,rationale:$('rationale').value});
  const availability=()=>{const value=Number($('availableMinutes').value);return Number.isInteger(value)&&value>=1&&value<=240?value:null;};
  const clock=()=>({wall:Date.now(),mono:performance.now()});
  const formatTime=ms=>{const total=Math.max(0,Math.floor(ms/1000));return String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');};
  function notice(message,kind) {const el=$('notice');el.textContent=message;el.className='notice '+(kind||'');}
  function element(tag,text,className) {const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;}
  function persist() {
    if(!writable){notice('Los datos actuales están en memoria. Guarda un respaldo JSON: el almacenamiento anterior se conserva y no se sobrescribirá hasta restaurar un respaldo válido.','error');return false;}
    try {localStorage.setItem(E.STORAGE_KEY,JSON.stringify(state));lastSavedAt=Date.now();return true;}
    catch(_){notice('No se pudo guardar en este navegador. Tus cambios siguen en memoria: guarda un respaldo JSON antes de cerrar. El historial anterior no se elimina automáticamente.','error');return false;}
  }
  function load() {
    let text=null;
    try {
      text=localStorage.getItem(E.STORAGE_KEY);
      if(text)state=E.normalizeStore(JSON.parse(text),bank,profile);
      const legacy=localStorage.getItem('aj-simulador-v5');
      if(legacy&&!state.migrations.includes('aj-simulador-v5')) {
        try {state=E.migrateLegacy(JSON.parse(legacy),state);notice('Se conservó el historial anterior como antecedente. Sus resultados no se mezclan con primeras exposiciones del banco revisado.');persist();}
        catch(_){state.recoveries.push({id:'legacy-v5-unreadable',reason:'Historial antiguo no reconocido: original preservado',data:legacy});notice('El historial anterior no pudo interpretarse. Se conserva y se incluye en el respaldo para recuperación.','error');}
      }
    } catch(error) {
      writable=false;state=E.blankStore();if(text)state.recoveries.push({id:'unreadable-current',reason:'Almacenamiento original incompatible',data:text});
      notice('No se pudo interpretar el almacenamiento anterior. No lo sobrescribiremos. Guarda el respaldo de recuperación o importa uno válido. '+error.message,'error');
    }
  }
  function selectedBank() {
    const mode=$('mode').value,area=$('area').value,topic=$('topic').value;
    if(mode==='exam') return bank;
    let values=bank.filter(q=>(area==='all'||E.areaOf(q,profile)===area)&&(topic==='all'||q.temasRegulares.includes(topic)));
    if(mode==='favorites') values=values.filter(q=>state.favorites.includes(q.id));
    if(mode==='errors'||mode==='review') {const ids=new Set(E.reviewQueue(values,profile,state.history).filter(row=>mode==='review'?row.last:row.issue).map(row=>row.question.id));values=values.filter(q=>ids.has(q.id));}
    return values;
  }
  function populate() {
    $('profileLabel').textContent=profile.label||'Programa de Formación regular';
    for(const area of new Set(profile.units.map(u=>u.area))) $('area').appendChild(new Option(areaName(area),area));
    applySettings();
    const requestedTopic=new URLSearchParams(location.search).get('tema'),requestedUnit=profile.units.find(unit=>unit.id===requestedTopic);
    if(requestedUnit){$('mode').value='practice';$('area').value=requestedUnit.area;updateTopics();$('topic').value=requestedUnit.id;$('count').value=Math.max(1,Math.min(5,bank.filter(q=>q.temasRegulares.includes(requestedUnit.id)).length));refreshSetup();}
    $('timePolicy').textContent=Number.isFinite(profile.exam.durationMinutes)?'La simulación usa el límite de '+profile.exam.durationMinutes+' minutos indicado en el perfil. El reloj sigue al pausar la actividad o cerrar la página.':'El perfil no acredita un límite de tiempo. La aplicación registra reloj y actividad sin atribuir una duración oficial.';
  }
  function applySettings() {
    if(['practice','mini','exam','diagnostic','review','errors','favorites'].includes(state.settings.mode))$('mode').value=state.settings.mode;
    if([...$('area').options].some(o=>o.value===state.settings.area))$('area').value=state.settings.area;
    if(Number.isInteger(state.settings.count)&&state.settings.count>0&&state.settings.count<=90)$('count').value=state.settings.count;
    $('availableMinutes').value=Number.isInteger(state.settings.availableMinutes)&&state.settings.availableMinutes>=1&&state.settings.availableMinutes<=240?state.settings.availableMinutes:'';
    updateTopics();if([...$('topic').options].some(o=>o.value===state.settings.topic))$('topic').value=state.settings.topic;refreshSetup();
  }
  function updateTopics() {
    const previous=$('topic').value;$('topic').replaceChildren(new Option('Todos los temas','all'));
    for(const unit of profile.units.filter(u=>$('area').value==='all'||u.area===$('area').value)) $('topic').appendChild(new Option(unit.id+' · '+unit.title,unit.id));
    if([...$('topic').options].some(o=>o.value===previous))$('topic').value=previous;
    refreshSetup();
  }
  function refreshSetup() {
    const exam=$('mode').value==='exam',diagnostic=$('mode').value==='diagnostic',review=$('mode').value==='review',mini=$('mode').value==='mini',count=selectedBank().length;
    $('area').disabled=exam;$('topic').disabled=exam;$('count').disabled=exam||mini;
    if(exam)$('count').value=profile.exam.questionCount;else if(mini)$('count').value=5;
    $('bankCount').textContent=bank.length+' preguntas revisadas';
    const covered=new Set(bank.flatMap(q=>q.temasRegulares));
    $('coverage').textContent=covered.size+' de '+profile.units.length+' unidades tienen al menos una pregunta revisada. Esta cifra describe el banco disponible; no prueba dominio de todo el temario.';
    $('bankStatus').textContent=bank.length?'Elige una sesión breve o retoma la que dejaste abierta. La revisión de cada pregunta puede ser humana o asistida por IA y se identifica al corregirla.':'Todavía no hay preguntas que superen todos los controles de revisión. Puedes preparar casos y entrevista o trabajar en la estación de revisión del banco.';
    let blocked=count===0, message=count+' preguntas disponibles para esta selección.';
    if(exam){const families=new Set(bank.map(E.familyOf));const missing=[...new Set(profile.units.map(u=>u.area))].filter(a=>!bank.some(q=>E.areaOf(q,profile)===a));blocked=families.size<profile.exam.questionCount||missing.length>0;message=blocked?'La simulación de '+profile.exam.questionCount+' se habilita con suficientes familias revisadas y presencia de todas las áreas. Hoy hay '+families.size+' familias.':'Simulación sin corrección visible hasta el cierre. La selección por áreas es una política de entrenamiento.';}
    if(diagnostic){const requested=Number($('count').value),families=new Set(selectedBank().map(E.familyOf)).size;blocked=!Number.isInteger(requested)||requested<1||requested>90||requested>families;message='Diagnóstico personal de extensión configurable, con preguntas revisadas y sin solución hasta el cierre. Se priorizan preguntas aún no vistas en su versión actual. Disponibles: '+families+' familias.';}
    if(review){const due=E.reviewQueue(selectedBank(),profile,state.history).filter(row=>row.due).length;message=count+' preguntas previamente vistas; '+due+' vencidas según la política interna. Se seleccionan primero los vencidos y luego los repasos pendientes de fecha.';}
    if(checked.rejected.length)message+=' '+checked.rejected.length+' registros pendientes permanecen fuera de la práctica.';
    $('selectionNote').textContent=message;$('start').disabled=blocked;$('start').textContent=exam?'Comenzar simulación':diagnostic?'Comenzar diagnóstico':review?'Comenzar repaso':'Comenzar práctica';
    $('continue').classList.toggle('hidden',!state.current);
    $('recoveryStatus').textContent=state.recoveries.length?state.recoveries.length+' registros o archivos de recuperación se conservarán en el respaldo. No se utilizan como sesiones compatibles.':'No hay registros pendientes de recuperación.';
    const suggestion=E.suggestPractice(bank,profile,state.history,{availableMinutes:availability()});
    const unit=profile.units.find(row=>row.id===suggestion.topic);
    $('suggestionText').textContent=suggestion.reason+(suggestion.count?' Propuesta: '+suggestion.count+' preguntas'+(unit?' de '+unit.title:'')+'.':'');$('useSuggestion').disabled=!suggestion.count||!!state.current;
  }
  function showSession() {$('setup').classList.add('hidden');$('summary').classList.add('hidden');$('session').classList.remove('hidden');renderQuestion();}
  function renderQuestion() {
    const s=state.current;if(!s)return;
    const q=byId.get(s.order[s.index]);if(!q){notice('No se puede continuar esta pregunta. Guarda un respaldo para recuperación.','error');return;}
    const answer=s.questions[q.id],blind=E.isBlindMode(s.mode);
    $('sessionMode').textContent=s.mode==='exam'?'Simulación ciega':s.mode==='diagnostic'?'Diagnóstico ciego':s.mode==='review'?'Repaso':'Práctica';$('position').textContent=(s.index+1)+' de '+s.order.length;
    $('progress').value=(s.index+1)/s.order.length*100;$('questionArea').textContent=areaName(E.areaOf(q,profile));$('question').textContent=q.pregunta;
    $('options').replaceChildren();
    s.optionOrder[q.id].forEach((original,display)=>{
      const button=element('button',undefined,'option');button.type='button';button.disabled=s.paused;button.setAttribute('aria-pressed',answer.choice===original?'true':'false');
      const letter=element('span','ABCD'[display],'letter'),copy=element('span',q.opciones[original].text);button.append(letter,copy);
      if(answer.choice===original)button.classList.add('selected');
      if(!blind&&answer.choice!==null) {
        if(original===q.respuesta){button.classList.add('correct');copy.appendChild(element('span','Respuesta correcta','answer-label'));}
        else if(original===answer.choice){button.classList.add('incorrect');copy.appendChild(element('span','Tu respuesta · incorrecta','answer-label'));}
      }
      button.addEventListener('click',()=>{if(!state.current)return;if(E.expired(state.current,clock()))return finishSession(false);E.answer(state.current,original,clock(),metadataInput());persist();renderQuestion();$('options').children[display]?.focus();});$('options').appendChild(button);
    });
    const metadata=answer.firstChoice===null?(answer.responseDraft||{confidence:null,rationale:''}):{confidence:answer.firstConfidence,rationale:answer.firstRationale};
    $('confidence').value=metadata.confidence||'';$('rationale').value=metadata.rationale||'';$('responseMetadata').disabled=s.paused||answer.firstChoice!==null;
    $('metadataNote').textContent=answer.firstChoice===null?'Se conserva lo escrito al elegir tu primera respuesta, antes de mostrar la solución. Puedes dejar estos campos vacíos.':'Confianza y fundamento iniciales fijados. La reflexión posterior se registra al terminar y no modifica estos datos.';
    $('feedback').replaceChildren();if(!blind&&answer.choice!==null)appendFeedback($('feedback'),q,answer.choice===q.respuesta,q.review,s.optionOrder[q.id]);
    $('previous').disabled=s.paused||s.index===0;$('next').disabled=s.paused||s.index===s.order.length-1;$('omit').disabled=s.paused;
    $('favorite').setAttribute('aria-pressed',state.favorites.includes(q.id)?'true':'false');$('favorite').textContent=state.favorites.includes(q.id)?'Quitar favorita':'Guardar favorita';
    $('pause').textContent=s.paused?'Reanudar actividad':'Pausar actividad';$('examNote').textContent=(s.paused?'La actividad está pausada. ':'')+(blind?'Puedes revisar y cambiar respuestas; la corrección se muestra al terminar. El reloj de sesión sigue corriendo.':'Puedes volver y cambiar tu respuesta. La primera decisión queda registrada por separado.');updateClock();
  }
  function appendFeedback(parent,q,correct,review,displayOrder) {
    const box=element('div',undefined,'feedback');box.appendChild(element('p',correct?'Respuesta correcta.':'Revisa el fundamento de la respuesta.',correct?'correct-text':'incorrect-text'));box.appendChild(element('p',q.explicacion));
    const distractors=review?.fundamentoDistractores||q.fundamentoDistractores;if(Array.isArray(q.explicacionOpciones)&&q.explicacionOpciones.length){const list=element('ul');(displayOrder||[0,1,2,3]).forEach((original,display)=>{const explanation=q.explicacionOpciones.find(x=>x.opcion===q.opciones[original].id);if(explanation)list.appendChild(element('li',String.fromCharCode(65+display)+': '+explanation.fundamento));});box.appendChild(list);}else if(distractors)box.appendChild(element('p','Distractores: '+distractors));
    const source=element('p');source.appendChild(element('span','Fuente: '+(q.fuente?.cita||review?.fuenteDetalle||'Ver respaldo')+'. '));
    const url=review?.fuenteUrl||q.fuente?.url;if(G.validUrl(url)){const a=element('a','Consultar fuente');a.href=url;a.target='_blank';a.rel='noopener noreferrer';source.appendChild(a);}box.appendChild(source);
    if(review)box.appendChild(element('p',(review.reviewerType==='ai-assisted'?'Revisión asistida por IA':'Revisión humana')+' · '+(review.revisor||'')+' · '+(review.fechaVerificacion||''),'muted'));parent.appendChild(box);
  }
  function updateClock(){const s=state.current;if(!s)return;$('wallTime').textContent=formatTime(s.wallMs);$('activeTime').textContent=formatTime(s.activeMs);}
  function stat(parent,value,label){const card=element('div',undefined,'stat');card.append(element('strong',String(value)),element('span',label));parent.appendChild(card);}
  function appendReflection(parent,summary,answer) {
    parent.appendChild(element('p','Confianza inicial: '+(answer.firstConfidence||'sin registrar')+'.','muted'));
    if(answer.firstRationale)parent.appendChild(element('p','Fundamento inicial: '+answer.firstRationale,'personal-note'));
    if(answer.firstChoice===null&&answer.responseDraft?.rationale)parent.appendChild(element('p','Borrador previo, sin respuesta elegida: '+answer.responseDraft.rationale,'personal-note'));
    if(answer.firstCorrect!==false&&answer.correct!==false&&!answer.omitted)return;
    const box=element('fieldset',undefined,'reflection');box.appendChild(element('legend','Reflexión posterior · opcional'));
    const type=element('select'),typeLabel=element('label','¿Cómo clasificas este error u omisión?');type.appendChild(new Option('Sin clasificar',''));
    for(const key of E.ERROR_TYPES)type.appendChild(new Option(errorNames[key],key));type.value=answer.reflection?.errorType||'';typeLabel.appendChild(type);
    const note=element('textarea'),noteLabel=element('label','Qué revisarás para la próxima práctica');note.rows=2;note.maxLength=4000;note.value=answer.reflection?.note||'';noteLabel.appendChild(note);
    const status=element('p','Esta clasificación la eliges tú; no es una inferencia psicológica.','muted');status.setAttribute('role','status');
    const save=()=>{try{E.reflectAnswer(summary,answer.questionId,{errorType:type.value||null,note:note.value},clock());status.textContent=persist()?'Reflexión guardada. Los datos de la primera respuesta permanecen intactos.':'Reflexión en memoria. Guarda un respaldo antes de cerrar.';refreshAnalytics();refreshSetup();}catch(error){notice(error.message,'error');}};
    type.addEventListener('change',save);note.addEventListener('input',save);box.append(typeLabel,noteLabel,status);parent.appendChild(box);
  }
  function renderSummary(summary) {
    $('session').classList.add('hidden');$('setup').classList.add('hidden');$('summary').classList.remove('hidden');$('summaryStats').replaceChildren();
    for(const [value,label] of [[summary.correct,'Correctas'],[summary.wrong,'Incorrectas'],[summary.omitted,'Omitidas'],[formatTime(summary.wallMs),'Reloj'],[formatTime(summary.activeMs),'Actividad']])stat($('summaryStats'),value,label);
    $('summaryNote').textContent=summary.total+' preguntas: '+summary.correct+' correctas + '+summary.wrong+' incorrectas + '+summary.omitted+' omitidas. Resultado de entrenamiento, sin equivalencia automática con una nota oficial.';$('answerReview').replaceChildren();
    for(const a of summary.answers){const details=element('details');details.appendChild(element('summary',(a.omitted?'Sin responder':a.correct?'Correcta':'Incorrecta')+' · '+a.questionId+' · '+formatTime(a.activeMs)+' de actividad'));
      let q=null;try{q=a.questionSnapshot?JSON.parse(a.questionSnapshot):null;}catch(_){}
      if(q){details.appendChild(element('p',q.pregunta));const list=element('ol');(a.displayOrder||[0,1,2,3]).forEach(i=>list.appendChild(element('li',q.opciones[i].text+(i===q.respuesta?' · Clave':'')+(i===a.selected?' · Tu respuesta':''))));details.appendChild(list);appendFeedback(details,q,a.correct===true,{reviewerType:a.reviewerType,revisor:a.reviewer,fechaVerificacion:a.reviewDate},a.displayOrder);}
      else details.appendChild(element('p','El contenido de esta versión no está disponible. Conserva el respaldo de origen.'));
      details.appendChild(element('p','Primera respuesta: '+(a.firstChoice===null?'sin respuesta':String.fromCharCode(65+(a.displayOrder||[0,1,2,3]).indexOf(a.firstChoice)))+'. Revisitas: '+a.revisits+'. Cambios: '+a.changes+'.','muted'));appendReflection(details,summary,a);$('answerReview').appendChild(details);}
    $('summaryTitle').focus();refreshAnalytics();refreshSetup();
  }
  function finishSession(ask=true) {
    const s=state.current;if(!s)return;const remaining=s.order.filter(id=>s.questions[id].choice===null).length;
    if(ask&&!confirm('¿Terminar la sesión? '+remaining+' preguntas quedarán como omitidas.'))return;
    try {const summary=E.finish(s,bank,profile,clock());state.history.push(summary);state.current=null;persist();renderSummary(summary);}catch(error){notice(error.message,'error');}
  }
  function refreshAnalytics() {
    const a=E.analytics(state.history);$('analyticsStats').replaceChildren();stat($('analyticsStats'),a.totals.sessions,'Sesiones del banco revisado');stat($('analyticsStats'),a.totals.firstResponses,'Primeras respuestas');stat($('analyticsStats'),a.totals.firstResponses?Math.round(100*a.totals.firstCorrect/a.totals.firstResponses)+'%':'—','Acierto inicial');stat($('analyticsStats'),a.totals.repeats,'Reintentos');
    const learning=E.learningAnalytics(state.history),retained=learning.totals;
    $('retentionStatus').textContent='Retención observada: '+retained.retentionCorrect+'/'+retained.retentionEligible+' aciertos en la primera respuesta de repeticiones comparables. El denominador incluye sólo respuestas realizadas al menos 7 días después de la última exposición registrada, con acierto inicial previo, misma pregunta y contenido exacto. Se excluyen las no vistas, las repeticiones sin primera respuesta registrada y los cambios de versión. Es práctica personal, no calibración.';
    $('analyticsAreas').replaceChildren();for(const [area,row] of Object.entries(a.areas)){const tr=element('tr');for(const value of [areaName(area),row.firstResponses,row.firstCorrect,row.repeats])tr.appendChild(element('td',String(value)));$('analyticsAreas').appendChild(tr);}
    $('analyticsTopics').replaceChildren();for(const unit of profile.units){const row=a.topics[unit.id]||{firstResponses:0,firstCorrect:0,repeats:0},detail=learning.topics[unit.id],tr=element('tr');const confidence=detail?[detail.confidence.baja,detail.confidence.media,detail.confidence.alta].join('/'):'0/0/0',errors=detail?Object.entries(detail.errorTypes).map(([key,count])=>errorNames[key]+': '+count).join('; '):'';for(const value of [unit.id+' · '+unit.title,row.firstResponses,row.firstCorrect,row.repeats,confidence,detail?.rationales||0,errors||'Sin clasificar',(detail?.retentionCorrect||0)+'/'+(detail?.retentionEligible||0)])tr.appendChild(element('td',String(value)));$('analyticsTopics').appendChild(tr);}
    $('history').replaceChildren();const rows=[...state.history].reverse();$('historyNote').textContent=rows.length+' sesiones conservadas'+(a.totals.legacySessions?' · '+a.totals.legacySessions+' históricas, fuera de las métricas nuevas.':'.');
    for(const row of showAllHistory?rows:rows.slice(0,30)){const entry=element('div',undefined,'history-entry');if(row.legacy){entry.appendChild(element('span','Sesión histórica · '+row.id));}else{entry.appendChild(element('span',new Date(row.finishedAt).toLocaleString('es-CL')+' · '+row.total+' preguntas · '+row.correct+' correctas'));const button=element('button','Ver resultado','secondary');button.type='button';button.onclick=()=>{if(state.current){E.pause(state.current,'view-history',clock());persist();}renderSummary(row);};entry.appendChild(button);}$('history').appendChild(entry);}
    $('moreHistory').classList.toggle('hidden',showAllHistory||rows.length<=30);
  }
  function download(name,type,text){const link=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function backup(){if(state.current)E.accrue(state.current,clock());download('AJ-respaldo-'+new Date().toISOString().slice(0,10)+'.json','application/json',JSON.stringify(E.exportBackup(state,bank,profile),null,2));}
  function exportCsv(){const rows=[['sesion','perfil','pregunta','area','correcta','omitida','primera_correcta','primera_respuesta_ms','actividad_ms','revisitas','cambios','version','confianza_inicial','fundamento_inicial','tipo_error_personal','reflexion_posterior']];for(const h of state.history.filter(h=>!h.legacy))for(const a of h.answers)rows.push([h.id,h.profileVersion,a.questionId,a.area,a.correct,a.omitted,a.firstCorrect,a.firstResponseMs,a.activeMs,a.revisits,a.changes,a.contentVersion,a.firstConfidence,a.firstRationale,a.reflection?.errorType,a.reflection?.note]);download('AJ-respuestas.csv','text/csv;charset=utf-8','\ufeff'+rows.map(row=>row.map(E.csvCell).join(';')).join('\r\n'));}
  $('area').onchange=updateTopics;$('topic').onchange=refreshSetup;$('mode').onchange=refreshSetup;
  $('count').addEventListener('input',refreshSetup);$('availableMinutes').addEventListener('input',()=>{state.settings={...state.settings,availableMinutes:availability()};persist();refreshSetup();});
  $('confidence').addEventListener('change',()=>{if(E.setResponseMetadata(state.current,metadataInput()))persist();});$('rationale').addEventListener('input',()=>{if(E.setResponseMetadata(state.current,metadataInput()))persist();});
  $('useSuggestion').onclick=()=>{const suggestion=E.suggestPractice(bank,profile,state.history,{availableMinutes:availability()}),unit=profile.units.find(row=>row.id===suggestion.topic);$('mode').value=suggestion.mode;$('area').value=unit?unit.area:'all';updateTopics();$('topic').value=unit?unit.id:'all';$('count').value=suggestion.count;refreshSetup();$('start').focus();};
  $('start').onclick=()=>{if(state.current){notice('Ya tienes una sesión abierta. Reanúdala y termínala antes de comenzar otra.');return;}try{state.current=E.makeSession(selectedBank(),profile,{mode:$('mode').value,count:$('mode').value==='mini'?5:Number($('count').value),history:state.history},clock());state.settings={...state.settings,mode:$('mode').value,area:$('area').value,topic:$('topic').value,count:Number($('count').value),availableMinutes:availability()};persist();$('answerReview').replaceChildren();$('summaryStats').replaceChildren();showSession();$('question').focus();}catch(error){notice(error.message,'error');}};
  $('continue').onclick=()=>{if(!state.current)return;const check=E.validateSession(state.current,bank,profile);if(!check.valid){notice('La sesión ya no es compatible. Guarda un respaldo para recuperación. '+check.errors.join('; '),'error');return;}E.resume(state.current,clock());if(E.expired(state.current,clock()))return finishSession(false);persist();showSession();};
  $('previous').onclick=()=>{E.move(state.current,state.current.index-1,clock());persist();renderQuestion();$('question').focus();};$('next').onclick=()=>{E.move(state.current,state.current.index+1,clock());persist();renderQuestion();$('question').focus();};$('omit').onclick=()=>{E.answer(state.current,null,clock());persist();renderQuestion();};
  $('favorite').onclick=()=>{const id=state.current.order[state.current.index];state.favorites=state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id];persist();renderQuestion();};
  $('pause').onclick=()=>{if(state.current.paused)E.resume(state.current,clock());else E.pause(state.current,'manual',clock());persist();renderQuestion();};$('finish').onclick=()=>finishSession(true);$('newSession').onclick=()=>{$('summary').classList.add('hidden');$('setup').classList.remove('hidden');refreshSetup();};
  $('exportJson').onclick=backup;$('exportCsv').onclick=exportCsv;$('moreHistory').onclick=()=>{showAllHistory=true;refreshAnalytics();};
  $('importFile').onchange=async event=>{restore=null;$('restorePreview').classList.add('hidden');const file=event.target.files[0];if(!file)return;try{if(file.size>20*1024*1024)throw new Error('El archivo supera 20 MB. Conserva el original para una recuperación asistida.');const payload=JSON.parse(await file.text());restore={...E.prepareRestore(payload,state,bank,profile),payload};const s=restore.summary;$('restoreText').textContent=s.added+' sesiones nuevas; '+s.duplicates+' ya existentes; '+s.conflicts+' conflictos conservados para recuperación; '+s.favorites+' favoritas. Todavía no se ha cambiado ningún dato.';$('restoreWarnings').replaceChildren();for(const warning of restore.warnings)$('restoreWarnings').appendChild(element('li',warning));$('restorePreview').classList.remove('hidden');}catch(error){notice(error.message,'error');}};
  $('cancelRestore').onclick=()=>{restore=null;$('importFile').value='';$('restorePreview').classList.add('hidden');};$('applyRestore').onclick=()=>{if(!restore)return;state=E.prepareRestore(restore.payload,state,bank,profile).store;restore=null;writable=true;const saved=persist();$('restorePreview').classList.add('hidden');$('importFile').value='';$('session').classList.add('hidden');$('summary').classList.add('hidden');$('setup').classList.remove('hidden');applySettings();refreshAnalytics();if(saved)notice('Respaldo restaurado y guardado. Las sesiones repetidas no se duplicaron.','success');};
  document.addEventListener('visibilitychange',()=>{if(!state.current)return;if(document.hidden){E.pause(state.current,'hidden',clock());persist();}else if(state.current.pauseReason==='hidden'){E.resume(state.current,clock());persist();renderQuestion();}});
  window.addEventListener('pagehide',()=>{if(state.current){E.pause(state.current,'closed',clock());persist();}});
  setInterval(()=>{if(!state.current||state.current.finished)return;E.accrue(state.current,clock());if(E.expired(state.current,clock()))return finishSession(false);updateClock();if(Date.now()-lastSavedAt>10000)persist();},1000);
  load();populate();refreshAnalytics();if(writable&&state.recoveries.length)notice('Hay '+state.recoveries.length+' antecedentes o sesiones incompatibles preservados para recuperación. Puedes exportarlos en el respaldo JSON.');
})();
