import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BatchList } from '../components/Workshop/BatchList';
import { PressBench } from '../components/Workshop/PressBench';
import { RosinShelf } from '../components/Workshop/RosinShelf';
import { SeparatorBench } from '../components/Workshop/SeparatorBench';
import { ScentOrderCard } from '../components/Scent/ScentOrderCard';
import { TabBar } from '../components/UI';

const TABS = [
  { key: 'raw', label: 'Сырьё' },
  { key: 'hash', label: 'Хэш' },
  { key: 'press', label: 'Пресс' },
  { key: 'rosin', label: 'Розин' },
] as const;

/** Мастерская: сушка урожая, сифт и бабл хэш, пресс и готовый розин */
export const Workshop = () => {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.key === params.get('tab'))?.key ?? 'raw';
  const setTab = (key: string) => setParams({ tab: key }, { replace: true });
  const [batchId, setBatchId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        <h1 className="page-title mb-4">Мастерская</h1>
        <div className="chip-row mb-4">
          {TABS.map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={tab === key} className={`chip ${tab === key ? 'chip-active' : ''}`} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>
        {(tab === 'raw' || tab === 'rosin') && <ScentOrderCard />}
        {tab === 'raw' && <BatchList onPress={(id) => { setBatchId(id); setTab('press'); }} onSeparate={(id) => { setBatchId(id); setTab('hash'); }} />}
        {tab === 'hash' && <SeparatorBench batchId={batchId} onBatch={setBatchId} onPress={(id) => { setBatchId(id); setTab('press'); }} />}
        {tab === 'press' && <PressBench batchId={batchId} onBatch={setBatchId} />}
        {tab === 'rosin' && <RosinShelf />}
      </div>
      <TabBar />
    </div>
  );
};
