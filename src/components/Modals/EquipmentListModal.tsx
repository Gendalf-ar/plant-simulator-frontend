// src/components/Modals/EquipmentListModal.tsx

import { useGameStore } from '../../store/gameStore';
import { shopService } from '../../services/shopService';
import { Link } from 'react-router-dom';
import { getSettingsLink, SLOT_ROWS } from '../../utils/settingsLink';
import { Icon, Button } from '../UI';
import { GearKits } from '../Equipment/GearKits';

interface EquipmentListModalProps {
  onClose: () => void;
}

// Маппинг для отображения названий полей
const equipmentTypeMap: Record<string, { label: string; icon: string }> = {
  potId: { label: 'Горшок', icon: 'equipment.pot' },
  lightId: { label: 'Лампа', icon: 'equipment.light' },
  substrateId: { label: 'Субстрат', icon: 'equipment.substrate' },
  boxId: { label: 'Бокс', icon: 'equipment.box' },
  exhaustId: { label: 'Вытяжка', icon: 'equipment.ventilation' },
  fanId: { label: 'Вентилятор', icon: 'equipment.fan' },
  autoWaterId: { label: 'Автополив', icon: 'equipment.automation' },
  autoFertilizerId: { label: 'Дозатор', icon: 'equipment.automation' },
  coolerId: { label: 'Кондиционер', icon: 'equipment.cooler' },
  heaterId: { label: 'Обогреватель', icon: 'equipment.heater' },
  co2GeneratorId: { label: 'CO₂-генератор', icon: 'equipment.co2' },
  timerId: { label: 'Таймер', icon: 'equipment.timer' },
  sensorCo2Id: { label: 'Датчик CO₂', icon: 'equipment.sensor' },
  sensorTempId: { label: 'Датчик температуры', icon: 'equipment.sensor' },
  sensorHumidityId: { label: 'Датчик влажности', icon: 'equipment.sensor' },
  sensorSubstrateId: { label: 'Датчик влажности субстрата', icon: 'equipment.sensor' },
  climateControllerId: { label: 'Климат-контроль', icon: 'equipment.climate' },
  humidifierId: { label: 'Увлажнитель', icon: 'equipment.humidifier' },
  variableExhaustId: { label: 'Регулируемая вытяжка', icon: 'equipment.variableExhaust' },
  filterId: { label: 'Угольный фильтр', icon: 'equipment.filter' },
};

export const EquipmentListModal = ({ onClose }: EquipmentListModalProps) => {
  const { selectedEquipment, inventory } = useGameStore();

  // Собираем все экипированные предметы
  const equippedItems = Object.entries(equipmentTypeMap)
    .filter(([key]) => {
      const id = selectedEquipment[key as keyof typeof selectedEquipment];
      return id !== null && id !== undefined;
    })
    .map(([key, meta]) => {
      const id = selectedEquipment[key as keyof typeof selectedEquipment] as string;
      const invItem = inventory.find(i => i.id === id && (i.type === 'equipment' || i.type === 'treatment'));
      return {
        key,
        id,
        label: meta.label,
        icon: meta.icon,
        name: invItem?.name ?? shopService.getById(id)?.name ?? id,
        equipment: invItem?.equipment,
      };
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-gray-800">
            <Icon name="ui.settings" size="lg" className="mr-2" />
            Экипированное оборудование
          </h2>
          <button onClick={onClose} aria-label="Закрыть" className="shrink-0 w-9 h-9 rounded-full bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-200 text-base font-bold">
            ✕
          </button>
        </div>

        <div className="mb-4 border-b border-surface-200 pb-4 dark:border-surface-700"><GearKits /></div>

        {equippedItems.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">
            Нет экипированного оборудования
          </p>
        ) : (
          <div className="space-y-3">
            {equippedItems.map((item) => (
              <div
                key={item.key}
                className="flex items-center gap-3 p-3 bg-surface-50 dark:bg-surface-700 rounded-xl"
              >
                <span className="tile w-12 h-12"><Icon name={item.icon as any} size="lg" /></span>
                <div className="flex-1">
                  <p className="font-medium text-gray-800">{item.label}</p>
                  <p className="text-xs text-gray-500">{item.name}</p>
                </div>
                {SLOT_ROWS[item.key] && <Link to={getSettingsLink(SLOT_ROWS[item.key]!)} aria-label={`${item.label}: настройки`} className="btn shrink-0 rounded-xl px-3 py-2 text-xs">Настроить</Link>}
              </div>
            ))}
          </div>
        )}

        <div className="mt-4">
          <Button variant="outline" className="w-full" onClick={onClose}>
            Закрыть
          </Button>
        </div>
      </div>
    </div>
  );
};