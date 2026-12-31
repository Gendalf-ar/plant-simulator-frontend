// Гены и условия сортов игры для сервера. Без второго параметра сверяет be/src/seedPools.ts и цены с игрой, с write – записывает
import {pathToFileURL} from 'url';import fs from 'fs';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/market-seeds',logLevel:'error'});
globalThis.localStorage??={getItem:()=>null,setItem(){},removeItem(){}};
const B=await s.ssrLoadModule('/src/config/seeds/breeding.ts'),R=await s.ssrLoadModule('/src/config/seeds/registry.ts'),F=await s.ssrLoadModule('/src/config/seeds/forms.ts');
const all=R.getAllStrains();const uniq=a=>[...new Set(a.map(x=>JSON.stringify(x)))].map(x=>JSON.parse(x)).sort((a,b)=>typeof a==='object'?a[0]-b[0]||a[1]-b[1]:a<b?-1:a>b?1:0);
const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'?flat(v,p+k+'.'):[[p+k,v]]);
const pools={};
for(const c of [...new Set(all.map(x=>x.category))].sort()){const g=all.filter(x=>x.category===c),d=g.map(B.getDna);
 const pick=k=>uniq(d.flatMap(x=>x[k]??[]));const ideal={};for(const x of g)for(const [k,v] of flat(x.idealConditions)){const r=ideal[k]??=[v,v];r[0]=Math.min(r[0],v);r[1]=Math.max(r[1],v)}
 // До лаборатории у «Чёрной домины» в данных стояло 3 ч: выведенные от неё сорта остаются годными
 if(c==='weed')ideal.photoperiodVeg[0]=Math.min(3,ideal.photoperiodVeg[0]);
 pools[c]={ids:g.map(x=>x.id).sort(),genes:Object.fromEntries(Object.keys(d[0].genes).map(k=>[k,uniq(d.flatMap(x=>x.genes[k]))])),base:uniq(d.flatMap(x=>x.base).map(b=>[b.growth,b.level])),auto:pick('auto'),habit:pick('habit'),resin:pick('resin'),scent:pick('scent'),note:pick('note'),form:uniq([...pick('form'),...(F.getDefaultForm(c)?[F.getDefaultForm(c)]:[])]),ideal}}
const text=`/** Гены и условия всех сортов игры по видам. Записывает tools/market-seeds: после изменения сортов обновите и этот файл */
export interface SeedPool {
  ids: string[];
  genes: Record<string, (string | number)[]>;
  /** Время роста и уровень */
  base: number[][];
  auto: boolean[];
  habit: string[];
  resin: number[];
  /** Главный запах и нотка */
  scent: string[];
  note: string[];
  form: string[];
  /** Условия: от и до */
  ideal: Record<string, number[]>;
}

export const SEED_POOLS: Record<string, SeedPool> = {
${Object.entries(pools).map(([c,p])=>`  ${c}: {\n${Object.entries(p).map(([k,v])=>`    ${k}: ${JSON.stringify(v)},`).join('\n')}\n  },`).join('\n')}
};
`;
const file=(process.env.BACKEND_DIR??root+'/../plant-simulator-backend')+'/src/seedPools.ts';if(process.argv[3]==='write')fs.writeFileSync(file,text);
let fail=0;const ok=(c,n)=>{console.log(c?'PASS':'FAIL',n);if(!c)fail++};
ok(fs.readFileSync(file,'utf8').replace(/\r/g,'')===text,'server knows the same strains '+all.length);
if(fs.existsSync((process.env.BACKEND_DIR??root+'/../plant-simulator-backend')+'/src/strains.ts')){const S=await import(pathToFileURL((process.env.BACKEND_DIR??root+'/../plant-simulator-backend')+'/src/strains.ts').href);
 let bad=0,n=0,names=0,maxPrice=0;
 for(const m of all)for(const f of all){if(!B.canCross(m,f))continue;
  for(const {dna} of B.breedSeeds(m,f,100)){const own={id:`${m.category}-own-abc123def456`,name:'Сорт',category:m.category,dna,ideal:B.mixIdeal(m.idealConditions,f.idealConditions),motherId:m.id,fatherId:f.id,motherName:m.name,fatherName:f.name,...B.getDescent(m,f),note:'мои секреты',createdAt:1};
   const r=S.checkStrain(own);const b=B.buildOwnStrain(own);n++;if(typeof r==="string"||S.getSeedPrice(dna)!==b.price||S.getSeedLevel(dna)!==b.requiredLevel||r.note||JSON.stringify([B.buildOwnStrain(r).genes,B.buildOwnStrain(r).aroma])!==JSON.stringify([b.genes,b.aroma])||B.buildOwnStrain(r).price!==b.price)bad++;maxPrice=Math.max(maxPrice,b.price)}
  if(!S.isNiceName(m.name)){names++;console.log('name',m.name)}}
 ok(!bad,`all crosses accepted, same price and level: ${n}, bad ${bad}, dearest seed ${maxPrice}`);ok(!names,'every strain name passes the filter');}
await s.close();process.exit(fail?1:0);
