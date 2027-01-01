import { useState, useMemo } from 'react';
import { m as motion, AnimatePresence } from 'framer-motion';
import { usePlantStore } from '../store/plantStore';
import { blocksBox } from '../utils/neighbors';
import { useGameStore } from '../store/gameStore';
import { SeedPacket } from '../components/Art/SeedPacket';
import { getEquipmentImage } from '../data/imagePaths';
import { ImageWithFallback } from '../components/UI/ImageWithFallback';
import { Button, Card, TabBar, Icon } from '../components/UI';
import { useNotification } from '../hooks/useNotification';
import { findStrain } from '../config/seeds/registry';
import { isUnnamed } from '../config/seeds/unnamed';
import { isRareItem } from '../data/rarity';
import { HELPERS } from '../data/ailments';
import { Link } from 'react-router-dom';
import { SeedBankLink } from '../components/Breeding/SeedBankLink';
import { SoilLink } from '../components/Soil/SoilLink';
import { WorkshopLink } from '../components/Garden/WorkshopLink';
import { countParked, getParkedName } from '../utils/gardens';
import { getEquipSlot, getRequiredEquipmentLevel } from '../utils/equipSlot';

type Tab = 'all' | 'seeds' | 'equipment' | 'treatment';

export const Inventory = () => {
  const { inventory, selectedEquipment, equipItem, unequipItem, sellItem, getSellOffer, releaseHelper, getSpareQuantity, profile, ownStrains, parkedGarden, gardenNow, gardenNames } = useGameStore();
  const parkedName = getParkedName({ gardenNow, gardenNames });
  const { success, error } = useNotification();

  const [activeTab, setActiveTab] = useState<Tab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const playerLevel = profile.level;
  const isOwnStrain = (id: string) => ownStrains.some((s) => s.id === id);

  const isEquipped = (id: string) => {
    return Object.values(selectedEquipment).some(value => value === id);
  };

  const getRequiredLevel = (id: string): number => {
    const seed = findStrain(id);
    if (seed) return seed.requiredLevel || 1;
    return getRequiredEquipmentLevel(id);
  };

  const handleEquipToggle = (item: any) => {
    const type = getEquipSlot(item.id);
    if (!type) {
      error('Этот предмет нельзя экипировать');
      return;
    }
    if (isEquipped(item.id)) {
      unequipItem(type);
      success(`${item.name} снят`);
    } else {
      const requiredLevel = getRequiredLevel(item.id);
      if (playerLevel < requiredLevel) {
        error(`Требуется уровень ${requiredLevel}`);
        return;
      }
      if (type === 'box' && blocksBox(usePlantStore.getState().plants, item.id)) {
        error('В саду растёт подсолнух, в гроубоксе он не поместится. Сначала соберите его');
        return;
      }
      if (item.quantity <= countParked(parkedGarden, item.id)) {
        error(`${item.name} стоит в саду «${parkedName}». Снимите там или купите ещё один`);
        return;
      }
      equipItem(type, item.id);
      success(`${item.name} экипирован`);
    }
  };

  const handleSell = (item: any) => {
    if (getSpareQuantity(item.id) <= 0) {
      error(isEquipped(item.id)
        ? `${item.name} экипирован. Снимите его перед продажей.`
        : countParked(parkedGarden, item.id) > 0 ? `${item.name} стоит в саду «${parkedName}». Сначала снимите там.`
        : `${item.name} занят растением. Дождитесь урожая.`);
      return;
    }
    const isSuccess = sellItem(item.id);
    if (isSuccess) {
      success(`${item.name} продан!`);
    } else {
      error(`Не удалось продать ${item.name}`);
    }
  };

  const handleSellAll = (item: any) => {
    const offer = getSellOffer(item.id, true);
    if (!offer || !window.confirm(`Продать всё: ${item.name}, ${offer.packs} шт. за ${offer.coins.toLocaleString('ru-RU')} монет?`)) return;
    if (sellItem(item.id, true)) success(`${item.name}: продано ${offer.packs} шт., +${offer.coins.toLocaleString('ru-RU')} монет`);
    else error(`Не удалось продать ${item.name}`);
  };

  const handleRelease = (item: any) => {
    if (releaseHelper(item.id)) success(`${item.name}: уже в саду`);
    else error(`${item.name}: прежние ещё полны сил`);
  };

  const filteredItems = useMemo(() => {
    let items = [...inventory];
    if (activeTab === 'seeds') items = items.filter(i => i.type === 'seed');
    else if (activeTab === 'equipment') items = items.filter(i => i.type !== 'seed' && i.type !== 'treatment');
    else if (activeTab === 'treatment') items = items.filter(i => i.type === 'treatment');
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(i => i.name.toLowerCase().includes(q));
    }
    return items;
  }, [inventory, activeTab, searchQuery]);

  const equippedItems = filteredItems.filter(item => isEquipped(item.id));
  const nonEquippedItems = filteredItems.filter(item => !isEquipped(item.id));

  const getImageSrc = (item: any) => {
    return getEquipmentImage(item.id);
  };

  const getFallbackEmoji = (item: any) => {
    if (item.type === 'seed') return '🌱';
    if (item.type === 'treatment') return '💊';
    return '🔧';
  };

  const renderItemCard = (item: any, isEquippedItem: boolean) => {
    const imageSrc = getImageSrc(item);
    const fallback = getFallbackEmoji(item);
    const canEquip = getEquipSlot(item.id) !== null;
    const requiredLevel = getRequiredLevel(item.id);
    const isLocked = playerLevel < requiredLevel;
    const canSell = !isOwnStrain(item.id) && !isUnnamed(item.id) && !isRareItem(item.id) && (!isEquippedItem || getSpareQuantity(item.id) > 0);
    const canSellAll = canSell && (getSellOffer(item.id)?.sparePacks ?? 0) > 1;

    return (
      <motion.div
        key={item.id}
        layout
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.2 }}
        whileHover={{ y: -2, boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}
        className={isLocked ? 'opacity-60' : ''}
      >
        <Card className="flex flex-col items-center p-3 h-full">
          <div className="tile relative w-full h-20">
            {item.type === 'seed' ? <SeedPacket strainId={item.id} className="w-16 h-16" /> : imageSrc ? (
              <ImageWithFallback
                src={imageSrc}
                fallback={<span className="text-3xl">{fallback}</span>}
                className="w-16 h-16 object-contain"
                alt={item.name}
              />
            ) : (
              <span className="text-3xl">{fallback}</span>
            )}
            {isEquippedItem && (
              <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-success text-white text-xs flex items-center justify-center">
                ✓
              </span>
            )}
            {isLocked && (
              <span className="absolute top-1 left-1 text-xs text-red-500" title={`Доступно с ${requiredLevel} уровня`}>
                <Icon name="status.lock" size="sm" />
              </span>
            )}
          </div>
          <p className="font-bold text-xs text-center mt-2 text-surface-800 dark:text-surface-100 line-clamp-3">
            {item.name}
          </p>
          <p className="text-xs text-surface-500 dark:text-surface-400">
            {item.type === 'fertilizer' || item.type === 'phAdjuster' ? `${Math.round(item.quantity)} мл` : `x${item.quantity}`}
          </p>
          {countParked(parkedGarden, item.id) > 0 && <p className="max-w-full truncate text-xs text-primary-700 dark:text-primary-300">{parkedName}: {countParked(parkedGarden, item.id)}</p>}
          <div className="flex flex-wrap gap-1 mt-auto pt-2 w-full">
            {canEquip && (
              <motion.div whileTap={{ scale: 0.9 }} className="flex-1">
                <Button
                  size="sm"
                  variant={isEquippedItem || isLocked ? 'outline' : 'primary'}
                  className="w-full !px-1"
                  onClick={() => handleEquipToggle(item)}
                  disabled={isLocked}
                >
                  {isEquippedItem ? 'Снять' : (isLocked ? <Icon name="status.lock" size="sm" /> : 'Экип.')}
                </Button>
              </motion.div>
            )}
            {HELPERS.some((h) => h.itemId === item.id) && (
              <Button size="sm" variant="primary" className="w-full !px-1" disabled={isLocked} onClick={() => handleRelease(item)}>Выпустить</Button>
            )}
            {isOwnStrain(item.id) ? (
              <Link to="/seeds" className="flex-1 py-1 text-center text-xs underline text-surface-600 dark:text-surface-300">Карточка</Link>
            ) : canSell && (
              <motion.div whileTap={{ scale: 0.9 }} className="flex-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full !px-1"
                  onClick={() => handleSell(item)}
                >
                  Продать
                </Button>
              </motion.div>
            )}
            {canSellAll && <Button size="sm" variant="outline" className="w-full !px-1" onClick={() => handleSellAll(item)}>Продать всё</Button>}
          </div>
        </Card>
      </motion.div>
    );
  };

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'all', label: 'Все', icon: 'ui.inventory' },
    { key: 'seeds', label: 'Семена', icon: 'plant.seed' },
    { key: 'equipment', label: 'Оборудование', icon: 'equipment.pot' },
    { key: 'treatment', label: 'Лечение', icon: 'action.treat' },
  ];

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center mb-4"
        >
          <h1 className="page-title">
            <Icon name="ui.inventory" size="lg" className="mr-2" /> Инвентарь
          </h1>
          <span className="text-sm text-surface-500">
            {inventory.length} предметов
          </span>
        </motion.div>

        <div className="mb-4"><WorkshopLink always /><SeedBankLink /><SoilLink className="mt-3" /></div>

        {inventory.length === 0 ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-surface-500 text-center mt-12"
          >
            Инвентарь пуст. Купи что-нибудь в магазине!
          </motion.p>
        ) : (
          <>
            <div className="mb-4">
              <input
                type="text"
                placeholder="Поиск..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-surface-800 dark:text-surface-100 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-400"
              />
            </div>

            <div className="chip-row mb-4">
              {tabs.map((tab) => (
                <motion.button
                  key={tab.key}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveTab(tab.key)}
                  className={`chip ${
                    activeTab === tab.key
                      ? 'chip-active'
                      : ''
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <Icon name={tab.icon as any} size="sm" />
                    {tab.label}
                  </span>
                </motion.button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {filteredItems.length === 0 ? (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-surface-500 text-center mt-8"
                >
                  Нет предметов в этой категории
                </motion.p>
              ) : (
                <motion.div
                  key={activeTab + searchQuery}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {equippedItems.length > 0 && (
                    <div className="mb-4">
                      <h2 className="text-sm font-semibold text-surface-600 dark:text-surface-300 mb-2 flex items-center gap-2">
                        <span>Экипированное</span>
                        <span className="text-xs text-surface-400">({equippedItems.length})</span>
                      </h2>
                      <div className="grid grid-cols-3 gap-2">
                        {equippedItems.map((item) => renderItemCard(item, true))}
                      </div>
                    </div>
                  )}

                  {nonEquippedItems.length > 0 && (
                    <div>
                      <h2 className="text-sm font-semibold text-surface-600 dark:text-surface-300 mb-2 flex items-center gap-2">
                        <span>В наличии</span>
                        <span className="text-xs text-surface-400">({nonEquippedItems.length})</span>
                      </h2>
                      <div className="grid grid-cols-3 gap-2">
                        {nonEquippedItems.map((item) => renderItemCard(item, false))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {equippedItems.length > 0 && (
              <div className="mt-6">
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="danger"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      if (window.confirm('Сбросить всю экипировку?')) {
                        const types = [
                          'pot', 'light', 'substrate', 'box', 'exhaust', 'fan',
                          'auto-water', 'auto-fertilizer', 'cooler', 'heater', 'co2', 'timer',
                          'sensor-co2', 'sensor-temp', 'sensor-humidity', 'sensor-substrate',
                          'climate', 'humidifier', 'variable-exhaust',
                          'ph-meter', 'tds-meter',
                          'auto-ph-meter', 'auto-tds-meter', // добавлено
                        ];
                        types.forEach(t => unequipItem(t));
                        success('Вся экипировка сброшена');
                      }
                    }}
                  >
                    Сбросить всё
                  </Button>
                </motion.div>
              </div>
            )}
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};