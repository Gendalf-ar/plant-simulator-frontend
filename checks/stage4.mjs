import { createRequire } from 'module';
import { pathToFileURL } from 'url';
const root=process.argv[2], be=(process.env.BACKEND_DIR??root+'/../plant-simulator-backend');
const { createServer }=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
const D=await import(pathToFileURL(be+'/src/database.ts').href),RM=await import(pathToFileURL(be+'/src/reminders.ts').href);const A=await import(pathToFileURL(be+'/src/app.ts').href),S=await import(pathToFileURL(be+'/src/saves.ts').href),T=await import(pathToFileURL(be+'/src/telegram.ts').href);
const out=(...a)=>process.stdout.write(a.join(' ')+'\n');console.log=()=>{};console.warn=()=>{};
let fail=0;const ok=(c,n)=>{out(c?'PASS':'FAIL',n);if(!c)fail++};
let sub=false;const TOKEN='1:t',db=D.openDatabase(':memory:'),saves=S.createSaves(db),reminders=RM.createReminders(db),friends=(await import(pathToFileURL(be+'/src/friends.ts').href)).createFriends(db);const api=A.createApp({devMode:(await import(pathToFileURL(be+'/src/devMode.ts').href)).createDevMode(db,saves),contest:(await import(pathToFileURL(be+"/src/contest.ts").href)).createContest(db),rarity:(await import(pathToFileURL(be+"/src/rarity.ts").href)).createRarity(db),journal:(await import(pathToFileURL(be+"/src/journal.ts").href)).createJournal(db),market:(await import(pathToFileURL(be+"/src/market.ts").href)).createMarket(db,(await import(pathToFileURL(be+"/src/journal.ts").href)).createJournal(db)),ads:(await import(pathToFileURL(be+"/src/ads.ts").href)).createAds(db),stats:(await import(pathToFileURL(be+"/src/stats.ts").href)).createStats(db),channelRewards:(await import(pathToFileURL(be+"/src/channels.ts").href)).createChannelRewards(db),getChannels:()=>[{name:"garden",title:"Сад"},{name:"flowers",title:"Цветы"}],isSubscribed:async()=>{if(sub===null)throw 0;return sub},saves,reminders,friends,fairness:(await import(pathToFileURL(be+"/src/fairness.ts").href)).createFairness(db),wheel:(await import(pathToFileURL(be+'/src/wheel.ts').href)).createWheel(db,(await import(pathToFileURL(be+'/src/journal.ts').href)).createJournal(db),(await import(pathToFileURL(be+'/src/rarity.ts').href)).createRarity(db)),removePlayer:(await import(pathToFileURL(be+"/src/players.ts").href)).createPlayerRemoval(db),botToken:TOKEN});await new Promise(r=>api.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+api.address().port,realFetch=fetch;
let net='on',calls=[];
globalThis.fetch=async(u,o)=>{calls.push(o.method);if(net==='off')throw new TypeError('offline');const r=await realFetch(base+u,o);if(net==='lost'&&o.method==='PUT'){await r.text();throw new TypeError('lost')}if(net==='html')return new Response('<html>',{headers:{'content-type':'text/html'}});return r};
let m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
globalThis.window=globalThis;let L={},iv=[];const add=(e,f)=>(L[e]??=[]).push(f);globalThis.addEventListener=add;globalThis.document={hidden:false,addEventListener:add};
const rsi=setInterval;globalThis.setInterval=(f,ms)=>{iv.push([f,ms]);return 0};
const srv=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/stage4'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms=4000)=>{const e=Date.now()+ms;while(!f()&&Date.now()<e)await wait(10);return f()};
let G,P,C,X;
// Закрытая страница теряет свои таймеры: отложенную запись (2 с) и повтор без связи (30 с). Иначе прежний «телефон» писал бы свой сад в уже другой аккаунт
const timeout=globalThis.setTimeout,pageTimers=[];globalThis.setTimeout=(f,ms,...a)=>{const id=timeout(f,ms,...a);if(ms===2000||ms===30000)pageTimers.push(id);return id};
const boot=async(user,{old}={})=>{pageTimers.splice(0).forEach(clearTimeout);L={};iv=[];srv.moduleGraph.invalidateAll();
 globalThis.Telegram=user?{WebApp:{initData:T.createInitData({id:user,first_name:'a'},TOKEN,old?Date.now()-2*864e5:Date.now()),initDataUnsafe:{user:{id:user}}}}:undefined;
 X=await srv.ssrLoadModule('/src/services/cloudSave.ts');G=(await srv.ssrLoadModule('/src/store/gameStore.ts')).useGameStore;P=(await srv.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore;C=(await srv.ssrLoadModule('/src/store/cloudStore.ts')).useCloudStore;
 calls=[];X.startCloudSave();await until(()=>C.getState().ready&&C.getState().status!=='loading');};
const st=()=>C.getState().status,coins=()=>G.getState().profile.coins,srvCoins=u=>saves.get(u)?.data.game.state.profile.coins;
// Устройство получило ответ сервера. Без этого ответ попадёт в память уже другого «телефона»
const settled=u=>JSON.parse(m.get('cloud-sync')??'{}').revision===saves.get(u)?.revision;
const hide=async h=>{document.hidden=h;L.visibilitychange.forEach(f=>f());await wait(120)};
const tap=()=>L.pointerdown.forEach(f=>f());
const other=(u,c,dev='laptop')=>{const s=saves.get(u);const d=structuredClone(s.data);d.game.state.profile.coins=c;d.plants.state.plants=[];return saves.put(u,s.revision,dev,d)};
// outside telegram
await boot(null);ok(st()==='off'&&C.getState().ready&&!calls.length,'no Telegram: no requests');
// existing local progress uploaded
G.getState().addCoins(77);G.getState().addSeed('tomato-skorospelka');P.getState().plantSeed(1,'tomato-skorospelka');const c0=coins(),pid=P.getState().plants[0].plantId;
await boot(1);ok(st()==='saved'&&srvCoins(1)===c0&&saves.get(1).data.plants.state.plants[0].plantId===pid,'existing progress goes to server');
ok(coins()===c0,'and stays local');
{const r=db.prepare('select * from reminders where player_id=1').all();ok(r.length===1&&r[0].at>Date.now()&&r[0].count===1,'harvest reminder reaches server');}
// autosave
G.getState().addCoins(5);await until(()=>srvCoins(1)===c0+5&&settled(1));ok(srvCoins(1)===c0+5,'autosave after change');
const r1=saves.get(1).revision;G.setState({day:9});await wait(2300);iv.find(x=>x[1]===60000)[0]();await hide(true);await hide(false);ok(saves.get(1).revision===r1,'idle ticking never writes');
tap();await hide(true);ok(saves.get(1).revision===r1+1&&saves.get(1).data.game.state.day===9,'hide after touch writes');await hide(false);
// other device idle -> pull
other(1,1000);await hide(true);await hide(false);ok(st()==='saved'&&coins()===1000&&P.getState().plants.length===0,'returning picks up other device');ok(typeof G.getState().addCoins==='function'&&JSON.parse(m.get('game-storage')).state.profile.coins===1000,'store usable after pull');
await boot(1);ok(coins()===1000&&st()==='saved','reload keeps');
// new device
const phone=m;m=new Map();await boot(1);ok(coins()===1000&&st()==='saved','fresh device gets save without asking');const laptop=m;
// both changed
G.getState().addCoins(1);await until(()=>srvCoins(1)===1001&&settled(1));m=phone;net='off';await boot(1);ok(st()==='offline'&&coins()===1000&&C.getState().ready,'offline start plays local');G.getState().addCoins(50);net='on';L.online.forEach(f=>f());await until(()=>st()==='conflict');
const cf=C.getState().conflict;ok(st()==='conflict'&&cf.local.coins===1050&&cf.server.coins===1001,'conflict asks');const rv=saves.get(1).revision;G.getState().addCoins(1);await hide(true);await hide(false);ok(saves.get(1).revision===rv&&st()==='conflict','nothing written until answer');
X.resolveConflict('local');await until(()=>st()==='saved');ok(srvCoins(1)===1051&&!C.getState().conflict,'choose local');
m=laptop;await boot(1);ok(coins()===1051,'laptop silently follows');
net='off';G.getState().addCoins(9);other(1,2000,'tablet');await wait(2300);ok(st()==='offline','offline status');net='on';L.online.forEach(f=>f());await until(()=>st()==='conflict');X.resolveConflict('server');await until(()=>st()==='saved');ok(coins()===2000&&srvCoins(1)===2000,'choose server');
// lost answer
net='lost';G.getState().addCoins(3);await wait(2300);ok(st()==='offline'&&srvCoins(1)===2003,'answer lost');G.getState().addCoins(4);net='on';await boot(1);ok(st()==='saved'&&coins()===2007&&srvCoins(1)===2007,'lost answer: no question');
// html host
net='html';await boot(1);ok(st()==='offline'&&C.getState().ready&&coins()===2007,'host without API');net='on';
// expired
await boot(1,{old:true});ok(st()==='expired'&&coins()===2007,'expired login');
// newer version
const s=saves.get(1);const d=structuredClone(s.data);d.game.version=99;saves.put(1,s.revision,'x',d);await boot(1);G.getState().addCoins(1);tap();await hide(true);await hide(false);ok(st()==='outdated'&&saves.get(1).data.game.version===99,'newer save not overwritten');
// second account on same phone
m=new Map();await boot(10);G.getState().addCoins(300);const c10=coins();await until(()=>srvCoins(10)===c10&&settled(10));net='off';G.getState().addCoins(1);
net='on';await boot(11);ok(st()==='saved'&&coins()===G.getInitialState().profile.coins&&srvCoins(11)===coins(),'other account starts fresh');G.getState().addCoins(20);const c11=coins();
await boot(10);await until(()=>srvCoins(10)===c10+1);ok(coins()===c10+1&&srvCoins(10)===c10+1,`first account back with unsent progress ${coins()} ${srvCoins(10)} ${c10+1} ${st()}`);await boot(11);ok(coins()===c11&&srvCoins(11)===c11,'second account back too');
// old version save migrates
{const x=saves.get(11);const y=structuredClone(x.data);y.game.version=1;delete y.game.state.orders;y.game.state.selectedEquipment.autoWaterInterval=3600;saves.put(11,x.revision,'z',y);await hide(true);await hide(false);ok(G.getState().selectedEquipment.autoWaterInterval===120&&Array.isArray(G.getState().orders),'old save migrated on pull');}
// gifts
await wait(2500); // a real reload stops the old page; here its delayed save must finish first
{friends.remember(50,'Аня');friends.accept(51,'Боря',friends.getInviteCode(50));m=new Map();await boot(51);
const F=(await srv.ssrLoadModule('/src/store/friendsStore.ts')).useFriendsStore;await until(()=>F.getState().info);const g=F.getState().info.gifts;
ok(g.length===1&&g[0].friendName==='Аня'&&F.getState().info.friends[0].level===null,'welcome gift arrives');
const c=coins();ok(G.getState().receiveGift(g[0].id,g[0].coins)&&!G.getState().receiveGift(g[0].id,g[0].coins)&&coins()===c+100,'gift taken once');
await until(()=>srvCoins(51)===c+100&&settled(51));m=new Map();await boot(51);ok(coins()===c+100&&!G.getState().receiveGift(g[0].id,100),'other device knows the gift is taken');
G.setState(s=>({profile:{...s.profile,totalHarvests:1,coins:s.profile.coins+1}}));await until(()=>friends.listGifts(50).length===1);ok(friends.listGifts(50)[0].coins===100,'first harvest rewards inviter');
net='off';const F2=(await srv.ssrLoadModule('/src/store/friendsStore.ts')).useFriendsStore;await F2.getState().refresh();ok(F2.getState().failed,'friends offline');net='on';}
// delete my data
{m=new Map();await boot(60);G.getState().addCoins(33);await until(()=>srvCoins(60)===coins()&&settled(60));net='off';ok(!(await X.deleteMyData())&&srvCoins(60)===coins()&&st()!=='deleted','no connection: nothing deleted');net='on';
G.getState().addCoins(1);const okDel=await X.deleteMyData();ok(okDel&&saves.get(60)===null&&st()==='deleted'&&!m.has('cloud-sync'),'data deleted on server and device');
tap();G.getState().addCoins(5);await wait(2300);await hide(true);await hide(false);iv.forEach(x=>x[0]());await wait(200);ok(saves.get(60)===null&&st()==='deleted','nothing is written back');
await boot(60);ok(st()==='saved'&&!(friends.list(60).length),'can start again');}
// channel task
{m=new Map();await boot(70);const Ch=(await srv.ssrLoadModule('/src/store/channelsStore.ts')).useChannelsStore;await Ch.getState().refresh();const T=()=>Ch.getState().tasks[0];ok(T()?.title==='Сад'&&T().giftId===null,'channel task shown');ok(await Ch.getState().check('garden')==='missing','not subscribed');sub=null;ok(await Ch.getState().check('garden')==='failed','telegram down');sub=true;ok(await Ch.getState().check('garden')==='done'&&T().giftId>0,'subscribed');const c=coins();ok(T().hasKit&&T().coins===0&&G.getState().claimKit('subscribe')&&!G.getState().claimKit('subscribe')&&coins()===c&&G.getState().inventory.some(i=>i.id==='led-t1'),'first channel gives the kit once');ok(await Ch.getState().check('flowers')==='done','second channel');const T2=Ch.getState().tasks[1];ok(!T2.hasKit&&G.getState().receiveGift(T2.giftId,T2.coins)&&coins()===c+300&&!G.getState().receiveGift(T2.giftId,300),'second channel gives coins once');const F3=(await srv.ssrLoadModule('/src/store/friendsStore.ts')).useFriendsStore;await F3.getState().refresh();ok(F3.getState().info.gifts.length===0,'not mixed with friend gifts');}
// slow server
{const f=fetch;globalThis.fetch=async(u,o)=>{await wait(4500);return f(u,o)};const t=Date.now();srv.moduleGraph.invalidateAll();await boot(11).catch(()=>{});await wait(300);ok(C.getState().ready&&Date.now()-t<6500,'slow server does not block');globalThis.fetch=f;}
out('size of save',JSON.stringify(saves.get(1).data).length);out('failures',fail);process.exit(fail?1:0);
