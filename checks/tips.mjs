// Подсказки друзей: что видит гость, чему учится, что узнаёт хозяин
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};const out=console.log;console.log=console.warn=()=>{};
const RD=Date;let now=new RD(2026,5,10,12).getTime();globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now)}};globalThis.Date.now=()=>now;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/tips',logLevel:'error'});
const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,P=(await L('/src/store/plantStore.ts')).usePlantStore,U=(await L('/src/utils/growthCalculator.ts')).updatePlants,{EQUIPMENT_SHOP:E}=await L('/src/config/equipment/index.ts'),A=await L('/src/utils/air.ts'),N=await L('/src/utils/nutrition.ts'),W=await L('/src/utils/weather.ts'),C=await L('/src/utils/climateLog.ts'),{calculateQuality:Q}=await L('/src/utils/qualityCalculator.ts'),{getGrowthSpeed:V}=await L('/src/utils/growthTime.ts'),Li=await L('/src/utils/lighting.ts');
let bad=0;const ok=(c,t,x='')=>{if(!c)bad++;out((c?'ok   ':'FAIL ')+t+' '+x)};const f=(v,d=2)=>v.toFixed(d);
const all=Object.values(E).flat(),init=G.getInitialState();
const setup=({hour=12,box='box-growbox-medium',gear={},strain='weed-blue-dream',n=1,set={},climate={temperature:24,humidity:60,co2:420},season='spring',day=3,plant={}}={})=>{now=new RD(2026,5,10,hour).getTime();G.setState(init,true);P.setState({plants:[]});const ids=[box,...Object.values(gear)];
 G.setState(x=>({season,day,climate:{...climate},externalTemperature:22,profile:{...x.profile,level:50,experience:1e7},inventory:[...x.inventory,{id:strain,name:'x',type:'seed',quantity:30},...ids.map(id=>({id,type:'equipment',name:id,quantity:20,equipment:all.find(e=>e.id===id)}))].map(i=>i.id==='pot-small'?{...i,quantity:30}:i),selectedEquipment:{...x.selectedEquipment,boxId:box,potId:'pot-small',...gear,co2Remaining:24,...set}}));
 for(let i=0;i<n;i++)P.getState().plantSeed(day,strain);P.setState(x=>({plants:x.plants.map(p=>({...p,growthDays:p.seedDurationDays+p.sproutDurationDays+2,stage:'vegetative',...plant}))}))};
const go=(sec,step=1,hold)=>{for(let t=0;t<sec;t+=step){now+=step*1000;if(hold)G.setState(x=>({climate:{...hold,at:now-1000*step}}));P.setState({plants:U(P.getState().plants)})}};const p0=()=>P.getState().plants[0],eq=()=>G.getState().selectedEquipment;
const {findTroubles:T}=await L('/src/utils/exam.ts'),{AILMENTS:AL}=await L('/src/data/ailments.ts');
const has=id=>T(p0(),eq()).includes(id);const pl=o=>P.setState(x=>({plants:x.plants.map(p=>({...p,...o}))}));const set=o=>G.setState(x=>({selectedEquipment:{...x.selectedEquipment,...o}}));
const give=(...ids)=>G.setState(x=>({inventory:[...x.inventory,...ids.map(id=>({id,type:all.find(e=>e.id===id)?.type==='helper'||E.treatments.some(t=>t.id===id)?'treatment':'equipment',name:id,quantity:20,equipment:all.find(e=>e.id===id)}))]}));
const SEASON={spring:3,summer:10,autumn:17,winter:24};
/** Живой климат: час и сезон держатся, вода у растений ровная */
const live=(sec,{step=15,keep={waterLevel:70}}={})=>{const from=now;for(let t=0;t<sec;t+=step){now+=step*1000;if(now-from>1.7e6)G.setState(x=>({climate:{...x.climate,at:x.climate.at-0}}));P.setState({plants:U(P.getState().plants.map(p=>({...p,...keep})))})}};
const start=(season,hour,{n=1,strain='weed-blue-dream',box='box-growbox-medium',gear={},set:st={},...rest}={})=>setup({season,day:SEASON[season],hour,n,strain,box,gear,set:{timerOnHour:8,timerOffHour:20,humidifierWater:99,tankWater:99,...st},plant:{waterLevel:70,nitrogen:80,phosphorus:80,potassium:80,nutrition:90},...rest});
const air=()=>{const c=G.getState().climate;return `${f(c.temperature,1)}° ${f(c.humidity,0)}%`};
const F=(await L('/src/store/friendsStore.ts')).useFriendsStore,X={...await L('/src/utils/exam.ts'),...await L('/src/utils/examText.ts')},{takeTips:TT}=await L('/src/hooks/useFriendTips.ts'),{checkExams:check}=await L('/src/hooks/useLearning.ts'),{TROUBLES:TR}=await L('/src/data/knowledge.ts'),fs=await import('fs');
const g=()=>G.getState(),n=t=>g().practice[t]?.count??0,day=d=>{now=new RD(2026,5,10+d,12).getTime()};
start('spring',12);const id=p0().plantId;ok(/^[\w-]{1,64}$/.test(id),'сервер примет номер растения',id);
{const src=fs.readFileSync((process.env.BACKEND_DIR??root+'/../plant-simulator-backend')+'/src/tips.ts','utf8'),list=[.../TROUBLES = \[([^\]]*)/.exec(src)[1].matchAll(/'(\w+)'/g)].map(x=>x[1]);ok(JSON.stringify(list.sort())===JSON.stringify(Object.keys(TR).sort()),'сервер знает те же беды, что игра',list.length)}
// Гость учится
ok(g().learnFromFriend('pests')&&n('pests')===1,'подсказка другу – шаг знаний');ok(!g().learnFromFriend('pests')&&n('pests')===1,'не чаще раза в день');for(const d of [1,2,3,4]){day(d);g().learnFromFriend('pests')}ok(n('pests')===3,'не больше трёх');
// Хозяин
start('spring',12);const pid=p0().plantId,tip=(i,t,p=pid)=>({id:i,plantId:p,trouble:t,friendName:'Маша'});pl({diseases:['aphids']});
ok(TT([tip(5,'aphids'),tip(6,'hot'),tip(7,'aphids','чужой')]).map(t=>t.id).join()==='5','сообщаем только о том, что ещё болит');ok(TT([tip(5,'aphids'),tip(7,'aphids')]).length===0&&g().tipSeen===7,'и только один раз');
ok(X.isMystery(p0(),'aphids',g()),'подсказка сама причину не раскрывает');g().setExam(pid,'aphids',true);pl({diseases:[]});check(P.getState().plants);ok(n('pests')===1,'с подсказкой друга хозяин тоже учится');
// Связь с сервером
{let sent;globalThis.Telegram={WebApp:{initData:'x'}};globalThis.fetch=async(u,o)=>{sent=[u,o];return new Response(JSON.stringify({result:'sent',friends:[],gifts:[],helps:[],helpsLeft:5,tips:[],tipsLeft:4}),{status:200,headers:{'content-type':'application/json'}})};let r;try{r=await F.getState().tip(3,1,'hot')}catch(e){r=e.message}ok(r==='sent'&&/friends\/3\/tip$/.test(sent?.[0])&&sent[1].body==='{"plant":1,"trouble":"hot"}'&&F.getState().info.tipsLeft===4,'подсказка уходит на сервер',String(r))}
out(bad?'failures '+bad:'failures 0');await s.close();process.exit(bad?1:0);
