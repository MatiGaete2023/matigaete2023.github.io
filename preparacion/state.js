/* Estado local de preparación AJ. Sin servicios ni dependencias externas. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.AJPreparationState = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const KEY = 'aj_preparacion_v1';
  const STATUSES = ['unseen', 'studying', 'practiced', 'review'];
  const MODES = ['diagnostic', 'practice', 'review'];
  const CASE_CRITERIA = ['problema', 'solucion', 'hechos', 'desarrollo'];
  const INTERVIEW_CRITERIA = ['trayectoria', 'motivacion', 'argumentacion', 'idoneidad'];
  const clone = value => JSON.parse(JSON.stringify(value));
  const now = () => new Date().toISOString();
  const uid = () => 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
  const str = (v, max = 24000) => typeof v === 'string' && v.length <= max;
  const iso = v => str(v, 40) && Number.isFinite(Date.parse(v));
  function fail(message) { throw new Error(message); }
  function newState(profile) {
    const t = now();
    return {schemaVersion: 1, profileId: profile.id, profileVersion: profile.version,
      settings: {weeklyMinutes: null, paused: false}, units: {}, caseAttempts: [], interviewAttempts: [], experiences: [],
      drafts: {case: {}, interview: {}, experience: null}, createdAt: t, updatedAt: t};
  }
  function protectTree(value, depth = 0) {
    if (depth > 12) fail('El respaldo tiene una estructura demasiado profunda.');
    if (typeof value === 'string' && value.length > 100000) fail('Un texto del respaldo supera el límite permitido.');
    if (Array.isArray(value)) {
      if (value.length > 20000) fail('El respaldo supera el límite de registros.');
      value.forEach(x => protectTree(x, depth + 1));
    } else if (isObject(value)) {
      const keys = Object.keys(value);
      if (keys.length > 20000) fail('El respaldo supera el límite de campos.');
      keys.forEach(k => {
        if (['__proto__', 'prototype', 'constructor'].includes(k)) fail('El respaldo contiene una clave no permitida.');
        protectTree(value[k], depth + 1);
      });
    }
  }
  function evaluationValid(e, ids, values) {
    return isObject(e) && Object.keys(e).every(k => ids.includes(k)) && ids.every(id => {
      const v = e[id];
      return isObject(v) && (v.score === null || values.includes(v.score)) && str(v.note);
    });
  }
  function validCaseDraft(x) {
    return isObject(x) && Array.isArray(x.answers) && x.answers.length === 3 && x.answers.every(v => str(v)) &&
      evaluationValid(x.evaluations, CASE_CRITERIA, [1, 3, 5]) && str(x.improvement) && MODES.includes(x.mode);
  }
  function validInterviewDraft(x) {
    return isObject(x) && str(x.answer) && evaluationValid(x.evaluations, INTERVIEW_CRITERIA, [1,2,3,4,5,6,7]) &&
      str(x.improvement) && str(x.experienceId, 120) && MODES.includes(x.mode);
  }
  function validExperience(x) {
    return isObject(x) && ['title', 'situation', 'action', 'basis', 'outcome', 'learning'].every(k => str(x[k]));
  }
  function validate(state) {
    protectTree(state);
    if (!isObject(state) || state.schemaVersion !== 1) fail('Versión de respaldo no compatible. Se requiere schemaVersion 1.');
    if (state.profileId !== 'AJ-REGULAR' || !str(state.profileVersion, 120)) fail('El respaldo no corresponde al perfil regular AJ.');
    if (!iso(state.createdAt) || !iso(state.updatedAt)) fail('Las fechas del respaldo no son válidas.');
    const s = state.settings;
    if (!isObject(s) || typeof s.paused !== 'boolean' || !(s.weeklyMinutes === null || (Number.isInteger(s.weeklyMinutes) && s.weeklyMinutes >= 0 && s.weeklyMinutes <= 10080))) fail('La configuración del respaldo no es válida.');
    if (!isObject(state.units)) fail('Falta el registro de unidades.');
    Object.entries(state.units).forEach(([id, v]) => {
      if (!/^REG-[A-Z]{3}-\d{2}$/.test(id) || !isObject(v) || !STATUSES.includes(v.status) || !Number.isInteger(v.confidence) || v.confidence < 0 || v.confidence > 3 || !str(v.note) || !str(v.evidence) || !iso(v.updatedAt)) fail('Hay un registro de unidad no válido: ' + id);
    });
    ['caseAttempts', 'interviewAttempts', 'experiences'].forEach(k => { if (!Array.isArray(state[k])) fail('Falta la colección ' + k); });
    const allIds = new Set();
    function record(x) {
      if (!isObject(x) || !str(x.id, 120) || !x.id || !iso(x.createdAt)) fail('Hay un registro sin identificador o fecha válida.');
      if (allIds.has(x.id)) fail('El respaldo contiene identificadores duplicados.');
      allIds.add(x.id);
    }
    state.caseAttempts.forEach(x => {
      record(x);
      if (!validCaseDraft(x) || !str(x.caseId,120) || !str(x.caseVersion,120) || !str(x.title,1000) || !str(x.facts) || !str(x.rubricId,120) || !Array.isArray(x.questions) || x.questions.length !== 3 || !x.questions.every(q=>str(q)) || !Array.isArray(x.unitIds) || !x.unitIds.every(v=>str(v,120))) fail('Hay un intento de caso no válido.');
    });
    state.interviewAttempts.forEach(x => {
      record(x);
      if (!validInterviewDraft(x) || !str(x.promptId,120) || !str(x.promptText) || !str(x.rubricId,120)) fail('Hay un intento de entrevista no válido.');
    });
    state.experiences.forEach(x => { record(x); if (!validExperience(x) || !iso(x.updatedAt)) fail('Hay una experiencia no válida.'); });
    if (!isObject(state.drafts) || !isObject(state.drafts.case) || !isObject(state.drafts.interview)) fail('Faltan borradores.');
    Object.entries(state.drafts.case).forEach(([k,v])=>{if (!str(k,120) || !validCaseDraft(v)) fail('Hay un borrador de caso no válido.');});
    Object.entries(state.drafts.interview).forEach(([k,v])=>{if (!str(k,120) || !validInterviewDraft(v)) fail('Hay un borrador de entrevista no válido.');});
    if (state.drafts.experience !== null && !validExperience(state.drafts.experience)) fail('El borrador de experiencia no es válido.');
    return state;
  }
  function load(storage, profile) {
    try {
      const raw = storage.getItem(KEY);
      if (!raw) return {state: newState(profile), error: null};
      return {state: validate(JSON.parse(raw)), error: null};
    } catch (error) {
      return {state: newState(profile), error: 'No se pudo leer el avance guardado. El original se conserva; exporta o revisa antes de reemplazarlo. ' + error.message, blocked: true};
    }
  }
  function save(storage, state) {
    try { validate(state); storage.setItem(KEY, JSON.stringify(state)); return {ok:true}; }
    catch (error) { return {ok:false, error:'No se pudo guardar en este navegador. Descarga un respaldo antes de cerrar. ' + error.message}; }
  }
  function emptyEvaluation(ids) { return Object.fromEntries(ids.map(id => [id, {score: null, note: ''}])); }
  function caseDraft() { return {answers:['','',''], evaluations:emptyEvaluation(CASE_CRITERIA), improvement:'', mode:'practice'}; }
  function interviewDraft() { return {answer:'', evaluations:emptyEvaluation(INTERVIEW_CRITERIA), improvement:'', experienceId:'', mode:'practice'}; }
  function experienceDraft() { return {title:'',situation:'',action:'',basis:'',outcome:'',learning:''}; }
  function scoreSummary(evaluations, ids, method) {
    const scores = ids.map(id => evaluations[id] && evaluations[id].score);
    if (scores.some(v => typeof v !== 'number')) return null;
    const sum = scores.reduce((a,b)=>a+b,0);
    return method === 'mean' ? sum / ids.length : sum;
  }
  function recordCase(state, item, draft, rubric) {
    if (!validCaseDraft(draft) || draft.answers.some(a => !a.trim())) fail('Responde las tres preguntas antes de guardar un intento.');
    const next = clone(state);
    next.caseAttempts.push({...clone(draft), id:uid(), caseId:item.id, caseVersion:item.version, title:item.title,
      facts:item.facts, questions:clone(item.questions), unitIds:clone(item.unitIds), rubricId:rubric.id, sourceVersion:state.profileVersion, createdAt:now()});
    next.drafts.case[item.id] = clone(draft);
    next.updatedAt = now(); return validate(next);
  }
  function recordInterview(state, prompt, draft, rubric) {
    if (!validInterviewDraft(draft) || !draft.answer.trim()) fail('Escribe una respuesta antes de guardar un intento.');
    const next = clone(state);
    next.interviewAttempts.push({...clone(draft),id:uid(),promptId:prompt.id,promptText:prompt.text,rubricId:rubric.id,createdAt:now()});
    next.drafts.interview[prompt.id]=clone(draft); next.updatedAt=now(); return validate(next);
  }
  function recordExperience(state, draft) {
    if (!validExperience(draft) || !draft.title.trim() || !draft.situation.trim() || !draft.action.trim()) fail('Completa un título, una situación real y tu actuación.');
    const next = clone(state), t=now();
    next.experiences.push({...clone(draft),id:uid(),createdAt:t,updatedAt:t});
    next.drafts.experience = null; next.updatedAt=t; return validate(next);
  }
  function exportState(state) { validate(state); return JSON.stringify({format:'AJ-preparacion',exportedAt:now(),state},null,2); }
  function parseImport(raw) {
    if (typeof raw !== 'string' || raw.length > 10000000) fail('El archivo debe ser JSON y no superar 10 MB de texto.');
    let object; try { object=JSON.parse(raw); } catch (_) { fail('El archivo no contiene JSON válido.'); }
    if (!isObject(object) || object.format !== 'AJ-preparacion') fail('El archivo no es un respaldo de preparación AJ.');
    return clone(validate(object.state));
  }
  function mergeStates(current, incoming) {
    validate(current); validate(incoming);
    const next = clone(current); let conflicts=0, added=0;
    const all=()=>[...next.caseAttempts,...next.interviewAttempts,...next.experiences];
    const ids=new Set(all().map(x=>x.id));
    const payload=item=>{const x=clone(item);delete x.id;delete x.importedOriginalId;return JSON.stringify(x);};
    const experienceIdMap = {};
    ['experiences','caseAttempts','interviewAttempts'].forEach(key=>{
      incoming[key].forEach(item=>{
        const copy=clone(item);
        if (key==='interviewAttempts' && experienceIdMap[copy.experienceId]) copy.experienceId=experienceIdMap[copy.experienceId];
        const same=next[key].find(x=>(x.id===copy.id||x.importedOriginalId===copy.id||x.id===copy.importedOriginalId)&&payload(x)===payload(copy));
        if(same){if(key==='experiences')experienceIdMap[copy.id]=same.id;return;}
        if(ids.has(copy.id)){
          const old=copy.id;copy.id=uid();copy.importedOriginalId=old;
          if(key==='experiences')experienceIdMap[old]=copy.id;
          conflicts++;
        }
        ids.add(copy.id);next[key].push(copy);added++;
      });
    });
    const unitPayload=v=>JSON.stringify({status:v.status,confidence:v.confidence,note:v.note,evidence:v.evidence,updatedAt:v.updatedAt});
    Object.entries(incoming.units).forEach(([id,v])=>{
      if(!next.units[id]){next.units[id]=clone(v);return;}
      const old=next.units[id];
      if(unitPayload(old)===unitPayload(v))return;
      const previous=old.mergeSources||[unitPayload(old)], received=v.mergeSources||[unitPayload(v)];
      if(received.every(x=>previous.includes(x)))return;
      const newest=Date.parse(v.updatedAt)>Date.parse(old.updatedAt)?v:old, older=newest===v?old:v;
      next.units[id]={...clone(newest),
        note:[newest.note,older.note&&'[Nota conservada al importar]\n'+older.note].filter(Boolean).join('\n\n'),
        evidence:[newest.evidence,older.evidence&&'[Evidencia conservada al importar]\n'+older.evidence].filter(Boolean).join('\n\n'),
        mergeSources:Array.from(new Set([...previous,...received]))};
      conflicts++;
    });
    ['case','interview'].forEach(kind=>Object.entries(incoming.drafts[kind]).forEach(([id,v])=>{
      const value=JSON.stringify(v);
      const existing=Object.entries(next.drafts[kind]).some(([key,d])=>(key===id||key.startsWith(id+'-importado-'))&&JSON.stringify(d)===value);
      if(existing)return;
      if(!next.drafts[kind][id])next.drafts[kind][id]=clone(v);
      else{next.drafts[kind][id+'-importado-'+uid()]=clone(v);conflicts++;}
    }));
    if(!next.drafts.experience)next.drafts.experience=clone(incoming.drafts.experience);
    else if(incoming.drafts.experience&&JSON.stringify(next.drafts.experience)!==JSON.stringify(incoming.drafts.experience)){
      const d=incoming.drafts.experience, exists=next.experiences.some(x=>x.importedDraft&&['title','situation','action','basis','outcome','learning'].every(k=>x[k]===(k==='title'?(d[k]||'Borrador importado'):d[k])));
      if(!exists){const t=now();next.experiences.push({...clone(d),title:d.title||'Borrador importado',id:uid(),createdAt:t,updatedAt:t,importedDraft:true});conflicts++;}
    }
    next.updatedAt=now();validate(next);return {state:next,added,conflicts};
  }
  function summary(state, profile) {
    const known=new Set(profile.units.map(u=>u.id));
    return {cases:state.caseAttempts.length, interviews:state.interviewAttempts.length, experiences:state.experiences.length,
      practiced:profile.units.filter(u=>state.units[u.id]?.status==='practiced').length,
      review:profile.units.filter(u=>state.units[u.id]?.status==='review').length,
      pending:profile.units.filter(u=>!state.units[u.id] || state.units[u.id].status==='unseen').length,
      legacyUnitIds:Object.keys(state.units).filter(id=>!known.has(id))};
  }
  return {KEY,STATUSES,MODES,CASE_CRITERIA,INTERVIEW_CRITERIA,clone,now,uid,newState,validate,load,save,caseDraft,interviewDraft,experienceDraft,scoreSummary,recordCase,recordInterview,recordExperience,exportState,parseImport,mergeStates,summary};
});
