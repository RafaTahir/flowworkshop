import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {renderToStaticMarkup} from 'react-dom/server';
const bundle=await build({entryPoints:['src/components/ErrorBoundary.tsx'],bundle:true,platform:'node',format:'cjs',jsx:'automatic',write:false,loader:{'.css':'empty'},external:['react','react/jsx-runtime','lucide-react'],define:{'import.meta.env.DEV':'false'}});
const require=createRequire(import.meta.url),module={exports:{}};
new Function('require','module','exports',bundle.outputFiles[0].text)(require,module,module.exports);
const Boundary=module.exports.default;
function fixture(){const instance=new Boundary({children:'Working view'});instance.setState=change=>{instance.state={...instance.state,...change};};instance.state=Boundary.getDerivedStateFromError(new Error('PRIVATE INTERNAL ERROR'));return instance;}
function nodes(node){return !node||typeof node!=='object'?[]:[node,...[node.props?.children].flat(Infinity).flatMap(nodes)];}
function button(instance,label){const el=nodes(instance.render()).find(n=>n.type==='button'&&[n.props.children].flat(Infinity).filter(x=>typeof x==='string').join('')===label);assert.ok(el,label);return el;}

test('production failure screen protects local work and suppresses internal error details',()=>{
 const instance=fixture(),html=renderToStaticMarkup(instance.render());
 assert.match(html,/Do not clear browser data/);assert.match(html,/Download recovery copy/);assert.match(html,/not.*normal|normal backup importer cannot/);
 assert.doesNotMatch(html,/PRIVATE INTERNAL ERROR|Supabase|browser console|Clear your browser cache/);
 instance.handleReset();assert.equal(instance.render(),'Working view');
});
test('full reload is explicit and cancellable; retry and globe return never reload',()=>{
 const old=globalThis.window;let reloads=0;globalThis.window={location:{hash:'#/decide',reload:()=>reloads++}};
 try{
 const instance=fixture();assert.equal(reloads,0);
 button(instance,'Review reload options').props.onClick();assert.equal(instance.state.confirmReload,true);assert.equal(reloads,0);
 button(instance,'Keep this page open').props.onClick();assert.equal(instance.state.confirmReload,false);assert.equal(reloads,0);
 instance.goHome();assert.equal(globalThis.window.location.hash,'/');assert.equal(instance.state.hasError,false);assert.equal(reloads,0);
 instance.state=Boundary.getDerivedStateFromError(new Error('again'));button(instance,'Review reload options').props.onClick();button(instance,'Reload this page').props.onClick();assert.equal(reloads,1);
 }finally{globalThis.window=old;}
});
test('recovery download contains only named saved records and does not claim file completion',async()=>{
 const old={window:globalThis.window,document:globalThis.document,setTimeout:globalThis.setTimeout,create:URL.createObjectURL,revoke:URL.revokeObjectURL};
 let blob,clicks=0;const keys=[];let link;
 globalThis.window={localStorage:{getItem:key=>{keys.push(key);return '{saved';}}};globalThis.document={createElement:()=>link={click:()=>clicks++}};
 URL.createObjectURL=value=>{blob=value;return 'blob:test';};URL.revokeObjectURL=()=>{};globalThis.setTimeout=fn=>{fn();return 1;};
 try{const instance=fixture();instance.keepRecovery();const copy=JSON.parse(await blob.text());assert.equal(copy.kind,'flow-emergency-recovery');assert.equal(keys.length,3);assert.ok(keys.every(k=>k.startsWith('flow-')));assert.equal(clicks,1);assert.equal(link.download,'flow-private-recovery.json');assert.match(instance.state.notice,/download requested/);assert.match(instance.state.notice,/rescue copy/);assert.doesNotMatch(instance.state.notice,/successfully saved/);}
 finally{globalThis.window=old.window;globalThis.document=old.document;globalThis.setTimeout=old.setTimeout;URL.createObjectURL=old.create;URL.revokeObjectURL=old.revoke;}
});
test('stale asset errors explain a possible update without an automatic or forced reload',()=>{
 const old=globalThis.window;let reloads=0;globalThis.window={location:{hash:'#/city/singapore/launch-path',reload:()=>reloads++}};
 try{
  const instance=fixture();instance.state=Boundary.getDerivedStateFromError(new Error('Unable to preload CSS for /assets/PRIVATE-old.css'));
  const html=renderToStaticMarkup(instance.render());assert.match(html,/Some app files could not load/);assert.match(html,/could be using files from an earlier Flow update/);assert.match(html,/connection may have failed/);assert.match(html,/There is no automatic reload/);assert.doesNotMatch(html,/PRIVATE-old|Try this view again/);assert.equal(reloads,0);
  button(instance,'Review reload options').props.onClick();assert.equal(instance.state.confirmReload,true);assert.equal(reloads,0);
  button(instance,'Keep this page open').props.onClick();assert.equal(instance.state.confirmReload,false);assert.equal(reloads,0);
 }finally{globalThis.window=old;}
});
