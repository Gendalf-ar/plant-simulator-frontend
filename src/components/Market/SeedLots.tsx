import type { MarketLot, OpenMarket } from '../../api/marketApi';
import { buildOwnStrain, formatGeneration, getStability } from '../../config/seeds/breeding';
import type { OwnStrain } from '../../config/seeds/breeding';
import { findStrain } from '../../config/seeds/registry';
import type { SeedStrain } from '../../config/seeds/types';
import { VARIETY_NAMES } from '../../data/seasons';
import { MAX_OWN_STRAINS } from '../../store/breeding';
import { useGameStore } from '../../store/gameStore';
import { formatCoins } from '../../utils/formatCoins';
import { formatGrowthTime } from '../../utils/harvestReward';
import { StrainPicture } from '../Art/StrainPicture';
import { StrainBadges, StrainTraits } from '../UI/StrainTraits';
import { BuyButtons, LotCard, MUTED, SellForm } from './LotCard';

const About = ({ own, strain }: { own: OwnStrain; strain: SeedStrain }) => (
  <p className={`first-letter:uppercase ${MUTED}`}>{VARIETY_NAMES[own.category]}, <b>{formatGeneration(own.generation)}</b>, стабильность {getStability(strain)}%</p>
);

interface SeedLotProps {
  lot: MarketLot;
  strain: OwnStrain;
  pack: number;
  canTrade: boolean;
  buysLeft: number;
  busy: boolean;
  onBuy: () => Promise<void>;
  onComplain: () => void;
}

/** Пакет семян сорта, который вывел другой игрок */
export const SeedLot = ({ lot, strain: own, pack, canTrade, buysLeft, busy, onBuy, onComplain }: SeedLotProps) => {
  const isBankFull = useGameStore((s) => s.ownStrains.length >= MAX_OWN_STRAINS && !s.ownStrains.some((o) => o.id === own.id));
  const strain = buildOwnStrain(own);
  return (
    <LotCard picture={<StrainPicture strain={strain} className="h-12 w-12" />} title={own.name}>
      <About own={own} strain={strain} />
      <StrainBadges strain={strain} />
      <details className="mt-1.5 text-sm">
        <summary className="cursor-pointer py-1 font-medium">Подробнее о сорте</summary>
        <div className="mt-1 space-y-2">
          <StrainTraits strain={strain} />
          <p className={MUTED}>Растёт {formatGrowthTime(strain)}{strain.isAutoflower !== undefined && (strain.isAutoflower ? ', цветёт сам' : ', для цветения нужен свет 12/12')}. Родители: {own.motherId === own.fatherId ? own.motherName : `${own.motherName} и ${own.fatherName}`}.</p>
          <button type="button" disabled={busy} className="py-1 text-xs font-medium text-red-700 underline dark:text-red-300" onClick={() => window.confirm('Пожаловаться на название? Этот сорт вы больше не увидите на прилавке.') && onComplain()}>Пожаловаться на название</button>
        </div>
      </details>
      <BuyButtons lot={lot} title={`семена «${own.name}»`} hint={`Семян: ${pack}`} obstacle={isBankFull ? 'В банке семян нет места' : null} canTrade={canTrade} buysLeft={buysLeft} busy={busy} onBuy={onBuy} />
    </LotCard>
  );
};

interface SellSeedsProps {
  rules: OpenMarket['rules'];
  busy: boolean;
  disabled: boolean;
  onSell: (own: OwnStrain, percent: number) => Promise<void>;
}

/** Сорта игрока, семян которых хватает на пакет */
export const SellSeeds = ({ rules, busy, disabled, onSell }: SellSeedsProps) => {
  const ownStrains = useGameStore((s) => s.ownStrains);
  const inventory = useGameStore((s) => s.inventory);
  const lots = ownStrains.filter((own) => !own.isBought).flatMap((own) => {
    const count = inventory.find((item) => item.id === own.id)?.quantity ?? 0;
    const strain = findStrain(own.id);
    return strain && count >= rules.pack ? [{ own, strain, count }] : [];
  }).reverse();
  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-surface-800 dark:text-surface-100">Семена своих сортов</h2>
      <p className="text-sm text-surface-700 dark:text-surface-200">В пакете {rules.pack} семени. Вместе с ними покупатель получит карточку сорта и сможет скрещивать его дальше. Ваши заметки он не увидит.</p>
      {lots.length > 0 ? (
        <ul className="space-y-3">
          {lots.map(({ own, strain, count }) => (
            <LotCard key={own.id} picture={<StrainPicture strain={strain} className="h-12 w-12" />} title={own.name}>
              <About own={own} strain={strain} />
              <p className={MUTED}>Семян: {count}. Игра оценивает пакет в {formatCoins(strain.price * rules.pack)}</p>
              <SellForm full={strain.price * rules.pack} min={rules.seedMinPercent} max={rules.seedMaxPercent} step={25} start={150} feePercent={rules.feePercent} busy={busy} disabled={disabled} onSell={(percent) => onSell(own, percent)} />
            </LotCard>
          ))}
        </ul>
      ) : <p className="rounded-xl bg-white p-4 text-sm text-surface-600 shadow-card dark:bg-surface-800 dark:text-surface-300">Здесь появятся выведенные вами сорта, когда у вас будет хотя бы {rules.pack} семени одного из них.</p>}
    </section>
  );
};
