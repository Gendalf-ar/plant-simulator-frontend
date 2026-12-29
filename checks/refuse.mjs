import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/refuse',logLevel:'error',esbuild:{jsx:'automatic'}});
const RQ=(await import('module')).createRequire(root+'/package.json');const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,D=await L('/src/data/decor.ts'),SY=await L('/src/utils/saveSync.ts'),FG=await L('/src/components/Decor/DecorFigures.tsx');
const {renderToStaticMarkup:rs}=RQ('react-dom/server'),{createElement:h}=RQ('react');

// Вход из Telegram, часы телефона спешат на 40 дней, сервер подменён
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();
const RealNow=Date.now.bind(Date);let ahead=40*864e5;Date.now=()=>RealNow()+ahead;
globalThis.addEventListener=()=>{};globalThis.document={hidden:false,addEventListener:()=>{}};
globalThis.Telegram={WebApp:{initData:'x',initDataUnsafe:{user:{id:7}}}};
let server=null,refuse=false,puts=0;
globalThis.fetch=async(u,o)=>{let status=200,body={};if(String(u).endsWith('/save')){if(o.method==='GET')body={save:server,now:RealNow()};else{puts++;const b=JSON.parse(o.body);if(refuse){status=422;body={save:server,now:RealNow()}}else{server={revision:b.baseRevision+1,device:b.device,savedAt:RealNow(),data:b.data};body={revision:server.revision,now:RealNow()}}}}return new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}})};
const C=await L('/src/services/cloudSave.ts'),K=await L('/src/utils/clock.ts'),CS=(await L('/src/store/cloudStore.ts')).useCloudStore,N=(await L('/src/store/notificationStore.ts')).useNotificationStore;
const wait=ms=>new Promise(r=>setTimeout(r,ms));let told='';N.subscribe(x=>told+=JSON.stringify(x));
g().claimDailyReward();const fdate=g().lastDailyRewardDate;C.startCloudSave();await wait(400);
ok(CS.getState().status==='saved'&&server?.revision>=1,'saved',CS.getState().status);ok(Math.abs(K.getNow()-RealNow())<1500,'server time used');
ok(g().lastDailyRewardDate<fdate&&g().lastDailyRewardDate===new Date(RealNow()).toISOString().slice(0,10),'gift date back to today',g().lastDailyRewardDate);ok(!g().claimDailyReward(),'no second gift');
const honest=g().profile.coins;refuse=true;G.setState({profile:{...g().profile,coins:1e9}});await wait(2600);
ok(g().profile.coins===honest,'refused: honest coins are back',g().profile.coins);ok(CS.getState().status==='saved','status ok');ok(/не заработать/.test(told),'player is told');
const n=puts;await wait(2500);ok(puts===n,'no loop of refusals',puts-n);
refuse=false;g().addCoins(50);await wait(2600);ok(server.data.game.state.profile.coins===honest+50,'plays on');
await s.close();process.exit(f?1:0);
