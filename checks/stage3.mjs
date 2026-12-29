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
const srv=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/stage3'+(process.argv[3]||'')});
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
const O=await L('/src/data/orders.ts'), W=await L('/src/utils/weather.ts'), SE=await L('/src/data/seasons.ts');
const fresh=()=>{P.setState({plants:[]});G.setState(G.getInitialState(),true);G.setState({lastSyncTime:t/1000});};
const quick=SEED_STRAINS.find(s=>s.growth===20);
// weather & seasons
for(const s of SE.SEASONS){const c={};let same=0;for(let d=1;d<=2000;d++){const w=W.getWeather(s,d);c[w.kind]=(c[w.kind]??0)+1;if(w.kind===W.getWeather(s,d+1).kind)same++}out(s,JSON.stringify(c),'same next',(same/20).toFixed(0)+'%');}
fresh();{let s='spring',bad=0;for(let d=1;d<60;d++){const tom=W.getTomorrowWeather(G.getState().season,G.getState().day);G.getState().advanceDay();const g=G.getState();if(W.getWeather(g.season,g.day).kind!==tom.kind)bad++;}ok(!bad,'forecast always comes true');
 const a=[G.getState().season,G.getState().day];fresh();t+=59*DAY;G.getState().syncDay();ok(G.getState().season===a[0]&&G.getState().day===60&&a[1]===60,'syncDay equals 59 advanceDay: '+a);}
ok(W.getDaysToNextSeason(1)===6&&W.getDaysToNextSeason(7)===7&&W.getDaysToNextSeason(13)===1,'days to next season');
// orders generation
let bad=[];const coins={};
for(let i=0;i<1500;i++){const lv=1+i%16;const o=O.fillOrders([],lv);
 if(o.length!==3||new Set(o.map(x=>x.id)).size!==3||new Set(o.map(x=>x.customer)).size!==3)bad.push('shape');
 if(o.filter(x=>x.strainId===quick.id).length!==1)bad.push('quick');
 for(const x of o){const st=SEED_STRAINS.find(s=>s.id===x.strainId);if(st&&st.requiredLevel>lv)bad.push('level');if(!(x.coins>0&&x.exp>0&&x.count>0))bad.push('reward');
  if(x.strainId===null&&!SEED_STRAINS.some(s=>s.category===x.variety&&s.requiredLevel<=lv&&s.growth!==20))bad.push('unreachable');
  if(lv===1){const k=x.strainId===quick.id?'quick':x.strainId?'strain':'any';(coins[k]??=[]).push(x.coins/x.count)}}}
ok(!bad.length,'1500 order sets valid '+[...new Set(bad)]);
for(const k in coins)out('  lvl1 bonus per harvest',k,Math.min(...coins[k]).toFixed(0)+'..'+Math.max(...coins[k]).toFixed(0));
// delivery
const mk=o=>({id:Math.random()+'',customer:'x',strainId:null,variety:'tomato',count:1,delivered:0,minQuality:0,coins:100,exp:5,expiresAt:t+1e9,...o});
const S=id=>SEED_STRAINS.find(s=>s.id===id),D=(id,q)=>G.getState().deliverHarvest(S(id),q);
fresh();G.setState({orders:[mk({id:'any'}),mk({id:'exact',strainId:'tomato-de-barao',minQuality:60}),mk({id:'old',variety:'pepper',expiresAt:t-1})]});
ok(D(quick.id,99)===null,'quick strain does not fill "any tomato"');ok(D('tomato-de-barao',80)?.id==='exact','exact order first');ok(D('tomato-de-barao',50)?.id==='any','then any');ok(D('tomato-de-barao',99)===null,'done orders take nothing');ok(D('pepper-vinni-pukh',99)===null,'expired takes nothing');
const c0=G.getState().profile.coins;ok(G.getState().claimOrder('any')&&G.getState().profile.coins===c0+100&&!G.getState().claimOrder('any'),'paid once');
G.getState().refreshOrders();ok(G.getState().orders.length===1&&G.getState().orders[0].id==='exact','expired removed, finished kept, pause holds');
t+=10*60e3;G.getState().refreshOrders();ok(G.getState().orders.length===3,'refilled after 10 min');const r=G.getState().orders;G.getState().refreshOrders();ok(G.getState().orders===r,'no needless updates');
const open=r.find(o=>!O.isOrderDone(o));ok(!G.getState().claimOrder(open.id),'unfinished not paid');G.getState().declineOrder(open.id);ok(G.getState().orders.length===2,'declined');
// harvest: season + order
const h=(season)=>{fresh();G.setState({season,orders:[mk({strainId:quick.id,count:2})]});P.getState().plantSeed(1,quick.id);P.setState(s=>({plants:s.plants.map(p=>({...p,stage:'fruiting',progress:100}))}));return P.getState().harvest(P.getState().plants[0].plantId)};
const su=h('summer'),sp=h('spring');ok(su.inSeason&&!sp.inSeason&&Math.abs(su.coins/sp.coins-1.25)<.02,'season price '+sp.coins+' -> '+su.coins);ok(su.order.delivered===1&&G.getState().orders[0].delivered===1,'harvest counted');
// old save
fresh();const old=JSON.parse(localStorage.getItem('game-storage'));delete old.state.orders;delete old.state.nextOrdersAt;localStorage.setItem('game-storage',JSON.stringify(old));await G.persist.rehydrate();G.getState().refreshOrders();ok(G.getState().orders.length===3,'old save gets orders');
await srv.close();out('failures',fail);process.exit(fail?1:0);
