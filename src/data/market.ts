import type { MarketProblem, OpenMarket } from '../api/marketApi';
import { EQUIPMENT_SHOP } from '../config/equipment';
import type { TradeResult } from '../store/marketStore';

const GEAR = new Map(Object.values(EQUIPMENT_SHOP).flat().map((item) => [item.id, item as { id: string; name: string }]));

/** Вещь с прилавка. undefined – игра старше сервера и такой ещё не знает */
export const findGear = (id: string) => GEAR.get(id);

/** Чего не хватает, чтобы торговать */
export const describeProblem = (problem: MarketProblem, { level, days, harvests }: OpenMarket['rules']): string => ({
  level: `Торговать можно с ${level} уровня. Посмотреть прилавок можно уже сейчас.`,
  harvests: `Торговать можно после ${harvests} урожаев. Посмотреть прилавок можно уже сейчас.`,
  days: `Торговать можно через ${days} дней после начала игры. Посмотреть прилавок можно уже сейчас.`,
  blocked: 'Торговля для вас пока закрыта: сервер не смог понять, откуда взялись монеты или вещи. Если это ошибка, напишите в группу отзывов.',
  dev: 'В пробном саду торговля закрыта. Вернуться в обычный можно в профиле.',
  no_save: 'Сначала сохраните сад на сервере: поиграйте минуту и вернитесь.',
})[problem];

/** Что сказать игроку, если сделка не состоялась */
export const TRADE_ERRORS: Record<Exclude<TradeResult, 'ok'>, string> = {
  offline: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз',
  closed: 'Торговля сейчас закрыта',
  bad_request: 'Эту вещь продать нельзя',
  limit: 'На сегодня достаточно. Попробуйте позже',
  no_item: 'Такой вещи у вас уже нет',
  in_use: 'Вещь стоит в саду. Сначала снимите её',
  recent: 'Вещь куплена на барахолке недавно, перепродать её пока нельзя',
  gone: 'Этот лот уже забрали',
  level: 'Вещь ещё не открыта на вашем уровне',
  no_money: 'Не хватает монет',
};
