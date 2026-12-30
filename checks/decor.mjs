import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/decor',logLevel:'error',esbuild:{jsx:'automatic'}});
const RQ=(await import('module')).createRequire(root+'/package.json');const L=p=>s.ssrLoadModule(p);const G=(await L('/src/store/gameStore.ts')).useGameStore,D=await L('/src/data/decor.ts'),SY=await L('/src/utils/saveSync.ts'),FG={...await L('/src/components/Decor/DecorFigures.tsx'),...await L('/src/components/Decor/DecorFigure.tsx')};
const {renderToStaticMarkup:rs}=RQ('react-dom/server'),{createElement:h}=RQ('react'),{EQUIPMENT_SHOP:E}=await L('/src/config/equipment/index.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const prof=(coins,level)=>G.setState(x=>({profile:{...x.profile,coins,level}}));
ok(new Set(D.DECOR.map(d=>d.id)).size===D.DECOR.length&&D.DECOR.every(d=>(d.price>0)===!D.isGiftOnly(d)&&d.level>=1&&d.id.startsWith(d.kind+'-')),'unique items',D.DECOR.length);
ok(JSON.parse(SY.getFingerprint(g())).length===4,'fingerprint unchanged without decor');
prof(500,1);ok(!g().buyDecor('figure-gnome')&&g().profile.coins===500,'not enough coins');
prof(1e6,1);ok(!g().buyDecor('figure-cat')&&!g().buyDecor('nope'),'level lock');
ok(g().buyDecor('figure-gnome')&&g().profile.coins===1e6-600&&g().decor.left==='figure-gnome','bought and placed left');
ok(!g().buyDecor('figure-gnome'),'no second copy');ok(g().achievements.find(a=>a.id==='decor_first').completed,'achievement');
prof(1e6,20);g().buyDecor('figure-cat');ok(g().decor.right==='figure-cat','free side');
g().placeDecor('figure-gnome','right');ok(g().decor.right==='figure-gnome'&&!g().decor.left,'moved, never on both sides',JSON.stringify(g().decor));
ok(!g().placeDecor('fence-iron')&&!g().decor.fence,'cannot place unbought');
g().placeDecor('figure-cat','fence');ok(!g().decor.fence&&g().decor.left==='figure-cat','wrong place ignored');
const fp=SY.getFingerprint(g());g().clearDecor('left');ok(!g().decor.left&&g().decorOwned.includes('figure-cat')&&SY.getFingerprint(g())!==fp,'cleared but owned, synced');
for(const d of D.DECOR)g().buyDecor(d.id);ok(D.DECOR.every(d=>g().decorOwned.includes(d.id)===!D.isGiftOnly(d)),'prizes are not for sale');G.setState({decorOwned:D.DECOR.map(d=>d.id)});ok(g().decorOwned.length===D.DECOR.length&&g().achievements.find(a=>a.id==='decor_many').completed,'whole set');
const sum=D.DECOR.reduce((a,d)=>a+d.price,0),boxes=Math.max(...E.boxes.map(b=>b.price));console.log('INFO total price',sum,'dearest box',boxes);
const text=m.get('game-storage');G.setState(G.getInitialState(),true);ok(!g().decorOwned.length,'reset');m.set('game-storage',text);await G.persist.rehydrate();ok(g().decorOwned.length===D.DECOR.length&&g().decor.view,'loads back');
{const o=JSON.parse(text);delete o.state.decor;delete o.state.decorOwned;o.state.achievements=o.state.achievements.filter(a=>a.category!=='decor');m.set('game-storage',JSON.stringify(o));G.setState(G.getInitialState(),true);await G.persist.rehydrate();ok(Array.isArray(g().decorOwned)&&g().decor&&g().achievements.some(a=>a.id==='decor_many'),'old save loads')}
const comp={figure:['DecorFigure'],garland:['GarlandLayer'],fence:['FenceLayer'],path:['PathLayer'],wall:['WallLayer'],rug:['RugLayer'],view:['ViewLayer']};
for(const kind of Object.keys(comp)){const C=FG[comp[kind][0]],p={tint:c=>c,near:'#fff',night:true};const base=rs(h('svg',null,h(C,{id:'none',...p}))).length;const bad=D.DECOR.filter(d=>d.kind===kind&&(x=>x.length<base+200||/NaN|undefined/.test(x))(rs(h('svg',null,h(C,{id:d.id,...p})))));ok(!bad.length,'drawn '+kind,bad.map(d=>d.id).join())}
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
