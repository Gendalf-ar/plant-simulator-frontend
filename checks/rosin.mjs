import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/rosin',logLevel:'error'});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,P=(await s.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore,R=await s.ssrLoadModule('/src/utils/rosin.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts'),{getHarvestReward}=await s.ssrLoadModule('/src/utils/harvestReward.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;
const weed=SEED_STRAINS.filter(x=>x.category==='weed');
// harvest choice
const ripe=(id)=>{g().addSeed(id);P.getState().plantSeed(1,id);P.setState(st=>({plants:st.plants.map(p=>({...p,stage:'fruiting',progress:100,health:100}))}));return P.getState().plants.at(-1).plantId};
G.setState(st=>({profile:{...st.profile,coins:1e6,level:20}}));
let id=ripe('weed-skunk-auto');const pv=P.getState().previewHarvest(id);let c=coins();let r=P.getState().harvest(id,'dry');
ok(r&&r.coins===0&&r.kept.grams===pv.grams&&coins()===c&&g().batches.length===1&&g().profile.totalHarvests===1,'dry keeps harvest, no coins');
const b=g().batches[0];ok(b.readyAt===now+36e5&&b.value===pv.reward.coins,'an hour on the rope');
ok(g().sellBatch(b.id)===0&&g().batches.length===1,'wet cannot be sold');
id=ripe('tomato-skorospelka');ok(P.getState().harvest(id,'dry')===null&&P.getState().plants.length===1,'tomato cannot be dried');c=coins();P.getState().harvest(id);ok(coins()>c,'tomato sold as before');
id=ripe('weed-skunk-auto');c=coins();r=P.getState().harvest(id);ok(r.kept===null&&coins()===c+r.coins,'selling fresh works as before');
const H={strainId:'weed-skunk-auto',quality:80,grams:20,value:400};ok(g().dryHarvest(H)&&g().dryHarvest(H)&&!g().dryHarvest(H),'3 places on the rope');
id=ripe('weed-skunk-auto');ok(P.getState().harvest(id,'dry')===null&&P.getState().plants.length===1,'no place: plant stays');
ok(g().buyEquipment('drying','drying-net')&&P.getState().harvest(id,'dry')!==null&&g().batches.at(-1).readyAt===now+40*6e4,'net: more places and faster');
now+=36e5;c=coins();let v=g().sellBatch(b.id);ok(v===Math.round(b.value*1.1)&&coins()===c+v,'dry sells for more');
// press
const [b2]=g().batches;const o={batchId:b2.id,pressId:'press-neo',load:10,temperature:90,seconds:90,tons:3,micron:75};
ok(g().pressBatch(o)===null,'no press');g().buyEquipment('press','press-neo');ok(g().pressBatch(o)===null,'no bags');g().buyEquipment('pressSupply','press-bag-75');ok(g().pressBatch(o)===null,'no paper');g().buyEquipment('pressSupply','press-paper');
const q=i=>g().inventory.find(x=>x.id===i)?.quantity??0;ok(q('press-bag-75')===10&&q('press-paper')===20,'packs');
ok([{load:16},{load:2},{load:NaN},{tons:7},{temperature:200},{seconds:0},{micron:120},{pressId:'x'}].every(x=>g().pressBatch({...o,...x})===null)&&q('press-paper')===20,'bad orders refused, nothing spent');
let e=g().profile.experience;r=g().pressBatch(o);ok(r&&g().batches.find(x=>x.id===b2.id).grams===b2.grams-10&&q('press-bag-75')===9&&q('press-paper')===19&&g().rosin.length===1&&g().profile.experience===e+r.exp&&r.isBest&&g().pressNotes.length===1,'press spends and gives',JSON.stringify(r));
const left=g().batches.find(x=>x.id===b2.id);ok(Math.abs(left.value-b2.value/2)<1e-6,'value is split by weight');
r=g().pressBatch({...o,load:left.grams});ok(r&&!g().batches.some(x=>x.id===b2.id),'batch used up');
const tot=g().rosin.reduce((a,j)=>a+j.coins,0);c=coins();ok(g().sellRosin(g().rosin[0].id)>0&&g().rosin.length===1,'one jar');g().sellRosin();ok(coins()===c+tot&&!g().rosin.length&&g().sellRosin()===0,'all jars');
ok(g().sellItem('press-bag-75')&&q('press-bag-75')===0,'leftover pack sells');
g().dryHarvest({...H,grams:20});for(let i=0;i<40;i++){g().dryHarvest(H);now+=36e5}ok(g().batches.length===30,'stock limit 30');
// calculations
const B={quality:80,grams:20,value:1000};let worst=9,bestAll=0;
for(const w of weed){const sp=R.getSweetSpot(w.id);const at=(d,load=12)=>R.calculatePress({...B,strainId:w.id},load,{temperature:0,seconds:sp.seconds+(d.s??0),tons:load*sp.tonsPerGram*(d.f??1),micron:d.m??75},sp.temperature+(d.t??0));
 const top=at({}),k=B.value*12/20;worst=Math.min(worst,top.coins/k);bestAll=Math.max(bestAll,top.coins/k);
 if(!(top.tips.length===0&&top.quality===80))ok(false,'sweet spot is clean '+w.id);
 const bad=[{t:-20},{t:20},{s:-60},{s:80},{f:.4},{f:2.2},{m:25}].map(x=>at(x));if(!bad.every(x=>x.coins<top.coins))ok(false,'mistakes cost '+w.id);if(!bad.slice(0,6).every(x=>x.tips.length))ok(false,'tips '+w.id);
 if(!(bad[1].yieldPercent>top.yieldPercent&&bad[1].quality<top.quality&&bad[0].yieldPercent<top.yieldPercent))ok(false,'hot: more but worse '+w.id);
 if(sp.tonsPerGram*15>6||sp.tonsPerGram*25>10)ok(false,'press is strong enough '+w.id);
 console.log('INFO',w.id,JSON.stringify(sp),'g',R.getHarvestGrams(w,80));}
ok(worst>1.6&&bestAll<2,'perfect pressing pays',worst.toFixed(2)+'..'+bestAll.toFixed(2));
let sum=0,n=0;for(const w of weed)for(let i=0;i<300;i++){const r=R.calculatePress({...B,strainId:w.id},12,{seconds:30+rr()*210,tons:.5+rr()*5.5,micron:[25,50,75,120][i%4]},60+rr()*60);sum+=r.coins/600;n++}console.log('INFO random settings pay x',(sum/n).toFixed(2));
const def=weed.map(w=>R.calculatePress({...B,strainId:w.id},10,{seconds:90,tons:2,micron:75},90).coins/500);console.log('INFO default settings',def.map(x=>x.toFixed(2)).join(' '));
const mx=Math.max(...weed.map(w=>getHarvestReward(w,100,20,1.4*1.4,1.25).coins))*2.05*1.9;ok(mx<200000,'server limit covers best rosin',Math.round(mx));
// save and old save
const saved=JSON.parse(m.get('game-storage')).state;ok(saved.batches.length===30&&saved.pressNotes.length===1&&saved.rosinStats.presses===2,'saved with the game');
const old={...saved};for(const k of['batches','rosin','pressNotes','rosinStats'])delete old[k];G.setState(G.getInitialState(),true);m.set('game-storage',JSON.stringify({state:old,version:4}));await G.persist.rehydrate();ok(Array.isArray(g().batches)&&!g().batches.length&&g().rosinStats.presses===0&&coins()===old.profile.coins,'old save opens');
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
