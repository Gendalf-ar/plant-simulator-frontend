// Развитие игрока: node sim.mjs root
const root=process.argv[2];const m=new Map();globalThis.window=globalThis;globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
const {createServer}=await import('file:///'+root+'/node_modules/vite/dist/node/index.js');const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error',cacheDir:root+'/node_modules/.checks/limits'});const L=p=>s.ssrLoadModule(p);
const {SEED_STRAINS:S}=await L('/src/config/seeds/index.ts'),E=(await L('/src/config/equipment/index.ts')).EQUIPMENT_SHOP,{getHarvestReward:HR}=await L('/src/utils/harvestReward.ts'),LV=await L('/src/utils/levels.ts'),{getTaskReward}=await L('/src/data/events.ts');
const T=process.env.TUNE?JSON.parse(process.env.TUNE):null;let getLevel=LV.getLevel;
if(T){const start=n=>50*n*(n-1)*(1+((n-1)/T.lv)**2);getLevel=e=>{let l=1;while(start(l+1)<=e)l++;return l};for(const x of S){const k=(1+T.perLevel*(x.requiredLevel-1))/(1+.22*(x.requiredLevel-1));x.harvest.coins*=k;x.price*=k}
for(const l of Object.values(E))for(const i of l)if(i.price>=300)i.price=Math.round(i.price*(1+T.gear*Math.max(0,(i.requiredLevel??1)-T.from)))}
let MS=T?{getMasteryPrice:n=>T.mb*T.mk**n}:null;if(!T)try{MS=await L('/src/data/mastery.ts')}catch{}
const live=l=>l.filter(i=>!i.retired&&(i.requiredLevel??1)<=25);
const groups={pot:live([...E.pots,...E.hydroSystems.map(h=>({...h,bonusGrowth:h.bonusGrowth*(1+h.hydro.bonus)}))]),light:live(E.lights),fan:live(E.ventilations).filter(v=>v.type==='fan'),exhaust:live(E.ventilations).filter(v=>v.type==='exhaust'),cooler:live(E.coolers),vex:live(E.variableExhausts),...(process.env.NOF?{}:{filter:E.carbonFilters}),box:live(E.boxes),co2:live(E.co2Generators),press:live(E.presses),climate:live(E.climateControllers),hum:live(E.humidifiers),water:live(E.automations).filter(a=>a.type==='water'),dose:live(E.automations).filter(a=>a.type!=='water'),freezer:live(E.freezers),rack:live(E.dryingRacks),timer:live(E.timers),sift:E.extraction.filter(x=>/sift/.test(x.id)),wash:E.extraction.filter(x=>/machine/.test(x.id)),bags:[{id:'bags',price:3700,requiredLevel:9}],sensors:[{id:'sens',price:live(E.sensors).reduce((a,b)=>a+b.price,0),requiredLevel:7}]};
const gr=(k,i)=>k==='light'?i.lightEfficiency:k==='box'?(i.climateControl?1.1:1):k==='co2'?1.04:k==='timer'?1.05:i.bonusGrowth??1;
const cost=(k,i,own)=>k==='pot'?i.price*(own.box?.plantSlots??3):i.price;
function play(name,sess,days,skill){let own={pot:groups.pot[0],box:groups.box.find(b=>b.price===0)},coins=500,exp=0,log=[],spentAll=0,inc=[],own25=null,lvAt={},ranks=0,buys=0;const gaps=[];const wake=16*60/sess;for(let i=0;i<sess;i++)gaps.push(i===sess-1?wake+480:wake);
 for(let d=0;d<days;d++){let dayInc=0;for(const gap of gaps){const lv=getLevel(exp);const mult=Object.entries(own).reduce((a,[k,i])=>a*gr(k,i),1);const slots=own.box.plantSlots;
   const q=Math.min(94,skill+(own.climate?4:0)+(own.hum?3:0)+(own.sensors?2:0)+(own.water?2:0)+(own.dose?3:0));
   const mastery=MS?1+0.016*Math.min(20,ranks/4):1;
   const best=S.filter(x=>x.requiredLevel<=lv).flatMap(x=>{const need=x.growthMinutes/mult;const n=need<=gap?1:gap/need;const r=HR(x,q,lv);let c=r.coins;if(own.press&&x.category==='weed')c*=slots>8&&!own.rack?1.3:1.6;return [{c:(c*mastery-x.price)*n,e:r.exp*n*(own.press&&x.category==='weed'?1.15:1)}]});
   // игрок выбирает по монетам, но следит и за опытом
   const pick=best.reduce((a,b)=>b.c+b.e*3>a.c+a.e*3?b:a);coins+=pick.c*slots;dayInc+=pick.c*slots;exp+=pick.e*slots;
   for(;;){const l2=getLevel(exp);const opts=[];for(const [k,list] of Object.entries(groups)){for(const i of list){if((i.requiredLevel??1)>l2)continue;const cur=own[k];if(cur&&cost(k,i,own)<=cost(k,cur,own))continue;opts.push({k,i,c:cost(k,i,own)+(k==='box'&&own.pot?own.pot.price*(i.plantSlots-own.box.plantSlots):0),g:k==='box'?i.plantSlots/own.box.plantSlots:gr(k,i)/(cur?gr(k,cur):1)})}}
    if(!opts.length)break;opts.sort((a,b)=>(b.g-1.0+.02)/b.c-(a.g-1+.02)/a.c);const o=opts.find(o=>o.c<=coins);if(!o)break;coins-=o.c;spentAll+=o.c;own[o.k]=o.i;buys++}
   while(MS&&getLevel(exp)>=10&&ranks<80){const c=MS.getMasteryPrice(Math.floor(ranks/4));if(coins<c*1.5)break;coins-=c;ranks++}
   for(let l=1;l<=getLevel(exp);l++)lvAt[l]??=d+1;}
  const l=getLevel(exp);const extra=300+200+(4*getTaskReward(l).coins)/7+250*Math.min(l,8)/2;coins+=extra;dayInc+=extra;exp+=35+40+(4*getTaskReward(l).exp)/7+40;inc.push(dayInc);
  const all=Object.keys(groups).every(k=>own[k]&&own[k]===[...groups[k]].sort((a,b)=>b.price-a.price)[0]);if(all&&!own25)own25=d+1;
  if([1,2,3,5,7,10,14,21,30,45,60,90,180].includes(d+1))log.push(`  day ${d+1}: L${getLevel(exp)} coins ${Math.round(coins/1000)}k income/day ${Math.round(dayInc/1000*10)/10}k buys ${buys} spent ${Math.round(spentAll/1000)}k ranks ${ranks} mult ${Object.entries(own).reduce((a,[k,i])=>a*gr(k,i),1).toFixed(2)} slots ${own.box.plantSlots}`)}
 console.log(`${name}: L5 d${lvAt[5]} L10 d${lvAt[10]} L15 d${lvAt[15]} L20 d${lvAt[20]} L25 d${lvAt[25]} all gear d${own25}\n`+log.join('\n'))}

// Предел: непрерывная игра с лучшим оборудованием уровня
for(const lv of [1,2,3,5,8,10,12,15,16,18,20,22,25,30,40]){let mult=1,slots=3;for(const [k,l] of Object.entries(groups)){const a=l.filter(i=>(i.requiredLevel??1)<=lv);if(!a.length)continue;mult*=Math.max(1,...a.map(i=>gr(k,i)));if(k==='box')slots=Math.max(...a.map(i=>i.plantSlots))}
let c=0,e=0,n=0,one=0,oneE=0;for(const x of S.filter(x=>x.requiredLevel<=lv+2)){const h=x.growthMinutes/60/mult/1.3,r=HR(x,100,lv),w=x.category==='weed';const cc=r.coins*(w?2.3*1.22:1.09*1.5*1.07)*1.2*1.5,ee=r.exp*(w?1.5:1)*1.2*1.5;c=Math.max(c,cc*slots/h);e=Math.max(e,ee*slots/h);n=Math.max(n,slots/h);one=Math.max(one,cc);oneE=Math.max(oneE,ee)}
console.log('L',lv,'slots',slots,'mult',mult.toFixed(2),'coins/h',Math.round(c),'exp/h',Math.round(e),'harv/h',Math.round(n),'max one',Math.round(one),Math.round(oneE),'c/l2',Math.round(c/lv**2),'e/l2',Math.round(e/lv**2))}
await s.close();process.exit(0)
