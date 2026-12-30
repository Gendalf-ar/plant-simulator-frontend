// Опыт со своим клоном: характер работает как в саду, журнал помнит, книга открытий не меняется
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
let mem=new Map();globalThis.localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/labbush',logLevel:'error'});
let fail=0;const ok=(c,n,x='')=>{if(!c)fail++;console.log(c?'PASS':'FAIL',n,x)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const L=await s.ssrLoadModule('/src/utils/lab.ts'),B=await s.ssrLoadModule('/src/data/labBush.ts'),P=await s.ssrLoadModule('/src/utils/labPlan.ts'),S=await s.ssrLoadModule('/src/utils/labStudy.ts'),H=await s.ssrLoadModule('/src/utils/labShare.ts'),{findStrain:F,getAllStrains}=await s.ssrLoadModule('/src/config/seeds/registry.ts');
const Z={crop:0,speed:0,hardy:0,thrift:0},run=(st,setup,n)=>L.runLab(st,setup,[],undefined,n),brief=r=>[r.outcome,r.harvest,r.quality,Math.round(r.days)].join('/');
const ids=['weed-critical','tomato-cherny-prince','weed-blue-dream','pepper-california-wonder'].map(F);
for(const st of ids){const t=id=>B.createTrial(st,id),good=t('good');
 const plain=run(st,good);ok(eq(plain,run(st,good,undefined))&&brief(plain)===brief(run(st,good,Z)),st.id+' ordinary bush as before',brief(plain));
 ok(run(st,good,{...Z,crop:8}).harvest===Math.round(plain.harvest*1.08),'crop');const q=run(st,good,{...Z,speed:5});ok(q.days<plain.days*.97&&q.days>plain.days*.93,'speed',(q.days/plain.days).toFixed(3));
 const heat=run(st,t('heat')),hard=run(st,t('heat'),{...Z,hardy:20}),soft=run(st,t('heat'),{...Z,hardy:-20});ok(hard.harvest>heat.harvest+2&&soft.harvest<heat.harvest-2,'hardy in the heat',[soft,heat,hard].map(brief).join(' '));
 const cold=run(st,t('cold')),hc=run(st,t('cold'),{...Z,hardy:20});ok(hc.harvest>cold.harvest+2,'hardy in the cold',[cold,hc].map(brief).join(' '));
 const dry=run(st,t('dry')),thr=run(st,t('dry'),{...Z,thrift:12});ok(thr.outcome==='ripe'&&(dry.outcome!=='ripe'||thr.days<dry.days),'thrift without water',[dry,thr].map(brief).join(' '));
 ok(run(st,t('poor')).harvest<plain.harvest-10,'poor food is a trial',brief(run(st,t('poor'))));
 const f=B.explainBush(st,t('heat'),{crop:3,speed:0,hardy:12,thrift:-5});ok(f.length===3&&f.every(x=>x.text&&x.result),'every trait explained',f.map(x=>x.text+' – '+x.result).join('; '))}
{const one=ids[0],r=[run(one,B.createTrial(one,'good')),run(one,B.createTrial(one,'good'),{...Z,crop:2})];ok(eq(L.findWinners(r),[0,1])&&eq(L.findWinners(r,0,1.01),[1]),'small difference counts for bushes')}
// все сорта: крайние характеры ничего не ломают
let bad=[],slow=0;const best={crop:14,speed:8,hardy:35,thrift:21},worst={crop:-14,speed:-8,hardy:-35,thrift:-21};
for(const st of getAllStrains())for(const n of [best,worst]){const t=performance.now(),r=run(st,L.getIdealSetup(st),n);slow=Math.max(slow,performance.now()-t);if(r.outcome!=='ripe'||!(r.harvest>=70&&r.harvest<=114)||!(r.quality<=100))bad.push(st.id+' '+brief(r))}
ok(!bad.length,'extreme characters grow under good care',bad.slice(0,6).join('; '));console.log('INFO slowest',slow.toFixed(0));
// журнал, книга, ссылка
const st=ids[0],plan=P.createBushPlan(st,[P.getOrdinaryBush(st),{name:'Куст 1',nature:best}]),book={laws:{flood:['x']},right:2,total:3},note={strainId:st.id,factor:'watering',values:[],bushes:plan.bushes,setup:plan.base,isRight:true,results:[]};
ok(eq(S.studyNote(book,[],note),{book,opened:[],proved:[],isRepeat:false}),'discoveries untouched');ok(H.encodePlan(plan)===null&&H.encodePlan({...plan,bushes:undefined,values:[1,2]})!==null,'own clone is not in the link');
ok(P.getOrdinaryBush({...st,own:{bred:best}}).nature===best,'selected line starts from its level');
ok(B.describeTrial(st,B.createTrial(st,'good')).includes('любит')&&/полив раз в 6 дн/.test(B.describeTrial(st,B.createTrial(st,'dry'))),'conditions in words',B.describeTrial(st,B.createTrial(st,'heat')));
console.log('failures',fail);await s.close();process.exit(fail?1:0);
