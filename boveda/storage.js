(function (root) {
  'use strict';
  const DB='aj-obsidian-private',STORE='catalogs';
  function open() {
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open(DB,1);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE);};
      request.onerror=()=>reject(request.error||new Error('No se pudo abrir el almacenamiento local.'));
      request.onblocked=()=>reject(new Error('Otra pestaña mantiene bloqueado el almacenamiento local.'));
      request.onsuccess=()=>resolve(request.result);
    });
  }
  async function read(){const db=await open();try{return await new Promise((resolve,reject)=>{const request=db.transaction(STORE,'readonly').objectStore(STORE).get('state');request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});}finally{db.close();}}
  async function write(state){const db=await open();try{return await new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),request=store.get('state');let merged,failure;
    // Leer y combinar dentro de la misma transacción evita borrar una revisión
    // guardada por otra pestaña mientras ésta conservaba una copia anterior.
    request.onsuccess=()=>{try{const current=request.result?AJ_VAULT.normalize(request.result):AJ_VAULT.blank();merged=AJ_VAULT.prepare(AJ_VAULT.backup(state),current).state;store.put(merged,'state');}catch(error){failure=error;tx.abort();}};
    request.onerror=()=>{failure=request.error;};
    tx.oncomplete=()=>resolve(merged);tx.onerror=()=>reject(failure||tx.error);tx.onabort=()=>reject(failure||tx.error||new Error('El guardado fue interrumpido.'));
  });}finally{db.close();}}
  root.AJ_VAULT_STORAGE=Object.freeze({DB,STORE,read,write});
})(globalThis);
