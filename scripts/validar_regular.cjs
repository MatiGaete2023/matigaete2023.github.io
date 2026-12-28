const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Gate=require('../aj/eligibility.js');
const root=path.resolve(__dirname,'..'),context={};vm.createContext(context);
for(const file of ['regular/perfil-regular.v1.js','aj/approved-bank.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
const profile=context.AJ_REGULAR_PROFILE,bank=context.AJ_APPROVED_BANK,errors=[];
const check=(condition,message)=>{if(!condition)errors.push(message);};
let source=null;try{source=JSON.parse(fs.readFileSync(path.join(root,'regular/preguntas-revisadas-ia.v1.json'),'utf8'));}catch(error){errors.push('No se puede cotejar el banco con el inventario revisado: '+error.message);}
check(profile&&Array.isArray(profile.units),'Perfil regular ausente');check(Array.isArray(bank),'Banco aprobado ausente');
check(Array.isArray(source?.items),'Inventario revisado sin items');
let coveredAreas=[];
if(profile&&Array.isArray(profile.units)){
  check(profile.units.length===70,'El perfil actualmente documentado debe contener sus 70 unidades; cambiar esta expectativa requiere actualizar la fuente y versión.');
  check(profile.exam?.questionCount===90,'El perfil actualmente documentado debe indicar 90 preguntas.');
  check(profile.exam?.distribution==='training','La política de reparto debe identificarse como entrenamiento');
  const units=new Set();for(const unit of profile.units){check(!units.has(unit.id),'Unidad duplicada '+unit.id);units.add(unit.id);check(!!unit.area&&!!unit.title,'Unidad incompleta '+unit.id);}
  const sources=new Map((source?.items||[]).map(q=>[q.id,q]));check(sources.size===(source?.items||[]).length,'IDs duplicados en el inventario revisado');
  const ids=new Set(),families=new Set();for(const q of bank||[]){
    check(!ids.has(q.id),'ID repetido '+q.id);ids.add(q.id);
    const family=q.familiaId||q.familia||q.id;check(!families.has(family),'Familia repetida en el lote aprobado '+family);families.add(family);
    const gate=Gate.evaluate(q,q.review,q.calibracion,{target:'study',profile});check(gate.eligible,q.id+': '+gate.reasons.join('; '));
    if(q.review?.reviewerType==='ai-assisted')check(q.review.humanApproval!==true,'Revisión IA presentada como humana: '+q.id);
    const origin=sources.get(q.id);check(!!origin,'Ítem aprobado sin registro de origen '+q.id);if(origin)check(Gate.contentSnapshot(q)===Gate.contentSnapshot(origin),'El contenido aprobado difiere del inventario revisado '+q.id);
  }
  const areas=[...new Set(profile.units.map(u=>u.area))];check(areas.length===7,'El temario vigente debe contener siete áreas');
  coveredAreas=areas.filter(area=>(bank||[]).some(q=>profile.units.some(u=>u.area===area&&(q.temasRegulares||[]).includes(u.id))));
  check(coveredAreas.length===areas.length,'El banco aprobado no representa todas las áreas del temario');
  check(new Set((bank||[]).flatMap(q=>q.temasRegulares||[])).size===units.size,'Hay unidades del temario sin una pregunta aprobada en la entrega');
  check(families.size>=profile.exam.questionCount,'El banco no reúne '+profile.exam.questionCount+' familias aprobadas para habilitar la simulación completa');
}
const report={profile:profile?.id,version:profile?.version,units:profile?.units?.length,approved:bank?.length,coveredUnits:new Set((bank||[]).flatMap(q=>q.temasRegulares||[])).size,coveredAreas,canOfferFullExam:errors.length===0,errors};
console.log(JSON.stringify(report,null,2));if(errors.length)process.exit(1);
