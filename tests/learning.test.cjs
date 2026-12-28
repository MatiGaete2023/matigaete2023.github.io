const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../aj/engine.js'),G=require('../aj/eligibility.js');
const {profile,question,bank}=require('./fixtures.cjs');
const DAY=86400000,copy=x=>JSON.parse(JSON.stringify(x));
function completed(q,start=1000,initial=0,final=initial,metadata){
  const session=E.makeSession([q],profile,{count:1},start);
  if(initial!==null)E.answer(session,initial,start+10,metadata);
  if(final!==initial)E.answer(session,final,start+15);
  return E.finish(session,[q],profile,start+20);
}
function changed(q){const next=copy(q);next.contentVersion='2';next.explicacion+=' Versión distinta.';next.review=G.bindReview(next,next.review);return next;}
test('diagnóstico permite extensión configurable, exige elegibilidad y rechaza una cantidad imposible',()=>{
  const rows=bank(4);rows[3].review.decision='verificar_juridicamente';
  const s=E.makeSession(rows,profile,{mode:'diagnostic',count:3},1000);
  assert.equal(s.mode,'diagnostic');assert.equal(s.order.length,3);assert.equal(E.isBlindMode(s.mode),true);
  assert.ok(!s.order.includes(rows[3].id));assert.throws(()=>E.makeSession(rows,profile,{mode:'diagnostic',count:4},1000));
  assert.throws(()=>E.makeSession(rows,profile,{mode:'diagnostic',count:0},1000));
});
test('diagnóstico prioriza preguntas sin exposición comparable y no repite familias',()=>{
  const rows=bank(3),history=rows.slice(0,2).map(q=>completed(q));
  const s=E.makeSession(rows,profile,{mode:'diagnostic',count:1,history,random:()=>0},2000);
  assert.deepEqual(s.order,[rows[2].id]);
  const variant=copy(rows[2]);variant.id='TEST-VARIANT';variant.review=G.bindReview(variant,variant.review);
  const all=E.makeSession([...rows,variant],profile,{mode:'diagnostic',count:3,history},2000);
  assert.equal(new Set(all.order.map(id=>[...rows,variant].find(q=>q.id===id).familia)).size,3);
});
test('confianza y fundamento se fijan en la primera respuesta y sobreviven a cambios y restauración',()=>{
  const q=question(),s=E.makeSession([q],profile,{count:1},1000),draft={confidence:'alta',rationale:'Regla que consideré antes de corregir.'};
  E.setResponseMetadata(s,draft);draft.rationale='Mutación externa';E.answer(s,1,1100);
  assert.equal(E.setResponseMetadata(s,{confidence:'baja',rationale:'Después de ver la solución'}),false);
  E.answer(s,0,1200,{confidence:'baja',rationale:'Otra explicación'});
  const row=E.finish(s,[q],profile,1300),a=row.answers[0];
  assert.equal(a.firstConfidence,'alta');assert.equal(a.firstRationale,'Regla que consideré antes de corregir.');
  assert.equal(a.firstMetadataAt,1100);assert.equal(a.firstCorrect,false);assert.equal(a.correct,true);
  const store=E.blankStore();store.history=[row];const restored=E.prepareRestore(E.exportBackup(store,[q],profile),E.blankStore(),[q],profile).store;
  assert.deepEqual(restored.history[0].answers[0],a);
});
test('un fundamento escrito sin elegir respuesta se conserva como borrador, sin inventar metadatos iniciales',()=>{
  const q=question(),s=E.makeSession([q],profile,{count:1},1000);
  E.setResponseMetadata(s,{confidence:'media',rationale:'Borrador aún no respondido'});
  const row=E.finish(s,[q],profile,1200),a=row.answers[0];
  assert.equal(a.firstConfidence,null);assert.equal(a.firstMetadataAt,null);assert.equal(a.responseDraft.rationale,'Borrador aún no respondido');
  assert.equal(E.learningAnalytics([row]).totals.rationales,0);assert.equal(E.validateHistory(row),true);
});
test('esquema7 anterior sin campos nuevos conserva historial y sesión',()=>{
  const q=question(),s=E.makeSession([q],profile,{count:1},1000);
  for(const key of ['responseDraft','firstConfidence','firstRationale','firstMetadataAt'])delete s.questions[q.id][key];
  assert.equal(E.validateSession(s,[q],profile).valid,true);
  E.answer(s,0,1100);const row=E.finish(s,[q],profile,1200);
  for(const key of ['responseDraft','firstConfidence','firstRationale','firstMetadataAt'])delete row.answers[0][key];
  assert.equal(E.validateHistory(row),true);assert.equal(E.learningAnalytics([row]).totals.rationales,0);
});
test('importación archiva metadatos inválidos y rechaza categorías no permitidas sin alterar los datos buenos',()=>{
  const q=question(),good=completed(q,1000,1),store=E.blankStore();store.history=[good];
  for(const mutation of [a=>a.firstConfidence='diagnostico-psicologico',a=>a.firstRationale='x'.repeat(4001),a=>a.firstMetadataAt=0,a=>a.reflection={errorType:'inteligencia',note:'',updatedAt:1200}]){
    const bad=copy(store);mutation(bad.history[0].answers[0]);const normalized=E.normalizeStore(bad,[q],profile);
    assert.equal(normalized.history.length,0);assert.equal(normalized.recoveries.length,1);
    assert.equal(E.validateHistory(good),true);
  }
  const s=E.makeSession([q],profile,{count:1},1000);s.questions[q.id].responseDraft={confidence:'alta',rationale:{}};
  assert.equal(E.validateSession(s,[q],profile).valid,false);
});
test('la reflexión posterior es declarada por el usuario y no modifica su primera respuesta',()=>{
  const q=question(),row=completed(q,1000,1,0,{confidence:'alta',rationale:'Mi regla inicial'}),before=copy(row.answers[0]);
  E.reflectAnswer(row,q.id,{errorType:'lectura',note:'Volver a distinguir el supuesto.'},2000);
  assert.deepEqual(row.answers[0].reflection,{errorType:'lectura',note:'Volver a distinguir el supuesto.',updatedAt:2000});
  for(const key of ['firstChoice','firstCorrect','firstConfidence','firstRationale','firstMetadataAt'])assert.deepEqual(row.answers[0][key],before[key]);
  assert.throws(()=>E.reflectAnswer(row,q.id,{errorType:'ansiedad',note:''},2000));
  assert.throws(()=>E.reflectAnswer(completed(q),q.id,{errorType:'norma',note:''},2000));
});
test('repaso prioriza vencidos, conserva familias únicas y excluye preguntas nunca mostradas',()=>{
  const rows=bank(3),history=[completed(rows[0],1000,1),completed(rows[1],1000,0)];
  const s=E.makeSession(rows,profile,{mode:'review',count:2,history},8*DAY);
  assert.deepEqual(s.order,[rows[0].id,rows[1].id]);assert.ok(!s.order.includes(rows[2].id));
  const before=E.reviewQueue(rows,profile,history,1000+DAY);assert.equal(before.find(r=>r.question.id===rows[0].id).due,false);
  const after=E.reviewQueue(rows,profile,history,1000+DAY+20);assert.equal(after.find(r=>r.question.id===rows[0].id).due,true);
});
test('retención usa el primer acierto del reintento y un intervalo de al menos siete días',()=>{
  const q=question(),first=completed(q,1000,0),repeat=completed(q,1000+8*DAY,1,0);
  const result=E.learningAnalytics([first,repeat]);assert.equal(result.totals.retentionEligible,1);assert.equal(result.totals.retentionCorrect,0);
  const early=completed(q,1000+7*DAY,0);assert.equal(E.learningAnalytics([first,early]).totals.retentionEligible,0);
  const exact=completed(q,1010+7*DAY,0);assert.equal(E.learningAnalytics([first,exact]).totals.retentionEligible,1);
});
test('retención no compara otra pregunta, otro contenido ni un antecedente inicialmente errado',()=>{
  const q=question(),q2=question(1),v2=changed(q),first=completed(q,1000,0);
  assert.equal(E.learningAnalytics([first,completed(q2,1000+8*DAY,0)]).totals.retentionEligible,0);
  const changedResult=E.learningAnalytics([first,completed(v2,1000+8*DAY,0)]);
  assert.equal(changedResult.totals.retentionEligible,0);assert.equal(changedResult.excludedChanged,1);
  assert.equal(E.learningAnalytics([completed(q,1000,1,0),completed(q,1000+8*DAY,0)]).totals.retentionEligible,0);
  const queue=E.reviewQueue([v2],profile,[first],1000+10*DAY);assert.equal(queue[0].pending,true);assert.equal(queue[0].due,false);
});
test('una omisión nunca mostrada no reinicia la exposición para retención',()=>{
  const q=question(),other=question(1),first=completed(q,1000,0);
  const unseen=E.makeSession([other,q],profile,{count:2,random:()=>0.9999},1000+5*DAY);
  assert.equal(unseen.order[1],q.id);const closed=E.finish(unseen,[other,q],profile,1020+5*DAY);
  assert.equal(closed.answers.find(a=>a.questionId===q.id).visits,0);
  const result=E.learningAnalytics([first,closed,completed(q,1000+8*DAY,0)]);
  assert.equal(result.totals.retentionEligible,1);assert.equal(result.totals.retentionCorrect,1);
});
test('sugerencia usa disponibilidad opcional, fallos, pendientes y vencidos sin imponer calendario',()=>{
  const rows=bank(8),initial=E.suggestPractice(rows,profile,[],{availableMinutes:6},1000);
  assert.equal(initial.mode,'diagnostic');assert.equal(initial.count,3);
  const history=[completed(rows[0],1000,1)];
  assert.equal(E.suggestPractice(rows,profile,history,{},2000).mode,'errors');
  assert.equal(E.suggestPractice(rows,profile,history,{},1000+2*DAY).mode,'review');
  const pending=E.suggestPractice(rows,profile,[completed(rows[0],1000,0)],{},2000);
  assert.equal(pending.mode,'diagnostic');assert.notEqual(pending.topic,'all');
});
test('la tabla por unidad agrega confianza, fundamentos y categorías personales sin inferirlos',()=>{
  const q=question(),row=completed(q,1000,1,1,{confidence:'alta',rationale:'Regla inicial'});
  E.reflectAnswer(row,q.id,{errorType:'norma',note:'Ver artículo'},1200);
  const result=E.learningAnalytics([row]),topic=result.topics[q.temasRegulares[0]];
  assert.equal(topic.confidence.alta,1);assert.equal(topic.rationales,1);assert.equal(topic.errorTypes.norma,1);
  assert.equal(topic.errorTypes.memoria,undefined);assert.equal(topic.retentionEligible,0);
});
test('no importa ni cuenta una primera respuesta inventada en una pregunta omitida',()=>{
 const q=question(),good=completed(q,1000,0),bad=completed(q,1000+8*DAY,null);bad.answers[0].firstCorrect=true;
 assert.equal(E.validateHistory(bad),false);const incoming=E.blankStore();incoming.history=[bad];const current=E.blankStore();current.history=[good];
 const restored=E.prepareRestore(E.exportBackup(incoming,[q],profile),current,[q],profile).store;
 assert.equal(restored.history.length,1);assert.equal(restored.recoveries.length,1);assert.equal(restored.recoveries[0].data.answers[0].firstCorrect,true);
 assert.equal(E.learningAnalytics([good,bad]).totals.retentionEligible,0);
});
test('una fecha de respuesta posterior al cierre se archiva y queda fuera de retención',()=>{
 const q=question(),good=completed(q,1000,0),bad=completed(q,2000,0);bad.answers[0].firstResponseAt=1000+8*DAY;bad.answers[0].firstMetadataAt=bad.answers[0].firstResponseAt;
 assert.equal(E.validateHistory(bad),false);assert.equal(E.learningAnalytics([good,bad]).totals.retentionEligible,0);
 const raw=E.blankStore();raw.history=[bad];const result=E.prepareRestore(E.exportBackup(raw,[q],profile),E.blankStore(),[q],profile).store;
 assert.equal(result.history.length,0);assert.equal(result.recoveries.length,1);
});
test('primera alternativa inválida no suma confianza ni permite reanudar una sesión importada',()=>{
 const q=question(),bad=completed(q,1000,0);bad.answers[0].firstChoice=99;bad.answers[0].firstConfidence='alta';
 assert.equal(E.validateHistory(bad),false);assert.equal(E.learningAnalytics([bad]).totals.confidence.alta,0);
 const session=E.makeSession([q],profile,{count:1},1000);E.answer(session,0,1100);session.questions[q.id].firstResponseAt=1200;session.questions[q.id].firstMetadataAt=1200;
 assert.equal(E.validateSession(session,[q],profile).valid,false);const raw=E.blankStore();raw.current=session;
 const restored=E.prepareRestore(E.exportBackup(raw,[q],profile),E.blankStore(),[q],profile).store;
 assert.equal(restored.current,null);assert.equal(restored.recoveries.length,1);
});
