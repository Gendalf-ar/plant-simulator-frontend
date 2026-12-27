import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { NewsList } from '../components/UI/NewsList';
import { FeedbackCard } from '../components/UI/FeedbackCard';
import { GOALS } from '../data/goals';
import { HELP_TOPICS } from '../data/help';
import { useGameStore } from '../store/gameStore';

/** Как играть: ближайшая цель, ответы по темам и повтор обучения */
export const Help = () => {
  const game = useGameStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const topic = params.get('topic');
  const done = GOALS.map((goal) => goal.isDone(game));
  const next = GOALS[done.indexOf(false)];

  // Из подсказки игрок попадает сразу к своей теме
  useEffect(() => {
    if (topic) document.getElementById(topic)?.scrollIntoView({ block: 'center' });
  }, [topic]);

  const handleRestart = () => {
    game.restartTutorial();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto space-y-3 px-4 py-6 text-surface-800 dark:text-surface-100">
        <div className="flex items-center gap-3">
          <Link to="/" aria-label="Назад в сад" className="tile w-10 h-10"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title">Как играть</h1>
        </div>

        <Card>
          <h2 className="font-semibold">Путь садовода: {done.filter(Boolean).length} из {GOALS.length}</h2>
          {next ? (
            <>
              <p className="mt-2 text-sm font-bold">{next.title}</p>
              <p className="text-sm text-surface-600 dark:text-surface-300">{next.text}</p>
              <Link to={next.to} className="btn mt-3 rounded-xl px-4 py-2 text-xs">Перейти</Link>
            </>
          ) : <p className="mt-2 text-sm text-surface-600 dark:text-surface-300">Вы попробовали всё главное в игре.</p>}
          <details className="mt-3">
            <summary className="cursor-pointer py-1 text-sm text-surface-600 dark:text-surface-300">Все шаги</summary>
            <ul className="mt-1 space-y-1">
              {GOALS.map((goal, i) => (
                <li key={goal.title}>
                  <Link to={goal.to} className="flex min-h-10 items-center gap-2 text-sm">
                    <span role="img" aria-label={done[i] ? 'Сделано' : 'Ещё не сделано'} className={`h-4 w-4 shrink-0 rounded-full border-2 ${done[i] ? 'border-green-500 bg-green-500' : 'border-surface-400'}`} />
                    {goal.title}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </Card>

        {HELP_TOPICS.map(({ id, title, icon, text, link }) => (
          <details
            key={id}
            open={id === topic}
            id={id}
            className="rounded-xl bg-white p-3 shadow-card dark:bg-surface-800"
          >
            <summary className="flex cursor-pointer list-none items-center gap-3 font-bold [&::-webkit-details-marker]:hidden">
              <span className="tile h-11 w-11 shrink-0"><Icon name={icon} size="lg" /></span>
              <span className="flex-1">{title}</span>
              <span aria-hidden="true" className="text-surface-400">›</span>
            </summary>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-surface-700 dark:text-surface-200">
              {text.map((line) => <li key={line}>{line}</li>)}
            </ul>
            {link && <Link to={link.to} className="btn btn-secondary mt-3 rounded-xl px-4 py-2 text-xs">{link.label}</Link>}
          </details>
        ))}

        <Card>
          <h2 className="font-semibold">Что нового</h2>
          <NewsList />
        </Card>

        <FeedbackCard />

        <Card>
          <h2 className="font-semibold">Повторить обучение</h2>
          <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Игра снова покажет первые шаги и подсказки в разделах. Сад, монеты и уровень останутся.</p>
          <Button size="sm" variant="secondary" className="mt-3" onClick={handleRestart}>Начать обучение</Button>
        </Card>
      </div>
      <TabBar />
    </div>
  );
};
