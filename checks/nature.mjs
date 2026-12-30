import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/nature',logLevel:'error'});
const {useGameStore:G}=await s.ssrLoadModule('/src/store/gameStore.ts'),{usePlantStore:P}=await s.ssrLoadModule('/src/store/plantStore.ts'),N=await s.ssrLoadModule('/src/utils/nature.ts'),C=await s.ssrLoadModule('/src/store/clones.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),GT=await s.ssrLoadModule('/src/utils/growthTime.ts'),GC=await s.ssrLoadModule('/src/utils/growthCalculator.ts'),B=await s.ssrLoadModule('/src/config/seeds/breeding.ts'),{getFingerprint}=await s.ssrLoadModule('/src/utils/saveSync.ts'),{addClimate}=await s.ssrLoadModule('/src/utils/climateLog.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState(),p=()=>P.getState().plants[0],near=(a,b,e=1e-6)=>Math.abs(a-b)<e;
const lvl=(n,coins=1e6)=>G.setState(st=>({profile:{...st.profile,coins,level:n}}));
const photo=SEED_STRAINS.find(x=>x.category==='weed'&&x.floweringType==='photoperiod'),auto=SEED_STRAINS.find(x=>x.category==='weed'&&x.floweringType!=='photoperiod');
const Z={crop:0,speed:0,hardy:0,thrift:0},good={crop:8,speed:5,hardy:20,thrift:10};
const seed=(id,o={})=>{P.setState({plants:[]});g().addSeed(id);if(!P.getState().plantSeed(1,id))throw Error('not planted '+id);P.setState({plants:[{...p(),...o}]});return p().plantId};
const veg=(id,o={})=>seed(id,{stage:'vegetative',progress:50,nature:good,...o});
// бросок
const pure=SEED_STRAINS.find(x=>B.getStability(x)===100),mixed=SEED_STRAINS.reduce((a,b)=>B.getStability(b)<B.getStability(a)?b:a);
const stats=(st)=>{const L=Array.from({length:40000},()=>N.rollNature(st));return Object.fromEntries(Object.keys(Z).map(k=>{const v=L.map(n=>n[k]);return[k,{mean:v.reduce((a,b)=>a+b)/v.length,max:Math.max(...v),min:Math.min(...v)}]}).concat([['lucky',L.filter(n=>N.isLuckyNature(n)).length/L.length]]))};
const a=stats(pure),b=stats({...pure,genes:{...pure.genes,speed:[1,5],yield:[1,5],price:[1,5],hardiness:[1,5],thrift:[1,5]}});
ok(['crop','speed','hardy','thrift'].every(k=>Math.abs(a[k].mean)<.15&&Math.abs(b[k].mean)<.25),'average seed is ordinary',JSON.stringify(a));
ok(a.crop.max<=6&&b.crop.max>a.crop.max&&b.crop.max<=10,'unstable strains differ more',a.crop.max+' '+b.crop.max);ok(a.lucky>.08&&a.lucky<b.lucky&&b.lucky<.3,'lucky is rare',a.lucky.toFixed(3)+' '+b.lucky.toFixed(3));
ok(!Object.is(N.rollNature(pure,()=>.5).crop,-0),'no minus zero');
// новичок
lvl(2);seed(photo.id);ok(!p().nature,'level 2: ordinary seeds');lvl(20);seed(photo.id);ok(p().nature&&!('lineId' in p()),'level 3+: has character');
// влияние
seed(photo.id,{nature:Z});const v0=GT.getGrowthSpeed(p());P.setState({plants:[{...p(),nature:good}]});ok(near(GT.getGrowthSpeed(p())/v0,1.05),'speed');P.setState({plants:[{...p(),nature:{...good,speed:900,crop:900}}]});ok(near(GT.getGrowthSpeed(p())/v0,1.08)&&near(N.getNatureCrop(p()),1.14),'forged character is clamped');
const ripe=n=>{seed(photo.id,{nature:n,stage:'fruiting',progress:100});return P.getState().previewHarvest(p().plantId)};const h0=ripe(Z),h1=ripe(good),h2=ripe(undefined);ok(near(h1.reward.coins/h0.reward.coins,1.08,.01)&&h1.quality===h0.quality&&h1.reward.exp===h0.reward.exp,'crop only');ok(h2.reward.coins===h0.reward.coins,'old plants as before');
const live=(n,o)=>{seed(photo.id,{stage:'vegetative',progress:50,growthDays:photo.seedDurationDays+photo.sproutDurationDays+1,waterLevel:90,temperature:24,humidity:60,...o,nature:n});const t=now;now+=6e5;const q=GC.updatePlants(P.getState().plants)[0];now=t;return q};
const d0=90-live(Z).waterLevel,d1=90-live(good).waterLevel;ok(d0>0&&near(d1/d0,.9,.04),'thrift: drinks less',(d1/d0).toFixed(3));
const cl=n=>{seed(photo.id,{nature:n,stage:'vegetative',temperature:36,humidity:85});return addClimate(undefined,1,p())};ok(cl(good).temperature>cl(Z).temperature&&cl({...Z,hardy:-20}).temperature<cl(Z).temperature,'hardy: heat hurts less');
// когда можно резать
const cut=()=>P.getState().takeCutting(p().plantId);
for(const[n,o,yes]of[['seed',{stage:'seed'},0],['sprout',{stage:'sprout'},0],['veg',{},1],['early bloom',{stage:'flowering',progress:40},1],['late bloom',{stage:'flowering',progress:60},0],['ripe',{stage:'fruiting',progress:100},0],['dead',{health:0},0]]){G.setState({clones:[]});veg(photo.id,o);ok(!!cut()===!!yes,'cut: '+n)}
G.setState({clones:[]});veg(auto.id);ok(!cut()&&/Автоцвет/.test(N.getCutProblem(p())),'no autoflowers');
P.setState({plants:[{...p(),variety:'sunflower',isPhotoperiod:false}]});ok(!cut(),'no sunflower');lvl(2);veg(photo.id);ok(!cut(),'level');lvl(20,1);veg(photo.id);ok(!cut()&&g().profile.coins===1&&!g().clones.length,'no money: nothing changes');lvl(20);
// цена и потери
veg(photo.id);const c0=g().profile.coins;ok(cut()&&c0-g().profile.coins===N.getCutPrice(photo),'price');cut();cut();ok(!cut()&&p().cuts===3&&g().clones.length===1&&g().clones[0].cuttings===3,'three from one plant, one card');ok(near(N.getNatureCrop(p()),1.08*.94),'each cut costs 2%');
// посадка черенка
const line=g().clones[0],seeds=g().getSeedCount(photo.id),before=getFingerprint(g());P.setState({plants:[]});ok(P.getState().plantSeed(1,undefined,null,null,line.id),'planted');
ok(JSON.stringify(p().nature)===JSON.stringify(good)&&p().stage==='sprout'&&!p().cuts&&p().lineId===line.id,'exact copy, starts as a sprout');ok(g().getSeedCount(photo.id)===seeds&&g().clones[0].cuttings===2,'spends a cutting, not a seed');ok(getFingerprint(g())!==before,'saved to cloud');
{const t=now;now+=1000;const q=GC.updatePlants(P.getState().plants)[0];now=t;ok(q.stage==='sprout'&&q.progress<20,'stays a sprout',q.progress.toFixed(1))}
ok(!P.getState().plantSeed(1,undefined,null,null,'nope'),'unknown card');G.setState({clones:[{...line,cuttings:0}]});P.setState({plants:[]});ok(!P.getState().plantSeed(1,undefined,null,null,line.id)&&!P.getState().plants.length,'empty card');
// от клона в ту же карточку
G.setState({clones:[{...line,cuttings:1}]});P.getState().plantSeed(1,undefined,null,null,line.id);P.setState({plants:[{...p(),stage:'vegetative',progress:50}]});ok(cut()&&g().clones.length===1&&g().clones[0].cuttings===1,'clone of a clone: same card');
// место в питомнике
G.setState({clones:[]});for(let i=0;i<6;i++){now++;veg(photo.id);cut()}ok(g().clones.length===6&&new Set(g().clones.map(c=>c.name)).size===6&&new Set(g().clones.map(c=>c.id)).size===6,'six cards, different names');veg(photo.id);const was=g().profile.coins;ok(!cut()&&g().profile.coins===was,'full');
G.setState({clones:g().clones.map((c,i)=>i===2?{...c,cuttings:0}:c)});const gone=g().clones[2].id;ok(cut()&&g().clones.length===6&&!g().clones.some(c=>c.id===gone),'empty card gives way');
g().renameLine(g().clones[0].id,'  Моя   звезда ');ok(g().clones[0].name==='Моя звезда','rename');g().renameLine(g().clones[0].id,'  ');ok(g().clones[0].name==='Моя звезда','no empty name');
g().deleteLine(g().clones[0].id);ok(g().clones.length===5,'delete');
G.setState({ownStrains:[{id:'weed-own-x',name:'X',category:'weed',dna:B.getDna(photo),ideal:photo.idealConditions,motherId:photo.id,fatherId:photo.id,motherName:'',fatherName:'',generation:{kind:'S',n:1},note:'',createdAt:1}],clones:[{...line,strainId:'weed-own-x'}]});P.setState({plants:[]});ok(/питомник/.test(g().getDeleteProblem('weed-own-x')??''),'strain in the nursery is not deleted');
G.setState({ownStrains:[],clones:[]});ok(!getFingerprint(g()).includes('clones'),'old fingerprint is the same');
// доход: сад лучших клонов против обычных семян
const best={crop:6,speed:4,hardy:15,thrift:9};const inc=(N.getNatureCrop({nature:best,cuts:1})*N.getNatureSpeed({nature:best})/.96-1)*100;ok(inc>5&&inc<16,'best clones: a bonus, not a jump',inc.toFixed(1)+'%');
console.log('INFO failures',f);await s.close();process.exit(0);
