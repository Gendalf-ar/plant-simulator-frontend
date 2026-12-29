import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/train',logLevel:'error'});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,P=(await s.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore,R=await s.ssrLoadModule('/src/utils/rosin.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts'),{getHarvestReward}=await s.ssrLoadModule('/src/utils/harvestReward.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;
const T=await s.ssrLoadModule('/src/utils/training.ts');const {growPlants}=await s.ssrLoadModule('/src/services/trialMode.ts');const near=(a,b,e=1e-6)=>Math.abs(a-b)<e;
const GT=await s.ssrLoadModule('/src/utils/growthTime.ts');const GC=await s.ssrLoadModule('/src/utils/growthCalculator.ts');
const lvl=n=>G.setState(st=>({profile:{...st.profile,coins:1e6,level:n}}));lvl(20);
const mk=(id,o={})=>{P.setState({plants:[]});g().addSeed(id);P.getState().plantSeed(1,id);const p=P.getState().plants[0];const age=p.seedDurationDays+p.sproutDurationDays+1;P.setState({plants:[{...p,stage:'vegetative',progress:50,growthDays:age,...o}]});return p.plantId};
const p=()=>P.getState().plants[0],t=(h)=>P.getState().trainPlant(p().plantId,h);
const photo=SEED_STRAINS.find(x=>x.category==='weed'&&x.floweringType==='photoperiod').id,auto=SEED_STRAINS.find(x=>x.category==='weed'&&x.floweringType!=='photoperiod').id;
// canna, photoperiod
mk(photo);ok(T.getTopOffer(p()).crop===8&&t('top')&&p().training.crop===8,'first top');ok(!t('top')&&T.getHealingDays(p())>0,'heals first',T.getHealingDays(p()).toFixed(2)+' of '+p().totalDays);
let h=T.getHealingDays(p()),a=p().growthDays;ok(near(T.growOlder(p(),a,h),a+h/2)&&near(T.growOlder(p(),a,2*h),a+h)&&near(T.growOlder(p(),a,2*h+3),a+h+3),'slow, then full speed');
let x=a;for(let i=0;i<50;i++)x=T.growOlder(p(),x,(2*h+3)/50);ok(near(x,a+h+3,1e-4),'steps do not matter');
P.setState({plants:[{...p(),growthDays:a+h+.01}]});ok(t('top')&&p().training.crop===16,'second top');P.setState({plants:[{...p(),growthDays:a+3*h}]});ok(!t('top'),'no third');
ok(t('tie')&&p().training.crop===22&&!t('tie'),'tie once');ok(!t('shoots'),'no shoots on canna');
// time to harvest is honest
mk(auto);const m0=GT.getMinutesToHarvest(p());t('top');const m1=GT.getMinutesToHarvest(p());ok(near(m1/m0-1,.04/(1-p().growthDays/p().totalDays),.004),'forecast knows',(m1/m0).toFixed(3));
ok(p().training.crop===-5&&!t('top')&&t('tie')&&p().training.crop===1,'auto: top hurts, tie helps');
// flowering
mk(photo,{stage:'flowering',progress:30});ok(T.getTopOffer(p()).crop===-15&&T.canTie(p()),'late top hurts');P.setState({plants:[{...p(),progress:60}]});ok(!t('tie'),'branches are stiff');
mk(photo,{stage:'flowering',progress:30,training:{crop:8,tops:1}});ok(T.getTopOffer(p())===null,'trained bush is not offered harm');
// harvest
mk(photo,{stage:'fruiting',progress:100,training:{crop:22}});const A=P.getState().previewHarvest(p().plantId);P.setState({plants:[{...p(),training:undefined}]});const B=P.getState().previewHarvest(p().plantId);
ok(near(A.reward.coins/B.reward.coins,1.22,.01)&&near(A.grams/B.grams,1.22,.05)&&A.quality===B.quality&&A.reward.exp===B.reward.exp,'crop only');ok(!t('top')&&!t('tie'),'ripe: nothing to do');
// tomato
mk('tomato-skorospelka',{progress:20});ok(T.getShoots(p()).count===0&&!t('shoots')&&!t('top')&&!t('tie'),'no shoots yet');
const st=(stage,progress)=>P.setState({plants:[{...p(),stage,progress}]});st('vegetative',50);ok(t('shoots')&&p().training.crop===3&&!t('shoots'),'fresh');st('flowering',20);t('shoots');st('flowering',80);t('shoots');ok(p().training.crop===9&&T.getShoots(p()).count===0,'all three');
mk('tomato-skorospelka',{stage:'flowering',progress:80});ok(T.getShoots(p()).count===3&&t('shoots')&&p().training.crop===5,'late: less');
mk('tomato-skorospelka',{stage:'fruiting',progress:50});ok(t('shoots')&&p().training.crop===3,'overgrown');
mk('tomato-skorospelka',{progress:50,health:0});ok(!t('shoots'),'dead');
for(const c of['pepper','cucumber','cactus']){mk(SEED_STRAINS.find(x=>x.category===c).id,{progress:60});ok(!t('top')&&t('tie')===(c==='cucumber')&&!t('shoots'),c)}
lvl(2);mk(photo);ok(!t('top'),'from level 3');lvl(20);
// real growth: one long step equals many short ones, and the wound costs exactly its share
const run=(n,cut)=>{mk(auto);const t0=now;if(cut)t('top');const from=p().growthDays;for(let i=0;i<n;i++){now+=12e5/n;P.setState({plants:GC.updatePlants(P.getState().plants.map(q=>({...q,waterLevel:70,nitrogen:90,phosphorus:90,potassium:90,nutrition:90,temperature:24,humidity:60})))})}now=t0;return p().growthDays-from};
const one=run(1,true),many=run(60,true),free=run(60,false);ok(near(one/many,1,.03),'offline equals online',one.toFixed(2)+' '+many.toFixed(2));ok(many<free&&free-many<4,'slower only while healing',(free-many).toFixed(2));
console.log('INFO failures',f);await s.close();process.exit(0);
