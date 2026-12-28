/* Recorre la entrega real. No inyecta preguntas ni reemplaza los bancos publicados. */
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require(process.env.AJ_PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html;charset=utf-8', '.js':'text/javascript;charset=utf-8',
  '.css':'text/css;charset=utf-8', '.json':'application/json;charset=utf-8'};
const server = http.createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = path.resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) throw new Error('Ruta inválida');
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    res.writeHead(200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
    res.end(fs.readFileSync(file));
  } catch { res.writeHead(404); res.end('Not found'); }
});
async function run() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let args = [];
  if (process.env.AJ_PORTABLE_CHROMIUM_MODULE) args = (await import(process.env.AJ_PORTABLE_CHROMIUM_MODULE)).default.args;
  const browser = await chromium.launch({headless:true, args, executablePath:process.env.AJ_CHROMIUM_EXECUTABLE || undefined});
  const context = await browser.newContext({acceptDownloads:true});
  const page = await context.newPage();
  const errors = [], externalRequests = [], results = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {if (/^https?:/.test(request.url()) && !request.url().startsWith(origin)) externalRequests.push(request.url());});
  page.on('dialog', dialog => dialog.accept());
  try {
    await page.goto(origin);
    const bank = await page.evaluate(() => ({size:AJ_APPROVED_BANK.length,
      units:new Set(AJ_APPROVED_BANK.flatMap(q => q.temasRegulares)).size,
      families:new Set(AJ_APPROVED_BANK.map(AJ_ENGINE.familyOf)).size,
      rejected:AJ_ENGINE.approvedBank(AJ_APPROVED_BANK, AJ_REGULAR_PROFILE).rejected.length}));
    assert.ok(bank.size >= 90); assert.equal(bank.units, 70); assert.ok(bank.families >= 90); assert.equal(bank.rejected, 0);
    await page.selectOption('#mode', 'exam');
    assert.equal(await page.locator('#start').isDisabled(), false);
    await page.click('#start');
    await page.locator('#options button').first().click();
    assert.equal(await page.locator('#options .correct,#options .answer-label').count(), 0);
    assert.equal((await page.locator('#feedback').innerText()).trim(), '');
    await page.click('#finish');
    const result = await page.evaluate(() => JSON.parse(localStorage.getItem(AJ_ENGINE.STORAGE_KEY)).history[0]);
    assert.equal(result.total, 90); assert.equal(result.omitted, 89);
    assert.equal(result.correct + result.wrong + result.omitted, 90);
    results.push('Simulación de 90 con el banco real, corrección ciega y cierre consistente.');

    await page.getByRole('link', {name:'Casos y entrevista', exact:true}).click();
    await page.getByRole('button', {name:'Temario', exact:true}).click();
    assert.equal(await page.locator('.unit').count(), 70);
    await page.locator('.unit summary').first().click();
    assert.ok(await page.getByRole('heading', {name:'Contenido que todavía requiere ampliar'}).isVisible());
    await page.getByRole('link', {name:'Practicar preguntas de esta unidad', exact:true}).click();
    assert.equal(await page.locator('#mode').inputValue(), 'practice');
    assert.equal(await page.locator('#topic').inputValue(), 'REG-DCO-01');
    assert.equal(await page.locator('#analyticsTopics tr').count(), 70);
    await page.getByRole('link', {name:'Casos y entrevista', exact:true}).click();
    await page.getByRole('button', {name:'Casos', exact:true}).click();
    assert.ok(await page.locator('textarea').count() >= 3);
    await page.getByRole('link', {name:'Pensamiento crítico', exact:true}).click();
    assert.match(await page.locator('h1').innerText(), /Pensamiento Crítico/);
    await page.selectOption('#confidenceMode', 'off');
    await page.click('#start');
    assert.ok(await page.locator('#questionText').innerText());
    await page.locator('#options button').first().click();
    await page.click('#finish');
    assert.equal(await page.locator('#summary').isVisible(), true);
    results.push('Navegación y práctica entre preguntas, preparación y pensamiento crítico.');

    await page.getByRole('link', {name:'Preguntas jurídicas', exact:false}).click();
    assert.match(await page.locator('#historyNote').innerText(), /1 sesiones/);
    assert.equal(await page.locator('#continue').isVisible(), false);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({width, height:900});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Desborde en ' + width);
    }
    assert.deepEqual(errors, []); assert.deepEqual(externalRequests, []);
    results.push('Historial conservado al volver, tres anchos de pantalla y sin peticiones externas.');
    console.log(JSON.stringify({browser:await browser.version(), bank, results, pageErrors:errors, externalRequests}, null, 2));
  } finally { await context.close(); await browser.close(); await new Promise(resolve => server.close(resolve)); }
}
run().catch(error => {console.error(error); server.close(); process.exitCode = 1;});
