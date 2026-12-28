#!/usr/bin/env node
/* Compilación editorial estricta. No convierte el perfil PF93 en un perfil regular.
 * La aprobación jurídica para práctica y la calibración interna se evalúan por separado.
 */
const fs=require('fs');
const vm=require('vm');
const path=require('path');
const Gate=require('../aj/eligibility.js');
const {runtimeFiles}=require('./capas-editoriales.cjs');
const CONTENT_VERSION='pf93-editorial-l13-v1';
function loadRuntime(){
  const context={console,URL};vm.createContext(context);
  for(const file of runtimeFiles(__dirname,{quality:true}))vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),context,{filename:file});
  vm.runInContext('globalThis.__bank=[...PF93_DRAFT_COMMON,...PF93_DRAFT_CIVIL,...PF93_DRAFT_PENAL,...PF93_DRAFT_FAMILIA,...PF93_DRAFT_LABORAL];globalThis.__bp=PF93_BLUEPRINT;globalThis.__q=PF93_EDITORIAL_QUALITY;',context);
  return{bank:context.__bank.map(q=>({...q,contentVersion:q.contentVersion||CONTENT_VERSION})),blueprint:context.__bp,quality:context.__q};
}
function evaluateQuestion(question,review,metrics,quality,options){return Gate.evaluate(question,review,metrics,{target:'production',quality,...options});}
function compile(reviewPayload,{requireAllTopics=false,target='production',profile}={}){
  if(!reviewPayload||typeof reviewPayload!=='object'||!reviewPayload.reviews||typeof reviewPayload.reviews!=='object')throw new Error('Falta un objeto de revisiones válido.');
  if(reviewPayload.format&&(reviewPayload.format!=='aj-editorial-backup'||reviewPayload.version!==1))throw new Error('Formato o versión de exportación desconocido.');
  const {bank,blueprint,quality}=loadRuntime(),reviews=reviewPayload.reviews,metrics=reviewPayload.metrics||{},accepted=[],rejected=[];
  for(const q of bank){
    const r=reviews[q.id],m=metrics[q.id],assessment=evaluateQuestion(q,r,m,quality,{target,profile});
    if(!assessment.eligible){rejected.push({id:q.id,temaPF93:q.temaPF93,reasons:assessment.reasons});continue;}
    const out={...q,estado:target==='production'?'aprobada_produccion':'aprobada_juridicamente',fuente:{...q.fuente,verificada:true,url:r.fuenteUrl||q.fuente.url,version:r.fuenteVersion||q.fuente.version,revisadaEn:r.fechaVerificacion,detalleVerificado:r.fuenteDetalle,articuloInciso:r.articuloInciso,criterioInterpretativo:r.criterioInterpretativo||null,revisor:r.revisor,reviewerType:r.reviewerType},fundamentoDistractores:r.fundamentoDistractores,calibracion:m?{responses:m.responses,accuracy:m.accuracy,avgMs:m.avgMs??null,interpretation:'umbral interno; no acredita calibración poblacional'}:null};
    out.review=Gate.bindReview(out,{...r,sourceContentSnapshot:r.contentSnapshot});accepted.push(out);
  }
  const byTopic={};for(const q of accepted)byTopic[q.temaPF93]=(byTopic[q.temaPF93]||0)+1;
  const uncovered=blueprint.filter(t=>(byTopic[t.id]||0)===0).map(t=>t.id),underQuota=blueprint.filter(t=>(byTopic[t.id]||0)<t.cupo).map(t=>({id:t.id,accepted:byTopic[t.id]||0,target:t.cupo})),errors=[];
  if(requireAllTopics&&uncovered.length)errors.push('Temas editoriales sin preguntas compiladas: '+uncovered.join(', '));
  return{generatedAt:new Date().toISOString(),target,totalSource:bank.length,accepted:accepted.length,rejected:rejected.length,uncovered,underQuota,errors,bank:accepted,rejections:rejected};
}
function serialize(result){
  const meta={generatedAt:result.generatedAt,target:result.target,totalSource:result.totalSource,accepted:result.accepted,rejected:result.rejected,uncovered:result.uncovered,underQuota:result.underQuota};
  return '/* Banco editorial PF93 compilado. La modalidad regular exige correspondencias propias. */\nconst PF93_PRODUCTION_META='+JSON.stringify(meta,null,2)+';\nconst PF93_PRODUCTION_BANK='+JSON.stringify(result.bank,null,2)+';\n';
}
module.exports={CONTENT_VERSION,loadRuntime,evaluateQuestion,compile,serialize};
if(require.main===module){
  const input=process.argv[2],output=process.argv[3]||path.join(__dirname,'banco-produccion.js');
  if(!input){console.error('Uso: node pf93/compilar_produccion.cjs revision.json [salida.js]');process.exit(2);}
  try{
    const result=compile(JSON.parse(fs.readFileSync(input,'utf8')));
    if(!result.accepted||result.errors.length){console.error(JSON.stringify({accepted:result.accepted,errors:result.errors,message:'No se sobrescribió ningún banco: no hay una compilación apta.'},null,2));process.exitCode=1;}
    else{fs.writeFileSync(output,serialize(result),'utf8');console.log(JSON.stringify({output,accepted:result.accepted,rejected:result.rejected,uncovered:result.uncovered.length},null,2));}
  }catch(error){console.error('No se compiló el banco: '+error.message);process.exitCode=2;}
}
