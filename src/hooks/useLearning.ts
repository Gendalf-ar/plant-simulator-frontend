import { useEffect } from 'react';
import { THEMES, TROUBLES } from '../data/knowledge';
import type { TroubleId } from '../data/knowledge';
import { useGameStore } from '../store/gameStore';
import { useNotificationStore } from '../store/notificationStore';
import { usePlantStore } from '../store/plantStore';
import type { PlantState } from '../types/plant';
import { findTroubles } from '../utils/exam';
import { isDead } from '../utils/flooding';
import { getKnowledge } from '../utils/knowledge';
import { isRipe } from '../utils/plantNeeds';

/** Растения, которым помогли, прибавляют знаний */
export const checkExams = (plants: PlantState[]) => {
  const { exams, closeExam, selectedEquipment } = useGameStore.getState();
  const { parked } = usePlantStore.getState();
  for (const key of Object.keys(exams)) {
    const split = key.lastIndexOf(':');
    const id = key.slice(split + 1) as TroubleId;
    // Растение другого сада проверим, когда игрок туда вернётся
    if (parked.some((p) => p.plantId === key.slice(0, split))) continue;
    const plant = plants.find((p) => p.plantId === key.slice(0, split));
    if (plant && findTroubles(plant, selectedEquipment).includes(id)) continue;
    const { theme } = TROUBLES[id];
    const before = getKnowledge(useGameStore.getState(), theme).step;
    // Погибшее, убранное или созревшее растение ничему не научило
    const isHealed = !!plant && !isDead(plant) && !isRipe(plant);
    if (!closeExam(key, isHealed ? theme : undefined)) continue;
    const isGrown = getKnowledge(useGameStore.getState(), theme).step > before;
    const name = THEMES.find((t) => t.id === theme)!.name;
    useNotificationStore.getState().show(isGrown ? `Вы помогли растению. Новая ступень знаний: «${name}»` : `Вы помогли растению и лучше знаете тему «${name}»`, 'success');
  }
};

/** Следит в саду, чему научился игрок */
export const useLearning = () => {
  useEffect(() => usePlantStore.subscribe(({ plants }) => checkExams(plants)), []);
  // Книгу открытий тех, кто ставил опыты до её появления, собираем сразу, чтобы знания засчитались и в саду
  useEffect(() => {
    const { labBook, labLessons, labNotes } = useGameStore.getState();
    if (labBook || labLessons.length + labNotes.length === 0) return;
    void import('../utils/labStudy').then(({ buildBook }) => {
      useGameStore.setState((s) => (s.labBook ? s : { labBook: buildBook(s.labLessons, s.labNotes) }));
    }).catch(() => undefined);
  }, []);
};
