// Опыт недели: каждая задача решается, лучший урожай указан верно, а с начальных условий трёх звёзд не получить
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/labweek',logLevel:'error',esbuild:{jsx:'automatic'}});
let bad=0;const ok=(c,n,x='')=>{if(!c)bad++;console.log(c?'PASS':'FAIL',n,x)};const L=p=>s.ssrLoadModule(p);
const A=await L('/src/utils/lab.ts'),T=await L('/src/data/labText.ts'),R=await L('/src/config/seeds/registry.ts'),W=await L('/src/data/labWeeks.ts'),H=await L('/src/utils/labShare.ts');
for(const w of W.LAB_WEEKS){const st=R.findStrain(w.strainId),b={...A.getIdealSetup(st),...w.trouble},ks=Object.keys(w.start),memo=new Map();
 const lim=k=>{const i=T.findFactor(k);return [k==='watering'?1:i.min,i.max,i.step,i.min]},grid=(k,v)=>{const [lo,hi,step,min]=lim(k);return Math.min(hi,Math.max(lo,Number((min+Math.round((v-min)/step)*step).toFixed(1))))};
 const f=x=>{const k=ks.map(q=>x[q]).join();if(!memo.has(k)){const r=A.runLab(st,x);memo.set(k,[r.harvest,r.days])}const [h,d]=memo.get(k);return h||d/1000};
 let best=null;for(const v of [2,3,4,5,6,8])for(const q of [.3,.5,.7]){let x={...b};for(const k of ks)x[k]=grid(k,k==='watering'?v:k==='temperature'?16+q*16:k==='humidity'?25+q*70:k==='hours'?16:100);
  for(let go=true,c=0;go&&c<8;c++){go=false;for(const k of ks)for(const d of [1,-1,3,-3]){const y={...x,[k]:grid(k,x[k]+d*lim(k)[2])};if(f(y)>f(x)){x=y;go=true}}}if(!best||f(x)>f(best))best=x}
 const start=f({...b,...w.start}),stars=W.getLabStars(start>=1?start:0,w);
 ok(Math.abs(f(best)-w.best)<=1,w.id+': best',f(best)+' '+ks.map(k=>k+'='+best[k]).join(' '));
 ok(stars<=1&&ks.every(k=>grid(k,w.start[k])===w.start[k])&&!ks.some(k=>k in w.trouble),w.id+': start is not the answer',start)}
ok(W.getLabWeek(2974).id==='damp'&&W.getLabWeek(2974+W.LAB_WEEKS.length).id==='damp'&&W.getLabWeek(1),'weeks go round');
const c=H.encodeWeek(2974,77);ok(/^[\w-]{16,62}$/.test(c)&&H.decodeWeek(c)?.week===2974&&H.decodeWeek(c)?.harvest===77&&H.decodePlan(c)===null,'week link',c);
ok(['weekly-2974-0101','weekly-29740-077','weekly-','',null,'xweekly-2974-0077'].every(x=>H.decodeWeek(x)===null),'broken week links');
const G=(await L('/src/store/gameStore.ts')).useGameStore,V={watering:5};
G.getState().addLabTry(2974,40,V);G.getState().addLabTry(2974,0,{watering:1});let y=G.getState().labWeek;ok(y.harvest===40&&y.tries===2&&y.values.watering===5,'worse try keeps the record');
G.getState().addLabTry(2975,10,V);y=G.getState().labWeek;ok(y.week===2975&&y.tries===1&&y.harvest===10,'new week starts afresh');
await s.close();process.exit(bad?1:0);
