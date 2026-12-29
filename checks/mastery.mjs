import {pathToFileURL} from 'url';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
globalThis.window=globalThis;const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};const log=console.log;console.log=()=>{};
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/mastery',logLevel:'error',esbuild:{jsx:'automatic'}});
const G=(await s.ssrLoadModule('/src/store/gameStore.ts')).useGameStore,M=await s.ssrLoadModule('/src/data/mastery.ts'),{formatCoins}=await s.ssrLoadModule('/src/utils/formatCoins.ts');
G.setState(x=>({profile:{...x.profile,level:12,coins:1e9}}));const paid=[];let sum=0;
for(let i=0;i<20;i++){const c=G.getState().profile.coins;const shown=formatCoins(M.getMasteryPrice(G.getState().mastery.crop??0));if(!G.getState().buyMastery('crop'))break;const p=c-G.getState().profile.coins;sum+=p;paid.push(`${i+1}: ${p} (на кнопке ${shown})`)}
log(paid.join('\n'));log('сумма',sum,'| другие умения после этого:',M.MASTERY.filter(x=>x.id!=='crop').map(x=>M.getMasteryPrice(G.getState().mastery[x.id]??0)).join(', '));
await s.close();process.exit()
