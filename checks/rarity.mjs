import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/rarity',logLevel:'error',esbuild:{jsx:'automatic'}});
const RQ=(await import('module')).createRequire(root+'/package.json');const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,D=await L('/src/data/decor.ts'),SY=await L('/src/utils/saveSync.ts'),FG=await L('/src/components/Decor/DecorFigures.tsx');
const {renderToStaticMarkup:rs}=RQ('react-dom/server'),{createElement:h}=RQ('react');
let now=new Date(2026,11,26,15).getTime();const RD=Date;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now)}};globalThis.Date.now=()=>now;const DAY=864e5;
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;const q=i=>g().inventory.find(x=>x.id===i)?.quantity??0;
const E=await L('/src/data/events.ts'),R=await L('/src/data/rarity.ts'),{SEED_STRAINS:S}=await L('/src/config/seeds/index.ts'),{RARE_STRAINS:X}=await L('/src/config/seeds/rare.ts'),RG=await L('/src/config/seeds/registry.ts'),{EQUIPMENT_SHOP:Q}=await L('/src/config/equipment/index.ts'),SH=(await L('/src/services/shopService.ts')).shopService,DS=await L('/src/utils/dayShop.ts'),IM=await L('/src/data/imagePaths.ts'),PF=await L('/src/components/Art/plantFrames.ts'),LK=await L('/src/config/seeds/look.ts'),P=(await L('/src/store/plantStore.ts')).usePlantStore,fs=await import('fs');
const RS=await import('file:///'+(process.env.BACKEND_DIR??root+'/../plant-simulator-backend')+'/src/rarity.ts');
const file=u=>fs.existsSync(root+'/public'+u);
// server stock matches the game
const all=RS.RARITY_SETS.flat();for(const i of all){const d=R.describeRarity(i.id,i.kind);ok(d&&d.name&&d.text,'known '+i.id,d?.name)}
ok(all.filter(i=>i.kind==='seeds').length===X.filter(x=>x.id!=='strawberry-snow-maiden').length&&all.filter(i=>i.kind==='frame').length===R.FRAMES.filter(x=>x.id!=='frame-newyear').length&&all.filter(i=>i.kind==='decor').length===D.DECOR.filter(d=>d.isRare).length,'every rarity is in the shop');
ok(RS.RARITY_SETS.every(s=>s.filter(i=>i.kind==='equipment').length===1&&s.filter(i=>i.kind==='seeds').length===2),'each set: one tool, two strains');
// seeds
const looks=new Set(S.filter(s=>s.category!=='weed').map(s=>{const l=LK.getStrainLook(s.id);return l.variety+l.fruit+l.form}));
for(const s of X){ok(RG.findStrain(s.id)===s&&!S.some(y=>y.id===s.id),'only rare list '+s.id);const l=LK.getStrainLook(s.id);ok(file(PF.getSeedPacket(l.variety,l.fruit,l.form)),'packet '+s.id);if(l.variety!=='weed')ok(!looks.has(l.variety+l.fruit+l.form),'own look '+s.id);
 const same=S.filter(y=>y.requiredLevel<=s.requiredLevel);const perHour=y=>y.harvest.coins/y.growthMinutes;const near=S.filter(y=>y.growth===s.growth);const norm=y=>perHour(y)/(1+.08*(y.requiredLevel-1));const best=Math.max(...near.map(norm));ok(norm(s)<=best*1.03,'not stronger '+s.id,(norm(s)/best).toFixed(2)+' of best, appetite '+s.appetite.toFixed(2))}
ok(!SH.getAllItems().some(i=>X.some(s=>s.id===i.id)),'rare seeds not in shop');
// gear
const pots=Q.pots.filter(p=>!p.retired),gp=Q.pots.find(p=>p.id==='pot-glazed'),bp=Math.max(...pots.filter(p=>p.requiredLevel<=gp.requiredLevel).map(p=>p.bonusGrowth));ok(gp.bonusGrowth<=bp*1.03&&gp.bonusGrowth>bp,'pot power',gp.bonusGrowth/bp);
const gl=Q.lights.find(p=>p.id==='led-dawn'),bl=Math.max(...Q.lights.filter(p=>p.type==='led'&&!p.retired&&p.requiredLevel<=gl.requiredLevel).map(p=>p.lightEfficiency));ok(gl.lightEfficiency<=bl*1.03&&gl.lightEfficiency>bl,'lamp power',gl.lightEfficiency/bl);
for(const c of ['Горшки','Освещение','Свет','Лампы'])ok(!(SH.getByCategory?.(c)??[]).some(i=>['pot-glazed','led-dawn','can-copper'].includes(i.id)),'hidden in shop '+c);
{let bad=0;const mk=DS.createDayOffers;for(let i=0;i<400;i++){const o=mk('2027-'+i,{level:1+i%50,coins:1e6,inventory:[]});if((o.offers??o)?.some?.(x=>/glazed|dawn|copper/.test(x.itemId)||X.some(s=>s.id===x.itemId)))bad++}ok(!bad,'not in day shop',mk.name)}
for(const id of ['can-copper','pot-glazed','led-dawn'])ok(file(IM.getEquipmentImage(id)),'image '+id);ok(file('/images/equipment/scene/pot-glazed.webp')&&file('/images/equipment/scene/'+IM.getLampModel('led-dawn')+'-on.webp'),'scene images');
// deliveries
const fp0=SY.getFingerprint(g());const d=(id,itemId,kind,count=1)=>({id,itemId,kind,count});
ok(g().takeDelivery(d(1,'tomato-comet','seeds',3))&&q('tomato-comet')===3&&!g().takeDelivery(d(1,'tomato-comet','seeds',3))&&q('tomato-comet')===3,'seeds once');ok(SY.getFingerprint(g())!==fp0,'synced');
ok(g().takeDelivery(d(2,'pot-glazed','equipment',20))&&q('pot-glazed')===20,'20 pots');ok(g().takeDelivery(d(3,'led-dawn','equipment'))&&q('led-dawn')===1&&g().takeDelivery(d(4,'can-copper','equipment'))&&q('can-copper')===1,'lamp and can');
ok(g().takeDelivery(d(5,'figure-fox','decor'))&&g().decorOwned.includes('figure-fox'),'decor');ok(g().takeDelivery(d(6,'frame-gold','frame'))&&g().frame==='frame-gold','frame on');g().setFrame('frame-leaves');ok(g().frame==='frame-gold','foreign frame refused');g().setFrame(null);ok(g().frame===null,'frame off');
ok(!g().takeDelivery(d(7,'pot-future','equipment'))&&!g().takeDelivery(d(8,'x',null))&&!g().takenDeliveries.includes(7),'unknown item waits for update');
const c0=coins();for(const id of ['tomato-comet','pot-glazed','led-dawn','can-copper'])ok(!g().sellItem(id)&&R.isRareItem(id),'cannot sell '+id);ok(coins()===c0,'coins same');ok(!g().buyDecor('figure-windmill'),'rare decor not for coins');ok(!g().buySeed('weed-amber'),'rare seeds not for coins');
const equal=JSON.stringify(g().takenDeliveries);ok(equal==='[1,2,3,4,5,6]','taken',equal);
// equip and plant
G.setState(x=>({profile:{...x.profile,level:12}}));g().equipItem('pot','pot-glazed');g().equipItem('light','led-dawn');ok(g().selectedEquipment.potId==='pot-glazed'&&g().selectedEquipment.lightId==='led-dawn','equipped');
ok(P.getState().plantSeed(1,'tomato-comet')&&P.getState().plants.at(-1).strainId==='tomato-comet','plant grows',P.getState().plants.length);
// activity
const n9=g().activity.orders;G.setState({orders:[{id:'o1',variety:'tomato',delivered:1,count:1,coins:10,exp:1,expiresAt:now+1e9}]});g().claimOrder('o1');ok(g().activity.orders===n9+1,'order counted');
G.setState({event:{week:2973,done:Object.fromEntries(E.getWeekEvent(2973).tasks.map(t=>[t.id,t.target])),strains:[],claimed:[]}});ok(g().claimEventPrize(2973)&&g().activity.eventWeeks.join()==='2973','event week counted');
// server understands the save
const {DatabaseSync}=await import('node:sqlite');const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE beta_testers (player_id INTEGER PRIMARY KEY, code_id INTEGER NOT NULL)');const SV=RS.createRarity(db);const save={game:{state:JSON.parse(JSON.stringify(g()))},plants:{state:{plants:[]}}};const at=(2973-0)*7*DAY-3*DAY+DAY;
SV.awardSave(1,save,at);ok(SV.describe(1,at).tokens===4,'server gives tokens for the prize',SV.describe(1,at).tokens);save.game.state.activity.orders=9;SV.awardSave(1,save,at);ok(SV.describe(1,at).tokens===7,'and for orders');
{const old=JSON.parse(JSON.stringify(save));delete old.game.state.activity;SV.awardSave(2,old,at);ok(SV.describe(2,at).tokens===4,'prize taken before the update counts')}
// old save
const o=JSON.parse(JSON.stringify(g()));for(const k of ['activity','takenDeliveries','frames','frame'])delete o[k];const mg=G.persist.getOptions().merge(o,G.getInitialState());ok(mg.activity.orders===0&&mg.takenDeliveries.length===0,'old save opens');
// render
const {MemoryRouter:MR}=RQ('react-router-dom');
const RSx=(await L('/src/store/rarityStore.ts')).useRarityStore,PG=(await L('/src/pages/RarityShop.tsx')).RarityShop,MC=(await L('/src/pages/ManageCodes.tsx')).ManageCodes,RP=(await L('/src/components/Rarity/RarityPicture.tsx')).RarityPicture;
ok(rs(h(MR,null,h(PG))).includes('в Telegram'),'outside telegram');ok(rs(h(MR,null,h(MC))).includes('Загружаем'),'codes page');
for(const i of all)ok(rs(h(RP,i)).length>120,'picture '+i.id);
console.log(f?'FAIL total '+f:'PASS all');await s.close();process.exit(f?1:0);
