export interface GameResult {
  stars: number;
  seconds: number;
  /** Всё сделано до конца времени. Только такое время идёт в рекорд */
  isComplete: boolean;
}

export interface GameProps {
  title: string;
  onQuit: () => void;
  onFinish: (result: GameResult) => void;
}
