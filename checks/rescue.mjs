// Больные растения: выглядят больными, верная помощь спасает, неверная нет
import {pathToFileURL} from 'url';const root=process.argv[2],scan=process.argv[3];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}};
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/rescue',logLevel:'error'});
const out=console.log;let fail=0;const ok=(c,n)=>{out(c?'PASS':'FAIL',n);if(!c)fail++};
const L=await s.ssrLoadModule('/src/utils/lab.ts'),P=await s.ssrLoadModule('/src/data/patients.ts'),R=await s.ssrLoadModule('/src/config/seeds/registry.ts');
const d=r=>`${r.outcome} ${r.days.toFixed(0)}д ур ${r.harvest}`;
for(const p of P.PATIENTS){const st=R.findStrain(p.strainId),set=L.getIdealSetup(st),ill={day:p.since,setup:p.setup},no=L.runLab(st,set,[ill]);
 if(scan){out(p.id,d(no),no.events.map(e=>e.day.toFixed(1)+' '+e.text).join('; '));let last='';for(const f of no.frames){const k=Math.round(f.plant.health/10);if(k!==last){out('  день',f.day.toFixed(1),f.plant.stage,f.plant.progress.toFixed(0),'здор',f.plant.health.toFixed(0),'вода',f.plant.waterLevel.toFixed(0),'залив',(f.plant.flood??0).toFixed(0),f.plant.diseases.join());last=k}}continue}
 const at=L.getFrame(no,p.day).plant,runs=p.cures.map(c=>L.runLab(st,set,[ill,{day:p.day,setup:c.setup??{},act:c.act}]));
 out('  ',p.id,'здор',at.health.toFixed(0),at.stage,'| без помощи',d(no),'|',runs.map(d).join(' / '));
 ok(at.health>0&&at.stage!=='seed'&&at.stage!=='sprout'&&(at.health<=80||at.diseases.length>0),p.id+' видно, что болеет');
 ok(runs[0].outcome==='ripe'&&runs[0].harvest>=45,p.id+' верная помощь спасает');
 ok([no,...runs.slice(1)].every(r=>r.harvest<=runs[0].harvest-15),p.id+' остальное не помогает');
 ok(p.causes.length===3&&p.cures.length===3&&p.signs.length===4,p.id+' варианты');
}
const pos=[1,2].map(k=>P.PATIENTS.map(p=>P.mixOptions([0,1,2],p.id,k).findIndex(o=>o.isRight)));out('   места верного',JSON.stringify(pos));ok(pos.every(a=>new Set(a).size===3),'верный ответ не на одном месте');
await s.close();process.exit(fail?1:0);
