import assert from 'node:assert/strict';
import { testLoader } from './pack-test-utils.mjs';

const hooks = [], effects = [];
let index = 0, finishImport, reads = 0, status = 200;
let selectedState = null;
const imported = new Promise(resolve=>{finishImport=resolve;});
const jsx = (type,props)=>({type,props:props||{}});
const react = {
  useState(initial) { const slot=index++; if(!(slot in hooks))hooks[slot]=initial; return [hooks[slot],value=>{hooks[slot]=typeof value==='function'?value(hooks[slot]):value;}]; },
  useRef(value) { return {current:value}; }, useCallback(fn) { return fn; }, useEffect(fn) { effects.push(fn); },
};
const load = testLoader({
  react, 'react/jsx-runtime':{jsx,jsxs:jsx}, 'next/link':{__esModule:true,default:'a'}, 'next/navigation':{useSearchParams:()=>new URLSearchParams()},
  '@/components/SavedState':{useSavedState:()=> selectedState,useResolvedState:()=> selectedState},
  '@/components/WrongAnswersLink':{WrongAnswersLink:'a'},
  '@/components/MemberCopy':{MemberCopy:'span'},
  '@/lib/ca-sync':{syncGuestProgress:(id)=>{assert.equal(id,"one");return imported;}},
}, {window:{location:{search:''},addEventListener(){},removeEventListener(){}},DOMException,fetch:async()=>{
  reads++;
  return status === 200
    ? Response.json({user:{id:'one',streakDays:1},stats:[{state:'CA',topic:'identity',rightCount:6,wrongCount:1,lastAt:'2026-12-01T00:00:00Z'},{state:'AZ',topic:'identity',rightCount:2,wrongCount:0,lastAt:'2026-11-01T00:00:00Z'}],exams:[]})
    : Response.json({error: status === 401 ? 'Sign in required' : 'Unavailable'}, {status});
}});
const { DashboardClient } = load('components/DashboardClient.tsx');
DashboardClient();
effects.splice(0).forEach(effect=>effect());
await new Promise(resolve=>setImmediate(resolve));
assert.equal(reads,1,"Read the verified account history before browser imports");
index=0;
assert.match(JSON.stringify(DashboardClient()), /Answers/, "Existing learning history is visible while browser sync is pending");
finishImport([{ok:true,pending:false,imported:true}]);
for(let turn=0;turn<5;turn++)await new Promise(resolve=>setImmediate(resolve));
assert.equal(reads,2,"Refresh verified account history after a confirmed import");
index=0;
const rendered = DashboardClient();
assert.match(JSON.stringify(rendered),/Answers/);
function answers(tree) {
  if (!tree || typeof tree !== 'object') return undefined;
  if (Array.isArray(tree)) return tree.map(answers).find(value => value !== undefined);
  if (tree.props?.className === 'stat' && tree.props.children[1].props.children === 'Answers') return tree.props.children[0].props.children;
  return answers(tree.props?.children);
}
assert.equal(answers(rendered), 7, 'A missing state cookie must show the most recent account history');
selectedState = 'AZ';
index = 0;
assert.equal(answers(DashboardClient()), 2, 'Respect an existing state preference');
console.log('Cloud history renders before guest imports, then refreshes after a confirmed account sync');

async function renderDashboard(responseStatus) {
  status = responseStatus;
  index = 0;
  hooks.length = 0;
  effects.length = 0;
  DashboardClient();
  effects.splice(0).forEach(effect => effect());
  await new Promise(resolve => setImmediate(resolve));
  index = 0;
  return JSON.stringify(DashboardClient());
}

const guest = await renderDashboard(401);
assert.match(guest, /Sign in to view your study progress/);
assert.ok(guest.includes('/login/?next=%2Fdashboard%2F'));
assert.doesNotMatch(guest, /Could not load|Retry/);
const failure = await renderDashboard(500);
assert.match(failure, /Could not load this dashboard/);
assert.match(failure, /Retry/);
console.log('Guests get a dashboard sign-in link and server errors remain retryable');
