import { createRequire } from 'module';
import { pathToFileURL } from 'url';
const root=process.argv[2];
const req=createRequire(root+'/package.json');
const { createServer }=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
const m=new Map(); globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
globalThis.window=globalThis;
let t=Date.parse('2026-12-19T09:00:00Z'); Date.now=()=>t;
const RD=Date; globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(t)}}; globalThis.Date.now=()=>t;
console.log=()=>{};console.warn=()=>{};
const out=(...a)=>process.stdout.write(a.join(' ')+'\n');
let fail=0; const ok=(c,n)=>{out(c?'PASS':'FAIL',n); if(!c)fail++;};
const srv=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/logic'});
const L=p=>srv.ssrLoadModule(p);
const {useGameStore:G}=await L('/src/store/gameStore.ts');
const {usePlantStore:P}=await L('/src/store/plantStore.ts');
const {updatePlants}=await L('/src/utils/growthCalculator.ts');
const {SEED_STRAINS}=await L('/src/data/seedData.ts');
const {EQUIPMENT_SHOP}=await L('/src/config/equipment/index.ts');
const DAY=300e3;
const eq=o=>G.setState(s=>({selectedEquipment:{...s.selectedEquipment,...o}}));
const pot=EQUIPMENT_SHOP.pots[0];
const reset=()=>{P.setState({plants:[]});G.setState({inventory:[{id:pot.id,type:'equipment',name:'p',quantity:1,equipment:{...pot,bonusGrowth:1}}]});eq({potId:pot.id,lightId:null,timerOnHour:8,timerOffHour:20});};
const plant=id=>{G.getState().addSeed(id);ok(P.getState().plantSeed(1,id)===true,'planted '+id);return P.getState().plants.at(-1)};
// 1 every non-photoperiod strain reaches harvest
for(const s of SEED_STRAINS){
  reset(); const a=plant(s.id); t+=700*DAY; const u=updatePlants([a])[0];
  if(s.floweringType!=='photoperiod') ok(u.stage==='fruiting'&&u.progress===100,'1 ripens '+s.id);
}
reset(); eq({lightId:'led-t1',timerId:'timer-basic',timerOffHour:2}); const ph=SEED_STRAINS.find(s=>s.floweringType==='photoperiod'); let a=plant(ph.id); t+=700*DAY; ok(updatePlants([a])[0].stage==='vegetative','1 photoperiod stays vegetative at 18h');
// legacy save
reset(); a={...plant('tomato-de-barao'),seedDurationDays:2,sproutDurationDays:3,floweringDurationDays:40,fruitingDurationDays:20,vegDurationDays:null,isAutoflower:false}; delete a.growthDays; delete a.lastGrowthUpdate; t+=50*DAY; ok(updatePlants([a])[0].stage==='flowering','1 legacy saved tomato flowers');
// 2 free seed, paid purchase
reset(); G.setState(s=>({profile:{...s.profile,coins:0}})); ok(G.getState().addSeed('weed-blue-dream')&&G.getState().profile.coins===0&&G.getState().getSeedCount('weed-blue-dream')===1,'2 gift is free');
ok(G.getState().buySeed('weed-blue-dream')===false,'2 purchase still needs coins');
G.setState(s=>({profile:{...s.profile,coins:1000}})); ok(G.getState().buySeed('weed-blue-dream')&&G.getState().profile.coins===1000-SEED_STRAINS.find(s=>s.id==='weed-blue-dream').price,'2 purchase charges the price');
// 3 speed
reset(); a=plant('tomato-de-barao'); t+=10*DAY; let x=updatePlants([a])[0].growthDays; ok(Math.abs(x-10.5)<1e-6,'3 base speed '+x);
G.setState(s=>({inventory:s.inventory.map(i=>i.id===pot.id?{...i,equipment:{...i.equipment,bonusGrowth:1.2}}:i)})); x=updatePlants([a])[0].growthDays; ok(Math.abs(x-12.6)<1e-6,'3 boosted speed '+x);
// 4 clock
const now=t/1000; G.setState({day:1,season:'spring',lastSyncTime:now}); for(let i=0;i<300*7;i++){t+=1000;G.getState().syncDay()} ok(G.getState().day===8&&G.getState().season==='summer','4 7 days of 1s ticks: day '+G.getState().day+' '+G.getState().season);
t+=21*DAY; G.getState().syncDay(); ok(G.getState().day===29&&G.getState().season==='spring','4 offline catch-up '+G.getState().day+' '+G.getState().season);
// 5 harvest quest
reset(); G.setState({dailyQuests:[{id:'h',type:'harvest',description:'',target:1,current:0,reward:{coins:1,exp:1},completed:false}]}); a=plant('tomato-de-barao'); t+=700*DAY; P.setState({plants:updatePlants([a])}); P.getState().plants[0].health=90; P.getState().harvest(a.plantId); ok(G.getState().dailyQuests[0].completed,'5 harvest quest');
// 6 calendar
const set=d=>G.setState({calendarClaims:4,lastDailyRewardDate:new Date(t-d*864e5).toISOString().split('T')[0]});
set(1); ok(G.getState().getCalendar().day===5&&G.getState().getCalendar().canClaim,'6 calendar continues');
reset(); G.setState(s=>({profile:{...s.profile,coins:0}})); G.getState().claimDailyReward(); ok(G.getState().profile.coins===200&&G.getState().getSeedCount('weed-blue-dream')===1,'2+6 day 5 gives 200 coins and seed');
set(9); ok(G.getState().getCalendar().day===5,'6 missed days do not reset');
set(0); ok(!G.getState().getCalendar().canClaim&&G.getState().claimDailyReward()===null&&G.getState().calendarClaims===4,'6 no double claim');

// ===== 7 every shop item lands in its slot and drives the state
const {getEquipSlot}=await L('/src/utils/equipSlot.ts');
const {shopService}=await L('/src/services/shopService.ts');
const fresh=()=>{P.setState({plants:[]});G.setState(G.getInitialState(),true);};
const buyType={kitchen:'kitchen',pots:'pot',hydroSystems:'pot',hydroParts:'hydroPart',lights:'light',substrates:'substrate',boxes:'box',ventilations:'ventilation',treatments:'treatment',automations:'automation',coolers:'cooler',co2Generators:'co2',timers:'timer',sensors:'sensor',climateControllers:'climate',humidifiers:'humidifier',variableExhausts:'variable-exhaust',carbonFilters:'filter',fertilizers:'fertilizer',phAdjusters:'phAdjuster',phMeters:'phMeter',tdsMeters:'tdsMeter',autoPHMeters:'autoPHMeter',autoTDSMeters:'autoTDSMeter',presses:'press',pressSupplies:'pressSupply',dryingRacks:'drying',extraction:'extraction',freezers:'freezer',boosters:'booster'};
const consumable=new Set(['kitchen','hydroParts','treatments','fertilizers','phAdjusters','presses','pressSupplies','dryingRacks','extraction','freezers','boosters']);
let n=0;
for(const [cat,list] of Object.entries(EQUIPMENT_SHOP)) for(const it of list){
  fresh(); G.setState(s=>({profile:{...s.profile,coins:1e8,level:30}})); n++;
  if(it.id==='can-copper') continue;
  if(!shopService.getById(it.id)) ok(false,'7 not in shop '+it.id);
  if(!G.getState().buyEquipment(buyType[cat],it.id)) ok(false,'7 cannot buy '+it.id);
  const slot=getEquipSlot(it.id);
  if(consumable.has(cat)){ if(slot!==null) ok(false,'7 consumable equips '+it.id); continue; }
  if(!slot){ok(false,'7 no slot '+it.id);continue;}
  G.getState().equipItem(slot,it.id); const keys=Object.entries(G.getState().selectedEquipment).filter(([k,v])=>v===it.id).map(x=>x[0]);
  if(keys.length!==1) ok(false,'7 equip '+it.id+' '+keys);
  P.getState(); if(cat==='hydroSystems')G.getState().buyEquipment('hydroPart',it.hydro.parts.at(-1)); G.getState().addSeed('tomato-de-barao'); P.getState().plantSeed(1,'tomato-de-barao'); t+=1000; const r=updatePlants(P.getState().plants)[0];
  if(!r||![r.health,r.waterLevel,r.temperature,r.humidity,r.co2].every(Number.isFinite)) ok(false,'7 simulation breaks with '+it.id);
  G.getState().unequipItem(slot); if(G.getState().selectedEquipment[keys[0]]!==null) ok(false,'7 unequip '+it.id);
}
ok(n===139,'7 checked items '+n);
const sl=id=>getEquipSlot(id);
ok(sl('sensor-hygrometer-basic')==='sensor-humidity'&&sl('sensor-thermometer-basic')==='sensor-temp'&&sl('vent-fan-small')==='fan'&&sl('vent-exhaust-small')==='exhaust','7 right slots');
// ===== 8 new game: any level-1 seed affordable can be planted
for(const s of SEED_STRAINS.filter(s=>s.requiredLevel<=1)){ fresh(); ok(G.getState().buySeed(s.id)&&P.getState().plantSeed(1,s.id),'8 new game plants '+s.id); }
// old save stuck like the reported one
fresh(); const old=JSON.parse(localStorage.getItem('game-storage')); delete old.version; old.version=0; old.state={...old.state,inventory:[{id:'tomato-cherny-prince',type:'seed',name:'x',quantity:1}],profile:{...old.state.profile,coins:150}}; delete old.state.questsDate; Object.assign(old.state.selectedEquipment,{boxId:null,potId:null,substrateId:null,autoWaterInterval:3600});
localStorage.setItem('game-storage',JSON.stringify(old)); await G.persist.rehydrate(); ok(G.getState().profile.coins===150&&G.getState().selectedEquipment.autoWaterInterval===120&&P.getState().plantSeed(1,'tomato-cherny-prince'),'8 stuck save can plant');
// own gear is kept
Object.assign(old.state.selectedEquipment,{potId:'pot-large'}); old.state.inventory=[{id:'pot-large',type:'equipment',name:'p',quantity:1,equipment:EQUIPMENT_SHOP.pots[2]}]; localStorage.setItem('game-storage',JSON.stringify(old)); await G.persist.rehydrate(); ok(G.getState().selectedEquipment.potId==='pot-large'&&!G.getState().inventory.some(i=>i.id==='pot-small'),'8 own pot kept');
// ===== 9 money
fresh(); G.setState(s=>({inventory:s.inventory.filter(i=>i.type!=='fertilizer'),profile:{...s.profile,coins:100}})); G.getState().buyEquipment('fertilizer','fertilizer-veg-basic'); let sold=0; while(G.getState().sellItem('fertilizer-veg-basic'))sold++; ok(sold===1&&G.getState().profile.coins===90,'9 fertilizer resale coins '+G.getState().profile.coins);
fresh(); G.getState().addSeed('tomato-de-barao'); P.getState().plantSeed(1,'tomato-de-barao'); G.getState().unequipItem('pot'); ok(!G.getState().sellItem('pot-small'),'9 pot in use is not sold');
// ===== 10 quests and achievements
fresh(); G.getState().generateDailyQuests(); const q=G.getState().dailyQuests.length; G.setState(s=>({dailyQuests:[]})); G.getState().generateDailyQuests(); ok(q===3&&G.getState().dailyQuests.length===0,'10 quests once a day'); t+=864e5; G.getState().generateDailyQuests(); ok(G.getState().dailyQuests.length===3,'10 new quests next day');
fresh(); G.getState().addExperience(1500); let ach=G.getState().achievements.find(a=>a.id==='level_5'); ok(ach.completed,'10 level achievement'); const c0=G.getState().profile.coins,s0=G.getState(); ok(G.getState().claimAchievement('level_5')&&G.getState().profile.coins===c0+500&&G.getState().profile.level===5&&G.getState()!==s0&&!G.getState().claimAchievement('level_5'),'10 achievement claimed once, level updated');
fresh(); for(const [c,l] of Object.entries(EQUIPMENT_SHOP)) for(const it of l){const s=getEquipSlot(it.id); if(s)G.getState().equipItem(s,it.id);} ok(G.getState().achievements.find(a=>a.id==='equip_all').completed,'10 full kit achievement');
// ===== 11 watering
fresh(); G.getState().addSeed('tomato-de-barao'); P.getState().plantSeed(1,'tomato-de-barao'); const id=P.getState().plants[0].plantId; P.setState(s=>({plants:s.plants.map(p=>({...p,waterLevel:40}))}));
ok(P.getState().waterPlant(id,0.35)&&P.getState().plants[0].waterLevel===80&&Math.abs(G.getState().selectedEquipment.tankWater-4.65)<1e-9,'11 water uses shown volume'); eq({tankWater:0.1}); ok(P.getState().waterPlant(id,0.35)===false,'11 empty tank reported');
// ===== 12 disease treatment lasts
fresh(); G.getState().addSeed('tomato-de-barao'); P.getState().plantSeed(1,'tomato-de-barao'); P.setState(s=>({plants:s.plants.map(p=>({...p,growthDays:50,seedDurationDays:2}))})); const wet=()=>{t+=1000;G.setState({climate:{temperature:22,humidity:95,co2:500}});P.setState({plants:updatePlants(P.getState().plants)});return P.getState().plants[0].diseases.includes('phytophthora')};const wetFor=()=>{let r=false;for(let i=0;i<200&&!r;i++)r=wet();return r};
ok(wetFor(),'12 disease appears'); P.getState().cureDisease(P.getState().plants[0].plantId,'phytophthora'); ok(!wetFor(),'12 cure holds'); t+=8*DAY; ok(wetFor(),'12 protection ends');
// ===== 13 full life cycles, one tick per second
const run=(setup,care)=>{fresh(); G.setState({climate:{temperature:25,humidity:65,co2:450}}); setup(); G.getState().addSeed('tomato-de-barao'); P.getState().plantSeed(1,'tomato-de-barao'); let min=100; for(let i=0;i<300*100;i++){t+=1000; const u=updatePlants(P.getState().plants); P.setState({plants:u}); const p=u[0]; min=Math.min(min,p.health); if(p.health<=0)return {died:(i/300).toFixed(1),stage:p.stage}; if(p.stage==='fruiting'&&p.progress>=100)return {ripe:(i/300).toFixed(1),min:min.toFixed(0)}; care?.(p,i);} return {never:P.getState().plants[0].stage}};
let r=run(()=>{},(p)=>{if(p.waterLevel<50){if(!P.getState().waterPlant(p.plantId,.35))G.getState().refillTank()} if(Math.min(p.nitrogen,p.phosphorus,p.potassium)<35&&P.getState().fertilizePlant(p.plantId)==='empty'){G.getState().buyEquipment('fertilizer','fertilizer-veg-basic');P.getState().fertilizePlant(p.plantId)}}); ok(r.ripe,'13 cared plant '+JSON.stringify(r));
const c1=G.getState().profile.coins; P.getState().harvest(P.getState().plants[0].plantId); ok(G.getState().profile.coins>c1&&P.getState().plants.length===0,'13 harvest pays '+(G.getState().profile.coins-c1));
r=run(()=>{}); ok(r.never&&P.getState().plants[0].health===10&&P.getState().plants[0].waterLevel===0,'13 neglected plant sleeps, never dies '+JSON.stringify(r));
r=run(()=>{G.setState(s=>({profile:{...s.profile,coins:1e6}})); for(const [a,b] of [['automation','auto-water'],['automation','auto-fertilizer'],['fertilizer','fertilizer-veg-basic'],['fertilizer','fertilizer-bloom-basic']])G.getState().buyEquipment(a,b); G.getState().equipItem('auto-water','auto-water');G.getState().equipItem('auto-fertilizer','auto-fertilizer');G.getState().setAutoFertilizerEnabled(true);for(const e of 'NPK')G.getState()['setAutoFertilizerTarget'+e](100)},(p,i)=>{if(G.getState().selectedEquipment.tankWater<1)G.getState().refillTank()}); ok(r.ripe,'13 automated plant '+JSON.stringify(r));
const {calculateQuality:Q}=await L('/src/utils/qualityCalculator.ts');const {calculateComfortScore:K}=await L('/src/utils/comfortScore.ts');
const base={variety:'tomato',stage:'fruiting',temperature:24,humidity:70,co2:800,health:100,diseases:[]};const fed={...base,nitrogen:80,phosphorus:80,potassium:80},hungry={...base,nitrogen:2,phosphorus:1,potassium:3};const I=SEED_STRAINS.find(s=>s.id==='tomato-de-barao').idealConditions;
ok(Q(fed)===100&&Q(hungry)<60,'14 fed beats hungry '+Q(fed)+' '+Q(hungry)); ok(K(fed,I)===100&&K({...fed,temperature:60},I)<100&&K(hungry,I)<60,'14 comfort '+K(fed,I)+' '+K(hungry,I));
// ===== 15 stage 2: absence, sleep, levels, migration, traits
const A=await L('/src/utils/levels.ts'),N=await L('/src/utils/plantNeeds.ts'),GN=await L('/src/config/seeds/genetics.ts');
fresh(); a=plant('tomato-de-barao'); t+=1000; a=updatePlants([a])[0]; t+=20*DAY; let b=updatePlants([a])[0]; ok(b.waterLevel===40&&b.nitrogen===45&&b.health>=99&&b.growthDays>19,'15 absence is gentle '+[b.waterLevel,b.nitrogen,b.health]);
eq({autoWaterId:'auto-water',autoWaterEnabled:true,autoFertilizerId:'auto-fertilizer',autoFertilizerEnabled:true,tankWater:0}); a.nitrogen=100; b=updatePlants([a])[0]; ok(b.waterLevel===75&&b.nitrogen===75,'15 automation helps while away'); eq({autoWaterId:null,autoFertilizerId:null});
b={...a,waterLevel:0,lastGrowthUpdate:t}; t+=DAY; let c=updatePlants([b])[0]; ok(N.isAsleep(c)&&c.growthDays===b.growthDays,'15 asleep does not grow'); c={...c,waterLevel:80}; t+=1000; ok(updatePlants([c])[0].growthDays>c.growthDays,'15 wakes after watering');
b={...a,stage:'fruiting',progress:100,growthDays:1e4,waterLevel:50,nitrogen:70,health:80,lastGrowthUpdate:t}; t+=500*DAY; c=updatePlants([b])[0]; ok(c.waterLevel===50&&c.nitrogen===70&&c.health>=80,'15 ripe plant waits');
let bad=0; for(let e=0;e<60000;e++){const l=A.getLevel(e); if(!(A.getLevelStart(l)<=e&&e<A.getLevelStart(l+1)))bad++;} for(let e=0;e<9000;e++){if(A.getLevel(A.convertOldExperience(e))!==Math.floor(e/100)+1)bad++; if(e&&A.convertOldExperience(e)<A.convertOldExperience(e-1))bad++;} ok(!bad,'15 levels exact and preserved '+bad);
fresh(); const o3=JSON.parse(localStorage.getItem('game-storage')); o3.version=3; Object.assign(o3.state.profile,{experience:1234,level:13,coins:777,totalHarvests:9}); const SS=await L('/src/utils/saveSync.ts'); localStorage.setItem('cloud-sync',JSON.stringify({userId:1,device:'d',revision:4,fingerprint:SS.getFingerprint(o3.state)})); localStorage.setItem('game-storage',JSON.stringify(o3)); await G.persist.rehydrate();
ok(G.getState().profile.level===13&&A.getLevel(G.getState().profile.experience)===13&&G.getState().profile.coins===777,'15 old progress kept, exp '+G.getState().profile.experience); ok(JSON.parse(localStorage.getItem('cloud-sync')).fingerprint===SS.getFingerprint(G.getState()),'15 update is not seen as a move'); await G.persist.rehydrate(); ok(A.getLevel(G.getState().profile.experience)===13,'15 converted once');
{const mk=(id,g)=>({...plant(id),seedDurationDays:2,sproutDurationDays:3,vegDurationDays:30,floweringDurationDays:40,fruitingDurationDays:20,growthDays:g,lastGrowthUpdate:t}); fresh(); const p1=mk('tomato-cherry',47.5); fresh(); const p2=mk('cactus-ferocactus',47.5); const p3={...p2,strainId:'gone'}; localStorage.setItem('plant-storage',JSON.stringify({state:{plants:[p1,p2,p3],selectedStrainId:null},version:0})); await P.persist.rehydrate(); const q=P.getState().plants; const tot=p=>p.seedDurationDays+p.sproutDurationDays+p.vegDurationDays+p.floweringDurationDays+p.fruitingDurationDays; const cs=SEED_STRAINS.find(s=>s.id==='tomato-cherry'); ok(Math.abs(tot(q[0])*5-cs.growthMinutes)<1e-6&&Math.abs(q[0].growthDays/tot(q[0])-.5)<1e-9&&tot(q[1])===95&&q.length===3,'15 old plants never ripen later');}
ok(GN.expressTrait([2,4])===2.5&&GN.expressTrait([5,5])===5&&GN.expressColor(['yellow','green'])==='green','15 dominance');
for(const s of SEED_STRAINS){const d=s.floweringType==='photoperiod'?s.minVegDaysForFlowering+2+s.floweringDurationDays+s.fruitingDurationDays:s.seedDurationDays+s.sproutDurationDays+s.autoflowerTransitionDays+s.floweringDurationDays+s.fruitingDurationDays; if(Math.abs(d*5-s.growthMinutes)>1e-6)ok(false,'15 shown time '+s.id); reset(); let p=plant(s.id); t+=1000;p=updatePlants([p])[0]; if(s.floweringType==='photoperiod'){while(p.growthDays<d-1){t+=DAY/2;p=updatePlants([p])[0]} ok(!N.isRipe(p),'15 photoperiod not early '+s.id); t+=3*DAY;p=updatePlants([p])[0]; ok(N.isRipe(p),'15 photoperiod on time '+s.id);}}
const HR=await L('/src/utils/harvestReward.ts'); ok(Math.max(...SEED_STRAINS.map(s=>HR.getHarvestReward(s,100,20,1.155,1.25).coins))<30000,'15 best harvest '+Math.max(...SEED_STRAINS.map(s=>HR.getHarvestReward(s,100,20,1.155,1.25).coins)));
const S2=await L('/src/services/shopService.ts'); ok(!S2.shopService.getByCategory('Освещение').some(i=>i.id.startsWith('light-'))&&S2.shopService.getById('light-led'),'15 old lamps hidden');
const SN=await L('/src/utils/sensors.ts'); ok(Math.abs(SN.readSensor(23.37,'sensor-temp',5)-23.5)<1e-9&&SN.readSensor(23.37,null,5)===23.37,'15 sensors round');
await srv.close(); out('failures',fail); process.exit(fail?1:0);
