/* Datos exclusivamente sintéticos: catálogo superior a 5 MB y dos carreras de importación/guardado. */
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.AJ_PLAYWRIGHT_MODULE||'playwright');
async function run(){
  let args=[];if(process.env.AJ_PORTABLE_CHROMIUM_MODULE)args=(await import(process.env.AJ_PORTABLE_CHROMIUM_MODULE)).default.args;
  const browser=await chromium.launch({headless:true,args,executablePath:process.env.AJ_CHROMIUM_EXECUTABLE||undefined});
  try{
    const context=await browser.newContext({offline:true,acceptDownloads:true}),page=await context.newPage();
    const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../boveda/index.html')).href);
    await page.waitForFunction(()=>document.documentElement.dataset.vaultReady==='true');
    const note={id:'OBS-0000',title:'<img src=x onerror=alert(1)> Prueba sintética',relativePath:'Conceptos/Prueba.md',sourceType:'concepto',readStatus:'contenido_leido',sourceUrl:'https://drive.google.com/file/d/synthetic-test/view',summary:'Contenido sintético para comprobar almacenamiento y paginación. '.repeat(20),mappings:[{topicId:'REG-DCO-01',relation:'parcial',reason:'Referencia sintética.'}],questionIds:[]};
    const catalog={format:'aj-obsidian-catalog',version:1,catalog:{id:'AJ-OBSIDIAN',version:'2026-12-28.1',checkedAt:'2026-12-28',title:'Bóveda sintética',sourceDescription:'Datos de prueba sin información personal.',notes:Array.from({length:6806},(_,i)=>({...note,id:'OBS-'+String(i).padStart(4,'0'),readStatus:i?'pendiente':'contenido_leido'}))}};
    const buffer=Buffer.from(JSON.stringify(catalog));assert.ok(buffer.length>5*1024*1024);
    await page.locator('#import').setInputFiles({name:'catalogo.json',mimeType:'application/json',buffer});
    await page.waitForSelector('#preview:visible');assert.equal(await page.locator('#catalogPanel').isVisible(),false);
    await page.click('#apply');await page.waitForFunction(()=>document.getElementById('status').textContent==='Catálogo conservado en este navegador.');
    assert.equal(await page.locator('.note').count(),50);assert.equal(await page.locator('.note img').count(),0);assert.match(await page.locator('#counts').innerText(),/6806 registros/);
    await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.vaultReady==='true');assert.equal(await page.locator('.note').count(),50);
    await page.click('#more');assert.equal(await page.locator('.note').count(),100);
    await page.locator('#import').setInputFiles({name:'otra.json',mimeType:'application/json',buffer});await page.waitForSelector('#preview:visible');assert.match(await page.locator('#previewText').innerText(),/Ya presentes: 1/);await page.click('#apply');
    await page.locator('#import').setInputFiles({name:'futuro.json',mimeType:'application/json',buffer:Buffer.from('{"format":"aj-obsidian-catalog","version":99}')});await page.waitForSelector('#error:visible');assert.match(await page.locator('#counts').innerText(),/6806 registros/);
    const downloaded=page.waitForEvent('download');await page.click('#export');assert.equal((await downloaded).suggestedFilename(),'AJ_Obsidian_Respaldo.json');
    await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.setViewportSize({width:1280,height:900});await page.evaluate(()=>document.documentElement.style.zoom='2');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    await page.evaluate(()=>document.documentElement.style.zoom='1');await page.locator('#search').focus();await page.keyboard.press('Tab');assert.equal(await page.locator('#type').evaluate(e=>document.activeElement===e),true);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    const blocked=await browser.newContext({offline:true,acceptDownloads:true});
    await blocked.addInitScript(()=>{IDBObjectStore.prototype.put=function(){throw new DOMException('Cuota de prueba','QuotaExceededError');};});
    const blockedPage=await blocked.newPage();await blockedPage.goto(pathToFileURL(path.resolve(__dirname,'../boveda/index.html')).href);await blockedPage.waitForFunction(()=>document.documentElement.dataset.vaultReady==='true');
    await blockedPage.locator('#import').setInputFiles({name:'catalogo.json',mimeType:'application/json',buffer});await blockedPage.waitForSelector('#preview:visible');await blockedPage.click('#apply');
    await blockedPage.waitForFunction(()=>document.getElementById('error').textContent.includes('No se pudo guardar'));
    assert.match(await blockedPage.locator('#counts').innerText(),/6806 registros/);
    const recovery=blockedPage.waitForEvent('download');await blockedPage.click('#export');assert.equal((await recovery).suggestedFilename(),'AJ_Obsidian_Respaldo.json');await blocked.close();

    const smallCatalog=(id,count=1)=>({...catalog,catalog:{...catalog.catalog,id,title:'Catálogo sintético '+id,notes:Array.from({length:count},(_,i)=>({...note,id:id+'-'+i,summary:'Texto sintético para la regresión.'}))}});
    async function openFixtureTab(ctx){
      const tab=await ctx.newPage();tab.on('pageerror',e=>errors.push(e.message));tab.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
      await tab.goto(pathToFileURL(path.resolve(__dirname,'../boveda/index.html')).href);await tab.waitForFunction(()=>document.documentElement.dataset.vaultReady==='true');return tab;
    }
    async function importFixture(tab,payload,name='fixture.json'){
      await tab.locator('#import').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
      await tab.waitForSelector('#preview:visible');await tab.click('#apply');await tab.waitForFunction(()=>document.getElementById('status').textContent==='Catálogo conservado en este navegador.');
    }
    // Ambas pestañas parten de A: la segunda no puede borrar B al guardar C.
    const shared=await browser.newContext({offline:true}),first=await openFixtureTab(shared);
    await importFixture(first,smallCatalog('QA-A'));const second=await openFixtureTab(shared);
    await importFixture(first,smallCatalog('QA-B'));await importFixture(second,smallCatalog('QA-C'));
    assert.deepEqual(await second.evaluate(async()=>(await AJ_VAULT_STORAGE.read()).catalogs.map(r=>r.catalog.id)),['QA-A','QA-B','QA-C']);
    assert.equal(await second.locator('#version option').count(),3);
    await first.reload();await first.waitForFunction(()=>document.documentElement.dataset.vaultReady==='true');assert.equal(await first.locator('#version option').count(),3);await shared.close();

    // La lectura lenta del primer archivo termina después de elegir el segundo.
    const changing=await browser.newContext({offline:true});
    await changing.addInitScript(()=>{const original=File.prototype.text;File.prototype.text=function(){
      if(this.name==='slow.json')return new Promise(resolve=>{window.releaseSlow=async()=>{resolve(await original.call(this));await Promise.resolve();};});
      return original.call(this);
    };});
    const changingPage=await openFixtureTab(changing);
    await changingPage.locator('#import').setInputFiles({name:'slow.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(smallCatalog('QA-SLOW',1)))});
    await changingPage.waitForFunction(()=>typeof releaseSlow==='function');
    await changingPage.locator('#import').setInputFiles({name:'fast.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(smallCatalog('QA-FAST',2)))});
    await changingPage.waitForSelector('#preview:visible');const latestPreview=await changingPage.locator('#previewText').innerText();assert.match(latestPreview,/Catálogo seleccionado: 2 registros/);
    await changingPage.evaluate(()=>releaseSlow());assert.equal(await changingPage.locator('#previewText').innerText(),latestPreview);
    await changingPage.click('#apply');await changingPage.waitForFunction(()=>document.getElementById('status').textContent==='Catálogo conservado en este navegador.');
    assert.deepEqual(await changingPage.evaluate(async()=>(await AJ_VAULT_STORAGE.read()).catalogs.map(r=>r.catalog.id)),['QA-FAST']);await changing.close();
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log(JSON.stringify({passed:true,browser:await browser.version(),notes:6806,bytes:buffer.length,indexedDbReload:true,noMarkupExecution:true,previewAndDedup:true,backup:true,storageFailureVisibleAndExportable:true,mobileAndCssZoom200:true,keyboard:true,crossTabPreservesCatalogs:true,lastSelectedFileWins:true,pageErrors:errors,externalRequests:external},null,2));
    await context.close();
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
