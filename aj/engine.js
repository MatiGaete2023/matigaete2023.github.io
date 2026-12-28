(function (root, factory) {
  'use strict';
  const eligibility = typeof module === 'object' && module.exports ? require('./eligibility.js') : root.AJ_ELIGIBILITY;
  const api = factory(eligibility);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.AJ_ENGINE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Gate) {
  'use strict';
  const SCHEMA = 7, STORAGE_KEY = 'aj-regular-v7';
  const DAY = 86400000, CONFIDENCE = ['baja','media','alta'], ERROR_TYPES = ['norma','concepto','lectura','aplicacion','memoria','tiempo','otro'];
  const MODES = ['practice','mini','exam','diagnostic','review','errors','favorites'];
  const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
  const clone = value => JSON.parse(JSON.stringify(value));
  const safeId = value => typeof value === 'string' && value.length > 0 && value.length < 200 && !['__proto__', 'prototype', 'constructor'].includes(value);
  const finite = value => Number.isFinite(value) && value >= 0;
  function identifier(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function familyOf(q) { return q.familiaId || q.familia || q.id; }
  function isBlindMode(mode) { return mode==='exam'||mode==='diagnostic'; }
  function validMetadata(value) {
    return object(value)&&(value.confidence===null||CONFIDENCE.includes(value.confidence))&&typeof value.rationale==='string'&&value.rationale.length<=4000;
  }
  function validLearningFields(value) {
    if(value.responseDraft!==undefined&&!validMetadata(value.responseDraft))return false;
    if(value.firstConfidence!==undefined&&value.firstConfidence!==null&&!CONFIDENCE.includes(value.firstConfidence))return false;
    if(value.firstRationale!==undefined&&(typeof value.firstRationale!=='string'||value.firstRationale.length>4000))return false;
    if(value.firstMetadataAt!==undefined&&value.firstMetadataAt!==null&&(!finite(value.firstMetadataAt)||value.firstMetadataAt!==value.firstResponseAt))return false;
    if(value.reflection!==undefined&&(!object(value.reflection)||!(value.reflection.errorType===null||ERROR_TYPES.includes(value.reflection.errorType))||typeof value.reflection.note!=='string'||value.reflection.note.length>4000||!finite(value.reflection.updatedAt)))return false;
    return true;
  }
  function validFirstAnswer(answer, session, current=false) {
    if(!object(answer))return false;
    if(answer.firstChoice===null)return answer.firstResponseAt===null&&answer.firstResponseMs===null&&(current||answer.firstCorrect===null)&&answer.firstConfidence==null&&!answer.firstRationale&&answer.firstMetadataAt==null;
    if(!Number.isInteger(answer.firstChoice)||answer.firstChoice<0||answer.firstChoice>3||answer.visits===0)return false;
    if(!current&&typeof answer.firstCorrect!=='boolean')return false;
    const end=current?session.lastWall:session.finishedAt;
    if(!finite(session.startedAt)||!finite(end)||!finite(answer.firstResponseAt)||answer.firstResponseAt<session.startedAt||answer.firstResponseAt>end)return false;
    if(!finite(answer.firstResponseMs)||!finite(answer.activeMs)||answer.firstResponseMs>answer.activeMs)return false;
    if(!current&&typeof answer.questionSnapshot==='string'){
      try{const q=JSON.parse(answer.questionSnapshot);if(Number.isInteger(q.respuesta)&&answer.firstCorrect!==(answer.firstChoice===q.respuesta))return false;}catch{return false;}
    }
    return true;
  }
  function setResponseMetadata(session, metadata) {
    if(!session||session.finished||session.paused)return false;
    const answer=session.questions[session.order[session.index]];
    if(answer.firstChoice!==null)return false;
    if(!validMetadata(metadata))throw new Error('Confianza o fundamento personal inválidos. El fundamento admite hasta 4000 caracteres.');
    answer.responseDraft=clone(metadata);return true;
  }
  function time(value) {
    if (typeof value === 'number') return {wall:value, mono:value};
    return value || {wall:Date.now(), mono:typeof performance !== 'undefined' ? performance.now() : Date.now()};
  }
  function blankStore() { return {schema:SCHEMA, history:[], favorites:[], current:null, settings:{}, recoveries:[], migrations:[]}; }
  function approvedBank(bank, profile) {
    const seen = new Set(), accepted = [], rejected = [];
    for (const item of Array.isArray(bank) ? bank : []) {
      if (!object(item)) {rejected.push({id:null,reasons:['registro inválido']});continue;}
      const check = Gate.evaluate(item, item.review, item.calibracion, {target:'study', profile});
      if (seen.has(item.id)) check.reasons.push('ID duplicado');
      if (!safeId(item.id)) check.reasons.push('ID inválido');
      seen.add(item.id);
      if (check.reasons.length) rejected.push({id:item.id, reasons:check.reasons});
      else accepted.push(item);
    }
    return {accepted, rejected};
  }
  function shuffle(values, random) {
    const rows = values.slice(), rng = random || Math.random;
    for (let i=rows.length-1;i>0;i--) { const j=Math.floor(rng()*(i+1)); [rows[i],rows[j]]=[rows[j],rows[i]]; }
    return rows;
  }
  function areaOf(item, profile) {
    const unit=(profile.units||[]).find(row => (item.temasRegulares||[]).includes(row.id));
    return unit ? unit.area : 'sin_asignar';
  }
  function selectQuestions(bank, count, profile, random) {
    const families = new Set(), groups = new Map(), chosen = [];
    for (const q of shuffle(bank,random)) {
      const family=familyOf(q);
      if (families.has(family)) continue;
      families.add(family);
      const area=areaOf(q,profile);
      if (!groups.has(area)) groups.set(area,[]);
      groups.get(area).push(q);
    }
    const areas=shuffle([...groups.keys()],random);
    while(chosen.length<count && areas.some(a=>groups.get(a).length)) {
      for(const area of areas) if(chosen.length<count && groups.get(area).length) chosen.push(groups.get(area).pop());
    }
    return shuffle(chosen,random);
  }
  function makeSession(bank, profile, options, clock) {
    const opts=options||{}, now=time(clock), mode=opts.mode||'practice';
    if(!MODES.includes(mode))throw new Error('Modalidad desconocida.');
    const count=mode==='exam' ? Number(profile.exam.questionCount) : opts.count===undefined?10:Number(opts.count);
    if (!Number.isInteger(count) || count<1) throw new Error('Cantidad de preguntas inválida.');
    const eligible=approvedBank(bank,profile).accepted;
    let selected;
    if(mode==='review')selected=selectReviewQuestions(eligible,count,profile,opts.history||[],now.wall);
    else if(mode==='diagnostic'){
      const pending=reviewQueue(eligible,profile,opts.history||[],now.wall).filter(row=>row.pending).map(row=>row.question);
      selected=selectQuestions(pending,count,profile,opts.random);const used=new Set(selected.map(familyOf));
      selected=shuffle([...selected,...selectQuestions(eligible.filter(q=>!used.has(familyOf(q))),count-selected.length,profile,opts.random)],opts.random);
    }else selected=selectQuestions(eligible,count,profile,opts.random);
    if(!selected.length) throw new Error('Todavía no hay preguntas revisadas para esta selección.');
    if(mode==='exam') {
      if(selected.length!==count) throw new Error('La simulación requiere '+count+' preguntas revisadas de familias distintas. Hay '+selected.length+'.');
      const missing=[...new Set((profile.units||[]).map(u=>u.area))].filter(area=>!selected.some(q=>areaOf(q,profile)===area));
      if(missing.length) throw new Error('La simulación necesita cobertura de todas las áreas. Faltan: '+missing.join(', ')+'.');
    }
    if(mode==='diagnostic'&&selected.length!==count)throw new Error('El diagnóstico solicitado requiere '+count+' familias revisadas; esta selección dispone de '+selected.length+'.');
    const session={schema:SCHEMA,id:identifier('sesion'),profileId:profile.id,profileVersion:profile.version,mode,index:0,order:[],versions:{},optionOrder:{},questions:{},startedAt:now.wall,lastWall:now.wall,lastMono:now.mono,wallMs:0,activeMs:0,paused:false,finished:false,events:[],timeLimitMs:mode==='exam'&&Number.isFinite(profile.exam.durationMinutes)&&profile.exam.durationMinutes>0?profile.exam.durationMinutes*60000:null};
    for(const q of selected) {
      session.order.push(q.id);session.versions[q.id]=Gate.contentSnapshot(q);session.optionOrder[q.id]=shuffle([0,1,2,3],opts.random);
      session.questions[q.id]={choice:null,firstChoice:null,firstResponseMs:null,firstResponseAt:null,activeMs:0,visits:0,changes:0,events:[],responseDraft:{confidence:null,rationale:''},firstConfidence:null,firstRationale:'',firstMetadataAt:null};
    }
    session.questions[session.order[0]].visits=1;
    session.events.push({type:'started',at:now.wall});
    return session;
  }
  function accrue(session, clock) {
    if(!session || session.finished) return;
    const now=time(clock);
    session.wallMs=Math.max(session.wallMs||0,Math.max(0,now.wall-session.startedAt));
    if(!session.paused) {
      const delta=Math.max(0,now.mono-session.lastMono);
      session.activeMs+=delta;
      const q=session.questions[session.order[session.index]];
      if(q) q.activeMs+=delta;
    }
    session.lastWall=now.wall;session.lastMono=now.mono;
  }
  function answer(session, choice, clock, metadata) {
    if(!session||session.finished||session.paused) return false;
    if(choice!==null && (!Number.isInteger(choice)||choice<0||choice>3)) throw new Error('Alternativa inválida.');
    const now=time(clock);accrue(session,now);const q=session.questions[session.order[session.index]];
    if(q.choice===choice) return false;
    if(choice!==null && q.firstChoice===null) {
      if(metadata!==undefined)setResponseMetadata(session,metadata);
      const draft=q.responseDraft||{confidence:null,rationale:''};
      q.firstChoice=choice;q.firstResponseMs=q.activeMs;q.firstResponseAt=now.wall;
      q.firstConfidence=draft.confidence;q.firstRationale=draft.rationale;q.firstMetadataAt=now.wall;
    }
    if(q.events.some(event=>event.type==='answered'||event.type==='omitted')) q.changes++;
    q.choice=choice;q.events.push({type:choice===null?'omitted':'answered',choice,at:now.wall,activeMs:q.activeMs});
    return true;
  }
  function move(session, index, clock) {
    if(!session||session.finished||session.paused) return false;
    if(!Number.isInteger(index)||index<0||index>=session.order.length||index===session.index) return false;
    const now=time(clock);accrue(session,now);session.index=index;
    const q=session.questions[session.order[index]];q.visits++;q.events.push({type:'visited',at:now.wall,activeMs:q.activeMs});
    return true;
  }
  function pause(session, reason, clock) {
    if(!session||session.finished||session.paused) return;
    const now=time(clock);accrue(session,now);session.paused=true;session.pauseReason=reason||'manual';session.events.push({type:'paused',reason:session.pauseReason,at:now.wall});
  }
  function resume(session, clock) {
    if(!session||session.finished) return;
    const now=time(clock);session.wallMs=Math.max(session.wallMs,Math.max(0,now.wall-session.startedAt));session.lastWall=now.wall;session.lastMono=now.mono;session.paused=false;session.pauseReason=null;session.events.push({type:'resumed',at:now.wall});
  }
  function expired(session, clock) {
    const now=time(clock);return !!session.timeLimitMs && Math.max(session.wallMs,now.wall-session.startedAt)>=session.timeLimitMs;
  }
  function finish(session, bank, profile, clock) {
    if(!session||session.finished) throw new Error('La sesión ya finalizó.');
    const now=time(clock);accrue(session,now);const byId=new Map(bank.map(q=>[q.id,q]));
    const answers=session.order.map(id=>{
      const q=byId.get(id),a=session.questions[id];
      if(!q||session.versions[id]!==Gate.contentSnapshot(q)) throw new Error('Cambió el banco de la sesión. Conserva un respaldo para recuperarla.');
      return {questionId:id,family:familyOf(q),topicIds:[...(q.temasRegulares||[])],area:areaOf(q,profile),contentVersion:q.contentVersion,questionSnapshot:session.versions[id],displayOrder:[...session.optionOrder[id]],reviewerType:q.review.reviewerType,reviewer:q.review.revisor,reviewDate:q.review.fechaVerificacion,selected:a.choice,correct:a.choice===null?null:a.choice===q.respuesta,omitted:a.choice===null,firstChoice:a.firstChoice,firstCorrect:a.firstChoice===null?null:a.firstChoice===q.respuesta,firstResponseMs:a.firstResponseMs,firstResponseAt:a.firstResponseAt,firstConfidence:a.firstConfidence??null,firstRationale:a.firstRationale||'',firstMetadataAt:a.firstMetadataAt??null,responseDraft:clone(a.responseDraft||{confidence:null,rationale:''}),activeMs:a.activeMs,visits:a.visits,revisits:Math.max(0,a.visits-1),changes:a.changes,events:clone(a.events)};
    });
    session.finished=true;session.paused=true;
    return {id:session.id,schema:SCHEMA,profileId:session.profileId,profileVersion:session.profileVersion,mode:session.mode,startedAt:session.startedAt,finishedAt:now.wall,total:answers.length,correct:answers.filter(a=>a.correct===true).length,wrong:answers.filter(a=>a.correct===false).length,omitted:answers.filter(a=>a.omitted).length,wallMs:session.wallMs,activeMs:session.activeMs,answers,events:clone(session.events)};
  }
  function validateSession(session, bank, profile) {
    const errors=[],byId=new Map(approvedBank(bank,profile).accepted.map(q=>[q.id,q]));
    if(!object(session)) return {valid:false,errors:['sesión no válida']};
    if(session.schema!==SCHEMA) errors.push('versión de sesión incompatible');
    if(session.profileId!==profile.id||session.profileVersion!==profile.version) errors.push('perfil o temario de otra versión');
    if(!safeId(session.id)) errors.push('identificador de sesión inválido');
    if(!Array.isArray(session.order)||!session.order.length||new Set(session.order).size!==session.order.length) errors.push('orden vacío o duplicado');
    if(!Number.isInteger(session.index)||session.index<0||session.index>=(session.order||[]).length) errors.push('posición fuera de rango');
    if(!MODES.includes(session.mode)) errors.push('modo desconocido');
    if(!finite(session.startedAt)||!finite(session.activeMs)||!finite(session.wallMs)||!finite(session.lastMono)) errors.push('relojes inválidos');
    if(!object(session.questions)||!object(session.versions)||!object(session.optionOrder)) errors.push('datos de preguntas incompletos');
    if(!Array.isArray(session.events)||typeof session.paused!=='boolean'||session.finished!==false) errors.push('estado de sesión inválido');
    if(!errors.length) for(const id of session.order) {
      const q=byId.get(id),a=session.questions[id],order=session.optionOrder[id];
      if(!q||session.versions[id]!==Gate.contentSnapshot(q)) {errors.push('ítem cambiado o sin aprobación: '+id);continue;}
      if(!object(a)||!finite(a.activeMs)||!Number.isInteger(a.visits)||a.visits<0||!Array.isArray(a.events)||!Number.isInteger(a.changes)||a.changes<0) errors.push('intento inválido: '+id);
      else for(const key of ['choice','firstChoice']) if(a[key]!==null&&(!Number.isInteger(a[key])||a[key]<0||a[key]>3)) errors.push('respuesta inválida: '+id);
      if(!Array.isArray(order)||order.length!==4||[...order].sort().join(',')!=='0,1,2,3') errors.push('alternativas inválidas: '+id);
      if(object(a)&&!validLearningFields(a))errors.push('metadatos personales inválidos: '+id);
      if(!validFirstAnswer(a,session,true))errors.push('primera respuesta incompatible: '+id);
    }
    return {valid:errors.length===0,errors};
  }
  function recovery(store, reason, value, id) {
    const base=id||identifier('recuperacion'), serialized=JSON.stringify(value);
    if(store.recoveries.some(row=>(row.id===base||(typeof row.id==='string'&&row.id.startsWith(base+'-')))&&JSON.stringify(row.data)===serialized))return;
    let key=base,n=2;while(store.recoveries.some(row=>row.id===key))key=base+'-'+n++;
    store.recoveries.push({id:key,reason,at:Date.now(),data:clone(value)});
  }
  function validateHistory(row) {
    if(!object(row)||!safeId(row.id)||!Array.isArray(row.answers)) return false;
    if(row.legacy) return true;
    if(row.schema!==SCHEMA||!finite(row.total)||!finite(row.correct)||!finite(row.wrong)||!finite(row.omitted)||row.correct+row.wrong+row.omitted!==row.total||row.answers.length!==row.total) return false;
    if(!finite(row.activeMs)||!finite(row.wallMs)||!finite(row.startedAt)||!finite(row.finishedAt)) return false;
    const ids=new Set();
    for(const a of row.answers) {
      if(!object(a)||!safeId(a.questionId)||ids.has(a.questionId)||!Array.isArray(a.topicIds)||a.topicIds.some(id=>!safeId(id))||!safeId(a.area)||!finite(a.activeMs)) return false;
      ids.add(a.questionId);
      if(typeof a.omitted!=='boolean'||!(a.correct===true||a.correct===false||a.correct===null)||a.omitted!==(a.selected===null)||a.omitted!==(a.correct===null)) return false;
      if(a.selected!==null&&(!Number.isInteger(a.selected)||a.selected<0||a.selected>3)) return false;
      if(!validLearningFields(a))return false;
      if(!validFirstAnswer(a,row))return false;
      if(a.reflection?.errorType!=null&&a.firstCorrect!==false&&a.correct!==false&&!a.omitted)return false;
    }
    if(row.answers.filter(a=>a.correct===true).length!==row.correct||row.answers.filter(a=>a.correct===false).length!==row.wrong||row.answers.filter(a=>a.omitted).length!==row.omitted)return false;
    return true;
  }
  function normalizeStore(raw, bank, profile) {
    if(!object(raw)||raw.schema!==SCHEMA) throw new Error('Formato de almacenamiento desconocido. Se conserva el original para recuperación.');
    if(!Array.isArray(raw.history)||!Array.isArray(raw.favorites)||!Array.isArray(raw.recoveries)||!Array.isArray(raw.migrations)) throw new Error('Respaldo incompleto. No se sobrescribieron los datos actuales.');
    const store=blankStore();store.settings=object(raw.settings)?clone(raw.settings):{};
    store.recoveries=raw.recoveries.filter(object).map(clone);store.migrations=raw.migrations.filter(x=>typeof x==='string');
    const historyIds=new Set();
    for(const row of raw.history) {
      if(!validateHistory(row)){recovery(store,'Registro de historial incompatible',row);continue;}
      if(historyIds.has(row.id)) {recovery(store,'ID de sesión repetido',row);continue;}
      historyIds.add(row.id);store.history.push(clone(row));
    }
    store.favorites=[...new Set(raw.favorites.filter(safeId))];
    if(raw.current) {
      const check=validateSession(raw.current,bank,profile);
      if(check.valid) {store.current=clone(raw.current);store.current.paused=true;store.current.pauseReason='restored';}
      else recovery(store,'Sesión incompatible: '+check.errors.join('; '),raw.current);
    }
    return store;
  }
  function migrateLegacy(raw, existing) {
    const store=existing?clone(existing):blankStore(), marker='aj-simulador-v5';
    if(store.migrations.includes(marker)) return store;
    if(!object(raw)||raw.schema!==5||!Array.isArray(raw.history)) throw new Error('El formato anterior no es un historial v5 reconocible.');
    recovery(store,'Copia íntegra del simulador anterior; sus resultados no acreditan primera exposición ni aprobación jurídica',raw,'legacy-v5-original');
    for(let i=0;i<raw.history.length;i++) {
      const old=raw.history[i];if(!object(old)) continue;
      const id='legacy-v5-'+String(old.id||i);
      if(!store.history.some(row=>row.id===id)) store.history.push({id,legacy:true,answers:[],original:clone(old)});
    }
    store.favorites=[...new Set([...store.favorites,...(Array.isArray(raw.favorites)?raw.favorites.filter(safeId):[])])];
    store.migrations.push(marker);return store;
  }
  function exportBackup(store, bank, profile) {
    return {format:'aj-regular-backup',version:1,exportedAt:new Date().toISOString(),profile:clone(profile),bank:clone(bank),store:clone(store)};
  }
  function prepareRestore(payload, current, bank, profile) {
    if(!object(payload)||payload.format!=='aj-regular-backup'||payload.version!==1) throw new Error('Formato o versión de respaldo no admitidos. No se modificaron los datos.');
    const incoming=normalizeStore(payload.store,bank,profile), merged=normalizeStore(current,bank,profile), warnings=[];
    const ids=new Map(merged.history.map(row=>[row.id,row]));let added=0,duplicates=0,conflicts=0;
    for(const row of incoming.history) {
      if(!ids.has(row.id)) {merged.history.push(row);ids.set(row.id,row);added++;}
      else if(JSON.stringify(ids.get(row.id))===JSON.stringify(row)) duplicates++;
      else {conflicts++;recovery(merged,'Conflicto de historial importado: se conserva la sesión existente',row,'conflict-'+row.id);}
    }
    merged.favorites=[...new Set([...merged.favorites,...incoming.favorites])];
    let settingsRestored=false;
    if(Object.keys(merged.settings).length===0){merged.settings=clone(incoming.settings);settingsRestored=Object.keys(incoming.settings).length>0;}
    else if(Object.keys(incoming.settings).length>0&&JSON.stringify(merged.settings)!==JSON.stringify(incoming.settings)){recovery(merged,'Ajustes importados: se conserva la configuración actual',incoming.settings,'imported-settings');warnings.push('Se conserva tu configuración actual; los ajustes del respaldo quedan recuperables.');}
    for(const row of incoming.recoveries) if(!merged.recoveries.some(r=>r.id===row.id)) merged.recoveries.push(row);
    merged.migrations=[...new Set([...merged.migrations,...incoming.migrations])];
    if(incoming.current) {
      if(!merged.current) merged.current=incoming.current;
      else if(JSON.stringify(merged.current)!==JSON.stringify(incoming.current)) {recovery(merged,'Sesión activa importada: se conserva la sesión que ya estaba abierta',incoming.current);warnings.push('La sesión abierta se conserva. La importada queda en recuperación.');}
    }
    if(payload.profile?.id!==profile.id||payload.profile?.version!==profile.version) warnings.push('El respaldo usa otro perfil. Las sesiones incompatibles quedan en recuperación.');
    if(Array.isArray(payload.bank)&&JSON.stringify(payload.bank)!==JSON.stringify(bank)) {recovery(merged,'Banco del respaldo preservado como antecedente; no sustituye automáticamente el banco revisado vigente',payload.bank,'bank-'+String(payload.profile?.id||'unknown')+'-'+String(payload.profile?.version||''));warnings.push('El banco importado se archiva; sólo se utiliza el banco vigente que supera la revisión.');}
    return {store:merged,summary:{added,duplicates,conflicts,recoveries:merged.recoveries.length,favorites:merged.favorites.length,activeSession:!!merged.current,settingsRestored},warnings};
  }
  function analytics(history) {
    const first=new Set(),areas=Object.create(null),topics=Object.create(null),totals={sessions:0,responses:0,correct:0,firstResponses:0,firstCorrect:0,repeats:0,legacySessions:0,unknownExposures:0};
    const emptyRow=()=>({responses:0,correct:0,firstResponses:0,firstCorrect:0,repeats:0,unknownExposures:0});
    for(const session of [...history].sort((a,b)=>(a.startedAt||0)-(b.startedAt||0))) {
      if(session.legacy) {totals.legacySessions++;continue;}
      totals.sessions++;
      for(const a of session.answers) {
        const area=areas[a.area]||(areas[a.area]=emptyRow());
        const topicRows=[...new Set((Array.isArray(a.topicIds)?a.topicIds:[]).filter(safeId))].map(id=>topics[id]||(topics[id]=emptyRow()));
        const rows=[area,...topicRows];
        if(!a.omitted){totals.responses++;rows.forEach(row=>row.responses++);if(a.correct){totals.correct++;rows.forEach(row=>row.correct++);}}
        if(!Number.isInteger(a.visits)||a.visits<0){totals.unknownExposures++;rows.forEach(row=>row.unknownExposures++);continue;}
        if(a.visits===0)continue;
        const family=a.family||a.questionId;
        if(first.has(family)) {totals.repeats++;rows.forEach(row=>row.repeats++);}
        else {first.add(family);if(a.firstChoice!==null&&typeof a.firstCorrect==='boolean'){totals.firstResponses++;rows.forEach(row=>row.firstResponses++);if(a.firstCorrect){totals.firstCorrect++;rows.forEach(row=>row.firstCorrect++);}}}
      }
    }
    return {totals,areas,topics};
  }
  function reflectAnswer(summary, questionId, reflection, clock) {
    if(!summary||summary.legacy)return false;
    const answer=summary.answers.find(row=>row.questionId===questionId);
    if(!answer)throw new Error('No se encontró la respuesta para registrar la reflexión.');
    const value={errorType:reflection.errorType??null,note:reflection.note??'',updatedAt:time(clock).wall};
    if(!validLearningFields({reflection:value}))throw new Error('Tipo de error o reflexión personal inválidos.');
    if(value.errorType!==null&&answer.firstCorrect!==false&&answer.correct!==false&&!answer.omitted)throw new Error('La categoría de error se registra para un fallo u omisión.');
    answer.reflection=value;return true;
  }
  function exposures(history) {
    return (Array.isArray(history)?history:[]).filter(s=>!s.legacy&&Array.isArray(s.answers))
      .slice().sort((a,b)=>(a.finishedAt||a.startedAt||0)-(b.finishedAt||b.startedAt||0))
      .flatMap(session=>session.answers.filter(a=>Number.isInteger(a.visits)&&a.visits>0&&validLearningFields(a)&&validFirstAnswer(a,session)).map(answer=>({session,answer})));
  }
  function reviewQueue(bank, profile, history, now=Date.now()) {
    const latest=new Map();for(const {session,answer} of exposures(history))latest.set(answer.questionId,{session,answer});
    return approvedBank(bank,profile).accepted.map(question=>{
      const previous=latest.get(question.id),same=!!previous&&previous.answer.contentVersion===question.contentVersion&&previous.answer.questionSnapshot===Gate.contentSnapshot(question);
      const last=same?previous:null,issue=!!last&&(last.answer.firstCorrect!==true||last.answer.omitted||last.answer.correct===false);
      const dueAt=last&&finite(last.session.finishedAt)?last.session.finishedAt+(issue?DAY:7*DAY):null;
      return {question,last:!!last,issue,pending:!last,changed:!!previous&&!same,dueAt,due:dueAt!==null&&dueAt<=now};
    }).sort((a,b)=>{
      const rank=x=>x.due?0:x.pending?1:x.issue?2:3;
      return rank(a)-rank(b)||(a.dueAt??Infinity)-(b.dueAt??Infinity)||a.question.id.localeCompare(b.question.id);
    });
  }
  function selectReviewQuestions(bank,count,profile,history,now) {
    const families=new Set(),selected=[];
    for(const row of reviewQueue(bank,profile,history,now).filter(row=>row.last)){
      if(families.has(familyOf(row.question)))continue;
      families.add(familyOf(row.question));selected.push(row.question);if(selected.length>=count)break;
    }
    return selected;
  }
  function suggestPractice(bank,profile,history,options,now=Date.now()) {
    const queue=reviewQueue(bank,profile,history,now),minutes=Number(options?.availableMinutes);
    const desired=Number.isFinite(minutes)&&minutes>0?Math.max(1,Math.min(20,Math.floor(minutes/2))):5;
    const count=rows=>Math.min(desired,new Set(rows.map(row=>familyOf(row.question))).size);
    if(!queue.length)return {mode:'diagnostic',count:0,topic:'all',reason:'No hay preguntas elegibles para proponer una sesión.'};
    const seen=queue.filter(row=>row.last),due=queue.filter(row=>row.due),errors=queue.filter(row=>row.issue),pending=queue.filter(row=>row.pending);
    if(!seen.length)return {mode:'diagnostic',count:count(queue),topic:'all',reason:'Empieza con un diagnóstico breve para registrar una primera respuesta sin corrección anticipada.'};
    if(due.length)return {mode:'review',count:count(due),topic:'all',reason:due.length+' preguntas han llegado a su fecha interna de repaso.'};
    if(errors.length)return {mode:'errors',count:count(errors),topic:'all',reason:errors.length+' preguntas conservan un fallo inicial u omisión en su última exposición comparable.'};
    if(pending.length){const topic=pending[0].question.temasRegulares[0],rows=pending.filter(row=>row.question.temasRegulares.includes(topic));return {mode:'diagnostic',count:count(rows),topic,reason:'Hay preguntas o versiones nuevas sin exposición registrada en esta unidad.'};}
    const dates=seen.map(row=>row.dueAt).filter(finite);
    return {mode:'review',count:count(seen),topic:'all',reason:'No hay repasos vencidos. '+(dates.length?'Puedes practicar ahora o volver desde '+new Date(Math.min(...dates)).toLocaleDateString('es-CL')+'.':'Puedes practicar ahora; faltan fechas comparables para proponer un vencimiento.')};
  }
  function learningAnalytics(history) {
    const empty=()=>({confidence:{baja:0,media:0,alta:0},rationales:0,errorTypes:{},retentionCorrect:0,retentionEligible:0});
    const totals=empty(),topics=Object.create(null),previous=new Map();let excludedChanged=0;
    for(const {session,answer:a} of exposures(history)){
      const rows=[totals,...[...new Set((a.topicIds||[]).filter(safeId))].map(id=>topics[id]||(topics[id]=empty()))];
      if(a.firstChoice!==null&&CONFIDENCE.includes(a.firstConfidence))rows.forEach(row=>row.confidence[a.firstConfidence]++);
      if(typeof a.firstRationale==='string'&&a.firstRationale.trim())rows.forEach(row=>row.rationales++);
      if(ERROR_TYPES.includes(a.reflection?.errorType))rows.forEach(row=>row.errorTypes[a.reflection.errorType]=(row.errorTypes[a.reflection.errorType]||0)+1);
      const prior=previous.get(a.questionId),responseAt=finite(a.firstResponseAt)?a.firstResponseAt:session.startedAt;
      if(prior){
        const same=typeof a.questionSnapshot==='string'&&a.questionSnapshot===prior.answer.questionSnapshot&&a.contentVersion===prior.answer.contentVersion;
        if(!same)excludedChanged++;
        if(same&&prior.answer.firstCorrect===true&&typeof a.firstCorrect==='boolean'&&finite(prior.session.finishedAt)&&finite(responseAt)&&responseAt-prior.session.finishedAt>=7*DAY)rows.forEach(row=>{row.retentionEligible++;if(a.firstCorrect)row.retentionCorrect++;});
      }
      previous.set(a.questionId,{session,answer:a});
    }
    return {totals,topics,excludedChanged};
  }
  function csvCell(value) {
    let text=String(value??'');
    if(/^[\s]*[=+@-]/.test(text)||/^[\t\r\n]/.test(text)) text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  }
  return Object.freeze({SCHEMA,STORAGE_KEY,CONFIDENCE,ERROR_TYPES,blankStore,approvedBank,areaOf,familyOf,isBlindMode,setResponseMetadata,selectQuestions,selectReviewQuestions,reviewQueue,suggestPractice,learningAnalytics,reflectAnswer,makeSession,accrue,answer,move,pause,resume,expired,finish,validateSession,validateHistory,normalizeStore,migrateLegacy,exportBackup,prepareRestore,analytics,csvCell});
});
