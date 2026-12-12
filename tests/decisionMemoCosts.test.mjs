import test from 'node:test';
import assert from 'node:assert/strict';
import { decisionMemoCostLines } from '../src/lib/decisionMemoCosts.ts';
import { EMPTY_COST } from '../src/lib/decisionMath.ts';
import { emptyDecisionPlan } from '../src/lib/decisionPlan.ts';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const complete = { ...EMPTY_COST, setup:'1000', rent:'500', payroll:'2000', services:'100', other:'0', cash:'35000' };

test('memo excludes invalid draft amounts exactly as the decision calculations do', () => {
  for (const raw of ['-500','1e99','Infinity','NaN','1e-999','0x10',' 12 ','1'.repeat(25)]) {
    const lines = decisionMemoCostLines({ ...complete, rent:raw });
    assert.equal(lines[1], `Monthly rent: Unknown (invalid input excluded: ${JSON.stringify(raw)})`);
    assert.ok(lines.includes('Monthly total: Unknown'));
    assert.ok(lines.includes('Year-one cost: Unknown'));
    assert.ok(lines.includes('12-month cash gap: Unknown'));
    assert.ok(lines.includes('Runway: Unknown'));
  }
});

test('memo keeps deliberate zeros distinct from missing inputs and never implies infinite runway', () => {
  const blank = decisionMemoCostLines(EMPTY_COST);
  assert.equal(blank[0], 'Setup: Unknown');
  const zero = decisionMemoCostLines({ ...EMPTY_COST, setup:'0', rent:'0', payroll:'0', services:'0', other:'0', cash:'0' });
  for (const line of ['Setup: 0','Monthly total: 0','Year-one cost: 0','12-month cash gap: 0','Runway: No finite estimate']) assert.ok(zero.includes(line));
  assert.equal(zero.some(line => line.includes('Unknown') || line.includes('Infinity')), false);
});

test('memo preserves original valid inputs and exposes an underfunded setup', () => {
  const result = decisionMemoCostLines({ ...complete, setup:'1e3', cash:'500' });
  assert.ok(result.includes('Setup: 1e3'));
  assert.ok(result.includes('Monthly total: 2600'));
  assert.ok(result.includes('Year-one cost: 32200'));
  assert.ok(result.includes('12-month cash gap: 31700'));
  assert.ok(result.includes('Runway: Setup not funded'));
  assert.ok(result.includes('Warning: starting cash does not cover the one-time setup assumption.'));
});

test('memo carries decimal arithmetic and unsupported runway safeguards into the exported snapshot', () => {
  const exactlyFunded = { ...complete, rent:'1000.10', payroll:'2000.20', services:'0', cash:'37003.60' };
  assert.ok(decisionMemoCostLines(exactlyFunded).includes('12-month cash gap: 0'));
  const subnormal = { ...complete, setup:'0', rent:'5e-324', payroll:'0', services:'0', other:'0', cash:'100' };
  assert.ok(decisionMemoCostLines(subnormal).includes('Runway: Unavailable'));
  assert.ok(decisionMemoCostLines({ ...complete, cash:'1e99' }).includes('12-month cash gap: Unknown'));
  assert.ok(decisionMemoCostLines({ ...complete, rent:'0', payroll:'0', services:'0', cash:'' }).includes('Runway: Unknown'));
});

test('the real memo download callback uses validated costs and preserves source scope and attribution', async () => {
  const entry = fileURLToPath(new URL('../src/components/FlowDecisionWorkspace.tsx', import.meta.url));
  const compiled = await build({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,
    external:['react','lucide-react','../lib/decisionSession'],
    plugins:[{name:'view-stubs',setup(builder){
      builder.onResolve({filter:/^\.\//},args=>args.importer===entry?{path:args.path,external:true}:null);
      builder.onResolve({filter:/^\.\.\/lib\/textReportPdf$/},()=>({path:'report',namespace:'pdf-capture'}));
      builder.onLoad({filter:/.*/,namespace:'pdf-capture'},()=>({contents:'export const downloadReportPdf = globalThis.captureReport;'}));
    }}]});
  const plan = {...emptyDecisionPlan(),costs:{singapore:{...complete,rent:'-500'}}};
  const react = {createElement:(type,props,...children)=>({type,props:{...props,children}}),useState:initial=>[typeof initial==='function'?initial():initial,()=>{}],useRef:initial=>({current:initial}),useEffect:()=>{}};
  let filename, report;
  const module={exports:{}};
  runInNewContext(compiled.outputFiles[0].text,{module,exports:module.exports,URL,Date,TextEncoder,console,React:react,
    captureReport:(name,document)=>{filename=name;report=document;},
    require:name=>name==='react'?react:name==='lucide-react'?new Proxy({},{get:(_,key)=>key}):name==='../lib/decisionSession'?{decisionSession:{read:()=>plan},availableDecisionStorage:()=>undefined}:name==='./GlobeHome'?{FlowNav:'FlowNav'}:name.startsWith('./')?{default:name}:(()=>{throw Error(name);})()});
  const tree=module.exports.default({mode:'decide',saved:['singapore','new-york'],onSaveCity(){},onRestoreShortlist(){},onPreflightShortlist(){},persistenceWarnings:null,status:''});
  let button;
  const visit=node=>{if(Array.isArray(node)){node.forEach(visit);return;}if(node&&typeof node==='object'){if(node.type==='button'&&node.props.children.includes('Download decision memo (PDF)'))button=node;visit(node.props?.children);}};
  visit(tree);assert.ok(button);await button.props.onClick();
  assert.equal(filename,'flow-location-decision-memo.pdf');
  assert.equal(report.title,'Location decision memo');
  assert.match(report.subtitle,/Singapore/);
  assert.match(report.subtitle,/New York/);
  const text=report.lines.join('\n');
  assert.match(text,/Monthly rent: Unknown \(invalid input excluded: "-500"\)/);
  assert.doesNotMatch(text,/Monthly rent: -500/);
  assert.match(text,/regional; observed May 2023/);
  assert.match(text,/2,080/);
  assert.match(text,/https:\/\/www\.bls\.gov\/oes\/2023\/may\/msa_def\.htm/);
  assert.match(text,/public domain/);
});
