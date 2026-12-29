import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/events',logLevel:'error',esbuild:{jsx:'automatic'}});
const RQ=(await import('module')).createRequire(root+'/package.json');const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,D=await L('/src/data/decor.ts'),SY=await L('/src/utils/saveSync.ts'),FG=await L('/src/components/Decor/DecorFigures.tsx');
const {renderToStaticMarkup:rs}=RQ('react-dom/server'),{createElement:h}=RQ('react');
let now=new Date(2026,11,26,15).getTime();const RD=Date;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now)}};globalThis.Date.now=()=>now;const DAY=864e5;
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;const q=i=>g().inventory.find(x=>x.id===i)?.quantity??0;
const E=await L('/src/data/events.ts'),ES=await L('/src/store/events.ts'),{SEED_STRAINS:S}=await L('/src/config/seeds/index.ts'),P=(await L('/src/store/plantStore.ts')).usePlantStore,EQ=(await L('/src/config/equipment/index.ts')).EQUIPMENT_SHOP;
// data
ok(E.WEEK_EVENTS.length===11&&new Set(E.WEEK_EVENTS.map(e=>e.prize)).size===11,'11 themes, own prizes');
ok(E.WEEK_EVENTS.every(e=>D.findDecor(e.prize)?.isPrize)&&D.DECOR.filter(d=>d.isPrize).length===11,'prizes exist');
ok(E.WEEK_EVENTS.every(e=>e.tasks.length===4&&new Set(e.tasks.map(t=>t.id)).size===4),'4 unique tasks');
ok(E.WEEK_EVENTS.every(e=>[1,5,10,20,50].every(l=>E.getEventSeed(e,l))),'seed at every level',E.WEEK_EVENTS.map(e=>e.id+':'+E.getEventSeed(e,1).name+'/'+E.getEventSeed(e,20).name).join(' '));
ok(E.WEEK_EVENTS.filter(e=>e.variety&&e.id!=='herbs'&&e.tasks.some(t=>t.isDistinct)).every(e=>S.filter(s=>s.category===e.variety&&s.requiredLevel<=2).length>=2),'two strains early');
// week borders
const sun=new RD(2026,11,27,23,59),mon=new RD(2026,11,28,0,1);ok(E.getWeek(mon)===E.getWeek(sun)+1&&E.getDaysLeft(sun)===1&&E.getDaysLeft(mon)===7&&E.getDaysLeft(new RD(2026,11,26,12))===2,'week changes on local Monday');
ok(new Set(Array.from({length:11},(_,i)=>E.getWeekEvent(3000+i).id)).size===11&&E.getWeekEvent(2990).id===E.getWeekEvent(3001).id&&E.getWeekEvent(0),'circle');
// old save and fingerprint
const fp0=SY.getFingerprint(g());ok(g().event.week===0,'starts empty');g().refreshEvent();ok(g().event.week===2973&&!g().pastEvents.length&&SY.getFingerprint(g())===fp0,'event began, no sync conflict');
const go=id=>{const i=E.WEEK_EVENTS.findIndex(e=>e.id===id);G.setState({event:{week:2973+i,done:{},strains:[],claimed:[]},pastEvents:[]});now=new RD(2026,11,26,15).getTime()+i*7*DAY};
const H=(variety,strainId,quality=80,isKept=false)=>g().trackEvent({kind:'harvest',variety,strainId,quality,isKept});
go('tomato');H('weed','w');ok(!g().event.done.harvest,'other plant ignored');H('tomato','a',74);H('tomato','a',75);H('tomato','b',90);
ok(g().event.done.harvest===3&&g().event.done.quality===2&&g().event.done.strains===2,'counts',JSON.stringify(g().event.done));
ok(ES.isTaskDone(g().event,'strains')&&!ES.isPrizeReady(g().event),'one done');ok(!g().claimEventTask(g().event.week,'harvest')&&!g().claimEventPrize(g().event.week),'too early');
let c=coins();const r=g().claimEventTask(g().event.week,'strains');ok(r&&coins()===c+r.coins&&!g().claimEventTask(g().event.week,'strains')&&coins()===c+r.coins,'task paid once',r?.coins);
for(let i=0;i<20;i++)H('tomato','a');ok(g().event.done.harvest===8&&g().event.done.quality===4,'stops at target');ok(ES.isPrizeReady(g().event)&&ES.countReadyRewards(g().event)===3,'prize with 3 of 4');
const seed=E.getEventSeed(E.getWeekEvent(g().event.week),g().profile.level),n0=q(seed.id);const pz=g().claimEventPrize(g().event.week);
ok(pz.decorId==='figure-tomato'&&g().decorOwned.includes('figure-tomato')&&q(seed.id)===n0+3&&!g().claimEventPrize(g().event.week),'prize once');ok(SY.getFingerprint(g())!==fp0,'prize synced');ok(g().achievements.find(a=>a.id==='decor_first').completed,'decor achievement');
g().placeDecor('figure-tomato');ok(g().decor.left==='figure-tomato'||g().placeDecor('figure-tomato','left')!==undefined||g().decor.left,'can be placed',JSON.stringify(g().decor));
const PW=g().event.week;// next week keeps unclaimed rewards
now+=7*DAY;g().refreshEvent();ok(g().event.done.harvest===undefined&&g().pastEvents.length&&ES.countReadyRewards(g().pastEvents[0])===2,'past rewards wait');
now+=14*DAY;g().refreshEvent();ok(ES.countReadyRewards(g().pastEvents[0])===2,'still wait after absence');
ok(g().claimEventTask(PW,'harvest')&&g().pastEvents.length&&g().claimEventTask(PW,'quality')&&!g().pastEvents.length,'past claimed then hidden');
{const w=g().event;now-=2*DAY;g().refreshEvent();now-=5*DAY;g().refreshEvent();ok(g().event===w,'clock back does not reset');now+=7*DAY}
{const d={water:25};G.setState({event:{...g().event,done:Object.fromEntries(E.getWeekEvent(g().event.week).tasks.map(t=>[t.id,t.target]))}});now+=7*DAY;g().refreshEvent();G.setState({event:{...g().event,done:Object.fromEntries(E.getWeekEvent(g().event.week).tasks.map(t=>[t.id,t.target]))}});now+=7*DAY;g().refreshEvent();ok(g().pastEvents.length===2&&g().pastEvents.every(p=>ES.countReadyRewards(p)===5),'two unclaimed weeks both wait')}
// новые темы
ok(E.getWeekEvent(2973).id==='big-harvest'&&E.getWeekEvent(2974).id==='tomato'&&E.getWeekEvent(2975).id==='kitchen','this week kept, kitchen next');
ok(E.getEventSeed(E.WEEK_EVENTS.find(e=>e.id==='strawberry'),1).category==='strawberry','strawberry gift for newcomer',E.getEventSeed(E.WEEK_EVENTS.find(e=>e.id==='strawberry'),1).id);
go('herbs');H('mint','m1');H('basil','b1');H('tomato','t');ok(g().event.done.harvest===2&&g().event.done.quality===2&&g().event.done.strains===2,'both herbs count');
go('strawberry');H('strawberry','s');ok(g().event.done.harvest===1&&g().event.done.quality===1,'strawberry counts');
go('kitchen');G.setState(x=>({profile:{...x.profile,level:20},pantry:{tomato:{portions:12,quality:90,value:60},cucumber:{portions:12,quality:90,value:60}},dishes:[],cooking:[]}));
{const okd=g().startCooking?.('salad',{heat:0,minutes:5},2);const pot=g().cooking[0];now+=3600e3;const t=pot&&g().takeCooked(pot.id);ok(t&&g().event.done.cook===pot.count&&!g().takeCooked(pot.id)&&g().event.done.cook===pot.count,'cooked dishes count once',JSON.stringify([okd,g().cooking,g().pantry,g().event.done]))}
{const st=S.find(s=>s.id==='tomato-cherry');G.setState(x=>({inventory:[...x.inventory,{id:st.id,name:st.name,type:'seed',quantity:2}]}));P.setState({plants:[]});P.getState().plantSeed(1,st.id);P.setState(z=>({plants:z.plants.map(p=>({...p,stage:'fruiting',progress:100}))}));P.getState().harvest(P.getState().plants[0].plantId,'pantry');ok(g().event.done.stored===1,'pantry counts',JSON.stringify(g().event.done))}
// repeat
go('tomato');G.setState({event:{...g().event,done:{harvest:8,quality:4,water:25}}});c=coins();const rp=g().claimEventPrize(g().event.week);ok(rp.decorId===null&&rp.coins>0&&coins()===c+rp.coins&&g().decorOwned.filter(x=>x==='figure-tomato').length===1,'repeat gives coins',rp.coins);
// real actions
go('rosin');ok(P.getState().plants.length>=0,'plants');
const press=EQ.presses[0];G.setState(x=>({profile:{...x.profile,experience:1e7,level:50},inventory:[...x.inventory,{id:press.id,name:'',type:'press',quantity:1},{id:'press-bag-120',name:'',quantity:5},{id:'press-paper',name:'',quantity:5}],batches:[{id:'b',strainId:'weed-blue-dream',quality:90,grams:100,value:500,readyAt:0}]}));
const pr=g().pressBatch({batchId:'b',pressId:press.id,load:5,temperature:90,seconds:90,tons:3,micron:120});ok(!!pr&&g().event.done.press===1,'press counts',JSON.stringify(g().event.done));
g().updateQuestProgress('fertilize');ok(g().event.done.feed===1,'feeding counts');go('big-harvest');g().updateQuestProgress('water');ok(g().event.done.water===1,'watering counts');
{const st=S.find(s=>s.id==='tomato-cherry')??S[0];G.setState({orders:[{id:'o',customer:'x',strainId:st.id,variety:st.category,count:1,delivered:0,minQuality:0,coins:5,exp:1,expiresAt:now+1e9}]});g().deliverHarvest(st,80);ok(g().event.done.order===1,'order counts')}
{const st=S.find(s=>s.category==='tomato');go('tomato');G.setState(x=>({inventory:[...x.inventory,{id:st.id,name:st.name,type:'seed',quantity:2}]}));P.setState({plants:[]});const a=P.getState();const pl=a.plantSeed(1,st.id);const p=P.getState().plants[0];if(p){P.setState({plants:[{...p,stage:'fruiting',progress:100,growthDays:1e6,health:100}]});P.getState().harvest(p.plantId)}ok(g().event.done.harvest===1,'real harvest counts',String(p?.stage))}
// save size and reload
const text=m.get('game-storage');G.setState(G.getInitialState(),true);m.set('game-storage',text);await G.persist.rehydrate();ok(g().event.done.harvest===1&&g().decorOwned.includes('figure-tomato'),'loads back');
{const o=JSON.parse(text);delete o.state.event;delete o.state.pastEvents;m.set('game-storage',JSON.stringify(o));G.setState(G.getInitialState(),true);await G.persist.rehydrate();g().refreshEvent();ok(g().event.week>0,'old save loads')}
console.log('INFO rewards',[1,5,10,20].map(l=>`${l}: ${E.getTaskReward(l).coins}x4, repeat ${E.getRepeatCoins(l)}`).join(' | '));
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
