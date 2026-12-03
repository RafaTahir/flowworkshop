import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const entry=fileURLToPath(new URL('../src/components/GlobeHome.tsx',import.meta.url));
const built=await build({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:['react','lucide-react'],loader:{'.css':'empty'},define:{'import.meta.env.VITE_FLOW_REVIEW':'"true"'},plugins:[{name:'isolate-globe-view',setup(builder){builder.onResolve({filter:/^\.\//},args=>args.importer===entry&&!args.path.endsWith('.css')?{path:args.path,external:true}:null);}}]});
function harness(initialProps={}) {
 let cursor=0,tree,props={onAddMarket(){},...initialProps};
 const states=[];const location={hash:''};const effects=[];const ui=[];
 const react={createElement:(type,props,...children)=>({type,props:{...props,children}}),lazy:fn=>fn,Suspense:'Suspense',useState(initial){const index=cursor++;if(!(index in states))states[index]=typeof initial==='function'?initial():initial;return[states[index],value=>{states[index]=typeof value==='function'?value(states[index]):value;}];},useRef(initial){const index=cursor++;return states[index]??={current:initial};},useEffect(fn){effects.push(fn);}};
 const module={exports:{}};
 const window={matchMedia:()=>({matches:false}),location,history:{replaceState(){}},localStorage:{getItem:key=>key==='flow-global-city-shortlist-v1'?'["singapore"]':null,setItem(){throw new Error('No test should write browser storage');}}};
 runInNewContext(built.outputFiles[0].text,{module,exports:module.exports,React:react,window,URL,Date,console,TextEncoder,requestAnimationFrame:fn=>fn(),document:{getElementById:()=>({scrollIntoView:()=>ui.push('scroll'),focus:()=>ui.push('focus')})},require:name=>name==='react'?react:name==='lucide-react'?new Proxy({},{get:(_,key)=>key}):name.startsWith('./')?{default:name}:(()=>{throw Error(name);})()});
 const render=changes=>{props={...props,...changes};cursor=0;tree=module.exports.default(props);return tree;};
 const text=node=>Array.isArray(node)?node.map(text).join(' '):node&&typeof node==='object'?text(node.props?.children):typeof node==='string'||typeof node==='number'?String(node):'';
 const all=filter=>{const found=[];const visit=node=>{if(Array.isArray(node)){node.forEach(visit);return;}if(node&&typeof node==='object'){if(filter(node))found.push(node);visit(node.props?.children);}};visit(tree);return found;};
 const button=(label,extra=()=>true)=>all(node=>node.type==='button'&&text(node).trim()===label&&extra(node))[0];
 const query=value=>{all(node=>node.type?.name==='TileNote'&&node.props.id==='atlas-search-input')[0].props.onChoose(value);render();};
 render();return{render,all,text,button,query,location,ui};
}

test('real globe search opens London despite Asia being selected, including a city guide with hidden region controls',()=>{
 const h=harness();h.button('Asia').props.onClick();h.render({cityId:'singapore'});h.query('London');
 const results=h.all(node=>node.props.className==='atlas-search-results')[0];
 assert.match(h.text(results),/London/);assert.doesNotMatch(h.text(results),/No cities match/);
 h.all(node=>node.type==='form'&&node.props.role==='search')[0].props.onSubmit({preventDefault(){}});
 assert.equal(h.location.hash,'/city/london');
 h.render({cityId:'london'});
 assert.equal(h.all(node=>node.type?.name==='TileNote'&&node.props.id==='atlas-search-input')[0].props.value,'');
});

test('ambiguous global search opens all matching guides rather than a previously selected region',()=>{
 const h=harness();h.button('Asia').props.onClick();h.render();h.query('business');
 const seeAll=h.all(node=>node.type==='button'&&node.props.className==='atlas-search-all')[0];assert.ok(seeAll);
 seeAll.props.onClick();h.render();
 const directory=h.all(node=>node.props.id==='atlas-directory')[0];assert.ok(directory);
 assert.ok(h.button('All regions',node=>node.props['aria-pressed']===true));
 assert.ok(h.all(node=>node.props.className==='atlas-city-card-open').length>8);
 assert.ok(h.ui.includes('focus'));
});

test('empty directory reset clears search and region without changing the shortlist',()=>{
 const h=harness();h.button('Asia').props.onClick();h.render();h.query('London');
 h.all(node=>node.type==='button'&&node.props['aria-controls']==='atlas-directory')[0].props.onClick();h.render();
 assert.ok(h.all(node=>node.props.className==='atlas-directory-empty').length);
 const before=h.all(node=>node.props.active==='explore'&&typeof node.props.savedCount==='number')[0].props.savedCount;assert.equal(before,1);
 h.button('Clear search and region').props.onClick();h.render();
 assert.equal(h.all(node=>node.props.className==='atlas-directory-empty').length,0);
 assert.equal(h.all(node=>node.props.className==='atlas-city-card-open').length,24);
 assert.equal(h.all(node=>node.type?.name==='TileNote'&&node.props.id==='atlas-search-input')[0].props.value,'');
 assert.ok(h.button('All regions',node=>node.props['aria-pressed']===true));
 assert.equal(h.all(node=>node.type==='button'&&node.props.className==='atlas-card-save'&&node.props['aria-pressed']).length,before);assert.equal(h.all(node=>node.props.active==='explore'&&typeof node.props.savedCount==='number')[0].props.savedCount,before);
});

test('landing opens a stationary Southeast Asia lens with six honest coverage cards',()=>{
 const h=harness();
 assert.ok(h.button('Southeast Asia',node=>node.props['aria-pressed']===true));
 assert.ok(h.text(h.all(node=>node.type==='h1')[0]).includes('Southeast Asia.'));
 const globe=h.all(node=>node.props.controlsRef&&node.props.region)[0];
 assert.equal(globe.props.region,'Southeast Asia');assert.equal(globe.props.spinning,false);
 const cards=h.all(node=>node.type==='button'&&node.props.className?.startsWith('atlas-sea-market '));
 assert.equal(cards.length,6);assert.equal(cards.filter(node=>node.props.className.includes('pilot')).length,2);
 assert.match(h.text(h.all(node=>node.props.className==='atlas-sea-coverage')[0]),/Other Southeast Asian markets are not yet profiled/);
 cards.find(node=>h.text(node).includes('Malaysia')).props.onClick();assert.equal(h.location.hash,'/city/kuala-lumpur');
});
test('SEA browse has six cities and World recovers all guides without changing shortlist',()=>{
 const h=harness();h.button('Explore the six markets').props.onClick();h.render();
 assert.equal(h.all(node=>node.props.className==='atlas-city-card-open').length,6);
 h.button('World').props.onClick();h.render();
 assert.equal(h.all(node=>node.props.className==='atlas-city-card-open').length,24);
 assert.ok(h.text(h.all(node=>node.type==='h1')[0]).includes('Where will your'));
 h.all(node=>node.type==='button'&&node.props['aria-label']==='Reset globe')[0].props.onClick();h.render();
 assert.equal(h.all(node=>node.props.className==='atlas-city-card-open').length,6);
 assert.equal(h.all(node=>node.props.active==='explore')[0].props.savedCount,1);
});
