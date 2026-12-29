// Время сбора и уход за огурцом, перцем, клубникой и базиликом
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
const now=Date.UTC(2026,5,1);Date.now=()=>now;const H=36e5;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/ripeness',logLevel:'error'});
const load=p=>s.ssrLoadModule('/src/'+p);
const G=(await load('store/gameStore.ts')).useGameStore,P=(await load('store/plantStore.ts')).usePlantStore,{SEED_STRAINS}=await load('config/seeds/index.ts'),L=await load('utils/lab.ts'),{LESSONS}=await load('data/labText.ts');
const T=await load('utils/training.ts'),RI=await load('utils/ripeness.ts'),LS=await load('utils/lifeStage.ts'),GT=await load('utils/growthTime.ts'),{updatePlants}=await load('utils/growthCalculator.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};
const lvl=n=>G.setState(st=>({profile:{...st.profile,level:n}}));lvl(20);
const find=id=>SEED_STRAINS.find(x=>x.id===id);
const ripe=strain=>({...L.runLab(strain,{...L.getIdealSetup(strain),care:0}).frames.at(-1).plant,plantId:'t',health:100,waterLevel:100,nutrition:100,nitrogen:85,phosphorus:85,potassium:85,lastGrowthUpdate:now,ripeAt:now});
const set=p=>P.setState({plants:[p]}),view=p=>{set(p);return P.getState().previewHarvest('t')};
const t=ripe(find('tomato-cherny-prince')),best=view(t);
// Ранний сбор
ok(view({...t,progress:69.9})===null,'before 70% no harvest');
const e=view({...t,progress:80});ok(e.early&&Math.abs(e.quality/best.quality-.78)<.01&&Math.abs(e.early.mass-.9)<1e-9&&e.reward.coins<best.reward.coins,'at 80%',`${e.quality}% of ${best.quality}%`);
// Поздний сбор
for(const [h,loss] of [[0,0],[23.9,0],[26.1,1],[34,5],[54,15],[500,15]])ok(best.quality-view({...t,ripeAt:now-h*H}).quality===loss,`${h} h: -${loss}%`);
// Час созревания
ok(updatePlants([{...t,ripeAt:undefined}])[0].ripeAt===now,'old save starts now');ok(updatePlants([{...t,ripeAt:now-30*H}])[0].ripeAt===now-30*H,'moment is kept');
const half={...t,progress:50,ripeAt:undefined,growthDays:LS.getRipeAge(t,find(t.strainId))-t.fruitingDurationDays/2,lastGrowthUpdate:now-48*H};
const need=GT.getMinutesToHarvest(half),done=updatePlants([half])[0];ok(Math.abs((done.ripeAt-half.lastGrowthUpdate)/6e4-need)<1&&RI.getLateLoss(done)===11,'ripened while away',need.toFixed(1)+' min');
ok(updatePlants([{...half,lastGrowthUpdate:now-6e4}])[0].ripeAt===undefined,'not ripe yet');
// Уход
let q=ripe(SEED_STRAINS.find(x=>x.category==='strawberry'));
for(let w=0;w<3;w++){lvl(20);set({...q,stage:'flowering',progress:30});const cut=P.getState().trainPlant('t','runners'),twice=P.getState().trainPlant('t','runners');const p=P.getState().plants[0];ok(cut&&!twice&&T.getTrainingFactor(p)===1.04,`runners, harvest ${w+1}`);
 set({...p,stage:'fruiting',progress:100,ripeAt:now-40*H});P.getState().harvest('t');q=P.getState().plants[0];ok(w<2?q.ripeAt===undefined&&!q.training:!q,'next wave starts clean')}
const basil={...ripe(find('basil-genovese')),stage:'vegetative'};ok(!T.canPinch({...basil,progress:20})&&T.pinch({...basil,progress:40}).training.crop===5&&!T.canPinch({...basil,progress:40,wavesDone:1}),'basil');
const pepper={...ripe(find('pepper-california-wonder')),stage:'flowering'};ok(T.pickBud({...pepper,progress:10}).training.crop===5&&!T.canPickBud({...pepper,progress:60}),'pepper');
lvl(2);set({...pepper,progress:10});ok(!P.getState().trainPlant('t','bud'),'from level 3');
for(const l of LESSONS.filter(x=>x.factor==='care'||x.factor==='pick')){const st=find(l.strainId),w=L.findWinners(l.values.map(v=>L.runLab(st,{...L.getIdealSetup(st),[l.factor]:v})));ok(String(w)===String(l.winners),'lesson '+l.id)}
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
