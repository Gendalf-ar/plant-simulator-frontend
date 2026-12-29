// Болезни, вредители и помощники
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);console.warn=()=>{};
let now=Date.UTC(2026,5,1,12);Date.now=()=>now;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/pests',logLevel:'error'});
const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,P=(await L('/src/store/plantStore.ts')).usePlantStore,{updatePlants:U}=await L('/src/utils/growthCalculator.ts'),A=await L('/src/data/ailments.ts'),X=await L('/src/utils/ailments.ts'),N=await L('/src/utils/plantNeeds.ts'),{SEED_STRAINS}=await L('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await L('/src/config/equipment/index.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const DAY=300;
const strain=v=>SEED_STRAINS.find(q=>q.category===v&&(q.requiredLevel??1)<=20);
const base=(v='tomato',o={})=>({plantId:'p1',strainId:strain(v).id,variety:v,stage:'vegetative',health:90,diseases:[],humidity:60,temperature:23,nitrogen:80,phosphorus:80,potassium:80,nutrition:80,waterLevel:70,salts:0,...o});
const ideal={tempMin:18,tempMax:26,humidityMin:55,humidityMax:75};
const around=(o={},p={})=>({plant:base('tomato',p),stage:'vegetative',ideal,temperature:23,humidity:60,season:'winter',hasAirflow:true,isOpen:false,isOverfed:false,...o});
const step=(o={})=>({days:.01,age:10,level:25,protection:0,helpers:{},isCalm:false,...o});
// run n days of the same conditions, return days until ill (or null)
const run=(id,a,st={},days=4,start={})=>{let p={...base(a.v??'tomato'),...start};for(let d=0;d<days;d+=.01){const r=X.stepAilments({...around(a),plant:p},step(st));p={...p,...r};if(r.diseases.includes(id))return d}return null};
const heal=(id,a,st={},days=6)=>{let p={...base(),diseases:[id],pests:{[id]:1}};for(let d=0;d<days;d+=.01){const r=X.stepAilments({...around(a),plant:p},step(st));p={...p,...r};if(!r.diseases.includes(id))return d}return null};
const BAD={phytophthora:{stage:'flowering',humidity:88},mildew:{humidity:72,hasAirflow:false},mites:{temperature:31,humidity:35},whitefly:{isOpen:true,season:'summer'},aphids:{isOverfed:true}};
ok(A.AILMENTS.length===5,'five ailments');ok(run('mildew',{})===null&&A.AILMENTS.every(a=>run(a.id,{})===null),'good garden stays healthy');
for(const a of A.AILMENTS){const t=run(a.id,BAD[a.id]);ok(t!==null&&t>a.startDays*.7&&t<a.startDays*1.3,'starts '+a.id,t?.toFixed(2));
 ok(A.AILMENTS.filter(b=>b.id!==a.id&&run(b.id,BAD[a.id])!==null).length===0,'only one from its cause '+a.id);
 ok(run(a.id,BAD[a.id],{level:a.level-1})===null,'not below level '+a.id);ok(run(a.id,BAD[a.id],{isCalm:true})===null,'not while away or ripe '+a.id);
 const box=run(a.id,BAD[a.id],{protection:80});ok(box>t*1.4,'box slows '+a.id);
 ok(heal(a.id,BAD[a.id])===null,'stays while cause stays '+a.id);const h=heal(a.id,{});ok(h>.9&&h<1.1,'leaves when fixed '+a.id,h?.toFixed(2));
 const he=A.findHelper(a.helper);ok(!!he&&E.treatments.some(t=>t.id===he.itemId&&t.helper===he.kind),'helper item '+a.id);ok(E.treatments.some(t=>t.id==='treatment-'+a.cure&&t.type===a.cure&&t.requiredLevel<=a.level),'cure is sold in time '+a.id);ok(E.treatments.find(t=>t.helper===a.helper).requiredLevel<=Math.max(3,a.level),'helper sold in time '+a.id);
 const hh=heal(a.id,BAD[a.id],{helpers:{[he.kind]:5}});ok(hh>.7&&hh<1.8,'helper heals '+a.id,hh?.toFixed(2));ok(run(a.id,BAD[a.id],{helpers:{[he.kind]:5}})===null,'helper prevents '+a.id);
 const other=A.HELPERS.find(q=>q.kind!==he.kind);ok(heal(a.id,BAD[a.id],{helpers:{[other.kind]:5}})===null,'other helper does not '+a.id);
 ok(run(a.id,BAD[a.id],{},4,{diseaseProtection:{[a.id]:20}})===null,'protected after cure '+a.id);ok(X.getAilmentDrain([a.id])===a.drain,'drain '+a.id)}
ok(run('aphids',{humidity:35},{},4,{health:30})!==null,'aphids on weak dry');ok(run('mites',BAD.mites,{},4)!==null&&run('mildew',{...BAD.mildew,hasAirflow:true})===null,'fan prevents mildew');
ok(['mildew','mites','whitefly'].every(i=>run(i,BAD[i],{},4,{variety:'cactus'})===null),'cactus is spared');ok(run('whitefly',{...BAD.whitefly,isOpen:false})===null&&run('whitefly',{...BAD.whitefly,season:'winter'})===null,'whitefly only outdoors in season');
// different plants fall ill at different moments
const ts=['a','b','c','d'].map(i=>run('mildew',BAD.mildew,{},4,{plantId:'plant-'+i+'-'+i.charCodeAt(0)*77}));ok(new Set(ts.map(t=>t.toFixed(2))).size>=3,'not all at once',ts.map(t=>t.toFixed(2)));
// old save: ill, no risk stored
ok(X.stepAilments({...around(BAD.mildew),plant:base('tomato',{diseases:['aphids']})},step()).diseases.includes('aphids'),'old save keeps illness and it fades');ok(X.stepAilments({...around(),plant:base('tomato',{diseases:['junk']})},step()).diseases.length===0,'unknown id dropped');
// real game
const lvl=n=>G.setState(st=>({profile:{...st.profile,coins:1e5,level:n}}));lvl(10);
for(const t of E.treatments)ok(g().buyEquipment('treatment',t.id)&&g().inventory.some(i=>i.id===t.id&&i.type==='treatment'&&i.quantity>=1),'buy '+t.id);
const q=id=>g().inventory.find(i=>i.id===id)?.quantity??0;for(let i=0;i<3;i++)g().buyEquipment('treatment','treatment-ladybugs');
ok(q('treatment-ladybugs')===4&&g().releaseHelper('treatment-ladybugs')&&q('treatment-ladybugs')===3&&g().helpers.ladybugs===X.HELPER_DAYS,'release');ok(g().releaseHelper('treatment-ladybugs')&&!g().releaseHelper('treatment-ladybugs')&&q('treatment-ladybugs')===2,'at most two crews');
ok(!g().releaseHelper('treatment-fungicide')&&!g().releaseHelper('junk'),'only helpers');ok(g().achievements.find(a=>a.id==='helpers_5').current===2,'achievement counts');
g().releaseHelper('treatment-phytoseiulus');g().releaseHelper('treatment-encarsia');g().releaseHelper('treatment-bacillus');ok(Object.keys(g().helpers).length===4&&q('treatment-encarsia')===0&&!g().inventory.some(i=>i.quantity<=0&&i.type==='treatment'),'all four, empty removed');
g().useTreatment('treatment-fungicide');ok(Object.keys(g().helpers).length===4,'fungicide is safe');g().useTreatment('treatment-acaricide');ok(!g().helpers.phytoseiulus&&g().helpers.ladybugs>0,'acaricide kills mites');g().useTreatment('treatment-insecticide');ok(Object.keys(g().helpers).join()==='bacillus','insecticide kills insects');
// real ticks: humid stale box -> mildew -> hint -> cure
const seed=strain('tomato').id;G.setState(st=>({helpers:{},inventory:[...st.inventory,{id:seed,type:'seed',name:'x',quantity:5}]}));const id0=P.getState().plantSeed(1,seed);const plants=()=>P.getState().plants;ok(plants().length===1,'planted');
const setEnv=(t,h)=>G.setState(st=>({climate:{...st.climate,temperature:t,humidity:h,co2:600,at:now}}));
P.setState(st=>({plants:st.plants.map(p=>({...p,vegDurationDays:40,floweringDurationDays:40,fruitingDurationDays:40,growthDays:p.seedDurationDays+p.sproutDurationDays+3,stage:'vegetative',lastGrowthUpdate:now}))}));
G.setState(st=>({selectedEquipment:{...st.selectedEquipment,fanId:null,exhaustId:null,variableExhaustId:null}}));
const tick=(n,t,h)=>{for(let i=0;i<n;i++){setEnv(t,h);now+=1000;P.setState({plants:U(plants()).map(p=>({...p,waterLevel:70,nutrition:80,nitrogen:80,phosphorus:80,potassium:80}))})}};
lvl(5);tick(120,23,74);console.log('INFO',plants()[0].stage,plants()[0].progress,plants()[0].growthDays,plants()[0].vegDurationDays);ok(plants()[0].pests?.mildew>.2&&plants()[0].diseases.length===0,'risk grows in the game',JSON.stringify(plants()[0].pests));tick(300,23,74);ok(plants()[0].diseases.join()==='mildew','mildew in the game',JSON.stringify(plants()[0].pests));
let need=N.getPlantNeed(plants()[0]);ok(need?.kind==='disease'&&/росa|роса/.test(need.label),'need',need?.label);g().buyEquipment('treatment','treatment-bacillus');g().releaseHelper('treatment-bacillus');const left=g().helpers.bacillus;tick(5,23,74);
ok(plants()[0].helped?.[0]==='mildew'&&N.getPlantNeed(plants()[0])===null,'no nagging while helped');ok(Math.abs(left-g().helpers.bacillus-5/DAY)<.003,'helper ages',(left-g().helpers.bacillus).toFixed(4));tick(260,23,74);ok(!plants()[0].diseases.includes('mildew')&&!plants()[0].helped,'healed by helper');
const l2=g().helpers.bacillus;now+=5*3600e3;P.setState({plants:U(plants())});ok(g().helpers.bacillus===l2,'helpers wait for the player');
G.setState({helpers:{}});P.setState(st=>({plants:st.plants.map(p=>({...p,diseases:[],pests:undefined,lastGrowthUpdate:now,stage:'vegetative'}))}));now+=8*3600e3;setEnv(23,74);P.setState({plants:U(plants())});ok(plants()[0].diseases.length===0,'nothing starts while away');
P.setState(st=>({plants:st.plants.map(p=>({...p,diseases:['mites'],pests:{mites:1}}))}));P.getState().cureDisease(plants()[0].plantId,'mites');ok(plants()[0].diseases.length===0&&plants()[0].pests.mites===0,'cure');tick(5,31,35);ok(!plants()[0].diseases.length&&!(plants()[0].pests?.mites>0),'protected in the game');
// saved and restored
await new Promise(r=>setTimeout(r,300));G.setState({helpers:{ladybugs:3}});const saved=JSON.parse(m.get('game-storage'));ok(saved.state.helpers?.ladybugs===3,'helpers are saved');delete saved.state.helpers;m.set('game-storage',JSON.stringify(saved));await G.persist.rehydrate();ok(!!g().helpers&&typeof g().helpers==='object','old save works');
// never fatal
G.setState({helpers:{}});P.setState(st=>({plants:st.plants.map(p=>({...p,health:40,diseaseProtection:{},diseases:A.AILMENTS.map(a=>a.id),pests:Object.fromEntries(A.AILMENTS.map(a=>[a.id,1]))}))}));tick(400,31,35);ok(plants()[0].health>=10,'not fatal',plants()[0].health.toFixed(0));
console.log('INFO failures '+f);process.exit(0);
