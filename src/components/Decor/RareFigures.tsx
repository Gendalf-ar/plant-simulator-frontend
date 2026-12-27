const FUR = '#e8803a';
const FUR_LINE = '#8a4218';
const CREAM = '#fff2df';

/** Фигурки из лавки редкостей. Рисуются так же, как остальные: 0,0 – середина основания */
export const RareFigure = ({ id }: { id: string }) => (
  <>
    {id === 'figure-fox' && (
      <g stroke={FUR_LINE} strokeWidth={1.2}>
        <ellipse cy={-3} rx={27} ry={4.6} fill="#7fb65a" stroke="#4b7f35" /><path d="M -22 -5 l -2 -5 M -18 -6 l 1 -5 M 23 -5 l 2 -5" stroke="#4b7f35" />
        <path d="M 14 -4 C 28 -8 27 -30 6 -31 C -12 -32 -22 -20 -18 -5 Q 0 0 14 -4 Z" fill={FUR} />
        <path d="M 2 -28 Q 14 -26 18 -16" fill="none" stroke="#ffb878" strokeWidth={2.4} opacity={0.8} />
        <path d="M 22 -13 C 27 0 8 1 -8 -1 C -12 -3 -11 -8 -6 -8 C 4 -8 14 -8 22 -13 Z" fill={FUR} /><path d="M -8 -1 C -12 -3 -11 -8 -6 -8 Q -2 -8 1 -8 Q -2 -4 1 -0.6 Q -4 -0.5 -8 -1 Z" fill={CREAM} />
        <path d="M -24 -21 L -25 -33 L -16 -27 Z M -9 -27 L -2 -34 L -1 -22 Z" fill={FUR} /><path d="M -22.6 -25 L -23 -30 L -19 -27 Z M -6.4 -27 L -3 -31 L -3 -25 Z" fill="#5a2c14" stroke="none" />
        <path d="M -26 -19 Q -24 -28 -13 -28 Q -1 -28 0 -18 Q -2 -9 -13 -5 Q -24 -9 -26 -19 Z" fill={FUR} />
        <path d="M -26 -18 Q -20 -19 -13 -12 Q -6 -19 0 -17 Q -2 -9 -13 -5 Q -24 -9 -26 -18 Z" fill={CREAM} stroke="none" />
        <path d="M -21 -17 q 2.4 2.4 4.8 0 M -9.6 -17 q 2.4 2.4 4.8 0" fill="none" stroke="#3a2013" strokeWidth={1.5} /><ellipse cx={-13} cy={-7.6} rx={2.2} ry={1.7} fill="#2c1512" stroke="none" />
        <g className="art-breeze" fill="#6f8fb8" stroke="none" fontFamily="system-ui, sans-serif" fontWeight={700}><text x={2} y={-36} fontSize={9}>z</text><text x={9} y={-43} fontSize={12}>z</text></g>
      </g>
    )}
    {id === 'figure-windmill' && (
      <g stroke="#6d4a2c" strokeWidth={1.2}>
        <path d="M -13 0 L -8 -36 H 8 L 13 0 Z" fill="#f4e6c8" /><path d="M 3 -36 H 8 L 13 0 H 5 Z" fill="#dcc79c" stroke="none" />
        <path d="M -11.4 -12 H 11.4 M -9.7 -24 H 9.7" stroke="#b99a68" strokeWidth={0.9} />
        <path d="M -4 0 V -8 Q 0 -13 4 -8 V 0 Z" fill="#8a5a34" /><rect x={-3} y={-22} width={6} height={6} rx={1} fill="#8fd0ea" /><path d="M 0 -22 v 6 M -3 -19 h 6" strokeWidth={0.8} />
        <path d="M -11 -35 Q -8 -49 0 -50 Q 8 -49 11 -35 Z" fill="#c9503c" stroke="#74281c" /><path d="M -7 -38 Q -5 -45 -1 -47" fill="none" stroke="#f2a08f" strokeWidth={1.8} />
        <g transform="translate(0 -40)">
          <g className="art-spin" style={{ animationDuration: '9s' }}>
            <circle r={24} fill="none" stroke="none" />
            {[0, 90, 180, 270].map((angle) => (
              <g key={angle} transform={`rotate(${angle + 20})`}><path d="M 0 0 V -24" strokeWidth={1.8} /><path d="M 0 -6 H 7 V -23 H 0 Z" fill="#fffaf0" strokeWidth={0.9} /><path d="M 0 -11.7 H 7 M 0 -17.3 H 7" strokeWidth={0.7} opacity={0.7} /></g>
            ))}
          </g>
          <circle r={2.8} fill="#f0b33c" />
        </g>
      </g>
    )}
  </>
);
