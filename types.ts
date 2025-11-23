export enum PositionType {
  BUY = 'BUY',
  SELL = 'SELL',
}

export interface Position {
  id: number;
  type: PositionType;
  entryPrice: number;
  lots: number;
  openTime: number;
  profit: number; // calculated dynamically
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  rsi: number;
  atr: number;
}

export interface EngineState {
  balance: number;
  equity: number;
  positions: Position[];
  threshold: number;
  gridStep: number;
  momentumScore: number;
  learningScore: number; // "Memory" score
  logs: string[];
}

export interface EngineSettings {
  baseLot: number;
  lotMulti: number;
  maxLayers: number;
  gridStepBase: number;
  baseThreshold: number;
  useMomentum: boolean;
  autoOptimize: boolean;
  basketTP: number;
}