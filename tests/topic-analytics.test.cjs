const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../aj/engine.js');
const answer = extra => ({questionId:'q1',family:'f1',topicIds:['U1','U2'],area:'civil',omitted:false,
  correct:true,firstChoice:1,firstCorrect:true,visits:1,...extra});
test('métricas por unidad conservan primeras respuestas y reintentos sin inflar el total', () => {
  const report = E.analytics([
    {startedAt:1,answers:[answer({})]},
    {startedAt:2,answers:[answer({questionId:'q1-variant',topicIds:['U1','U1'],firstCorrect:false})]},
    {startedAt:3,legacy:true,answers:[answer({})]},
  ]);
  assert.equal(report.totals.firstResponses,1);
  assert.equal(report.totals.repeats,1);
  assert.equal(report.topics.U1.firstResponses,1);
  assert.equal(report.topics.U1.repeats,1);
  assert.equal(report.topics.U2.firstCorrect,1);
  assert.equal(report.topics.U2.repeats,0);
});
test('la unidad no adquiere una exposición por una pregunta nunca mostrada', () => {
  const report=E.analytics([
    {startedAt:1,answers:[answer({visits:0,omitted:true,correct:null,firstChoice:null,firstCorrect:null})]},
    {startedAt:2,answers:[answer({})]},
  ]);
  assert.equal(report.topics.U1.firstResponses,1);
  assert.equal(report.topics.U1.repeats,0);
  assert.equal(report.totals.legacySessions,0);
});
test('identificadores importados no modifican prototipos de objetos', () => {
  const report=E.analytics([{startedAt:1,answers:[answer({area:'__proto__',topicIds:['__proto__','constructor','U1']})]}]);
  assert.equal(report.topics.U1.firstResponses,1);
  assert.equal(Object.prototype.firstResponses,undefined);
  assert.equal(Object.getPrototypeOf(report.areas),null);
  assert.equal(report.topics.__proto__,undefined);
});
