import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Beaker } from '../components/Games/Beaker';
import { PhGame } from '../components/Games/PhGame';
import { PollenGame } from '../components/Games/PollenGame';
import { PruneGame } from '../components/Games/PruneGame';
import { SortGame } from '../components/Games/SortGame';
import { Stars } from '../components/Games/Stars';
import type { GameResult } from '../components/Games/types';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { DAILY_TRIES, GAMES, getGameReward } from '../data/games';
import type { GameId } from '../data/games';
import { useNotification } from '../hooks/useNotification';
import { useGameStore } from '../store/gameStore';
import { formatCoins } from '../utils/formatCoins';
import { PH_STAR_SECONDS } from '../utils/phGame';
import { POLLEN_STAR_SECONDS } from '../utils/pollenGame';
import { PRUNE_STAR_SECONDS } from '../utils/pruneGame';
import { SORT_STAR_SECONDS } from '../utils/sortGame';

type Screen = { kind: 'list' } | { kind: 'play'; id: GameId } | { kind: 'result'; id: GameId; result: GameResult; isRecord: boolean };

const SCENES = { ph: PhGame, sort: SortGame, pollen: PollenGame, prune: PruneGame };
const THREE_STARS = { ph: PH_STAR_SECONDS[0], sort: SORT_STAR_SECONDS[0], pollen: POLLEN_STAR_SECONDS[0], prune: PRUNE_STAR_SECONDS[0] };
const COVERS = { sort: '/images/seeds/seed-tomato.webp', pollen: '/images/games/bumblebee.webp', prune: '/images/games/shoot.webp' };
const SAMPLE_JAR = { liters: 5, ph: 6, shown: 6, min: 5.8, max: 6.2 };
const formatSeconds = (seconds: number) => `${seconds.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} с`;

const Reward = ({ coins, exp }: { coins: number; exp: number }) => (
  <span className="inline-flex items-center gap-1 font-bold tabular-nums">
    <Icon name="common.coins" size="sm" /> {formatCoins(coins)} <Icon name="status.quality" size="sm" className="ml-1" /> {exp}
  </span>
);

/** Короткие игры, пока растения растут */
export const Games = () => {
  const [screen, setScreen] = useState<Screen>({ kind: 'list' });
  const { games, recordGame, claimGame, profile } = useGameStore();
  const tries = useGameStore((s) => s.getGameTries());
  const { success } = useNotification();

  const id = screen.kind === 'list' ? null : screen.id;
  const finish = useCallback((result: GameResult) => {
    if (id) setScreen({ kind: 'result', id, result, isRecord: result.isComplete && recordGame(id, result.seconds) });
  }, [id, recordGame]);
  const goToList = () => setScreen({ kind: 'list' });

  if (screen.kind === 'play') {
    const Scene = SCENES[screen.id];
    return <Scene title={GAMES.find((g) => g.id === screen.id)!.name} onQuit={goToList} onFinish={finish} />;
  }

  const claim = (gameId: GameId, stars: number) => {
    const gift = claimGame(gameId, stars);
    if (gift) success(`+${formatCoins(gift.coins)} монет${gift.extra ? ` и ${gift.extra}` : ''}`);
    goToList();
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6 text-surface-800 dark:text-surface-100">
        <div className="flex items-center gap-3 mb-3">
          <Link to="/rewards" aria-label="Назад к наградам" className="tile w-10 h-10"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title flex-1">Мини-игры</h1>
        </div>

        {screen.kind === 'result' ? (
          <Card className="text-center">
            <h2 className="font-bold">{GAMES.find((g) => g.id === screen.id)!.name}</h2>
            <div className="mt-3"><Stars count={screen.result.stars} /></div>
            <p className="mt-3 text-sm">
              {screen.result.stars === 0 ? 'Время вышло. Со второго раза обычно получается.'
                : screen.result.isComplete ? `Время: ${formatSeconds(screen.result.seconds)}${screen.isRecord ? ' – ваш рекорд!' : ''}`
                : 'Время вышло, но часть вы успели.'}
            </p>
            {screen.result.stars < 3 && <p className="text-xs text-surface-600 dark:text-surface-300">Три звезды дают за {THREE_STARS[screen.id]} с или быстрее</p>}
            <div className="mt-4 flex flex-col gap-2">
              {screen.result.stars > 0 && tries > 0 && (
                <>
                  <Button variant="reward" size="lg" onClick={() => claim(screen.id, screen.result.stars)}>
                    <span className="flex items-center justify-center gap-2">Забрать <Reward {...getGameReward(profile.level, screen.result.stars)} /></span>
                  </Button>
                  <p className="mb-1 text-xs text-surface-600 dark:text-surface-300">Наград на сегодня: {tries}. Если сыграть ещё раз, эта не потратится.</p>
                </>
              )}
              <Button variant="primary" onClick={() => setScreen({ kind: 'play', id: screen.id })}>Сыграть ещё раз</Button>
              <Button variant="outline" onClick={goToList}>К играм</Button>
            </div>
          </Card>
        ) : (
          <>
            <p className="mb-4 text-sm">
              {tries > 0 ? `Наград на сегодня: ${tries} из ${DAILY_TRIES}. Играть можно сколько угодно. Награду забирают сразу после партии.`
                : 'Сегодняшние награды получены. Можно играть просто так, новые появятся завтра.'}
            </p>
            <ul className="space-y-3">
              {GAMES.map((game) => {
                const best = games.best[game.id];
                return (
                  <li key={game.id}>
                    <Card>
                      <div className="flex items-center gap-3">
                        <span className="tile h-20 w-20 overflow-hidden">
                          {game.id === 'ph' ? <Beaker jar={SAMPLE_JAR} pour={0} /> : <img src={COVERS[game.id]} alt="" className="h-16 w-16 object-contain" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-bold">{game.name}</h2>
                          <p className="text-sm">{game.about}</p>
                          {best !== undefined && <p className="mt-1 text-xs tabular-nums text-surface-500 dark:text-surface-300">Лучшее время: {formatSeconds(best)}</p>}
                        </div>
                      </div>
                      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{game.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
                      <p className="mt-3 text-sm">За три звезды: <Reward {...getGameReward(profile.level, 3)} /> {game.bonus}</p>
                      <Button className="mt-3 w-full" onClick={() => setScreen({ kind: 'play', id: game.id })}>Играть</Button>
                    </Card>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};
