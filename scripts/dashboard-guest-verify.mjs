import assert from 'node:assert/strict';
import { testLoader } from './pack-test-utils.mjs';

const hooks = [], effects = [];
let index = 0, finishImport, reads = 0, status = 200;
const imported = new Promise(resolve=>{finishImport=resolve;});
const jsx = (type,props)=>({type,props:props||{}});
const react = {
  useState(initial) { const slot=index++; if(!(slot in hooks))hooks[slot]=initial; return [hooks[slot],value=>{hooks[slot]=typeof value==='function'?value(hooks[slot]):value;}]; },
  useRef(value) { return {current:value}; }, useCallback(fn) { return fn; }, useEffect(fn) { effects.push(fn); },
};
const load = testLoader({
  react, 'react/jsx-runtime':{jsx,jsxs:jsx}, 'next/link':{__esModule:true,default:'a'},
  '@/components/SavedState':{useSavedState:()=> 'NY',useResolvedState:()=> 'NY'},
  '@/components/WrongAnswersLink':{WrongAnswersLink:'a'},
  '@/components/MemberCopy':{MemberCopy:'span'},
  '@/lib/ca-sync':{syncGuestProgress:(id)=>{assert.equal(id,"one");return imported;}},
}, {window:{location:{search:''}},fetch:async()=>{
  reads++;
  return status === 200
    ? Response.json({user:{id:'one',streakDays:1},stats:[],exams:[]})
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
