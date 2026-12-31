// Книга открытий: каждый закон можно и увидеть, и проверить на другом сорте, уроки открывают то, что обещают, прогнозы считаются честно
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/book',logLevel:'error',esbuild:{jsx:'automatic'}});
let bad=0;const ok=(c,n,x='')=>{if(!c)bad++;console.log(c?'PASS':'FAIL',n,x)};const I=p=>s.ssrLoadModule(p),J=JSON.stringify;
const L=await I('/src/utils/lab.ts'),T=await I('/src/data/labText.ts'),R=await I('/src/config/seeds/registry.ts'),B=await I('/src/data/labBook.ts'),C=await I('/src/data/labCare.ts'),S=await I('/src/utils/labStudy.ts'),P=await I('/src/utils/labPlan.ts'),H=await I('/src/utils/labShare.ts');
const row=(r,value)=>({value,harvest:r.harvest,days:r.days,outcome:r.outcome,scent:r.scent}),memo=new Map();
const run=(st,f,v)=>{const k=st.id+f+v;if(!memo.has(k))memo.set(k,row(L.runLab(st,{...L.getIdealSetup(st),[f]:v}),v));return memo.get(k)};
const note=(st,f,vals,isRight=null)=>({strainId:st.id,factor:f,values:vals,isRight,results:vals.map(v=>run(st,f,v)).map(({value,...r})=>r)});
ok(new Set(B.DISCOVERIES.map(d=>d.id)).size===33&&B.DISCOVERIES.every(d=>R.findStrain(d.strainId)&&!!d.idea===!!d.isShownByCare&&!!d.isShown===!d.idea),'33 закона, сорта есть');
const lost=[],usual=[];for(const d of B.DISCOVERIES){const a=P.createBookPlan(d),b=P.createBookPlan(d,d.strainId);ok(a.strain.id===d.strainId&&b.strain.id!==a.strain.id,d.id+': проверка на другом сорте',b.strain.id);
 for(const pl of [a,b]){const st=pl.strain;let how=null;
  if(d.idea){const rows=pl.plans.map(c=>row(L.runCare(st,c),0));if(B.findLaws(st,'watering',rows,{plans:pl.plans,ideal:L.getIdealCare(st)}).includes(d.id))how='сразу'}
  else{const f=T.findFactor(d.factor);if(B.findLaws(st,d.factor,pl.values.map(v=>run(st,d.factor,v))).includes(d.id))how='сразу';else{let vs=[];for(let v=f.min;v<=f.max+1e-9;v+=f.step)vs.push(+v.toFixed(1));if(vs.length>16)vs=vs.filter((_,i)=>i%2===0||i===vs.length-1);
   for(let i=0;i<vs.length&&!how;i++)for(let j=0;j<i&&!how;j++)if(B.findLaws(st,d.factor,[run(st,d.factor,vs[j]),run(st,d.factor,vs[i])]).includes(d.id))how=vs[j]+' и '+vs[i]}}
  if(!how)lost.push(d.id+' '+st.id);if(how!=='сразу')usual.push(d.id+': '+how)}}
ok(!lost.length,'каждый закон можно открыть и проверить',lost.join('; '));console.log('   надо подобрать самому:',usual.join('; '));
for(const l of T.LESSONS){const got=S.studyNote({laws:{},right:0,total:0},[],note(R.findStrain(l.strainId),l.factor,l.values)).opened;ok(J([...got].sort())===J([...S.LESSON_LAWS[l.id]].sort()),'урок '+l.id,got.join())}
// Законы не открываются там, где сравнивать не с чем, и на одинаковых растениях
{const st=R.findStrain('tomato-cherny-prince');ok(!B.findLaws(st,'temperature',[run(st,'temperature',8),run(st,'temperature',42)]).length,'оба погибли – закона нет');ok(!B.findLaws(st,'watering',[run(st,'watering',0),run(st,'watering',0)]).length,'одинаковые растения ничего не доказывают')}
// Прогнозы
{const a=R.findStrain('tomato-cherny-prince'),b=R.findStrain('pepper-california-wonder'),e={laws:{},right:0,total:0},n1=note(a,'feed',[0,100,250],true),x=S.studyNote(e,[],n1);
 ok(x.opened.includes('burn')&&!x.proved.length&&x.book.right===1,'первый опыт открывает');
 let y=S.studyNote(x.book,[n1],{...n1,values:[250,0,100],results:[2,0,1].map(i=>n1.results[i])});ok(y.isRepeat&&!y.proved.length&&y.book.total===1,'повтор в другом порядке не засчитан');
 y=S.studyNote(x.book,[n1],note(a,'feed',[0,100,300],true));ok(!y.proved.length&&y.book.total===2,'на том же сорте закон не проверить');
 y=S.studyNote(x.book,[n1],note(b,'feed',[0,100,300],false));ok(!y.proved.length&&y.book.right===1&&y.book.total===2,'ошибся – не проверен');
 y=S.studyNote(x.book,[n1],note(b,'feed',[0,100,300],null));ok(!y.proved.length&&y.book.total===1,'без прогноза – не проверен');
 y=S.studyNote(x.book,[n1],note(b,'feed',[0,100,300],true));ok(y.proved.includes('burn')&&y.book.laws.burn.join()===a.id+','+b.id&&x.book.laws.burn.length===1,'сбылось на другом сорте – проверен')}
// Старые сохранения и хранилище
{const {useGameStore:G}=await I('/src/store/gameStore.ts');ok(G.getState().labBook===null&&J(S.readBook(G.getState()).laws)==='{}','новый игрок: книга пуста');
 const all=T.LESSONS.map(l=>l.id),b=S.readBook({labBook:null,labLessons:all,labNotes:[]}),st=S.getBookStatus(b);ok(st.opened===18&&st.rank.name==='Наблюдатель'&&st.next.name==='Исследователь','уроки засчитаны тем, кто прошёл их раньше',st.opened);
 const care=C.createCare(R.findStrain('tomato-cherny-prince'),C.CARE_IDEAS[2]),pr=R.findStrain('tomato-cherny-prince'),old={at:1,strainId:pr.id,factor:'watering',values:[],care:H.encodeCare(pr,care),isRight:true,results:care.map(c=>{const r=L.runCare(pr,c);return{outcome:r.outcome,harvest:r.harvest,days:r.days}})};
 ok(S.readBook({labBook:null,labLessons:[],labNotes:[old,{...old,strainId:'own-gone'}]}).laws.stock,'журнал засчитан, удалённый сорт не мешает');
 const x=S.studyNote(S.readBook(G.getState()),[],old);G.getState().addLabNote(old,x.book);ok(G.getState().labBook.laws.stock&&G.getState().labNotes.length===1&&J(G.getState().labBook)===J(x.book),'записано');
 const full={laws:Object.fromEntries(B.DISCOVERIES.map(d=>[d.id,['weed-strawberry-banana-auto','weed-strawberry-banana-auto']])),right:999,total:999};ok(J(full).length<2600&&S.getBookStatus(full).rank.name==='Агроном'&&!S.getBookStatus(full).next,'полная книга мала для сохранения',J(full).length);
 ok(S.getBookStatus({laws:{old:['x','y'],flood:['x']},right:0,total:0}).opened===1,'незнакомый закон не считается')}
await s.close();process.exit(bad?1:0);
