const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const G=require('../aj/eligibility.js'),E=require('../aj/engine.js'),compiler=require('../pf93/compilar_produccion.cjs');
const {profile,question,bank}=require('./fixtures.cjs');
const copy=x=>JSON.parse(JSON.stringify(x));
test('cambiar fundamento de alternativa o artículo invalida la revisión',()=>{
  const q=question();q.explicacionOpciones=q.opciones.map((o,i)=>({opcion:o.id,correcta:i===q.respuesta,fundamento:'Fundamento de prueba '+i}));q.fuente.articuloInciso='TEST-1';q.review=G.bindReview(q,q.review);
  const explanation=copy(q);explanation.explicacionOpciones[0].fundamento='Otro fundamento';assert.equal(G.evaluate(explanation,explanation.review,null,{target:'study'}).eligible,false);
  const article=copy(q);article.fuente.articuloInciso='TEST-2';assert.equal(G.evaluate(article,article.review,null,{target:'study'}).eligible,false);
});
test('familiaId y familia representan la misma restricción de no repetir familia',()=>{
  const a=question(0),b=question(1);delete a.familia;delete b.familia;a.familiaId='shared';b.familia='shared';a.review=G.bindReview(a,a.review);b.review=G.bindReview(b,b.review);
  assert.equal(E.selectQuestions([a,b],2,profile).length,1);
});
test('primera respuesta tras navegación no cuenta como cambio',()=>{
  const rows=bank(2),s=E.makeSession(rows,profile,{count:2},0);E.move(s,1,1000);E.answer(s,0,2000);
  assert.equal(s.questions[s.order[1]].changes,0);E.answer(s,1,3000);assert.equal(s.questions[s.order[1]].changes,1);
});
test('restaurar ajustes en navegador limpio y conservar conflictos posteriores',()=>{
  const b=bank(1),source=E.blankStore();source.settings={mode:'mini',area:'all',count:5};
  const first=E.prepareRestore(E.exportBackup(source,b,profile),E.blankStore(),b,profile);assert.deepEqual(first.store.settings,source.settings);assert.equal(first.summary.settingsRestored,true);
  const existing=E.blankStore();existing.settings={mode:'practice',count:10};const conflict=E.prepareRestore(E.exportBackup(source,b,profile),existing,b,profile);
  assert.deepEqual(conflict.store.settings,existing.settings);assert.equal(conflict.warnings.length,1);assert.equal(conflict.store.recoveries.length,1);
});
test('dos bancos distintos del mismo perfil quedan ambos recuperables',()=>{
  const currentBank=bank(1),source=E.blankStore();
  const first=E.prepareRestore(E.exportBackup(source,bank(2),profile),source,currentBank,profile);
  const second=E.prepareRestore(E.exportBackup(source,bank(3),profile),first.store,currentBank,profile);
  assert.equal(second.store.recoveries.filter(r=>r.reason.startsWith('Banco')).length,2);
  const again=E.prepareRestore(E.exportBackup(source,bank(3),profile),second.store,currentBank,profile);assert.equal(again.store.recoveries.length,2);
});
test('UI editorial y compilador utilizan exactamente el mismo control',()=>{
  const {bank:rows,quality}=compiler.loadRuntime(),q=rows.find(q=>quality.analyze(q).score===0);
  const r=G.bindReview(q,{...question().review,contentVersion:q.contentVersion,decision:'aprobada_produccion',revisor:'TEST-only',fuenteUrl:'https://example.invalid/test',fuenteVersion:'TEST'}),metrics={responses:20,accuracy:.5};
  const context={console,URL,AJ_ELIGIBILITY:G,PF93_EDITORIAL_QUALITY:quality};vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../pf93/revision-workflow.js'),'utf8'),context);
  for(const change of [{},{revisor:''},{fechaVerificacion:'2026-99-99'},{dificultad:'pendiente'},{fuente:'pendiente'},{fundamentoDistractores:''},{reviewerType:''}]){
    const review={...r,...change};const ui=context.PF93_REVIEW_WORKFLOW.productionGate(review,metrics,q),built=compiler.evaluateQuestion(q,review,metrics,quality);
    assert.deepEqual(ui,built);assert.equal(ui.eligible,Object.keys(change).length===0);
  }
});
test('la vista previa editorial no se usa para calibrar preguntas',()=>{
  const context={console,AJ_ELIGIBILITY:G};vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../pf93/revision-workflow.js'),'utf8'),context);
  const m=context.PF93_REVIEW_WORKFLOW.metricsFromHistory([{mode:'review',answers:[{id:'q',correct:true,choice:0,elapsedMs:1000}]},{mode:'preview',answers:[{id:'q',correct:true,choice:0,elapsedMs:1000}]}]);assert.equal(Object.keys(m).length,0);
});
test('los ítems nunca mostrados no convierten su futura primera exposición en reintento',()=>{
  const b=bank(),s=E.makeSession(b,profile,{mode:'exam'},0),unseen=b.find(q=>q.id===s.order[1]);
  const first=E.finish(s,b,profile,1000);assert.equal(first.omitted,90);assert.equal(first.answers.filter(a=>a.visits>0).length,1);
  const next=E.makeSession([unseen],profile,{count:1},2000);E.answer(next,0,3000);const second=E.finish(next,[unseen],profile,4000),metrics=E.analytics([first,second]);
  assert.equal(metrics.totals.firstResponses,1);assert.equal(metrics.totals.repeats,0);
});
test('historial sin información de visitas no inventa primeras exposiciones',()=>{
  const b=bank(1),s=E.makeSession(b,profile,{count:1},0);E.answer(s,0,1000);const row=E.finish(s,b,profile,2000);delete row.answers[0].visits;
  const result=E.analytics([row]);assert.equal(result.totals.unknownExposures,1);assert.equal(result.totals.firstResponses,0);assert.equal(result.totals.repeats,0);
});
