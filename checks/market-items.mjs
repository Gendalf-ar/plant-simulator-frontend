// Вещи барахолки для сервера. Без второго параметра сверяет be/src/goods.ts с игрой, с write – записывает
import {pathToFileURL} from 'url';import fs from 'fs';const root=process.argv[2];const {createServer}=await import(pathToFileURL(root+'/node_modules/vite/dist/node/index.js').href);
const s=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},cacheDir:root+'/node_modules/.checks/market-items',logLevel:'error'});
const {EQUIPMENT_SHOP:E}=await s.ssrLoadModule('/src/config/equipment/index.ts');
const T={pots:'pot',hydroSystems:'pot',lights:'light',substrates:'substrate',boxes:'box',ventilations:'ventilation',automations:'automation',coolers:'cooler',heaters:'heater',co2Generators:'co2',timers:'timer',sensors:'sensor',climateControllers:'climate',humidifiers:'humidifier',variableExhausts:'variable-exhaust',carbonFilters:'filter',presses:'press',dryingRacks:'drying',freezers:'freezer',extraction:'extraction',kitchen:'kitchen'};
const rows=Object.entries(T).flatMap(([k,type])=>E[k].filter(i=>!i.retired&&i.price>=1000).map(i=>`  '${i.id}': { type: '${type}', price: ${i.price}, level: ${i.requiredLevel??1} },`));
const text=`/** Что можно продать на барахолке. Раздел, цена и уровень те же, что в магазине игры: при их изменении обновите и этот список */
export const GOODS: Record<string, { type: string; price: number; level: number }> = {
${rows.join('\n')}
};
`;
const file=(process.env.BACKEND_DIR??root+'/../plant-simulator-backend')+'/src/goods.ts';if(process.argv[3]==='write')fs.writeFileSync(file,text);
const same=fs.readFileSync(file,'utf8').replace(/\r/g,'')===text;console.log(same?'PASS':'FAIL','server goods match the shop',rows.length);await s.close();process.exit(same?0:1)
