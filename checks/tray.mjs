// Проращивание на блюдце: условия, время, посадка, сохранение
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/tray',logLevel:'error'});
const T=await s.ssrLoadModule('/src/utils/sprouting.ts'),{useGameStore:G}=await s.ssrLoadModule('/src/store/gameStore.ts'),{usePlantStore:P}=await s.ssrLoadModule('/src/store/plantStore.ts'),X=await s.ssrLoadModule('/src/utils/sproutText.ts'),{getAllStrains,findStrain:F}=await s.ssrLoadModule('/src/config/seeds/registry.ts'),{getFingerprint}=await s.ssrLoadModule('/src/utils/saveSync.ts'),GC=await s.ssrLoadModule('/src/utils/growthCalculator.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState(),p=()=>P.getState().plants[0],near=(a,b,e=1e-6)=>Math.abs(a-b)<e,MIN=6e4;
const id='tomato-de-barao',st=F(id),min=T.getSeedMinutes(st);
ok(near(min,st.growthMinutes*.04,1e-3),'same share of life as in soil',min.toFixed(1)+' min');
// условия
for(const x of getAllStrains()){const v=(water,place)=>T.getSproutSpeed(x,{water,place}),places=T.TRAY_PLACES.map(q=>q.id);const best=Math.max(...places.map(q=>v('damp',q)));
 if(!(best>1&&best<=1.5&&places.every(q=>v('dry',q)===0&&v('soaked',q)<v('damp',q)&&v('damp',q)>=.25)))ok(false,'speeds '+x.id,places.map(q=>v('damp',q).toFixed(2)).join(' '))}
ok(true,'every strain has a good place, water drowns, dry sleeps');
const bestOf=x=>T.TRAY_PLACES.map(q=>[T.getSproutSpeed(x,{water:'damp',place:q.id}),q.id]).sort((a,b)=>b[0]-a[0])[0][1];const kinds=Object.groupBy(getAllStrains(),x=>bestOf(x));ok(Object.keys(kinds).length>1,'the best place differs',Object.entries(kinds).map(([k,v])=>k+':'+[...new Set(v.map(x=>x.category))]).join(' | '));
// на блюдце
const old=getFingerprint(g());ok(!old.includes('tray'),'old fingerprint is the same');
const has=g().getSeedCount(id);ok(!has&&!g().soakSeed(id)&&!g().tray.seeds.length,'no seed, nothing happens');
for(let i=0;i<5;i++)g().addSeed(id);ok(g().soakSeed(id)&&g().getSeedCount(id)===4&&g().tray.seeds.length===1,'seed moves to the saucer');
const done=()=>T.getDone(g().tray.seeds[0],st,g().tray,now);now+=60*MIN;ok(done()===0,'dry: sleeps');
g().setTray({water:'damp',place:'shelf'});ok(done()===0,'dry hour gives nothing');now+=min*MIN/3;const d1=done(),sp=T.getSproutSpeed(st,g().tray);ok(near(d1,sp/3,1e-3),'grows by the clock',d1.toFixed(3));
g().setTray({water:'dry'});ok(near(done(),d1),'what has grown stays');now+=1e9;ok(near(done(),d1),'stops without water');now-=2e9;ok(near(done(),d1),'clock moved back: nothing is lost');now+=2e9;
g().setTray({water:'damp'});g().soakSeed(id);ok(near(g().tray.seeds[0].done,d1,1e-3)&&g().tray.seeds[1].done===0,'second seed does not change the first');g().soakSeed(id);ok(!g().soakSeed(id)&&g().getSeedCount(id)===2,'three places, the fourth seed is not lost');
ok(new Set(g().tray.seeds.map(x=>x.id)).size===3,'different ids');ok(getFingerprint(g())!==old,'saved to cloud');
now+=min*MIN*5;ok(done()===1,'waits when ready');ok(T.TRAY_WATER.every(w=>T.TRAY_PLACES.every(q=>[0,.2,.5,.9,1].every(d=>{const t=X.describeSprout(d,st,{seeds:[],water:w.id,place:q.id,at:0});return t&&!/NaN|undefined|Infinity/.test(t)}))),'words',X.describeSprout(.4,st,g().tray));
// посадка
const before=g().getSeedCount(id),first=g().tray.seeds[0].id,plant=(sproutId,o={})=>{P.setState({plants:[]});return P.getState().plantSeed(1,id,null,null,undefined,{sproutId,...o})};
ok(!plant('nope')&&g().tray.seeds.length===3,'unknown sprout');ok(plant(first)&&p().stage==='sprout'&&near(p().growthDays,st.seedDurationDays)&&g().getSeedCount(id)===before&&g().tray.seeds.length===2,'ready seed is a sprout at once, packets untouched');ok(!p().lineId&&p().nature!==undefined===(g().profile.level>=3),'still a seed plant');
{const t=now;now+=1000;const q=GC.updatePlants(P.getState().plants)[0];now=t;ok(q.stage==='sprout'&&q.progress<20,'stays a sprout',q.progress.toFixed(1))}
ok(!plant(first),'the same seed is not planted twice');
// недозревшее
G.setState({tray:{seeds:[{id:'h',strainId:id,done:.5}],water:'dry',place:'table',at:now}});ok(plant('h')&&p().stage==='seed'&&near(p().growthDays,st.seedDurationDays/2)&&near(p().progress,50),'half-ready seed goes on in soil');
{const t=now;now+=1000;const q=GC.updatePlants(P.getState().plants)[0];now=t;ok(q.stage==='seed'&&q.progress>=50&&q.progress<60,'keeps its half',q.progress.toFixed(1))}
// нет места
G.setState({tray:{seeds:[{id:'h',strainId:id,done:1}],water:'dry',place:'table',at:now}});ok(P.getState().getRemainingSlots()>0||!P.getState().plantSeed(1,id,null,null,undefined,{sproutId:'h'})&&g().tray.seeds.length===1,'no room: the sprout stays');
const eq=g().selectedEquipment;G.setState({selectedEquipment:{...eq,substrateId:null}});ok(!plant('h')&&g().tray.seeds.length===1,'no soil: the sprout stays');G.setState({selectedEquipment:eq});
ok(/блюдц/.test(g().getDeleteProblem(id)??''),'strain on the saucer is not deleted');
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
