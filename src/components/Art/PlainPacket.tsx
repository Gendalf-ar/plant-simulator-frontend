/** Бумажный пакетик без подписи */
export const PlainPacket = ({ className }: { className?: string }) => (
  <svg viewBox="-26.8 -49.9 54.3 56.8" className={className} aria-hidden="true">
    <ellipse cx={0} cy={4} rx={20} ry={2.6} fill="#000" opacity={0.15} />
    <path d="M -18 -44 L 17 -46 L 19.5 2 L -17 4 Z" fill="#d9b98a" stroke="#8a6537" strokeWidth={1.2} strokeLinejoin="round" />
    <path d="M -18 -44 L 17 -46 L 17.6 -36 L -17.8 -34 Z" fill="#c29a63" stroke="#8a6537" strokeWidth={1} strokeLinejoin="round" />
    <path d="M -14 -6 L 15 -7.5" stroke="#a87f49" strokeWidth={1.2} strokeDasharray="2.5 2" />
    <g stroke="#a98a5e" strokeWidth={1} opacity={0.6} strokeLinecap="round"><path d="M -11 -29 L -3 -29.5 M 2 -30 L 11 -30.5" /></g>
    <text x={0.8} y={-9.5} textAnchor="middle" fontSize={22} fontWeight={800} fill="#6b4a22">?</text>
  </svg>
);
