import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/select',logLevel:'error'});
const {useGameStore:G}=await s.ssrLoadModule('/src/store/gameStore.ts'),{usePlantStore:P}=await s.ssrLoadModule('/src/store/plantStore.ts'),N=await s.ssrLoadModule('/src/utils/nature.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),B=await s.ssrLoadModule('/src/config/seeds/breeding.ts'),{findStrain:F}=await s.ssrLoadModule('/src/config/seeds/registry.ts');
const {checkStrain}=await import(pathToFileURL(process.env.BACKEND_DIR+'/src/strains.ts').href);
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState(),p=()=>P.getState().plants[0],eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),qty=id=>g().getSeedCount(id);
G.setState(st=>({profile:{...st.profile,coins:1e6,level:20,experience:1e7}}));
const Z={crop:0,speed:0,hardy:0,thrift:0},good={crop:6,speed:4,hardy:-4,thrift:9},half={crop:3,speed:2,hardy:-2,thrift:4};
const M='weed-critical',D='weed-white-widow';
const bloom=(id,nature,o={})=>{P.setState({plants:[]});if(!qty(id))g().addSeed(id);if(!P.getState().plantSeed(1,id))throw Error('plant '+id);P.setState({plants:[{...p(),stage:'flowering',progress:30,nature,...o}]});return p().plantId};
const ripe=()=>{P.setState({plants:[{...p(),stage:'fruiting',progress:100}]});return P.getState().harvest(p().plantId)};
const self=(id,nature,name='')=>{const q=bloom(id,nature);if(!P.getState().pollinatePlant(q,id,name))throw Error('pollinate');return ripe()};
// правило
ok(eq(N.inheritNature(good,good),half),'half goes to the seeds',JSON.stringify(N.inheritNature(good,good)));ok(eq(N.inheritNature(good,Z),{crop:1,speed:1,hardy:-1,thrift:2}),'average of the parents');
ok(!N.inheritNature(Z,Z)&&!N.inheritNature(undefined,undefined)&&!N.inheritNature({...Z,crop:-6},{...Z,crop:-6}),'nothing from ordinary or weak parents');
const top=N.inheritNature({crop:90,speed:90,hardy:90,thrift:90},{crop:90,speed:90,hardy:90,thrift:90});ok(eq(top,{crop:4,speed:2,hardy:10,thrift:6}),'limit');ok(N.formatNature(half)==='урожай +3%, скорость +2%, выносливость −2%, экономность +4%','words',N.formatNature(half));
// чистый сорт из магазина
let r=self(M,Z);ok(r.seeds[0].id===M&&!g().ownStrains.length,'ordinary bush: shop seeds as before');r=self(M,{...Z,crop:3});ok(r.seeds[0].id===M&&!g().ownStrains.length,'tiny gain: no card');
r=self(M,good);const line=r.seeds[0].id;ok(line!==M&&g().ownStrains.length===1&&eq(g().ownStrains[0].bred,half)&&eq(r.seeds[0].bred,half),'lucky bush: own line',r.seeds[0].name);ok(B.getStability(F(line))===100&&F(line).harvest.coins===F(M).harvest.coins,'same genes');ok(/, отбор$/.test(g().ownStrains[0].name),'default name');
r=self(M,good,'Звезда');ok(g().ownStrains.length===1&&r.seeds[0].id===line,'again: the same card');
// линия растёт и не портится
const rr2=Math.random;Math.random=()=>.5;ok(eq(N.rollNature(F(line)),half),'seeds start from the bred level');Math.random=rr2;
r=self(line,{crop:8,speed:5,hardy:2,thrift:12});const b2=g().ownStrains[0].bred;ok(r.seeds[0].id===line&&b2.crop===4&&b2.speed===2&&b2.thrift===6,'next step',JSON.stringify(b2));
self(line,{...Z,crop:1});ok(eq(g().ownStrains[0].bred,b2),'worse bush does not spoil the line');self(line,{...Z,crop:-9});ok(eq(g().ownStrains[0].bred,b2),'weak bush neither');
ok(N.isLuckyNature(good)&&!N.isLuckyNature(b2,b2)&&N.isLuckyNature({...b2,crop:b2.crop+4},b2),'lucky is judged within the line');
// долгая селекция: сколько шагов до предела
{const gens=[];for(let t=0;t<300;t++){let bred,n=0;while(n<60&&!(bred?.crop>=4)){const st={...F(M),own:{...F(line).own,bred}};const c=Array.from({length:5},()=>N.rollNature(st)).reduce((a,b)=>b.crop>a.crop?b:a);const x=N.inheritNature(c,c);if(x&&x.crop>(bred?.crop??0))bred=x;n++}gens.push(n)}gens.sort((a,b)=>a-b);ok(gens[150]>=3&&gens[150]<=20,'crop limit takes several generations of 5 plants',gens[150]+' median, '+gens[270]+' slow')}
// пыльца
G.setState({pollen:{},pollenNature:{}});for(const c of[2,6,-3]){P.getState().collectPollen(bloom(D,{...Z,crop:c}))}ok(g().pollen[D]===3&&eq(g().pollenNature[D].map(n=>n.crop),[6,2,-3]),'best pollen first');
let q=bloom(M,good);P.getState().pollinatePlant(q,D,'Союз');ok(p().pollinated.nature.crop===6&&g().pollen[D]===2&&eq(g().pollenNature[D].map(n=>n.crop),[2,-3]),'best dose spent');r=ripe();ok(r.seeds[0].bred?.crop===3&&r.seeds[0].bred.speed===1,'cross: both parents count',JSON.stringify(r.seeds[0].bred));
g().addPollen(D);ok(g().pollen[D]===3&&g().pollenNature[D].length===2,'gift pollen has no character');for(let i=0;i<3;i++)g().usePollen(D);ok(!(D in g().pollen)&&!(D in g().pollenNature),'all spent');
G.setState({pollen:{[D]:2},pollenNature:{}});q=bloom(M,good);ok(P.getState().pollinatePlant(q,D,'Старая')&&!p().pollinated.nature,'old pollen works');
// старое сохранение: растение без характера
q=bloom(M,undefined);P.getState().pollinatePlant(q,M,'');const n0=g().ownStrains.length;ok(ripe().seeds[0].id===M&&g().ownStrains.length===n0,'old plants as before');
{const x=JSON.parse(m.get('game-storage'));delete x.state.pollenNature;m.set('game-storage',JSON.stringify(x));await G.persist.rehydrate();ok(eq(g().pollenNature,{}),'old save')}
// продажа: отбор остаётся у селекционера
const card=checkStrain(JSON.parse(JSON.stringify(g().ownStrains[0])));ok(typeof card==='object'&&!('bred' in card),'sold seeds are ordinary',typeof card==='string'?card:'');
// история клона
G.setState({clones:[]});bloom(D,good);P.getState().takeCutting(p().plantId);const h=()=>g().clones[0].log;ok(!h(),'no history yet');ripe();ok(h().harvests===1&&h().best.quality>0&&h().best.potId,'first harvest');const best=h().best;
P.getState().plantSeed(1,undefined,null,null,g().clones[0].id);P.setState({plants:[{...p(),health:30,climateLog:undefined}]});ripe();ok(h().harvests===2&&h().best.quality>=best.quality&&h().quality>=h().best.quality,'second harvest',JSON.stringify(h()));
bloom(D,Z);ripe();ok(h().harvests===2,'other plants are not counted');
console.log('INFO failures',f);await s.close();process.exit(0);
