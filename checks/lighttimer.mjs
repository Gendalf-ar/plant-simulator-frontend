// Таймер света: пустой сад, переход через час включения, индикатор и показания
import {pathToFileURL} from 'url';import {createRequire} from 'module';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=new Date(2026,5,1,19,30).getTime();Date.now=()=>now;const at=(h,mi=0)=>{now=new Date(2026,5,1,h,mi).getTime()};
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/lighttimer',logLevel:'error'});
const L=p=>s.ssrLoadModule(p),{useGameStore:G}=await L('/src/store/gameStore.ts'),{describeLight:D,isLightCurrentlyOn:on}=await L('/src/utils/lighting.ts'),{updatePlants}=await L('/src/utils/growthCalculator.ts'),Scene=(await L('/src/components/Garden/GardenScene.tsx')).default;
const R=createRequire(root+'/package.json'),React=R('react'),{renderToStaticMarkup}=R('react-dom/server');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();
const base={...g().selectedEquipment,boxId:'box-growbox-medium',lightId:'led-t3',timerId:'timer-basic',timerOnHour:8,timerOffHour:20,lightManualOverride:null,lightDimLevel:100};G.setState({selectedEquipment:base});
// слова
at(19,59);ok(D(base).isOn&&/погаснет в 20:00/.test(D(base).text),'before the hour',D(base).text);at(20);ok(!D(base).isOn&&/включится в 08:00/.test(D(base).text),'after the hour',D(base).text);
const n={...base,timerOnHour:20,timerOffHour:8};ok(D(n).isOn,'through midnight');at(3);ok(D(n).isOn&&!D(base).isOn);at(8);ok(!D(n).isOn&&D(base).isOn,'morning');
ok(/круглые/.test(D({...base,timerOffHour:8}).text)&&D({...base,timerOffHour:8}).isOn,'24 hours');at(23);ok(D({...base,lightManualOverride:'on'}).text==='Включена вручную'&&D({...base,lightManualOverride:'off'}).text==='Выключена вручную','by hand');ok(!D(base,0).isOn,'zero brightness');
for(let h=0;h<24;h++)for(const [a,b] of [[8,20],[18,6],[0,18],[5,5],[23,1]]){at(h);const q={...base,timerOnHour:a,timerOffHour:b};if(D(q).isOn!==on(q))ok(false,'same as the lamp',h)}
// пустой сад живёт по таймеру: воздух греется с лампой и остывает без неё
at(12);for(let i=0;i<900;i++){now+=1000;updatePlants([])}const warm=g().climate.temperature;let calls=0;const un=G.subscribe(()=>calls++);updatePlants([]);now+=1000;updatePlants([]);un();ok(calls>0,'an empty garden is alive every second',calls);
at(19,59);updatePlants([]);at(20,0);for(let i=0;i<900;i++){now+=1000;updatePlants([])}const cool=g().climate.temperature;ok(warm-cool>.5,'no plants: the lamp warms the box by day only',warm.toFixed(2)+' → '+cool.toFixed(2));
// картинка
const draw=()=>{const {selectedEquipment,decor,climate,inventory,season,day}=g();return renderToStaticMarkup(React.createElement(Scene,{onPlantClick(){},onNeed(){},onGear(){},visit:{selectedEquipment,decor,climate,inventory,season,day,plants:[],names:{}},full:{top:80,bottom:90}}))};
at(19,59);const a=draw();at(20);const b=draw();ok(a.includes('#3fe070')&&a.includes('#ffc928')&&!b.includes('#3fe070')&&!b.includes('#ffc928'),'signs follow the lamp');
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
