import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};const out=console.log;console.log=console.warn=()=>{};
const RD=Date;let now=new RD(2026,5,10,12).getTime();globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now)}};globalThis.Date.now=()=>now;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/flood',logLevel:'error'});
const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,P=(await L('/src/store/plantStore.ts')).usePlantStore,U=(await L('/src/utils/growthCalculator.ts')).updatePlants,{EQUIPMENT_SHOP:E}=await L('/src/config/equipment/index.ts'),A=await L('/src/utils/air.ts'),N=await L('/src/utils/nutrition.ts'),W=await L('/src/utils/weather.ts'),C=await L('/src/utils/climateLog.ts'),{calculateQuality:Q}=await L('/src/utils/qualityCalculator.ts'),{getGrowthSpeed:V}=await L('/src/utils/growthTime.ts'),Li=await L('/src/utils/lighting.ts');
let bad=0;const ok=(c,t,x='')=>{if(!c)bad++;out((c?'ok   ':'FAIL ')+t+' '+x)};const f=(v,d=2)=>v.toFixed(d);
const all=Object.values(E).flat(),init=G.getInitialState();
const setup=({hour=12,box='box-growbox-medium',gear={},strain='weed-blue-dream',n=1,set={},climate={temperature:24,humidity:60,co2:420},season='spring',day=3,plant={}}={})=>{now=new RD(2026,5,10,hour).getTime();G.setState(init,true);P.setState({plants:[]});const ids=[box,...Object.values(gear)];
 G.setState(x=>({season,day,climate:{...climate},externalTemperature:22,profile:{...x.profile,level:50,experience:1e7},inventory:[...x.inventory,{id:strain,name:'x',type:'seed',quantity:30},...ids.map(id=>({id,type:'equipment',name:id,quantity:20,equipment:all.find(e=>e.id===id)}))].map(i=>i.id==='pot-small'?{...i,quantity:30}:i),selectedEquipment:{...x.selectedEquipment,boxId:box,potId:'pot-small',...gear,co2Remaining:24,...set}}));
 for(let i=0;i<n;i++)P.getState().plantSeed(day,strain);P.setState(x=>({plants:x.plants.map(p=>({...p,growthDays:p.seedDurationDays+p.sproutDurationDays+2,stage:'vegetative',...plant}))}))};
const go=(sec,step=1,hold)=>{for(let t=0;t<sec;t+=step){now+=step*1000;if(hold)G.setState(x=>({climate:{...hold,at:now-1000*step}}));P.setState({plants:U(P.getState().plants)})}};const p0=()=>P.getState().plants[0],eq=()=>G.getState().selectedEquipment;
// перелив
{const F=await L('/src/utils/flooding.ts'),D=await L('/src/utils/plantNeeds.ts'),FR=await L('/src/components/Art/plantFrames.ts');const air={temperature:24,humidity:58,co2:420};
const wet=(o={})=>{setup({strain:'tomato-de-barao',climate:air,plant:{health:100,waterLevel:100,...o.plant},...o});G.setState({tutorialDone:o.done??['plant','water']});};
const pour=()=>{G.getState().refillTank();return P.getState().waterPlant(p0().plantId)};
const life=(k,step=1,o)=>{wet(o);for(let i=0;i<k;i++)pour();const fl=p0().flood;let low=100;for(let t=0;t<960;t+=step){go(step,step,air);low=Math.min(low,p0().health)}return {fl,low,end:p0().health,left:p0().flood}};
wet({plant:{waterLevel:35}});pour();ok(p0().flood===0,'thirsty plant is never flooded');wet({plant:{waterLevel:75}});pour();ok(p0().flood===0,'up to 75% is safe');
const r=[1,2,3].map(k=>life(k));out('     ',r.map(x=>`flood ${f(x.fl,0)} lowest ${f(x.low,0)} end ${f(x.end,0)}`).join(' | '));ok(r[0].low>90&&r[1].low<70&&r[1].low>20&&r[2].low<12,'one mistake is light, three nearly kill');
ok(r[1].end>r[1].low+3&&r[1].left===0,'dried plant recovers');
wet();for(let i=0;i<3;i++)pour();go(60,1,air);pour();go(60,1,air);pour();let t=0;while(p0().health>0&&t<900){go(5,1,air);t+=5}ok(p0().health===0,'keeps pouring = dead',`after ${t+120}s`);
ok(D.getPlantNeed(p0())?.kind==='dead'&&!pour()&&P.getState().fertilizePlant(p0().plantId)==='empty'&&P.getState().harvest(p0().plantId)==null,'dead: badge, no care, no harvest');go(120,1,air);ok(p0().health===0&&!D.isAsleep(p0()),'dead stays dead');P.getState().removePlant(p0().plantId);ok(!p0(),'can be removed');
{const a=life(2),b=life(2,60),c=life(2,960);ok(Math.abs(a.low-b.low)<6&&Math.abs(a.low-c.end)<8,'same harm open or closed',[a.low,b.low,c.end].map(x=>f(x,0)).join(' '))}
{const d=['substrate-soil-basic'].concat([]);const x=F.dryFlood(100,300,undefined,1),y=F.dryFlood(100,300,undefined,1.5);ok(y<x,'dry air dries faster',`${f(x,0)} ${f(y,0)}`)}
wet({done:['plant']});pour();ok(!p0().flood,'tutorial pour is not punished');
wet();pour();let n=D.getPlantNeed(p0());ok(n?.kind==='flood','badge: flooded',n?.label);const look=x=>FR.getPlantFrame({variety:'tomato',stage:'vegetative',progress:90,health:100,water:100,...x});
ok(look({flood:55}).layers.some(l=>l.name.endsWith('-y'))&&look({flood:80}).base.endsWith('-d')&&!look({}).base.endsWith('-d'),'leaves yellow, then droop');
wet();const v0=V(p0());for(let i=0;i<2;i++)pour();ok(V(p0())<.8*v0,'flooded grows slower',f(V(p0())/v0));
wet({plant:{salts:60}});P.getState().flushPlant(p0().plantId);ok(!p0().flood,'flush does not flood');
{const A2=all.filter(e=>/^auto-water/.test(e.id)).map(e=>e.id);let worst=0;for(const id of A2)for(const w of [79,30,100]){wet({plant:{waterLevel:w},gear:{autoWaterId:id}});G.setState(x=>({selectedEquipment:{...x.selectedEquipment,autoWaterEnabled:true,autoWaterInterval:1}}));for(let t=0;t<300;t+=5){go(5,5,air);G.getState().refillTank();worst=Math.max(worst,p0().flood??0)}}ok(worst===0,'auto watering never floods',A2.join(' '))}
// обычный игрок: полив по капле, вдобавок нетерпеливый с одним лишним поливом
{wet({plant:{waterLevel:100}});let low=100;for(let t=0;t<1500;t+=2){go(2,2,air);if(D.getPlantNeed(p0())?.kind==='water')pour();low=Math.max(low===100?0:low,p0().flood??0)}ok(!p0().flood&&low<=0,'watering by the drop is safe')}}
out('fails',bad);await s.close();process.exit(0);
