import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { openFeedbackGroup } from '../api/feedback';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { useNotification } from '../hooks/useNotification';
import { createReport, describeGame, getLastSection, SECTION_NAMES } from '../services/bugReport';

/** Собирает сообщение об ошибке. Отправляет его игрок сам: в группу отзывов */
export const Report = () => {
  const [section, setSection] = useState(getLastSection);
  const [text, setText] = useState('');
  const [details] = useState(describeGame);
  const [report, setReport] = useState<string | null>(null);
  const reportRef = useRef<HTMLTextAreaElement>(null);
  const { success, error } = useNotification();

  const copy = async (message: string) => {
    try {
      await navigator.clipboard.writeText(message);
      success('Сообщение скопировано');
    } catch {
      reportRef.current?.select();
      error('Не получилось скопировать. Выделите текст и скопируйте его сами');
    }
  };
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const message = createReport(section, text);
    setReport(message);
    void copy(message);
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <div className="flex items-center gap-3">
          <Link to="/profile" aria-label="Назад в профиль" className="tile h-10 w-10"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title">Сообщить об ошибке</h1>
        </div>
        {report === null ? (
          <Card>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm font-medium text-surface-700 dark:text-surface-200">
              <label className="block">
                Где это случилось
                <select className="field" value={section} onChange={(e) => setSection(e.target.value)}>
                  {SECTION_NAMES.map((name) => <option key={name}>{name}</option>)}
                </select>
              </label>
              <label className="block">
                Что произошло
                <textarea className="field" rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Например: нажал «Полить», а вода не прибавилась" />
              </label>
              <details>
                <summary className="cursor-pointer">Что добавит игра</summary>
                <p className="mt-2 whitespace-pre-wrap break-words text-xs font-normal text-surface-600 dark:text-surface-300">{details}</p>
              </details>
              <Button type="submit" className="w-full" disabled={!text.trim()}>Подготовить сообщение</Button>
            </form>
          </Card>
        ) : (
          <Card className="space-y-3">
            <p className="text-sm text-surface-700 dark:text-surface-200">Откройте группу отзывов и вставьте туда сообщение. Если есть снимок экрана, приложите его: так ошибку найти проще.</p>
            <textarea ref={reportRef} aria-label="Готовое сообщение" className="field text-xs" rows={12} readOnly value={report} />
            <Button className="w-full" onClick={openFeedbackGroup}>Открыть группу</Button>
            <div className="grid grid-cols-2 gap-2">
              <Button size="sm" variant="outline" onClick={() => void copy(report)}>Скопировать ещё раз</Button>
              <Button size="sm" variant="outline" onClick={() => setReport(null)}>Изменить</Button>
            </div>
          </Card>
        )}
      </div>
      <TabBar />
    </div>
  );
};
