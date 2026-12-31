import { useState } from 'react';
import { useNotification } from '../../hooks/useNotification';
import { shopService } from '../../services/shopService';
import { useGameStore } from '../../store/gameStore';
import { getFreeInventory } from '../../utils/gardens';
import { compareKit, hasKitGear, isKitOn, KIT_NAMES, MAX_KIT_NAME, MAX_KITS } from '../../utils/gearKit';
import type { GearKit } from '../../utils/gearKit';
import { Button } from '../UI';

const FIELD = 'w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-sm text-surface-800 dark:text-surface-100 placeholder-surface-400';
const LINK = 'py-1 text-xs text-surface-600 underline dark:text-surface-300';
const NOTE = 'text-xs leading-snug text-surface-600 dark:text-surface-300';

const listNames = (ids: string[]): string => {
  const names = ids.map((id) => shopService.getById(id)?.name ?? 'прибор');
  return names.length > 3 ? `${names.slice(0, 2).join(', ')} и ещё ${names.length - 2}` : names.join(', ');
};

/** Главное о наборе одной строкой */
const describeKit = ({ gear, settings }: GearKit): string => {
  const count = Object.values(gear).filter(Boolean).length;
  const { timerOnHour: on, timerOffHour: off } = settings as { timerOnHour?: number; timerOffHour?: number };
  const hasHours = gear.lightId && gear.timerId && on !== undefined && off !== undefined;
  return [hasHours ? `Свет ${on}:00–${off}:00` : null, `приборов: ${count}`].filter(Boolean).join(', ').replace(/^п/, 'П');
};

const KitRow = ({ kit }: { kit: GearKit }) => {
  const { selectedEquipment, inventory, parkedGarden, turnOnGearKit, saveGearKit, removeGearKit } = useGameStore();
  const { success } = useNotification();
  const change = compareKit(kit, selectedEquipment, getFreeInventory(inventory, parkedGarden));
  const isOn = isKitOn(change);

  const handleSave = () => {
    if (window.confirm(`Записать в набор «${kit.name}» то, что стоит сейчас? Прежний состав набора заменится.`) && saveGearKit(kit.name)) success(`Набор «${kit.name}» обновлён`);
  };
  const handleRemove = () => {
    if (window.confirm(`Удалить набор «${kit.name}»? Сами приборы останутся.`)) removeGearKit(kit.id);
  };

  return (
    <li className={`rounded-xl border-2 p-3 ${isOn ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30' : 'border-surface-200 dark:border-surface-600'}`}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words font-bold leading-tight text-surface-800 dark:text-surface-100">{kit.name}</p>
          <p className={NOTE}>{describeKit(kit)}</p>
        </div>
        {isOn
          ? <span className="shrink-0 text-sm font-bold text-primary-700 dark:text-primary-300">Включён</span>
          : <Button size="sm" onClick={() => { if (turnOnGearKit(kit.id)) success(`Набор «${kit.name}» включён`); }}>Включить</Button>}
      </div>
      {!isOn && (
        <div className="mt-2 space-y-0.5">
          {change.add.length > 0 && <p className={NOTE}>Поставит: {listNames(change.add)}</p>}
          {change.remove.length > 0 && <p className={NOTE}>Уберёт: {listNames(change.remove)}</p>}
          {!change.add.length && !change.remove.length && <p className={NOTE}>Поменяет только настройки</p>}
          {change.spill >= 0.1 && <p className={NOTE}>Бак станет меньше, лишняя вода сольётся: {change.spill.toFixed(1).replace('.', ',')} л</p>}
        </div>
      )}
      {change.missing.length > 0 && <p className={`mt-1 ${NOTE}`}>{parkedGarden ? 'Нет свободных' : 'Нет в инвентаре'}: {listNames(change.missing)}. На этом месте ничего не изменится.</p>}
      <div className="mt-1 flex gap-4">
        {!isOn && <button type="button" className={LINK} onClick={handleSave}>Записать текущее</button>}
        <button type="button" className={LINK} onClick={handleRemove}>Удалить</button>
      </div>
    </li>
  );
};

const SaveForm = ({ onClose }: { onClose: () => void }) => {
  const { gearKits, saveGearKit } = useGameStore();
  const { success } = useNotification();
  const isTaken = (value: string) => gearKits.some((k) => k.name.toLowerCase() === value.trim().toLowerCase());
  const free = KIT_NAMES.filter((n) => !isTaken(n));
  const [name, setName] = useState(free[0] ?? '');

  return (
    <form
      className="space-y-2 rounded-xl bg-surface-50 p-3 dark:bg-surface-700"
      onSubmit={(e) => {
        e.preventDefault();
        if (!saveGearKit(name)) return;
        success(`Набор «${name.trim()}» сохранён`);
        onClose();
      }}
    >
      <label className="block text-sm font-medium text-surface-700 dark:text-surface-200">
        Название набора
        <input type="text" value={name} maxLength={MAX_KIT_NAME} onChange={(e) => setName(e.target.value)} className={`mt-1 ${FIELD}`} />
      </label>
      <div className="flex flex-wrap gap-2">
        {free.map((n) => (
          <button key={n} type="button" aria-pressed={n === name} onClick={() => setName(n)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${n === name ? 'border-primary-600 bg-primary-600 text-white' : 'border-surface-300 text-surface-700 dark:border-surface-500 dark:text-surface-200'}`}>{n}</button>
        ))}
      </div>
      {isTaken(name) && <p className={NOTE}>Такое название уже есть, придумайте другое.</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" className="flex-1" disabled={!name.trim() || isTaken(name)}>Сохранить</Button>
        <Button type="button" size="sm" variant="outline" className="flex-1" onClick={onClose}>Отмена</Button>
      </div>
    </form>
  );
};

/** Наборы оборудования: сохранить то, что стоит, и вернуть одной кнопкой */
export const GearKits = ({ hasTitle = true }: { hasTitle?: boolean }) => {
  const gearKits = useGameStore((s) => s.gearKits);
  const canSave = useGameStore((s) => hasKitGear(s.selectedEquipment));
  const [isSaving, setIsSaving] = useState(false);
  if (!gearKits.length && !canSave) return null;

  return (
    <section aria-label="Наборы оборудования" className="space-y-2">
      {hasTitle && <h3 className="font-bold text-surface-800 dark:text-surface-100">Наборы</h3>}
      {!gearKits.length && !isSaving && <p className={NOTE}>Сохраните приборы вместе с настройками, например «Рост» и «Цветение», и меняйте их одной кнопкой.</p>}
      {gearKits.length > 0 && <ul className="space-y-2">{gearKits.map((kit) => <KitRow key={kit.id} kit={kit} />)}</ul>}
      {isSaving && <SaveForm onClose={() => setIsSaving(false)} />}
      {!isSaving && canSave && gearKits.length < MAX_KITS && (
        <Button size="sm" variant="outline" className="w-full" onClick={() => setIsSaving(true)}>Сохранить как новый набор</Button>
      )}
      {gearKits.length >= MAX_KITS && <p className={NOTE}>Наборов уже {MAX_KITS}, больше не поместится. Удалите лишний, чтобы сохранить новый.</p>}
    </section>
  );
};
