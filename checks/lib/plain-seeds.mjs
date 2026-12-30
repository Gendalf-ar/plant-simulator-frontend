// Характер семени случайный, и сравнивать два растения в проверках было бы нельзя.
// Поэтому бросок для характера здесь всегда средний, а остальные случайности настоящие
const random = Math.random;
Math.random = () => {
  const limit = Error.stackTraceLimit;
  Error.stackTraceLimit = 12;
  const { stack } = new Error();
  Error.stackTraceLimit = limit;
  return stack.includes('rollNature') ? 0.5 : random();
};
