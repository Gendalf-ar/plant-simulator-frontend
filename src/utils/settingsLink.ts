import type { Section } from '../store/uiStore';

/** Строка в настройках. Фильтр и простая вентиляция не раскрываются: у них нечего менять */
export type SettingsRow = Section | 'filter' | 'ventilation';

export const getRowId = (row: SettingsRow): string => `section-${row}`;
export const getSettingsLink = (row: SettingsRow): string => `/settings?row=${row}`;

/** Где в настройках прибор, который стоит в этом месте снаряжения */
export const SLOT_ROWS: Partial<Record<string, SettingsRow>> = {
  lightId: 'light', timerId: 'timer', climateControllerId: 'climate', humidifierId: 'humidifier',
  exhaustId: 'ventilation', fanId: 'ventilation', variableExhaustId: 'exhaust', filterId: 'filter',
  autoWaterId: 'automation', autoFertilizerId: 'automation', coolerId: 'cooler', heaterId: 'heater', co2GeneratorId: 'co2',
  sensorTempId: 'sensors', sensorHumidityId: 'sensors', sensorCo2Id: 'sensors', sensorSubstrateId: 'sensors',
};
