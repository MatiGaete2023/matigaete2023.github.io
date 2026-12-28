(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.AJ_ELIGIBILITY = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const text = value => typeof value === 'string' ? value.trim() : '';
  const STUDY_STATES = ['aprobada_juridicamente', 'calibracion', 'aprobada_produccion'];
  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text(value))) return false;
    const date = new Date(value + 'T00:00:00.000Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  function validUrl(value) {
    try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !!url.hostname; }
    catch (_) { return false; }
  }
  // An exact content snapshot is a version-binding record, not an identity or signature.
  function contentSnapshot(item) {
    const q = item || {}, source = q.fuente || {};
    return JSON.stringify({
      id: text(q.id), contentVersion: text(q.contentVersion), pregunta: text(q.pregunta),
      opciones: (Array.isArray(q.opciones) ? q.opciones : []).map((o, i) => ({id: text(o.id) || 'ABCD'[i], text: text(o.text)})),
      respuesta: q.respuesta, explicacion: text(q.explicacion),
      explicacionOpciones: Array.isArray(q.explicacionOpciones) ? q.explicacionOpciones.map(o=>({opcion:text(o.opcion),correcta:o.correcta,fundamento:text(o.fundamento)})) : [],
      familia: text(q.familiaId || q.familia || q.id), dificultad: text(q.dificultad), difficultyOrigin: text(q.difficultyOrigin),
      temasRegulares: Array.isArray(q.temasRegulares) ? [...q.temasRegulares].sort() : [],
      fuente: {cita: text(source.cita), url: text(source.url), version: text(source.version), articuloInciso:text(source.articuloInciso),fragmento:text(source.fragmento),pagina:source.pagina??null},
      fundamentoDistractores: text(q.fundamentoDistractores)
    });
  }
  function bindReview(item, review) {
    return {...review, contentVersion: text(item.contentVersion), contentSnapshot: contentSnapshot(item)};
  }
  function evaluate(item, review, metrics, options) {
    const q = item || {}, r = review || {}, m = metrics || {}, opts = options || {};
    const target = opts.target || 'production', reasons = [], source = q.fuente || {};
    if (!text(q.id) || !text(q.pregunta)) reasons.push('falta identificación o enunciado');
    const answers = Array.isArray(q.opciones) ? q.opciones : [];
    if (answers.length !== 4 || answers.some(o => !text(o.text)) || new Set(answers.map(o => text(o.text).toLocaleLowerCase('es-CL'))).size !== 4) reasons.push('se requieren cuatro alternativas distintas y completas');
    if (answers.some(o=>!text(o.id)) || new Set(answers.map(o=>o.id)).size!==4) reasons.push('identificadores de alternativas incompletos o repetidos');
    if (!Number.isInteger(q.respuesta) || q.respuesta < 0 || q.respuesta > 3) reasons.push('clave fuera de rango');
    if (!text(q.explicacion)) reasons.push('falta fundamento de la clave');
    if (q.explicacionOpciones !== undefined) {
      const detail=q.explicacionOpciones;
      if (!Array.isArray(detail)||detail.length!==4||answers.some((o,i)=>{const rows=detail.filter(row=>row.opcion===o.id);return rows.length!==1||!text(rows[0].fundamento)||rows[0].correcta!==(i===q.respuesta);})) reasons.push('fundamentos por alternativa incompletos o inconsistentes con la clave');
    }
    if (!text(q.contentVersion)) reasons.push('falta versión del contenido');
    if (r.contentVersion !== q.contentVersion || r.contentSnapshot !== contentSnapshot(q)) reasons.push('la revisión no corresponde a esta versión exacta del contenido');
    if (!opts.skipDecision) {
      if (target === 'production' && r.decision !== 'aprobada_produccion') reasons.push('decisión distinta de aprobada_produccion');
      if (target === 'study' && !STUDY_STATES.includes(r.decision)) reasons.push('falta aprobación jurídica para práctica');
    }
    if (r.juridico !== 'correcto') reasons.push('contenido jurídico no correcto');
    if (r.fuente !== 'verificada') reasons.push('fuente no verificada');
    if (r.redaccion !== 'apta') reasons.push('redacción no apta');
    if (r.distractores !== 'aptos') reasons.push('distractores no aptos');
    if (!text(r.fundamentoDistractores || q.fundamentoDistractores)) reasons.push('falta justificación sustantiva de los distractores');
    if (r.dificultad !== 'adecuada') reasons.push('dificultad editorial no confirmada');
    if (!text(r.revisor)) reasons.push('falta identificación del revisor');
    if (!['human', 'ai-assisted'].includes(r.reviewerType)) reasons.push('falta indicar si la revisión es humana o asistida por IA');
    if (!validDate(r.fechaVerificacion)) reasons.push('fecha de verificación inválida');
    if (!text(r.fuenteDetalle)) reasons.push('falta identificación de la fuente consultada');
    if (!validUrl(r.fuenteUrl || source.url)) reasons.push('falta URL válida de la fuente consultada');
    if (!text(r.fuenteVersion || source.version)) reasons.push('falta versión de la fuente consultada');
    if (!text(r.articuloInciso || source.articuloInciso) && !text(r.criterioInterpretativo)) reasons.push('falta artículo/inciso o criterio interpretativo identificable');
    if (opts.profile) {
      const valid = new Set((opts.profile.units || []).map(unit => unit.id));
      if (!Array.isArray(q.temasRegulares) || !q.temasRegulares.length || q.temasRegulares.some(id => !valid.has(id))) reasons.push('falta correspondencia válida con el temario regular activo');
    }
    let editorial = null;
    if (opts.quality && typeof opts.quality.analyze === 'function') {
      editorial = opts.quality.analyze(q);
      if (editorial.score > 0) reasons.push('riesgo editorial pendiente: ' + editorial.flags.join(', '));
    }
    if (target === 'production') {
      if (!Number.isInteger(m.responses) || m.responses < 20) reasons.push('menos de 20 respuestas para el umbral interno de calibración');
      if (!Number.isFinite(m.accuracy) || m.accuracy < 0.20 || m.accuracy > 0.90) reasons.push('acierto ausente o fuera del rango interno 20%-90%');
    }
    return {eligible: reasons.length === 0, reasons, target, editorial, reviewerType: r.reviewerType || null};
  }
  return Object.freeze({STUDY_STATES, validDate, validUrl, contentSnapshot, bindReview, evaluate});
});
