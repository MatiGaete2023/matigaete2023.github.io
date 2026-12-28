const Gate=require('../aj/eligibility.js');
const profile={id:'TEST-regular',version:'1',label:'Perfil sintético de pruebas',exam:{questionCount:90,durationMinutes:null,distribution:'training'},units:Array.from({length:7},(_,i)=>({id:'TEST-U'+i,area:'area'+i,title:'Unidad sintética '+i}))};
function question(index=0){
  const q={id:'TEST-Q'+index,familia:'TEST-F'+index,contentVersion:'1',temasRegulares:['TEST-U'+index%7],pregunta:'¿Qué respuesta tiene asignada este ítem sintético de prueba?',opciones:[{id:'A',text:'Primera opción de prueba'},{id:'B',text:'Segunda opción de prueba'},{id:'C',text:'Tercera opción de prueba'},{id:'D',text:'Cuarta opción de prueba'}],respuesta:0,explicacion:'Explicación sintética. No constituye una pregunta jurídica real.',fuente:{cita:'Fixture de prueba, no fuente jurídica',url:'https://example.invalid/test',version:'test-v1',verificada:true}};
  q.review=Gate.bindReview(q,{decision:'aprobada_juridicamente',juridico:'correcto',fuente:'verificada',redaccion:'apta',distractores:'aptos',dificultad:'adecuada',revisor:'TEST exclusivamente',reviewerType:'ai-assisted',fechaVerificacion:'2026-12-28',fuenteDetalle:'Evidencia ficticia para pruebas, nunca publicada como banco',articuloInciso:'TEST-1',fundamentoDistractores:'Las opciones incorrectas son datos ficticios empleados únicamente para probar el motor.'});
  return q;
}
function bank(count=90){return Array.from({length:count},(_,i)=>question(i));}
module.exports={profile,question,bank};
