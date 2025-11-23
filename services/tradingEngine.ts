import { Candle, EngineSettings, EngineState, Position, PositionType } from '../types';

export class TradingEngine {
  private state: EngineState;
  private settings: EngineSettings;
  private positionCounter = 0;

  constructor(settings: EngineSettings) {
    this.settings = settings;
    this.state = {
      balance: 10000,
      equity: 10000,
      positions: [],
      threshold: settings.baseThreshold,
      gridStep: settings.gridStepBase,
      momentumScore: 50,
      learningScore: 0,
      logs: ['System Initialized. Waiting for data...'],
    };
  }

  public updateSettings(newSettings: Partial<EngineSettings>) {
    this.settings = { ...this.settings, ...newSettings };
  }

  public getSettings() {
    return this.settings;
  }

  public getState() {
    return this.state;
  }

  // --- Core Logic ---

  public onTick(candle: Candle) {
    const { close, high, low, rsi, atr } = candle;
    
    // 1. Update Equity & Profits
    let floatingPL = 0;
    this.state.positions = this.state.positions.map(pos => {
      const diff = pos.type === PositionType.BUY ? close - pos.entryPrice : pos.entryPrice - close;
      const profit = diff * pos.lots * 10; // Simplified point value
      floatingPL += profit;
      return { ...pos, profit };
    });
    this.state.equity = this.state.balance + floatingPL;

    // 2. Check Basket Profit (Take Profit)
    if (floatingPL >= this.settings.basketTP && this.state.positions.length > 0) {
      this.closeAllPositions(candle, "Basket TP Reached");
      // AUTO ENFORCEMENT LEARNING: Positive Reinforcement
      if (this.settings.autoOptimize) {
         this.state.learningScore += 1;
         // If we are winning, we can be slightly more aggressive (lower threshold)
         if (this.state.threshold > 55) this.state.threshold -= 0.5;
         this.log(`Sim: Learning Score Up. Threshold optimized to ${this.state.threshold.toFixed(1)}`);
      }
    }

    // 3. Auto-Optimizer (Grid Step based on ATR)
    if (this.settings.autoOptimize && atr > 0) {
       // Similar to MQL5 logic: Step is dynamic based on volatility
       const dynamicStep = Math.max(this.settings.gridStepBase, atr * 0.8); 
       this.state.gridStep = dynamicStep;
    }

    // 4. Grid Management (Add Layers)
    this.manageGrid(close);

    // 5. Entry Logic (Filtered by Momentum)
    if (this.state.positions.length === 0) {
      this.checkEntry(candle);
    }
  }

  private checkEntry(candle: Candle) {
    // Simulate Pattern Recognition (Randomized for visualizer as we don't have full history access in this scope)
    // In a real app, this would use the `MemoryScores` array logic from the MQL5 code.
    // We simulate a "Prediction" score fluctuating around 50.
    const noise = (Math.random() - 0.5) * 40; 
    const prediction = 50 + noise; // 30 to 70 range typically

    // MOMENTUM FILTER (Requested Feature)
    let momentumConfirmed = true;
    if (this.settings.useMomentum) {
      // Logic: Don't Buy if RSI is Overbought (>70) unless strictly trend following.
      // Here we implement the "Confirmation": Buy needs RSI > 40 (Momentum exists), Sell needs RSI < 60.
      if (prediction > this.state.threshold) { // Potential Buy
         if (candle.rsi < 40) momentumConfirmed = false; // Too weak, catching a falling knife
      } else if (prediction < -this.state.threshold) { // Potential Sell
         if (candle.rsi > 60) momentumConfirmed = false; // Too strong, catching a rocket
      }
    }

    if (!momentumConfirmed) {
      // Visualize that momentum blocked a trade occasionally
      // if (Math.random() > 0.95) this.log("Momentum Filter blocked entry.");
      return; 
    }

    // Buy Entry
    if (prediction >= this.state.threshold) {
       this.openPosition(PositionType.BUY, this.settings.baseLot, candle.close, "AI Buy Start");
    }
    // Sell Entry
    else if (prediction <= (100 - this.state.threshold)) { // Inverted threshold logic for sell
       this.openPosition(PositionType.SELL, this.settings.baseLot, candle.close, "AI Sell Start");
    }
  }

  private manageGrid(currentPrice: number) {
    if (this.state.positions.length >= this.settings.maxLayers) return;

    // Separate Buys and Sells
    const buys = this.state.positions.filter(p => p.type === PositionType.BUY);
    const sells = this.state.positions.filter(p => p.type === PositionType.SELL);

    // Grid Buy
    if (buys.length > 0) {
      const lastBuy = buys[buys.length - 1];
      if (currentPrice <= lastBuy.entryPrice - this.state.gridStep) {
        const newLot = parseFloat((lastBuy.lots * this.settings.lotMulti).toFixed(2));
        this.openPosition(PositionType.BUY, newLot, currentPrice, `Grid Buy Layer ${buys.length + 1}`);
      }
    }

    // Grid Sell
    if (sells.length > 0) {
      const lastSell = sells[sells.length - 1];
      if (currentPrice >= lastSell.entryPrice + this.state.gridStep) {
        const newLot = parseFloat((lastSell.lots * this.settings.lotMulti).toFixed(2));
        this.openPosition(PositionType.SELL, newLot, currentPrice, `Grid Sell Layer ${sells.length + 1}`);
      }
    }
  }

  private openPosition(type: PositionType, lots: number, price: number, comment: string) {
    this.positionCounter++;
    this.state.positions.push({
      id: this.positionCounter,
      type,
      entryPrice: price,
      lots,
      openTime: Date.now(),
      profit: 0
    });
    this.log(`${type} ${lots} @ ${price.toFixed(2)} | ${comment}`);
  }

  private closeAllPositions(candle: Candle, reason: string) {
    const totalPL = this.state.positions.reduce((acc, pos) => acc + pos.profit, 0);
    this.state.balance += totalPL;
    this.state.positions = [];
    this.log(`CLOSED ALL: $${totalPL.toFixed(2)} | ${reason}`);
    
    // AUTO ENFORCEMENT: Negative Reinforcement check
    // If we took a big loss (Stop Loss simulation), raise threshold
    if (totalPL < -50 && this.settings.autoOptimize) {
       this.state.threshold = Math.min(90, this.state.threshold + 2.0);
       this.state.learningScore -= 2;
       this.log(`Sim: Negative Result. Defense mode: Threshold increased to ${this.state.threshold}`);
    }
  }

  private log(message: string) {
    const time = new Date().toLocaleTimeString().split(' ')[0];
    this.state.logs.unshift(`[${time}] ${message}`);
    if (this.state.logs.length > 50) this.state.logs.pop();
  }
}