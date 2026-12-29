// Какая температура и влажность держится в боксе по временам года
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};const out=console.log;console.log=console.warn=()=>{};
let t=Date.UTC(2026,5,1,12);const RD=Date;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(t)}};globalThis.Date.now=()=>t;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/climate',logLevel:'error'});
const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,U=(await L('/src/utils/growthCalculator.ts')).updatePlants,W=await L('/src/utils/weather.ts'),{EQUIPMENT_SHOP:E}=await L('/src/config/equipment/index.ts');
const cooler=process.argv[3];
for(const box of ['box-open','box-growbox-medium','box-greenhouse-small','box-growbox-xl'])for(const [season,day] of [['spring',3],['summer',10],['autumn',17],['winter',24]])for(const h of [3,14]){t=new RD(2026,5,1,h).getTime();
 const items=[...(cooler?[E.coolers.find(c=>c.id===cooler)]:[])];
 G.setState(x=>({season,day,climate:{temperature:22,humidity:60,co2:600},externalTemperature:20,inventory:items.map(e=>({id:e.id,type:'equipment',name:e.name,quantity:1,equipment:e})),selectedEquipment:{...x.selectedEquipment,boxId:box,coolerId:cooler??null,coolerMode:'on'}}));
 for(let i=0;i<7200;i++)U([]);const g=G.getState();out(box.padEnd(22),season,h+'h','out',W.getOutdoorTemperature(season,day,h).toFixed(0),'room',g.externalTemperature.toFixed(1),'box',g.climate.temperature.toFixed(1),'hum',g.climate.humidity.toFixed(0))}
await s.close();process.exit(0);
