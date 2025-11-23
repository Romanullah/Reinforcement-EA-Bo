import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts';
import { Activity, Play, Pause, Settings, Cpu, Shield, Zap, TrendingUp, AlertTriangle, RefreshCw, FileCode, X, Copy, Check } from 'lucide-react';
import { TradingEngine } from '../services/tradingEngine';
import { EngineSettings, Candle, PositionType } from '../types';

// Constants for simulation
const INITIAL_PRICE = 45000;
const INITIAL_SETTINGS: EngineSettings = {
  baseLot: 0.01,
  lotMulti: 1.4,
  maxLayers: 8,
  gridStepBase: 50,
  baseThreshold: 65,
  useMomentum: true,
  autoOptimize: true,
  basketTP: 10
};

// "MQL6" / Next-Gen Code Template
const GENERATED_CODE_TEMPLATE = `//+------------------------------------------------------------------+
//|                                   BTC_AI_Grid_NextGen_v10.mq5    |
//|                       Copyright 2025, Experimental AI Solutions  |
//|          "MQL6" Concept: Momentum + Auto-Opt + Neural Grid       |
//+------------------------------------------------------------------+
#property copyright "Experimental AI Grid v10"
#property link      "https://www.mql5.com"
#property version   "10.00"
#property strict

#include <Trade\\Trade.mqh>

// --- INPUTS: AI & ENTRY ---
input group "AI Intelligence"
input int    InpPatternSize = 3;         // Pattern Length (Candles)
input int    InpHistoryBars = 3000;      // Training Depth
input double InpBaseThreshold= 60.0;     // Starting Win % Confidence
input bool   InpAutoOptimize = true;     // Auto-Adjust Settings based on results?

// --- INPUTS: MOMENTUM (NEW) ---
input group "Momentum Filter"
input bool   InpUseMomentum = true;      // Use RSI Filter?
input int    InpRSI_Period  = 14;        // RSI Period
input int    InpRSI_Upper   = 70;        // Overbought
input int    InpRSI_Lower   = 30;        // Oversold

// --- INPUTS: GRID / DCA ---
input group "Grid Settings"
input double InpBaseLot     = 0.01;      // Starting Lot
input double InpLotMulti    = 1.4;       // Martingale Multiplier
input int    InpMaxLayers   = 10;        // Max Trades per side
input double InpGridStep    = 200.0;     // Min Distance (Points)

// --- GLOBAL VARIABLES ---
CTrade trade;
int atrHandle;
int rsiHandle;
double g_CurrentThreshold;
double g_CurrentGridStep;

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
{
   trade.SetExpertMagicNumber(888222);
   
   // Initialize Indicators
   atrHandle = iATR(_Symbol, _Period, 14);
   rsiHandle = iRSI(_Symbol, _Period, InpRSI_Period, PRICE_CLOSE);
   
   if(atrHandle == INVALID_HANDLE || rsiHandle == INVALID_HANDLE) 
      return INIT_FAILED;
   
   g_CurrentThreshold = InpBaseThreshold;
   g_CurrentGridStep  = InpGridStep;

   Print("--- BTC AI v10 (MQL6 Proto) STARTED ---");
   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert tick function                                             |
//+------------------------------------------------------------------+
void OnTick()
{
   // 1. Auto-Optimizer (Dynamic Grid Spacing)
   if(InpAutoOptimize) {
      double atr[];
      if(CopyBuffer(atrHandle, 0, 0, 1, atr) > 0) {
          // Dynamic Step: If Volatility is high, widen the grid
          g_CurrentGridStep = MathMax(InpGridStep, (atr[0]/_Point) * 0.8);
      }
   }

   // 2. Manage Grid Logic
   if(PositionsTotal() > 0) ManageGridLogic();

   // 3. Entry Logic
   if(PositionsTotal() < InpMaxLayers)
   {
      double prediction = GetAI_Prediction(); // Placeholder for AI Logic
      
      // MOMENTUM FILTER LOGIC
      bool momentumConfirmed = true;
      if(InpUseMomentum) {
         double rsi[];
         CopyBuffer(rsiHandle, 0, 0, 1, rsi);
         
         // Don't buy if RSI is crashing down (simplified)
         if(prediction > 0 && rsi[0] < 40) momentumConfirmed = false;
         // Don't sell if RSI is rocketing up
         if(prediction < 0 && rsi[0] > 60) momentumConfirmed = false;
      }

      if(momentumConfirmed) {
         if(prediction >= g_CurrentThreshold) 
            trade.Buy(InpBaseLot, _Symbol, SymbolInfoDouble(_Symbol, SYMBOL_ASK), 0, 0, "AI Buy v10");
         
         if(prediction <= -g_CurrentThreshold)
            trade.Sell(InpBaseLot, _Symbol, SymbolInfoDouble(_Symbol, SYMBOL_BID), 0, 0, "AI Sell v10");
      }
   }
}

// ... Additional helper functions would go here ...
`;

// Generate a realistic next candle based on previous
const generateNextCandle = (prev: Candle): Candle => {
  const volatility = 250; // Random walk step
  const change = (Math.random() - 0.5) * volatility;
  const close = prev.close + change;
  const high = Math.max(prev.close, close) + Math.random() * 50;
  const low = Math.min(prev.close, close) - Math.random() * 50;
  
  // Fake RSI calculation (simplified for smoothing)
  let delta = close - prev.close;
  // let rsiChange = delta > 0 ? 5 : -5;
  let newRsi = Math.max(10, Math.min(90, prev.rsi + (Math.random() * 10 - 5) + (delta > 0 ? 2 : -2)));
  
  // Fake ATR
  const tr = Math.max(high - low, Math.abs(high - prev.close), Math.abs(low - prev.close));
  const newAtr = (prev.atr * 13 + tr) / 14;

  return {
    time: prev.time + 60000, // 1 min bars
    open: prev.close,
    high,
    low,
    close,
    rsi: newRsi,
    atr: newAtr
  };
};

const TradingDashboard: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [settings, setSettings] = useState<EngineSettings>(INITIAL_SETTINGS);
  const engineRef = useRef<TradingEngine>(new TradingEngine(INITIAL_SETTINGS));
  const [engineState, setEngineState] = useState(engineRef.current.getState());
  const [candles, setCandles] = useState<Candle[]>([
    { time: Date.now(), open: INITIAL_PRICE, high: INITIAL_PRICE+10, low: INITIAL_PRICE-10, close: INITIAL_PRICE, rsi: 50, atr: 50 }
  ]);
  
  // Modal State
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  // Animation Loop
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRunning) {
      interval = setInterval(() => {
        const lastCandle = candles[candles.length - 1];
        const nextCandle = generateNextCandle(lastCandle);
        
        // Update Engine
        engineRef.current.onTick(nextCandle);
        setEngineState({ ...engineRef.current.getState() });
        
        setCandles(prev => {
          const newHistory = [...prev, nextCandle];
          if (newHistory.length > 100) newHistory.shift();
          return newHistory;
        });
      }, 100); // Speed of simulation
    }
    return () => clearInterval(interval);
  }, [isRunning, candles]);

  // Handle Setting Changes
  const toggleMomentum = () => {
    const newState = !settings.useMomentum;
    setSettings(prev => ({ ...prev, useMomentum: newState }));
    engineRef.current.updateSettings({ useMomentum: newState });
  };

  const toggleAutoOpt = () => {
    const newState = !settings.autoOptimize;
    setSettings(prev => ({ ...prev, autoOptimize: newState }));
    engineRef.current.updateSettings({ autoOptimize: newState });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(GENERATED_CODE_TEMPLATE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Calculations for UI
  const totalPositions = engineState.positions.length;
  const buys = engineState.positions.filter(p => p.type === PositionType.BUY).length;
  const sells = engineState.positions.filter(p => p.type === PositionType.SELL).length;
  const currentPnL = engineState.equity - engineState.balance;

  return (
    <div className="flex flex-col h-screen max-w-7xl mx-auto p-4 gap-4">
      {/* HEADER */}
      <header className="flex justify-between items-center bg-slate-900/50 p-4 rounded-xl border border-slate-800 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-500 rounded-lg">
            <Cpu className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100">BTC_AI_Grid_Auto_Opt_v9</h1>
            <p className="text-xs text-orange-400 font-mono">EXPERIMENTAL AI SOLUTIONS • MQL5 LOGIC PORT</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-right mr-4">
            <div className="text-xs text-slate-400">Equity</div>
            <div className={`text-xl font-mono font-bold ${currentPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              ${engineState.equity.toFixed(2)}
            </div>
          </div>
          
          <button 
             onClick={() => setShowCode(true)}
             className="flex items-center gap-2 px-4 py-2 rounded-lg font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 transition-all border border-slate-700"
          >
             <FileCode size={18} /> <span className="hidden md:inline">CODE</span>
          </button>

          <button 
            onClick={() => setIsRunning(!isRunning)}
            className={`flex items-center gap-2 px-6 py-2 rounded-lg font-bold transition-all ${
              isRunning ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-green-500 text-slate-950 hover:bg-green-400'
            }`}
          >
            {isRunning ? <><Pause size={18} /> PAUSE</> : <><Play size={18} /> START SIM</>}
          </button>
        </div>
      </header>

      {/* CODE MODAL */}
      {showCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
           <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl h-[80vh] rounded-xl flex flex-col shadow-2xl overflow-hidden">
              <div className="flex justify-between items-center p-4 border-b border-slate-800 bg-slate-900">
                 <div className="flex items-center gap-3">
                    <div className="p-1.5 bg-blue-500/20 rounded">
                       <FileCode className="text-blue-400 w-5 h-5"/>
                    </div>
                    <div>
                       <h2 className="text-lg font-bold text-slate-100">Next-Gen Source Code</h2>
                       <p className="text-xs text-slate-500 font-mono">BTC_AI_Grid_NextGen_v10.mq5</p>
                    </div>
                 </div>
                 <button onClick={() => setShowCode(false)} className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
                    <X className="text-slate-400 hover:text-white" size={20}/>
                 </button>
              </div>
              
              <div className="flex-1 overflow-auto p-0 relative group">
                 <div className="absolute top-0 left-0 w-12 h-full bg-slate-950 border-r border-slate-800 text-right py-4 pr-3 text-slate-600 font-mono text-xs select-none">
                    {GENERATED_CODE_TEMPLATE.split('\n').map((_, i) => <div key={i}>{i+1}</div>)}
                 </div>
                 <pre className="p-4 pl-16 font-mono text-xs text-green-400 leading-relaxed tab-4">
                    {GENERATED_CODE_TEMPLATE}
                 </pre>
              </div>

              <div className="p-4 border-t border-slate-800 bg-slate-900 flex justify-between items-center">
                 <div className="text-xs text-slate-500">
                    * This code contains the RSI Momentum & Auto-Optimization logic from the simulation.
                 </div>
                 <button 
                    onClick={handleCopy}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${
                       copied ? 'bg-green-500 text-slate-950' : 'bg-slate-800 text-white hover:bg-slate-700'
                    }`}
                 >
                    {copied ? <><Check size={16} /> COPIED</> : <><Copy size={16} /> COPY CODE</>}
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* MAIN CONTENT GRID */}
      <div className="grid grid-cols-12 gap-4 flex-1 min-h-0">
        
        {/* LEFT COLUMN: Controls & Stats */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-4">
          {/* AI Settings Card */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 flex flex-col gap-4">
             <div className="flex items-center gap-2 text-slate-300 font-semibold border-b border-slate-800 pb-2">
                <Settings size={18} /> Strategy Config
             </div>
             
             {/* Momentum Toggle */}
             <div className="flex justify-between items-center p-3 bg-slate-800/40 rounded-lg">
                <div className="flex flex-col">
                   <span className="text-sm font-medium flex items-center gap-2">
                      <Zap size={14} className={settings.useMomentum ? 'text-yellow-400' : 'text-slate-500'} />
                      Momentum Filter
                   </span>
                   <span className="text-xs text-slate-500">RSI Confirmation</span>
                </div>
                <button 
                  onClick={toggleMomentum}
                  className={`w-10 h-6 rounded-full relative transition-colors ${settings.useMomentum ? 'bg-orange-500' : 'bg-slate-700'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${settings.useMomentum ? 'left-5' : 'left-1'}`}></div>
                </button>
             </div>

             {/* Auto Opt Toggle */}
             <div className="flex justify-between items-center p-3 bg-slate-800/40 rounded-lg">
                <div className="flex flex-col">
                   <span className="text-sm font-medium flex items-center gap-2">
                      <RefreshCw size={14} className={settings.autoOptimize ? 'text-blue-400' : 'text-slate-500'} />
                      Auto Enforcement
                   </span>
                   <span className="text-xs text-slate-500">Dynamic Learning</span>
                </div>
                <button 
                  onClick={toggleAutoOpt}
                  className={`w-10 h-6 rounded-full relative transition-colors ${settings.autoOptimize ? 'bg-blue-600' : 'bg-slate-700'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${settings.autoOptimize ? 'left-5' : 'left-1'}`}></div>
                </button>
             </div>

             <div className="space-y-2 mt-2">
                <div className="flex justify-between text-xs">
                   <span className="text-slate-400">Grid Step (Dynamic)</span>
                   <span className="text-slate-200 font-mono">{engineState.gridStep.toFixed(0)} pts</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                   <div className="h-full bg-purple-500 transition-all duration-300" style={{ width: `${Math.min(100, engineState.gridStep)}%` }}></div>
                </div>

                <div className="flex justify-between text-xs pt-2">
                   <span className="text-slate-400">AI Threshold</span>
                   <span className="text-slate-200 font-mono">{engineState.threshold.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                   <div className="h-full bg-orange-500 transition-all duration-300" style={{ width: `${engineState.threshold}%` }}></div>
                </div>
             </div>
          </div>

          {/* Active Stats */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 flex-1">
             <div className="flex items-center gap-2 text-slate-300 font-semibold border-b border-slate-800 pb-2 mb-4">
                <Activity size={18} /> Live Performance
             </div>
             
             <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-green-900/10 border border-green-900/30 rounded-lg text-center">
                   <div className="text-xs text-green-400 uppercase tracking-wider">Longs</div>
                   <div className="text-2xl font-mono text-green-200">{buys}</div>
                </div>
                <div className="p-3 bg-red-900/10 border border-red-900/30 rounded-lg text-center">
                   <div className="text-xs text-red-400 uppercase tracking-wider">Shorts</div>
                   <div className="text-2xl font-mono text-red-200">{sells}</div>
                </div>
             </div>

             <div className="mt-6">
                <div className="flex justify-between items-center mb-2">
                   <span className="text-xs text-slate-400 uppercase">Learning Score</span>
                   <span className="text-xs font-mono text-blue-400">{engineState.learningScore > 0 ? '+' : ''}{engineState.learningScore}</span>
                </div>
                <div className="flex gap-1 h-2">
                   {[...Array(10)].map((_, i) => (
                      <div 
                        key={i} 
                        className={`flex-1 rounded-sm ${i < Math.abs(engineState.learningScore) ? (engineState.learningScore > 0 ? 'bg-blue-500' : 'bg-red-500') : 'bg-slate-800'}`}
                      ></div>
                   ))}
                </div>
                <p className="text-[10px] text-slate-500 mt-2 text-center">
                   {engineState.learningScore > 0 ? "Optimizing for Aggression" : engineState.learningScore < 0 ? "Optimizing for Defense" : "Neutral State"}
                </p>
             </div>
          </div>
        </div>

        {/* MIDDLE COLUMN: Charts */}
        <div className="col-span-12 lg:col-span-6 flex flex-col gap-4">
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 flex-1 min-h-[400px] flex flex-col relative">
             <div className="absolute top-4 left-4 z-10 flex gap-4">
                <div>
                   <span className="text-2xl font-bold text-slate-100">${candles[candles.length-1].close.toFixed(2)}</span>
                </div>
             </div>

             <div className="flex-1 w-full h-full">
               <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={candles}>
                   <defs>
                     <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                       <stop offset="5%" stopColor="#f97316" stopOpacity={0.2}/>
                       <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                     </linearGradient>
                   </defs>
                   <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                   <XAxis dataKey="time" tick={false} axisLine={false} />
                   <YAxis domain={['auto', 'auto']} orientation="right" tick={{fill: '#64748b', fontSize: 11}} axisLine={false} tickFormatter={(val) => val.toFixed(0)} />
                   <Tooltip 
                     contentStyle={{backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc'}}
                     itemStyle={{color: '#f97316'}}
                     labelStyle={{display: 'none'}}
                     formatter={(val: number) => val.toFixed(2)}
                   />
                   <Area 
                      type="monotone" 
                      dataKey="close" 
                      stroke="#f97316" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorClose)" 
                      isAnimationActive={false}
                    />
                    {/* Render active positions as horizontal lines */}
                    {engineState.positions.map((pos) => (
                       <ReferenceLine 
                          key={pos.id} 
                          y={pos.entryPrice} 
                          stroke={pos.type === PositionType.BUY ? '#22c55e' : '#ef4444'} 
                          strokeDasharray="3 3" 
                          label={{ position: 'right', value: `${pos.type} ${pos.lots}`, fill: pos.type === PositionType.BUY ? '#22c55e' : '#ef4444', fontSize: 10 }}
                       />
                    ))}
                 </AreaChart>
               </ResponsiveContainer>
             </div>

             {/* RSI SUBCHART */}
             <div className="h-32 border-t border-slate-800 pt-2 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={candles}>
                      <YAxis domain={[0, 100]} orientation="right" tick={{fill: '#64748b', fontSize: 10}} axisLine={false} ticks={[30, 70]} />
                      <ReferenceLine y={70} stroke="#94a3b8" strokeDasharray="2 2" />
                      <ReferenceLine y={30} stroke="#94a3b8" strokeDasharray="2 2" />
                      <Area 
                         type="monotone" 
                         dataKey="rsi" 
                         stroke="#8b5cf6" 
                         fill="transparent" 
                         strokeWidth={1.5} 
                         isAnimationActive={false}
                      />
                   </AreaChart>
                </ResponsiveContainer>
             </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Logs & Trades */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-4 h-full overflow-hidden">
           <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 h-1/2 flex flex-col">
              <div className="flex items-center gap-2 text-slate-300 font-semibold border-b border-slate-800 pb-2 mb-2">
                 <Shield size={18} /> Bot Logs
              </div>
              <div className="flex-1 overflow-y-auto space-y-1 pr-2 font-mono text-[10px]">
                 {engineState.logs.map((log, i) => (
                    <div key={i} className="text-slate-400 border-b border-slate-800/50 pb-1">
                       <span className="text-slate-600 mr-2">{log.split(']')[0]}]</span>
                       <span className={log.includes('BUY') ? 'text-green-400' : log.includes('SELL') ? 'text-red-400' : log.includes('TP') ? 'text-yellow-400' : 'text-slate-300'}>
                          {log.split(']')[1]}
                       </span>
                    </div>
                 ))}
              </div>
           </div>

           <div className="bg-slate-900