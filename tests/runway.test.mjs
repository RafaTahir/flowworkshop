import test from 'node:test';
import assert from 'node:assert/strict';
import { describeRunway } from '../src/lib/runway.ts';
import { EMPTY_COST, scenarioTotals } from '../src/lib/decisionMath.ts';
import { costStressCase } from '../src/lib/costStress.ts';
import { decisionMemoCostLines } from '../src/lib/decisionMemoCosts.ts';
import { emptyDecisionPlan } from '../src/lib/decisionPlan.ts';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const zero={...EMPTY_COST,setup:'1000',rent:'0',payroll:'0',services:'0',other:'0',cash:'2000'};
const status=cost=>describeRunway(cost,scenarioTotals(cost));

test('zero monthly spend does not hide missing or invalid setup and cash',()=>{
  for(const key of ['setup','cash','rent','payroll','services','other']) for(const value of ['','-1','1e99']){
    const cost={...zero,[key]:value};assert.equal(status(cost).state,'missing');assert.equal(status(cost).label,'Unknown');
    assert.equal(describeRunway(cost,costStressCase(cost,1.2)).state,'missing');
  }
});

test('insufficient setup cash is not an unbounded runway even with zero monthly spending',()=>{
  for(const rent of ['0','100']){const cost={...zero,rent,cash:'999.99'};assert.equal(status(cost).state,'setup_gap');assert.equal(status(cost).label,'Setup not funded');assert.match(status(cost).detail,/no operating runway/);assert.equal(describeRunway(cost,costStressCase(cost,1.5)).state,'setup_gap');}
});

test('explicit zero burn needs known funded setup and never claims unlimited runway',()=>{
  for(const cash of ['1000','2000']){const result=status({...zero,cash});assert.equal(result.state,'zero_burn');assert.equal(result.label,'No finite estimate');assert.match(result.detail,/not a claim of unlimited/);}
  assert.equal(status({...zero,setup:'0',cash:'0'}).state,'zero_burn');
});

test('finite base and stress estimates share interpretation without modifying inputs',()=>{
  const cost={...zero,rent:'100',cash:'2200'},before=JSON.stringify(cost);
  assert.equal(status(cost).label,'12.0 months');
  assert.equal(describeRunway(cost,costStressCase(cost,1.2)).label,'10.0 months');
  assert.equal(status({...cost,cash:'1000'}).label,'0.0 months');
  assert.equal(status({...cost,rent:'5e-324',cash:'1e12'}).state,'out_of_range');
  assert.equal(JSON.stringify(cost),before);
});

test('memo labels and interpretations use the same states as the visible comparison',()=>{
  for(const cost of [zero,{...zero,cash:''},{...zero,cash:'500'},{...zero,rent:'100'},{...zero,rent:'5e-324',cash:'1e12'}]){
    const result=status(cost),memo=decisionMemoCostLines(cost);assert.ok(memo.includes(`Runway: ${result.label}`));assert.ok(memo.includes(`Runway interpretation: ${result.detail}`));
  }
});

const city=GLOBE_CITIES.find(city=>city.id==='singapore');
const compiledViews=await Promise.all(['CostSensitivity','DecisionBrief','FlowDecisionWorkspace'].map(async name=>{
  const entry=fileURLToPath(new URL(`../src/components/${name}.tsx`,import.meta.url));
  const result=await build({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:['react','lucide-react','../lib/decisionSession'],plugins:[{name:'view-stubs',setup(builder){builder.onResolve({filter:/^\.\//},args=>args.importer===entry?{path:args.path,external:true}:null);}}]});
  return{name,code:result.outputFiles[0].text};
}));
function renderView(view,cost){
  const plan={...emptyDecisionPlan(),costs:{singapore:cost}};
  const react={createElement:(type,props,...children)=>({type,props:{...props,children}}),useState:initial=>[initial==='Brief'?'Cost scenarios':typeof initial==='function'?initial():initial,()=>{}],useRef:initial=>({current:initial}),useEffect:()=>{},useCallback:fn=>fn};
  const module={exports:{}};
  runInNewContext(view.code,{module,exports:module.exports,React:react,URL,Date,TextEncoder,console,require:name=>name==='react'?react:name==='lucide-react'?new Proxy({},{get:(_,key)=>key}):name==='../lib/decisionSession'?{decisionSession:{read:()=>plan},availableDecisionStorage:()=>undefined}:name==='./GlobeHome'?{FlowNav:'FlowNav'}:name.startsWith('./')?{default:name}:(()=>{throw Error(name);})()});
  return module.exports.default({cities:[city],costs:{singapore:cost},plan,mode:'decide',saved:['singapore'],onSaveCity(){},onRestoreShortlist(){},onPreflightShortlist(){},persistenceWarnings:null,status:''});
}
const text=node=>Array.isArray(node)?node.map(text).join(' '):node&&typeof node==='object'?text(node.props?.children):typeof node==='string'?node:'';
function runwayRow(tree){let found;const visit=node=>{if(Array.isArray(node)){node.forEach(visit);return;}if(node&&typeof node==='object'){if(['tr','div'].includes(node.type)&&['th','dt'].includes(node.props.children[0]?.type)&&text(node.props.children[0])==='Runway after setup')found=node;visit(node.props?.children);}};visit(tree);return found;}

test('all three real views render distinct unknown, unfunded and zero-burn states',()=>{
  for(const view of compiledViews)for(const cost of [{...zero,cash:''},{...zero,cash:'500'},zero]){
    const row=runwayRow(renderView(view,cost));assert.ok(row,view.name);const rendered=text(row),expected=status(cost);assert.ok(rendered.includes(expected.label),view.name);assert.ok(rendered.includes(expected.detail),view.name);if(expected.state!=='zero_burn')assert.equal(rendered.includes('No finite estimate'),false,view.name);
  }
});
