const LEAVES = Array.from({ length: 16 }, (_, i) => i * 22.5);
const GEMS = [0, 90, 180, 270];
const FIRS = Array.from({ length: 20 }, (_, i) => i * 18);
const TOYS = ['#e5493a', '#f4bf3a', '#4aa3df', '#e5493a', '#f4bf3a', '#4aa3df'];
const SPRIGS = Array.from({ length: 8 }, (_, i) => i * 45);

/** Рамка вокруг портрета. Середина в 0,0, край портрета на 44 */
const Frame = ({ id }: { id: string }) => (
  <svg viewBox="-60 -60 120 120" className="absolute -inset-[18%] h-[136%] w-[136%]" aria-hidden="true">
    {id === 'frame-leaves' && (
      <g stroke="#2f6a2a" strokeWidth={1.2}>
        <circle r={47} fill="none" stroke="#7a5636" strokeWidth={3.4} />
        {LEAVES.map((angle, i) => (
          <g key={angle} transform={`rotate(${angle}) translate(0 -48) rotate(${i % 2 ? -30 : -150})`}><path d="M 0 0 Q 7 -9 15 0 Q 7 6 0 0 Z" fill={i % 2 ? '#7cc05a' : '#4f9a3c'} /><path d="M 1 0 H 11" strokeWidth={0.8} /></g>
        ))}
      </g>
    )}
    {id === 'frame-gold' && (
      <g>
        <circle r={48} fill="none" stroke="#8a5a10" strokeWidth={10} /><circle r={48} fill="none" stroke="#f3bf3a" strokeWidth={7.6} /><circle r={50} fill="none" stroke="#fff0b0" strokeWidth={1.6} />
        <circle r={48} fill="none" stroke="#b97a1f" strokeWidth={1.6} strokeDasharray="2 5.5" />
        {GEMS.map((angle) => <g key={angle} transform={`rotate(${angle}) translate(0 -49)`}><path d="M 0 -8 L 7 0 L 0 8 L -7 0 Z" fill="#2fa886" stroke="#8a5a10" strokeWidth={1.8} /><path d="M 0 -5 L 4 0 H -4 Z" fill="#b8f3df" /></g>)}
      </g>
    )}
    {id === 'frame-newyear' && (
      <g strokeWidth={1.1} strokeLinejoin="round">
        <circle r={47} fill="none" stroke="#2c7040" strokeWidth={6} />
        {FIRS.map((angle, i) => <path key={angle} transform={`rotate(${angle}) translate(0 -47) rotate(${i % 2 ? -62 : -118})`} d="M 0 0 L 4 -4 L 4 -1.6 L 9 -4 L 9 -1.4 L 15 0 L 9 1.4 L 9 4 L 4 1.6 L 4 4 Z" fill={i % 2 ? '#3f9152' : '#2f7a42'} stroke="#1f5230" />)}
        {TOYS.map((color, i) => <g key={i} transform={`rotate(${i * 60 + 30}) translate(0 -47)`}><circle r={5.4} fill={color} stroke="#5a2a1c" /><circle cx={-1.8} cy={-1.8} r={1.5} fill="#fff" opacity={0.8} /></g>)}
        <g transform="translate(0 -49)" fill="#d9412f" stroke="#7d2a22"><path d="M 0 0 Q -14 -11 -13 0 Q -14 9 0 0 Z M 0 0 Q 14 -11 13 0 Q 14 9 0 0 Z M -1 1 L -7 12 L -2 10 L 1 2 Z M 1 1 L 7 12 L 2 10 L -1 2 Z" /><circle r={3.4} /></g>
      </g>
    )}
    {id === 'frame-berries' && (
      <g strokeWidth={1.1}>
        <circle r={47} fill="none" stroke="#4f7a35" strokeWidth={3.4} />
        {SPRIGS.map((angle, i) => (
          <g key={angle} transform={`rotate(${angle}) translate(0 -48)`}>
            <path d="M 5 2 Q 12 -6 18 3 Q 11 7 5 2 Z" fill="#6fb04c" stroke="#2f6a2a" />
            <g fill={i % 2 ? '#5b6fd0' : '#e0402f'} stroke={i % 2 ? '#2c3a80' : '#7d2a22'}><circle cx={-6} cy={1} r={5} /><circle cx={3} cy={2.6} r={5} /><circle cx={-1} cy={-5} r={5} /></g>
            <g fill="#fff" opacity={0.75}><circle cx={-7.6} cy={-0.6} r={1.2} /><circle cx={1.4} cy={1} r={1.2} /><circle cx={-2.6} cy={-6.6} r={1.2} /></g>
          </g>
        ))}
      </g>
    )}
  </svg>
);

/** Портрет: первая буква имени и рамка из лавки редкостей */
export const Avatar = ({ name, frame, className = 'w-24 h-24 text-4xl' }: { name: string; frame?: string | null; className?: string }) => (
  <span className={`relative flex shrink-0 items-center justify-center rounded-full bg-primary-100 font-bold text-primary-700 dark:bg-primary-900 dark:text-primary-300 ${frame ? '' : 'border-4 border-primary-300 shadow-card dark:border-primary-600'} ${className}`} aria-hidden="true">
    {[...name][0]?.toUpperCase() ?? '?'}
    {frame && <Frame id={frame} />}
  </span>
);
