import React from 'react';
import TradingDashboard from './components/TradingDashboard';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-orange-500/30">
      <TradingDashboard />
    </div>
  );
};

export default App;