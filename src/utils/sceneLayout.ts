export interface PlantPlace {
  x: number;
  floor: number;
  scale: number;
}

export interface SceneRow {
  floor: number;
}

/** Сколько места нужно растению с горшком при масштабе 1 */
const PLANT_WIDTH = 108;
export const PLANT_HEIGHT = 182;
const MAX_SCALE = 2.1;

/** Делит растения на ряды так, чтобы они получились как можно крупнее. Первый ряд – дальний */
export const placePlants = (count: number, area: { left: number; right: number; top: number; floor: number }): { places: PlantPlace[]; rows: SceneRow[] } => {
  const width = area.right - area.left;
  const height = area.floor - area.top;
  const plants = Math.max(1, count);
  const getScale = (rows: number) => Math.min(MAX_SCALE, width / Math.ceil(plants / rows) / PLANT_WIDTH, height / rows / PLANT_HEIGHT);
  let rowCount = 1;
  for (let rows = 2; rows <= plants; rows++) if (getScale(rows) > getScale(rowCount) * 1.02) rowCount = rows;
  const scale = getScale(rowCount);
  // Ряды не разъезжаются дальше, чем нужно растениям
  const step = Math.min(height / rowCount, PLANT_HEIGHT * scale * 1.25);
  const rows = Array.from({ length: rowCount }, (_, i) => ({ floor: area.floor - step * (rowCount - 1 - i) }));

  // Лишние растения достаются ближним рядам: там просторнее
  const base = Math.floor(plants / rowCount);
  const extra = plants % rowCount;
  const places = rows.flatMap(({ floor }, i) => {
    const inRow = base + (i >= rowCount - extra ? 1 : 0);
    const slot = width / inRow;
    return Array.from({ length: inRow }, (_, k) => ({ x: area.left + slot * (k + 0.5), floor, scale }));
  });
  return { places: places.slice(0, count), rows };
};
