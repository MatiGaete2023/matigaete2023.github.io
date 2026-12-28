/* Materializa el lote regular después de una segunda revisión individual registrada.
 * Este comando comprueba evidencia; nunca crea ni renueva aprobaciones jurídicas.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const Gate = require('../aj/eligibility.js');
const root = path.resolve(__dirname, '..');
const regular = path.join(root, 'regular');
const keys = ['id','contentVersion','pregunta','opciones','respuesta','explicacion','explicacionOpciones','fuente','temasRegulares'];
const canonical = value => {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  return JSON.stringify(value);
};
const digest = item => crypto.createHash('sha256').update(canonical(Object.fromEntries(keys.map(key => [key, item[key] ?? null])))).digest('hex');
const inventory = JSON.parse(fs.readFileSync(path.join(regular, 'preguntas-revisadas-ia.v1.json'), 'utf8'));
const profile = JSON.parse(fs.readFileSync(path.join(regular, 'perfil-regular.v1.json'), 'utf8'));
const reviews = new Map();
for (const file of fs.readdirSync(regular).filter(name => /^revision-independiente.*\.json$/.test(name)).sort()) {
  const report = JSON.parse(fs.readFileSync(path.join(regular, file), 'utf8'));
  if (report.schemaVersion !== 1 || !Gate.validDate(report.checkedAt) || !report.reviewer || !['ai-assisted','human'].includes(report.reviewerType)) {
    throw new Error('Registro de revisión inválido: ' + file);
  }
  for (const record of report.items || []) {
    if (reviews.has(record.questionId)) throw new Error('Segunda revisión duplicada: ' + record.questionId);
    reviews.set(record.questionId, {report, record, file});
  }
}
const errors = [], approved = [];
for (const item of inventory.items || []) {
  const checked = reviews.get(item.id);
  if (!checked) {errors.push(item.id + ': falta segunda revisión individual'); continue;}
  const {report, record, file} = checked;
  if (!['apta_para_practica_basica','apta_para_practica_aplicada'].includes(record.result)) {errors.push(item.id + ': revisión pendiente o desfavorable'); continue;}
  if (record.contentVersion !== item.contentVersion || record.contentDigestSha256 !== digest(item)) {errors.push(item.id + ': el contenido cambió después de su segunda revisión'); continue;}
  if (item.fuente?.verificada !== true) {errors.push(item.id + ': fuente no acreditada'); continue;}
  const review = Gate.bindReview(item, {...item.review,
    independentReviewStatus:'completed', independentReviewer:report.reviewer,
    independentReviewerType:report.reviewerType, independentReviewDate:report.checkedAt,
    independentReviewRecord:file, independentContentDigestSha256:record.contentDigestSha256});
  const result = Gate.evaluate(item, review, null, {target:'study', profile});
  if (!result.eligible) errors.push(item.id + ': ' + result.reasons.join('; '));
  else approved.push({...item, review});
}
if (errors.length) {console.error(JSON.stringify({approved:approved.length, errors}, null, 2)); process.exit(1);}
const output = '/* Banco original de entrenamiento. Revisiones y fuentes en regular/. */\nglobalThis.AJ_APPROVED_BANK = ' + JSON.stringify(approved, null, 2) + ';\n';
const destination = path.join(root, 'aj/approved-bank.js');
if (process.argv.includes('--check')) {
  const context = {}; vm.createContext(context); vm.runInContext(fs.readFileSync(destination, 'utf8'), context);
  if (JSON.stringify(context.AJ_APPROVED_BANK) !== JSON.stringify(approved)) throw new Error('El banco distribuido no coincide con la compilación de las revisiones vigentes.');
} else fs.writeFileSync(destination, output);
console.log(JSON.stringify({compiled:approved.length, families:new Set(approved.map(q => q.familiaId || q.id)).size,
  coveredUnits:new Set(approved.flatMap(q => q.temasRegulares)).size, mode:process.argv.includes('--check')?'verify':'write'}, null, 2));
