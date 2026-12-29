import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};console.log=(l=>(...a)=>/^(PASS|FAIL|INFO)/.test(a[0])&&l(...a))(console.log);
let now=Date.UTC(2026,5,1);Date.now=()=>now;let rnd=.5;const rr=Math.random;
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/breed',logLevel:'error'});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,P=(await s.ssrLoadModule('/src/store/plantStore.ts')).usePlantStore,R=await s.ssrLoadModule('/src/utils/rosin.ts'),{SEED_STRAINS}=await s.ssrLoadModule('/src/config/seeds/index.ts'),{EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts'),{getHarvestReward}=await s.ssrLoadModule('/src/utils/harvestReward.ts');
let f=0;const ok=(c,n,x='')=>{if(!c)f++;console.log(c?'PASS':'FAIL',n,x)};const g=()=>G.getState();const coins=()=>g().profile.coins;
const X=await s.ssrLoadModule('/src/utils/extraction.ts');
const BR=await s.ssrLoadModule('/src/config/seeds/breeding.ts'),RG=await s.ssrLoadModule('/src/config/seeds/registry.ts'),LK=await s.ssrLoadModule('/src/config/seeds/look.ts'),SY=await s.ssrLoadModule('/src/utils/saveSync.ts'),GC=await s.ssrLoadModule('/src/utils/growthCalculator.ts'),{MAX_OWN_STRAINS}=await s.ssrLoadModule('/src/store/breeding.ts');
const F=RG.findStrain,qty=i=>g().inventory.find(x=>x.id===i)?.quantity??0,pl=()=>P.getState().plants[0];
const grow=(id,o={})=>{P.setState({plants:[]});g().addSeed(id);if(!P.getState().plantSeed(1,id))throw Error('plant '+id);P.setState(st=>({plants:st.plants.map(p=>({...p,stage:'flowering',progress:30,health:100,...o}))}));return pl().plantId};
const ripen=()=>P.setState(st=>({plants:st.plants.map(p=>({...p,stage:'fruiting',progress:100}))}));
const gen=x=>BR.formatGeneration(x.generation);
G.setState(st=>({profile:{...st.profile,coins:1e5,level:2}}));
// до скрещивания отпечаток прежний
const before=JSON.parse(SY.getFingerprint(g()));ok(before.length===4,'fingerprint unchanged without breeding');
const M='weed-critical',D='weed-white-widow',T='tomato-skorospelka';
let id=grow(M);ok(!P.getState().collectPollen(id)&&!P.getState().pollinatePlant(id,M,''),'level lock');
G.setState(st=>({profile:{...st.profile,level:20,experience:1e7}}));
id=grow(D);ok(P.getState().collectPollen(id)&&g().pollen[D]===1&&!P.getState().collectPollen(id),'pollen once per plant');
P.setState(st=>({plants:st.plants.map(p=>({...p,stage:'vegetative',pollenTaken:false}))}));ok(!P.getState().collectPollen(id),'only while flowering');
for(let i=0;i<6;i++){id=grow(D);P.getState().collectPollen(id)}ok(g().pollen[D]===5,'pollen limit',g().pollen[D]);
id=grow(T);ok(!P.getState().pollinatePlant(id,D,'x'),'other species refused');
id=grow(M);ok(!P.getState().pollinatePlant(id,'weed-og-kush','x'),'no pollen refused');
P.setState(st=>({plants:st.plants.map(p=>({...p,quality:null}))}));
ripen();const plain=P.getState().previewHarvest(id);P.setState(st=>({plants:st.plants.map(p=>({...p,stage:'flowering',progress:50}))}));
ok(P.getState().pollinatePlant(id,D,'  Северный   ветер ')&&g().pollen[D]===4&&!P.getState().pollinatePlant(id,D,'y'),'pollinated once, dose spent');
ripen();const pv=P.getState().previewHarvest(id);ok(Math.abs(pv.reward.coins/plain.reward.coins-.4)<.01&&pv.isPollinated,'smaller crop',plain.reward.coins+' '+pv.reward.coins);
let r=P.getState().harvest(id);let f1=g().ownStrains[0];
ok(r.seeds.length===1&&g().ownStrains.length===1&&f1.name==='Северный ветер'&&gen(f1)==='F1'&&qty(f1.id)===r.seeds[0].count&&r.seeds[0].count>=4,'F1 uniform',JSON.stringify(r.seeds));
ok(g().achievements.find(a=>a.id==='breed_first').completed,'achievement');
const fs1=F(f1.id);ok(fs1&&fs1.harvest.coins>0&&LK.getStrainLook(f1.id)?.variety==='weed'&&R.getStrainName(f1.id)==='Северный ветер'&&Math.abs(fs1.growthMinutes-480)<80,'strain known everywhere',[fs1.growthMinutes,fs1.harvest.coins,fs1.resin,fs1.requiredLevel,fs1.floweringType].join());
ok(!g().sellItem(f1.id)&&!g().buySeed(f1.id),'own seeds are not traded');
// повтор чистого скрещивания кладёт семена туда же, даже если родители поменялись местами
{const n=qty(f1.id);id=grow(D);G.setState({pollen:{[M]:1,[D]:4}});P.getState().pollinatePlant(id,M,'Другое');ripen();r=P.getState().harvest(id);ok(g().ownStrains.length===1&&r.seeds[0].name==='Северный ветер'&&qty(f1.id)===n+r.seeds[0].count,'repeat cross')}
// чистый сорт из магазина повторяет себя
{const n=qty(M);id=grow(M);P.getState().pollinatePlant(id,M,'');ripen();r=P.getState().harvest(id);ok(g().ownStrains.length===1&&r.seeds[0].id===M&&qty(M)===n+r.seeds[0].count,'pure shop strain repeats')}
// растим F1, самоопыление
id=grow(f1.id);let u=pl();for(let i=0;i<5;i++){now+=1000;u=GC.updatePlants([u])[0]}ok(Number.isFinite(u.health)&&u.strainId===f1.id,'own plant grows');
P.getState().pollinatePlant(id,f1.id,'Ветер S1');ripen();r=P.getState().harvest(id);const s1=g().ownStrains.filter(x=>gen(x)==='S1');
ok(s1.length>=2&&new Set(s1.map(x=>x.name)).size===s1.length&&s1.every(x=>/^Ветер S1 №\d$/.test(x.name)),'S1 siblings',JSON.stringify(r.seeds.map(x=>x.name)));
ok(!r.albumNews||r.albumNews==='record','own strain is not album news');
const d=(m,f)=>BR.formatGeneration(BR.getDescent(F(m),F(f)).generation);
ok(d(s1[0].id,s1[0].id)==='S2'&&d(s1[0].id,s1[1].id)==='F2'&&d(f1.id,M)==='BX1'&&d(M,f1.id)==='BX1'&&d(s1[0].id,'weed-mac')==='F1','generation names',[d(s1[0].id,s1[1].id),d(f1.id,M)].join());
// BX2
G.setState({pollen:{[M]:5}});id=grow(f1.id);P.getState().pollinatePlant(id,M,'Возврат');ripen();P.getState().harvest(id);const bx=g().ownStrains.filter(x=>gen(x)==='BX1');ok(bx.length>=1&&d(bx[0].id,M)==='BX2'&&d(bx[0].id,D)==='BX1'&&d(s1[0].id,D)==='BX1'&&d(D,s1[0].id)==='BX1'&&d(bx[0].id,'weed-mac')==='F1','BX2 and grandparents');
if(bx[1])ok(d(bx[0].id,bx[1].id)==='F2','bx siblings',d(bx[0].id,bx[1].id));
{id=grow(bx[0].id);P.getState().pollinatePlant(id,bx[0].id,'BXS');ripen();P.getState().harvest(id);const y=g().ownStrains.find(x=>x.motherId===bx[0].id&&x.fatherId===bx[0].id);if(y)ok(d(y.id,M)==='BX2'&&d(y.id,y.id)==='S2','selfing keeps the backcross count')}
// статистика наследования
{const n=40000;let hom=0,auto=0;const A=F('weed-northern-lights-auto'),C=F(M);const [{dna}]=BR.breedSeeds(A,C,80);const own={...f1,id:'weed-own-t',dna};const st=BR.buildOwnStrain(own);ok(st.floweringType==='photoperiod'&&st.isAutoflower===false,'auto is recessive');
 for(let i=0;i<n/4;i++)for(const l of BR.breedSeeds(st,st,95)){const k=l.count/2;if(l.dna.auto.every(Boolean))auto+=k;if(l.dna.genes.speed[0]===l.dna.genes.speed[1])hom+=k}ok(Math.abs(auto/n-.25)<.01,'25% autoflowers in S1',auto/n);ok(Math.abs(hom/n-.5)<.01,'half fixed per generation',hom/n)}
{const A=F('weed-northern-lights-auto'),C=F(M),mix=BR.buildOwnStrain({...f1,dna:BR.breedSeeds(A,C,80)[0].dna});ok(BR.getAutoForecast(A,A)==='all'&&BR.getAutoForecast(A,C)==='none'&&BR.getAutoForecast(mix,mix)==='some'&&BR.getAutoForecast(mix,C)==='none','auto forecast')}
// стабильность растёт от поколения к поколению
{let acc=0;const N=150;for(let k=0;k<N;k++){let st=F(f1.id),n=0;while(BR.getStability(st)<100&&n<30){const best=BR.breedSeeds(st,st,95).map(l=>BR.buildOwnStrain({...f1,dna:l.dna})).sort((a,b)=>BR.getStability(b)-BR.getStability(a))[0];st=best;n++}acc+=n}ok(acc/N>1.5&&acc/N<6,'generations to a pure line',(acc/N).toFixed(2))}
// баланс: лучшее, что можно вывести, против магазина
{const hourly=x=>x.harvest.coins/(x.growthMinutes/60);for(const c of['tomato','pepper','cucumber','cactus','weed']){const L=SEED_STRAINS.filter(x=>x.category===c);const shop=Math.max(...L.map(hourly)),big=Math.max(...L.map(x=>x.harvest.coins));
 const best=k=>L.map(x=>x.genes[k]).flat().sort().at(-1),ideal={speed:[best('speed'),best('speed')],yield:[best('yield'),best('yield')],price:[best('price'),best('price')],hardiness:[5,5],thrift:[5,5],color:['red','red']};
 const bases=L.flatMap(a=>L.map(b=>[{growth:a.growth,level:a.requiredLevel},{growth:b.growth,level:b.requiredLevel}]));const all=bases.map(base=>BR.buildOwnStrain({...f1,category:c,dna:{genes:ideal,base,auto:[true,true]}}));
 const h=Math.max(...all.map(hourly)),b=Math.max(...all.map(x=>x.harvest.coins));console.log('INFO',c,'shop/h',shop.toFixed(0),'best/h',h.toFixed(0),(h/shop).toFixed(2),'crop',big.toFixed(0),b.toFixed(0),(b/big).toFixed(2));ok(h/shop<2&&b/big<2,'balance '+c)}}
// обычное скрещивание не выгоднее продажи урожая: семена стоят меньше потерянного
{let bad=[];for(const x of SEED_STRAINS){const lost=.6*x.harvest.coins*(.12+1.1*.95)*1.2*1.05;if(8*x.price/2>lost*1.05)bad.push(x.id+' '+(8*x.price/2/lost).toFixed(2))}console.log('INFO seed resale over lost crop:',bad.join(', ')||'none')}
// имя, заметка, удаление
ok(g().renameStrain(f1.id,' Буран ')&&F(f1.id).name==='Буран'&&g().inventory.find(i=>i.id===f1.id).name==='Буран'&&!g().renameStrain(f1.id,'   ')&&g().ownStrains.find(x=>x.id===f1.id).name==='Буран','rename');
const fp=SY.getFingerprint(g());g().setStrainNote(f1.id,'x'.repeat(999));ok(g().ownStrains[0].note.length===300&&SY.getFingerprint(g())!==fp,'note is limited and synced');
id=grow(f1.id);ok(!g().deleteStrain(f1.id)&&g().getDeleteProblem(f1.id).includes('саду'),'growing strain is kept');
P.setState({plants:[]});const child=s1[0];ok(g().deleteStrain(f1.id)&&!F(f1.id)&&qty(f1.id)===0&&g().ownStrains.find(x=>x.id===child.id).motherName==='Северный ветер','deleted, name stays in pedigree');
// сохранение и загрузка
{const text=m.get('game-storage'),size=text.length;const own=g().ownStrains.length;G.setState(G.getInitialState(),true);ok(!F(child.id)&&!g().ownStrains.length,'reset');m.set('game-storage',text);await G.persist.rehydrate();ok(g().ownStrains.length===own&&F(child.id)?.name===child.name,'loads back',size);
 const old=JSON.parse(text);delete old.state.ownStrains;delete old.state.pollen;m.set('game-storage',JSON.stringify(old));G.setState(G.getInitialState(),true);await G.persist.rehydrate();ok(Array.isArray(g().ownStrains)&&g().pollen&&typeof g().pollen==='object','old save loads');m.set('game-storage',text);await G.persist.rehydrate()}
// полный банк
{const one=g().ownStrains[0];G.setState({ownStrains:Array.from({length:MAX_OWN_STRAINS},(_,i)=>({...one,id:'weed-own-f'+i,note:'я'.repeat(300)}))});id=grow(M);ok(!P.getState().pollinatePlant(id,M,''),'full bank refuses');const kb=Buffer.byteLength(JSON.stringify(g().ownStrains))/1024;ok(kb<150,'save stays small',kb.toFixed(0)+' KB')}
console.log('INFO failures',f);await s.close();process.exit(f?1:0);
