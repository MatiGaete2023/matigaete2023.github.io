/* Recorrido de aprendizaje con banco real y datos personales de prueba aislados. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.AJ_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),DAY=86400000;
const server=http.createServer((req,res)=>{try{let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(file!==root&&!file.startsWith(root+path.sep))throw new Error('Ruta');if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));server.unref();const origin='http://127.0.0.1:'+server.address().port;
 let args=[];if(process.env.AJ_PORTABLE_CHROMIUM_MODULE)args=(await import(process.env.AJ_PORTABLE_CHROMIUM_MODULE)).default.args;
 const browser=await chromium.launch({headless:true,args,executablePath:process.env.AJ_CHROMIUM_EXECUTABLE||undefined});
 const errors=[],external=[];let context;
 const observed=async()=>{const c=await browser.newContext({acceptDownloads:true}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url());});p.on('dialog',d=>d.accept());await p.goto(origin);return[c,p];};
 const choose=async(page,correct)=>{const detail=await page.evaluate(correct=>{const s=JSON.parse(localStorage.getItem(AJ_ENGINE.STORAGE_KEY)).current,id=s.order[s.index],q=AJ_APPROVED_BANK.find(q=>q.id===id),original=correct?q.respuesta:(q.respuesta+1)%4;return{id,display:s.optionOrder[id].indexOf(original)};},correct);await page.locator('#options button').nth(detail.display).click();return detail.id;};
 try{
  let page;[context,page]=await observed();assert.ok(await page.evaluate(()=>AJ_APPROVED_BANK.length>=95));
  await page.fill('#availableMinutes','6');await page.click('#useSuggestion');assert.equal(await page.inputValue('#mode'),'diagnostic');assert.equal(await page.inputValue('#count'),'3');await page.click('#start');
  await page.selectOption('#confidence','alta');await page.fill('#rationale','Regla personal escrita antes de ver la respuesta.');const firstId=await choose(page,false);
  assert.equal(await page.locator('#confidence').isDisabled(),true);assert.equal(await page.locator('#rationale').isDisabled(),true);assert.equal(await page.locator('#feedback').innerText(),'');assert.equal(await page.locator('#options .correct,#options .incorrect,#options .answer-label').count(),0);
  await choose(page,true);await page.click('#next');await page.selectOption('#confidence','baja');await page.fill('#rationale','Borrador recuperable al recargar.');await page.reload();await page.click('#continue');
  assert.equal(await page.inputValue('#rationale'),'Borrador recuperable al recargar.');const secondId=await choose(page,true);await page.click('#finish');
  const details=page.locator('#answerReview details').first();await details.locator('summary').click();await details.getByLabel('¿Cómo clasificas este error u omisión?').selectOption('lectura');await details.getByLabel('Qué revisarás para la próxima práctica').fill('Comparar el supuesto antes de elegir.');
  const original=await page.evaluate(()=>JSON.parse(localStorage.getItem(AJ_ENGINE.STORAGE_KEY)).history[0]);const first=original.answers.find(a=>a.questionId===firstId);
  assert.equal(original.mode,'diagnostic');assert.equal(original.total,3);assert.equal(original.omitted,1);assert.equal(first.firstCorrect,false);assert.equal(first.correct,true);assert.equal(first.firstConfidence,'alta');assert.equal(first.firstRationale,'Regla personal escrita antes de ver la respuesta.');assert.equal(first.reflection.errorType,'lectura');
  await page.getByText('Avance por unidad del temario',{exact:true}).click();assert.match(await page.locator('#analyticsTopics').innerText(),/Lectura: 1/);
  const downloadPromise=page.waitForEvent('download');await page.click('#exportJson');const download=await downloadPromise,stream=await download.createReadStream();let text='';for await(const chunk of stream)text+=chunk.toString();const backup=JSON.parse(text);
  for(const h of backup.store.history){h.startedAt-=8*DAY;h.finishedAt-=8*DAY;for(const event of h.events||[])event.at-=8*DAY;for(const a of h.answers){if(a.firstResponseAt!==null)a.firstResponseAt-=8*DAY;if(a.firstMetadataAt!==null)a.firstMetadataAt-=8*DAY;if(a.reflection)a.reflection.updatedAt-=8*DAY;for(const event of a.events||[])event.at-=8*DAY;}}
  await context.close();[context,page]=await observed();await page.locator('#importFile').setInputFiles({name:'aprendizaje-prueba.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});await page.click('#applyRestore');assert.equal(await page.inputValue('#availableMinutes'),'6');
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem(AJ_ENGINE.STORAGE_KEY)).history[0]);assert.equal(restored.answers.find(a=>a.questionId===firstId).reflection.note,'Comparar el supuesto antes de elegir.');
  await page.click('#useSuggestion');assert.equal(await page.inputValue('#mode'),'review');assert.equal(await page.inputValue('#count'),'2');await page.click('#start');assert.equal(await choose(page,true),firstId);await page.click('#next');assert.equal(await choose(page,true),secondId);await page.click('#finish');
  assert.match(await page.locator('#retentionStatus').innerText(),/Retención observada: 1\/1/);
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(JSON.stringify({browser:await browser.version(),passed:true,diagnosticBlind:true,initialMetadataImmutable:true,draftSurvivesReload:true,reflectionRestored:true,dueReviewsPrioritized:true,retention:{correct:1,eligible:1},mobileOverflow:false,pageErrors:errors,externalRequests:external},null,2));
 }finally{if(context)await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(error=>{console.error(error);server.close();process.exitCode=1;});
