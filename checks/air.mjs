import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};const out=console.log;console.log=console.warn=()=>{};
const RD=Date;let now=new RD(2026,5,10,12).getTime();globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now)}};globalThis.Date.now=()=>now;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/air',logLevel:'error'});
const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,P=(await L('/src/store/plantStore.ts')).usePlantStore,U=(await L('/src/utils/growthCalculator.ts')).updatePlants,{EQUIPMENT_SHOP:E}=await L('/src/config/equipment/index.ts');
const all=Object.values(E).flat();const init=G.getInitialState();
const run=(name,{box,gear={},n=0,start={temperature:24,humidity:60,co2:1000},sec=1800,season='spring',day=3,set={},co2Left=100})=>{now=new RD(2026,5,10,12).getTime();G.setState(init,true);P.setState({plants:[]});
 const ids=[box,...Object.values(gear)].filter(Boolean);G.setState(x=>({season,day,climate:{...start},externalTemperature:22,profile:{...x.profile,level:50,experience:1e7},inventory:[...x.inventory,{id:'weed-blue-dream',name:'x',type:'seed',quantity:30},...ids.map(id=>({id,type:'equipment',name:id,quantity:20,equipment:all.find(e=>e.id===id)}))].map(i=>i.id==='pot-small'?{...i,quantity:30}:i),selectedEquipment:{...x.selectedEquipment,boxId:box,potId:'pot-small',...gear,co2Remaining:co2Left,humidifierWater:12,...set}}));
 for(let i=0;i<n;i++)P.getState().plantSeed(day,'weed-blue-dream');P.setState(x=>({plants:x.plants.map(p=>({...p,growthDays:(p.seedDurationDays+p.sproutDurationDays)+5,waterLevel:80}))}));
 const log=[];for(let i=1;i<=sec;i++){now+=1000;P.setState({plants:U(P.getState().plants)});P.setState(x=>({plants:x.plants.map(p=>({...p,waterLevel:80}))}));if([60,300,900,1800].includes(i)){const c=G.getState().climate;log.push(`${i}s ${c.temperature.toFixed(1)}° ${c.humidity.toFixed(0)}% ${c.co2.toFixed(0)}`)}}
 out(name.padEnd(46),log.join(' | '))};
const ex='vent-exhaust-medium',GB='box-growbox-medium';
run('growbox, exhaust, CO2 from 1000, no plants',{box:GB,gear:{exhaustId:ex}});
run('growbox closed, no plants',{box:GB});
run('growbox closed, 6 plants',{box:GB,n:6});
run('growbox, exhaust, 6 plants',{box:GB,n:6,gear:{exhaustId:ex}});
run('growbox, exhaust, 6 plants, led-t3',{box:GB,n:6,gear:{exhaustId:ex,lightId:'led-t3'},set:{lightManualOverride:'on'}});
run('growbox closed, 6 plants, hps-t3',{box:GB,n:6,gear:{lightId:'hps-t3'},set:{lightManualOverride:'on'}});
run('growbox, exhaust, 6 plants, hps-t3',{box:GB,n:6,gear:{exhaustId:ex,lightId:'hps-t3'},set:{lightManualOverride:'on'}});
run('growbox, exhaust, CO2 off, generator',{box:GB,n:6,gear:{exhaustId:ex,co2GeneratorId:'co2-bag'},set:{co2Mode:'off'}});
run('growbox, exhaust, CO2 auto no sensor',{box:GB,n:6,start:{temperature:24,humidity:60,co2:420},gear:{exhaustId:ex,co2GeneratorId:'co2-bag'},set:{co2Mode:'auto'}});
run('growbox, exhaust, CO2 on',{box:GB,n:6,start:{temperature:24,humidity:60,co2:420},gear:{exhaustId:ex,co2GeneratorId:'co2-bag'},set:{co2Mode:'on'}});
const ctl={climateControllerId:'climate-pro',sensorTempId:E.sensors.find(x=>x.type==='temperature').id,sensorHumidityId:E.sensors.find(x=>x.type==='humidity').id,sensorCo2Id:E.sensors.find(x=>x.type==='co2').id,variableExhaustId:'vexhaust-medium',humidifierId:'humidifier-5l',co2GeneratorId:'co2-cylinder'};
const auto={exhaustMode:'auto',humidifierMode:'auto',co2Mode:'auto'};
for(const [season,day] of [['spring',3],['summer',10],['winter',24]]){run('full auto growbox-M '+season,{box:GB,n:6,gear:ctl,set:auto,season,day});run('full auto growbox-M hot lamp '+season,{box:GB,n:6,gear:{...ctl,lightId:'hps-t3'},set:{...auto,lightManualOverride:'on'},season,day});run('full auto growbox-XL '+season,{box:'box-growbox-xl',n:14,gear:{...ctl,variableExhaustId:'vexhaust-large',coolerId:'cooler-large'},set:auto,season,day});run('full auto greenhouse-L '+season,{box:'box-greenhouse-large',n:16,gear:ctl,set:auto,season,day});run('open ground '+season,{box:'box-open',n:3,season,day,start:{temperature:24,humidity:60,co2:420}})}
run('greenhouse-S closed, 8 plants',{box:'box-greenhouse-small',n:8});run('greenhouse-S exhaust, 8 plants',{box:'box-greenhouse-small',n:8,gear:{exhaustId:ex}});run('orangery exhaust large, 20 plants',{box:'box-greenhouse-orangery',n:20,gear:{exhaustId:'vent-exhaust-large'}});run('growbox-S + fan only, 4 plants',{box:'box-growbox-small',n:4,gear:{fanId:'vent-fan-medium'}});run('growbox-S vario off',{box:'box-growbox-small',n:4,gear:{variableExhaustId:'vexhaust-small'},set:{exhaustMode:'off'}});run('growbox-S vario on',{box:'box-growbox-small',n:4,gear:{variableExhaustId:'vexhaust-small'},set:{exhaustMode:'on'}});
await s.close();process.exit(0);
