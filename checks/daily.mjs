import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;const RD=Date;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now)}};globalThis.Date.now=()=>now;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/daily',logLevel:'error'});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,P=(await s.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore,R=await s.ssrLoadModule('/src/utils/rosin.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts'),{getHarvestReward}=await s.ssrLoadModule('/src/utils/harvestReward.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;
const X=await s.ssrLoadModule('/src/utils/extraction.ts');
const weed=SEED_STRAINS.filter(x=>x.category==='weed');const q=i=>g().inventory.find(x=>x.id===i)?.quantity??0;
const C=await s.ssrLoadModule('/src/data/calendar.ts'),AL=await s.ssrLoadModule('/src/data/album.ts'),D=await s.ssrLoadModule('/src/utils/dayShop.ts'),{shopService:SH}=await s.ssrLoadModule('/src/services/shopService.ts');
const DAY=864e5;const total=l=>l.reduce((a,b)=>a+b,0);
// calendar
ok(C.CALENDAR.length===28,'28 days');ok(C.CALENDAR.every(d=>!d.gift||d.gift.kind!=='item'||Object.values(E).flat().some(i=>i.id===d.gift.id)),'gift items exist');
let given=0,c0=coins(),inv0=total(g().inventory.map(i=>i.quantity));
for(let i=0;i<28;i++){const cal=g().getCalendar();if(cal.day!==i+1||!cal.canClaim)ok(false,'day number',i);{const lv=g().profile.level,r=g().claimDailyReward();if(!r||g().claimDailyReward()||r.coins!==C.getCalendarReward(i+1,lv).coins)ok(false,'claim',i);given+=r.coins}now+=DAY*(1+i%3)}
ok(coins()-c0===given&&given>=total(C.CALENDAR.map(d=>d.coins)),'all coins, skipped days do not matter',coins()-c0);ok(q('treatment-fungicide')===1&&q('fertilizer-veg-basic')===3000,'items came',q('fertilizer-veg-basic'));
now-=DAY*(1+27%3);let cal=g().getCalendar();ok(cal.done===28&&!cal.canClaim&&cal.day===28,'last day stays shown');now+=DAY;cal=g().getCalendar();ok(cal.day===1&&cal.done===0&&cal.canClaim,'starts again');
// day shop: many dates, levels
let bad=0,n4=0,all=0;const gear=new Set();for(let d=0;d<400;d++)for(const level of[1,2,5,8,12,20]){const inv=[{id:'pot-small',quantity:1},{id:'box-open',quantity:1},{id:'press-neo',quantity:level>5?1:0}];const o=D.createDayOffers('2027-'+d,{level,coins:500*level,inventory:inv});all++;if(o.length===4)n4++;
 if(JSON.stringify(o)!==JSON.stringify(D.createDayOffers('2027-'+d,{level,coins:500*level,inventory:inv})))bad++;
 for(const x of o){const it=SH.getById(x.itemId);const lv=it.meta?.requiredLevel??1;if(!it||x.price<=x.fullPrice/2||x.price>=x.fullPrice||x.fullPrice!==it.price*x.count||lv>level+(x.type==='seed'?2:0)||inv.some(i=>i.quantity&&i.id===x.itemId&&!x.type.startsWith('press')&&x.count===1))bad++}gear.add(o.at(-1).itemId);if(new Set(o.map(x=>x.itemId)).size!==o.length)bad++}
ok(bad===0&&n4===all,'offers fair on every date',`${n4}/${all}, different gear ${gear.size}`);
// buying: every kind really arrives at the sale price
G.setState(st=>({profile:{...st.profile,coins:1e6,level:20}}));const kinds=new Set();let wrong=[];
for(let d=0;d<250;d++){now+=DAY;g().refreshDayShop();const before=g().dayShop;g().refreshDayShop();if(g().dayShop!==before)wrong.push('rerolled');for(const o of before.offers){const b=coins(),have=q(o.itemId);const it=Object.values(E).flat().find(i=>i.id===o.itemId);const unit=it?.volumePerUnit??it?.packSize??1;if(!g().buyDayOffer(o.itemId)||coins()!==b-o.price||q(o.itemId)!==have+o.count*unit||g().buyDayOffer(o.itemId))wrong.push(o.itemId);kinds.add(o.type)}G.setState(st=>({profile:{...st.profile,coins:1e6}}))}
ok(!wrong.length,'bought once at sale price',[...new Set(wrong)].join()+[...kinds].join());
G.setState(st=>({profile:{...st.profile,coins:0}}));now+=DAY;g().refreshDayShop();const o1=g().dayShop.offers[0];ok(!g().buyDayOffer(o1.itemId)&&!g().dayShop.offers[0].isBought&&coins()===0,'no coins, no purchase');
// resale never pays
G.setState(st=>({profile:{...st.profile,coins:1e6},inventory:[]}));let gain=0;for(let d=0;d<150;d++){now+=DAY;g().refreshDayShop();for(const o of g().dayShop.offers){const b=coins();g().buyDayOffer(o.itemId);while(q(o.itemId)>0&&g().sellItem(o.itemId));if(coins()>b)gain++}}ok(gain===0,'resale gives no profit');
// album
G.setState({album:{},claimedAlbumRewards:[]});ok(g().recordHarvest('tomato-cherry',70)==='new'&&g().recordHarvest('tomato-cherry',80)==='record'&&g().recordHarvest('tomato-cherry',75)===null&&g().album['tomato-cherry'].harvests===3&&g().album['tomato-cherry'].bestQuality===80,'album entry');
ok(g().claimAlbumReward('tomato:start')===0,'reward needs three');for(const x of SEED_STRAINS)g().recordHarvest(x.id,x.id==='tomato-cherry'?80:95);
ok(g().claimAlbumReward('tomato:gold')===0&&g().claimAlbumReward('tomato:all')===2000&&g().claimAlbumReward('tomato:all')===0,'set rewards');g().recordHarvest('tomato-cherry',90);let b=coins();for(const r of AL.ALBUM_REWARDS)g().claimAlbumReward(r.id);ok(g().claimedAlbumRewards.length===29&&AL.getReadyRewards(g().album,g().claimedAlbumRewards).length===0,'all fifteen',coins()-b);
// real harvest reaches the album
G.setState({album:{},selectedEquipment:{...g().selectedEquipment,potId:'pot-small',boxId:'box-open',substrateId:'substrate-soil-universal'},inventory:G.getInitialState().inventory});g().addSeed('tomato-cherry');P.setState({plants:[]});ok(P.getState().plantSeed(1,'tomato-cherry')===true,'plant');P.setState({plants:P.getState().plants.map(p=>({...p,stage:'fruiting',progress:100,health:90}))});const hr=P.getState().harvest(P.getState().plants[0].plantId);ok(hr?.albumNews==='new'&&g().album['tomato-cherry']?.harvests===1,'harvest writes album');
// old save
const o=JSON.parse(m.get('game-storage'));for(const k of['calendarClaims','album','claimedAlbumRewards','dayShop'])delete o.state[k];o.state.dailyStreak=3;o.state.lastDailyRewardDate='2026-01-01';o.state.batches=[{id:'1',strainId:'weed-og-kush',quality:88,grams:5,value:1,readyAt:0},{id:'2',kind:'hash',strainId:'weed-gelato-auto',quality:97,grams:5,value:1,readyAt:0}];o.state.pressNotes=[{strainId:'weed-blue-dream',quality:91,yieldPercent:20,score:1}];
G.setState(G.getInitialState(),true);m.set('game-storage',JSON.stringify(o));await G.persist.rehydrate();
ok(g().getCalendar().day===4&&g().album['weed-og-kush'].bestQuality===88&&g().album['weed-gelato-auto'].bestQuality===0&&g().album['weed-blue-dream'].harvests===1&&Object.keys(g().album).length===3,'old save');ok(Array.isArray(g().dayShop.offers)&&g().claimedAlbumRewards.length===0,'old save fields');
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
