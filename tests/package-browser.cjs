/* Comprueba el ZIP distribuido abriendo sus archivos, sin servidor ni conexión. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const {chromium} = require(process.env.AJ_PLAYWRIGHT_MODULE || 'playwright');

async function run() {
  const root = path.resolve(__dirname, '..');
  const archive = path.join(root, 'dist', 'AJ-preparacion-regular.zip');
  const extracted = fs.mkdtempSync(path.join(os.tmpdir(), 'aj-package-'));
  execFileSync(process.env.AJ_PYTHON || 'python', ['-c',
    'import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', archive, extracted]);
  let args = [];
  if (process.env.AJ_PORTABLE_CHROMIUM_MODULE) args = (await import(process.env.AJ_PORTABLE_CHROMIUM_MODULE)).default.args;
  const browser = await chromium.launch({headless:true, args, executablePath:process.env.AJ_CHROMIUM_EXECUTABLE || undefined});
  try {
    const context = await browser.newContext({offline:true});
    const page = await context.newPage();
    const errors = [], external = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => {if (/^https?:/.test(r.url())) external.push(r.url());});
    page.on('dialog', d => d.accept());
    await page.goto(pathToFileURL(path.join(extracted, 'index.html')).href);
    assert.ok(await page.evaluate(() => AJ_APPROVED_BANK.length >= 113));
    await page.click('#start');
    await page.locator('#options button').first().click();
    await page.click('#finish');
    await page.reload();
    assert.match(await page.locator('#historyNote').innerText(), /1 sesiones/);
    await page.getByRole('link', {name:'Casos y entrevista', exact:true}).click();
    await page.getByRole('button', {name:'Casos', exact:true}).click();
    await page.locator('textarea').first().fill('Borrador de comprobación del paquete offline.');
    await page.reload();
    await page.getByRole('button', {name:'Casos', exact:true}).click();
    assert.equal(await page.locator('textarea').first().inputValue(), 'Borrador de comprobación del paquete offline.');
    await page.getByRole('link', {name:'Pensamiento crítico', exact:true}).click();
    await page.selectOption('#confidenceMode', 'off');
    await page.click('#start');
    assert.ok(await page.locator('#questionText').innerText());
    await page.locator('#options button').first().click();
    await page.click('#finish');
    assert.equal(await page.locator('#summary').isVisible(), true);
    await page.getByRole('link', {name:'Preguntas jurídicas', exact:false}).click();
    assert.match(await page.locator('#historyNote').innerText(), /1 sesiones/);
    assert.deepEqual(errors, []); assert.deepEqual(external, []);
    console.log(JSON.stringify({browser:await browser.version(), package:path.basename(archive),
      fileMode:true, offline:true, modules:3, historyAndDraftPreserved:true,
      pageErrors:errors, externalRequests:external}, null, 2));
    await context.close();
  } finally {await browser.close(); fs.rmSync(extracted, {recursive:true,force:true});}
}
run().catch(error => {console.error(error); process.exitCode = 1;});
