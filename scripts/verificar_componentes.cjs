const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'pensamiento-critico/index.html'), 'utf8');
const metadata = JSON.parse(fs.readFileSync(path.join(root, 'pensamiento-critico/componente.json'), 'utf8'));
const navigation = '<nav aria-label="Volver a AJ"><a href="../index.html">← Preguntas jurídicas</a> · <a href="../preparacion/index.html">Casos y entrevista</a></nav>';
const digest = text => crypto.createHash('sha256').update(text).digest('hex');
assert.equal(digest(source), metadata.distributedSha256, 'El componente cambió sin actualizar su registro de entrega.');
assert.ok(source.includes('<main>\n' + navigation), 'Falta la navegación de retorno.');
assert.equal(digest(source.replace('<main>\n' + navigation, '<main>')), metadata.sourceSha256,
  'El componente distribuido tiene cambios adicionales al enlace de navegación. Revisar contra su origen.');
assert.match(metadata.sourceCommit, /^[0-9a-f]{40}$/);
for (const file of ['index.html', 'aj/approved-bank.js', 'regular/perfil-regular.v1.js',
  'regular/fuentes.v1.js', 'preparacion/index.html', 'preparacion/app.js', 'boveda/index.html', 'boveda/catalog.js', 'boveda/storage.js', 'pf93/revision.html']) {
  assert.ok(fs.existsSync(path.join(root, file)), 'Falta un recurso del paquete: ' + file);
}
console.log('Componentes: procedencia del entrenador y recursos de entrada verificados.');
