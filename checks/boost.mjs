import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/boost',logLevel:'error'});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,P=(await s.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore,R=await s.ssrLoadModule('/src/utils/rosin.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts'),{getHarvestReward}=await s.ssrLoadModule('/src/utils/harvestReward.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;
const X=await s.ssrLoadModule('/src/utils/extraction.ts');
const B=await s.ssrLoadModule('/src/utils/boosters.ts'),{getGrowthSpeed}=await s.ssrLoadModule('/src/utils/growthTime.ts'),{updatePlantGrowth}=await s.ssrLoadModule('/src/utils/growthCalculator.ts').catch(()=>({})),GC=await s.ssrLoadModule('/src/utils/growthCalculator.ts'),IMG=await s.ssrLoadModule('/src/data/imagePaths.ts'),fs=await import('fs');
const weed=SEED_STRAINS.filter(x=>x.category==='weed');const near=(a,b,e=.002)=>Math.abs(a-b)<=e*Math.max(1,Math.abs(b));
const qty=i=>g().inventory.find(x=>x.id===i)?.quantity??0;
const grow=(id,o={})=>{P.setState({plants:[]});g().addSeed(id);P.getState().plantSeed(1,id);P.setState(st=>({plants:st.plants.map(p=>({...p,stage:'vegetative',progress:50,health:100,...o}))}));return P.getState().plants[0].plantId};
const pl=()=>P.getState().plants[0];const set=o=>P.setState(st=>({plants:st.plants.map(p=>({...p,...o}))}));
const W='weed-skunk-auto',T='tomato-skorospelka';const boost=k=>P.getState().boostPlant(pl().plantId,'booster-'+k);
G.setState(st=>({profile:{...st.profile,coins:1e6,level:1},batches:[]}));
// магазин
ok(E.boosters.length===4&&E.boosters.every(b=>fs.existsSync(root+'/public'+IMG.getEquipmentImage(b.id))),'pictures exist');
G.setState(st=>({profile:{...st.profile,level:20}}));
for(const b of E.boosters){const c=coins();for(let i=0;i<9;i++)g().buyEquipment('booster',b.id);ok(qty(b.id)===9&&c-coins()===9*b.price,'buy '+b.id,qty(b.id)+' '+(c-coins()))}
{const c=coins();g().sellItem('booster-root');ok(coins()-c<=45&&coins()>c&&qty('booster-root')===8,'sell for half',coins()-c)}
// вносим
grow(T);ok(boost('resin')===false&&qty('booster-resin')===9,'resin not for tomato');
ok(!P.getState().boostPlant('nope','booster-root')&&!P.getState().boostPlant(pl().plantId,'fertilizer-x'),'bad ids');
let sp=getGrowthSpeed(pl());ok(boost('root')&&qty('booster-root')===7&&near(getGrowthSpeed(pl())/sp,1.1),'root +10% speed',getGrowthSpeed(pl())/sp);
ok(!boost('root')&&qty('booster-root')===7,'no second dose');
grow(T,{stage:'flowering',progress:20});sp=getGrowthSpeed(pl());ok(boost('root')&&near(getGrowthSpeed(pl())/sp,1.025),'late root is weak, harmless',getGrowthSpeed(pl())/sp);
grow(W);ok(boost('resin')&&pl().boosters.resin===.25,'early resin weak');set({stage:'flowering',progress:40});ok(!boost('resin'),'still early: no waste');set({progress:50});ok(boost('resin')&&pl().boosters.resin===1&&!boost('resin'),'right time improves');
grow(W,{stage:'fruiting',progress:100});ok(['root','bloom','resin','organic'].every(k=>!boost(k)),'ripe refused');
grow(W,{health:0});ok(!boost('root'),'dead refused');
grow(T,{stage:'seed',progress:5});ok(B.getBoosterTiming('organic',pl())==='early'&&B.getBoosterTiming('root',pl())==='early','seed early');
grow(T,{stage:'flowering',progress:20});ok(B.findTimelyBooster(pl(),g().inventory)?.id==='booster-bloom'&&B.findTimelyBooster(pl(),[])===undefined,'hint only when owned');
// урожай
const crop=(id,k)=>{grow(id,{stage:'flowering',progress:80});if(k)ok(boost(k),'dose '+k);set({stage:'fruiting',progress:100});return P.getState().previewHarvest(pl().plantId)};
for(const i of['booster-bloom','booster-resin'])for(let k=0;k<60;k++)g().buyEquipment('booster',i);
let a=crop(T),b=crop(T,'bloom');ok(near(b.reward.coins/a.reward.coins,1.15,.01)&&b.grams>=a.grams,'bloom +15%',a.reward.coins+' '+b.reward.coins);
const got=P.getState().harvest(pl().plantId);ok(got.coins===b.reward.coins,'paid = shown');
// расход питания
const sim=k=>{now=Date.UTC(2026,5,1);grow(T,{stage:'vegetative',progress:10,nutrition:90,water:90,waterLevel:90,nitrogen:90,phosphorus:90,potassium:90});if(k)ok(boost(k),'dose '+k);G.setState({climate:{temperature:24,humidity:58,co2:420,at:now},externalTemperature:23});const s0=pl();let p=s0;for(let i=0;i<100;i++){now+=1000;p=GC.updatePlants([p])[0]}return{nu:s0.nutrition-p.nutrition,n:s0.nitrogen-p.nitrogen,w:s0.waterLevel-p.waterLevel,g:p.growthDays-(s0.growthDays??0)}};
{const u=sim(),v=sim('organic'),z=sim('root');console.log('INFO drain',JSON.stringify([u,v,z]));ok(u.nu>0&&near(v.nu/u.nu,.65,.02),'organic nutrition -35%',v.nu/u.nu);ok(u.n>0&&near(v.n/u.n,.65,.02),'organic npk -35%',v.n/u.n);ok(near(v.w,u.w,.02),'water same');ok(near(z.g/u.g,1.1,.01),'root grows 10% faster in the game',z.g/u.g)}
// смола проходит до розина
g().buyEquipment('freezer','freezer-chest');for(const i of['trichome-sifter','wash-machine','wash-ice','wash-bag-25','wash-bag-50','wash-bag-75','wash-bag-120'])g().buyEquipment('extraction',i);g().buyEquipment('press','press-neo');for(let i=0;i<5;i++)for(const i of['press-bag-25','press-bag-75','press-paper'])g().buyEquipment('pressSupply',i);
a=crop(W);P.getState().harvest(pl().plantId,'dry');b=crop(W,'resin');ok(b.resinBoost===1&&b.reward.coins===a.reward.coins,'resin: fresh price same');P.getState().harvest(pl().plantId,'dry');
let [x,y]=g().batches;ok(x.resinBoost===undefined&&y.resinBoost===1,'batch keeps boost');now+=864e5;
const spot=R.getSweetSpot(W,'flower');const press=(z,sec=spot.seconds)=>R.calculatePress(z,3,{seconds:sec,tons:3*spot.tonsPerGram,micron:75},spot.temperature);
const gain=press({...y,grams:x.grams,value:x.value}).coins/press(x).coins;ok(gain>1.09&&gain<1.16,'flower rosin gain',gain.toFixed(3));
const X2=X;{const m=X2.getBestMinutes(W,'hash');const load=Math.min(y.grams,20);G.setState({batches:[{...x,id:'x',grams:load},{...y,id:'y',grams:load}]});
 const r1=g().prepareBatch('hash',{batchId:'y',load,minutes:m});ok(r1&&g().batches.filter(q=>q.kind==='hash').every(q=>q.resinBoost===1),'hash keeps boost');
 g().prepareBatch('hash',{batchId:'x',load,minutes:m});ok(g().batches.filter(q=>q.kind==='hash').every(q=>near(q.resinBoost,.5,.06)),'mix is averaged',JSON.stringify(g().batches.map(q=>q.resinBoost)))}
// тетрадь отжимов: удобрение не выдаёт настройки за лучшие
rnd=.5;Math.random=()=>.5;G.setState({pressNotes:[],batches:[{...y,id:'b1',grams:6},{...x,id:'p1',grams:6}]});
const go=(id,d)=>g().pressBatch({batchId:id,pressId:'press-neo',load:3,temperature:spot.temperature,seconds:spot.seconds+d,tons:Math.round(3*spot.tonsPerGram*10)/10,micron:75});
const step=n=>Math.round(n/5)*5-spot.seconds;const good=step(spot.seconds);
let r1=go('b1',good+35);const n1=JSON.stringify(g().pressNotes[0]);let r2=go('p1',good);ok(r1&&r2&&r2.isBest,'plain good press beats boosted bad one',n1+' '+JSON.stringify(g().pressNotes[0]));
r1=go('b1',good+35);ok(r1&&!r1.isBest,'boosted bad press does not win');Math.random=rr;
// выгода по сортам
{const out=[];for(const w of weed){const d={bloom:0,resin:0};const p0=crop(w.id);const c0=p0.reward.coins;d.bloom=Math.round(c0*.15-200);const ss=R.getSweetSpot(w.id,'flower');const pr=k=>R.calculatePress({kind:'flower',strainId:w.id,quality:p0.quality,grams:p0.grams,value:c0,resinBoost:k},p0.grams,{seconds:ss.seconds,tons:p0.grams*ss.tonsPerGram,micron:75},ss.temperature).coins;d.resin=Math.round(pr(1)-pr(0)-250);out.push(w.id.slice(5)+' '+c0+' bloom'+d.bloom+' resin'+d.resin)}console.log('INFO profit',out.join(' | '))}
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
