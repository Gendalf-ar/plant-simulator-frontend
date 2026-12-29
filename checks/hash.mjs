import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/hash',logLevel:'error'});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,P=(await s.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore,R=await s.ssrLoadModule('/src/utils/rosin.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts'),{getHarvestReward}=await s.ssrLoadModule('/src/utils/harvestReward.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;
const X=await s.ssrLoadModule('/src/utils/extraction.ts');
const weed=SEED_STRAINS.filter(x=>x.category==='weed');const q=i=>g().inventory.find(x=>x.id===i)?.quantity??0;
const S=weed[0].id;const raw=(id,grams=30,o={})=>({id,strainId:S,quality:80,grams,value:1000,readyAt:0,...o});
G.setState(st=>({profile:{...st.profile,coins:1e6,level:20},batches:[raw('a'),raw('w',30,{readyAt:now+1e6})]}));
const o={batchId:'a',load:20,minutes:X.getBestMinutes(S,'sift')};
ok(g().prepareBatch('sift',o)===null,'no sifter');g().buyEquipment('extraction','trichome-sifter');
ok([{load:31},{load:4},{load:NaN},{minutes:0},{minutes:16},{batchId:'x'},{batchId:'w'}].every(x=>g().prepareBatch('sift',{...o,...x})===null)&&g().batches[0].grams===30,'bad orders refused');
let e=g().profile.experience,r=g().prepareBatch('sift',o);const sift=g().batches.find(b=>b.kind==='sift');
ok(r&&r.tips.length===0&&r.isBest&&sift.readyAt===now&&g().batches[0].grams===10&&Math.abs(g().batches[0].value-333.33)<1&&g().profile.experience===e+r.exp,'sift made',JSON.stringify(r));
r=g().prepareBatch('sift',{...o,load:10});ok(g().batches.filter(b=>b.kind==='sift').length===1&&!g().batches.some(b=>b.id==='a')&&!r.isBest,'sift is poured together',JSON.stringify(g().batches.find(b=>b.kind==='sift')));
ok(Math.abs(g().batches.find(b=>b.kind==='sift').value-1250)<2,'sift value ×1.25');
ok(g().prepareBatch('sift',{...o,batchId:sift.id,load:sift.grams})===null,'sift is not sifted again');
// hash
G.setState(st=>({batches:[raw('a',40)]}));const h={batchId:'a',load:40,minutes:X.getBestMinutes(S,'hash')};
ok(g().prepareBatch('hash',h)===null,'no washer');g().buyEquipment('extraction','wash-machine');g().buyEquipment('extraction','wash-bag-75');ok(g().prepareBatch('hash',h)===null,'no ice');g().buyEquipment('extraction','wash-ice');ok(q('wash-ice')===5,'ice pack');
G.setState(st=>({inventory:st.inventory.filter(i=>i.id!=='wash-bag-75')}));ok(g().prepareBatch('hash',h)===null&&q('wash-ice')===5&&g().batches[0].grams===40,'no bags: nothing spent');
for(const m of[120,75,50,25])g().buyEquipment('extraction','wash-bag-'+m);
r=g().prepareBatch('hash',h);ok(r&&r.parts.length===4&&!r.tips.length&&q('wash-ice')===4&&q('wash-bag-25')===1&&g().batches.every(b=>b.readyAt===now+18e5),'hash in four fractions',JSON.stringify(r.parts));
ok(Math.abs(g().batches.reduce((a,b)=>a+b.value,0)-1550)<3,'hash value ×1.55');
const press={batchId:g().batches.find(b=>b.micron===75).id,pressId:'press-neo',load:1,temperature:80,seconds:60,tons:.5,micron:25};
for(const i of['press-neo'])g().buyEquipment('press',i);for(const i of['press-bag-25','press-bag-50','press-paper'])g().buyEquipment('pressSupply',i);
ok(g().pressBatch(press)===null&&g().sellBatch(press.batchId)===0,'wet hash waits');now+=18e5;
r=g().pressBatch(press);ok(r&&g().rosin[0].kind==='hash'&&g().pressNotes[0].kind==='hash','hash pressed',JSON.stringify(r));
for(const b of[...g().batches])ok(g().pressBatch({...press,batchId:b.id,load:Math.min(b.grams,7.5)})!==null,'press remains '+b.micron+' '+b.grams);
ok(!g().batches.length,'nothing left');
G.setState({batches:[raw('a',30),raw('b',20)]});g().prepareBatch('sift',{batchId:'b',load:20,minutes:5});G.setState(st=>({batches:[...st.batches,...Array.from({length:28},(_,i)=>raw('z'+i))]}));
ok(g().prepareBatch('hash',{...h,load:10})===null&&g().batches.length===30&&q('wash-ice')===4,'full store: nothing spent');
// calculations
const all=[120,75,50,25],B={quality:80,grams:20,value:1000};let lo=9,hi=0,ls=9;
for(const w of weed)for(const k of['sift','hash']){const b={...B,strainId:w.id},best=X.getBestMinutes(w.id,k),L=X.PREP[k].minutes;const at=(m,bags=all)=>X.calculatePrep(k,b,20,m,bags);const val=x=>x.parts.reduce((a,p)=>a+p.value,0);const top=at(best);
 if(!(best>=L.min&&best<=L.max&&top.tips.length===0))ok(false,'best time clean '+w.id+k);
 for(const m of[L.min,L.max]){const z=at(m);if(!(val(z)<val(top)&&z.tips.length))ok(false,'wrong time costs '+w.id+k+m)}
 if(k==='hash'){for(const bags of[[75],[120],[25],[50,25],[75,50,25],[120,75],[120,75,50],[120,50,25]]){const z=at(best,bags);if(!(z.tips.length&&val(z)<val(top)*.97))ok(false,'fewer bags no better '+bags)}}
 // press at sweet spot everything
 const sp=R.getSweetSpot(w.id,k);let sum=0;for(const p of top.parts){const c=R.calculatePress({...p,kind:k,strainId:w.id},p.grams,{seconds:sp.seconds,tons:p.grams*sp.tonsPerGram,micron:25},sp.temperature);sum+=c.coins;if(c.tips.length)ok(false,'press sweet '+w.id+k+c.tips)}
 if(!(sp.temperature>=60&&sp.seconds>=30&&sp.tonsPerGram*7.5<=6))ok(false,'press reaches '+w.id+JSON.stringify(sp));
 if(k==='hash'){lo=Math.min(lo,sum/1000);hi=Math.max(hi,sum/1000)}else ls=Math.min(ls,sum/1000)}
ok(ls>1.9&&lo>ls&&hi<3.2,'sift rosin < hash rosin',[ls,lo,hi].map(x=>x.toFixed(2)).join(' '));
for(const bags of[[75],[25],[120,75],[75,50,25],all]){const z=X.calculatePrep('hash',{...B,strainId:S},20,X.getBestMinutes(S,'hash'),bags);console.log('INFO',bags.join('/'),z.parts.map(p=>`${p.micron}:${p.grams}g ${p.quality}% ${Math.round(p.value)}`).join(' | '))}
const old=JSON.parse(m.get('game-storage'));delete old.state.prepNotes;for(const b of old.state.batches)delete b.kind;m.set('game-storage',JSON.stringify(old));G.setState(G.getInitialState(),true);m.set('game-storage',JSON.stringify(old));await G.persist.rehydrate();ok(Array.isArray(g().prepNotes)&&g().batches.length===30&&g().sellBatch('z1')>0,'save from the first version opens');
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
