const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../aj/engine.js'),G=require('../aj/eligibility.js'),R=require('../aj/review-storage.js');
const {profile,question,bank}=require('./fixtures.cjs');
const copy=x=>JSON.parse(JSON.stringify(x));
test('el estudiante excluye borradores y revisiones sin vínculo de versión',()=>{
  const q=question();assert.equal(E.approvedBank([q],profile).accepted.length,1);
  assert.equal(E.approvedBank([{...q,review:{...q.review,decision:'revision_humana'}}],profile).accepted.length,0);
  assert.equal(E.approvedBank([{...q,pregunta:q.pregunta+' modificada'}],profile).accepted.length,0);
  assert.equal(E.approvedBank([null],profile).rejected.length,1);
});
test('el gate exige evidencia, tipo de revisión y fecha de calendario real',()=>{
  const q=question();for(const field of ['revisor','reviewerType','fechaVerificacion','fuenteDetalle','articuloInciso','fundamentoDistractores'])assert.equal(G.evaluate(q,{...q.review,[field]:''},null,{target:'study',profile}).eligible,false,field);
  assert.equal(G.evaluate(q,{...q.review,fechaVerificacion:'2026-02-30'},null,{target:'study'}).eligible,false);
  assert.equal(G.evaluate(q,{...q.review,reviewerType:'ai-assisted'},null,{target:'study'}).eligible,true);
  assert.equal(G.evaluate(q,{...q.review,dificultad:'pendiente'},null,{target:'study'}).eligible,false);
});
test('práctica jurídicamente revisada no se presenta como producción calibrada',()=>{
  const q=question();assert.equal(G.evaluate(q,q.review,null,{target:'study'}).eligible,true);
  assert.equal(G.evaluate(q,{...q.review,decision:'aprobada_produccion'},{responses:19,accuracy:.5},{target:'production'}).eligible,false);
  assert.equal(G.evaluate(q,{...q.review,decision:'aprobada_produccion'},{responses:20,accuracy:.5},{target:'production'}).eligible,true);
});
test('simulación de 90 requiere familias distintas y cobertura de todas las áreas',()=>{
  assert.throws(()=>E.makeSession(bank(28),profile,{mode:'exam'},0),/90/);
  const onlyArea=bank().map(q=>{q.temasRegulares=['TEST-U0'];q.review=G.bindReview(q,q.review);return q;});
  assert.throws(()=>E.makeSession(onlyArea,profile,{mode:'exam'},0),/áreas/);
  const s=E.makeSession(bank(),profile,{mode:'exam'},0);assert.equal(s.order.length,90);
});
test('los órdenes de alternativas se conservan al guardar y reanudar',()=>{
  const b=bank(3),s=E.makeSession(b,profile,{count:3,random:()=>.1},0),store=E.blankStore();store.current=s;
  const restored=E.normalizeStore(JSON.parse(JSON.stringify(store)),b,profile);
  assert.deepEqual(restored.current.optionOrder,s.optionOrder);assert.equal(restored.current.paused,true);
});
test('cerrar 90 sin responder cuenta 90 omisiones',()=>{
  const b=bank(),s=E.makeSession(b,profile,{mode:'exam'},0),result=E.finish(s,b,profile,30000);
  assert.equal(result.omitted,90);assert.equal(result.correct+result.wrong+result.omitted,result.total);
});
test('duración por pregunta y primera respuesta se mantienen con cambios y revisitas',()=>{
  const b=bank(2),s=E.makeSession(b,profile,{count:2},0),first=s.order[0];
  E.answer(s,1,5000);E.move(s,1,20000);E.answer(s,null,30000);E.move(s,0,30000);E.answer(s,0,35000);
  const result=E.finish(s,b,profile,40000),a=result.answers.find(x=>x.questionId===first),other=result.answers.find(x=>x.questionId!==first);
  assert.equal(a.firstChoice,1);assert.equal(a.firstCorrect,false);assert.equal(a.selected,0);assert.equal(a.correct,true);assert.equal(a.revisits,1);assert.equal(a.firstResponseMs,5000);assert.equal(a.activeMs,30000);assert.equal(other.activeMs,10000);assert.equal(other.omitted,true);assert.equal(result.activeMs,40000);
});
test('pausar y reabrir reinicia el ancla monotónica sin sumar tiempo inactivo',()=>{
  const b=bank(1),s=E.makeSession(b,profile,{count:1},{wall:1000,mono:500});
  E.pause(s,'closed',{wall:11000,mono:10500});E.resume(s,{wall:61000,mono:10});
  const result=E.finish(s,b,profile,{wall:66000,mono:5010});assert.equal(result.wallMs,65000);assert.equal(result.activeMs,15000);
});
test('sesión incompatible se archiva sin perder historial ni reanudarse',()=>{
  const b=bank(1),state=E.blankStore();state.current=E.makeSession(b,profile,{count:1},0);state.current.profileVersion='obsolete';
  const parsed=E.normalizeStore(state,b,profile);assert.equal(parsed.current,null);assert.equal(parsed.recoveries.length,1);assert.equal(parsed.recoveries[0].data.profileVersion,'obsolete');
});
test('migración v5 idempotente conserva copia íntegra y métricas separadas',()=>{
  const old={schema:5,history:[{id:'old-1',answers:[{questionId:'x',correcta:true}]}],favorites:['x'],current:{bankHash:'old'}};
  const first=E.migrateLegacy(old),second=E.migrateLegacy(old,first);assert.deepEqual(second,first);assert.deepEqual(first.recoveries[0].data,old);assert.equal(E.analytics(first.history).totals.firstResponses,0);
});
test('vista previa y restauración no duplican intentos ni cambian el estado antes de aplicar',()=>{
  const b=bank(2),state=E.blankStore(),s=E.makeSession(b,profile,{count:2},0);state.history.push(E.finish(s,b,profile,3000));state.favorites=[b[0].id];
  const backup=E.exportBackup(state,b,profile),current=E.blankStore(),before=copy(current),preview=E.prepareRestore(backup,current,b,profile);
  assert.deepEqual(current,before);assert.equal(preview.summary.added,1);assert.equal(preview.store.history.length,1);
  const again=E.prepareRestore(backup,preview.store,b,profile);assert.equal(again.store.history.length,1);assert.equal(again.summary.duplicates,1);
  assert.throws(()=>E.prepareRestore({...backup,version:2},current,b,profile),/no admitidos/);
});
test('restauración mantiene ambos antecedentes ante conflicto de sesión',()=>{
  const b=bank(1),base=E.blankStore(),s=E.makeSession(b,profile,{count:1},0);base.history.push(E.finish(s,b,profile,1000));const alternate=copy(base);alternate.history[0].wallMs=2000;
  const result=E.prepareRestore(E.exportBackup(alternate,b,profile),base,b,profile);assert.equal(result.summary.conflicts,1);assert.equal(result.store.history[0].wallMs,1000);assert.equal(result.store.recoveries.length,1);
});
test('analítica distingue primera respuesta de respuesta final y repeticiones',()=>{
  const b=bank(1),s=E.makeSession(b,profile,{count:1},0);E.answer(s,1,1000);E.answer(s,0,2000);const first=E.finish(s,b,profile,3000);
  const s2=E.makeSession(b,profile,{count:1},4000);E.answer(s2,0,5000);const second=E.finish(s2,b,profile,6000),a=E.analytics([first,second]);
  assert.equal(a.totals.firstResponses,1);assert.equal(a.totals.firstCorrect,0);assert.equal(a.totals.correct,2);assert.equal(a.totals.repeats,1);
});
test('migración editorial v1 termina, no recurre y no duplica',()=>{
  const ids=new Set(['old']),old={reviews:{old:{note:'Revisión anterior',decision:'corregir'}},history:[{answers:[]}]},normalizer=x=>x;
  const first=R.migrate(old,R.blank(),1,normalizer,ids),second=R.migrate(old,first,1,normalizer,ids);
  assert.deepEqual(first,second);assert.equal(first.reviews.old.decision,'corregir_editorial');assert.equal(first.history.length,1);assert.deepEqual(first.recoveries[0].data,old);
});
test('revisiones v2 aprobadas exigen renovar evidencia sin borrar el estado anterior',()=>{
  const old={schema:2,reviews:{q:{decision:'aprobada_produccion',revisor:'Anterior'}},history:[]},m=R.migrate(old,R.blank(),2,x=>x,new Set(['q']));
  assert.equal(m.reviews.q.decision,'verificar_juridicamente');assert.equal(m.reviews.q.previousDecision,'aprobada_produccion');assert.equal(m.reviews.q.revisor,'Anterior');
});
test('restauración editorial conserva historial y conflictos tras vista previa',()=>{
  const ids=new Set(['q']),state=R.blank();state.reviews.q={nota:'actual'};state.history=[{id:'s',answers:[]}];const other=copy(state);other.reviews.q={nota:'importada'};
  const result=R.prepare(R.backup(other,{},'test'),state,x=>x,ids);assert.equal(result.summary.conflicts,1);assert.equal(result.store.reviews.q.nota,'actual');assert.equal(result.store.history.length,1);assert.equal(result.store.recoveries.length,1);
});
test('CSV para Excel neutraliza fórmulas y conserva separadores y comillas',()=>{
  assert.equal(E.csvCell('=1+1'),'"\'=1+1"');assert.equal(E.csvCell('a;"b"'),'"a;""b"""');
});
