interface SubstrateProps {
  type?: 'soil' | 'coconut' | 'hydro';
  className?: string;
}

const substrateColors = {
  soil: 'bg-gradient-to-b from-amber-900 to-amber-950',
  coconut: 'bg-gradient-to-b from-amber-700 to-amber-800',
  hydro: 'bg-gradient-to-b from-blue-300/30 to-blue-400/20 backdrop-blur-sm',
};

const substrateTextures = {
  soil: 'bg-[radial-gradient(ellipse_at_center,_#5c3d2e_1px,_transparent_1px)] bg-[length:10px_10px]',
  coconut: 'bg-[radial-gradient(ellipse_at_center,_#8b6b4a_1px,_transparent_1px)] bg-[length:8px_8px]',
  hydro: 'bg-[radial-gradient(circle_at_center,_rgba(100,200,255,0.2)_1px,_transparent_1px)] bg-[length:6px_6px]',
};

export const Substrate = ({ type = 'soil', className = '' }: SubstrateProps) => {
  return (
    <div
      className={`absolute inset-0 rounded-b-lg rounded-t-sm ${substrateColors[type]} ${substrateTextures[type]} ${className}`}
    />
  );
};