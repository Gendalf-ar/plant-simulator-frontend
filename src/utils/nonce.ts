/** Номер запроса. По нему сервер узнаёт повтор, если ответ потерялся */
export const createNonce = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
