(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.AJ_VAULT = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const KEY = 'aj-obsidian-private-v1';
  const TYPES = ['ley','reglamento','sentencia','doctrina','acto_administrativo','concepto','procedimiento','nota','indice','plantilla'];
  const READ = ['contenido_leido','solo_indice','pendiente','vacio'];
  const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
  const clone = value => JSON.parse(JSON.stringify(value));
  const id = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._~-]{0,119}$/.test(value) && !['constructor','prototype','__proto__'].includes(value);
  function text(value, max, required = false) {
    if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Error('Texto incompleto o demasiado extenso en el catálogo.');
    return value;
  }
  function guard(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key,item] of Object.entries(value)) {
      if (['__proto__','prototype','constructor'].includes(key)) throw new Error('El archivo contiene claves no admitidas.');
      guard(item);
    }
  }
  function validateCatalog(raw) {
    guard(raw);
    if (!object(raw) || !id(raw.id) || !id(raw.version)) throw new Error('Identificador o versión de catálogo inválidos.');
    text(raw.title, 200, true); text(raw.sourceDescription, 3000);
    if (typeof raw.checkedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.checkedAt) || !Number.isFinite(Date.parse(raw.checkedAt)) || new Date(raw.checkedAt).toISOString().slice(0,10) !== raw.checkedAt) throw new Error('Fecha de comprobación inválida.');
    if (!Array.isArray(raw.notes) || raw.notes.length > 10000) throw new Error('Lista de notas inválida o superior a 10.000 registros.');
    const seen = new Set();
    for (const note of raw.notes) {
      if (!object(note) || !id(note.id) || seen.has(note.id)) throw new Error('Nota sin identificador válido o repetida.');
      seen.add(note.id);
      text(note.title, 500, true); text(note.relativePath, 2000); text(note.summary, 12000);
      if (!TYPES.includes(note.sourceType) || !READ.includes(note.readStatus)) throw new Error('Tipo de documento o estado de lectura desconocido.');
      if (note.modifiedAt != null) text(note.modifiedAt, 80);
      if (note.contentDigestSha256 != null && !/^[a-f0-9]{64}$/i.test(note.contentDigestSha256)) throw new Error('Huella del documento inválida.');
      if (note.sourceUrl) {
        const url = new URL(note.sourceUrl);
        if (url.protocol !== 'https:' || !['drive.google.com','docs.google.com'].includes(url.hostname) || url.username || url.password) throw new Error('El enlace de origen debe pertenecer a Google Drive o Google Docs.');
      }
      if (!Array.isArray(note.mappings) || note.mappings.length > 100) throw new Error('Correspondencias temáticas inválidas.');
      for (const map of note.mappings) {
        if (!object(map) || !id(map.topicId) || !['directa','parcial','complementaria'].includes(map.relation)) throw new Error('Correspondencia temática inválida.');
        text(map.reason, 3000, true);
      }
      if (!Array.isArray(note.questionIds) || note.questionIds.some(q => !id(q))) throw new Error('Referencias de preguntas inválidas.');
    }
    return clone(raw);
  }
  function blank() {return {schema:1,catalogs:[],active:null};}
  function normalize(raw) {
    guard(raw);
    if (!object(raw) || raw.schema !== 1 || !Array.isArray(raw.catalogs) || raw.catalogs.length > 100) throw new Error('Versión o estado de biblioteca local no admitidos.');
    const state = blank(), keys = new Set();
    for (const row of raw.catalogs) {
      if (!object(row) || !id(row.key) || keys.has(row.key)) throw new Error('Revisión local duplicada o inválida.');
      keys.add(row.key); state.catalogs.push({key:row.key,catalog:validateCatalog(row.catalog)});
    }
    state.active = keys.has(raw.active) ? raw.active : (state.catalogs.at(-1)?.key || null);
    return state;
  }
  function prepare(payload, current) {
    guard(payload);
    const state = normalize(current), incoming = [];
    let preferred = null;
    if (payload?.format === 'aj-obsidian-catalog' && payload.version === 1) incoming.push(validateCatalog(payload.catalog));
    else if (payload?.format === 'aj-obsidian-backup' && payload.version === 1) {
      const restored=normalize(payload.state);incoming.push(...restored.catalogs.map(r => r.catalog));
      preferred=restored.catalogs.find(r=>r.key===restored.active)?.catalog||null;
    }
    else throw new Error('Formato de índice o respaldo no admitido. El avance actual se conserva.');
    let added = 0, duplicates = 0, conflicts = 0;
    for (const catalog of incoming) {
      const exact = state.catalogs.find(r => JSON.stringify(r.catalog) === JSON.stringify(catalog));
      if (exact) {duplicates++;state.active = exact.key;continue;}
      const base = (catalog.id + '-' + catalog.version).slice(0,100);
      let key = base, n = 2;
      if (state.catalogs.some(r => r.catalog.id === catalog.id && r.catalog.version === catalog.version)) conflicts++;
      while (state.catalogs.some(r => r.key === key)) key = base + '~' + n++;
      state.catalogs.push({key,catalog}); state.active = key; added++;
    }
    if (state.catalogs.length > 100) throw new Error('Hay más de 100 revisiones de catálogo. Conserva un respaldo antes de reorganizarlas.');
    if(preferred){const restored=state.catalogs.find(r=>JSON.stringify(r.catalog)===JSON.stringify(preferred));if(restored)state.active=restored.key;}
    const active = state.catalogs.find(r => r.key === state.active)?.catalog;
    return {state,summary:{added,duplicates,conflicts,notes:active?.notes.length||0,read:active?.notes.filter(n=>n.readStatus==='contenido_leido').length||0}};
  }
  function backup(state) {return {format:'aj-obsidian-backup',version:1,exportedAt:new Date().toISOString(),state:normalize(state)};}
  return Object.freeze({KEY,TYPES,READ,blank,normalize,validateCatalog,prepare,backup});
});
