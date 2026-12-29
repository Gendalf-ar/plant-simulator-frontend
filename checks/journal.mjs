import { createRequire } from 'module';
import { pathToFileURL } from 'url';
const root=process.argv[2], be=(process.env.BACKEND_DIR??root+'/../plant-simulator-backend');
const { createServer }=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
const D=await import(pathToFileURL(be+'/src/database.ts').href),RM=await import(pathToFileURL(be+'/src/reminders.ts').href);const A=await import(pathToFileURL(be+'/src/app.ts').href),S=await import(pathToFileURL(be+'/src/saves.ts').href),T=await import(pathToFileURL(be+'/src/telegram.ts').href);
const out=(...a)=>process.stdout.write(a.join(' ')+'\n');console.log=()=>{};console.warn=()=>{};
let fail=0;const ok=(c,n)=>{out(c?'PASS':'FAIL',n);if(!c)fail++};
let sub=false;const TOKEN='1:t',db=D.openDatabase(':memory:'),saves=S.createSaves(db),J=(await import(pathToFileURL(be+"/src/journal.ts").href)).createJournal(db),RA=(await import(pathToFileURL(be+"/src/rarity.ts").href)).createRarity(db,J),reminders=RM.createReminders(db),friends=(await import(pathToFileURL(be+'/src/friends.ts').href)).createFriends(db);const api=A.createApp({devMode:(await import(pathToFileURL(be+'/src/devMode.ts').href)).createDevMode(db,saves),contest:(await import(pathToFileURL(be+"/src/contest.ts").href)).createContest(db),rarity:RA,journal:J,market:(await import(pathToFileURL(be+"/src/market.ts").href)).createMarket(db,J),ads:(await import(pathToFileURL(be+"/src/ads.ts").href)).createAds(db),stats:(await import(pathToFileURL(be+"/src/stats.ts").href)).createStats(db),channelRewards:(await import(pathToFileURL(be+"/src/channels.ts").href)).createChannelRewards(db),getChannels:()=>[{name:"garden",title:"Сад"},{name:"flowers",title:"Цветы"}],isSubscribed:async()=>{if(sub===null)throw 0;return sub},saves,reminders,friends,fairness:(await import(pathToFileURL(be+"/src/fairness.ts").href)).createFairness(db),wheel:(await import(pathToFileURL(be+'/src/wheel.ts').href)).createWheel(db,(await import(pathToFileURL(be+'/src/journal.ts').href)).createJournal(db),(await import(pathToFileURL(be+'/src/rarity.ts').href)).createRarity(db)),removePlayer:(await import(pathToFileURL(be+"/src/players.ts").href)).createPlayerRemoval(db),botToken:TOKEN});await new Promise(r=>api.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+api.address().port,realFetch=fetch;
let net='on',calls=[];
globalThis.fetch=async(u,o)=>{calls.push(o.method);if(net==='off')throw new TypeError('offline');const r=await realFetch(base+u,o);if(net==='lost'&&o.method==='PUT'){await r.text();throw new TypeError('lost')}if(net==='html')return new Response('<html>',{headers:{'content-type':'text/html'}});return r};
let m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
globalThis.window=globalThis;let L={},iv=[];const add=(e,f)=>(L[e]??=[]).push(f);globalThis.addEventListener=add;globalThis.document={hidden:false,addEventListener:add};
const rsi=setInterval;globalThis.setInterval=(f,ms)=>{iv.push([f,ms]);return 0};
const srv=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/journal'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms=4000)=>{const e=Date.now()+ms;while(!f()&&Date.now()<e)await wait(10);return f()};
let G,P,C,X;
const boot=async(user,{old}={})=>{L={};iv=[];srv.moduleGraph.invalidateAll();
 globalThis.Telegram=user?{WebApp:{initData:T.createInitData({id:user,first_name:'a'},TOKEN,old?Date.now()-2*864e5:Date.now()),initDataUnsafe:{user:{id:user}}}}:undefined;
 X=await srv.ssrLoadModule('/src/services/cloudSave.ts');G=(await srv.ssrLoadModule('/src/store/gameStore.ts')).useGameStore;P=(await srv.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore;C=(await srv.ssrLoadModule('/src/store/cloudStore.ts')).useCloudStore;
 calls=[];X.startCloudSave();await until(()=>C.getState().ready&&C.getState().status!=='loading');};
const st=()=>C.getState().status,coins=()=>G.getState().profile.coins,srvCoins=u=>saves.get(u)?.data.game.state.profile.coins;
const hide=async h=>{document.hidden=h;L.visibilitychange.forEach(f=>f());await wait(120)};
const tap=()=>L.pointerdown.forEach(f=>f());
const other=(u,c,dev='laptop')=>{const s=saves.get(u);const d=structuredClone(s.data);d.game.state.profile.coins=c;d.plants.state.plants=[];return saves.put(u,s.revision,dev,d)};
const LAMP={id:'led-t4',type:'light',count:1};const q=i=>G.getState().inventory.find(x=>x.id===i)?.quantity??0;const told=[];
const own=u=>saves.get(u).data,srvQ=(u,i)=>own(u).game.state.inventory.find(x=>x.id===i)?.quantity??0;const lot=()=>Number(db.prepare('SELECT max(id) i FROM storage').get().i);
const N=async()=>(await srv.ssrLoadModule('/src/store/notificationStore.ts')).useNotificationStore.subscribe(x=>told.push(JSON.stringify(x)));
const {EQUIPMENT_SHOP:E}=await srv.ssrLoadModule('/src/config/equipment/index.ts');const lamp=E.lights.find(l=>l.price>500&&!l.retired&&l.id!=='led-dawn');LAMP.id=lamp.id;
const sync=async()=>{await hide(true);await hide(false);await until(()=>st()==='saved')};
// продавец: лампа уходит, старая копия её не возвращает
await boot(1);await N();ok(st()==='saved'&&G.getState().journal===0,'start '+st());
G.getState().addCoins(lamp.price-coins()+90);G.getState().buyEquipment('light',lamp.id);await sync();
const {getFingerprint}=await srv.ssrLoadModule('/src/utils/saveSync.ts');ok(!getFingerprint(G.getState()).includes('journal'),'no deals: old fingerprint');
const oldCopy=new Map(m);const c1=coins();ok(srvQ(1,lamp.id)===1,'lamp on server');
ok(J.hold(1,own(1),LAMP)>0,'held');const L1=lot();await sync();
ok(q(lamp.id)===0&&srvQ(1,lamp.id)===0&&G.getState().journal===J.getLast(1),'lamp left the phone');ok(own(1).game.state.journal===J.getLast(1),'marked on server');
let n=calls.length;await sync();ok(!calls.slice(n).includes('PUT')||calls.length-n<=4,'no loop '+calls.slice(n));
m=new Map(oldCopy);await boot(1);await sync();ok(q(lamp.id)===0&&coins()===c1,'old copy: lamp does not return');
// старую копию меняют и настаивают на ней: сделки всё равно учтены
m=new Map(oldCopy);{const d=JSON.parse(m.get('game-storage'));d.state.profile.coins+=5;m.set('game-storage',JSON.stringify(d))}
await boot(1);if(st()==='conflict'){X.resolveConflict('local');await until(()=>st()==='saved')}ok(st()==='saved'&&q(lamp.id)===0&&srvQ(1,lamp.id)===0,'insisted old copy: still no lamp');
// лампа стоит в саду старой копии: экипировка не мешает, лишней не остаётся
m=new Map(oldCopy);{const d=JSON.parse(m.get('game-storage'));d.state.selectedEquipment.lightId=lamp.id;d.state.profile.coins+=9;m.set('game-storage',JSON.stringify(d))}
await boot(1);if(st()==='conflict'){X.resolveConflict('local');await until(()=>st()==='saved')}await until(()=>q(lamp.id)===0);ok(st()==='saved'&&q(lamp.id)===0&&G.getState().selectedEquipment.lightId!==lamp.id,'equipped in old copy: gone too '+st());
const seller=new Map(m),cs=coins();
// покупатель
m=new Map();await boot(2);G.getState().addCoins(3000);await sync();const c2=coins();
ok(J.sell(L1,2,own(2),1000,100)==='ok'&&J.sell(L1,2,own(2),1000,100)==='ok','sold once');
net='lost';await hide(true);await hide(false);net='off';await hide(true);await hide(false);net='on';ok(st()==='offline','broken connection '+st());
await sync();ok(q(lamp.id)===1&&coins()===c2-1000&&srvQ(2,lamp.id)===1&&srvCoins(2)===c2-1000,'buyer: one lamp, paid once '+q(lamp.id)+' '+(c2-coins()));
await boot(2);await sync();ok(q(lamp.id)===1&&coins()===c2-1000,'after restart the same');
ok(G.getState().inventory.find(i=>i.id===lamp.id).equipment?.price===lamp.price,'full item card');G.getState().equipItem('light',lamp.id);ok(G.getState().selectedEquipment.lightId===lamp.id,'lamp works');
const buyer=new Map(m);
// второе устройство покупателя
m=new Map();await boot(2);await sync();ok(q(lamp.id)===1&&coins()===c2-1000,'second device the same');
// продавец получает монеты
m=seller;await boot(1);await sync();ok(coins()===cs+900&&srvCoins(1)===cs+900,'seller paid '+(coins()-cs));
// удобрения: в сделке миллилитры, а не флаконы
const fert=E.fertilizers.find(f=>!f.retired);const f0=q(fert.id);G.getState().applyEntry({id:J.getLast(1)+1000,kind:'deal',coins:0,items:[{id:fert.id,type:'fertilizer',count:7}]},false);ok(q(fert.id)===f0+7,'exact amount '+q(fert.id));
const before=JSON.stringify([G.getState().journal,G.getState().inventory,coins()]);let threw=false;try{G.getState().applyEntry({id:J.getLast(1)+2000,kind:'deal',coins:50,items:[{id:'from-future',type:'light',count:1}]},false)}catch{threw=true}
ok(threw&&before===JSON.stringify([G.getState().journal,G.getState().inventory,coins()]),'unknown item: deal is kept for later');
// вещь из лавки: незаметно и ровно один раз
m=new Map();await boot(3);G.getState().addCoins(1);await sync();db.exec('BEGIN');J.addDelivery(3,1);db.exec('COMMIT');G.getState().addCoins(1);await sync();ok(st()==='saved'&&G.getState().journal===J.getLast(3)&&own(3).game.state.journal===J.getLast(3),'rarity delivery marked');
// базу вернули из копии
G.setState({journal:1e9});G.getState().addCoins(1);await sync();ok(st()==='saved'&&G.getState().journal<1e9,'number from the future fixed');
await wait(2600);// закрытая игра не должна оставить таймер, который запишет сад под чужим именем
// удалить данные и начать снова
m=new Map(buyer);await boot(2);ok(await X.deleteMyData(),'deleted');m=new Map();await boot(2);ok(st()==='saved'&&G.getState().journal===0&&q(lamp.id)===0,'clean start '+[st(),G.getState().journal,q(lamp.id),J.getLast(2)]);
out('INFO',JSON.stringify(db.prepare('SELECT event,n FROM journal_days').all()),[...new Set(told.map(t=>t.match(/"message":"([^"]*)/)?.[1]))].join(' | '));
await srv.close();api.closeAllConnections();api.close();process.exit(fail?1:0);
