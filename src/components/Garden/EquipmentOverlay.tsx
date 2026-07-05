import { useGameStore } from '../../store/gameStore';
import { Icon } from '../UI/Icon';

export const EquipmentOverlay = () => {
  const { selectedEquipment } = useGameStore();

  const hasLight = !!selectedEquipment.lightId;
  const hasExhaust = !!selectedEquipment.exhaustId || !!selectedEquipment.variableExhaustId;
  const hasFan = !!selectedEquipment.fanId;
  const hasSensorTemp = !!selectedEquipment.sensorTempId;
  const hasSensorHumidity = !!selectedEquipment.sensorHumidityId;
  const hasSensorCo2 = !!selectedEquipment.sensorCo2Id;
  const hasAutoWater = !!selectedEquipment.autoWaterId;

  return (
    <div className="absolute inset-0 pointer-events-none">
      {hasLight && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2">
          <Icon name="equipment.light" size="lg" className="text-yellow-300 drop-shadow-glow" />
          <div className="absolute inset-0 bg-yellow-300/20 blur-xl rounded-full -z-10" />
        </div>
      )}
      {hasExhaust && (
        <div className="absolute top-2 right-2">
          <Icon name="equipment.ventilation" size="md" className="text-gray-400" />
        </div>
      )}
      {hasFan && (
        <div className="absolute bottom-2 left-2 animate-spin-slow">
          <Icon name="equipment.fan" size="md" className="text-gray-300" />
        </div>
      )}
      {hasSensorTemp && (
        <div className="absolute top-2 left-2">
          <Icon name="equipment.sensor" size="sm" className="text-blue-400" />
        </div>
      )}
      {hasSensorHumidity && (
        <div className="absolute bottom-2 right-2">
          <Icon name="equipment.sensor" size="sm" className="text-cyan-400" />
        </div>
      )}
      {hasSensorCo2 && (
        <div className="absolute top-2 right-12">
          <Icon name="equipment.sensor" size="sm" className="text-green-400" />
        </div>
      )}
      {hasAutoWater && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2">
          <Icon name="equipment.automation" size="sm" className="text-blue-300" />
        </div>
      )}
    </div>
  );
};