import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/econ2',logLevel:'error',esbuild:{jsx:'automatic'}});
const RQ=(await import('module')).createRequire(root+'/package.json');const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,D=await L('/src/data/decor.ts'),SY=await L('/src/utils/saveSync.ts'),FG=await L('/src/components/Decor/DecorFigures.tsx');
const {renderToStaticMarkup:rs}=RQ('react-dom/server'),{createElement:h}=RQ('react');
let now=new Date(2026,11,26,15).getTime();const RD=Date;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now)}};globalThis.Date.now=()=>now;const DAY=864e5;
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;const q=i=>g().inventory.find(x=>x.id===i)?.quantity??0;
const E=await L('/src/data/events.ts'),ES=await L('/src/store/events.ts'),{SEED_STRAINS:S}=await L('/src/config/seeds/index.ts'),P=(await L('/src/store/plantStore.ts')).usePlantStore,EQ=(await L('/src/config/equipment/index.ts')).EQUIPMENT_SHOP;
const LV=await L('/src/utils/levels.ts'),M=await L('/src/data/mastery.ts'),CK=await L('/src/utils/clock.ts'),RP=await L('/src/services/repairDates.ts'),{formatCoins:FC}=await L('/src/utils/formatCoins.ts');
// уровни
let same=true,share=true;for(let l=1;l<=40;l++)for(const part of [0,.01,.5,.99]){const e=50*l*(l-1)+part*100*l,n=LV.convertEvenExperience(e);if(LV.getLevel(n)!==l)same=false;const sh=(n-LV.getLevelStart(l))/(LV.getLevelStart(l+1)-LV.getLevelStart(l));if(Math.abs(sh-part)>.02)share=false}
ok(same&&share,'migration keeps level and bar');ok(LV.getLevel(1e300)===500,'no hang');
let lin=true;for(const e of [0,50,450,2499])if(LV.getLevel(LV.convertOldExperience(e))!==Math.floor(e/100)+1)lin=false;ok(lin,'oldest saves keep level');
// обновление старого сохранения
const old=JSON.parse(JSON.stringify({state:g(),version:4}));old.state.profile={...old.state.profile,coins:12345,experience:50*12*11+600,level:12,totalHarvests:50};delete old.state.mastery;old.state.dayShop={date:'2026-12-26',offers:[{itemId:'x'}]};
localStorage.setItem('cloud-sync',JSON.stringify({userId:1,device:'d',revision:3,fingerprint:SY.getFingerprint(old.state)}));localStorage.setItem('game-storage',JSON.stringify(old));await G.persist.rehydrate();
ok(g().profile.level===12&&LV.getLevel(g().profile.experience)===12&&coins()===12345,'v4 save: level and coins',g().profile.experience);ok(g().dayShop.offers.length===0,'day shop renewed');ok(JSON.stringify(g().mastery)==='{}'&&g().buyMastery,'mastery appears');
ok(JSON.parse(localStorage.getItem('cloud-sync')).fingerprint===SY.getFingerprint(g()),'not seen as a move');
g().addExperience(1);ok(g().profile.level===12,'level stays after harvest');
// мастерство
G.setState({profile:{...g().profile,level:9,coins:1e9}});ok(!g().buyMastery('crop'),'closed below 10');G.setState({profile:{...g().profile,level:12,coins:49999}});ok(!g().buyMastery('crop'),'too poor');
G.setState({profile:{...g().profile,coins:50000}});ok(g().buyMastery('crop')&&coins()===0&&g().mastery.crop===1,'first rank');
G.setState({profile:{...g().profile,coins:1e12}});let n=1;while(g().buyMastery('crop'))n++;ok(n===20&&g().mastery.crop===20,'20 ranks');ok(Math.abs(M.getMasteryBonus(g().mastery,'crop')-1.2)<1e-9,'+20%');ok(M.getMasteryBonus({crop:999},'crop')===M.getMasteryBonus({crop:20},'crop'),'edited rank is capped');
let up=true;for(let i=0;i<19;i++)if(M.getMasteryPrice(i+1)<=M.getMasteryPrice(i))up=false;ok(up,'prices rise');
const order={id:'o1',customer:'a',variety:'tomato',count:1,delivered:1,minQuality:0,coins:100,exp:1,expiresAt:now+DAY};G.setState({orders:[order],mastery:{trade:4}});const cc=coins();ok(g().claimOrder('o1').coins===120&&coins()-cc===120,'trade bonus');
const PS=P.getState();G.setState({mastery:{}});
// цена урожая
const strain=S[0];g().addSeed(strain.id);PS.plantSeed(1,strain.id);P.setState({plants:P.getState().plants.map(p=>({...p,quality:80,growthDays:999,health:100,stage:'fruiting',progress:100}))});const pl=P.getState().plants[0];
const pv=P.getState().previewHarvest??PS.previewHarvest;if(pv&&pl){const a=pv(pl.plantId)?.reward;G.setState({mastery:{crop:20,science:20}});const b=pv(pl.plantId)?.reward;ok(a&&Math.abs(b.coins/a.coins-1.2)<.02&&Math.abs(b.exp/a.exp-1.2)<.05,'crop and science bonus',JSON.stringify([a,b]))}else ok(false,'preview');
G.setState({mastery:{}});P.setState({plants:[]});
// перевод часов вперёд и назад
G.setState({lastDailyRewardDate:'',questsDate:'',dayShop:{date:'',offers:[]},event:{week:0,done:{},strains:[],claimed:[]}});g().refreshEvent();
ok(!!g().claimDailyReward()&&!g().claimDailyReward(),'one gift a day');now+=DAY;ok(!!g().claimDailyReward(),'next day');now-=DAY;ok(!g().claimDailyReward(),'back: no gift');const qd=g().questsDate;G.setState({dailyQuests:[]});g().generateDailyQuests();ok(g().questsDate===qd&&!g().dailyQuests.length,'back: no quests');
g().refreshDayShop();const w=g().event.week;now+=7*DAY;g().refreshEvent();const w2=g().event.week;G.setState({event:{...g().event,claimed:['prize']}});now-=14*DAY;g().refreshEvent();ok(w2===w+1&&g().event.week===w2&&g().event.claimed.length===1,'event only forward');now+=7*DAY;
// время сервера
const real=now;CK.syncClock(real);ok(Math.abs(CK.getNow()-real)<2000&&!CK.isClockDoubtful(),'synced');now+=30*DAY;ok(Math.abs(CK.getNow()-real)<5000,'moving phone clock changes nothing');ok(CK.isClockDoubtful(),'noticed');
CK.syncClock('x');CK.syncClock(undefined);CK.syncClock(NaN);ok(Math.abs(CK.getNow()-real)<5000,'bad server time ignored');
// починка дат из будущего
const fut=real+90*DAY;G.setState({lastDailyRewardDate:'2027-12-01',questsDate:'2027-12-01',dayShop:{date:'2027-12-01',offers:[]},lastSyncTime:fut/1000,nextOrdersAt:fut,event:{week:w+20,done:{a:3},strains:[],claimed:['prize']},batches:[{id:'b',strainId:strain.id,grams:10,quality:80,readyAt:fut}]});
P.setState({plants:[{...pl,plantedAt:fut,lastGrowthUpdate:fut,lastAutoWaterTime:fut/1000}]});RP.repairFutureDates();const T=g().getTodayDate(),p2=P.getState().plants[0];
ok(g().lastDailyRewardDate===T&&g().questsDate===T&&g().dayShop.date===T,'dates today');ok(g().nextOrdersAt<=real+7e5&&g().lastSyncTime<=real/1000+5,'orders, day');ok(g().event.week===w&&g().event.claimed.length===1&&!g().event.done.a,'event');ok(g().batches[0].readyAt<real+DAY&&p2.plantedAt<=real+5000&&p2.lastGrowthUpdate<=real+5000,'batches and plants');
const snap=JSON.stringify([g().event,g().batches,g().nextOrdersAt]);RP.repairFutureDates();ok(JSON.stringify([g().event,g().batches,g().nextOrdersAt])===snap,'second repair changes nothing');
ok(FC(999999).replace(/\s/g,' ')==='999 999'&&/^1,23/.test(FC(1239999)),'coin format',FC(1239999));
// любая вещь по карману: доход уровня успевает
ok(LV.getDailyScale(1)===1&&LV.getDailyScale(25)===7,'daily scale');
await s.close();process.exit(f?1:0);
