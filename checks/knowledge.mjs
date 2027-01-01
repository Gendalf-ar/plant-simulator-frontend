// Знания: ступени, осмотр растения, зачёт за помощь и прогноз, который сверяется с самим садом
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};const out=console.log;console.log=console.warn=()=>{};
const RD=Date;let now=new RD(2026,5,10,12).getTime();globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now)}};globalThis.Date.now=()=>now;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/knowledge',logLevel:'error'});
const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,P=(await L('/src/store/plantStore.ts')).usePlantStore,U=(await L('/src/utils/growthCalculator.ts')).updatePlants,{EQUIPMENT_SHOP:E}=await L('/src/config/equipment/index.ts'),A=await L('/src/utils/air.ts'),N=await L('/src/utils/nutrition.ts'),W=await L('/src/utils/weather.ts'),C=await L('/src/utils/climateLog.ts'),{calculateQuality:Q}=await L('/src/utils/qualityCalculator.ts'),{getGrowthSpeed:V}=await L('/src/utils/growthTime.ts'),Li=await L('/src/utils/lighting.ts');
let bad=0;const ok=(c,t,x='')=>{if(!c)bad++;out((c?'ok   ':'FAIL ')+t+' '+x)};const f=(v,d=2)=>v.toFixed(d);
const all=Object.values(E).flat(),init=G.getInitialState();
const setup=({hour=12,box='box-growbox-medium',gear={},strain='weed-blue-dream',n=1,set={},climate={temperature:24,humidity:60,co2:420},season='spring',day=3,plant={}}={})=>{now=new RD(2026,5,10,hour).getTime();G.setState(init,true);P.setState({plants:[]});const ids=[box,...Object.values(gear)];
 G.setState(x=>({season,day,climate:{...climate},externalTemperature:22,profile:{...x.profile,level:50,experience:1e7},inventory:[...x.inventory,{id:strain,name:'x',type:'seed',quantity:30},...ids.map(id=>({id,type:'equipment',name:id,quantity:20,equipment:all.find(e=>e.id===id)}))].map(i=>i.id==='pot-small'?{...i,quantity:30}:i),selectedEquipment:{...x.selectedEquipment,boxId:box,potId:'pot-small',...gear,co2Remaining:24,...set}}));
 for(let i=0;i<n;i++)P.getState().plantSeed(day,strain);P.setState(x=>({plants:x.plants.map(p=>({...p,growthDays:p.seedDurationDays+p.sproutDurationDays+2,stage:'vegetative',...plant}))}))};
const go=(sec,step=1,hold)=>{for(let t=0;t<sec;t+=step){now+=step*1000;if(hold)G.setState(x=>({climate:{...hold,at:now-1000*step}}));P.setState({plants:U(P.getState().plants)})}};const p0=()=>P.getState().plants[0],eq=()=>G.getState().selectedEquipment;
const K=await L('/src/data/knowledge.ts'),{DETAILS:D}=await L('/src/data/troubles.ts'),{DISCOVERIES}=await L('/src/data/labBook.ts'),{PATIENTS}=await L('/src/data/patients.ts'),X={...await L('/src/utils/exam.ts'),...await L('/src/utils/examText.ts')},Z=await L('/src/utils/knowledge.ts'),{getForecast:F}=await L('/src/utils/forecast.ts'),{checkExams:check}=await L('/src/hooks/useLearning.ts'),{getAllStrains}=await L('/src/config/seeds/registry.ts'),PN=await L('/src/utils/plantNeeds.ts'),{getTodo}=await L('/src/utils/todo.ts'),{getFingerprint:FP}=await L('/src/utils/saveSync.ts');
const g=()=>G.getState(),good={temperature:24,humidity:60,co2:420},find=(o={},sel={})=>X.findTroubles({...p0(),...o},{...eq(),...sel});
// данные
{const laws=new Set(DISCOVERIES.map(d=>d.id)),sick=new Set(PATIENTS.map(p=>p.id));ok(K.THEMES.every(t=>t.laws.every(l=>laws.has(l))&&t.patients.every(p=>sick.has(p))),'every law and patient exists');
 ok(PATIENTS.every(p=>K.THEMES.filter(t=>t.patients.includes(p.id)).length===1),'every patient teaches one theme');
 const ids=Object.keys(K.TROUBLES);ok(ids.length===16&&ids.every(i=>D[i])&&Object.keys(D).length===16,'every trouble has details');
 ok(ids.every(i=>D[i].similar.length===2&&D[i].similar.every(o=>o!==i&&K.TROUBLES[o])),'similar causes are other causes');
 ok(ids.every(i=>!K.TROUBLES[i].sign.includes(K.TROUBLES[i].cause)&&D[i].signs.length===2),'sign does not name the cause');
 ok(ids.every(i=>['a1','b22','c333'].every(p=>{const o=X.getOptions(p,i,[i]);return o.length===3&&o.includes(i)&&new Set(o).size===3})),'right answer is always offered');
 ok(!X.getOptions('a','hot',['hot','dry']).includes('dry'),'another real trouble is not a wrong answer')}
// ступени
{const n={labBook:null,labRescued:[],practice:{},labCases:{}},st=(o,t='water')=>Z.getKnowledge({...n,...o},t);
 ok(st({}).step===0&&st({}).left===1,'newcomer');ok(st({labBook:{laws:{flood:['x']}}}).step===1,'one law');ok(st({labBook:{laws:{flood:['x','y'],drought:['x']}}}).step===2,'proved law');ok(st({labRescued:['aphids']},'pests').step===1,'patient');
 const all={laws:Object.fromEntries(DISCOVERIES.map(d=>[d.id,['x','y']]))};ok(K.THEMES.every(t=>st({labBook:all},t.id).step===3&&st({labBook:all},t.id).left===null),'lab alone is enough for every theme');
 ok(st({labCases:{care:{wrong:[0],isSolved:true}}}).step===1&&st({labCases:{care:{wrong:[0]}}}).step===0,'solved case');
 ok(st({practice:{air:{count:3,day:''}}},'air').step===2,'garden alone gives understanding, not foresight');
 ok(Z.findGrown(n,{...n,labRescued:['cold']}).map(x=>x.id+x.step).join()==='air1','new step is noticed')}
// осмотр
{setup({climate:good,plant:{health:100,waterLevel:70}});go(2);ok(find().length===0,'healthy plant',find().join());
 const T={flood:{flood:50},dry:{waterLevel:20},hungry:{nitrogen:10},salty:{salts:80},hot:{temperature:45},cold:{temperature:8},damp:{humidity:99},arid:{humidity:10},aphids:{diseases:['aphids']}};
 for(const [id,o] of Object.entries(T))ok(find(o)[0]===id,'sees '+id,find(o).join());
 ok(find({},{lightId:'led-t7',timerId:'timer-basic',timerOnHour:8,timerOffHour:13}).includes('dark'),'sees dark');ok(!find({isPhotoperiod:true},{lightId:'led-t7',timerId:'timer-basic',timerOnHour:8,timerOffHour:20}).includes('dark'),'short day for bloom is not darkness');ok(find({isPhotoperiod:true,progress:100},{lightId:'led-t7',timerId:'timer-basic',timerOnHour:6,timerOffHour:0}).includes('longday'),'sees long day');
 ok(find({nitrogen:40,phosphorus:40,potassium:40},{tankNPK:{n:100,p:50,k:100},tankPH:9}).includes('ph'),'sees ph');
 ok(find({health:0,flood:90}).length===0&&find({stage:'fruiting',progress:100,waterLevel:5}).length===0,'dead and ripe are not examined');ok(!find({diseases:['aphids'],helped:['aphids']}).includes('aphids'),'helpers already work');
 const odd=[];for(const s of getAllStrains()){const i=s.idealConditions,o={strainId:s.id,variety:s.category,temperature:(i.tempMin+i.tempMax)/2,humidity:(i.humidityMin+i.humidityMax)/2};if(find(o).length)odd.push(s.id+':'+find(o))}ok(!odd.length,'every strain is well in its own climate',odd.slice(0,5).join(' '))}
// загадка
{const ill={...p0(),diseases:['aphids'],pests:{aphids:1},flood:0,waterLevel:70},need=()=>X.blurNeed(ill,PN.getPlantNeed(ill),g());
 ok(X.isMystery(ill,'aphids',g())&&need().kind==='exam'&&!need().label.includes('Тля'),'newcomer sees a sign',need().label);ok(['flood','dry','hungry'].every(i=>!X.isMystery(ill,i,g())),'urgent is never hidden');
 ok(getTodo(g(),[ill],[],now)[0].title==='Осмотрите растение','todo sends to look');g().setExam(ill.plantId,'aphids',false);ok(need().kind==='pest','after the answer the cause is named');ok(X.isMystery({...ill,plantId:'other'},'aphids',g()),'but only for this plant');
 G.setState({exams:{},labRescued:['aphids']});ok(need().label==='Тля','who knows sees the cause')}
// зачёт
{const day=d=>{now=new RD(2026,5,10+d,12).getTime()};setup({climate:good});const id=p0().plantId,ill=on=>P.setState(x=>({plants:x.plants.map(p=>({...p,diseases:on?['aphids']:[]}))})),n=()=>g().practice.pests?.count??0;
 const before=FP(g());ill(1);g().setExam(id,'aphids',true);check(P.getState().plants);ok(n()===0&&Object.keys(g().exams).length===1,'not yet cured');ill(0);check(P.getState().plants);ok(n()===1&&!Object.keys(g().exams).length,'cured = learned');ok(FP(g())!==before,'save notices new knowledge');
 const again=r=>{ill(1);g().setExam(id,'aphids',r);ill(0);check(P.getState().plants)};again(true);ok(n()===1,'once a day');day(1);again(false);ok(n()===1,'hint gives nothing');again(true);day(2);again(true);day(3);again(true);ok(n()===3,'at most three');
 day(4);G.setState({practice:{}});ill(1);g().setExam(id,'aphids',true);P.setState({plants:P.getState().plants.map(p=>({...p,health:0}))});check(P.getState().plants);ok(n()===0&&!Object.keys(g().exams).length,'dead plant teaches nothing');g().setExam('gone','aphids',true);check([]);ok(n()===0&&!Object.keys(g().exams).length,'removed plant is forgotten')}
// прогноз против сада
const mins=t=>{const m=/через (?:(\d+) мин|(минуту)|([\d,]+) ч)/.exec(t);return m?m[1]?+m[1]:m[2]?1:parseFloat(m[3].replace(',','.'))*60:NaN};
const until=(cond,max=3600)=>{let t=0;while(!cond()&&t<max){go(5,5,good);t+=5}return t/60},near=(a,b)=>Math.abs(a-b)<=Math.max(1,b*.25);
for(const strain of ['tomato-de-barao','weed-critical','cucumber-zozulya-f1']){const base={strain,climate:good};
 setup({...base,plant:{waterLevel:90,nutrition:100,nitrogen:95,phosphorus:95,potassium:95}});go(1,1,good);const w=F(p0(),'water'),f0=F(p0(),'food');const real=until(()=>p0().waterLevel<=40);ok(near(mins(w[0]),real),strain+' thirst',w[0]+' real '+real.toFixed(1));ok(w.length===2,'warns not to pour on wet soil',w[1]);
 setup({...base,plant:{waterLevel:90,nutrition:100,nitrogen:95,phosphorus:95,potassium:95}});const hr=until(()=>{P.setState(x=>({plants:x.plants.map(p=>({...p,waterLevel:70}))}));return Math.min(p0().nutrition,p0().nitrogen)<=35},7200);ok(near(mins(f0[0]),hr),strain+' hunger',f0[0]+' real '+hr.toFixed(1));
 setup({...base,plant:{waterLevel:100,flood:60,health:100}});go(1,1,good);const fl=F(p0(),'water')[0],h=p0().health,fr=until(()=>p0().flood<=30),loss=+/ещё (\d+)%/.exec(fl)[1];ok(near(mins(fl),fr)&&Math.abs(loss-(h-p0().health))<=5,strain+' flood',fl+` real ${fr.toFixed(1)} min, ${(h-p0().health).toFixed(0)}%`)}
{const damp={temperature:20,humidity:95,co2:420};setup({strain:'tomato-de-barao',climate:damp,box:'box-growbox-medium',plant:{waterLevel:80,stage:'flowering',progress:5,floweringTriggerDay:0,growthDays:14}});go(1,1,damp);const t=F(p0(),'pests')[0]??'';let s1=0;while(!p0().diseases.length&&s1<1800){go(2,1,damp);s1+=2}ok(t.startsWith(K.TROUBLES[p0().diseases[0]]?.cause)&&near(mins(t),s1/60),'first illness and its time',t+' real '+(s1/60).toFixed(1));
 setup({strain:'tomato-de-barao',climate:good,gear:{fanId:'fan-clip'},plant:{waterLevel:70,health:100}});go(1,1,good);ok(F(p0(),'pests').length===0,'nothing threatens a healthy garden',F(p0(),'pests').join())}
{const cold={temperature:12,humidity:60,co2:420};setup({strain:'weed-skunk-auto',climate:cold,plant:{waterLevel:70}});go(1,1,cold);ok(/задержится/.test(F(p0(),'air')[0]),'cold delays',F(p0(),'air')[0]);go(1,1,good);ok(/не задержится/.test(F(p0(),'air')[0]),'good air does not');
 ok(K.THEMES.every(t=>F({...p0(),health:0},t.id).length===0),'nothing to foresee for the dead')}
out('failures',bad);await s.close();process.exit(bad?1:0);
