const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
test('el empaquetador impide mezclar índices privados con la entrega pública',()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'aj-package-privacy-')),root=path.join(temp,'source'),external=path.join(temp,'private');
  fs.mkdirSync(external,{recursive:true});
  const required=['index.html','aj/approved-bank.js','regular/perfil-regular.v1.js','preparacion/index.html','boveda/index.html','pensamiento-critico/index.html','pf93/revision.html'];
  for(const name of required){const p=path.join(root,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,name==='boveda/index.html'?'<script defer src="app.js"></script>':'/* fixture */');}
  fs.mkdirSync(path.join(root,'scripts'),{recursive:true});fs.copyFileSync(path.resolve(__dirname,'../scripts/empaquetar.py'),path.join(root,'scripts/empaquetar.py'));fs.copyFileSync(path.resolve(__dirname,'../boveda/catalog.js'),path.join(root,'boveda/catalog.js'));
  const payload={format:'aj-obsidian-catalog',version:1,catalog:{id:'QA-PRIVATE',version:'1',title:'Catálogo sintético',checkedAt:'2026-12-28',sourceDescription:'Fixture',notes:[]}},catalog=path.join(external,'catalog.json'),output=path.join(external,'personal.zip');fs.writeFileSync(catalog,JSON.stringify(payload));
  const run=args=>spawnSync(process.env.AJ_PYTHON||'python',[path.join(root,'scripts/empaquetar.py'),...args],{encoding:'utf8'});
  try{
    assert.notEqual(run(['--personal-catalog',catalog]).status,0);assert.equal(fs.existsSync(path.join(root,'dist/AJ-preparacion-regular.zip')),false);
    fs.writeFileSync(path.join(root,'boveda/private.json'),JSON.stringify(payload));
    assert.notEqual(run(['--personal-catalog',path.join(root,'boveda/private.json'),'--output',output]).status,0);
    assert.notEqual(run([]).status,0);assert.equal(fs.existsSync(path.join(root,'dist/AJ-preparacion-regular.zip')),false);fs.unlinkSync(path.join(root,'boveda/private.json'));
    assert.equal(run(['--personal-catalog',catalog,'--output',output]).status,0);assert.equal(fs.existsSync(output),true);
    fs.writeFileSync(path.join(root,'boveda/renamed.js'),'globalThis.AJ_PERSONAL_VAULT = '+JSON.stringify(payload));assert.notEqual(run([]).status,0);
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
