import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/live',logLevel:'error'});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,P=(await s.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore,R=await s.ssrLoadModule('/src/utils/rosin.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts'),{getHarvestReward}=await s.ssrLoadModule('/src/utils/harvestReward.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;
const X=await s.ssrLoadModule('/src/utils/extraction.ts');
const weed=SEED_STRAINS.filter(x=>x.category==='weed');const q=i=>g().inventory.find(x=>x.id===i)?.quantity??0;
const S=weed[0].id;
const raw=(id,kind,grams=30,o={})=>({id,kind,strainId:S,quality:80,grams,value:1000,readyAt:0,...o});
const ripe=(id)=>{g().addSeed(id);P.getState().plantSeed(1,id);P.setState(st=>({plants:st.plants.map(p=>({...p,stage:'fruiting',progress:100,health:100}))}));return P.getState().plants.at(-1).plantId};
G.setState(st=>({profile:{...st.profile,coins:1e6,level:20},batches:[]}));
let id=ripe('weed-skunk-auto');ok(P.getState().harvest(id,'freeze')===null&&P.getState().plants.length===1&&g().getFreezingProblem().includes('морозилка'),'no freezer: plant stays');
g().buyEquipment('freezer','freezer-small');const pv=P.getState().previewHarvest(id);let c=g().profile.coins,r=P.getState().harvest(id,'freeze');
ok(r&&r.coins===0&&r.kept.grams===pv.grams*4&&g().profile.coins===c&&g().batches[0].kind==='frozen'&&g().batches[0].value===pv.reward.coins,'frozen',JSON.stringify(g().batches));
id=ripe('tomato-skorospelka');ok(P.getState().harvest(id,'freeze')===null,'tomato is not frozen');P.getState().harvest(id);
id=ripe('weed-skunk-auto');ok(P.getState().harvest(id,'freeze')!==null,'second place');id=ripe('weed-skunk-auto');ok(P.getState().harvest(id,'freeze')===null&&P.getState().plants.length===1,'freezer full');
ok(P.getState().harvest(id,'dry')!==null&&g().batches.length===3,'freezer does not take the rope');g().buyEquipment('freezer','freezer-chest');ok(g().getFreezingProblem()===null,'chest: more places');
c=g().profile.coins;const fz=g().batches[0];ok(g().sellBatch(fz.id)===fz.value,'frozen sells as fresh');
for(const i of['trichome-sifter','wash-machine','wash-ice','wash-bag-25','wash-bag-50','wash-bag-75','wash-bag-120'])g().buyEquipment('extraction',i);g().buyEquipment('press','press-neo');for(const i of['press-bag-25','press-paper'])g().buyEquipment('pressSupply',i);
G.setState({batches:[raw('z','frozen',160),raw('d','flower',40)]});
const o={batchId:'z',load:160,minutes:X.getBestMinutes(S,'live')};
ok(g().pressBatch({batchId:'z',pressId:'press-neo',load:5,temperature:80,seconds:60,tons:1,micron:25})===null,'frozen is not pressed');
ok(g().prepareBatch('sift',{...o,load:20})===null&&g().prepareBatch('hash',{...o,load:20})===null&&g().prepareBatch('live',{...o,batchId:'d',load:40})===null,'wrong raw refused');
ok([{load:161},{load:19},{minutes:3},{load:NaN}].every(x=>g().prepareBatch('live',{...o,...x})===null)&&q('wash-ice')===5,'bad orders refused');
r=g().prepareBatch('live',o);ok(r&&r.parts.length===4&&!r.tips.length&&q('wash-ice')===4&&g().batches.filter(b=>b.kind==='live').every(b=>b.readyAt===now+18e5)&&g().batches.length===5&&g().prepNotes[0].kind==='live','live hash',JSON.stringify(r));
ok(Math.abs(r.parts.reduce((a,p)=>a+p.value,0)-1900)<3,'live value ×1.9');now+=18e5;
const b=g().batches.find(x=>x.micron===75);r=g().pressBatch({batchId:b.id,pressId:'press-neo',load:b.grams,temperature:75,seconds:60,tons:1.4,micron:25});ok(r&&g().rosin[0].kind==='live','live rosin',JSON.stringify(r));
const all=[120,75,50,25],B={quality:80,grams:80,value:1000};let lo=9,hi=0;
for(const w of weed){const at=(m,bags=all)=>X.calculatePrep('live',{...B,strainId:w.id},80,m,bags);const val=x=>x.parts.reduce((a,p)=>a+p.value,0);const top=at(X.getBestMinutes(w.id,'live'));
 for(const m of[4,30]){const z=at(m);if(!(val(z)<=val(top)&&(z.tips.length||m===4)))ok(false,'wrong time '+w.id+m)}
 const sp=R.getSweetSpot(w.id,'live');if(sp.temperature<63||sp.seconds<35||sp.tonsPerGram*7.5>6||sp.yieldPercent>90)ok(false,'press reaches '+w.id+JSON.stringify(sp));let sum=0;for(const p of top.parts)sum+=R.calculatePress({...p,kind:'live',strainId:w.id},p.grams,{seconds:sp.seconds,tons:p.grams*sp.tonsPerGram,micron:25},sp.temperature).coins/1000;lo=Math.min(lo,sum);hi=Math.max(hi,sum)}
ok(lo>3.2&&hi<3.9,'live rosin is the best',lo.toFixed(2)+' '+hi.toFixed(2));
for(const k of['flower','sift','hash','live']){const st=R.START_SETTINGS[k];const x=weed.map(w=>R.calculatePress({kind:k,strainId:w.id,quality:80,grams:2,value:1000},2,{...st,tons:2*st.tonsPerGram},st.temperature));console.log('INFO start',k,x.map(r=>r.quality+'%/'+(r.coins/1900).toFixed(2)).join(' '));if(x.some(r=>r.coins<1000))ok(false,'start is fair '+k)}
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
