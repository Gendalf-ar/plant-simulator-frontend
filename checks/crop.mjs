// Прогноз урожая: сбывается ли он, если ухаживать так же, и сужается ли с опытом
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};const out=console.log;console.log=console.warn=()=>{};
const RD=Date;let now=new RD(2026,5,10,12).getTime();globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now)}};globalThis.Date.now=()=>now;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/crop',logLevel:'error'});
const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,P=(await L('/src/store/plantStore.ts')).usePlantStore,U=(await L('/src/utils/growthCalculator.ts')).updatePlants,{EQUIPMENT_SHOP:E}=await L('/src/config/equipment/index.ts'),A=await L('/src/utils/air.ts'),N=await L('/src/utils/nutrition.ts'),W=await L('/src/utils/weather.ts'),C=await L('/src/utils/climateLog.ts'),{calculateQuality:Q}=await L('/src/utils/qualityCalculator.ts'),{getGrowthSpeed:V}=await L('/src/utils/growthTime.ts'),Li=await L('/src/utils/lighting.ts');
let bad=0;const ok=(c,t,x='')=>{if(!c)bad++;out((c?'ok   ':'FAIL ')+t+' '+x)};const f=(v,d=2)=>v.toFixed(d);
const all=Object.values(E).flat(),init=G.getInitialState();
const setup=({hour=12,box='box-growbox-medium',gear={},strain='weed-blue-dream',n=1,set={},climate={temperature:24,humidity:60,co2:420},season='spring',day=3,plant={}}={})=>{now=new RD(2026,5,10,hour).getTime();G.setState(init,true);P.setState({plants:[]});const ids=[box,...Object.values(gear)];
 G.setState(x=>({season,day,climate:{...climate},externalTemperature:22,profile:{...x.profile,level:50,experience:1e7},inventory:[...x.inventory,{id:strain,name:'x',type:'seed',quantity:30},...ids.map(id=>({id,type:'equipment',name:id,quantity:20,equipment:all.find(e=>e.id===id)}))].map(i=>i.id==='pot-small'?{...i,quantity:30}:i),selectedEquipment:{...x.selectedEquipment,boxId:box,potId:'pot-small',...gear,co2Remaining:24,...set}}));
 for(let i=0;i<n;i++)P.getState().plantSeed(day,strain);P.setState(x=>({plants:x.plants.map(p=>({...p,growthDays:p.seedDurationDays+p.sproutDurationDays+2,stage:'vegetative',...plant}))}))};
const go=(sec,step=1,hold)=>{for(let t=0;t<sec;t+=step){now+=step*1000;if(hold)G.setState(x=>({climate:{...hold,at:now-1000*step}}));P.setState({plants:U(P.getState().plants)})}};const p0=()=>P.getState().plants[0],eq=()=>G.getState().selectedEquipment;
const K=await L('/src/utils/cropForecast.ts');const {findStrain:FS}=await L('/src/config/seeds/registry.ts');
const know=(id,n)=>G.setState({album:n?{[id]:{harvests:n,bestQuality:80}}:{}});
const widths={};let total=0,hits=[0,0,0,0];const miss=[],tight=[];
const AIR={good:{temperature:24,humidity:62,co2:700},plain:{temperature:26,humidity:55,co2:430},hot:{temperature:33,humidity:40,co2:430}};
const cases=[['tomato-de-barao',{}],['weed-blue-dream',{gear:{lightId:'led-t3',timerId:'timer-basic'},set:{timerOnHour:8,timerOffHour:20}}],['basil-genovese',{}],['pepper-california-wonder',{}],['cucumber-greenhouse',{}]]
 .filter((_,i)=>process.argv[3]===undefined||i===+process.argv[3]).filter(([id])=>FS(id)||out('INFO нет сорта',id));
for(const [strain,o] of cases)for(const [airName,air] of Object.entries(AIR))for(const feedTo of [90,35]){
 setup({strain,season:'spring',day:3,hour:9,...o,plant:{}});const st=FS(strain);let look=[],spent=0;
 const step=Math.max(20,Math.min(60,st.growthMinutes*60/600));
 P.setState(x=>({plants:x.plants.map(p=>({...p,growthDays:p.seedDurationDays+.1,stage:'sprout'}))}));
 for(let i=0;i<4000;i++){let p=p0();if(p.stage==='fruiting'&&p.progress>=100)break;
  if(p.waterLevel<45)P.setState(x=>({plants:x.plants.map(q=>({...q,waterLevel:85}))}));if(Math.min(p.nitrogen,p.phosphorus,p.potassium)<feedTo-25)P.setState(x=>({plants:x.plants.map(q=>({...q,nitrogen:feedTo,phosphorus:feedTo,potassium:feedTo,nutrition:90}))}));
  go(step,step,air);spent+=step;while(spent>=300){spent-=300;G.getState().advanceDay()}p=p0();for(const at of [.35,.6,.85])if((p.growthDays/p.totalDays)>=at&&!look.some(l=>l.at===at)&&p.stage!=='seed'){const row={at};for(const n of [0,1,3,6]){know(strain,n);row[n]=K.getCropForecast(p)}look.push(row)}}
 const p=p0(),pv=P.getState().previewHarvest(p.plantId);if(!pv){ok(false,'созрело',strain+' '+airName+' '+p.stage+' '+f(p.progress,0));continue}
 for(const l of look){const w=n=>l[n].quality[1]-l[n].quality[0];ok(l[0]===null&&l[1]&&l[3]&&l[6]&&(w(1)>w(3)&&w(3)>w(6)||l[1].quality[1]===100||l[1].quality[0]===0),`${strain} ${airName} корм ${feedTo}: прогноз сужается`,`${l.at}: `+[1,3,6].map(n=>l[n].quality.join('–')).join(' | ')+` вышло ${pv.quality}%, ${pv.reward.coins} мон. (${l[6].coins.join('–')})`);
  
  // Земля поначалу сытая сама по себе: пока она не истощилась, скудный уход ещё не виден
  if(feedTo<50&&l.at<.5)continue;total++;[1,3,6].forEach((n,i)=>{const r=l[n];if(pv.quality>=r.quality[0]&&pv.quality<=r.quality[1]&&pv.reward.coins>=r.coins[0]*.985&&pv.reward.coins<=r.coins[1]*1.015)hits[i]++;else if(n===6)miss.push(`${strain}/${airName}/${feedTo}@${l.at}:${r.quality.join('–')}→${pv.quality};${r.coins.join('–')}→${pv.reward.coins} ${r.inSeason}`)})}}
ok(hits[0]/total>.97&&hits[1]/total>.9&&hits[2]/total>=.8,'прогноз сбывается',`из ${total}: пробовали ${hits[0]}, знаком ${hits[1]}, изучен ${hits[2]}`);if(miss.length)out('INFO мимо у изученного:',miss.join('\n'));
setup({strain:'tomato-de-barao'});know('tomato-de-barao',6);const p=p0();ok(K.getCropForecast({...p,stage:'seed'})===null&&K.getCropForecast({...p,health:0})===null&&K.getCropForecast({...p,stage:'fruiting',progress:100})===null,'семени, погибшему и спелому прогноз не нужен');
{G.setState({album:{},labBook:{laws:{heat:['tomato-de-barao']}}});ok(K.getStrainKnowledge(G.getState(),'tomato-de-barao').step===1,'закон из лаборатории засчитан за урожай')}
out(bad?`${bad} плохо`:'прогноз честный');await s.close();process.exit(bad?1:0);
