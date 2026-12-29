import {pathToFileURL} from 'url';import fs from 'fs';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.warn=()=>{};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/wheel',logLevel:'error',esbuild:{jsx:'automatic'}});
const L=p=>s.ssrLoadModule(p),be=process.env.BACKEND_DIR??root+'/../plant-simulator-backend',B=n=>import(pathToFileURL(be+'/src/'+n+'.ts').href);
const RQ=(await import('module')).createRequire(root+'/package.json'),{renderToStaticMarkup:rs}=RQ('react-dom/server'),{createElement:h}=RQ('react');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};
const G=(await L('/src/store/gameStore.ts')).useGameStore,g=()=>G.getState(),q=i=>g().inventory.find(x=>x.id===i)?.quantity??0;
const D=await L('/src/data/wheel.ts'),W=await B('wheel'),{GOODS}=await B('goods'),{getDailyScale}=await L('/src/utils/levels.ts'),{findStrain}=await L('/src/config/seeds/registry.ts'),IM=await L('/src/data/imagePaths.ts'),{shopService:SH}=await L('/src/services/shopService.ts');
// сервер и настоящая игра: каждый приз доходит до сада
const db=(await B('database')).openDatabase(':memory:');(await B('devMode')).createDevMode(db,(await B('saves')).createSaves(db));const J=(await B('journal')).createJournal(db),R=(await B('rarity')).createRarity(db,J);
const save=()=>({game:{state:JSON.parse(JSON.stringify(g())),version:5},plants:{state:{plants:[]},version:1}}),me=()=>({id:1,isFair:true,isTrial:false,data:save()});
const take=()=>{const x=J.findMissed(1,save());return !x||x.entries.every(e=>g().applyEntry(e,false))};
let day=20800;const DAY=864e5;
const levelStart=l=>Math.round(50*l*(l-1)*(1+((l-1)/6)**2));const setLevel=l=>G.setState({profile:{...g().profile,level:l,experience:levelStart(l)}});
for(const [i,x] of W.SUPPLIES.entries()){
  setLevel(x.level);const pool=W.SUPPLIES.filter(y=>y.level<=x.level&&x.level<=(y.until??1/0));const wheel=W.createWheel(db,J,R,n=>n===100?60:pool.indexOf(x));
  const had=q(x.id);ok(wheel.spin(me(),++day*DAY)==='ok'&&take()&&q(x.id)-had===x.count,'supplies arrive: '+x.id,D.describeWin(wheel.describe(me(),day*DAY).last));
  const about=x.type==='seed'?findStrain(x.id):D.findGear(x.id);ok(about&&about.requiredLevel<=x.level,'right level: '+x.id);
  ok(!/undefined|null/.test(D.describeWin(wheel.describe(me(),day*DAY).last)),'name: '+x.id);
}
ok(W.SECTORS.reduce((n,x)=>n+x.chance,0)===100,'100%');
for(const l of [1,4,10,25]){setLevel(l);const c=W.createWheel(db,J,R).describe(me(),0).sectors.find(x=>x.id==='coins-s').coins;ok(c===Math.round(100*getDailyScale(l)),'same scale as the calendar, level '+l,c)}
// каждая возможная вещь главного приза: название, картинка, выдача и установка
const ids=[...new Set(Array.from({length:40},(_,i)=>i+1).flatMap(l=>W.listPrizes(l,()=>false)))];
let bad=[];for(const id of ids){const gear=D.findGear(id),before=q(id);const entry={id:g().journal+1,kind:'deal',coins:0,items:[{id,type:GOODS[id].type,count:1}]};
  if(!gear||gear.retired||!SH.getById(id)||gear.price!==GOODS[id].price||gear.requiredLevel!==GOODS[id].level||!g().applyEntry(entry,false)||q(id)!==before+1||!fs.existsSync(root+'/public'+IM.getEquipmentImage(id)))bad.push(id)}
ok(ids.length>25&&!bad.length,'main prizes arrive',ids.length+' '+bad);
ok(!ids.some(id=>GOODS[id].price>W.MAX_PRIZE_PRICE)&&ids.includes('press-neo')&&ids.includes('press-basilisk'),'price cap, both presses');
// остановка: под стрелкой всегда выпавший сектор
let miss=0;for(let i=0;i<4000;i++){const from=i*13.7,k=i%8,a=D.getStopAngle(from,k,8,5,Math.random()*.7-.35);if(D.getSectorAt(a,8)!==k||a<from+1800||a>=from+2161)miss++}ok(!miss,'stops on the right sector',miss);
// подписи и экран
const secs=W.createWheel(db,J,R).describe(me(),0).sectors;ok(secs.every(x=>D.describeSector(x).label&&D.describeSector(x).short),'labels');
const WD=(await L('/src/components/Wheel/WheelDisc.tsx')).WheelDisc;const svg=rs(h(WD,{sectors:secs,start:0,target:null,onStop(){},isSkipped:false}));ok((svg.match(/<image/g)??[]).length===8,'eight sectors drawn');
// сколько колесо даёт в среднем
const spins=(1-.98**30)/.02;const base=W.SECTORS.reduce((n,x)=>n+x.chance/100*(x.reward.coins??0),0),tok=W.SECTORS.reduce((n,x)=>n+x.chance/100*(x.reward.tokens??0),0)*7;
console.log('INFO',`монет за вращение ${base} (уровень 1), жетонов в неделю ${tok.toFixed(1)}, главный приз раз в ${spins.toFixed(1)} вращения`);
for(const l of [5,8,10,12,15,18,22,25]){const p=W.listPrizes(l,()=>false).slice(0,5).map(id=>GOODS[id].price),avg=p.reduce((a,b)=>a+b,0)/p.length,cal=408*getDailyScale(l);console.log('INFO',`уровень ${l}: призы ${Math.min(...p)}–${Math.max(...p)}, в день в среднем ${Math.round(avg/spins)} + монеты ${Math.round(base*getDailyScale(l))}; календарь ${Math.round(cal)}`)}
ok(base<204&&tok<2.1&&spins>22,'modest income');
await s.close();process.exit(f?1:0);
