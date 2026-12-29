import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/crops',logLevel:'error'});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,P=(await s.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore,R=await s.ssrLoadModule('/src/utils/rosin.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts'),{getHarvestReward}=await s.ssrLoadModule('/src/utils/harvestReward.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;
const T=await s.ssrLoadModule('/src/utils/training.ts');const {growPlants}=await s.ssrLoadModule('/src/services/trialMode.ts');const near=(a,b,e=1e-6)=>Math.abs(a-b)<e;
const GT=await s.ssrLoadModule('/src/utils/growthTime.ts');const GC=await s.ssrLoadModule('/src/utils/growthCalculator.ts');
const lvl=n=>G.setState(st=>({profile:{...st.profile,coins:1e6,level:n}}));lvl(20);
const W=await s.ssrLoadModule('/src/utils/waves.ts'),WV=await s.ssrLoadModule('/src/config/seeds/waves.ts'),N=await s.ssrLoadModule('/src/utils/nutrition.ts'),B=await s.ssrLoadModule('/src/utils/boosters.ts'),O=await s.ssrLoadModule('/src/data/orders.ts'),SL=await s.ssrLoadModule('/src/data/stageLabels.ts'),SO=await s.ssrLoadModule('/src/utils/soil.ts'),A=await s.ssrLoadModule('/src/data/album.ts');
const p=()=>P.getState().plants[0];const care=q=>({...q,waterLevel:75,nitrogen:90,phosphorus:90,potassium:90,nutrition:90,health:100,flood:0,diseases:[],salts:0});
const mk=id=>{P.setState({plants:[]});g().addSeed(id);ok(P.getState().plantSeed(1,id),'planted '+id);};
const grow=(max=4000)=>{let k=0;while(k++<max&&!(p().stage==='fruiting'&&p().progress>=100)){now+=6e4;P.setState({plants:GC.updatePlants(P.getState().plants.map(care))});}return k;};
for(const id of ['strawberry-elizabeth','basil-genovese','mint-peppermint']){mk(id);const first=grow(),st=g().profile.totalHarvests;const life=p().growthDays;let r=P.getState().harvest(p().plantId);ok(r&&r.wavesLeft===2&&P.getState().plants.length===1,'bush stays',r?.wavesLeft);
 ok(p().stage==='flowering'&&p().progress===0&&p().wavesDone===1&&!P.getState().harvest(p().plantId),'grows again, no double harvest');const m=GT.getMinutesToHarvest(p());const again=grow();ok(Math.abs(again/first-.55)<.07,'next is faster',first+' '+again);ok(Math.abs(m/again-1)<.12,'forecast right',m.toFixed(1)+' '+again);ok(p().growthDays>life,'diary goes on');const d=p().diary??[];ok(d.every((q,i)=>!i||q[0]>=d[i-1][0]),'diary in order',d.length);
 r=P.getState().harvest(p().plantId);ok(r.wavesLeft===1,'one left');
 // an app restart must not shrink the bush
 const before=JSON.stringify([p().vegDurationDays,p().growthDays]);await P.persist.rehydrate();ok(JSON.stringify([p().vegDurationDays,p().growthDays])===before,'reload keeps it');
 grow();r=P.getState().harvest(p().plantId);ok(r.wavesLeft===0&&P.getState().plants.length===0&&g().profile.totalHarvests===st+3,'pot is free after three');}
// away for a day: one ripe wave, not three
mk('basil-genovese');for(let i=0;i<3;i++){now+=864e5;P.setState({plants:GC.updatePlants(P.getState().plants)});}ok(p().stage==='fruiting'&&p().progress===100&&!p().wavesDone,'waits for the owner');
// boosters and pollen start over
P.setState({plants:[{...p(),health:100,boosters:{organic:1,bloom:1},pollenTaken:true}]});const nx=W.startNextWave(p());ok(nx.boosters.organic===1&&nx.boosters.bloom===undefined&&!nx.pollenTaken,'boosters start over');
// herbs
const hb={...nx,stage:'fruiting',progress:50};ok(!B.suitsPlant('bloom',hb)&&B.suitsPlant('organic',hb),'no bloom booster');const pl=N.getFeedPlan(hb);ok(pl.n>pl.k&&pl.n>pl.p,'herbs want nitrogen');ok(SL.getStageLabel('flowering','mint')==='Кущение'&&SL.getStageLabel('flowering','tomato')==='Цветение','labels');
P.setState({plants:[{...hb,stage:'flowering'}]});ok(!P.getState().collectPollen(p().plantId),'no pollen from herbs');
// sunflower pot
const pot=v=>({volumeMultiplier:v});const S='sunflower-mammoth';ok(near(W.getPotFactor({variety:'sunflower',strainId:S},pot(1.3)),1)&&W.getPotFactor({variety:'sunflower',strainId:S},pot(.7))<.83&&W.getPotFactor({variety:'sunflower',strainId:'sunflower-teddy-bear'},pot(.7))===1&&W.getPotFactor({variety:'tomato'},pot(.7))===1,'tight pot');
const fr=SEED_STRAINS.filter(x=>['strawberry','basil','mint','sunflower'].includes(x.category));ok(fr.length===20&&new Set(SEED_STRAINS.map(x=>x.id)).size===SEED_STRAINS.length,'20 new strains',SEED_STRAINS.length);
for(const v of ['strawberry','basil','mint','sunflower']){ok(A.getStrainsOf(v).length>=3,'album '+v);}
// income per hour of the whole life against other crops
const rate=x=>{const w=WV.getWaves(x.category);return x.harvest.coins*w/(x.growthMinutes/60*(1+.55*(w-1)))/(1+.08*(x.requiredLevel-1));};for(const gr of[60,180,480,1440]){const old=SEED_STRAINS.filter(x=>x.growth===gr&&!fr.includes(x)&&x.category!=='weed').map(rate),nw=fr.filter(x=>x.growth===gr).map(rate);console.log('INFO '+gr,'old',Math.min(...old).toFixed(0)+'-'+Math.max(...old).toFixed(0),'new',Math.min(...nw).toFixed(0)+'-'+Math.max(...nw).toFixed(0));ok(Math.max(...nw)<=Math.max(...old)*1.12,'not richer than others '+gr);}
const titles=new Set();for(let i=0;i<800;i++)for(const o of O.fillOrders([],20)){titles.add(O.getOrderTitle(o));}const tt=[...titles].filter(x=>/^Люб/.test(x));console.log('INFO',tt.join(' | '));ok(tt.some(x=>x==='Любая клубника')&&tt.some(x=>x==='Любой базилик')&&tt.some(x=>x==='Любые подсолнухи')&&tt.some(x=>x==='Любая мята'),'order titles');
console.log('INFO failures',f);await s.close();process.exit(0);
