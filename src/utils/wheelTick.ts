let audio: AudioContext | null = null;

/** Звук разрешён только после нажатия, поэтому вызывать из обработчика кнопки */
export const prepareTicks = () => {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    audio = null;
  }
};

/** Тихий щелчок стрелки о колышек и лёгкая вибрация телефона */
export const playTick = () => {
  (window as unknown as { Telegram?: { WebApp?: { HapticFeedback?: { selectionChanged?: () => void } } } }).Telegram?.WebApp?.HapticFeedback?.selectionChanged?.();
  if (audio?.state !== 'running') return;
  const at = audio.currentTime;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(1500, at);
  tone.frequency.exponentialRampToValueAtTime(500, at + 0.03);
  volume.gain.setValueAtTime(0.06, at);
  volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
  tone.connect(volume).connect(audio.destination);
  tone.start(at);
  tone.stop(at + 0.05);
};
