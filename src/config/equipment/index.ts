import { pots } from './pots';
import { hydroParts, hydroSystems } from './hydro';
import { lights } from './lights';
import { substrates } from './substrates';
import { boosters } from './boosters';
import { boxes } from './boxes';
import { ventilations } from './ventilations';
import { treatments } from './treatments';
import { automations } from './automations';
import { coolers } from './coolers';
import { heaters } from './heaters';
import { co2Generators } from './co2Generators';
import { timers } from './timers';
import { sensors } from './sensors';
import { climateControllers } from './climateControllers';
import { humidifiers } from './humidifiers';
import { variableExhausts } from './variableExhausts';
import { carbonFilters } from './carbonFilters';
import { fertilizers } from './fertilizers';
import { phAdjusters } from './phAdjusters';
import { phMeters } from './phMeters';
import { tdsMeters } from './tdsMeters';
import { autoPHMeters } from './autoPHMeters';
import { autoTDSMeters } from './autoTDSMeters';
import { extraction } from './extraction';
import { freezers } from './freezers';
import { kitchen } from './kitchen';
import { tools } from './tools';
import { dryingRacks, presses, pressSupplies } from './presses';

export const EQUIPMENT_SHOP = {
  pots,
  hydroSystems,
  hydroParts,
  lights,
  substrates,
  boxes,
  ventilations,
  treatments,
  automations,
  coolers,
  heaters,
  co2Generators,
  timers,
  sensors,
  climateControllers,
  humidifiers,
  variableExhausts,
  carbonFilters,
  fertilizers,
  boosters,
  phAdjusters,
  phMeters,
  tdsMeters,
  autoPHMeters,
  autoTDSMeters,
  presses,
  pressSupplies,
  dryingRacks,
  freezers,
  extraction,
  kitchen,
  tools,
};

export type {
  Pot,
  Light,
  Substrate,
  Box,
  Ventilation,
  Treatment,
  Automation,
  Cooler,
  Heater,
  CO2Generator,
  Timer,
  Sensor,
  ClimateController,
  Humidifier,
  VariableExhaust,
  CarbonFilter,
  Fertilizer,
  PHAdjuster,
  PHMeter,
  TDSMeter,
  AutoPHMeter,
  AutoTDSMeter,
} from '../../types/equipment';