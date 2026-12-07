import assert from "node:assert/strict";
import { testLoader } from "./pack-test-utils.mjs";
const tick = () => new Promise(resolve => setImmediate(resolve));
const jsx = () => null;
let failures = 0;
for (const [component, props, expected] of [
  ["DailyStudyClient", {}, ["/api/daily-study/"]],
  ["CloudMistakes", {attemptId:"known-attempt"}, ["/api/mistakes/?attempt", "/api/mistakes/"]],
]) {
  const calls = [];
  const effects = [];
  let finishSync;
  const load = testLoader({
    react:{
      useState(initial) { return [initial, () => {}]; },
      useRef(value) { return { current:value }; },
      useMemo(create) { return create(); },
      useEffect(effect) { effects.push(effect); },
    },
    "react/jsx-runtime":{jsx,jsxs:jsx},
    "next/link":{default:jsx},
    "next/dynamic":{__esModule:true,default:() => jsx},
    "next/navigation":{ useRouter:() => ({refresh(){},push(){}}), useSearchParams:() => new URLSearchParams() },
    "@/lib/client-account":{fetchAccount: async () => Response.json({user:{id:"owner", plan:"pro"}})},
    "@/lib/ca-sync":{syncCaAttempts: () => new Promise(resolve => {finishSync = resolve;})},
    "@/components/ExamRunner":{},
    "@/components/DailyStudyGalleries":{},
    "@/components/LearningUpgrade":{},
    "@/components/LoadingFeedback":{},
    "@/components/MessageDialog":{},
    "@/components/StudyCardBody":{},
    "@/components/StudyPager":{},
    "@/components/TutorPanel":{},
    "@/components/MistakeActions":{},
    "@/components/SaveForReview":{},
    "@/components/Breadcrumb":{},
    "@/components/QuizChrome":{},
    "@/data/exam-config":{topics:[]},
    "@/lib/client-pack":{packFor:()=>null},
    "@/lib/ca-attempts":{readCaAttempt:()=>null},
    "@/app/daily-study-galleries.css":{},
  }, {
    fetch: (url) => {
      const path = url.split("?")[0] + (url.includes("attempt=") ? "?attempt" : "");
      calls.push(path);
      return Promise.resolve(path.startsWith("/api/daily-study/")
        ? Response.json({state:"CA", accountId:"owner", taskStatus:[], practiceCards:[], reviewCards:[]})
        : Response.json({state:"CA", accountId:"owner", mistakes:[], recent:[]}));
    },
    window:{localStorage:{getItem:()=>null},addEventListener(){},removeEventListener(){}},
    document:{visibilityState:"visible",addEventListener(){},removeEventListener(){}},
    DOMException,
  });
  load("components/" + component + ".tsx")[component]({stateCode:"CA", ...props});
  effects.forEach(effect => effect());
  await tick();
  try {
    for (const path of expected) assert.ok(calls.includes(path), path + " should start before a pending browser import settles");
  } catch (error) {
    failures++;
    console.error(component + " " + error.message + ". Observed before import: " + JSON.stringify(calls));
  }
  finishSync?.({ok:true,pending:false,imported:false});
  await tick();
  assert.equal(calls.length, expected.length, "An unchanged browser import must not reread cloud data");
}
assert.equal(failures,0,"Cloud-first learning data reads");
console.log("Daily plan and notebook reads start before browser imports. The notebook starts its independent scoped read with the list.");
