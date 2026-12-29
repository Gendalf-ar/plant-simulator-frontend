import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/dev',logLevel:'error',esbuild:{jsx:'automatic'}});
const RQ=(await import('module')).createRequire(root+'/package.json');const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,D=await L('/src/data/decor.ts'),SY=await L('/src/utils/saveSync.ts'),FG=await L('/src/components/Decor/DecorFigures.tsx');
const {renderToStaticMarkup:rs}=RQ('react-dom/server'),{createElement:h}=RQ('react');

const B='file:///'+(process.env.BACKEND_DIR??root+'/../plant-simulator-backend')+'/src/',I=n=>import(B+n+'.ts');
const db=(await I('database')).openDatabase(':memory:'),saves=(await I('saves')).createSaves(db);
const app=(await I('app')).createApp({saves,devMode:(await I('devMode')).createDevMode(db,saves),ownerId:7,botToken:'1:t',fairness:(await I('fairness')).createFairness(db),friends:(await I('friends')).createFriends(db),reminders:(await I('reminders')).createReminders(db),stats:(await I('stats')).createStats(db),ads:(await I('ads')).createAds(db),contest:(await I('contest')).createContest(db),rarity:(await I('rarity')).createRarity(db),journal:(await I("journal")).createJournal(db),market:(await I("market")).createMarket(db,(await I("journal")).createJournal(db)),channelRewards:(await I('channels')).createChannelRewards(db),wheel:(await I('wheel')).createWheel(db,(await I('journal')).createJournal(db),(await I('rarity')).createRarity(db)),removePlayer:(await I('players')).createPlayerRemoval(db)});
await new Promise(r=>app.listen(0,'127.0.0.1',r));const rf=fetch,url='http://127.0.0.1:'+app.address().port;let down=false;globalThis.fetch=(u,o)=>{if(down)throw new Error('off');return rf(String(u).startsWith('/api')?url+u:u,{...o,keepalive:false})};
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();
globalThis.addEventListener=()=>{};globalThis.document={hidden:false,addEventListener:()=>{}};
globalThis.Telegram={WebApp:{initData:(await I('telegram')).createInitData({id:7,first_name:'O'},'1:t'),initDataUnsafe:{user:{id:7}}}};
const C=await L('/src/services/cloudSave.ts'),V=await L('/src/services/trialMode.ts'),CS=(await L('/src/store/cloudStore.ts')).useCloudStore,PSM=await L('/src/store/plantStore.ts'),P=PSM.usePlantStore,U=await L('/src/utils/growthCalculator.ts'),{SEED_STRAINS:S}=await L('/src/config/seeds/index.ts'),EQ=(await L('/src/config/equipment/index.ts')).EQUIPMENT_SHOP;
const wait=ms=>new Promise(r=>setTimeout(r,ms));const tick=()=>P.setState({plants:U.updatePlants(P.getState().plants)});
C.startCloudSave();await wait(500);g().addSeed('tomato-de-barao');P.getState().plantSeed(1,'tomato-de-barao');tick();const honest={...g().profile},inv=JSON.stringify(g().inventory);
down=true;ok(!(await C.setTrialMode('dev',true))&&!g().devMode&&g().profile.coins===honest.coins,'offline: nothing changes');down=false;CS.setState({status:'saved'});
ok(await C.setTrialMode('dev',true),'on');ok(g().devMode&&g().profile.coins>=1e9&&g().profile.level===25,'coins and level',JSON.stringify(g().profile));
const buy=EQ.boxes.find(b=>b.plantSlots===20);ok(g().buyEquipment('box',buy.id)&&g().profile.coins===1e9,'dearest box, coins refill',buy.price);for(let i=0;i<20;i++)if(!g().buyMastery('crop')){ok(false,'mastery',i)}ok(g().profile.coins===1e9,'mastery to the top');
await wait(2600);ok(CS.getState().status==='saved'&&saves.get(7).data.game.state.profile.coins===1e9,'server keeps the dev garden',CS.getState().status);
// все сорта растут по стадиям и созревают
let bad=[];for(const st of S){P.setState({plants:[]});g().addSeed(st.id);if(!P.getState().plantSeed(1,st.id)&&!P.getState().plants.length){bad.push(st.id+' plant');continue}tick();const seen=[P.getState().plants[0].stage];for(let i=0;i<5;i++){V.growPlants(false);tick();seen.push(P.getState().plants[0].stage)}
if([...new Set(seen)].join()!=='seed,sprout,vegetative,flowering,fruiting'||P.getState().plants[0].progress<100)bad.push(st.id+':'+seen.join());
P.setState({plants:[]});g().addSeed(st.id);P.getState().plantSeed(1,st.id);tick();V.growPlants(true);tick();const p=P.getState().plants[0];if(!P.getState().previewHarvest(p.plantId))bad.push(st.id+' not ripe')}
ok(!bad.length,'every strain: stages and harvest '+S.length,bad.slice(0,4).join(' | '));
G.setState({batches:[{id:'b',strainId:S[0].id,grams:5,quality:80,readyAt:Date.now()+9e6}],orders:[]});V.finishWaiting();ok(g().batches[0].readyAt<=Date.now()+5&&g().orders.length>0,'waiting ends');
g().claimDailyReward();ok(!g().claimDailyReward(),'one gift');V.startNewDay();ok(!!g().claimDailyReward()&&g().dayShop.offers.length>0&&g().dailyQuests.length>0,'new day');
await wait(2600);ok(await C.setTrialMode('dev',false),'off');ok(!g().devMode&&g().profile.coins===honest.coins&&g().profile.experience===honest.experience&&JSON.stringify(g().inventory)===inv&&!g().mastery.crop&&P.getState().plants.length===1,'old garden is back',g().profile.coins);
g().addCoins(20);await wait(2600);ok(saves.get(7).data.game.state.profile.coins===honest.coins+20&&g().profile.coins===honest.coins+20,'plays on honestly');
await s.close();process.exit(f?1:0);
