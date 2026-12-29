// Лаборатория: уроки сходятся с расчётом, правила те же, что в саду
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
let mem=new Map();globalThis.localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/lab',logLevel:'error'});
const out=console.log;let fail=0;const ok=(c,n)=>{out(c?'PASS':'FAIL',n);if(!c)fail++};
const L=await s.ssrLoadModule('/src/utils/lab.ts'),T=await s.ssrLoadModule('/src/data/labText.ts'),R=await s.ssrLoadModule('/src/config/seeds/registry.ts');
const show=(r,v)=>`${v}: ${r.outcome} ${r.days.toFixed(0)}д урожай ${r.harvest} кач ${r.quality} | ${r.events.map(e=>e.day.toFixed(0)+' '+e.text).join('; ')}`;
for(const l of T.LESSONS){const st=R.findStrain(l.strainId);const id=L.getIdealSetup(st);const runs=l.values.map(v=>L.runLab(st,{...id,[l.factor]:v}));
 const w=L.findWinners(runs);ok(JSON.stringify(w)===JSON.stringify(l.winners),`${l.id}: побеждает ${w}`);runs.forEach((r,i)=>out('   ',show(r,l.values[i])));
 ok(runs.every((r,i)=>l.winners.includes(i)||r.harvest<runs[l.winners[0]].harvest-3||r.days>runs[l.winners[0]].days*1.08),l.id+' разница заметна')}
let slow=0,bad=[],n=0;
for(const st of R.getAllStrains()){const t=performance.now();const r=L.runLab(st,L.getIdealSetup(st));slow=Math.max(slow,performance.now()-t);n++;if(r.outcome!=='ripe'||r.harvest<85||r.events.some(e=>e.kind==='danger'||e.kind==='warning'))bad.push(st.id+' '+show(r,''))}
ok(!bad.length,`при идеальных условиях вырастают все ${n} сортов`);bad.slice(0,8).forEach(b=>out('   ',b));
ok(slow<400,'самый долгий опыт '+slow.toFixed(0)+' мс');
{const soft=[],odd=[];for(const st of R.getAllStrains()){const id=L.getIdealSetup(st),r=L.runLab(st,{...id,watering:1});/* живёт три дня, земля не успевает закиснуть */if(st.id!=='tomato-skorospelka'&&(r.outcome!=='dead'||!r.events.some(e=>e.text.includes('перелив'))))soft.push(st.id+' '+r.outcome+' '+r.harvest);if(st.id==='weed-critical')out('   Critical каждый день:',show(r,1))}
ok(!soft.length,'полив каждый день губит все сорта: '+soft.length+' уцелели '+soft.slice(0,12).join('; '))}
// крайности: ничего не ломается, числа в пределах
let odd=0;for(const id of ['tomato-comet','cactus-opuntia','mint-pepper','basil-genovese'].map(R.findStrain).filter(Boolean))for(const f of T.getFactors(id))for(const v of [f.min,f.max]){const r=L.runLab(id,{...L.getIdealSetup(id),[f.key]:v});
 if(!(r.harvest>=0&&r.harvest<=100)||r.frames.some(x=>!(x.plant.health>=0&&x.plant.health<=100&&x.plant.progress>=0&&x.plant.progress<=100))||r.frames.length>1100||!r.events.length)odd++}
ok(!odd,'крайние значения');
const miss=[];for(const st of R.getAllStrains())for(const f of T.getFactors(st)){const v=f.getStart(L.getIdealSetup(st));if(v.some(x=>x<f.min||x>f.max))miss.push(f.key+' '+st.id+' '+v)}ok(!miss.length,'начальные значения в пределах '+miss.slice(0,3));
await s.close();process.exit(fail?1:0);
