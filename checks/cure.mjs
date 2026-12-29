import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/cure',logLevel:'error'});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,P=(await s.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore,R=await s.ssrLoadModule('/src/utils/rosin.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts'),{getHarvestReward}=await s.ssrLoadModule('/src/utils/harvestReward.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;
const C=await s.ssrLoadModule('/src/utils/curing.ts');const {repairFutureDates}=await s.ssrLoadModule('/src/services/repairDates.ts');const {finishWaiting}=await s.ssrLoadModule('/src/services/trialMode.ts');
const q=(a)=>g().inventory.find(i=>i.id===a)?.quantity??0;const near=(a,b)=>Math.abs(a-b)<1e-6;
G.setState(st=>({profile:{...st.profile,coins:1e6,level:20}}));
const H={strainId:'weed-skunk-auto',quality:80,grams:20,value:1000};const M=6e4;
// rope and net are as before
ok(g().dryHarvest(H)&&g().batches[0].quality===80&&g().batches[0].value===1000&&g().batches[0].readyAt===now+60*M,'rope neutral');
ok(!g().cureBatch(g().batches[0].id)&&/банки/.test(g().getCuringProblem()),'no jars');
ok(g().buyEquipment('drying','curing-jars')&&C.getRack(g().inventory).name==='Верёвка для сушки','jars are not a rack');
const A=g().batches[0].id,b=(i=A)=>g().batches.find(x=>x.id===i);
ok(!g().cureBatch(A),'wet cannot be cured');now+=60*M;const plain=R.getDryValue(b());
ok(g().cureBatch(A)&&b().jar.until===now+30*M&&!g().cureBatch(A),'in the jar');
ok(g().sellBatch(A)===0&&!g().airBatch(A),'not for sale, too early to air');
g().takeFromJar(A);ok(!b().jar&&!b().cured&&b().value===1000,'taken early: nothing gained or lost');g().cureBatch(A);
now+=9999*M;ok(b().quality===80&&g().airBatch(A)&&b().cured===1&&b().quality===82&&near(b().value,1050)&&b().jar.until===now+30*M,'absence only waits');
for(let i=0;i<3;i++){now+=30*M;g().airBatch(A)}ok(b().cured===4&&!b().jar&&b().quality===88&&near(b().value,1200)&&!g().cureBatch(A),'cured');
ok(R.getDryValue(b())===Math.round(plain*1.2),'sold for a fifth more',C.CURE_BONUS);
ok(R.describeBatch(b()).startsWith('Выдержанные'),'name');
// press takes the better raw
const o={temperature:90,seconds:90,tons:3,micron:75};const pr=(x)=>R.calculatePress(x,10,o,90);ok(near(Math.round(pr(b()).coins/pr({...b(),value:1000,quality:80}).coins*50)/50,1.2),'rosin gains the same');
// places
G.setState({batches:[1,2,3,4].map(i=>({...H,id:'x'+i,readyAt:0}))});ok(['x1','x2','x3'].every(i=>g().cureBatch(i))&&!g().cureBatch('x4'),'three places');
ok(g().prepareBatch('sift',{batchId:'x1',load:10,minutes:5})===null&&g().pressBatch({batchId:'x1',pressId:'press-neo',load:10,...o})===null,'jar is not raw');
g().buyEquipment('drying','curing-jars-pro');now+=30*M;g().takeFromJar('x1');ok(b('x1').cured===1&&!b('x1').jar,'due: taken with the gain');
g().cureBatch('x1');ok(b('x1').jar.steps===2&&b('x1').jar.until===now+60*M,'pro jars twice as rare');now+=60*M;g().airBatch('x1');ok(b('x1').cured===3&&b('x1').jar.steps===1,'last week');now+=30*M;g().airBatch('x1');ok(b('x1').cured===4&&near(b('x1').value,1200),'same total');
G.setState({batches:[{...H,id:'f',kind:'frozen',readyAt:0},{...H,id:'s',kind:'sift',readyAt:0}]});ok(!g().cureBatch('f')&&!g().cureBatch('s'),'only dry flowers');
// cabinet
G.setState({batches:[]});g().buyEquipment('drying','drying-cabinet');g().buyEquipment('drying','drying-net');ok(C.getRack(g().inventory).climateSet,'cabinet beats net');
g().dryHarvest(H);ok(g().batches[0].readyAt===now+40*M&&Math.abs(g().batches[0].quality-80)<=1,'out of the box like the net',C.judgeDrying(g().dryRoom).change);
g().setDryRoom({temperature:18,humidity:55});g().dryHarvest(H);let d=g().batches[1];ok(d.quality===85&&near(d.value,1050)&&d.readyAt>now+50*M,'cool and slow',(d.readyAt-now)/M);
g().setDryRoom({temperature:30,humidity:40});g().dryHarvest(H);d=g().batches[2];ok(d.quality===65&&d.readyAt<now+25*M,'hot and fast',(d.readyAt-now)/M);
g().setDryRoom({temperature:18,humidity:75});ok(C.judgeDrying(g().dryRoom).change<-10&&/плесень/.test(C.judgeDrying(g().dryRoom).advice),'damp',C.LONGEST_DRYING);
for(const x of[{temperature:NaN,humidity:50},{temperature:18,humidity:10},{temperature:99,humidity:50}])g().setDryRoom(x);ok(g().dryRoom.humidity===75,'bad settings refused');
let good=0;for(let t=14;t<=30;t++)for(let h=40;h<=75;h++){const{change}=C.judgeDrying({temperature:t,humidity:h});if(change>=5)good++;if(change>5||change<-15)ok(0,'range')}ok(good>10&&good<150,'room for choice',good);
// clock and dev
G.setState({batches:[{...H,id:'j',readyAt:0,jar:{until:now+1e12,steps:1}},{...H,id:'w',readyAt:now+1e12}]});repairFutureDates();ok(b('j').jar.until===now+30*M&&b('w').readyAt===now+C.LONGEST_DRYING*M,'clock repaired');finishWaiting();ok(C.needsAiring(b('j'),now)&&b('w').readyAt<=now,'dev skips');
// old save
G.setState({dryRoom:C.START_ROOM});const sv=JSON.parse(m.get('game-storage'));delete sv.state.dryRoom;m.set('game-storage',JSON.stringify(sv));await G.persist.rehydrate();ok(g().dryRoom.temperature===21&&g().batches.length===2,'old save');
console.log('INFO failures',f);await s.close();process.exit(0);
