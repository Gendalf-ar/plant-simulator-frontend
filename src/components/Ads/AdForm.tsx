import { useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { getAdImage } from '../../api/adsApi';
import type { AdInput, ManagedAd } from '../../api/adsApi';
import { openLink } from '../../api/http';
import { useNotification } from '../../hooks/useNotification';
import { Button } from '../UI/Button';
import { Card } from '../UI/Card';
import { Select } from '../UI/Select';
import type { SelectOption } from '../UI/Select';
import { AdCard } from './AdCard';

const POSITIONS: SelectOption<AdInput['position']>[] = [{ value: 'bottom', label: 'Снизу экрана' }, { value: 'top', label: 'Сверху экрана' }];

const IMAGE_SIZE = 256;

/** Вырезает из картинки квадрат и уменьшает его, чтобы реклама не тратила трафик игроков */
const prepareImage = async (file: File): Promise<string> => {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = IMAGE_SIZE;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, IMAGE_SIZE, IMAGE_SIZE);
  context.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, IMAGE_SIZE, IMAGE_SIZE);
  picture.close();
  return canvas.toDataURL('image/jpeg', 0.85);
};

const isSafeUrl = (text: string) => {
  try {
    return new URL(text).protocol === 'https:';
  } catch {
    return false;
  }
};

const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className="block text-sm font-medium text-surface-700 dark:text-surface-200">
    {label}
    {children}
    {hint && <span className="block text-xs font-normal text-surface-500 dark:text-surface-400 mt-1">{hint}</span>}
  </label>
);

interface AdFormProps {
  /** null – новое объявление */
  ad: ManagedAd | null;
  /** Возвращает false, если сохранить не вышло */
  onSave: (input: AdInput) => Promise<boolean>;
  onCancel: () => void;
}

export const AdForm = ({ ad, onSave, onCancel }: AdFormProps) => {
  const [form, setForm] = useState<AdInput>(() => ({
    title: ad?.title ?? '',
    text: ad?.text ?? '',
    button: ad?.button ?? 'Перейти',
    url: ad?.url ?? 'https://',
    position: ad?.position ?? 'bottom',
    legal: ad?.legal ?? '',
    active: ad?.active ?? true,
    until: ad?.until ?? null,
  }));
  const [saving, setSaving] = useState(false);
  const { error } = useNotification();
  const change = (values: Partial<AdInput>) => setForm((old) => ({ ...old, ...values }));
  const image = form.image === undefined ? ad && getAdImage(ad) : form.image;

  const handleImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      change({ image: await prepareImage(file) });
    } catch {
      error('Не получилось открыть картинку. Подойдёт JPG, PNG или WebP');
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.button.trim()) return error('Заполните заголовок и надпись на кнопке');
    if (!isSafeUrl(form.url.trim())) return error('Ссылка должна начинаться с https://');
    setSaving(true);
    if (!(await onSave({ ...form, url: form.url.trim() }))) setSaving(false);
  };

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-3">
        <h2 className="font-semibold text-surface-800 dark:text-surface-100">{ad ? 'Изменить объявление' : 'Новое объявление'}</h2>
        <Field label="Заголовок">
          <input className="field" maxLength={60} value={form.title} onChange={(e) => change({ title: e.target.value })} />
        </Field>
        <Field label="Текст">
          <textarea className="field" rows={3} maxLength={140} value={form.text} onChange={(e) => change({ text: e.target.value })} />
        </Field>
        <Field label="Ссылка" hint="На сайт или в Telegram, начинается с https://">
          <input className="field" type="url" inputMode="url" maxLength={500} value={form.url} onChange={(e) => change({ url: e.target.value })} />
        </Field>
        <Field label="Надпись на кнопке">
          <input className="field" maxLength={24} value={form.button} onChange={(e) => change({ button: e.target.value })} />
        </Field>
        <Field label="Картинка" hint="Лучше квадратная: лишнее по краям обрежется">
          <input className="field" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImage} />
        </Field>
        {image && <Button size="sm" variant="outline" onClick={() => change({ image: null })}>Убрать картинку</Button>}
        <Field label="Где показывать">
          <Select label="Где показывать" value={form.position} options={POSITIONS} onChange={(position) => change({ position })} />
        </Field>
        <Field label="Последний день показа" hint="Оставьте пустым, чтобы показывать без срока">
          <input className="field" type="date" value={form.until ?? ''} onChange={(e) => change({ until: e.target.value || null })} />
        </Field>
        <Field label="Рекламодатель" hint="Название и номер регистрации рекламы, если он нужен">
          <input className="field" maxLength={200} value={form.legal} onChange={(e) => change({ legal: e.target.value })} />
        </Field>
        <label className="flex items-center gap-2 py-1 text-sm font-medium text-surface-700 dark:text-surface-200">
          <input type="checkbox" className="w-5 h-5 accent-primary-600" checked={form.active} onChange={(e) => change({ active: e.target.checked })} />
          Показывать игрокам
        </label>

        <p className="text-sm font-medium text-surface-700 dark:text-surface-200">Так увидит игрок</p>
        <AdCard
          ad={{ ...form, title: form.title || 'Заголовок', button: form.button || 'Кнопка' }}
          image={image}
          onOpen={() => (isSafeUrl(form.url.trim()) ? openLink(form.url.trim()) : error('Ссылка должна начинаться с https://'))}
        />
        <div className="flex gap-2">
          <Button type="submit" className="flex-1" disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить'}</Button>
          <Button variant="outline" disabled={saving} onClick={onCancel}>Отмена</Button>
        </div>
      </form>
    </Card>
  );
};
