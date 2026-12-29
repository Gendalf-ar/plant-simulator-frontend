import {pathToFileURL} from 'url';import {createRequire} from 'module';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);console.warn=()=>{};
let t=Date.UTC(2026,5,1,9);const RD=Date;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(t)}};globalThis.Date.now=()=>t;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/help',logLevel:'error'});
const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,P=(await L('/src/store/plantStore.ts')).usePlantStore,{applyHelps:A,HELP_GROWTH}=await L('/src/services/friendHelp.ts'),{buildGardenView:B}=await L('/src/utils/gardenView.ts'),{getFingerprint:F}=await L('/src/utils/saveSync.ts'),{updatePlants:U}=await L('/src/utils/growthCalculator.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState(),p=()=>P.getState().plants;
G.setState(x=>({profile:{...x.profile,coins:1000,level:30,experience:1e7}}));g().equipItem('pot','pot-small');
G.setState(x=>({inventory:x.inventory.map(i=>i.id==='pot-small'?{...i,quantity:9}:i)}));
const plant=id=>{g().addSeed(id);if(!P.getState().plantSeed(1,id))throw Error(id)};
plant('tomato-de-barao');t+=6e4;U(p());P.setState({plants:U(p())});
const h=(id,role='host',coins=30)=>({id,role,coins,friendName:'Анна'});
ok(A([]).length===0&&g().helpTaken===0,'no helps');
// хозяин ушёл на 5 часов, друг полил через час
const t0=t,start=p()[0];t=t0+5*36e5;const alone=U([start])[0];const c0=g().profile.coins,fp=F(g());
const got=A([h(t0+36e5)]);const w=p()[0];
ok(got.length===1&&g().profile.coins===c0+30&&g().helpTaken===t0+36e5,'coins and mark');
ok(w.waterLevel===100&&alone.waterLevel<60,'water survives the absence',alone.waterLevel.toFixed(0));
ok(Math.abs(w.growthDays-alone.growthDays-w.totalDays*HELP_GROWTH)<1e-6,'growth +3%');
ok(F(g())!==fp,'cloud save notices');
ok(A([h(t0+36e5)]).length===0&&g().profile.coins===c0+30,'not twice');
const saved=JSON.parse(m.get('game-storage'));ok(saved.state.helpTaken===t0+36e5,'mark is in the save');
// гость получает только монеты
const b4=JSON.stringify(p());A([h(t0+36e5),h(t+1,'guest',50)]);ok(g().profile.coins===c0+80&&JSON.stringify(p())===b4,'guest gets coins only');
// посаженное после полива и спелое не меняются
t+=1000;plant('tomato-de-barao');P.setState(x=>({plants:x.plants.map((q,i)=>i===1?q:{...q,growthDays:q.totalDays*3,stage:'fruiting',progress:100,waterLevel:50})}));const d=p().map(q=>q.growthDays);A([h(t-500)]);
ok(p()[0].waterLevel===50&&p()[1].growthDays-d[1]<1e-3,'ripe and new plants untouched');
// несколько поливов
P.setState({plants:[]});plant('tomato-de-barao');t+=1000;const e=p()[0],u=U([e])[0].growthDays;A([h(t-3),h(t-2),h(t-1,'host',0)]);ok(Math.abs(p()[0].growthDays-u-e.totalDays*.09)<1e-6,'three friends = 9%');
P.setState({plants:[]});ok(A([h(t+5)]).length===1&&p().length===0,'empty garden is fine');
// старое сохранение без отметки
{const old=JSON.parse(m.get('game-storage'));delete old.state.helpTaken;m.set('game-storage',JSON.stringify(old));await G.persist.rehydrate();ok(typeof g().helpTaken==='number','old save')}
// показ сада друга
const garden={name:'Анна',level:5,season:'winter',day:9,equipment:{boxId:'box-greenhouse-orangery',lightId:'led-t7',coolerId:'cooler-split',autoWaterId:'auto-water-pro',humidifierId:'humidifier-3l',future:'x'},decor:{left:'нет такого'},plants:[{strainId:'weed-own-1',ownName:'Мой сорт',variety:'weed',stage:'flowering',progress:50,health:90,waterLevel:20,diseases:['aphids'],potId:'pot-air'},{strainId:'new-strain',ownName:null,variety:'cactus',stage:'fruiting',progress:100,health:90,waterLevel:80,diseases:[]}]};
const view=B(garden);ok(view.plants.length===2&&view.names['guest-0']==='Мой сорт'&&Object.keys(view.decor).length===0&&view.selectedEquipment.boxId==='box-greenhouse-orangery','garden view');
const R=createRequire(root+'/package.json'),React=R('react'),{renderToStaticMarkup:r}=R('react-dom/server');const S=(await L('/src/components/Garden/GardenScene.tsx')).default;
const before=JSON.stringify(g());const html=r(React.createElement(S,{onPlantClick(){},onNeed(){},visit:view}));
console.log('INFO',['Мой сорт','Растение','NaN','undefined'].map(x=>{const i=html.indexOf(x);return x+' '+i+' '+html.slice(Math.max(0,i-80),i+20)}).join('\n'));ok(html.includes('Мой сорт')&&html.includes('Растение')&&!html.includes('NaN')&&!html.includes('undefined'),'scene draws unknown strains');ok(JSON.stringify(g())===before,'visit does not change own garden');
ok(r(React.createElement(S,{onPlantClick(){},onNeed(){},visit:B({...garden,plants:[],equipment:{}})})).includes('Здесь будет бокс'),'empty friend garden');
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
