import { pots } from './pots';
import { lights } from './lights';
import { substrates } from './substrates';
import { boxes } from './boxes';
import { ventilations } from './ventilations';
import { treatments } from './treatments';
import { automations } from './automations';
import { coolers } from './coolers';
import { co2Generators } from './co2Generators';
import { timers } from './timers';
import { sensors } from './sensors';
import { climateControllers } from './climateControllers';
import { humidifiers } from './humidifiers';
import { variableExhausts } from './variableExhausts';

export const EQUIPMENT_SHOP = {
  pots,
  lights,
  substrates,
  boxes,
  ventilations,
  treatments,
  automations,
  coolers,
  co2Generators,
  timers,
  sensors,
  climateControllers,
  humidifiers,
  variableExhausts,
};

// Экспортируем типы для удобства (если нужно)
export type {
  Pot,
  Light,
  Substrate,
  Box,
  Ventilation,
  Treatment,
  Automation,
  Cooler,
  CO2Generator,
  Timer,
  Sensor,
  ClimateController,
  Humidifier,
  VariableExhaust,
} from '../../types/equipment';