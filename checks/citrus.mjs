// Зимний сад: жизнь дерева по часам, уход, урожай, покупка, снимки
import {pathToFileURL} from 'url';import fs from 'fs';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/citrus',logLevel:'error'});
const C=await s.ssrLoadModule('/src/utils/citrus.ts'),D=await s.ssrLoadModule('/src/data/citrus.ts'),X=await s.ssrLoadModule('/src/utils/citrusText.ts'),S=await s.ssrLoadModule('/src/store/citrus.ts'),{useGameStore:G}=await s.ssrLoadModule('/src/store/gameStore.ts'),{getFingerprint}=await s.ssrLoadModule('/src/utils/saveSync.ts'),{CITRUS_SHOTS:B,FRUIT_PLACES:FP}=await s.ssrLoadModule('/src/components/Citrus/citrusShots.ts'),{getTodo}=await s.ssrLoadModule('/src/utils/todo.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const H=C.HOUR,near=(a,b,e)=>Math.abs(a-b)<=e;
const fresh=(k='lemon',o={})=>({...C.createTree(k,'t',0),...o});const nums=t=>Object.values(t).filter(v=>typeof v==='number').every(Number.isFinite);
// часы
{const t=fresh(),a=C.advance(t,100*H);let b=t;for(let h=0;h<100;h+=.25)b=C.advance(b,(h+.25)*H);ok(near(a.size,b.size,.002)&&near(a.water,b.water,1)&&a.phase===b.phase,'opening the page often changes nothing',`${a.size.toFixed(4)} ${b.size.toFixed(4)}`);
 ok(C.advance(a,0).at===0&&C.advance(a,0).size===a.size,'clock moved back: nothing is lost');
 const y=C.advance(fresh('lemon',{order:4,size:.5,tub:2}),365*24*H);ok(nums(y)&&y.at===365*24*H&&y.size>=.5&&y.water===0&&C.getVigour(y)>0,'a year alone: alive and did not shrink',y.size.toFixed(2));
 const b2=C.advance({...fresh(),size:NaN,water:null,order:99,tub:7,food:-5},50*H);ok(nums(b2)&&b2.order<=C.MAX_ORDER&&b2.tub<4,'broken save is repaired')}
// вода
{const dry=h=>{let t=fresh('lemon',{water:100}),i=0;while(t.water>C.WATER_LOW&&i<500)t=C.advance(t,++i*H);return i};ok(dry()>=40&&dry()<=80,'waters every 2-3 days',dry()+' h');
 const wet=C.water(C.water(fresh('lemon',{water:30})));ok(wet.stress===25&&C.water(fresh('lemon',{water:30})).stress===0,'watering wet soil tires roots');ok(C.getVigour(wet)<C.getVigour(fresh())&&C.advance(wet,48*H).stress<25,'roots recover');
 ok(C.getVigour(fresh('lemon',{water:5}))<.3&&C.getVigour(fresh('lemon',{food:0}))===.5,'dry and hungry grow slower')}
// хороший уход: игрок заходит дважды в день
const play=(kind,days,o={})=>{let t=fresh(kind),crops=[],log={};for(let h=12;h<=days*24;h+=12){t=C.advance(t,h*H);if(t.water<40)t=C.water(t);if(t.food<40)t=C.feed(t);if(!C.getPruneProblem(t))t=C.prune(t);if(!C.getRepotProblem(t))t=C.repot(t);
  if(t.phase==='set')t=C.thin(t,o.thin??'half');if(C.needsRest(t)&&t.place==='warm')t=C.move(t,'cool');else if(C.needsWarmth(t)||t.place==='cool'&&!C.needsRest(t))t=C.move(t,'warm');
  if(t.phase==='ripe'){crops.push({day:h/24,...C.getCrop(t)});t=C.harvest(t)}if(t.size>=.97)log.grown??=h/24;if(!nums(t)||t.size>D.TUBS[t.tub].limit+1e-9)log.bad=1}return{t,crops,...log}};
for(const k of D.CITRUS){const r=play(k.id,120),last=r.crops.at(-1);ok(!r.bad&&r.crops.length>=5&&r.crops[0].day<=30&&r.grown>=40&&r.grown<=80,`${k.id} life`,`first crop day ${r.crops[0]?.day}, grown day ${r.grown}, crops ${r.crops.length}, last ${last.fruits} pcs ${last.grams} g ${last.coins} coins; total ${r.crops.reduce((a,c)=>a+c.coins,0)}`);
 ok(r.crops.every(c=>c.coins<40000&&c.exp<1400),`${k.id} crop is not a jackpot`);ok(r.t.log[0].kind==='planted'&&r.t.log.length<=C.LOG_LIMIT&&r.t.log.filter(e=>e.kind==='bloom').length===1&&r.t.log.every(e=>!/NaN|undefined/.test(X.describeEvent(e,r.t))),`${k.id} history`)}
// отдых
ok(!C.needsRest(fresh('lemon',{order:3,size:.3}))&&C.needsRest(fresh('orange',{order:3,size:.3})),'orange needs a rest, lemon does not');
{let t=fresh('orange',{order:3,size:.3});ok(C.advance(t,40*H).phase==='leaf','warm orange does not bloom');t=C.advance({...t,place:'cool'},30*H);ok(t.phase==='leaf'&&C.needsWarmth(t)&&C.getCall(t)==='warm','rested, waits for warmth');t=C.advance(C.move(C.water(t),'warm'),65*H);ok(t.phase!=='leaf'&&t.rest===0,'blooms after the rest',t.phase)}
ok(C.advance(fresh('lime',{place:'cool'}),48*H).size-.13<.2*(C.advance(fresh('lemon',{place:'cool'}),48*H).size-.13)+.001,'lime hates cold');
// завязь
{const t=fresh('lemon',{order:5,size:.8,tub:3,phase:'set'}),by=v=>{const a={...C.thin(t,v),phase:'ripe'};return C.getCrop(a)},[a,h,w]=['all','half','few'].map(by);ok(a.fruits>h.fruits&&h.fruits>w.fruits&&a.grams/a.fruits<h.grams/h.fruits&&h.grams/h.fruits<w.grams/w.fruits,'fewer fruits are bigger',JSON.stringify([a,h,w]));
 ok(Math.max(a.coins,h.coins,w.coins)/Math.min(a.coins,h.coins,w.coins)<1.3,'no choice is a trap',[a,h,w].map(x=>x.coins).join(' '));ok(C.thin({...t,phase:'fruit'},'few').fruits===0,'too late to thin')}
// обрезка и пересадка
ok(C.getPruneProblem(fresh())&&!C.getPruneProblem(fresh('lemon',{shoots:1}))&&C.getPruneProblem(fresh('lemon',{shoots:1,phase:'bloom'}))&&C.getPruneProblem(fresh('lemon',{shoots:1,order:6})),'pruning rules');
ok(C.getRepotProblem(fresh())&&!C.getRepotProblem(fresh('lemon',{size:.29}))&&C.getRepotProblem(fresh('lemon',{size:.29,phase:'bud'}))&&C.getRepotProblem(fresh('lemon',{size:1,tub:3})),'repotting rules');
// хранилище
const g=()=>G.getState(),set=(o)=>G.setState({profile:{...g().profile,...o}});const old=getFingerprint(g());ok(!old.includes('trees'),'old fingerprint is the same');
set({level:3,coins:1e6});ok(!S.buyTree('lemon')&&g().trees.length===0,'closed before level');set({level:6,coins:10});ok(!S.buyTree('lemon')&&g().profile.coins===10,'no coins, no tree');
set({coins:1e6});ok(!S.buyTree('orange')&&S.buyTree('lemon')&&g().trees.length===1&&g().profile.coins===1e6-6000,'bought');ok(!S.buyTree('lemon'),'one place at level 6');const id=g().trees[0].id,t0=()=>g().trees[0];
set({level:15});ok(S.buyTree('orange')&&S.buyTree('lime')&&!S.buyTree('lemon')&&new Set(g().trees.map(t=>t.id)).size===3,'three places');ok(getFingerprint(g())!==old,'saved to cloud');const fp=getFingerprint(g());
ok(t0().call?.what==='water'&&t0().call.at>now+20*H,'knows when it will call',JSON.stringify(t0().call));now=t0().call.at+H;ok(getTodo(g(),[],[],now).some(x=>x.id==='tree'&&x.to==='/trees'&&x.title==='Полейте дерево'),'to-do reminds');
ok(S.waterTree(id)&&t0().water===100&&getFingerprint(g())!==fp&&!(t0().call.at<=now),'watered, reminder is gone');ok(!S.feedTree('nope')&&!S.repotTree(id)&&!S.harvestTree(id),'impossible actions are refused');
{const c=g().profile.coins;G.setState({trees:g().trees.map(t=>({...t,food:10}))});ok(S.feedTree(id)&&t0().food===100&&g().profile.coins===c-D.FEED_PRICE&&!S.feedTree(id)&&g().profile.coins===c-D.FEED_PRICE,'feeding is paid once')}
{G.setState({trees:g().trees.map(t=>t.id===id?{...t,phase:'ripe',fruits:5,size:.3,order:3,thinning:'half'}:t)});const c=g().profile.coins,e=g().profile.experience,r=S.harvestTree(id);ok(r.fruits===5&&g().profile.coins===c+r.coins&&g().profile.experience===e+r.exp&&!S.harvestTree(id)&&g().profile.coins===c+r.coins,'harvest is paid once',JSON.stringify(r));ok(t0().harvests===1&&t0().phase==='leaf','tree lives on')}
{const js=JSON.parse(JSON.stringify(g().trees));ok(js.every(t=>nums(C.advance(t,now+1e9))),'survives saving');S.removeTree(id);ok(g().trees.length===2&&!g().trees.some(t=>t.id===id),'removed')}
// слова и снимки
{let bad=[];for(const k of D.CITRUS)for(const phase of['leaf','bud','bloom','set','fruit','ripe'])for(const place of['warm','cool'])for(const o of[{},{order:3,size:.3},{order:3,size:.3,rest:24},{order:3,size:.5,water:0,food:0,stress:60,adapt:5}]){const t=fresh(k.id,{phase,place,fruits:5,...o}),d=X.describeTree(t);if(!d.title||!d.text||/NaN|undefined|Infinity|null/.test(d.title+d.text+X.getTroubles(t).join()))bad.push(k.id+phase)}ok(!bad.length,'words',bad.slice(0,3).join())}
ok(X.count(1,['лимон','лимона','лимонов'])==='1 лимон'&&X.count(12,['а','б','в'])==='12 в'&&X.count(22,['а','б','в'])==='22 б','plural');
{const need=[...['1','2','3','4'].flatMap(i=>[i,i+'-y',i+'-d',i+'-buds',i+'-bloom']),...D.CITRUS.flatMap(k=>[`one-${k.id}-g`,`one-${k.id}-r`])],files=fs.readdirSync(`${root}/public/images/citrus`);const lost=need.filter(n=>!B[n]||!files.includes(n+'.webp'));ok(!lost.length&&D.CITRUS.every(k=>files.includes(`fruit-${k.id}.webp`))&&files.length===need.length+6,'pictures',lost.join()+' '+files.length);
 ok(FP.every((l,i)=>new Set(l.map(String)).size===[20,32,40][i]&&l.flat().every(Number.isFinite)),'places for fruits');const most=(size,order)=>Math.max(...D.CITRUS.filter(k=>k.id!=='kumquat').map(k=>C.countLeft(fresh(k.id,{size,order}),'all')));ok(most(.54,6)<=20&&most(.84,6)<=32&&most(1,6)<=40,'every fruit is drawn',[most(.54,6),most(.84,6),most(1,6)].join())}
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
