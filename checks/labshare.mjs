// Опыт по ссылке: у друга открываются те же растения, а испорченная ссылка ничего не ломает
import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/labshare',logLevel:'error',esbuild:{jsx:'automatic'}});
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const L=p=>s.ssrLoadModule(p);
const H=await L('/src/utils/labShare.ts'),T=await L('/src/data/labText.ts'),A=await L('/src/utils/lab.ts'),R=await L('/src/config/seeds/registry.ts');
const flat=v=>JSON.stringify(Array.isArray(v)?v:Object.entries(v).sort());const same=(a,b)=>flat(a)===flat(b);let bad=[],n=0,longest=0;
for(const strain of R.getAllStrains()){const ideal=A.getIdealSetup(strain);for(const {key,min,max,step,getStart} of T.getFactors(strain)){
  const grid=v=>Number((min+Math.round((v-min)/step)*step).toFixed(1));
  for(const values of [getStart(ideal).map(v=>v===ideal[key]?v:grid(v)),[min,max]]){
    const base={...ideal};for(const x of T.getFactors(strain))if(x.key!==key&&!x.isEvent&&(n+x.key.length)%2)base[x.key]=x.max;
    const code=H.encodePlan({strain,base,factor:key,values}),back=H.decodePlan(code);n++;longest=Math.max(longest,code?.length??99);
    if(!code||!/^[\w-]{16,62}$/.test(code)||!back||back.strain!==strain||back.factor!==key||!same(back.values,values)||!same(back.base,base))bad.push(strain.id+' '+key+' '+code)}}}
ok(!bad.length&&n>500,'every strain and condition survives the link',n+' '+bad.slice(0,3));ok(longest<=62,'fits into Telegram',longest);
const st=R.findStrain('tomato-cherny-prince'),plan={strain:st,base:A.getIdealSetup(st),factor:'watering',values:[1,0,14]},code=H.encodePlan(plan);
const run=p=>p.values.map(v=>A.runLab(p.strain,{...p.base,[p.factor]:v}).harvest);ok(same(run(plan),run(H.decodePlan(code))),'same harvest at the friend',run(plan));
const junk=['',null,'x','99','0','03','03___','03_19__________nope','9x'+'_'.repeat(13)+st.id,'04'+code.slice(2),code.slice(0,-1),'<script>','03zzz__________'+st.id,'03_1ezzzzzzzzzz'+st.id,'03____________constructor','6200'+'_'.repeat(10)+'weed-skunk-auto','a'.repeat(9999)];
ok(junk.every(j=>H.decodePlan(j)===null),'broken links are refused',junk.filter(j=>H.decodePlan(j)!==null).join('|'));
ok(H.encodePlan({...plan,strain:{...st,id:'own-1'}})===null,'own strains are not shared');
const text=H.describeShared(plan,97);ok(!/undefined/.test(text)&&text.split('\n').length===5&&!/Лучш/.test(text),'message',text.replaceAll('\n',' / '));
await s.close();process.exit(f?1:0);
